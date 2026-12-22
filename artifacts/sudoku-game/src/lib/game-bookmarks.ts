// Bookmarkable game-level URLs: /<game>/<level> redirects into the query-param
// auto-start mechanism every game page already implements for daily-challenge
// and friend-challenge links (?start=1&difficulty=…, ?level=…, ?gridSize=…,
// ?puzzle=…). URL slugs are the canonical Easy/Medium/Hard/Expert names; raw
// internal ids are accepted as aliases where they don't collide with a
// canonical slug. Internal ids are never renamed — they are stored in DB
// stats, challenges, and URLs.

export type GameBookmarkParam = "difficulty" | "level" | "puzzle" | "gridSize";
export type GameBookmarkAutoStart = "start" | "play" | "none";

export interface GameBookmarkGame {
  /** Query param the game page reads for its level. */
  param: GameBookmarkParam;
  /**
   * "start" → ?start=1 (accepted by every difficulty/level game; avoids the
   * play=1 resume-saved-game side effect in odd-images/memory-order/mahjong).
   * "play"  → ?play=1 (jigsaw only auto-starts on play=1).
   * "none"  → no flag (rubiks auto-starts on ?puzzle= alone).
   */
  autoStart: GameBookmarkAutoStart;
  /** URL slug (lowercased) → internal level value for the query param. */
  levels: Record<string, string>;
}

const CANONICAL_SLUGS = ["easy", "medium", "hard", "expert"] as const;
type CanonicalSlug = (typeof CANONICAL_SLUGS)[number];

/** Canonical easy/medium/hard/expert slugs mapped to internal level values. */
export function canonicalLevelMap(
  overrides: Partial<Record<CanonicalSlug, string>> = {},
): Record<string, string> {
  const map: Record<string, string> = {};
  for (const slug of CANONICAL_SLUGS) map[slug] = overrides[slug] ?? slug;
  return map;
}

/** Also accept raw internal ids as URL slugs (skipped when they collide with a canonical slug). */
function withInternalAliases(levels: Record<string, string>, ids: string[]): Record<string, string> {
  for (const id of ids) if (!(id in levels)) levels[id] = id;
  return levels;
}

/** Games whose internal difficulty id is already the canonical slug. */
const STANDARD_DIFFICULTY_GAMES = [
  "animal-escape",
  "aptitude",
  "ball-roll",
  "ball-sort",
  "bolt-sort",
  "box-push",
  "color-balls",
  "color-connect",
  "color-fill",
  "color-loops",
  "crescent",
  "crossword",
  "find-number",
  "freecell",
  "jumble",
  "light-connect",
  "liquid-tube",
  "maze",
  "maths-operator",
  "mastermind",
  "number-path",
  "number-search",
  "number-sums",
  "nonogram",
  "parking-lot",
  "pipe-connect",
  "pyramid",
  "ring-sort",
  "shikaku",
  "snake",
  "solitaire",
  "spider",
  "tens",
  "traffic-jam",
  "tripeaks",
  "typing-rush",
] as const;

/** Games that read ?level= instead of ?difficulty= (ids are canonical). */
const LEVEL_PARAM_GAMES = ["mahjong", "memory-order", "odd-images"] as const;

function standardGame(param: GameBookmarkParam, autoStart: GameBookmarkAutoStart, levels: Record<string, string>): GameBookmarkGame {
  return { param, autoStart, levels };
}

export const GAME_BOOKMARK_GAMES: Record<string, GameBookmarkGame> = Object.fromEntries([
  ...STANDARD_DIFFICULTY_GAMES.map((game) => [
    game,
    standardGame("difficulty", "start", canonicalLevelMap()),
  ]),
  ...LEVEL_PARAM_GAMES.map((game) => [
    game,
    standardGame("level", "start", canonicalLevelMap()),
  ]),
  // Internal ids are shifted one tier vs the canonical labels
  // (beginner→Easy, easy→Medium, medium→Hard, hard→Expert).
  ["minesweeper", standardGame("difficulty", "start", withInternalAliases(
    canonicalLevelMap({ easy: "beginner", medium: "easy", hard: "medium", expert: "hard" }),
    ["beginner"],
  ))],
  ["word-search", standardGame("difficulty", "start", withInternalAliases(
    canonicalLevelMap({ easy: "beginner", medium: "easy", hard: "medium", expert: "hard" }),
    ["beginner"],
  ))],
  // Grid-size difficulties.
  ["slide-puzzle", standardGame("difficulty", "start", withInternalAliases(
    canonicalLevelMap({ easy: "2x2", medium: "3x3", hard: "4x4", expert: "5x5" }),
    ["2x2", "3x3", "4x4", "5x5"],
  ))],
  ["game-2048", standardGame("difficulty", "start", withInternalAliases(
    canonicalLevelMap({ easy: "3x3", medium: "4x4", hard: "5x5", expert: "6x6" }),
    ["3x3", "4x4", "5x5", "6x6"],
  ))],
  // Jigsaw "levels" are grid sizes 2–5 (Easy–Expert per JIGSAW_SIZE_NAMES);
  // it auto-starts on ?play=1&gridSize=n.
  ["jigsaw", standardGame("gridSize", "play", withInternalAliases(
    canonicalLevelMap({ easy: "2", medium: "3", hard: "4", expert: "5" }),
    ["2", "3", "4", "5"],
  ))],
  // Rubik's variants: easy=2x2, medium=3x3, hard=pyraminx, expert=4x4;
  // it auto-starts on ?puzzle=<id> with no flag.
  ["rubiks", standardGame("puzzle", "none", withInternalAliases(
    canonicalLevelMap({ easy: "2x2", medium: "3x3", hard: "pyraminx", expert: "4x4" }),
    ["2x2", "3x3", "pyraminx", "4x4"],
  ))],
] as [string, GameBookmarkGame][]);

export const BOOKMARK_GAME_SLUGS: ReadonlySet<string> = new Set(Object.keys(GAME_BOOKMARK_GAMES));

/** Quiz uses ?level= with canonical ids, but its path is /quiz/:subject/:level. */
export const QUIZ_BOOKMARK_LEVELS: Record<string, string> = canonicalLevelMap();

/** Resolve a URL level slug to the internal value the game expects, or null. */
export function resolveBookmarkLevel(game: string, slug: string): string | null {
  const def = GAME_BOOKMARK_GAMES[game];
  if (!def) return null;
  return def.levels[slug.toLowerCase()] ?? null;
}

/**
 * Build the redirect target for /<game>/<level>. Unknown games or invalid
 * level slugs fall back to the plain game landing page.
 */
export function bookmarkUrlFor(game: string, levelSlug: string): string {
  const def = GAME_BOOKMARK_GAMES[game];
  const value = def?.levels[levelSlug.toLowerCase()];
  if (!def || !value) return `/${game}`;
  const params = new URLSearchParams();
  if (def.autoStart === "start") params.set("start", "1");
  if (def.autoStart === "play") params.set("play", "1");
  params.set(def.param, value);
  return `/${game}?${params.toString()}`;
}
