// ─── Sudoku points & gems ─────────────────────────────────────────────────────
// Sudoku uses the shared two-axis level base (level anchor × game effort ×
// par-time scale) via @workspace/api-zod/level-points, with its grid-size par
// times distinguishing 3×3 through 16×16 boards.

import { scoreLevel, speedBonus } from "@workspace/api-zod/level-points";

export type GameType = "sudoku";

// Par time (seconds) by grid size
const SUDOKU_PAR: Record<number, number> = {
  3: 120,
  4: 300,
  6: 600,
  9: 900,
  16: 2700,
};

// Gems earned per difficulty tier
const GEMS_BY_DIFFICULTY: Record<string, number> = {
  easy: 1,
  medium: 2,
  hard: 3,
  expert: 3,
};

export function calcPoints(
  gridSize: number,
  difficulty: string,
  elapsedSeconds: number,
  mistakeCount: number,
  hintsUsed: number,
  gameType: GameType = "sudoku",
): number {
  void gameType;
  const par = SUDOKU_PAR[gridSize] ?? 900;
  const mistakePenalty = Math.max(0.5, 1 - 0.05 * mistakeCount);
  const hintPenalty = Math.max(0.7, 1 - 0.1 * hintsUsed);
  return scoreLevel({
    game: "sudoku",
    level: difficulty,
    baseKey: `${gridSize}:${difficulty}`,
    parSeconds: par,
    timeBonus: speedBonus(par, elapsedSeconds),
    penalty: mistakePenalty * hintPenalty,
  });
}

/**
 * How many gems a Sudoku completion is worth.
 *
 * The API route uses the difficulty form. The numeric form is retained for
 * compatibility with the standalone API's point-based reward contract and
 * older callers/tests.
 */
export function calcGems(difficulty: string): number;
export function calcGems(points: number): number;
export function calcGems(difficultyOrPoints: string | number): number {
  if (typeof difficultyOrPoints === "number") {
    return Math.max(1, Math.floor(difficultyOrPoints / 5000));
  }
  return GEMS_BY_DIFFICULTY[difficultyOrPoints] ?? 1;
}
