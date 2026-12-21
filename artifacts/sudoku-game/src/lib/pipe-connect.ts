// Pipe Connect engine: a Netwalk-style puzzle. Every cell is a pipe piece
// with openings on some of its four sides; tap a tile to rotate it 90° and
// reconnect the network from the inlet to the outlet. Puzzles are generated
// from a deterministic spanning tree so (seed, difficulty) always produces
// the same board — daily challenges and duels stay fair for every player.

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
  /** Target fraction of cells that get pipes — 0 keeps only the single route. */
  pipeTarget: number;
  /** Minimum pipes on the route — rejects too-short trivial boards. */
  minPipes: number;
}

export const PIPE_CONNECT_LEVELS: Record<PipeConnectDifficulty, PipeConnectLevel> = {
  easy: { id: "easy", label: "Easy", size: 4, mode: "baby", parSeconds: 90, basePoints: 250, xp: 1, gems: 1, density: 0.5, pipeTarget: 0, minPipes: 7 },
  medium: { id: "medium", label: "Medium", size: 5, mode: "baby", parSeconds: 180, basePoints: 450, xp: 2, gems: 2, density: 0.4, pipeTarget: 0, minPipes: 9 },
  hard: { id: "hard", label: "Hard", size: 7, mode: "adult", parSeconds: 360, basePoints: 800, xp: 3, gems: 3, density: 0.45, pipeTarget: 0, minPipes: 15 },
  expert: { id: "expert", label: "Expert", size: 8, mode: "adult", parSeconds: 600, basePoints: 1600, xp: 4, gems: 5, density: 0.42, pipeTarget: 0, minPipes: 20 },
};

export const PIPE_CONNECT_DIFFICULTIES = Object.keys(PIPE_CONNECT_LEVELS) as PipeConnectDifficulty[];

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
  /** Solved-orientation port mask (the tree edges). */
  mask: number;
  /** Quarter-turns applied clockwise from the solved orientation. */
  rot: number;
  terminal: PipeTerminal;
  /** Empty cells hold no pipe and cannot be rotated. */
  empty?: boolean;
}

export interface PipeConnectPuzzle {
  difficulty: PipeConnectDifficulty;
  size: number;
  tiles: PipeTile[];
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
 * Generate a guaranteed-solvable board: build a random spanning tree over the
 * grid (Kruskal with a seeded edge shuffle), keep only the inlet-to-outlet
 * route, pick leaf cells on the left/right edges as inlet/outlet, then
 * randomly rotate every non-terminal tile. The solved orientation reconnects
 * the whole tree, so a solution always exists.
 */
export function generatePipeConnectPuzzle(difficulty: PipeConnectDifficulty, seed: number): PipeConnectPuzzle {
  const level = PIPE_CONNECT_LEVELS[difficulty];
  const size = level.size;
  const total = size * size;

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

    // Terminals must be degree-1 cells (leaves) on the outer columns.
    const leaves = adjacency.map((list, i) => (list.length === 1 ? i : -1)).filter((i) => i >= 0);
    const leftLeaves = leaves.filter((i) => i % size === 0);
    const rightLeaves = leaves.filter((i) => i % size === size - 1);
    if (!leftLeaves.length || !rightLeaves.length) continue;
    const inletIndex = leftLeaves[Math.floor(rand() * leftLeaves.length)];
    const outletIndex = rightLeaves[Math.floor(rand() * rightLeaves.length)];
    if (inletIndex === outletIndex) continue;

    // Keep only the single inlet→outlet route through the tree — every other
    // cell stays empty. The route is connected by construction, so a solution
    // always exists.
    const prev = new Array<number>(total).fill(-1);
    prev[inletIndex] = inletIndex;
    const queue = [inletIndex];
    for (let qi = 0; qi < queue.length && prev[outletIndex] === -1; qi++) {
      const i = queue[qi];
      for (const j of adjacency[i]) {
        if (prev[j] === -1) { prev[j] = i; queue.push(j); }
      }
    }
    const alive = new Array<boolean>(total).fill(false);
    let routeLength = 0;
    for (let cur = outletIndex; cur !== inletIndex && cur >= 0; cur = prev[cur]) {
      if (!alive[cur]) { alive[cur] = true; routeLength++; }
    }
    alive[inletIndex] = true;
    routeLength++;
    if (routeLength < level.minPipes) continue;

    // Optional branches can increase difficulty, but the configured levels
    // keep only the pipes needed for the inlet-to-outlet route.
    const keepTarget = Math.max(routeLength, Math.round(total * level.pipeTarget));
    if (keepTarget > routeLength) {
      const frontier: number[] = [];
      const inFrontier = new Array<boolean>(total).fill(false);
      for (let i = 0; i < total; i++) {
        if (!alive[i]) continue;
        for (const j of adjacency[i]) {
          if (!alive[j] && !inFrontier[j]) { frontier.push(j); inFrontier[j] = true; }
        }
      }
      while (routeLength < keepTarget && frontier.length) {
        const pick = Math.floor(rand() * frontier.length);
        const i = frontier[pick];
        frontier[pick] = frontier[frontier.length - 1];
        frontier.pop();
        if (alive[i]) continue;
        alive[i] = true;
        routeLength++;
        for (const j of adjacency[i]) {
          if (!alive[j] && !inFrontier[j]) { frontier.push(j); inFrontier[j] = true; }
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

    // Random rotations for non-terminal tiles; terminals stay fixed. On
    // Hard/Expert no tile starts in its solved orientation — every pipe
    // needs at least one turn, so nothing is handed to the player for free.
    const minRot = difficulty === "hard" || difficulty === "expert" ? 1 : 0;
    const tiles: PipeTile[] = keptMasks.map((mask, i) => ({
      mask,
      rot: !alive[i] ? 0 : i === inletIndex || i === outletIndex ? 0 : minRot + Math.floor(rand() * (4 - minRot)),
      terminal: i === inletIndex ? "inlet" : i === outletIndex ? "outlet" : null,
      empty: !alive[i] || undefined,
    }));
    // Never hand out an already-solved board.
    if (tiles.every((t) => t.rot === 0)) continue;

    const puzzle: PipeConnectPuzzle = { difficulty, size, tiles, inletIndex, outletIndex };
    if (!isPipeConnected(puzzle)) return puzzle;
  }

  // Practically unreachable — fall back to a trivial deterministic board.
  const tiles: PipeTile[] = Array.from({ length: total }, (_, i) => {
    const x = i % size, y = Math.floor(i / size);
    const mask = (x === 0 && y === Math.floor(size / 2)) || (x === size - 1 && y === Math.floor(size / 2))
      ? (x === 0 ? PORT_E : PORT_W)
      : PORT_N | PORT_S;
    return { mask, rot: (i * 7 + saltSafe(seed)) % 4, terminal: null };
  });
  const mid = Math.floor(size / 2);
  tiles[cellIndex(0, mid, size)].terminal = "inlet";
  tiles[cellIndex(0, mid, size)].rot = 0;
  tiles[cellIndex(size - 1, mid, size)].terminal = "outlet";
  tiles[cellIndex(size - 1, mid, size)].rot = 0;
  return { difficulty, size, tiles, inletIndex: cellIndex(0, mid, size), outletIndex: cellIndex(size - 1, mid, size) };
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
 * Flood-fill from the inlet: two adjacent tiles connect when both have an
 * opening facing each other. Returns the set of reachable tile indexes —
 * used both for the win check and for highlighting the live flow path.
 */
export function pipeReachableIndices(puzzle: PipeConnectPuzzle): Set<number> {
  const { size, tiles, inletIndex } = puzzle;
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

export function isPipeConnected(puzzle: PipeConnectPuzzle): boolean {
  return pipeReachableIndices(puzzle).has(puzzle.outletIndex);
}

/**
 * BFS path of tile indexes from the inlet to the outlet through currently
 * matching pipe openings — used to animate the water flow on a win.
 * Returns an empty array when the outlet is not reachable.
 */
export function pipeConnectFlowPath(puzzle: PipeConnectPuzzle): number[] {
  const { size, tiles, inletIndex, outletIndex } = puzzle;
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
  return JSON.stringify({ r: state.puzzle.tiles.map((t) => t.rot), m: state.moves });
}

export function parsePipeConnectGame(
  raw: string | null,
  difficulty: PipeConnectDifficulty,
  seed: number,
): PipeConnectGameState | null {
  if (!raw) return null;
  try {
    const saved = JSON.parse(raw) as { r?: unknown; m?: unknown };
    const rots = saved?.r;
    if (!Array.isArray(rots)) return null;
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
