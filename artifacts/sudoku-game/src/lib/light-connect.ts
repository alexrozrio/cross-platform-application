// Light Connect engine: a Netwalk-style wiring puzzle. A power source sits at
// the centre of the board and light bulbs are scattered around it; rotate the
// wire tiles until every bulb is connected to the power. Puzzles are generated
// from a deterministic spanning tree so (seed, difficulty) always produces the
// same board — daily challenges and duels stay fair for every player.

export type LightConnectDifficulty = "easy" | "medium" | "hard" | "expert";

export interface LightConnectLevel {
  id: LightConnectDifficulty;
  label: string;
  /** Board is size x size cells. */
  size: number;
  /** Number of bulbs that must be lit. */
  lights: number;
  mode: "baby" | "adult";
  parSeconds: number;
  basePoints: number;
  xp: number;
  gems: number;
  /** Fraction of cells that contain wire; used for par-move scoring. */
  density: number;
  /** Target fraction of cells that get wires — 0 keeps only bulb routes. */
  wireTarget: number;
  /** Minimum wires on the routes — rejects too-short trivial boards. */
  minWires: number;
}

export const LIGHT_CONNECT_LEVELS: Record<LightConnectDifficulty, LightConnectLevel> = {
  easy: { id: "easy", label: "Easy", size: 4, mode: "baby", lights: 2, parSeconds: 90, basePoints: 250, xp: 1, gems: 1, density: 0.55, wireTarget: 0, minWires: 8 },
  medium: { id: "medium", label: "Medium", size: 5, mode: "baby", lights: 3, parSeconds: 180, basePoints: 450, xp: 2, gems: 2, density: 0.5, wireTarget: 0, minWires: 10 },
  hard: { id: "hard", label: "Hard", size: 6, mode: "adult", lights: 4, parSeconds: 360, basePoints: 800, xp: 3, gems: 3, density: 0.48, wireTarget: 0.45, minWires: 12 },
  expert: { id: "expert", label: "Expert", size: 7, mode: "adult", lights: 5, parSeconds: 600, basePoints: 1600, xp: 4, gems: 5, density: 0.44, wireTarget: 0.4, minWires: 14 },
};

export const LIGHT_CONNECT_DIFFICULTIES = Object.keys(LIGHT_CONNECT_LEVELS) as LightConnectDifficulty[];

// Port bit flags: which sides of a tile have an opening.
const PORT_N = 1;
const PORT_E = 2;
const PORT_S = 4;
const PORT_W = 8;
const DIRS = [
  { bit: PORT_N, dx: 0, dy: -1, opposite: PORT_S },
  { bit: PORT_E, dx: 1, dy: 0, opposite: PORT_W },
  { bit: PORT_S, dx: 0, dy: 1, opposite: PORT_N },
  { bit: PORT_W, dx: -1, dy: 0, opposite: PORT_E },
] as const;

export type LightTerminal = "power" | "bulb" | null;

export interface LightTile {
  /** Solved-orientation port mask (the tree edges). */
  mask: number;
  /** Quarter-turns applied clockwise from the solved orientation. */
  rot: number;
  terminal: LightTerminal;
  /** Empty cells hold no wire and cannot be rotated. */
  empty?: boolean;
}

export interface LightConnectPuzzle {
  difficulty: LightConnectDifficulty;
  size: number;
  tiles: LightTile[];
  powerIndex: number;
  bulbIndices: number[];
}

export interface LightConnectGameState {
  puzzle: LightConnectPuzzle;
  moves: number;
  connected: boolean;
}

/** Rotate a port mask 90° clockwise (N→E→S→W→N). */
export function rotateMaskClockwise(mask: number): number {
  return ((mask << 1) & 0b1110) | (mask >> 3);
}

/** Port mask as currently displayed after `rot` clockwise turns. */
export function tileMask(tile: LightTile): number {
  let mask = tile.mask;
  for (let i = 0; i < tile.rot; i++) mask = rotateMaskClockwise(mask);
  return mask & 0b1111;
}

/** Deterministic PRNG (mulberry32) seeded per (seed, salt). */
function rng(seed: number, salt: number): () => number {
  let a = (seed >>> 0) ^ Math.imul(salt + 1, 0x9E3779B1);
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function cellIndex(x: number, y: number, size: number): number {
  return y * size + x;
}

function manhattan(a: number, b: number, size: number): number {
  return Math.abs((a % size) - (b % size)) + Math.abs(Math.floor(a / size) - Math.floor(b / size));
}

/**
 * Generate a guaranteed-solvable board: build a random spanning tree over the
 * grid (Kruskal with a seeded edge shuffle), place the power source at the
 * centre cell, pick `lights` spread-out leaf cells as bulbs, keep only the
 * union of power→bulb routes through the tree, then randomly rotate every
 * non-terminal tile. The solved orientation reconnects every route, so a
 * solution always exists.
 */
export function generateLightConnectPuzzle(difficulty: LightConnectDifficulty, seed: number): LightConnectPuzzle {
  const level = LIGHT_CONNECT_LEVELS[difficulty];
  const size = level.size;
  const total = size * size;
  const powerIndex = cellIndex(Math.floor(size / 2), Math.floor(size / 2), size);

  for (let salt = 0; salt < 200; salt++) {
    const rand = rng(seed, salt);

    // All possible edges between orthogonal neighbours.
    const edges: Array<[number, number]> = [];
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const a = cellIndex(x, y, size);
        if (x + 1 < size) edges.push([a, cellIndex(x + 1, y, size)]);
        if (y + 1 < size) edges.push([a, cellIndex(x, y + 1, size)]);
      }
    }
    for (let i = edges.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [edges[i], edges[j]] = [edges[j], edges[i]];
    }

    // Kruskal: union-find spanning tree.
    const parent = Array.from({ length: total }, (_, i) => i);
    const find = (v: number): number => {
      while (parent[v] !== v) { parent[v] = parent[parent[v]]; v = parent[v]; }
      return v;
    };
    const adjacency: number[][] = Array.from({ length: total }, () => []);
    for (const [a, b] of edges) {
      const ra = find(a), rb = find(b);
      if (ra === rb) continue;
      parent[ra] = rb;
      adjacency[a].push(b);
      adjacency[b].push(a);
    }

    // Bulbs are degree-1 cells (leaves) spread around the board.
    const leaves = adjacency.map((list, i) => (list.length === 1 && i !== powerIndex ? i : -1)).filter((i) => i >= 0);
    if (leaves.length < level.lights) continue;

    // Greedy farthest-point selection for spread-out bulbs (seeded order).
    const shuffled = leaves.slice();
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    const bulbIndices: number[] = [];
    const minSpread = Math.max(2, Math.floor(size / 2));
    for (const candidate of shuffled) {
      if (bulbIndices.length >= level.lights) break;
      const farEnough = bulbIndices.every((b) => manhattan(candidate, b, size) >= minSpread || bulbIndices.length === 0);
      const farFromPower = manhattan(candidate, powerIndex, size) >= 2;
      if (farEnough && farFromPower) bulbIndices.push(candidate);
    }
    // Top up if the spread filter was too strict.
    for (const candidate of shuffled) {
      if (bulbIndices.length >= level.lights) break;
      if (!bulbIndices.includes(candidate) && manhattan(candidate, powerIndex, size) >= 2) bulbIndices.push(candidate);
    }
    if (bulbIndices.length < level.lights) continue;
    bulbIndices.sort((a, b) => a - b);

    // Keep the union of power→bulb routes through the tree — every other cell
    // stays empty. The union is connected by construction, so a solution
    // always exists.
    const prev = new Array<number>(total).fill(-1);
    prev[powerIndex] = powerIndex;
    const queue = [powerIndex];
    for (let qi = 0; qi < queue.length; qi++) {
      const i = queue[qi];
      for (const j of adjacency[i]) {
        if (prev[j] === -1) { prev[j] = i; queue.push(j); }
      }
    }
    const alive = new Array<boolean>(total).fill(false);
    let wireCount = 0;
    const markPath = (from: number, to: number) => {
      for (let cur = to; cur !== powerIndex && cur >= 0; cur = prev[cur]) {
        if (!alive[cur]) { alive[cur] = true; wireCount++; }
      }
    };
    alive[powerIndex] = true;
    wireCount++;
    for (const bulb of bulbIndices) markPath(bulb, bulb);
    if (wireCount < level.minWires) continue;

    // Hard/Expert also grow short dead-end branches off the routes (up to
    // wireTarget) — never touching bulbs — so the board has junctions and
    // wires running in varied directions.
    const keepTarget = Math.max(wireCount, Math.round(total * level.wireTarget));
    if (keepTarget > wireCount) {
      const bulbSet = new Set(bulbIndices);
      const frontier: number[] = [];
      const inFrontier = new Array<boolean>(total).fill(false);
      for (let i = 0; i < total; i++) {
        if (!alive[i]) continue;
        for (const j of adjacency[i]) {
          if (!alive[j] && !bulbSet.has(j) && !inFrontier[j]) { frontier.push(j); inFrontier[j] = true; }
        }
      }
      while (wireCount < keepTarget && frontier.length) {
        const pick = Math.floor(rand() * frontier.length);
        const i = frontier[pick];
        frontier[pick] = frontier[frontier.length - 1];
        frontier.pop();
        if (alive[i] || bulbSet.has(i)) continue;
        alive[i] = true;
        wireCount++;
        for (const j of adjacency[i]) {
          if (!alive[j] && !bulbSet.has(j) && !inFrontier[j]) { frontier.push(j); inFrontier[j] = true; }
        }
      }
    }

    // Recompute solved masks over the surviving subgraph only.
    const keptMasks = new Array<number>(total).fill(0);
    for (let i = 0; i < total; i++) {
      if (!alive[i]) continue;
      const x = i % size, y = Math.floor(i / size);
      for (const j of adjacency[i]) {
        if (!alive[j]) continue;
        const jx = j % size, jy = Math.floor(j / size);
        if (jx === x + 1) keptMasks[i] |= PORT_E;
        else if (jx === x - 1) keptMasks[i] |= PORT_W;
        else if (jy === y + 1) keptMasks[i] |= PORT_S;
        else if (jy === y - 1) keptMasks[i] |= PORT_N;
      }
    }

    const bulbSet = new Set(bulbIndices);
    const tiles: LightTile[] = keptMasks.map((mask, i) => ({
      mask,
      rot: !alive[i] ? 0 : i === powerIndex || bulbSet.has(i) ? 0 : Math.floor(rand() * 4),
      terminal: i === powerIndex ? "power" : bulbSet.has(i) ? "bulb" : null,
      empty: !alive[i] || undefined,
    }));
    // Never hand out an already-solved board.
    if (tiles.every((t) => t.rot === 0)) continue;

    const puzzle: LightConnectPuzzle = { difficulty, size, tiles, powerIndex, bulbIndices };
    if (!areAllLightsLit(puzzle)) return puzzle;
  }

  // Practically unreachable — fall back to a deterministic board: power in the
  // centre wired straight to two bulbs on the middle row.
  const mid = Math.floor(size / 2);
  const bulbIndices = [cellIndex(0, mid, size), cellIndex(size - 1, mid, size)];
  const tiles: LightTile[] = Array.from({ length: total }, (_, i) => {
    const x = i % size, y = Math.floor(i / size);
    const isWire = y === mid;
    const mask = isWire ? (x === 0 || x === size - 1 ? (x === 0 ? PORT_E : PORT_W) : PORT_E | PORT_W) : 0;
    return {
      mask,
      rot: 0,
      terminal: i === powerIndex ? "power" : bulbIndices.includes(i) ? "bulb" : null,
      empty: !isWire || undefined,
    };
  });
  return { difficulty, size, tiles, powerIndex, bulbIndices };
}

export function createLightConnectGame(difficulty: LightConnectDifficulty, seed: number): LightConnectGameState {
  return { puzzle: generateLightConnectPuzzle(difficulty, seed), moves: 0, connected: false };
}

/** Rotate tile `index` 90° clockwise. Terminals (power/bulbs) are fixed. */
export function rotateLightTile(state: LightConnectGameState, index: number): LightConnectGameState {
  const tile = state.puzzle.tiles[index];
  if (!tile || tile.empty || tile.terminal || state.connected) return state;
  const tiles = state.puzzle.tiles.slice();
  tiles[index] = { ...tile, rot: (tile.rot + 1) % 4 };
  const puzzle = { ...state.puzzle, tiles };
  return { puzzle, moves: state.moves + 1, connected: areAllLightsLit(puzzle) };
}

/**
 * Rotate tile `index` straight into a solved orientation — the fewest
 * clockwise quarter-turns whose displayed port mask matches the solved mask.
 * Each turn counts as a move. Returns the unchanged state for terminals,
 * empties, connected boards, and tiles already aligned.
 */
export function alignLightTile(state: LightConnectGameState, index: number): LightConnectGameState {
  const tile = state.puzzle.tiles[index];
  if (!tile || tile.empty || tile.terminal || state.connected) return state;
  const solved = tile.mask & 0b1111;
  let bestRot = -1;
  let bestSteps = 4;
  for (let rot = 0; rot < 4; rot++) {
    let mask = solved;
    for (let turn = 0; turn < rot; turn++) mask = rotateMaskClockwise(mask);
    if (mask !== solved) continue;
    const steps = (rot - tile.rot + 4) % 4;
    if (steps > 0 && steps < bestSteps) {
      bestRot = rot;
      bestSteps = steps;
    }
  }
  if (bestRot < 0) return state;
  const tiles = state.puzzle.tiles.slice();
  tiles[index] = { ...tile, rot: bestRot };
  const puzzle = { ...state.puzzle, tiles };
  return { puzzle, moves: state.moves + bestSteps, connected: areAllLightsLit(puzzle) };
}

/** Fraction of rotatable tiles back at their solved orientation (0–1), used for partial-run rewards. */
export function lightConnectProgress(state: LightConnectGameState): number {
  const rotatable = state.puzzle.tiles.filter((t) => !t.empty && !t.terminal);
  return rotatable.length ? rotatable.filter((t) => t.rot === 0).length / rotatable.length : 0;
}

/**
 * Flood-fill from the power source: two adjacent tiles connect when both have
 * an opening facing each other. Returns the set of reachable tile indexes —
 * used both for the win check and for highlighting the live flow path.
 */
export function lightReachableIndices(puzzle: LightConnectPuzzle): Set<number> {
  const { size, tiles, powerIndex } = puzzle;
  const visited = new Set<number>([powerIndex]);
  const stack = [powerIndex];
  while (stack.length) {
    const i = stack.pop()!;
    const x = i % size, y = Math.floor(i / size);
    const mask = tileMask(tiles[i]);
    for (const dir of DIRS) {
      if (!(mask & dir.bit)) continue;
      const nx = x + dir.dx, ny = y + dir.dy;
      if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
      const j = ny * size + nx;
      if (visited.has(j)) continue;
      if (!(tileMask(tiles[j]) & dir.opposite)) continue;
      visited.add(j);
      stack.push(j);
    }
  }
  return visited;
}

/** True when every bulb is reachable from the power source. */
export function areAllLightsLit(puzzle: LightConnectPuzzle): boolean {
  const reachable = lightReachableIndices(puzzle);
  return puzzle.bulbIndices.every((i) => reachable.has(i));
}

/** Count of bulbs currently lit — for the HUD progress display. */
export function litBulbCount(puzzle: LightConnectPuzzle): number {
  const reachable = lightReachableIndices(puzzle);
  return puzzle.bulbIndices.filter((i) => reachable.has(i)).length;
}

/** Client-side score — fewer rotations and faster solves earn more. */
export function lightConnectScore(difficulty: LightConnectDifficulty, elapsedSeconds: number, moves: number): number {
  const level = LIGHT_CONNECT_LEVELS[difficulty];
  const parMoves = Math.max(8, Math.round(level.size * level.size * level.density * 1.5));
  const efficiency = Math.min(1, parMoves / Math.max(1, moves));
  const timeBonus = Math.max(0, (level.parSeconds - elapsedSeconds) / level.parSeconds);
  return Math.max(0, Math.round(level.basePoints * (0.5 + 0.5 * efficiency) * (0.7 + 0.3 * timeBonus)));
}

/** Serialize a live game for localStorage resume. */
export function serializeLightConnectGame(state: LightConnectGameState): string {
  return JSON.stringify({ r: state.puzzle.tiles.map((t) => t.rot), m: state.moves });
}

export function parseLightConnectGame(
  raw: string | null,
  difficulty: LightConnectDifficulty,
  seed: number,
): LightConnectGameState | null {
  if (!raw) return null;
  try {
    const saved = JSON.parse(raw) as { r?: unknown; m?: unknown };
    const rots = saved?.r;
    if (!Array.isArray(rots)) return null;
    const puzzle = generateLightConnectPuzzle(difficulty, seed);
    if (rots.length !== puzzle.tiles.length) return null;
    const tiles = puzzle.tiles.map((tile, i) => ({
      ...tile,
      rot: tile.terminal ? 0 : Math.min(3, Math.max(0, Math.floor(Number(rots[i]) || 0))),
    }));
    const next: LightConnectPuzzle = { ...puzzle, tiles };
    return {
      puzzle: next,
      moves: Number.isFinite(saved.m) ? Math.max(0, Math.floor(saved.m as number)) : 0,
      connected: areAllLightsLit(next),
    };
  } catch {
    return null;
  }
}
