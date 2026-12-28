// Pipe Connect engine: a Netwalk-style puzzle. Every cell is a pipe piece
// with openings on some of its four sides; tap a tile to rotate it 90° and
// reconnect the networks. Medium/Hard/Expert deal several independent
// inlet→outlet pairs, each with its own color — every flow must reach its
// outlet to win. Puzzles are generated deterministically from (seed,
// difficulty) so daily challenges and duels stay fair for every player.

export type PipeConnectDifficulty = "easy" | "medium" | "hard" | "expert";

export interface PipeConnectLevel {
  id: PipeConnectDifficulty;
  label: string;
  /** Board is size x size cells. */
  size: number;
  mode: "baby" | "adult";
  parSeconds: number;
  basePoints: number;
  xp: number;
  gems: number;
  /** Fraction of cells that contain a pipe; used for par-move scoring. */
  density: number;
  /** Independent inlet→outlet networks that must all connect. */
  pairs: number;
}

export const PIPE_CONNECT_LEVELS: Record<PipeConnectDifficulty, PipeConnectLevel> = {
  easy: { id: "easy", label: "Easy", size: 4, mode: "baby", parSeconds: 90, basePoints: 250, xp: 1, gems: 1, density: 0.4, pairs: 1 },
  medium: { id: "medium", label: "Medium", size: 5, mode: "baby", parSeconds: 180, basePoints: 450, xp: 2, gems: 2, density: 0.6, pairs: 2 },
  hard: { id: "hard", label: "Hard", size: 7, mode: "adult", parSeconds: 360, basePoints: 800, xp: 3, gems: 3, density: 0.62, pairs: 3 },
  expert: { id: "expert", label: "Expert", size: 8, mode: "adult", parSeconds: 600, basePoints: 1600, xp: 4, gems: 5, density: 0.66, pairs: 4 },
};

export const PIPE_CONNECT_DIFFICULTIES = Object.keys(PIPE_CONNECT_LEVELS) as PipeConnectDifficulty[];

/** One color per network pair — terminals and lit pipes share it. */
export const PIPE_PAIR_COLORS = ["#0284c7", "#059669", "#d97706", "#7c3aed", "#db2777"] as const;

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

export type PipeTerminal = "inlet" | "outlet" | null;

export interface PipeTile {
  /** Solved-orientation port mask (the path edges). */
  mask: number;
  /** Quarter-turns applied clockwise from the solved orientation. */
  rot: number;
  terminal: PipeTerminal;
  /** Index into puzzle.pairs — which network this tile belongs to. */
  pair?: number;
  /** Empty cells hold no pipe and cannot be rotated. */
  empty?: boolean;
}

/** One independent inlet→outlet network on the board. */
export interface PipePair {
  inletIndex: number;
  outletIndex: number;
  /** Index into PIPE_PAIR_COLORS. */
  colorIndex: number;
}

export interface PipeConnectPuzzle {
  difficulty: PipeConnectDifficulty;
  size: number;
  tiles: PipeTile[];
  /** All independent networks — every pair must connect to win. */
  pairs: PipePair[];
  /** Pair 0's terminals, kept for convenience/back-compat. */
  inletIndex: number;
  outletIndex: number;
}

export interface PipeConnectGameState {
  puzzle: PipeConnectPuzzle;
  moves: number;
  connected: boolean;
}

/** Rotate a port mask 90° clockwise (N→E→S→W→N). */
export function rotateMaskClockwise(mask: number): number {
  return ((mask << 1) & 0b1110) | (mask >> 3);
}

/** Port mask as currently displayed after `rot` clockwise turns. */
export function tileMask(tile: PipeTile): number {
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

/**
 * Carve one self-avoiding path from `inlet` to `outlet` over cells not in
 * `used`, via randomized depth-first search. The outlet only becomes a valid
 * step once the path is at least `minLen` cells long, which forces winding
 * routes instead of direct lines. Returns the cell indexes inlet→outlet, or
 * null when the search budget is exhausted.
 */
function carvePipePath(
  size: number,
  inlet: number,
  outlet: number,
  used: Uint8Array,
  rand: () => number,
  minLen: number,
  maxLen: number,
): number[] | null {
  const total = size * size;
  const inPath = new Uint8Array(total);
  const path: number[] = [inlet];
  inPath[inlet] = 1;
  let budget = 8000;

  const dfs = (cur: number): boolean => {
    if (cur === outlet) return path.length >= minLen;
    if (path.length >= maxLen || --budget <= 0) return false;
    const x = cur % size;
    const y = Math.floor(cur / size);
    const candidates: number[] = [];
    for (const dir of DIRS) {
      const nx = x + dir.dx;
      const ny = y + dir.dy;
      if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
      const n = ny * size + nx;
      if (used[n] || inPath[n]) continue;
      // Do not finish the route before it has wound to minLen.
      if (n === outlet && path.length + 1 < minLen) continue;
      candidates.push(n);
    }
    for (let i = candidates.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
    }
    for (const n of candidates) {
      inPath[n] = 1;
      path.push(n);
      if (dfs(n)) return true;
      path.pop();
      inPath[n] = 0;
      if (budget <= 0) return false;
    }
    return false;
  };

  return dfs(inlet) ? path : null;
}

function puzzlePairs(puzzle: PipeConnectPuzzle): PipePair[] {
  return puzzle.pairs ?? [{ inletIndex: puzzle.inletIndex, outletIndex: puzzle.outletIndex, colorIndex: 0 }];
}

/**
 * Generate a guaranteed-solvable board: carve `level.pairs` vertex-disjoint
 * self-avoiding paths — one per colored network — each running from a free
 * left-edge cell to a free right-edge cell. Disjoint paths cannot connect to
 * each other (a tile's openings only face its own path neighbours), so each
 * network stays independent. Every non-terminal tile starts randomly rotated.
 */
export function generatePipeConnectPuzzle(difficulty: PipeConnectDifficulty, seed: number): PipeConnectPuzzle {
  const level = PIPE_CONNECT_LEVELS[difficulty];
  const size = level.size;
  const total = size * size;
  const pairCount = level.pairs;

  // Per-path length bounds: long enough to wind, short enough that all
  // pairs fit comfortably on the board.
  const routeMin = Math.max(5, Math.round(size * 1.2));
  const routeMax = Math.max(routeMin + 1, Math.min(size * 2, Math.floor((total * 0.75) / pairCount)));

  for (let salt = 0; salt < 400; salt++) {
    const rand = rng(seed, salt);
    const used = new Uint8Array(total);
    const carved: number[][] = [];
    let failed = false;

    for (let p = 0; p < pairCount && !failed; p++) {
      const leftFree: number[] = [];
      const rightFree: number[] = [];
      for (let i = 0; i < total; i++) {
        if (used[i]) continue;
        if (i % size === 0) leftFree.push(i);
        if (i % size === size - 1) rightFree.push(i);
      }
      if (!leftFree.length || !rightFree.length) { failed = true; break; }
      const inlet = leftFree[Math.floor(rand() * leftFree.length)];
      const outlet = rightFree[Math.floor(rand() * rightFree.length)];
      if (inlet === outlet) { failed = true; break; }
      const path = carvePipePath(size, inlet, outlet, used, rand, routeMin, routeMax);
      if (!path) { failed = true; break; }
      for (const cell of path) used[cell] = 1;
      carved.push(path);
    }
    if (failed || carved.length !== pairCount) continue;

    // Solved port masks: each path cell opens toward its path neighbours.
    const masks = new Array<number>(total).fill(0);
    const pairOf = new Array<number>(total).fill(-1);
    const terminalOf: Array<"inlet" | "outlet" | null> = new Array(total).fill(null);
    const pairs: PipePair[] = carved.map((path, p) => {
      for (let k = 0; k < path.length; k++) {
        const cell = path[k];
        pairOf[cell] = p;
        if (k === 0) terminalOf[cell] = "inlet";
        else if (k === path.length - 1) terminalOf[cell] = "outlet";
        const next = path[k + 1];
        if (next === undefined) continue;
        const cx = cell % size;
        const cy = Math.floor(cell / size);
        const nx = next % size;
        const ny = Math.floor(next / size);
        if (nx === cx + 1) { masks[cell] |= PORT_E; masks[next] |= PORT_W; }
        else if (nx === cx - 1) { masks[cell] |= PORT_W; masks[next] |= PORT_E; }
        else if (ny === cy + 1) { masks[cell] |= PORT_S; masks[next] |= PORT_N; }
        else { masks[cell] |= PORT_N; masks[next] |= PORT_S; }
      }
      return { inletIndex: path[0], outletIndex: path[path.length - 1], colorIndex: p };
    });

    // Random rotations for non-terminal tiles; terminals stay fixed. On
    // Hard/Expert no tile starts in its solved orientation — every pipe
    // needs at least one turn, so nothing is handed to the player for free.
    const minRot = difficulty === "hard" || difficulty === "expert" ? 1 : 0;
    const tiles: PipeTile[] = masks.map((mask, i) => ({
      mask,
      rot: pairOf[i] < 0 ? 0 : terminalOf[i] ? 0 : minRot + Math.floor(rand() * (4 - minRot)),
      terminal: terminalOf[i],
      pair: pairOf[i] >= 0 ? pairOf[i] : undefined,
      empty: pairOf[i] < 0 || undefined,
    }));
    // Never hand out an already-solved board.
    if (tiles.every((t) => t.rot === 0)) continue;

    const puzzle: PipeConnectPuzzle = {
      difficulty, size, tiles, pairs,
      inletIndex: pairs[0].inletIndex, outletIndex: pairs[0].outletIndex,
    };
    if (!isPipeConnected(puzzle)) return puzzle;
  }

  // Practically unreachable — fall back to a trivial deterministic board:
  // each pair gets its own straight horizontal row.
  const tiles: PipeTile[] = Array.from({ length: total }, (_, i) => {
    const x = i % size;
    const y = Math.floor(i / size);
    const pair = y < pairCount ? y : -1;
    const mask = pair < 0 ? 0 : x === 0 ? PORT_E : x === size - 1 ? PORT_W : PORT_E | PORT_W;
    return {
      mask,
      rot: pair < 0 || x === 0 || x === size - 1 ? 0 : (i * 7 + saltSafe(seed)) % 4,
      terminal: pair < 0 ? null : x === 0 ? "inlet" : x === size - 1 ? "outlet" : null,
      pair: pair >= 0 ? pair : undefined,
      empty: pair < 0 || undefined,
    };
  });
  const pairs: PipePair[] = Array.from({ length: pairCount }, (_, p) => ({
    inletIndex: cellIndex(0, p, size),
    outletIndex: cellIndex(size - 1, p, size),
    colorIndex: p,
  }));
  return {
    difficulty, size, tiles, pairs,
    inletIndex: pairs[0].inletIndex, outletIndex: pairs[0].outletIndex,
  };
}

function saltSafe(seed: number): number {
  return (seed >>> 0) % 4;
}

export function createPipeConnectGame(difficulty: PipeConnectDifficulty, seed: number): PipeConnectGameState {
  return { puzzle: generatePipeConnectPuzzle(difficulty, seed), moves: 0, connected: false };
}

/** Rotate tile `index` 90° clockwise. Terminals are fixed and cannot turn. */
export function rotatePipeTile(state: PipeConnectGameState, index: number): PipeConnectGameState {
  const tile = state.puzzle.tiles[index];
  if (!tile || tile.empty || tile.terminal || state.connected) return state;
  const tiles = state.puzzle.tiles.slice();
  tiles[index] = { ...tile, rot: (tile.rot + 1) % 4 };
  const puzzle = { ...state.puzzle, tiles };
  return { puzzle, moves: state.moves + 1, connected: isPipeConnected(puzzle) };
}

/**
 * Rotate tile `index` straight into a solved orientation — the fewest
 * clockwise quarter-turns whose displayed port mask matches the solved mask.
 * Each turn counts as a move. Returns the unchanged state for terminals,
 * empties, connected boards, and tiles already aligned.
 */
export function alignPipeTile(state: PipeConnectGameState, index: number): PipeConnectGameState {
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
  return { puzzle, moves: state.moves + bestSteps, connected: isPipeConnected(puzzle) };
}

/** Fraction of rotatable tiles back at their solved orientation (0–1), used for partial-run rewards. */
export function pipeConnectProgress(state: PipeConnectGameState): number {
  const rotatable = state.puzzle.tiles.filter((t) => !t.empty && !t.terminal);
  return rotatable.length ? rotatable.filter((t) => t.rot === 0).length / rotatable.length : 0;
}

/**
 * Flood-fill from one inlet: two adjacent tiles connect when both have an
 * opening facing each other. Returns the set of reachable tile indexes —
 * used for per-pair win checks, live flow highlights, and win animation.
 */
function floodFromInlet(puzzle: PipeConnectPuzzle, inletIndex: number): Set<number> {
  const { size, tiles } = puzzle;
  const visited = new Set<number>([inletIndex]);
  const stack = [inletIndex];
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

/** Reachable tile indexes per pair, in pair order. */
export function pipeReachablePairs(puzzle: PipeConnectPuzzle): Set<number>[] {
  return puzzlePairs(puzzle).map((pair) => floodFromInlet(puzzle, pair.inletIndex));
}

/** Union of all pairs' reachable tiles (legacy single-network helper). */
export function pipeReachableIndices(puzzle: PipeConnectPuzzle): Set<number> {
  const all = new Set<number>();
  for (const set of pipeReachablePairs(puzzle)) for (const i of set) all.add(i);
  return all;
}

/** Per-pair connected flags — pair i is connected when its outlet is reachable from its inlet. */
export function pipePairsConnected(puzzle: PipeConnectPuzzle): boolean[] {
  return puzzlePairs(puzzle).map((pair) =>
    floodFromInlet(puzzle, pair.inletIndex).has(pair.outletIndex),
  );
}

export function isPipeConnected(puzzle: PipeConnectPuzzle): boolean {
  return pipePairsConnected(puzzle).every(Boolean);
}

/** BFS path of tile indexes between two cells through currently matching openings. */
function flowPathBetween(puzzle: PipeConnectPuzzle, inletIndex: number, outletIndex: number): number[] {
  const { size, tiles } = puzzle;
  const prev = new Array<number>(tiles.length).fill(-1);
  prev[inletIndex] = inletIndex;
  const queue = [inletIndex];
  for (let head = 0; head < queue.length && prev[outletIndex] === -1; head++) {
    const i = queue[head];
    const x = i % size;
    const y = Math.floor(i / size);
    const mask = tileMask(tiles[i]);
    for (const dir of DIRS) {
      if (!(mask & dir.bit)) continue;
      const nx = x + dir.dx;
      const ny = y + dir.dy;
      if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
      const j = ny * size + nx;
      if (prev[j] !== -1 || !(tileMask(tiles[j]) & dir.opposite)) continue;
      prev[j] = i;
      queue.push(j);
    }
  }
  if (prev[outletIndex] === -1) return [];
  const path: number[] = [];
  for (let i = outletIndex; i !== inletIndex; i = prev[i]) path.push(i);
  path.push(inletIndex);
  return path.reverse();
}

/** Flow paths per pair (inlet→outlet) for the win animation — empty when unreachable. */
export function pipeConnectFlowPaths(puzzle: PipeConnectPuzzle): number[][] {
  return puzzlePairs(puzzle).map((pair) => flowPathBetween(puzzle, pair.inletIndex, pair.outletIndex));
}

/** Single-pair flow path (pair 0) — kept for compatibility. */
export function pipeConnectFlowPath(puzzle: PipeConnectPuzzle): number[] {
  return pipeConnectFlowPaths(puzzle)[0] ?? [];
}

/** Client-side score — fewer rotations and faster solves earn more. */
export function pipeConnectScore(difficulty: PipeConnectDifficulty, elapsedSeconds: number, moves: number): number {
  const level = PIPE_CONNECT_LEVELS[difficulty];
  const parMoves = Math.max(8, Math.round(level.size * level.size * level.density * 1.5));
  const efficiency = Math.min(1, parMoves / Math.max(1, moves));
  const timeBonus = Math.max(0, (level.parSeconds - elapsedSeconds) / level.parSeconds);
  return Math.max(0, Math.round(level.basePoints * (0.5 + 0.5 * efficiency) * (0.7 + 0.3 * timeBonus)));
}

/** Serialize a live game for localStorage resume. */
export function serializePipeConnectGame(state: PipeConnectGameState): string {
  return JSON.stringify({ v: 2, r: state.puzzle.tiles.map((t) => t.rot), m: state.moves });
}

export function parsePipeConnectGame(
  raw: string | null,
  difficulty: PipeConnectDifficulty,
  seed: number,
): PipeConnectGameState | null {
  if (!raw) return null;
  try {
    const saved = JSON.parse(raw) as { v?: unknown; r?: unknown; m?: unknown };
    const rots = saved?.r;
    if (!Array.isArray(rots)) return null;
    // v2 boards have multi-pair layouts; older saves can't be mapped onto
    // the regenerated puzzle, so they are discarded.
    if (saved.v !== 2) return null;
    const puzzle = generatePipeConnectPuzzle(difficulty, seed);
    if (rots.length !== puzzle.tiles.length) return null;
    const tiles = puzzle.tiles.map((tile, i) => ({
      ...tile,
      rot: tile.terminal ? 0 : Math.min(3, Math.max(0, Math.floor(Number(rots[i]) || 0))),
    }));
    const next: PipeConnectPuzzle = { ...puzzle, tiles };
    return {
      puzzle: next,
      moves: Number.isFinite(saved.m) ? Math.max(0, Math.floor(saved.m as number)) : 0,
      connected: isPipeConnected(next),
    };
  } catch {
    return null;
  }
}
