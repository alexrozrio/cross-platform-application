// ─── Unified two-axis level scoring ────────────────────────────────────────────
// Every game/level base is derived from two independent axes:
//
//   Base(game, level) = LEVEL_ANCHOR[level] × EFFORT[game] × TIME_SCALE(par)
//
// 1. Difficulty effort — LEVEL_ANCHOR is the dominant axis (250 / 450 / 750 /
//    1200), while EFFORT (0.85–1.30) ranks games once by cognitive difficulty
//    and never by duration.
// 2. Time commitment — TIME_SCALE (0.85–1.15) is a gentle logarithmic adjustment
//    from the level's par/median completion time, so quick games and long games
//    don't earn identical points while the gap stays within ~2× at any level.
//
// Performance is scored on one shared curve for all 48 games:
//   win     = Base × (0.60 + 0.40·efficiency) × (1 + 0.10·timeBonus + 0.10·moveBonus) × penalty
//   loss    = Base × 0.25·efficiency × penalty
// with a floor of 10 points for any positive score and 0 for zero progress.
// Win range: 0.60–1.20× Base; loss range: 0–0.25× Base.

export type CanonicalLevel = "easy" | "medium" | "hard" | "expert";

export const LEVEL_ANCHOR: Record<CanonicalLevel, number> = {
  easy: 250,
  medium: 450,
  hard: 750,
  expert: 1200,
};

export const DEFAULT_PAR_SECONDS: Record<CanonicalLevel, number> = {
  easy: 90,
  medium: 180,
  hard: 360,
  expert: 600,
};

/** Cognitive difficulty per game, independent of how long a round takes. */
export const GAME_EFFORT: Record<string, number> = {
  "animal-escape": 1.0,
  aptitude: 1.05,
  "ball-roll": 0.85,
  "ball-sort": 0.85,
  "bolt-sort": 0.9,
  "box-push": 1.15,
  "color-balls": 0.85,
  "color-connect": 0.9,
  "color-fill": 1.0,
  "color-loops": 0.85,
  crescent: 1.05,
  crossword: 1.1,
  "find-number": 0.9,
  freecell: 1.15,
  "game-2048": 1.0,
  jigsaw: 0.95,
  jumble: 1.0,
  "light-connect": 0.85,
  "liquid-tube": 0.9,
  mahjong: 1.2,
  mastermind: 1.2,
  "maths-operator": 1.05,
  maze: 0.95,
  memory: 1.0,
  "memory-order": 1.1,
  minesweeper: 1.15,
  nonogram: 1.15,
  "number-path": 0.9,
  "number-search": 0.9,
  "number-sums": 1.0,
  "odd-image": 0.9,
  "parking-lot": 0.9,
  "pipe-connect": 0.85,
  pyramid: 0.95,
  quiz: 1.0,
  "ring-sort": 0.9,
  rubiks: 1.3,
  shikaku: 1.15,
  "slide-puzzle": 1.15,
  snake: 0.85,
  solitaire: 1.0,
  spider: 1.3,
  sudoku: 1.3,
  tens: 0.95,
  "traffic-jam": 1.1,
  tripeaks: 0.85,
  "typing-rush": 1.0,
  "word-search": 0.95,
};

const LEVEL_ALIASES: Record<string, CanonicalLevel> = {
  beginner: "easy",
  intermediate: "medium",
  advanced: "hard",
};

export function canonicalLevel(level: string): CanonicalLevel {
  const key = String(level).toLowerCase();
  if (key === "easy" || key === "medium" || key === "hard" || key === "expert") return key;
  return LEVEL_ALIASES[key] ?? "easy";
}

/**
 * Server-only hook for admin_settings base-point overrides. The frontend never
 * installs a resolver, so it always sees built-in defaults. The API installs a
 * resolver backed by its cached admin_settings row.
 */
export type BaseOverrideResolver = (fullKey: string) => number | undefined;
let baseOverrideResolver: BaseOverrideResolver | null = null;

export function setBaseOverrideResolver(resolver: BaseOverrideResolver | null): void {
  baseOverrideResolver = resolver;
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

/** 0.85 at 90s par, 1.00 at ~380s, 1.15 at 1500s par. */
export function timeScale(parSeconds: number): number {
  const par = Number.isFinite(parSeconds) && parSeconds > 0 ? parSeconds : 90;
  return Math.min(1.15, Math.max(0.85, 0.85 + 0.3 * Math.log(par / 90) / Math.log(1500 / 90)));
}

export function getLevelBase(
  game: string,
  level: CanonicalLevel | string,
  parSeconds?: number,
  /** Exact variant key for games whose tiers are board sizes/puzzle ids. */
  baseKey?: string,
): number {
  const canonical = canonicalLevel(level);
  const overrideKey = baseKey ?? canonical;
  const override = baseOverrideResolver?.(`${game}:${overrideKey}`);
  if (typeof override === "number" && Number.isFinite(override) && override >= 0) {
    return Math.round(override);
  }
  const effort = GAME_EFFORT[game] ?? 1;
  const par = parSeconds ?? DEFAULT_PAR_SECONDS[canonical];
  return Math.round(LEVEL_ANCHOR[canonical] * effort * timeScale(par));
}

/** Speed bonus: 1 at zero elapsed, 0 at or beyond par. */
export function speedBonus(parSeconds: number, elapsedSeconds: number): number {
  const par = Math.max(1, parSeconds);
  return clamp01((par - Math.max(0, elapsedSeconds)) / par);
}

/** Move/attempt efficiency: 1 when moves <= parMoves, decaying toward 0. */
export function moveRatioBonus(parMoves: number, moves: number): number {
  return clamp01(parMoves / Math.max(1, moves));
}

export interface LevelScoreOptions {
  game: string;
  level: CanonicalLevel | string;
  parSeconds?: number;
  /** Exact variant key for board-size/puzzle tiers; defaults to canonical level. */
  baseKey?: string;
  /** 0..1 completion, accuracy, or achievement ratio (default 1). */
  efficiency?: number;
  /** 0..1 speed bonus (default 0). */
  timeBonus?: number;
  /** 0..1 move/attempt efficiency bonus (default 0). */
  moveBonus?: number;
  /** Abandoned/lost rounds earn a quarter of the equivalent performance. */
  won?: boolean;
  /** 0..1 penalty multiplier for hints, mistakes, undos, tips (default 1). */
  penalty?: number;
}

export function levelMultiplier(options: Omit<LevelScoreOptions, "game" | "level" | "parSeconds">): number {
  const eff = clamp01(options.efficiency ?? 1);
  const timeBonus = clamp01(options.timeBonus ?? 0);
  const moveBonus = clamp01(options.moveBonus ?? 0);
  const penalty = clamp01(options.penalty ?? 1);
  return options.won === false
    ? 0.25 * eff * penalty
    : (0.6 + 0.4 * eff) * (1 + 0.1 * timeBonus + 0.1 * moveBonus) * penalty;
}

export function scoreLevel(options: LevelScoreOptions): number {
  const base = getLevelBase(options.game, options.level, options.parSeconds, options.baseKey);
  if (base <= 0) return 0;
  const multiplier = levelMultiplier(options);
  if (multiplier <= 0) return 0;
  return Math.max(10, Math.round(base * multiplier));
}
