// Number Path engine: a single continuous path must start on 1, visit the
// numbered checkpoints in ascending order, and finish on the last number
// after covering every cell of the grid exactly once.
//
// Puzzles are generated from a seeded random Hamiltonian path across the
// whole grid; checkpoints 1..n are placed along that path, so every puzzle
// is solvable by construction and deterministic per difficulty + seed.

export type NumberPathDifficulty = "easy" | "medium" | "hard" | "expert";

export interface NumberPathLevel {
  difficulty: NumberPathDifficulty;
  label: string;
  description: string;
  size: number;
  checkpoints: number;
  parSeconds: number;
  basePoints: number;
  xp: number;
  gems: number;
  mode: "baby" | "adult";
}

export const NUMBER_PATH_LEVELS: Record<NumberPathDifficulty, NumberPathLevel> = {
  easy: {
    difficulty: "easy",
    label: "Easy",
    description: "5×5 · numbers 1–5",
    size: 5,
    checkpoints: 5,
    parSeconds: 120,
    basePoints: 250,
    xp: 1,
    gems: 1,
    mode: "baby",
  },
  medium: {
    difficulty: "medium",
    label: "Medium",
    description: "6×6 · numbers 1–6",
    size: 6,
    checkpoints: 6,
    parSeconds: 240,
    basePoints: 450,
    xp: 2,
    gems: 2,
    mode: "baby",
  },
  hard: {
    difficulty: "hard",
    label: "Hard",
    description: "7×7 · numbers 1–8",
    size: 7,
    checkpoints: 8,
    parSeconds: 420,
    basePoints: 800,
    xp: 3,
    gems: 3,
    mode: "adult",
  },
  expert: {
    difficulty: "expert",
    label: "Expert",
    description: "8×8 · numbers 1–10",
    size: 8,
    checkpoints: 10,
    parSeconds: 720,
    basePoints: 1600,
    xp: 4,
    gems: 5,
    mode: "adult",
  },
};

export const NUMBER_PATH_DIFFICULTIES = Object.keys(NUMBER_PATH_LEVELS) as NumberPathDifficulty[];

export function numberPathLevelById(id: string): NumberPathLevel | undefined {
  return NUMBER_PATH_LEVELS[id as NumberPathDifficulty];
}

export interface NumberPathCheckpoint {
  value: number;
  cell: number;
}

export interface NumberPathPuzzle {
  size: number;
  checkpoints: NumberPathCheckpoint[];
  /** Carved solution path from the block numbered 1 to the last number. */
  solution: number[];
}

export interface NumberPathGameState {
  difficulty: NumberPathDifficulty;
  size: number;
  checkpoints: NumberPathCheckpoint[];
  path: number[];
  moves: number;
  tries: number;
  hintsUsed: number;
  won: boolean;
  finishedAt: number | null;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function cellXY(size: number, index: number): { x: number; y: number } {
  return { x: index % size, y: Math.floor(index / size) };
}

export function cellIndex(size: number, x: number, y: number): number {
  return y * size + x;
}

/** 4-neighbor cell indices for a cell (in bounds only). */
export function neighborCells(size: number, index: number): number[] {
  const { x, y } = cellXY(size, index);
  const out: number[] = [];
  if (x > 0) out.push(index - 1);
  if (x < size - 1) out.push(index + 1);
  if (y > 0) out.push(index - size);
  if (y < size - 1) out.push(index + size);
  return out;
}

function boustrophedonPath(size: number, rng: () => number): number[] {
  // Alternate column-first and row-first snakes so small boards still vary.
  const columnFirst = rng() < 0.5;
  const path: number[] = [];
  if (columnFirst) {
    for (let x = 0; x < size; x++) {
      if (x % 2 === 0) for (let y = 0; y < size; y++) path.push(cellIndex(size, x, y));
      else for (let y = size - 1; y >= 0; y--) path.push(cellIndex(size, x, y));
    }
  } else {
    for (let y = 0; y < size; y++) {
      if (y % 2 === 0) for (let x = 0; x < size; x++) path.push(cellIndex(size, x, y));
      else for (let x = size - 1; x >= 0; x--) path.push(cellIndex(size, x, y));
    }
  }
  return path;
}

/** Warnsdorff-style randomized DFS for a Hamiltonian path, with a snake fallback. */
function randomHamiltonianPath(size: number, rng: () => number): number[] {
  const total = size * size;
  const maxAttempts = 500;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const visited = new Uint8Array(total);
    const path: number[] = [];
    let current = Math.floor(rng() * total);
    visited[current] = 1;
    path.push(current);
    let ok = true;
    while (path.length < total) {
      const options = neighborCells(size, current).filter((n) => !visited[n]);
      if (options.length === 0) { ok = false; break; }
      let best = options;
      if (options.length > 1) {
        let minScore = Infinity;
        best = [];
        for (const n of options) {
          const onward = neighborCells(size, n).filter((m) => !visited[m] && m !== current).length;
          const score = onward + rng() * 0.5;
          if (score < minScore) { minScore = score; best = [n]; }
          else if (score === minScore) best.push(n);
        }
      }
      current = best[Math.floor(rng() * best.length)];
      visited[current] = 1;
      path.push(current);
    }
    if (ok && path.length === total) return path;
  }
  return boustrophedonPath(size, rng);
}

function chooseCheckpointPositions(total: number, checkpoints: number, rng: () => number): number[] {
  const positions = new Set<number>([0, total - 1]);
  const minGap = 2;
  let guard = 0;
  while (positions.size < checkpoints && guard++ < checkpoints * 80) {
    const pos = 1 + Math.floor(rng() * (total - 2));
    if (pos <= 0 || pos >= total - 1) continue;
    if ([...positions].some((existing) => Math.abs(existing - pos) < minGap)) continue;
    positions.add(pos);
  }
  if (positions.size < checkpoints) {
    positions.clear();
    for (let i = 0; i < checkpoints; i++) {
      positions.add(Math.round((i * (total - 1)) / (checkpoints - 1)));
    }
  }
  return [...positions].sort((a, b) => a - b);
}

export function generateNumberPathPuzzle(
  difficulty: NumberPathDifficulty,
  seed: number,
): NumberPathPuzzle {
  const level = NUMBER_PATH_LEVELS[difficulty];
  const rng = mulberry32((seed ^ hashSeed(difficulty)) >>> 0);
  const solution = randomHamiltonianPath(level.size, rng);
  const positions = chooseCheckpointPositions(solution.length, level.checkpoints, rng);
  const checkpoints: NumberPathCheckpoint[] = positions.map((position, index) => ({
    value: index + 1,
    cell: solution[position],
  }));
  return { size: level.size, checkpoints, solution };
}

export function initialNumberPath(checkpoints: NumberPathCheckpoint[]): number[] {
  return checkpoints.length > 0 ? [checkpoints[0].cell] : [];
}

export function createNumberPathGame(
  difficulty: NumberPathDifficulty,
  seed: number,
): NumberPathGameState {
  const level = NUMBER_PATH_LEVELS[difficulty];
  const puzzle = generateNumberPathPuzzle(difficulty, seed);
  return {
    difficulty,
    size: level.size,
    checkpoints: puzzle.checkpoints,
    path: initialNumberPath(puzzle.checkpoints),
    moves: 0,
    tries: 0,
    hintsUsed: 0,
    won: false,
    finishedAt: null,
  };
}

export function numberPathCheckpointAt(
  state: Pick<NumberPathGameState, "checkpoints">,
  cell: number,
): NumberPathCheckpoint | null {
  return state.checkpoints.find((checkpoint) => checkpoint.cell === cell) ?? null;
}

/** First checkpoint not yet visited, or null once every number is on the path. */
export function nextNumberPathCheckpoint(
  state: Pick<NumberPathGameState, "checkpoints" | "path">,
): NumberPathCheckpoint | null {
  for (const checkpoint of state.checkpoints) {
    if (!state.path.includes(checkpoint.cell)) return checkpoint;
  }
  return null;
}

export function numberPathCheckpointProgress(
  state: Pick<NumberPathGameState, "checkpoints" | "path">,
): number {
  let count = 0;
  for (const checkpoint of state.checkpoints) {
    if (state.path.includes(checkpoint.cell)) count++;
    else break;
  }
  return count;
}

export function isNumberPathWon(state: Pick<NumberPathGameState, "size" | "checkpoints" | "path">): boolean {
  const total = state.size * state.size;
  if (state.path.length !== total) return false;
  if (state.checkpoints.length === 0) return false;
  if (state.path[0] !== state.checkpoints[0].cell) return false;
  if (state.path[state.path.length - 1] !== state.checkpoints[state.checkpoints.length - 1].cell) return false;
  let expected = 0;
  for (const cell of state.path) {
    const checkpoint = state.checkpoints.find((entry) => entry.cell === cell);
    if (checkpoint) {
      if (checkpoint.value !== expected + 1) return false;
      expected = checkpoint.value;
    }
  }
  return expected === state.checkpoints.length;
}

/** A cell can be appended only if it is adjacent, unvisited, and the right next number. */
export function canExtendNumberPath(state: NumberPathGameState, cell: number): boolean {
  if (state.won || state.path.length === 0) return false;
  const total = state.size * state.size;
  if (state.path.length >= total) return false;
  const last = state.path[state.path.length - 1];
  if (!neighborCells(state.size, last).includes(cell)) return false;
  if (state.path.includes(cell)) return false;
  const checkpoint = numberPathCheckpointAt(state, cell);
  if (checkpoint) {
    const next = nextNumberPathCheckpoint(state);
    if (!next || checkpoint.value !== next.value) return false;
    if (checkpoint.value === state.checkpoints.length && state.path.length + 1 < total) return false;
  }
  return true;
}

export function extendNumberPath(state: NumberPathGameState, cell: number): NumberPathGameState | null {
  if (!canExtendNumberPath(state, cell)) return null;
  const path = [...state.path, cell];
  const next: NumberPathGameState = {
    ...state,
    path,
    moves: state.moves + 1,
  };
  next.won = isNumberPathWon(next);
  if (next.won) next.finishedAt = Date.now();
  return next;
}

/**
 * Extend toward a pointer's target cell one grid step at a time so fast drags
 * still register every cell they skipped.
 */
export function extendNumberPathToward(
  state: NumberPathGameState,
  targetCell: number,
): NumberPathGameState | null {
  if (state.path.length === 0) return null;
  let current = state;
  const guardMax = state.size * state.size * 2;
  for (let guard = 0; guard < guardMax; guard++) {
    const last = current.path[current.path.length - 1];
    if (last === targetCell) break;
    const { x: lx, y: ly } = cellXY(state.size, last);
    const { x: tx, y: ty } = cellXY(state.size, targetCell);
    const dx = Math.sign(tx - lx);
    const dy = Math.sign(ty - ly);
    const options = Math.abs(tx - lx) >= Math.abs(ty - ly)
      ? ([[dx, 0], [0, dy]] as const)
      : ([[0, dy], [dx, 0]] as const);
    let advanced = false;
    for (const [mx, my] of options) {
      if (mx === 0 && my === 0) continue;
      const nx = lx + mx;
      const ny = ly + my;
      if (nx < 0 || ny < 0 || nx >= state.size || ny >= state.size) continue;
      const next = extendNumberPath(current, cellIndex(state.size, nx, ny));
      if (next) {
        current = next;
        advanced = true;
        break;
      }
    }
    if (!advanced) break;
  }
  return current === state ? null : current;
}

/** Truncate the path back to (and including) an existing cell. */
export function truncateNumberPath(state: NumberPathGameState, cell: number): NumberPathGameState | null {
  const index = state.path.indexOf(cell);
  if (index < 0 || index === state.path.length - 1) return null;
  return {
    ...state,
    path: state.path.slice(0, index + 1),
    moves: state.moves + 1,
    won: false,
    finishedAt: null,
  };
}

export function undoNumberPath(state: NumberPathGameState): NumberPathGameState | null {
  if (state.path.length <= 1) return null;
  return {
    ...state,
    path: state.path.slice(0, -1),
    moves: state.moves + 1,
    won: false,
    finishedAt: null,
  };
}

export function resetNumberPathGame(state: NumberPathGameState): NumberPathGameState {
  return {
    ...state,
    path: initialNumberPath(state.checkpoints),
    moves: state.moves + 1,
    tries: state.tries + 1,
    won: false,
    finishedAt: null,
  };
}

const FREE_TRIES: Record<NumberPathDifficulty, number> = { easy: 2, medium: 2, hard: 3, expert: 3 };

export function numberPathScore(
  difficulty: NumberPathDifficulty,
  elapsedSeconds: number,
  tries: number,
  hintsUsed: number,
): number {
  const level = NUMBER_PATH_LEVELS[difficulty];
  const timeBonus = Math.max(0, (level.parSeconds - elapsedSeconds) / level.parSeconds) * 0.5;
  const tryPenalty = Math.max(0.45, 1 - Math.max(0, tries - FREE_TRIES[difficulty]) * 0.05);
  const hintPenalty = Math.max(0.6, 1 - hintsUsed * 0.2);
  return Math.max(10, Math.round(level.basePoints * (1 + timeBonus) * tryPenalty * hintPenalty));
}

export function serializeNumberPathGame(state: NumberPathGameState): string {
  const payload = {
    d: state.difficulty,
    s: state.size,
    c: state.checkpoints.map((checkpoint) => [checkpoint.value, checkpoint.cell]),
    p: state.path,
    m: state.moves,
    t: state.tries,
    h: state.hintsUsed,
  };
  return btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
}

export function parseNumberPathGame(
  difficulty: NumberPathDifficulty,
  data: string | null,
): NumberPathGameState | null {
  if (!data) return null;
  try {
    const decoded = decodeURIComponent(escape(atob(data)));
    const saved = JSON.parse(decoded) as {
      d?: string; s?: number;
      c?: [number, number][];
      p?: number[]; m?: number; t?: number; h?: number;
    };
    if (saved.d !== difficulty || !Array.isArray(saved.c) || !Array.isArray(saved.p)) return null;
    const level = NUMBER_PATH_LEVELS[difficulty];
    const total = level.size * level.size;
    if (saved.s !== level.size) return null;
    const checkpoints: NumberPathCheckpoint[] = saved.c.map((entry) => ({
      value: Number(entry[0]),
      cell: Number(entry[1]),
    }));
    if (checkpoints.length !== level.checkpoints) return null;
    const cells = new Set<number>();
    for (let i = 0; i < checkpoints.length; i++) {
      const cp = checkpoints[i];
      if (!Number.isInteger(cp.value) || cp.value !== i + 1) return null;
      if (!Number.isInteger(cp.cell) || cp.cell < 0 || cp.cell >= total || cells.has(cp.cell)) return null;
      cells.add(cp.cell);
    }
    const path = saved.p.map(Number);
    if (path.length < 1 || path.length > total) return null;
    if (path[0] !== checkpoints[0].cell) return null;
    if (new Set(path).size !== path.length) return null;
    for (let i = 0; i < path.length; i++) {
      const cell = path[i];
      if (!Number.isInteger(cell) || cell < 0 || cell >= total) return null;
      if (i > 0 && !neighborCells(level.size, path[i - 1]).includes(cell)) return null;
    }
    const state: NumberPathGameState = {
      difficulty,
      size: level.size,
      checkpoints,
      path,
      moves: Math.max(0, Math.floor(Number(saved.m) || 0)),
      tries: Math.max(0, Math.floor(Number(saved.t) || 0)),
      hintsUsed: Math.max(0, Math.floor(Number(saved.h) || 0)),
      won: false,
      finishedAt: null,
    };
    state.won = isNumberPathWon(state);
    if (state.won) state.finishedAt = Date.now();
    return state;
  } catch {
    return null;
  }
}

/** Longest common prefix length between the player's path and the puzzle solution. */
export function numberPathSolutionPrefix(
  difficulty: NumberPathDifficulty,
  seed: number,
  path: number[],
): { solution: number[]; matched: number } {
  const solution = generateNumberPathPuzzle(difficulty, seed).solution;
  let matched = 0;
  while (matched < path.length && matched < solution.length && path[matched] === solution[matched]) matched++;
  return { solution, matched };
}
