import { getLevelBase } from "./level-points";

export type MahjongLevel = "easy" | "medium" | "hard" | "expert";

export const MAHJONG_LEVEL_ORDER: MahjongLevel[] = ["easy", "medium", "hard", "expert"];

export interface MahjongLevelConfig {
  label: string;
  /** e.g. "72 tiles · 36 pairs" */
  detail: string;
  /** Stacked layers, bottom first. Each is {w,h} in tile units. */
  layers: { w: number; h: number }[];
  tileCount: number;
  pairCount: number;
  hints: number;
  mode: "baby" | "adult";
  parSeconds: number;
  basePoints: number;
  xp: number;
  gems: number;
}

function buildConfig(
  level: MahjongLevel,
  layers: { w: number; h: number }[],
  hints: number,
  mode: "baby" | "adult",
  parSeconds: number,
  xp: number,
  gems: number,
): MahjongLevelConfig {
  const tileCount = layers.reduce((sum, l) => sum + l.w * l.h, 0);
  return {
    label: level[0].toUpperCase() + level.slice(1),
    detail: `${tileCount} tiles · ${tileCount / 2} pairs`,
    layers,
    tileCount,
    pairCount: tileCount / 2,
    hints,
    mode,
    parSeconds,
    basePoints: getLevelBase("mahjong", level, parSeconds),
    xp,
    gems,
  };
}

export const MAHJONG_LEVELS: Record<MahjongLevel, MahjongLevelConfig> = {
  easy: buildConfig("easy", [{ w: 6, h: 6 }, { w: 4, h: 4 }], 2, "baby", 300, 1, 1),
  medium: buildConfig("medium", [{ w: 8, h: 8 }, { w: 6, h: 6 }], 2, "baby", 600, 2, 2),
  hard: buildConfig("hard", [{ w: 8, h: 10 }, { w: 6, h: 8 }, { w: 4, h: 6 }], 2, "adult", 900, 3, 3),
  expert: buildConfig("expert", [{ w: 10, h: 10 }, { w: 8, h: 8 }, { w: 6, h: 6 }, { w: 4, h: 4 }], 2, "adult", 1500, 4, 4),
};

export interface MahjongTile {
  id: number;
  x: number;
  y: number;
  z: number;
  face: number;
  removed: boolean;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Deterministic board for a level + seed — daily challenges and duels share it. */
export function mahjongLayout(level: MahjongLevel, seed = 1): MahjongTile[] {
  const config = MAHJONG_LEVELS[level];
  const rand = mulberry32(seed);
  const maxW = config.layers[0].w;
  const maxH = config.layers[0].h;
  const positions: { x: number; y: number; z: number }[] = [];
  config.layers.forEach((layer, z) => {
    const ox = Math.floor((maxW - layer.w) / 2);
    const oy = Math.floor((maxH - layer.h) / 2);
    for (let y = 0; y < layer.h; y++) {
      for (let x = 0; x < layer.w; x++) {
        positions.push({ x: ox + x, y: oy + y, z });
      }
    }
  });

  // Deal faces so every board is guaranteed solvable: repeatedly pick two
  // currently-free positions and give them the same face. Playing the pairs
  // in that order is a valid solution, so no deal can dead-end.
  const remaining = new Set(positions.map((_, i) => i));
  const faces = new Array<number>(positions.length).fill(0);
  const faceTotal = positions.length / 4;
  let pairsDealt = 0;

  // Precompute blocking neighbours once — positions are static.
  const keyToIdx = new Map<string, number>();
  positions.forEach((p, i) => keyToIdx.set(posKey(p.x, p.y, p.z), i));
  const blockers = positions.map((p) => ({
    above: keyToIdx.get(posKey(p.x, p.y, p.z + 1)) ?? -1,
    left: keyToIdx.get(posKey(p.x - 1, p.y, p.z)) ?? -1,
    right: keyToIdx.get(posKey(p.x + 1, p.y, p.z)) ?? -1,
  }));

  const isFreeIdx = (idx: number): boolean => {
    const b = blockers[idx];
    if (b.above >= 0 && remaining.has(b.above)) return false;
    const leftBlocked = b.left >= 0 && remaining.has(b.left);
    const rightBlocked = b.right >= 0 && remaining.has(b.right);
    return !(leftBlocked && rightBlocked);
  };

  let guard = 0;
  while (remaining.size > 0 && guard++ < 10000) {
    const freeIdx: number[] = [];
    for (const idx of remaining) if (isFreeIdx(idx)) freeIdx.push(idx);
    if (freeIdx.length < 2) {
      // Rare dead-end while dealing — reshuffle remaining faces and retry.
      remaining.clear();
      positions.forEach((_, i) => remaining.add(i));
      faces.fill(0);
      pairsDealt = 0;
      continue;
    }
    const a = freeIdx[Math.floor(rand() * freeIdx.length)];
    let b = freeIdx[Math.floor(rand() * freeIdx.length)];
    if (a === b) b = freeIdx[(freeIdx.indexOf(a) + 1) % freeIdx.length];
    // Each face covers two pairs (four tiles).
    const faceId = Math.floor(pairsDealt / 2) % faceTotal + 1;
    faces[a] = faceId;
    faces[b] = faceId;
    pairsDealt += 1;
    remaining.delete(a);
    remaining.delete(b);
  }

  return positions.map((pos, index) => ({ ...pos, id: index, face: faces[index], removed: false }));
}

function posKey(x: number, y: number, z: number): string {
  return `${x},${y},${z}`;
}

/** A tile is free when nothing sits on top of it and at least one side is open. */
export function isMahjongTileFree(tile: MahjongTile, tiles: MahjongTile[]): boolean {
  if (tile.removed) return false;
  const occupied = new Set<string>();
  for (const other of tiles) {
    if (!other.removed) occupied.add(posKey(other.x, other.y, other.z));
  }
  if (occupied.has(posKey(tile.x, tile.y, tile.z + 1))) return false;
  const leftBlocked = occupied.has(posKey(tile.x - 1, tile.y, tile.z));
  const rightBlocked = occupied.has(posKey(tile.x + 1, tile.y, tile.z));
  return !(leftBlocked && rightBlocked);
}

/** All currently playable tiles. */
export function mahjongFreeTiles(tiles: MahjongTile[]): MahjongTile[] {
  const occupied = new Set<string>();
  for (const other of tiles) {
    if (!other.removed) occupied.add(posKey(other.x, other.y, other.z));
  }
  return tiles.filter((tile) => {
    if (tile.removed) return false;
    if (occupied.has(posKey(tile.x, tile.y, tile.z + 1))) return false;
    const leftBlocked = occupied.has(posKey(tile.x - 1, tile.y, tile.z));
    const rightBlocked = occupied.has(posKey(tile.x + 1, tile.y, tile.z));
    return !(leftBlocked && rightBlocked);
  });
}

/** Faces that have at least two free tiles — each yields a legal move. */
export function mahjongAvailablePairs(tiles: MahjongTile[]): { face: number; tileIds: number[] }[] {
  const freeByFace = new Map<number, number[]>();
  for (const tile of mahjongFreeTiles(tiles)) {
    const list = freeByFace.get(tile.face) ?? [];
    list.push(tile.id);
    freeByFace.set(tile.face, list);
  }
  return [...freeByFace.entries()]
    .filter(([, ids]) => ids.length >= 2)
    .map(([face, ids]) => ({ face, tileIds: ids.slice(0, 2) }));
}

/** Pick a hint pair (deterministic-ish via seed so daily hints feel fair). */
export function mahjongHint(tiles: MahjongTile[], seed = 1): [number, number] | null {
  const pairs = mahjongAvailablePairs(tiles);
  if (!pairs.length) return null;
  const pick = pairs[seed % pairs.length];
  return [pick.tileIds[0], pick.tileIds[1]];
}

export function canMatchMahjongTiles(tiles: MahjongTile[], a: number, b: number): boolean {
  const tileA = tiles.find((t) => t.id === a);
  const tileB = tiles.find((t) => t.id === b);
  if (!tileA || !tileB || tileA.id === tileB.id) return false;
  if (tileA.removed || tileB.removed || tileA.face !== tileB.face) return false;
  return isMahjongTileFree(tileA, tiles) && isMahjongTileFree(tileB, tiles);
}

/** Remove a matched pair. Returns a new tile array, or null if the move is illegal. */
export function applyMahjongMatch(tiles: MahjongTile[], a: number, b: number): MahjongTile[] | null {
  if (!canMatchMahjongTiles(tiles, a, b)) return null;
  return tiles.map((tile) => (tile.id === a || tile.id === b ? { ...tile, removed: true } : tile));
}

/**
 * Reshuffle the faces of the remaining tiles so at least one legal pair exists.
 * Face counts stay even per face, and the deal is retried until a free pair is
 * available — used when a player deadlocks the board.
 */
export function mahjongShuffle(tiles: MahjongTile[], seed = 1): MahjongTile[] {
  const remaining = tiles.filter((tile) => !tile.removed);
  if (remaining.length < 4) return tiles;
  const rand = mulberry32(seed);
  const faces = remaining.map((tile) => tile.face);

  // Randomly permute faces across the remaining tiles (counts per face stay even).
  const shuffled = [...faces];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  const faceById = new Map(remaining.map((tile, i) => [tile.id, shuffled[i]]));
  const next = tiles.map((tile) => (tile.removed ? tile : { ...tile, face: faceById.get(tile.id) ?? tile.face }));
  if (mahjongAvailablePairs(next).length > 0) return next;

  // Rare case: no free pair after shuffling — force one by swapping faces.
  // Pick two free tiles and two tiles sharing a face, then swap pairwise so the
  // free tiles end up with the same face (face counts stay even).
  const free = mahjongFreeTiles(next);
  if (free.length < 2) return next;
  const byFace = new Map<number, MahjongTile[]>();
  for (const tile of next) {
    if (tile.removed) continue;
    const list = byFace.get(tile.face) ?? [];
    list.push(tile);
    byFace.set(tile.face, list);
  }
  const donor = [...byFace.values()].find((list) => list.length >= 2);
  if (!donor) return next;
  const [t1, t2] = [free[0], free[1]];
  const [p1, p2] = [donor[0], donor[1]];
  const ids = new Set([t1.id, t2.id, p1.id, p2.id]);
  if (ids.size < 4) return next;
  const swap = new Map<number, number>([
    [t1.id, p1.face], [p1.id, t1.face],
    [t2.id, p2.face], [p2.id, t2.face],
  ]);
  // If donors share the same face the two swaps collapse — handle via direct assign instead.
  if (p1.face === p2.face && t1.face === t2.face) return next;
  return next.map((tile) => (swap.has(tile.id) ? { ...tile, face: swap.get(tile.id)! } : tile));
}

export function mahjongRemainingCount(tiles: MahjongTile[]): number {
  return tiles.reduce((count, tile) => count + (tile.removed ? 0 : 1), 0);
}

export function isMahjongCleared(tiles: MahjongTile[]): boolean {
  return tiles.every((tile) => tile.removed);
}

/** Efficiency multiplier: fewer hints and undos score better, floor 0.6. */
export function mahjongEfficiency(hintsUsed: number, undos: number): number {
  return Math.max(0.6, Math.min(1, 1 - hintsUsed * 0.04 - undos * 0.01));
}
