// Find the Number engine: numbers 1..N are scattered at random across an
// N×N grid. The player taps them in ascending order — 1 first, then 2, and
// so on until every number is found. Tapping a wrong number counts as a
// mistake. On Hard and Expert the remaining numbers reshuffle to new cells
// after every correct pick, so each step is a fresh scan.
//
// Boards are generated procedurally from a seed so daily challenges and
// duels deal the same layout (and the same reshuffle sequence) to every
// player.

export type FindNumberDifficulty = "easy" | "medium" | "hard" | "expert";

export interface FindNumberLevel {
  id: FindNumberDifficulty;
  label: string;
  size: number; // N×N grid
  count: number; // how many numbers (1..count) are on the board
  reshuffle: boolean; // remaining numbers move after each correct pick
  parSeconds: number;
  basePoints: number;
  xp: number;
  gems: number;
  mode: "baby" | "adult";
}

export const FIND_NUMBER_LEVELS: Record<FindNumberDifficulty, FindNumberLevel> = {
  easy: { id: "easy", label: "Easy", size: 6, count: 20, reshuffle: false, parSeconds: 90, basePoints: 250, xp: 1, gems: 1, mode: "baby" },
  medium: { id: "medium", label: "Medium", size: 7, count: 30, reshuffle: false, parSeconds: 150, basePoints: 500, xp: 2, gems: 2, mode: "baby" },
  hard: { id: "hard", label: "Hard", size: 9, count: 50, reshuffle: true, parSeconds: 300, basePoints: 1000, xp: 3, gems: 3, mode: "adult" },
  expert: { id: "expert", label: "Expert", size: 10, count: 100, reshuffle: true, parSeconds: 600, basePoints: 2000, xp: 4, gems: 5, mode: "adult" },
};

export const FIND_NUMBER_DIFFICULTIES = Object.keys(FIND_NUMBER_LEVELS) as FindNumberDifficulty[];

export interface FindNumberSnapshot {
  cells: number[][];
  next: number;
  mistakes: number;
  moves: number;
  reshuffles: number;
}

export interface FindNumberGameState {
  difficulty: FindNumberDifficulty;
  size: number;
  count: number;
  seed: number;
  /** cells[r][c] = the number shown there, or 0 for an empty cell. */
  cells: number[][];
  /** The next number the player must find (count + 1 means won). */
  next: number;
  mistakes: number;
  /** Total taps (correct + wrong). */
  moves: number;
  /** How many reshuffles have happened (drives the reshuffle RNG). */
  reshuffles: number;
  history: FindNumberSnapshot[];
  startedAt: number;
  finishedAt: number | null;
  won: boolean;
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

function reshuffleRand(state: Pick<FindNumberGameState, "seed" | "reshuffles">) {
  return mulberry32((state.seed ^ Math.imul(state.reshuffles + 1, 0x9e3779b9)) >>> 0);
}

function emptyGrid(size: number): number[][] {
  return Array.from({ length: size }, () => Array<number>(size).fill(0));
}

/** Place values 1..count into `count` distinct random cells of a size×size grid. */
function scatterNumbers(size: number, count: number, rand: () => number): number[][] {
  const cells = emptyGrid(size);
  const spots: number[] = [];
  for (let i = 0; i < size * size; i++) spots.push(i);
  for (let i = spots.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [spots[i], spots[j]] = [spots[j], spots[i]];
  }
  for (let n = 1; n <= count; n++) {
    const idx = spots[n - 1];
    cells[Math.floor(idx / size)][idx % size] = n;
  }
  return cells;
}

/**
 * Scatter every remaining number (all values still on the board) to new
 * random cells anywhere on the grid — cleared and never-filled cells are
 * fair game too. Deterministic per (seed, reshuffles) so replays and
 * daily challenges stay identical.
 */
function reshuffleRemaining(cells: number[][], rand: () => number): number[][] {
  const size = cells.length;
  const next = emptyGrid(size);
  const values: number[] = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (cells[r][c] !== 0) values.push(cells[r][c]);
    }
  }
  const spots: number[] = [];
  for (let i = 0; i < size * size; i++) spots.push(i);
  for (let i = spots.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [spots[i], spots[j]] = [spots[j], spots[i]];
  }
  for (let i = values.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [values[i], values[j]] = [values[j], values[i]];
  }
  for (let i = 0; i < values.length; i++) {
    const idx = spots[i];
    next[Math.floor(idx / size)][idx % size] = values[i];
  }
  return next;
}

export function createFindNumberGame(difficulty: FindNumberDifficulty, seed: number): FindNumberGameState {
  const level = FIND_NUMBER_LEVELS[difficulty];
  const cells = scatterNumbers(level.size, level.count, mulberry32(seed >>> 0));
  return {
    difficulty,
    size: level.size,
    count: level.count,
    seed: seed >>> 0,
    cells,
    next: 1,
    mistakes: 0,
    moves: 0,
    reshuffles: 0,
    history: [],
    startedAt: Date.now(),
    finishedAt: null,
    won: false,
  };
}

function snapshot(state: FindNumberGameState): FindNumberSnapshot {
  return {
    cells: state.cells.map((row) => [...row]),
    next: state.next,
    mistakes: state.mistakes,
    moves: state.moves,
    reshuffles: state.reshuffles,
  };
}

function finalize(state: FindNumberGameState, next: number, cells: number[][], mistakes: number, moves: number, reshuffles: number): FindNumberGameState {
  const won = next > state.count;
  const history = [...state.history, snapshot(state)];
  return {
    ...state,
    cells,
    next,
    mistakes,
    moves,
    reshuffles,
    history,
    won,
    finishedAt: won ? Date.now() : null,
  };
}

/**
 * Tap a cell. Returns a new state, or null when the tap is a no-op
 * (won board, out of bounds, or an empty cell).
 */
export function tapFindNumberCell(
  state: FindNumberGameState,
  r: number,
  c: number,
): FindNumberGameState | null {
  if (state.won) return null;
  if (r < 0 || r >= state.size || c < 0 || c >= state.size) return null;
  const value = state.cells[r][c];
  if (value === 0) return null;

  if (value === state.next) {
    // Correct pick: clear the cell, advance, reshuffle when the level calls for it.
    const cells = state.cells.map((row, ri) => row.map((v, ci) => (ri === r && ci === c ? 0 : v)));
    const next = state.next + 1;
    const won = next > state.count;
    let reshuffles = state.reshuffles;
    let finalCells = cells;
    if (!won && FIND_NUMBER_LEVELS[state.difficulty].reshuffle) {
      reshuffles += 1;
      finalCells = reshuffleRemaining(cells, reshuffleRand({ seed: state.seed, reshuffles }));
    }
    return finalize(state, next, finalCells, state.mistakes, state.moves + 1, reshuffles);
  }

  // Wrong number: mistake, board unchanged.
  return finalize(state, state.next, state.cells, state.mistakes + 1, state.moves + 1, state.reshuffles);
}

export function isFindNumberWon(state: FindNumberGameState): boolean {
  return state.next > state.count;
}

/** Fraction of numbers found (0–1). */
export function findNumberProgress(state: FindNumberGameState): number {
  if (state.count <= 0) return 0;
  return (state.next - 1) / state.count;
}

export function undoFindNumberMove(state: FindNumberGameState): FindNumberGameState | null {
  if (state.history.length === 0) return null;
  const prev = state.history[state.history.length - 1];
  return {
    ...state,
    cells: prev.cells.map((row) => [...row]),
    next: prev.next,
    mistakes: prev.mistakes,
    moves: prev.moves,
    reshuffles: prev.reshuffles,
    history: state.history.slice(0, -1),
    won: false,
    finishedAt: null,
  };
}

/** Restart from the initial deal (keeps seed/difficulty, clears history). */
export function resetFindNumberGame(difficulty: FindNumberDifficulty, seed: number): FindNumberGameState {
  return createFindNumberGame(difficulty, seed);
}

export interface FindNumberHint {
  row: number;
  col: number;
  value: number;
}

/** Hint: the cell holding the next number to find. */
export function suggestFindNumberHint(state: FindNumberGameState): FindNumberHint | null {
  if (state.won) return null;
  for (let r = 0; r < state.size; r++) {
    for (let c = 0; c < state.size; c++) {
      if (state.cells[r][c] === state.next) return { row: r, col: c, value: state.next };
    }
  }
  return null;
}

export function findNumberScore(
  difficulty: FindNumberDifficulty,
  elapsedSeconds: number,
  mistakes: number,
): number {
  const level = FIND_NUMBER_LEVELS[difficulty];
  const mistakeFactor = Math.max(0.4, 1 - mistakes * 0.05);
  const timeFactor = Math.max(0.3, Math.min(1.5, level.parSeconds / Math.max(1, elapsedSeconds)));
  return Math.round(level.basePoints * mistakeFactor * timeFactor);
}

export function serializeFindNumberGame(state: FindNumberGameState): string {
  const payload = {
    d: state.difficulty,
    s: state.size,
    n: state.count,
    seed: state.seed,
    c: state.cells,
    next: state.next,
    m: state.mistakes,
    mv: state.moves,
    rs: state.reshuffles,
    h: state.history,
  };
  return btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
}

export function parseFindNumberGame(difficulty: FindNumberDifficulty, data: string | null): FindNumberGameState | null {
  if (!data) return null;
  try {
    const decoded = decodeURIComponent(escape(atob(data)));
    const saved = JSON.parse(decoded) as {
      d?: string; s?: number; n?: number; seed?: number; c?: number[][];
      next?: number; m?: number; mv?: number; rs?: number;
      h?: { cells?: number[][]; next?: number; mistakes?: number; moves?: number; reshuffles?: number }[];
    };
    if (saved.d !== difficulty) return null;
    const level = FIND_NUMBER_LEVELS[difficulty];
    if (saved.s !== level.size || saved.n !== level.count) return null;
    const cells = saved.c;
    if (!Array.isArray(cells) || cells.length !== level.size) return null;
    for (const row of cells) {
      if (!Array.isArray(row) || row.length !== level.size) return null;
      for (const v of row) {
        if (!Number.isInteger(v) || v < 0 || v > level.count) return null;
      }
    }
    const history: FindNumberSnapshot[] = (Array.isArray(saved.h) ? saved.h : []).map((entry) => ({
      cells: Array.isArray(entry?.cells) ? entry.cells.map((row) => (Array.isArray(row) ? row.map(Number) : [])) : [],
      next: Number(entry?.next) || 1,
      mistakes: Math.max(0, Number(entry?.mistakes) || 0),
      moves: Math.max(0, Number(entry?.moves) || 0),
      reshuffles: Math.max(0, Number(entry?.reshuffles) || 0),
    })).filter((entry) => entry.cells.length === level.size && entry.cells.every((row) => row.length === level.size));
    const next = Math.min(level.count + 1, Math.max(1, Number(saved.next) || 1));
    const won = next > level.count;
    return {
      difficulty,
      size: level.size,
      count: level.count,
      seed: Number(saved.seed) >>> 0 || 0,
      cells: cells.map((row) => row.map(Number)),
      next,
      mistakes: Math.max(0, Number(saved.m) || 0),
      moves: Math.max(0, Number(saved.mv) || 0),
      reshuffles: Math.max(0, Number(saved.rs) || 0),
      history,
      startedAt: Date.now(),
      finishedAt: won ? Date.now() : null,
      won,
    };
  } catch {
    return null;
  }
}

/** Regenerate the opening board for a difficulty+seed (tests / parity). */
export function findNumberBoardForSeed(difficulty: FindNumberDifficulty, seed: number): number[][] {
  const level = FIND_NUMBER_LEVELS[difficulty];
  return scatterNumbers(level.size, level.count, mulberry32(seed >>> 0));
}
