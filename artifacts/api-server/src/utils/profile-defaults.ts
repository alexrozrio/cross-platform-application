import { eq } from "drizzle-orm";
import { db, adminSettingsTable } from "@workspace/db";

export const PROFILE_DEFAULTS_KEY = "profile_defaults";

const BOOL_FIELDS = ["showTimer", "soundEnabled", "backgroundEnabled"] as const;
const GAME_MODES = ["children", "adult", "4all"] as const;
const FONT_SIZES = ["small", "default", "large", "extra-large"] as const;
const STRING_FIELDS = ["theme", "imageTheme", "fontTheme"] as const;

// Validates an admin_settings "profile_defaults" payload. Unknown keys and
// invalid values are dropped so a bad save can never break profile creation.
export function sanitizeProfileDefaults(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const src = value as Record<string, unknown>;
  const out: Record<string, unknown> = {};

  for (const key of BOOL_FIELDS) {
    if (typeof src[key] === "boolean") out[key] = src[key];
  }
  if (typeof src.gameMode === "string" && (GAME_MODES as readonly string[]).includes(src.gameMode)) {
    out.gameMode = src.gameMode;
  }
  if (typeof src.fontSize === "string" && (FONT_SIZES as readonly string[]).includes(src.fontSize)) {
    out.fontSize = src.fontSize;
  }
  for (const key of STRING_FIELDS) {
    const v = src[key];
    if (typeof v === "string" && v.length >= 1 && v.length <= 64) out[key] = v;
  }
  return out;
}

// Preference defaults applied to newly created profiles. Empty object means
// the database column defaults apply.
export async function getProfileDefaults(): Promise<Record<string, unknown>> {
  try {
    const [row] = await db
      .select()
      .from(adminSettingsTable)
      .where(eq(adminSettingsTable.key, PROFILE_DEFAULTS_KEY));
    return sanitizeProfileDefaults(row?.value);
  } catch {
    return {};
  }
}
