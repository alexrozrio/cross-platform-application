import { Resend } from "resend";
import { db, users, profilesTable, challengesTable, adminSettingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

export const DEFAULT_RESEND_FROM =
  "Play Brain Games . Online <admin@playbraingames.online>";

export function getResendFromAddress(): string {
  return process.env.RESEND_FROM_EMAIL ?? DEFAULT_RESEND_FROM;
}

let resend: Resend | null = null;

function getResend(): Resend | null {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return null;
  if (!resend) resend = new Resend(apiKey);
  return resend;
}

async function getEmailForProfile(profileId: number): Promise<{ email: string; firstName: string; emailGameUpdates: boolean } | null> {
  const [profile] = await db.select().from(profilesTable).where(eq(profilesTable.id, profileId));
  if (!profile) {
    console.log(`[email] profile ${profileId} not found`);
    return null;
  }
  if (!profile.replitUserId) {
    console.log(`[email] profile ${profileId} (${profile.username}) has no replitUserId — guest user, skipping`);
    return null;
  }

  const [user] = await db.select().from(users).where(eq(users.id, profile.replitUserId));
  if (!user?.email) {
    console.log(`[email] user ${profile.replitUserId} has no email on record — skipping`);
    return null;
  }

  return {
    email: user.email,
    firstName: user.firstName ?? profile.username ?? "Player",
    emailGameUpdates: profile.emailGameUpdates !== false,
  };
}

// Adds or removes the profile's email from the Resend broadcast segment when
// the app-emails preference changes. Best-effort: failures are logged, never
// thrown — the next broadcast's contact import re-syncs everyone anyway.
export async function syncBroadcastSubscription(profileId: number, subscribed: boolean): Promise<void> {
  try {
    const client = getResend();
    if (!client) return;

    const [profile] = await db
      .select({ replitUserId: profilesTable.replitUserId })
      .from(profilesTable)
      .where(eq(profilesTable.id, profileId));
    if (!profile?.replitUserId) return;

    const [user] = await db
      .select({ email: users.email })
      .from(users)
      .where(eq(users.id, profile.replitUserId));
    const email = user?.email?.trim();
    if (!email) return;

    const [segRow] = await db
      .select()
      .from(adminSettingsTable)
      .where(eq(adminSettingsTable.key, "email_segment_id"));
    const segmentId = typeof segRow?.value === "string" ? segRow.value : null;
    if (!segmentId) return;

    if (subscribed) {
      await client.contacts.segments.add({ email, segmentId });
    } else {
      await client.contacts.segments.remove({ email, segmentId });
    }
  } catch (err) {
    console.warn(`[email] broadcast segment sync failed for profile ${profileId}:`, err);
  }
}

export async function sendChallengeNotification({
  challengedProfileId,
  challengerUsername,
  difficulty,
  gridSize,
  challengeId,
}: {
  challengedProfileId: number;
  challengerUsername: string;
  difficulty: string;
  gridSize: number;
  challengeId: number;
}): Promise<void> {
  console.log(`[email] sendChallengeNotification called — challenge #${challengeId}, challenged profile #${challengedProfileId}`);

  const client = getResend();
  if (!client) {
    console.log("[email] RESEND_API_KEY not set — skipping email");
    return;
  }

  const recipient = await getEmailForProfile(challengedProfileId);
  if (!recipient) {
    console.log("[email] no recipient email found — skipping");
    return;
  }
  if (!recipient.emailGameUpdates) {
    console.log(`[email] profile ${challengedProfileId} opted out of game emails — skipping`);
    return;
  }

  const fromAddress = getResendFromAddress();
  console.log(`[email] sending to ${recipient.email} from ${fromAddress}`);

  const [challenge] = await db
    .select({ shareToken: challengesTable.shareToken })
    .from(challengesTable)
    .where(eq(challengesTable.id, challengeId));
  const invitePath = challenge?.shareToken
    ? `/invite/${encodeURIComponent(challenge.shareToken)}`
    : "/challenges";
  const challengeUrl = `https://playbraingames.online/open?to=${encodeURIComponent(invitePath)}`;

  const gridLabel: Record<number, string> = { 3: "3×3 Baby", 4: "4×4 Mini", 9: "9×9 Classic", 16: "16×16 Pro" };
  const diffLabel = difficulty.charAt(0).toUpperCase() + difficulty.slice(1);
  const sizeLabel = gridLabel[gridSize] ?? `${gridSize}×${gridSize}`;

  try {
    const { data, error } = await client.emails.send({
      from: fromAddress,
      to: recipient.email,
      subject: `⚔️ ${challengerUsername} challenged you to a Sudoku duel!`,
      html: `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f5f4f1;font-family:'Segoe UI',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f4f1;padding:32px 0;">
    <tr><td align="center">
      <table width="520" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,0.08);">

        <tr>
          <td style="background:#3b5a8a;padding:28px 32px;text-align:center;">
            <p style="margin:0;font-size:28px;">⚔️</p>
            <h1 style="margin:8px 0 0;color:#ffffff;font-size:22px;font-weight:700;letter-spacing:-0.3px;">You've been challenged!</h1>
          </td>
        </tr>

        <tr>
          <td style="padding:32px;">
            <p style="margin:0 0 16px;font-size:16px;color:#374151;">Hi ${recipient.firstName},</p>
            <p style="margin:0 0 24px;font-size:16px;color:#374151;">
              <strong>${challengerUsername}</strong> has challenged you to a Sudoku duel on <strong>Play Brain Games . Online</strong>. Think you can beat them?
            </p>

            <table width="100%" cellpadding="0" cellspacing="0" style="background:#f8f7f4;border-radius:8px;padding:20px;margin-bottom:28px;">
              <tr>
                <td style="padding:6px 0;font-size:14px;color:#6b7280;">Grid size</td>
                <td style="padding:6px 0;font-size:14px;color:#111827;text-align:right;font-weight:600;">${sizeLabel}</td>
              </tr>
              <tr>
                <td style="padding:6px 0;font-size:14px;color:#6b7280;">Difficulty</td>
                <td style="padding:6px 0;font-size:14px;color:#111827;text-align:right;font-weight:600;">${diffLabel}</td>
              </tr>
              <tr>
                <td style="padding:6px 0;font-size:14px;color:#6b7280;">Prize</td>
                <td style="padding:6px 0;font-size:14px;color:#0891b2;text-align:right;font-weight:600;">💎 10 gems for the winner</td>
              </tr>
            </table>

            <table width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td align="center">
                  <a href="${challengeUrl}" style="display:inline-block;background:#3b5a8a;color:#ffffff;text-decoration:none;font-size:15px;font-weight:600;padding:14px 36px;border-radius:8px;letter-spacing:0.2px;">Accept the challenge →</a>
                </td>
              </tr>
            </table>

            <p style="margin:24px 0 0;font-size:13px;color:#9ca3af;text-align:center;">
              You can accept or decline from the Challenges page. The challenge expires in 7 days.
            </p>
          </td>
        </tr>

        <tr>
          <td style="background:#f8f7f4;padding:16px 32px;text-align:center;border-top:1px solid #e5e7eb;">
             <p style="margin:0;font-size:12px;color:#9ca3af;">Play Brain Games . Online · Need help? support@playbraingames.online</p>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`,
    });

    if (error) {
      console.error("[email] ❌ Resend API error:", error);
      const message = typeof error.message === "string" ? error.message : "";
      if (
        message.includes("You can only send testing emails to your own email address") ||
        message.includes("verify a domain")
      ) {
        console.error(
          `[email] Resend rejected the recipient. From address is "${fromAddress}". If this still uses onboarding@resend.dev, set RESEND_FROM_EMAIL to "Play Brain Games . Online <admin@playbraingames.online>" and confirm playbraingames.online is verified in Resend.`,
        );
      }
    } else {
      console.log(`[email] ✅ sent successfully — id: ${data?.id}`);
    }
  } catch (err) {
    console.error("[email] ❌ failed to send:", err);
  }
}
