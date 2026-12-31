import { eq } from "drizzle-orm";
import { db, adminSettingsTable } from "@workspace/db";
import {
  SCORING_BASE_ENTRIES,
  SCORING_OVERRIDE_SETTING_KEY,
} from "@workspace/api-zod/scoring-catalog";
import { setBaseOverrideResolver } from "@workspace/api-zod/level-points";

// Admin-edited base points are cached synchronously so the existing scoring
// functions do not need to become async. The cache is loaded at startup and
// refreshed whenever the admin setting is saved.
const overrideCache = new Map<string, number>();

setBaseOverrideResolver((key) => overrideCache.get(key));

const VALID_KEYS = new Set(SCORING_BASE_ENTRIES.map((entry) => entry.key));
const MAX_BASE = 1_000_000;

/** Validate an admin_settings payload and keep only known scoring rows. */
export function sanitizeScoringOverrides(value: unknown): { bases: Record<string, number> } {
  const source =
    value && typeof value === "object" && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : {};
  const rawBases =
    source.bases && typeof source.bases === "object" && !Array.isArray(source.bases)
      ? (source.bases as Record<string, unknown>)
      : source;

  const bases: Record<string, number> = {};
  for (const [key, raw] of Object.entries(rawBases)) {
    if (!VALID_KEYS.has(key)) continue;
    if (raw === null || raw === undefined || raw === "") continue;
    const n = typeof raw === "number" ? raw : Number(raw);
    if (!Number.isFinite(n)) continue;
    bases[key] = Math.max(0, Math.min(MAX_BASE, Math.round(n)));
  }
  return { bases };
}

export function applyScoringOverridesCache(value: unknown): void {
  const { bases } = sanitizeScoringOverrides(value);
  overrideCache.clear();
  for (const [key, value] of Object.entries(bases)) {
    overrideCache.set(key, value);
  }
}

export async function loadScoringOverrides(): Promise<void> {
  try {
    const [row] = await db
      .select()
      .from(adminSettingsTable)
      .where(eq(adminSettingsTable.key, SCORING_OVERRIDE_SETTING_KEY));
    applyScoringOverridesCache(row?.value ?? null);
  } catch (err) {
    // Scoring must remain available even if the settings table/query fails;
    // the resolver simply falls back to built-in defaults.
    console.error("Failed to load scoring base overrides", err);
    overrideCache.clear();
  }
}

export function getScoringOverridesSnapshot(): Record<string, number> {
  return Object.fromEntries(overrideCache.entries());
}

export { SCORING_OVERRIDE_SETTING_KEY };
