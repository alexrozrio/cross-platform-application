// Nonogram engine: a picross-style logic puzzle. An N×N grid is shown with
// run-length clues for every row (left) and column (top) — e.g. "1 3" means
// one filled cell, a gap, then three filled cells in a row. The player taps
// cells to fill them (green) or unfill them. A puzzle is solved when every
// row and column's filled run-lengths match its clues exactly.
//
// Puzzles are generated procedurally: a random blobby picture is drawn with
// horizontal symmetry and smoothing passes, then the row/column clues are
// derived from it. The same seed always produces the same board (daily
// challenges, duels). Any fill that satisfies all clues wins — the generated
// picture is the reference used for hints and progress.

export type NonogramDifficulty = "easy" | "medium" | "hard" | "expert";

export interface NonogramLevel {
  id: NonogramDifficulty;
  label: string;
  size: number; // N×N grid
  parMoves: number;
  parSeconds: number;
  basePoints: number;
  xp: number;
  gems: number;
  mode: "baby" | "adult";
}

export const NONOGRAM_LEVELS: Record<NonogramDifficulty, NonogramLevel> = {
  easy: { id: "easy", label: "Easy", size: 5, parMoves: 35, parSeconds: 240, basePoints: 250, xp: 1, gems: 1, mode: "baby" },
  medium: { id: "medium", label: "Medium", size: 10, parMoves: 90, parSeconds: 600, basePoints: 500, xp: 2, gems: 2, mode: "baby" },
  hard: { id: "hard", label: "Hard", size: 15, parMoves: 200, parSeconds: 1200, basePoints: 900, xp: 3, gems: 3, mode: "adult" },
  expert: { id: "expert", label: "Expert", size: 20, parMoves: 350, parSeconds: 1800, basePoints: 1600, xp: 4, gems: 5, mode: "adult" },
};

export const NONOGRAM_DIFFICULTIES = Object.keys(NONOGRAM_LEVELS) as NonogramDifficulty[];

// Cell states: binary fill — a cell is either filled (counts toward clues)
// or not. There is no separate "marked empty" state.
export const CELL_EMPTY = 0;
export const CELL_FILLED = 1;

export interface NonogramPuzzle {
  size: number;
  /** Reference picture: 1 = filled. Any clue-satisfying fill wins. */
  solution: number[][];
  /** Run-length clues per row / column (empty array = fully empty line). */
  rowClues: number[][];
  colClues: number[][];
}

export interface NonogramGameState {
  difficulty: NonogramDifficulty;
  size: number;
  solution: number[][];
  rowClues: number[][];
  colClues: number[][];
  cells: number[][]; // CELL_* per cell
  moves: number;
  history: number[][][];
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

/** Run-length encoding of a 0/1 line: [1,0,1,1] → [1,2]. Empty → []. */
export function lineClue(line: number[]): number[] {
  const runs: number[] = [];
  let run = 0;
  for (const v of line) {
    if (v) run++;
    else if (run) { runs.push(run); run = 0; }
  }
  if (run) runs.push(run);
  return runs;
}

function sameClue(a: number[], b: number[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

/**
 * Generate a puzzle: draw a random horizontally-symmetric blobby picture,
 * smooth it so shapes look organic, derive the run-length clues, and keep
 * only pictures with reasonable density and no fully-empty lines.
 */
export function generateNonogramPuzzle(difficulty: NonogramDifficulty, seed: number): NonogramPuzzle {
  const level = NONOGRAM_LEVELS[difficulty];
  for (let attempt = 0; attempt < 500; attempt++) {
    const puzzle = generateOnce(level.size, seed + attempt * 0x9e3779b9);
    if (puzzle) return puzzle;
  }
  const puzzle = generateOnce(level.size, seed);
  if (!puzzle) throw new Error("nonogram: failed to generate puzzle");
  return puzzle;
}

function generateOnce(size: number, seed: number): NonogramPuzzle | null {
  const rand = mulberry32(seed);
  // Start from random noise at ~45% density, mirrored horizontally.
  const grid: number[][] = [];
  for (let r = 0; r < size; r++) {
    grid.push([]);
    for (let c = 0; c < size; c++) {
      grid[r].push(c < Math.ceil(size / 2) ? (rand() < 0.45 ? 1 : 0) : grid[r][size - 1 - c]);
    }
  }
  const mirror = () => {
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < Math.floor(size / 2); c++) grid[r][size - 1 - c] = grid[r][c];
    }
  };
  // Smoothing passes: cells with many filled neighbours fill in, cells with
  // few empty out, and borderline cells stay random — merges noise into
  // blobby shapes while keeping seed variety. Re-mirror after each pass.
  for (let pass = 0; pass < 2; pass++) {
    const next: number[][] = grid.map((row) => [...row]);
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        let n = 0;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (!dr && !dc) continue;
            const rr = r + dr, cc = c + dc;
            if (rr >= 0 && rr < size && cc >= 0 && cc < size && grid[rr][cc]) n++;
          }
        }
        next[r][c] = n >= 4 ? 1 : n <= 1 ? 0 : rand() < 0.5 ? 1 : 0;
      }
    }
    for (let r = 0; r < size; r++) grid[r] = next[r];
    mirror();
  }
  // Normalize density into the target band (~28–60% filled) by flipping
  // random cells in mirrored pairs, preserving the horizontal symmetry.
  // Large grids overshoot the old 25–65% guard almost every attempt, so
  // rejection sampling alone made Expert generation fail/timeout.
  const flipCell = (r: number, c: number) => {
    grid[r][c] ^= 1;
    const mc = size - 1 - c;
    if (mc !== c) grid[r][mc] ^= 1;
  };
  const pairDelta = (c: number) => (size - 1 - c === c ? 1 : 2);
  let filled = 0;
  for (const row of grid) for (const v of row) filled += v;
  const total = size * size;
  const minFilled = Math.ceil(total * 0.28);
  const maxFilled = Math.floor(total * 0.6);
  let guard = 0;
  while (filled > maxFilled && guard++ < total * 8) {
    const r = Math.floor(rand() * size);
    const c = Math.floor(rand() * size);
    if (grid[r][c]) {
      flipCell(r, c);
      filled -= pairDelta(c);
    }
  }
  guard = 0;
  while (filled < minFilled && guard++ < total * 8) {
    const r = Math.floor(rand() * size);
    const c = Math.floor(rand() * size);
    if (!grid[r][c]) {
      flipCell(r, c);
      filled += pairDelta(c);
    }
  }
  const density = filled / total;
  if (density < 0.25 || density > 0.65) return null;
  const rowClues = grid.map((row) => lineClue(row));
  const colClues: number[][] = [];
  for (let c = 0; c < size; c++) colClues.push(lineClue(grid.map((row) => row[c])));
  // Every row and column must have at least one filled cell — fully-empty
  // clue lines make for confusing puzzles.
  if (rowClues.some((clue) => clue.length === 0) || colClues.some((clue) => clue.length === 0)) return null;
  return { size, solution: grid, rowClues, colClues };
}

export function createNonogramGame(difficulty: NonogramDifficulty, seed: number): NonogramGameState {
  const puzzle = generateNonogramPuzzle(difficulty, seed);
  return {
    difficulty,
    size: puzzle.size,
    solution: puzzle.solution,
    rowClues: puzzle.rowClues,
    colClues: puzzle.colClues,
    cells: puzzle.solution.map((row) => row.map(() => CELL_EMPTY)),
    moves: 0,
    history: [],
    startedAt: Date.now(),
    finishedAt: null,
    won: false,
  };
}

/** Run-length clue of the player's current fill in a row / column. */
export function nonogramRowClue(state: NonogramGameState, r: number): number[] {
  return lineClue(state.cells[r]);
}

export function nonogramColClue(state: NonogramGameState, c: number): number[] {
  return lineClue(state.cells.map((row) => row[c]));
}

/** True when a row / column's current fill already matches its clue. */
export function nonogramRowDone(state: NonogramGameState, r: number): boolean {
  return sameClue(nonogramRowClue(state, r), state.rowClues[r]);
}

export function nonogramColDone(state: NonogramGameState, c: number): boolean {
  return sameClue(nonogramColClue(state, c), state.colClues[c]);
}

/**
 * Toggle a cell between empty and filled. Returns a new state, or null when
 * the move is illegal (won board or out of bounds).
 */
export function cycleNonogramCell(
  state: NonogramGameState,
  r: number,
  c: number,
): NonogramGameState | null {
  if (state.won) return null;
  if (r < 0 || r >= state.size || c < 0 || c >= state.size) return null;
  const next = state.cells[r][c] === CELL_FILLED ? CELL_EMPTY : CELL_FILLED;
  const cells = state.cells.map((row, ri) => row.map((v, ci) => (ri === r && ci === c ? next : v)));
  const history = [...state.history, state.cells.map((row) => [...row])];
  const candidate: NonogramGameState = { ...state, cells, moves: state.moves + 1, history };
  const won = isNonogramWon(candidate);
  return { ...candidate, won, finishedAt: won ? Date.now() : null };
}

/** Set a cell directly to a target state (used by hints). Counts as a move. */
export function setNonogramCell(
  state: NonogramGameState,
  r: number,
  c: number,
  target: number,
): NonogramGameState | null {
  if (state.won) return null;
  if (state.cells[r][c] === target) return null;
  const cells = state.cells.map((row, ri) => row.map((v, ci) => (ri === r && ci === c ? target : v)));
  const history = [...state.history, state.cells.map((row) => [...row])];
  const candidate: NonogramGameState = { ...state, cells, moves: state.moves + 1, history };
  const won = isNonogramWon(candidate);
  return { ...candidate, won, finishedAt: won ? Date.now() : null };
}

export function isNonogramWon(state: NonogramGameState): boolean {
  for (let r = 0; r < state.size; r++) if (!nonogramRowDone(state, r)) return false;
  for (let c = 0; c < state.size; c++) if (!nonogramColDone(state, c)) return false;
  return true;
}

/** Fraction of cells whose fill-state matches the reference picture (0–1). */
export function nonogramProgress(state: NonogramGameState): number {
  const total = state.size * state.size;
  if (!total) return 0;
  let correct = 0;
  for (let r = 0; r < state.size; r++) {
    for (let c = 0; c < state.size; c++) {
      if ((state.cells[r][c] === CELL_FILLED) === (state.solution[r][c] === 1)) correct++;
    }
  }
  return correct / total;
}

export function undoNonogramMove(state: NonogramGameState): NonogramGameState | null {
  if (state.history.length === 0) return null;
  const prev = state.history[state.history.length - 1];
  return {
    ...state,
    cells: prev.map((row) => [...row]),
    moves: Math.max(0, state.moves - 1),
    history: state.history.slice(0, -1),
    won: false,
    finishedAt: null,
  };
}

/** Restart from the initial deal (keeps seed/difficulty, clears history). */
export function resetNonogramGame(difficulty: NonogramDifficulty, seed: number): NonogramGameState {
  return createNonogramGame(difficulty, seed);
}

export interface NonogramHint {
  row: number;
  col: number;
  filled: boolean; // the fill-state the cell should be in
}

/**
 * Hint: find the first cell (scan order) whose fill-state differs from the
 * reference picture and return the state it should be in. Returns null when
 * the board already matches the reference.
 */
export function suggestNonogramHint(state: NonogramGameState): NonogramHint | null {
  for (let r = 0; r < state.size; r++) {
    for (let c = 0; c < state.size; c++) {
      const shouldFill = state.solution[r][c] === 1;
      const isFilled = state.cells[r][c] === CELL_FILLED;
      if (isFilled !== shouldFill) return { row: r, col: c, filled: shouldFill };
    }
  }
  return null;
}

export function nonogramScore(
  difficulty: NonogramDifficulty,
  elapsedSeconds: number,
  moves: number,
): number {
  const level = NONOGRAM_LEVELS[difficulty];
  const moveFactor = Math.max(0.2, Math.min(1.6, level.parMoves / Math.max(1, moves)));
  const timeFactor = Math.max(0.3, Math.min(1.5, level.parSeconds / Math.max(1, elapsedSeconds)));
  return Math.round(level.basePoints * moveFactor * timeFactor);
}

export function serializeNonogramGame(state: NonogramGameState): string {
  const payload = {
    d: state.difficulty,
    s: state.size,
    sol: state.solution,
    rc: state.rowClues,
    cc: state.colClues,
    c: state.cells,
    m: state.moves,
    h: state.history,
  };
  return btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
}

export function parseNonogramGame(difficulty: NonogramDifficulty, data: string | null): NonogramGameState | null {
  if (!data) return null;
  try {
    const decoded = decodeURIComponent(escape(atob(data)));
    const saved = JSON.parse(decoded) as {
      d?: string; s?: number; sol?: number[][]; rc?: number[][]; cc?: number[][];
      c?: number[][]; m?: number; h?: number[][][];
    };
    if (saved.d !== difficulty) return null;
    const level = NONOGRAM_LEVELS[difficulty];
    const size = level.size;
    const bitGrid = (input: unknown): number[][] | null => {
      if (!Array.isArray(input) || input.length !== size) return null;
      const out: number[][] = [];
      for (const row of input) {
        if (!Array.isArray(row) || row.length !== size) return null;
        out.push(row.map((v) => (v ? 1 : 0)));
      }
      return out;
    };
    const clueGrid = (input: unknown): number[][] | null => {
      if (!Array.isArray(input) || input.length !== size) return null;
      const out: number[][] = [];
      for (const row of input) {
        if (!Array.isArray(row)) return null;
        out.push(row.map(Number).filter((v) => Number.isInteger(v) && v > 0));
      }
      return out;
    };
    const solution = bitGrid(saved.sol);
    const rowClues = clueGrid(saved.rc);
    const colClues = clueGrid(saved.cc);
    const cells = bitGrid(saved.c);
    if (!solution || !rowClues || !colClues || !cells) return null;
    const history = (Array.isArray(saved.h) ? saved.h : []).map((entry) =>
      Array.isArray(entry) ? entry.map((row) => (Array.isArray(row) ? row.map(Number) : [])) : [],
    );
    const probe: NonogramGameState = {
      difficulty, size, solution, rowClues, colClues, cells,
      moves: 0, history: [], startedAt: 0, finishedAt: null, won: false,
    };
    const won = isNonogramWon(probe);
    return {
      ...probe,
      moves: Math.max(0, Number(saved.m) || 0),
      history,
      startedAt: Date.now(),
      finishedAt: won ? Date.now() : null,
      won,
    };
  } catch {
    return null;
  }
}

/** Regenerate the puzzle for a difficulty+seed (server-side parity / tests). */
export function nonogramPuzzleForSeed(difficulty: NonogramDifficulty, seed: number): NonogramPuzzle {
  return generateNonogramPuzzle(difficulty, seed);
}
