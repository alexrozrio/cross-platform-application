// Ball Roll engine: rotate pipe tiles to connect a top source to a bottom
// destination. Each board is a perfect maze, so the solved pipe network has
// one route between the gates — and only the cells on that route carry pipes
// (like Light Connect), so every tile the player sees is required.
// Puzzles are generated from a deterministic seed so (seed, difficulty)
// always produces the same board — daily challenges and duels stay fair.

export type BallRollDifficulty = "easy" | "medium" | "hard" | "expert";

export interface BallRollLevel {
  difficulty: BallRollDifficulty;
  label: string;
  description: string;
  /** Maze dimensions in cells. */
  cols: number;
  rows: number;
  mode: "baby" | "adult";
  parSeconds: number;
  basePoints: number;
  xp: number;
  gems: number;
}

export const BALL_ROLL_LEVELS: Record<BallRollDifficulty, BallRollLevel> = {
  easy: {
    difficulty: "easy",
    label: "Easy",
    description: "4×4 maze — wide corridors",
    cols: 4,
    rows: 4,
    mode: "baby",
    parSeconds: 60,
    basePoints: 250,
    xp: 1,
    gems: 1,
  },
  medium: {
    difficulty: "medium",
    label: "Medium",
    description: "6×6 maze",
    cols: 6,
    rows: 6,
    mode: "baby",
    parSeconds: 120,
    basePoints: 450,
    xp: 2,
    gems: 2,
  },
  hard: {
    difficulty: "hard",
    label: "Hard",
    description: "8×8 maze",
    cols: 8,
    rows: 8,
    mode: "adult",
    parSeconds: 240,
    basePoints: 800,
    xp: 3,
    gems: 3,
  },
  expert: {
    difficulty: "expert",
    label: "Expert",
    description: "10×10 maze — tight corridors",
    cols: 10,
    rows: 10,
    mode: "adult",
    parSeconds: 420,
    basePoints: 1600,
    xp: 4,
    gems: 5,
  },
};

export const BALL_ROLL_DIFFICULTIES = Object.keys(BALL_ROLL_LEVELS) as BallRollDifficulty[];

export function ballRollLevelById(id: string): BallRollLevel | undefined {
  return (BALL_ROLL_LEVELS as Record<string, BallRollLevel>)[id];
}

export const BALL_ROLL_LEVELS_BY_ID = BALL_ROLL_LEVELS;

// Logical board units for tile centers and the roll animation.
export const CELL = 100;

// Wall bit flags per cell.
const WALL_N = 1;
const WALL_E = 2;
const WALL_S = 4;
const WALL_W = 8;
const CELL_DIRS = [
  { bit: WALL_N, dx: 0, dy: -1 },
  { bit: WALL_E, dx: 1, dy: 0 },
  { bit: WALL_S, dx: 0, dy: 1 },
  { bit: WALL_W, dx: -1, dy: 0 },
] as const;

export interface BallRollPuzzle {
  difficulty: BallRollDifficulty;
  cols: number;
  rows: number;
  tiles: BallRollTile[];
  entranceCol: number;
  exitCol: number;
  sourceIndex: number;
  destinationIndex: number;
  source: { x: number; y: number };
  destination: { x: number; y: number };
  width: number;
  height: number;
}

export type BallRollTerminal = "source" | "destination" | null;

export interface BallRollTile {
  /** Port mask in the solved orientation (0 for empty cells). */
  mask: number;
  /** Clockwise quarter-turns from the solved orientation. */
  rot: number;
  terminal: BallRollTerminal;
  /** Cells off the required route hold no pipe and cannot be rotated. */
  empty?: boolean;
}

export interface BallRollGameState {
  puzzle: BallRollPuzzle;
  moves: number;
  connected: boolean;
  history: { index: number; rotation: number }[];
}

const PORT_N = 1;
const PORT_E = 2;
const PORT_S = 4;
const PORT_W = 8;
const PORT_DIRS = [
  { bit: PORT_N, dx: 0, dy: -1, opposite: PORT_S },
  { bit: PORT_E, dx: 1, dy: 0, opposite: PORT_W },
  { bit: PORT_S, dx: 0, dy: 1, opposite: PORT_N },
  { bit: PORT_W, dx: -1, dy: 0, opposite: PORT_E },
] as const;

export function ballRollRng(seed: number): () => number {
  let state = (seed >>> 0) || 0x9e3779b9;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 0xffffffff;
  };
}

function cellIndex(col: number, row: number, cols: number): number {
  return row * cols + col;
}

/**
 * Generate a perfect maze via iterative recursive backtracker.
 * Border walls are fully closed; the entrance (top edge, middle-left of
 * center) and exit (bottom edge) gaps are carved afterwards.
 */
export function generateBallRollMaze(
  cols: number,
  rows: number,
  seed: number,
): { walls: number[]; entranceCol: number; exitCol: number } {
  const rng = ballRollRng(seed);
  const walls = new Array<number>(cols * rows).fill(WALL_N | WALL_E | WALL_S | WALL_W);
  const visited = new Array<boolean>(cols * rows).fill(false);

  const stack: [number, number][] = [[0, 0]];
  visited[cellIndex(0, 0, cols)] = true;

  while (stack.length > 0) {
    const [cx, cy] = stack[stack.length - 1];
    const options: { nx: number; ny: number; bit: number; opp: number }[] = [];
    for (const d of CELL_DIRS) {
      const nx = cx + d.dx;
      const ny = cy + d.dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      if (visited[cellIndex(nx, ny, cols)]) continue;
      options.push({ nx, ny, bit: d.bit, opp: oppositeBit(d.bit) });
    }
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const pick = options[Math.floor(rng() * options.length)];
    const idx = cellIndex(cx, cy, cols);
    const nidx = cellIndex(pick.nx, pick.ny, cols);
    walls[idx] &= ~pick.bit;
    walls[nidx] &= ~pick.opp;
    visited[nidx] = true;
    stack.push([pick.nx, pick.ny]);
  }

  // Entrance on the top edge and exit on the bottom edge — stagger them so
  // the solution always has some length even on tiny boards.
  const entranceCol = Math.max(0, Math.min(cols - 1, Math.floor(cols / 2) - (cols > 2 ? 1 : 0)));
  const exitCol = Math.max(0, Math.min(cols - 1, Math.floor((cols * 3) / 4)));
  walls[cellIndex(entranceCol, 0, cols)] &= ~WALL_N;
  walls[cellIndex(exitCol, rows - 1, cols)] &= ~WALL_S;

  return { walls, entranceCol, exitCol };
}

function oppositeBit(bit: number): number {
  switch (bit) {
    case WALL_N: return WALL_S;
    case WALL_E: return WALL_W;
    case WALL_S: return WALL_N;
    default: return WALL_E;
  }
}

export function ballRollPuzzleFromSeed(
  difficulty: BallRollDifficulty,
  seed: number,
): BallRollPuzzle {
  const level = ballRollLevelById(difficulty) ?? BALL_ROLL_LEVELS.easy;
  const width = level.cols * CELL;
  const height = level.rows * CELL;
  for (let attempt = 0; attempt < 200; attempt++) {
    const puzzleSeed = (seed + attempt * 7919) >>> 0;
    const { walls, entranceCol, exitCol } = generateBallRollMaze(level.cols, level.rows, puzzleSeed);
    const sourceIndex = cellIndex(entranceCol, 0, level.cols);
    const destinationIndex = cellIndex(exitCol, level.rows - 1, level.cols);

    // Walk the perfect maze from source to destination — the unique required
    // route. Only these cells get pipes; every other cell stays empty.
    const prev = new Array<number>(level.cols * level.rows).fill(-1);
    prev[sourceIndex] = sourceIndex;
    const queue = [sourceIndex];
    for (let head = 0; head < queue.length && prev[destinationIndex] === -1; head++) {
      const index = queue[head];
      const col = index % level.cols;
      const row = Math.floor(index / level.cols);
      for (const d of CELL_DIRS) {
        if (walls[index] & d.bit) continue;
        const nx = col + d.dx;
        const ny = row + d.dy;
        if (nx < 0 || ny < 0 || nx >= level.cols || ny >= level.rows) continue;
        const nidx = ny * level.cols + nx;
        if (prev[nidx] !== -1 || (walls[nidx] & oppositeBit(d.bit))) continue;
        prev[nidx] = index;
        queue.push(nidx);
      }
    }
    if (prev[destinationIndex] === -1) continue;
    const route: number[] = [];
    for (let index = destinationIndex; index !== sourceIndex; index = prev[index]) route.push(index);
    route.push(sourceIndex);
    route.reverse();
    const routePos = new Map(route.map((index, pos) => [index, pos]));

    const rng = ballRollRng(puzzleSeed ^ 0xa5a5a5a5);
    const tiles = walls.map((_wall, index): BallRollTile => {
      const pos = routePos.get(index);
      if (pos === undefined) return { mask: 0, rot: 0, terminal: null, empty: true };
      let mask = 0;
      for (const delta of [-1, 1]) {
        const npos = pos + delta;
        if (npos < 0 || npos >= route.length) continue;
        const n = route[npos];
        const dx = (n % level.cols) - (index % level.cols);
        const dy = Math.floor(n / level.cols) - Math.floor(index / level.cols);
        mask |= dx === 1 ? PORT_E : dx === -1 ? PORT_W : dy === 1 ? PORT_S : PORT_N;
      }
      const terminal = index === sourceIndex ? "source" : index === destinationIndex ? "destination" : null;
      return { mask, rot: terminal ? 0 : 1 + Math.floor(rng() * 3), terminal };
    });
    const puzzle: BallRollPuzzle = {
      difficulty,
      cols: level.cols,
      rows: level.rows,
      tiles,
      entranceCol,
      exitCol,
      sourceIndex,
      destinationIndex,
      source: { x: entranceCol * CELL + CELL / 2, y: CELL / 2 },
      destination: { x: exitCol * CELL + CELL / 2, y: height - CELL / 2 },
      width,
      height,
    };
    // Reject already-solved or fully-aligned deals.
    const hasWork = tiles.some((tile) => !tile.terminal && !tile.empty && ballRollTileMask(tile) !== tile.mask);
    if (hasWork && !isBallRollConnected(puzzle)) return puzzle;
  }
  throw new Error(`Could not generate an unsolved Ball Roll puzzle for seed ${seed}.`);
}

export function ballRollTileMask(tile: BallRollTile): number {
  let mask = tile.mask;
  for (let turn = 0; turn < tile.rot; turn++) {
    mask = ((mask << 1) & 0b1110) | (mask >> 3);
  }
  return mask & 0b1111;
}

export function ballRollReachableIndices(puzzle: BallRollPuzzle): Set<number> {
  const visited = new Set<number>([puzzle.sourceIndex]);
  const stack = [puzzle.sourceIndex];
  while (stack.length) {
    const index = stack.pop()!;
    const col = index % puzzle.cols;
    const row = Math.floor(index / puzzle.cols);
    const mask = ballRollTileMask(puzzle.tiles[index]);
    for (const dir of PORT_DIRS) {
      if (!(mask & dir.bit)) continue;
      const nextCol = col + dir.dx;
      const nextRow = row + dir.dy;
      if (nextCol < 0 || nextRow < 0 || nextCol >= puzzle.cols || nextRow >= puzzle.rows) continue;
      const nextIndex = nextRow * puzzle.cols + nextCol;
      if (visited.has(nextIndex) || !(ballRollTileMask(puzzle.tiles[nextIndex]) & dir.opposite)) continue;
      visited.add(nextIndex);
      stack.push(nextIndex);
    }
  }
  return visited;
}

export function isBallRollConnected(puzzle: BallRollPuzzle): boolean {
  return ballRollReachableIndices(puzzle).has(puzzle.destinationIndex);
}

export function ballRollConnectedRoute(puzzle: BallRollPuzzle): number[] {
  const previous = new Array<number>(puzzle.tiles.length).fill(-1);
  previous[puzzle.sourceIndex] = puzzle.sourceIndex;
  const queue = [puzzle.sourceIndex];
  for (let head = 0; head < queue.length && previous[puzzle.destinationIndex] === -1; head++) {
    const index = queue[head];
    const col = index % puzzle.cols;
    const row = Math.floor(index / puzzle.cols);
    const mask = ballRollTileMask(puzzle.tiles[index]);
    for (const dir of PORT_DIRS) {
      if (!(mask & dir.bit)) continue;
      const nextCol = col + dir.dx;
      const nextRow = row + dir.dy;
      if (nextCol < 0 || nextRow < 0 || nextCol >= puzzle.cols || nextRow >= puzzle.rows) continue;
      const nextIndex = nextRow * puzzle.cols + nextCol;
      if (previous[nextIndex] !== -1 || !(ballRollTileMask(puzzle.tiles[nextIndex]) & dir.opposite)) continue;
      previous[nextIndex] = index;
      queue.push(nextIndex);
    }
  }
  if (previous[puzzle.destinationIndex] === -1) return [];
  const route: number[] = [];
  for (let index = puzzle.destinationIndex; index !== puzzle.sourceIndex; index = previous[index]) route.push(index);
  route.push(puzzle.sourceIndex);
  return route.reverse();
}

export function ballRollRoutePoints(puzzle: BallRollPuzzle): { x: number; y: number }[] {
  return [
    puzzle.source,
    ...ballRollConnectedRoute(puzzle).map((index) => ({
      x: (index % puzzle.cols) * CELL + CELL / 2,
      y: Math.floor(index / puzzle.cols) * CELL + CELL / 2,
    })),
    puzzle.destination,
  ];
}

export function createBallRollGame(difficulty: BallRollDifficulty, seed: number): BallRollGameState {
  const puzzle = ballRollPuzzleFromSeed(difficulty, seed);
  return { puzzle, moves: 0, connected: false, history: [] };
}

export function rotateBallRollTile(state: BallRollGameState, index: number): BallRollGameState {
  const tile = state.puzzle.tiles[index];
  if (!tile || tile.terminal || tile.empty || state.connected) return state;
  const tiles = state.puzzle.tiles.slice();
  tiles[index] = { ...tile, rot: (tile.rot + 1) % 4 };
  const puzzle = { ...state.puzzle, tiles };
  return {
    puzzle,
    moves: state.moves + 1,
    connected: isBallRollConnected(puzzle),
    history: [...state.history, { index, rotation: tile.rot }],
  };
}

/**
 * Rotate tile `index` straight into a solved orientation — the fewest
 * clockwise quarter-turns whose displayed port mask matches the solved mask.
 * Each turn counts as a move and pushes undo history entries, so Undo can
 * step the tile back one quarter-turn at a time. Returns the unchanged state
 * for terminals, empties, connected boards, and tiles already aligned.
 */
export function alignBallRollTile(state: BallRollGameState, index: number): BallRollGameState {
  const tile = state.puzzle.tiles[index];
  if (!tile || tile.terminal || tile.empty || state.connected) return state;
  const solved = tile.mask & 0b1111;
  let bestRot = -1;
  let bestSteps = 4;
  for (let rot = 0; rot < 4; rot++) {
    let mask = solved;
    for (let turn = 0; turn < rot; turn++) mask = ((mask << 1) & 0b1110) | (mask >> 3);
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
  const history = Array.from({ length: bestSteps }, (_, k) => ({
    index,
    rotation: (tile.rot + k) % 4,
  }));
  return {
    puzzle,
    moves: state.moves + bestSteps,
    connected: isBallRollConnected(puzzle),
    history: [...state.history, ...history],
  };
}

export function undoBallRollMove(state: BallRollGameState): BallRollGameState {
  const last = state.history[state.history.length - 1];
  if (!last || state.connected) return state;
  const tiles = state.puzzle.tiles.slice();
  tiles[last.index] = { ...tiles[last.index], rot: last.rotation };
  const puzzle = { ...state.puzzle, tiles };
  return {
    puzzle,
    moves: Math.max(0, state.moves - 1),
    connected: isBallRollConnected(puzzle),
    history: state.history.slice(0, -1),
  };
}

export function ballRollProgress(state: BallRollGameState): number {
  const rotatable = state.puzzle.tiles.filter((tile) => !tile.terminal && !tile.empty);
  if (!rotatable.length) return 1;
  return rotatable.filter((tile) => ballRollTileMask(tile) === tile.mask).length / rotatable.length;
}

export function parseBallRollGame(
  raw: string | null,
  difficulty: BallRollDifficulty,
  seed: number,
): BallRollGameState | null {
  if (!raw) return null;
  try {
    const saved = JSON.parse(raw) as { rotations?: unknown; moves?: unknown; history?: unknown };
    const rotations = saved.rotations;
    if (!Array.isArray(rotations)) return null;
    const base = ballRollPuzzleFromSeed(difficulty, seed);
    if (rotations.length !== base.tiles.length) return null;
    const tiles = base.tiles.map((tile, index) => ({
      ...tile,
      rot: tile.terminal || tile.empty ? 0 : Math.min(3, Math.max(0, Math.floor(Number(rotations[index]) || 0))),
    }));
    const puzzle = { ...base, tiles };
    const history = Array.isArray(saved.history)
      ? saved.history
          .filter((entry): entry is { index: number; rotation: number } =>
            !!entry && typeof entry === "object" &&
            Number.isInteger((entry as { index?: unknown }).index) &&
            Number.isInteger((entry as { rotation?: unknown }).rotation))
          .map(({ index, rotation }) => ({
            index,
            rotation: Math.max(0, Math.min(3, rotation)),
          }))
          .filter(({ index }) => index >= 0 && index < tiles.length && !tiles[index].terminal && !tiles[index].empty)
          .slice(-500)
      : [];
    return {
      puzzle,
      moves: Number.isFinite(saved.moves) ? Math.max(0, Math.floor(saved.moves as number)) : 0,
      connected: isBallRollConnected(puzzle),
      history,
    };
  } catch {
    return null;
  }
}

/** Deterministic seed per (date, difficulty) for daily challenges. */
export function ballRollDailySeed(dateKey: string, difficulty: BallRollDifficulty): number {
  let hash = 2166136261;
  const input = `ball-roll:${dateKey}:${difficulty}`;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function ballRollTodayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Minimum number of turns needed to return all pipes to their solution. */
export function ballRollParMoves(puzzle: BallRollPuzzle): number {
  return Math.max(1, Math.round(puzzle.tiles.filter((tile) => !tile.terminal && !tile.empty).length * 1.25));
}

export interface BallRollScoreInput {
  difficulty: BallRollDifficulty;
  elapsedSeconds: number;
  moves: number;
  won: boolean;
  parMoves: number;
  progress?: number;
}

/** Client-side estimate; the server recomputes authoritatively. */
export function ballRollScore(input: BallRollScoreInput): number {
  const level = ballRollLevelById(input.difficulty) ?? BALL_ROLL_LEVELS.easy;
  const par = level.parSeconds;
  const timeFactor = input.elapsedSeconds <= par
    ? 1
    : Math.max(0.5, par / Math.max(1, input.elapsedSeconds));
  const parMoves = Math.max(1, input.parMoves);
  const ratio = Math.min(1.2, parMoves / Math.max(1, input.moves));
  const moveFactor = 0.6 + 0.4 * Math.min(1, ratio);
  const raw = level.basePoints * timeFactor * moveFactor;
  const progress = Math.min(1, Math.max(0, input.progress ?? 1));
  return Math.max(10, Math.round(raw * (input.won ? 1 : 0.25) * (input.won ? 1 : progress)));
}
