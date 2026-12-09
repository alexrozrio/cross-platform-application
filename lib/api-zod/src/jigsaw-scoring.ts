export const JIGSAW_BASE_POINTS: Record<number, number> = {
  2: 350,
  3: 600,
  4: 1_000,
  5: 2_000,
};

export const JIGSAW_PAR_SECONDS: Record<number, number> = {
  2: 45,
  3: 90,
  4: 150,
  5: 240,
};

export const JIGSAW_XP_BY_GRID_SIZE: Record<number, number> = {
  2: 1,
  3: 2,
  4: 3,
  5: 4,
};

export const JIGSAW_GEMS_BY_GRID_SIZE: Record<number, number> = {
  2: 1,
  3: 2,
  4: 3,
  5: 3,
};

export function calculateJigsawPoints(
  gridSize: number,
  elapsedSeconds: number,
  moves: number,
  tipsUsed: number,
): number {
  const base = JIGSAW_BASE_POINTS[gridSize] ?? 100;
  const par = JIGSAW_PAR_SECONDS[gridSize] ?? 45;
  const timeBonus = Math.max(0, (par - elapsedSeconds) / par) * 0.5;
  const extraMoves = Math.max(0, moves - gridSize * gridSize);
  const movePenalty = Math.max(0.5, 1 - 0.02 * extraMoves);
  const tipPenalty = Math.max(0.5, 1 - 0.1 * tipsUsed);

  return Math.max(10, Math.round(base * (1 + timeBonus) * movePenalty * tipPenalty));
}

export function getJigsawXpEarned(gridSize: number): number {
  return JIGSAW_XP_BY_GRID_SIZE[gridSize] ?? 1;
}

export function getJigsawGemsEarned(gridSize: number): number {
  return JIGSAW_GEMS_BY_GRID_SIZE[gridSize] ?? 1;
}
