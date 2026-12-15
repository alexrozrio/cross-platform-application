// Ball Roll engine: a draw-the-path puzzle. Each board is a perfect maze
// (recursive backtracker) with a source gate on the top edge and a
// destination gate on the bottom edge. The player drags a curved path from
// the source through the corridors to the destination — walls block the
// path — then the ball rolls along it to the goal.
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

// Logical board units — the SVG viewBox is cols*CELL × rows*CELL.
export const CELL = 100;
export const WALL_HALF = 9; // half-thickness of a wall in units
export const DRAW_STEP = 4; // min distance between recorded path points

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
  /** Wall bitmask per cell, index = row * cols + col. */
  walls: number[];
  /** Entrance: top-edge cell column and its x center in units. */
  entranceCol: number;
  /** Exit: bottom-edge cell column and its x center in units. */
  exitCol: number;
  /** Source point (just inside the top edge). */
  source: { x: number; y: number };
  /** Destination point (just inside the bottom edge). */
  destination: { x: number; y: number };
  width: number;
  height: number;
  /** BFS shortest-path length in cells (for par-move scoring). */
  parCells: number;
}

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

/** BFS cell path from entrance cell to exit cell (indices into walls). */
function bfsCellPath(
  walls: number[],
  cols: number,
  rows: number,
  entranceCol: number,
  exitCol: number,
): number[] {
  const start = cellIndex(entranceCol, 0, cols);
  const goal = cellIndex(exitCol, rows - 1, cols);
  const prev = new Array<number>(cols * rows).fill(-1);
  const seen = new Array<boolean>(cols * rows).fill(false);
  const queue = [start];
  seen[start] = true;
  let head = 0;
  while (head < queue.length) {
    const idx = queue[head++];
    if (idx === goal) break;
    const cx = idx % cols;
    const cy = Math.floor(idx / cols);
    for (const d of CELL_DIRS) {
      const nx = cx + d.dx;
      const ny = cy + d.dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      if (walls[idx] & d.bit) continue;
      const nidx = cellIndex(nx, ny, cols);
      if (seen[nidx]) continue;
      seen[nidx] = true;
      prev[nidx] = idx;
      queue.push(nidx);
    }
  }
  const path: number[] = [];
  for (let idx = goal; idx !== -1; idx = prev[idx]) path.push(idx);
  return path.reverse();
}

/** BFS shortest-path length in cells (for par-move scoring). */
function shortestCells(
  walls: number[],
  cols: number,
  rows: number,
  entranceCol: number,
  exitCol: number,
): number {
  return bfsCellPath(walls, cols, rows, entranceCol, exitCol).length;
}

/**
 * The guaranteed solution route as board-unit waypoints: source → cell
 * centers along the BFS path → destination. Used for hints.
 */
export function ballRollSolutionPoints(puzzle: BallRollPuzzle): { x: number; y: number }[] {
  const cells = bfsCellPath(puzzle.walls, puzzle.cols, puzzle.rows, puzzle.entranceCol, puzzle.exitCol);
  const points: { x: number; y: number }[] = [puzzle.source];
  for (const idx of cells) {
    const c = idx % puzzle.cols;
    const r = Math.floor(idx / puzzle.cols);
    points.push({ x: c * CELL + CELL / 2, y: r * CELL + CELL / 2 });
  }
  points.push(puzzle.destination);
  return points;
}

export function ballRollPuzzleFromSeed(
  difficulty: BallRollDifficulty,
  seed: number,
): BallRollPuzzle {
  const level = ballRollLevelById(difficulty) ?? BALL_ROLL_LEVELS.easy;
  const { walls, entranceCol, exitCol } = generateBallRollMaze(level.cols, level.rows, seed);
  const width = level.cols * CELL;
  const height = level.rows * CELL;
  const source = { x: entranceCol * CELL + CELL / 2, y: WALL_HALF + 4 };
  const destination = { x: exitCol * CELL + CELL / 2, y: height - WALL_HALF - 4 };
  return {
    difficulty,
    cols: level.cols,
    rows: level.rows,
    walls,
    entranceCol,
    exitCol,
    source,
    destination,
    width,
    height,
    parCells: shortestCells(walls, level.cols, level.rows, entranceCol, exitCol),
  };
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

// ─── Geometry / collision ────────────────────────────────────────────────

export interface WallSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

/** Expand the per-cell wall bitmasks into drawable/checkable segments. */
export function ballRollWallSegments(puzzle: BallRollPuzzle): WallSegment[] {
  const { cols, rows, walls } = puzzle;
  const segs: WallSegment[] = [];
  const push = (x1: number, y1: number, x2: number, y2: number) => segs.push({ x1, y1, x2, y2 });

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = cellIndex(c, r, cols);
      const w = walls[idx];
      const x0 = c * CELL;
      const y0 = r * CELL;
      if (w & WALL_N) push(x0, y0, x0 + CELL, y0);
      if (w & WALL_E) push(x0 + CELL, y0, x0 + CELL, y0 + CELL);
      if (w & WALL_S) push(x0, y0 + CELL, x0 + CELL, y0 + CELL);
      if (w & WALL_W) push(x0, y0, x0, y0 + CELL);
    }
  }
  return segs;
}

function distToSegment(
  px: number, py: number,
  x1: number, y1: number, x2: number, y2: number,
): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  let t = lenSq === 0 ? 0 : ((px - x1) * dx + (py - y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const cx = x1 + t * dx;
  const cy = y1 + t * dy;
  return Math.hypot(px - cx, py - cy);
}

/** Is a single point inside a wall (or outside the board)? */
export function ballRollPointBlocked(
  puzzle: BallRollPuzzle,
  walls: WallSegment[],
  x: number,
  y: number,
): boolean {
  if (x < 0 || y < 0 || x > puzzle.width || y > puzzle.height) return true;
  for (const s of walls) {
    if (distToSegment(x, y, s.x1, s.y1, s.x2, s.y2) < WALL_HALF) return true;
  }
  return false;
}

/** Can the path draw a segment from (x1,y1) to (x2,y2)? Samples every 2 units. */
export function ballRollSegmentClear(
  puzzle: BallRollPuzzle,
  walls: WallSegment[],
  x1: number, y1: number, x2: number, y2: number,
): boolean {
  const dist = Math.hypot(x2 - x1, y2 - y1);
  const steps = Math.max(1, Math.ceil(dist / 2));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    if (ballRollPointBlocked(puzzle, walls, x1 + (x2 - x1) * t, y1 + (y2 - y1) * t)) return false;
  }
  return true;
}

/**
 * Append a pointer position to the path. Returns the new path (same array
 * mutated copy semantics left to caller). Rejects moves through walls and
 * points closer than DRAW_STEP to the last point.
 */
export function ballRollExtendPath(
  puzzle: BallRollPuzzle,
  walls: WallSegment[],
  path: { x: number; y: number }[],
  x: number,
  y: number,
): { x: number; y: number }[] {
  const last = path[path.length - 1];
  if (!last) return path;
  const dist = Math.hypot(x - last.x, y - last.y);
  if (dist < DRAW_STEP) return path;
  if (!ballRollSegmentClear(puzzle, walls, last.x, last.y, x, y)) return path;
  return [...path, { x, y }];
}

/** Find the earliest path index within `radius` of (x,y) — for backtracking. */
export function ballRollPathIndexNear(
  path: { x: number; y: number }[],
  x: number,
  y: number,
  radius: number,
): number {
  for (let i = path.length - 1; i >= 0; i--) {
    const dx = path[i].x - x;
    const dy = path[i].y - y;
    if (dx * dx + dy * dy <= radius * radius) return i;
  }
  return -1;
}

/** Win check: path end reached the destination gate. */
export function ballRollReachedDestination(
  puzzle: BallRollPuzzle,
  path: { x: number; y: number }[],
): boolean {
  if (path.length < 2) return false;
  const end = path[path.length - 1];
  const dx = end.x - puzzle.destination.x;
  const dy = end.y - puzzle.destination.y;
  return dx * dx + dy * dy <= (CELL * 0.9) * (CELL * 0.9);
}

/** Par moves ≈ resampled BFS route length in DRAW_STEP units. */
export function ballRollParMoves(parCells: number): number {
  return Math.max(20, Math.round((parCells * CELL) / DRAW_STEP));
}

export interface BallRollScoreInput {
  difficulty: BallRollDifficulty;
  elapsedSeconds: number;
  moves: number;
  won: boolean;
  /** BFS shortest-path cell count from the puzzle (for move par). */
  parCells: number;
}

/** Client-side estimate; the server recomputes authoritatively. */
export function ballRollScore(input: BallRollScoreInput): number {
  const level = ballRollLevelById(input.difficulty) ?? BALL_ROLL_LEVELS.easy;
  const par = level.parSeconds;
  const timeFactor = input.elapsedSeconds <= par
    ? 1
    : Math.max(0.5, par / Math.max(1, input.elapsedSeconds));
  const parMoves = ballRollParMoves(input.parCells);
  const ratio = Math.min(1.2, parMoves / Math.max(1, input.moves));
  const moveFactor = 0.6 + 0.4 * Math.min(1, ratio);
  const raw = level.basePoints * timeFactor * moveFactor;
  return Math.max(10, Math.round(raw * (input.won ? 1 : 0.25)));
}
