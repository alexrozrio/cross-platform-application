import { eq, inArray, sql, getTableName } from "drizzle-orm";
import {
  db,
  adminSettingsTable,
  profilesTable,
  badgesTable,
  sudokuGamesTable,
  memoryGamesTable,
  jigsawGamesTable,
  wordSearchGamesTable,
  minesweeperGamesTable,
  slidePuzzleGamesTable,
  quizGamesTable,
  oddImageGamesTable,
  memoryOrderGamesTable,
  mahjongGamesTable,
  game2048GamesTable,
  jumbleGamesTable,
  snakeGamesTable,
  pipeConnectGamesTable,
  ballRollGamesTable,
  mazeGamesTable,
  mathsOperatorGamesTable,
  lightConnectGamesTable,
  aptitudeGamesTable,
  boxPushGamesTable,
  liquidTubeGamesTable,
  ballSortGamesTable,
  numberSumsGamesTable,
  nonogramGamesTable,
  findNumberGamesTable,
  solitaireGamesTable,
  spiderGamesTable,
  freecellGamesTable,
  pyramidGamesTable,
  tripeaksGamesTable,
  crescentGamesTable,
  colorLoopsGamesTable,
  colorFillGamesTable,
  colorBallsGamesTable,
  tensGamesTable,
  crosswordGamesTable,
  numberSearchGamesTable,
  numberPathGamesTable,
  colorConnectGamesTable,
  mastermindGamesTable,
  typingRushGamesTable,
  shikakuGamesTable,
  ringSortGamesTable,
  boltSortGamesTable,
  trafficJamGamesTable,
  parkingLotGamesTable,
  animalEscapeGamesTable,
} from "@workspace/db";
import { logger } from "../lib/logger";

export const FESTIVE_EVENT_KEY = "festive_event";

const DEFAULT_GEMS: [number, number, number] = [50, 30, 15];

export interface FestiveEventConfig {
  enabled: boolean;
  name: string;
  startIso: string;
  endIso: string;
  gems: [number, number, number];
  frameImageUrl: string | null;
  backgroundImageUrl: string | null;
}

export interface FestiveEvent extends FestiveEventConfig {
  start: Date;
  end: Date;
}

export type FestivePhase = "disabled" | "upcoming" | "active" | "ended";

function parseHttpUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (trimmed.length === 0 || trimmed.length > 1000) return null;
  // Same-origin absolute paths (e.g. /festive/frame.webp) are allowed.
  if (trimmed.startsWith("/")) return trimmed;
  try {
    const url = new URL(trimmed);
    return url.protocol === "https:" || url.protocol === "http:" ? trimmed : null;
  } catch {
    return null;
  }
}

function sanitizeGems(value: unknown): [number, number, number] {
  if (Array.isArray(value) && value.length >= 3) {
    const gems = value.slice(0, 3).map((v) =>
      typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.min(100000, Math.floor(v))) : 0,
    ) as [number, number, number];
    return gems;
  }
  return [...DEFAULT_GEMS];
}

// Validates the admin_settings "festive_event" payload. Returns null when the
// event is missing or its dates are unusable.
export function sanitizeFestiveEvent(value: unknown): FestiveEventConfig | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const src = value as Record<string, unknown>;

  const start = new Date(typeof src.startDate === "string" ? src.startDate : "");
  const end = new Date(typeof src.endDate === "string" ? src.endDate : "");
  if (isNaN(start.getTime()) || isNaN(end.getTime()) || start.getTime() >= end.getTime()) {
    return null;
  }

  const name = typeof src.name === "string" && src.name.trim().length > 0
    ? src.name.trim().slice(0, 80)
    : "Festival";

  return {
    enabled: src.enabled === true,
    name,
    startIso: start.toISOString(),
    endIso: end.toISOString(),
    gems: sanitizeGems(src.gems),
    frameImageUrl: parseHttpUrl(src.frameImageUrl),
    backgroundImageUrl: parseHttpUrl(src.backgroundImageUrl),
  };
}

export async function getFestiveEvent(): Promise<FestiveEvent | null> {
  try {
    const [row] = await db
      .select()
      .from(adminSettingsTable)
      .where(eq(adminSettingsTable.key, FESTIVE_EVENT_KEY));
    const config = sanitizeFestiveEvent(row?.value);
    if (!config) return null;
    return { ...config, start: new Date(config.startIso), end: new Date(config.endIso) };
  } catch {
    return null;
  }
}

export function festivePhase(event: FestiveEvent | null, now: Date = new Date()): FestivePhase {
  if (!event || !event.enabled) return "disabled";
  if (now.getTime() < event.start.getTime()) return "upcoming";
  if (now.getTime() < event.end.getTime()) return "active";
  return "ended";
}

export function festivePeriod(event: FestiveEvent): string {
  return `festive|${event.startIso}|${event.endIso}`;
}

// ─── Aggregation ─────────────────────────────────────────────────────────────
// Same game set and completion rules as utils/awards.ts, expressed as one
// UNION ALL so a custom date range can be scored in a single round trip.

interface GameTableSpec {
  name: string;
  condition: string;
}

const GAME_TABLE_SPECS: GameTableSpec[] = [
  { name: getTableName(sudokuGamesTable), condition: "status = 'completed'" },
  { name: getTableName(memoryGamesTable), condition: "status = 'completed'" },
  { name: getTableName(jigsawGamesTable), condition: "status = 'completed'" },
  { name: getTableName(wordSearchGamesTable), condition: "status = 'completed'" },
  { name: getTableName(minesweeperGamesTable), condition: "status = 'completed'" },
  { name: getTableName(slidePuzzleGamesTable), condition: "status = 'completed'" },
  { name: getTableName(quizGamesTable), condition: "status = 'completed'" },
  { name: getTableName(oddImageGamesTable), condition: "status = 'completed'" },
  { name: getTableName(memoryOrderGamesTable), condition: "status = 'completed'" },
  { name: getTableName(mahjongGamesTable), condition: "status = 'completed'" },
  { name: getTableName(game2048GamesTable), condition: "status = 'completed'" },
  { name: getTableName(jumbleGamesTable), condition: "status = 'completed'" },
  { name: getTableName(snakeGamesTable), condition: "status = 'completed'" },
  { name: getTableName(pipeConnectGamesTable), condition: "status = 'completed'" },
  { name: getTableName(ballRollGamesTable), condition: "status = 'completed'" },
  { name: getTableName(mazeGamesTable), condition: "status = 'completed'" },
  { name: getTableName(mathsOperatorGamesTable), condition: "status = 'completed'" },
  { name: getTableName(lightConnectGamesTable), condition: "status = 'completed'" },
  { name: getTableName(aptitudeGamesTable), condition: "status = 'completed'" },
  { name: getTableName(boxPushGamesTable), condition: "status = 'completed'" },
  { name: getTableName(liquidTubeGamesTable), condition: "status = 'completed'" },
  { name: getTableName(ballSortGamesTable), condition: "status = 'completed'" },
  { name: getTableName(numberSumsGamesTable), condition: "status = 'completed'" },
  { name: getTableName(nonogramGamesTable), condition: "status = 'completed'" },
  { name: getTableName(findNumberGamesTable), condition: "status = 'completed'" },
  { name: getTableName(solitaireGamesTable), condition: "status = 'completed'" },
  { name: getTableName(spiderGamesTable), condition: "status = 'completed'" },
  { name: getTableName(freecellGamesTable), condition: "status = 'completed'" },
  { name: getTableName(pyramidGamesTable), condition: "status = 'completed'" },
  { name: getTableName(tripeaksGamesTable), condition: "status = 'completed'" },
  { name: getTableName(crescentGamesTable), condition: "status = 'completed'" },
  { name: getTableName(colorLoopsGamesTable), condition: "status = 'completed'" },
  { name: getTableName(colorFillGamesTable), condition: "status = 'completed'" },
  { name: getTableName(colorBallsGamesTable), condition: "status = 'completed'" },
  { name: getTableName(tensGamesTable), condition: "status = 'completed'" },
  { name: getTableName(crosswordGamesTable), condition: "status = 'completed'" },
  { name: getTableName(numberSearchGamesTable), condition: "status = 'completed'" },
  { name: getTableName(numberPathGamesTable), condition: "status = 'completed'" },
  { name: getTableName(colorConnectGamesTable), condition: "status = 'completed'" },
  { name: getTableName(mastermindGamesTable), condition: "solved = true" },
  { name: getTableName(typingRushGamesTable), condition: "status = 'completed'" },
  { name: getTableName(shikakuGamesTable), condition: "status = 'completed'" },
  { name: getTableName(ringSortGamesTable), condition: "status = 'completed'" },
  { name: getTableName(boltSortGamesTable), condition: "status = 'completed'" },
  { name: getTableName(trafficJamGamesTable), condition: "status = 'completed'" },
  { name: getTableName(parkingLotGamesTable), condition: "status = 'completed'" },
  { name: getTableName(animalEscapeGamesTable), condition: "status = 'completed'" },
];

export interface FestiveTotal {
  profileId: number;
  points: number;
  games: number;
}

// Points + game counts per profile across every game, within [start, end).
// Only non-tester profiles are included.
export async function fetchFestiveTotals(start: Date, end: Date): Promise<FestiveTotal[]> {
  const startIso = start.toISOString();
  const endIso = end.toISOString();

  const union = GAME_TABLE_SPECS.map(
    (spec) =>
      `SELECT profile_id, points FROM ${spec.name} WHERE ${spec.condition} ` +
      `AND profile_id IS NOT NULL AND completed_at >= '${startIso}' AND completed_at < '${endIso}'`,
  ).join(" UNION ALL ");

  const query = sql.raw(`
    SELECT t.profile_id AS "profileId",
           COALESCE(SUM(t.points), 0)::bigint AS points,
           COUNT(*)::int AS games
    FROM (${union}) t
    JOIN profiles p ON p.id = t.profile_id AND p.is_tester = false
    GROUP BY t.profile_id
    ORDER BY points DESC, games DESC
    LIMIT 100
  `);

  const result = await db.execute<{ profileId: number; points: string | number; games: number }>(query);
  const rows = (result as unknown as { rows?: { profileId: number; points: string | number; games: number }[] }).rows
    ?? (result as unknown as { profileId: number; points: string | number; games: number }[]);

  return (rows ?? []).map((row) => ({
    profileId: Number(row.profileId),
    points: Number(row.points ?? 0),
    games: Number(row.games ?? 0),
  }));
}

export interface FestiveEntry {
  profileId: number;
  rank: number;
  username: string;
  avatar: string | null;
  xp: number;
  totalPoints: number;
  games: number;
}

export async function fetchFestiveLeaderboard(event: FestiveEvent, limit = 50): Promise<FestiveEntry[]> {
  const totals = (await fetchFestiveTotals(event.start, event.end)).slice(0, limit);
  if (totals.length === 0) return [];

  const profiles = await db
    .select({
      id: profilesTable.id,
      username: profilesTable.username,
      avatar: profilesTable.avatar,
      xp: profilesTable.xp,
    })
    .from(profilesTable)
    .where(inArray(profilesTable.id, totals.map((t) => t.profileId)));
  const byId = new Map(profiles.map((p) => [p.id, p]));

  return totals.map((t, i) => {
    const p = byId.get(t.profileId);
    return {
      profileId: t.profileId,
      rank: i + 1,
      username: p?.username ?? "Player",
      avatar: p?.avatar ?? null,
      xp: p?.xp ?? 0,
      totalPoints: t.points,
      games: t.games,
    };
  });
}

const FESTIVE_BADGE_TYPES = ["festive_1st", "festive_2nd", "festive_3rd"] as const;

// Awards top-3 badges + configured gems once the event has ended. Idempotent —
// the (badgeType, tournamentPeriod) pair makes repeat calls no-ops.
export async function maybeAwardFestiveBadges(): Promise<void> {
  const event = await getFestiveEvent();
  if (!event || !event.enabled) return;
  if (Date.now() <= event.end.getTime()) return;

  const period = festivePeriod(event);
  const existing = await db
    .select({ id: badgesTable.id })
    .from(badgesTable)
    .where(eq(badgesTable.tournamentPeriod, period))
    .limit(1);
  if (existing.length > 0) return;

  const totals = await fetchFestiveTotals(event.start, event.end);
  const top3 = totals.slice(0, 3);
  if (top3.length === 0) {
    logger.info({ period }, "Festive event ended with no scores — no badges awarded");
    return;
  }

  for (let i = 0; i < top3.length; i++) {
    const { profileId, points } = top3[i];
    const gems = event.gems[i] ?? 0;

    const inserted = await db
      .insert(badgesTable)
      .values({
        profileId,
        badgeType: FESTIVE_BADGE_TYPES[i],
        tournamentPeriod: period,
        totalPoints: points,
        shareToken: crypto.randomUUID(),
      })
      .onConflictDoNothing()
      .returning({ id: badgesTable.id });

    if (inserted.length > 0) {
      if (gems > 0) {
        await db
          .update(profilesTable)
          .set({ gems: sql`${profilesTable.gems} + ${gems}` })
          .where(eq(profilesTable.id, profileId));
      }
      logger.info(
        { period, event: event.name, place: i + 1, profileId, points, gems },
        "Festive badge awarded",
      );
    }
  }
}
