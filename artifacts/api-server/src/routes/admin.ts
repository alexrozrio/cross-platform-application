import { Router, type NextFunction, type Request, type Response } from "express";
import { eq, and, inArray, isNotNull, count } from "drizzle-orm";
import { Resend } from "resend";
import { db, adminSettingsTable, profilesTable, users } from "@workspace/db";
import { getResendFromAddress } from "../lib/email";
import {
  loadScoringOverrides,
  sanitizeScoringOverrides,
  SCORING_OVERRIDE_SETTING_KEY,
} from "../utils/scoring-overrides";

const router = Router();

const SETTING_KEY_PATTERN = /^[a-zA-Z0-9_-]{1,64}$/;

// Settings that are safe to expose to the public app runtime (no auth).
// Everything else in admin_settings stays admin-only.
const PUBLIC_SETTING_KEYS = ["ads"] as const;

const EMAIL_SEGMENT_KEY = "email_segment_id";
const EMAIL_LAST_BROADCAST_KEY = "email_last_broadcast";
const EMAIL_SEGMENT_NAME = "Play Brain Games Users";

async function requireAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
  const isAuthenticated = (req as { isAuthenticated?: () => boolean }).isAuthenticated?.() === true;
  const profileId = (req as { user?: { profileId?: unknown } }).user?.profileId;
  if (!isAuthenticated || typeof profileId !== "number") {
    res.status(401).json({ error: "Sign in required" });
    return;
  }

  try {
    const [profile] = await db
      .select({ isAdmin: profilesTable.isAdmin })
      .from(profilesTable)
      .where(eq(profilesTable.id, profileId));
    if (!profile?.isAdmin) {
      res.status(403).json({ error: "Admin access required" });
      return;
    }
    next();
  } catch {
    res.status(500).json({ error: "Could not verify admin access" });
  }
}

router.get("/admin/settings", requireAdmin, async (_req, res): Promise<void> => {
  const rows = await db.select().from(adminSettingsTable);
  const settings: Record<string, unknown> = {};
  for (const row of rows) {
    settings[row.key] = row.value;
  }
  res.json({ settings });
});

router.put("/admin/settings/:key", requireAdmin, async (req, res): Promise<void> => {
  const keyParam = req.params.key;
  const key = Array.isArray(keyParam) ? keyParam[0] : keyParam;
  if (typeof key !== "string" || !SETTING_KEY_PATTERN.test(key)) {
    res.status(400).json({ error: "Invalid setting key" });
    return;
  }
  if (!("value" in (req.body ?? {}))) {
    res.status(400).json({ error: "A 'value' field is required" });
    return;
  }

  const valueToSave =
    key === SCORING_OVERRIDE_SETTING_KEY
      ? sanitizeScoringOverrides(req.body.value)
      : req.body.value;

  const [row] = await db
    .insert(adminSettingsTable)
    .values({ key, value: valueToSave, updatedAt: new Date() })
    .onConflictDoUpdate({
      target: adminSettingsTable.key,
      set: { value: valueToSave, updatedAt: new Date() },
    })
    .returning();

  if (key === SCORING_OVERRIDE_SETTING_KEY) {
    await loadScoringOverrides();
  }

  res.json({ key: row.key, value: row.value, updatedAt: row.updatedAt });
});

router.get("/public-config", async (_req, res): Promise<void> => {
  const rows = await db
    .select()
    .from(adminSettingsTable)
    .where(inArray(adminSettingsTable.key, [...PUBLIC_SETTING_KEYS]));

  const config: Record<string, unknown> = {};
  for (const row of rows) {
    config[row.key] = row.value;
  }
  res.json(config);
});

// ─── Email broadcast ─────────────────────────────────────────────────────────
// Marketing email via Resend Broadcasts — unlimited sends to up to 1,000
// contacts/month on the free plan (does not consume the transactional quota).
// Recipients are synced from the users table (Google sign-up emails) into a
// Resend segment before each send.

async function getSettingValue(key: string): Promise<unknown> {
  const [row] = await db
    .select()
    .from(adminSettingsTable)
    .where(eq(adminSettingsTable.key, key));
  return row?.value;
}

async function setSettingValue(key: string, value: unknown): Promise<void> {
  await db
    .insert(adminSettingsTable)
    .values({ key, value, updatedAt: new Date() })
    .onConflictDoUpdate({
      target: adminSettingsTable.key,
      set: { value, updatedAt: new Date() },
    });
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

router.get("/admin/email/status", requireAdmin, async (_req, res): Promise<void> => {
  const [recipientCountRow, segmentId, lastBroadcast, draft] = await Promise.all([
    db
      .select({ value: count() })
      .from(users)
      .innerJoin(profilesTable, eq(profilesTable.replitUserId, users.id))
      .where(and(isNotNull(users.email), eq(profilesTable.emailAppUpdates, true))),
    getSettingValue(EMAIL_SEGMENT_KEY),
    getSettingValue(EMAIL_LAST_BROADCAST_KEY),
    getSettingValue("email_broadcast_draft"),
  ]);

  res.json({
    configured: Boolean(process.env.RESEND_API_KEY),
    recipientCount: recipientCountRow[0]?.value ?? 0,
    segmentId: typeof segmentId === "string" ? segmentId : null,
    lastBroadcast: lastBroadcast ?? null,
    draft: draft ?? null,
  });
});

router.post("/admin/email/broadcast", requireAdmin, async (req, res): Promise<void> => {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    res.status(503).json({ error: "Email is not configured on the server (RESEND_API_KEY missing)" });
    return;
  }

  const { subject, html, previewText } = (req.body ?? {}) as {
    subject?: unknown;
    html?: unknown;
    previewText?: unknown;
  };
  if (typeof subject !== "string" || subject.trim().length === 0 || subject.length > 200) {
    res.status(400).json({ error: "Subject is required (max 200 characters)" });
    return;
  }
  if (typeof html !== "string" || html.trim().length === 0 || html.length > 200_000) {
    res.status(400).json({ error: "HTML body is required (max 200,000 characters)" });
    return;
  }
  const preview = typeof previewText === "string" && previewText.trim().length > 0
    ? previewText.trim().slice(0, 200)
    : undefined;

  const resend = new Resend(apiKey);

  try {
    // 1. Ensure the Resend segment exists.
    const storedSegmentId = await getSettingValue(EMAIL_SEGMENT_KEY);
    let segmentId: string;
    if (typeof storedSegmentId === "string" && storedSegmentId.length > 0) {
      segmentId = storedSegmentId;
    } else {
      const created = await resend.segments.create({ name: EMAIL_SEGMENT_NAME });
      if (created.error || !created.data?.id) {
        res.status(502).json({ error: `Resend segment create failed: ${created.error?.message ?? "unknown"}` });
        return;
      }
      segmentId = created.data.id;
      await setSettingValue(EMAIL_SEGMENT_KEY, segmentId);
    }

    // 2. Sync registered users into the segment via CSV import. Users who
    // opted out of app emails (profiles.email_app_updates = false) are
    // excluded so broadcasts only reach subscribers.
    const recipientRows = await db
      .select({ email: users.email, firstName: users.firstName, lastName: users.lastName })
      .from(users)
      .innerJoin(profilesTable, eq(profilesTable.replitUserId, users.id))
      .where(and(isNotNull(users.email), eq(profilesTable.emailAppUpdates, true)));

    const seen = new Set<string>();
    const recipients = recipientRows.filter((r) => {
      const email = r.email?.trim().toLowerCase();
      if (!email || seen.has(email)) return false;
      seen.add(email);
      return true;
    });
    if (recipients.length === 0) {
      res.status(400).json({ error: "No registered users with an email on file" });
      return;
    }

    const csvEscape = (v: string | null) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const csv = [
      "email,firstName,lastName",
      ...recipients.map((r) =>
        [r.email!.trim(), r.firstName, r.lastName].map(csvEscape).join(","),
      ),
    ].join("\n");

    const importResult = await resend.contacts.imports.create({
      file: new Blob([csv], { type: "text/csv" }),
      columnMap: { email: "email", firstName: "firstName", lastName: "lastName" },
      onConflict: "upsert",
      segments: [{ id: segmentId }],
    });
    if (importResult.error || !importResult.data?.id) {
      res.status(502).json({ error: `Resend contact import failed: ${importResult.error?.message ?? "unknown"}` });
      return;
    }

    // 3. Wait for the import to finish so the broadcast reaches everyone.
    let importDone = false;
    for (let i = 0; i < 30; i++) {
      await sleep(2000);
      const status = await resend.contacts.imports.get(importResult.data.id);
      const state = status.data?.status;
      if (state === "completed") {
        importDone = true;
        break;
      }
      if (state === "failed") {
        res.status(502).json({ error: "Resend contact import failed — broadcast not sent" });
        return;
      }
    }
    if (!importDone) {
      res.status(504).json({ error: "Contact import is still processing — broadcast not sent. Try again in a minute." });
      return;
    }

    // 4. Send the broadcast.
    const broadcast = await resend.broadcasts.create({
      name: subject.trim().slice(0, 80),
      from: getResendFromAddress(),
      subject: subject.trim(),
      html,
      ...(preview ? { previewText: preview } : {}),
      segmentId,
      send: true,
    });
    if (broadcast.error || !broadcast.data?.id) {
      res.status(502).json({ error: `Resend broadcast failed: ${broadcast.error?.message ?? "unknown"}` });
      return;
    }

    await setSettingValue(EMAIL_LAST_BROADCAST_KEY, {
      id: broadcast.data.id,
      subject: subject.trim(),
      recipients: recipients.length,
      sentAt: new Date().toISOString(),
    });

    res.json({ ok: true, broadcastId: broadcast.data.id, recipients: recipients.length });
  } catch (err) {
    console.error("[admin-email] broadcast failed:", err);
    res.status(500).json({ error: "Broadcast failed — check server logs" });
  }
});

export default router;
