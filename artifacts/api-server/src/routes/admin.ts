import { Router, type NextFunction, type Request, type Response } from "express";
import { eq, inArray } from "drizzle-orm";
import { db, adminSettingsTable, profilesTable } from "@workspace/db";

const router = Router();

const SETTING_KEY_PATTERN = /^[a-zA-Z0-9_-]{1,64}$/;

// Settings that are safe to expose to the public app runtime (no auth).
// Everything else in admin_settings stays admin-only.
const PUBLIC_SETTING_KEYS = ["ads"] as const;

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

  const [row] = await db
    .insert(adminSettingsTable)
    .values({ key, value: req.body.value, updatedAt: new Date() })
    .onConflictDoUpdate({
      target: adminSettingsTable.key,
      set: { value: req.body.value, updatedAt: new Date() },
    })
    .returning();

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

export default router;
