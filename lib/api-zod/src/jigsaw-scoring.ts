import { getLevelBase, moveRatioBonus, scoreLevel, speedBonus, type CanonicalLevel } from "./level-points";

export const JIGSAW_PAR_SECONDS: Record<number, number> = {
  2: 45,
  3: 90,
  4: 150,
  5: 240,
};

// Grid size is Jigsaw's progression axis (assist level never affects scoring).
export const JIGSAW_SIZE_LEVEL: Record<number, CanonicalLevel> = {
  2: "easy",
  3: "medium",
  4: "hard",
  5: "expert",
};

// Base points by grid size only.
export const JIGSAW_BASE_POINTS: Record<number, number> = Object.fromEntries(
  [2, 3, 4, 5].map((size) => [size, getLevelBase("jigsaw", JIGSAW_SIZE_LEVEL[size], JIGSAW_PAR_SECONDS[size])]),
);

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
  const par = JIGSAW_PAR_SECONDS[gridSize] ?? 45;
  const timeBonus = speedBonus(par, elapsedSeconds);
  const moveBonus = moveRatioBonus(gridSize * gridSize, moves);
  const penalty = Math.max(0.5, 1 - Math.max(0, tipsUsed) * 0.1);

  return scoreLevel({
    game: "jigsaw",
    level: JIGSAW_SIZE_LEVEL[gridSize] ?? "easy",
    baseKey: String(gridSize),
    parSeconds: par,
    timeBonus,
    moveBonus,
    penalty,
  });
}

export function getJigsawXpEarned(gridSize: number): number {
  return JIGSAW_XP_BY_GRID_SIZE[gridSize] ?? 1;
}

export function getJigsawGemsEarned(gridSize: number): number {
  return JIGSAW_GEMS_BY_GRID_SIZE[gridSize] ?? 1;
}
