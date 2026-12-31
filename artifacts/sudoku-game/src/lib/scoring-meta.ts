// ─── Unified scoring metadata for UI copy ─────────────────────────────────────
// The authoritative formula lives in @workspace/api-zod/level-points and is
// used by the API routes. This module only supplies the same per-game par
// times for leaderboard/help tables; it does not calculate awarded points.

import { getLevelBase, LEVEL_ANCHOR, timeScale, type CanonicalLevel } from "@workspace/api-zod/level-points";

export const CANONICAL_LEVELS: CanonicalLevel[] = ["easy", "medium", "hard", "expert"];

/** Par/benchmark seconds in progression order ① → ④ for every four-tier game. */
export const GAME_PAR_SECONDS: Record<string, [number, number, number, number]> = {
  "animal-escape": [120, 240, 420, 600],
  aptitude: [120, 200, 320, 460],
  "ball-roll": [60, 120, 240, 420],
  "ball-sort": [120, 240, 420, 600],
  "bolt-sort": [120, 240, 420, 600],
  "box-push": [120, 240, 420, 600],
  "color-balls": [150, 300, 480, 720],
  "color-connect": [120, 240, 420, 720],
  "color-fill": [120, 240, 420, 600],
  "color-loops": [120, 240, 420, 600],
  crescent: [600, 900, 1200, 1500],
  crossword: [180, 300, 480, 720],
  "find-number": [90, 150, 300, 600],
  freecell: [900, 1200, 1500, 1800],
  "game-2048": [600, 1500, 2700, 4500],
  jigsaw: [45, 90, 150, 240],
  jumble: [180, 300, 420, 600],
  "light-connect": [90, 180, 360, 600],
  "liquid-tube": [120, 240, 420, 600],
  mahjong: [300, 600, 900, 1500],
  mastermind: [120, 180, 300, 420],
  "maths-operator": [180, 300, 420, 600],
  maze: [90, 180, 360, 600],
  memory: [25, 60, 120, 300],
  "memory-order": [120, 180, 300, 420],
  minesweeper: [90, 180, 360, 600],
  nonogram: [240, 400, 600, 900],
  "number-path": [120, 240, 420, 720],
  "number-search": [120, 240, 420, 720],
  "number-sums": [150, 300, 540, 900],
  "odd-image": [120, 180, 300, 420],
  "parking-lot": [75, 150, 240, 360],
  "pipe-connect": [90, 180, 360, 600],
  pyramid: [600, 900, 1200, 1500],
  quiz: [120, 180, 240, 300],
  "ring-sort": [120, 240, 420, 600],
  rubiks: [60, 300, 900, 1800],
  shikaku: [120, 240, 420, 600],
  "slide-puzzle": [90, 300, 1200, 2700],
  snake: [180, 300, 420, 600],
  solitaire: [600, 900, 1200, 1500],
  spider: [900, 1200, 1500, 1800],
  tens: [120, 240, 360, 540],
  "traffic-jam": [120, 240, 420, 600],
  tripeaks: [600, 900, 1200, 1500],
  "typing-rush": [90, 120, 180, 240],
  "word-search": [120, 240, 420, 720],
};

export function gameBasePoints(game: string): number[] {
  const pars = GAME_PAR_SECONDS[game] ?? [90, 180, 360, 600];
  return CANONICAL_LEVELS.map((level, i) => getLevelBase(game, level, pars[i]));
}

export const SUDOKU_GRID_SIZES = [3, 4, 6, 9, 16] as const;
export const SUDOKU_PAR_SECONDS: Record<number, number> = {
  3: 120,
  4: 300,
  6: 600,
  9: 900,
  16: 2700,
};

/** Sudoku bases by grid size, then Easy → Expert difficulty. */
export function sudokuBasePoints(gridSize: number): number[] {
  const par = SUDOKU_PAR_SECONDS[gridSize] ?? 900;
  return CANONICAL_LEVELS.map((level) => getLevelBase("sudoku", level, par));
}

export const SCORING_MODEL = {
  anchors: LEVEL_ANCHOR,
  timeScale,
  winRange: "0.60–1.20× base",
  lossRange: "0–0.25× base",
  floor: 10,
} as const;
