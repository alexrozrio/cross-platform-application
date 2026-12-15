// Shikaku — rectangle partition puzzle.
// The board is a size x size grid containing numbered clue cells. Draw
// rectangles (drag corner to corner) so that every rectangle contains
// exactly one clue and its area equals that clue's number. Rectangles must
// tile the whole grid — no overlaps, no gaps.

export type ShikakuDifficulty = "easy" | "medium" | "hard" | "expert";

export interface ShikakuLevel {
  difficulty: ShikakuDifficulty;
  label: string;
  description: string;
  size: number;
  /** Target range for the number of clue rectangles. */
  minRects: number;
  maxRects: number;
  mode: "baby" | "adult";
}

export const SHIKAKU_LEVELS: Record<ShikakuDifficulty, ShikakuLevel> = {
  easy: {
    difficulty: "easy",
    label: "Easy",
    description: "5×5 grid, ~6 rectangles",
    size: 5,
    minRects: 4,
    maxRects: 7,
    mode: "baby",
  },
  medium: {
    difficulty: "medium",
    label: "Medium",
    description: "6×6 grid, ~8 rectangles",
    size: 6,
    minRects: 6,
    maxRects: 9,
    mode: "baby",
  },
  hard: {
    difficulty: "hard",
    label: "Hard",
    description: "7×7 grid, ~10 rectangles",
    size: 7,
    minRects: 8,
    maxRects: 12,
    mode: "adult",
  },
  expert: {
    difficulty: "expert",
    label: "Expert",
    description: "8×8 grid, ~13 rectangles",
    size: 8,
    minRects: 10,
    maxRects: 15,
    mode: "adult",
  },
};

export const SHIKAKU_DIFFICULTIES = Object.keys(SHIKAKU_LEVELS) as ShikakuDifficulty[];

export function shikakuLevelById(id: string): ShikakuLevel | undefined {
  return SHIKAKU_LEVELS[id as ShikakuDifficulty];
}

export const SHIKAKU_LEVELS_BY_ID = SHIKAKU_LEVELS;

export const SHIKAKU_PALETTE = [
  { name: "Rose", hex: "#f43f5e" },
  { name: "Amber", hex: "#f59e0b" },
  { name: "Emerald", hex: "#10b981" },
  { name: "Sky", hex: "#0ea5e9" },
  { name: "Violet", hex: "#8b5cf6" },
  { name: "Orange", hex: "#f97316" },
  { name: "Teal", hex: "#14b8a6" },
  { name: "Pink", hex: "#ec4899" },
] as const;

export interface ShikakuClue {
  /** The number shown on the clue cell: exact rectangle area required. */
  area: number;
  /** Cell index (row * size + col) that displays the number. */
  cell: number;
}

/** Inclusive rectangle bounds. */
export interface ShikakuRect {
  r1: number;
  c1: number;
  r2: number;
  c2: number;
}

export interface ShikakuPuzzle {
  size: number;
  clues: ShikakuClue[];
  /** Solution rectangles (one per clue), used for hints. */
  rects: ShikakuRect[];
  /** cellRect[cell] = index into rects for the generated solution. */
  cellRect: number[];
}

// Deterministic PRNG so daily challenges and friend challenges reproduce.
export function shikakuRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rectArea(r: ShikakuRect): number {
  return (r.r2 - r.r1 + 1) * (r.c2 - r.c1 + 1);
}

function rectCells(r: ShikakuRect, size: number): number[] {
  const cells: number[] = [];
  for (let row = r.r1; row <= r.r2; row++) {
    for (let col = r.c1; col <= r.c2; col++) cells.push(row * size + col);
  }
  return cells;
}

/**
 * Generate a solvable puzzle by recursively partitioning the grid with
 * guillotine cuts until the leaf count lands in [minRects, maxRects].
 * Each leaf becomes one clue whose number is its area; the clue is drawn
 * on a random interior cell. Returns null if generation fails.
 */
export function generateShikakuPuzzle(
  size: number,
  minRects: number,
  maxRects: number,
  rng: () => number,
): ShikakuPuzzle | null {
  for (let attempt = 0; attempt < 120; attempt++) {
    const target = minRects + Math.floor(rng() * (maxRects - minRects + 1));
    const rects: ShikakuRect[] = [{ r1: 0, c1: 0, r2: size - 1, c2: size - 1 }];

    let guard = 400;
    while (rects.length < target && guard-- > 0) {
      // Splittable leaves: area >= 6 so both sides keep >= 3 cells.
      const candidates = rects
        .map((r, i) => ({ r, i }))
        .filter(({ r }) => {
          const h = r.r2 - r.r1 + 1;
          const w = r.c2 - r.c1 + 1;
          return rectArea(r) >= 6 && (h >= 2 || w >= 2);
        });
      if (!candidates.length) break;
      // Prefer larger rectangles most of the time for balanced puzzles.
      candidates.sort((a, b) => rectArea(b.r) - rectArea(a.r));
      const pick = rng() < 0.65
        ? candidates[0]
        : candidates[Math.floor(rng() * Math.min(candidates.length, 4))];
      const { r, i } = pick;
      const h = r.r2 - r.r1 + 1;
      const w = r.c2 - r.c1 + 1;
      // A horizontal cut is possible when both parts can hold >= 3 cells.
      const hMin = Math.ceil(3 / w);
      const hMax = h - hMin;
      const canHorizontal = hMax >= hMin;
      const vMin = Math.ceil(3 / h);
      const vMax = w - vMin;
      const canVertical = vMax >= vMin;

      let horizontal: boolean;
      if (canHorizontal && canVertical) horizontal = rng() < 0.5;
      else if (canHorizontal) horizontal = true;
      else if (canVertical) horizontal = false;
      else continue;

      rects.splice(i, 1);
      if (horizontal) {
        const top = hMin + Math.floor(rng() * (hMax - hMin + 1));
        const cut = r.r1 + top;
        rects.push({ r1: r.r1, c1: r.c1, r2: cut - 1, c2: r.c2 });
        rects.push({ r1: cut, c1: r.c1, r2: r.r2, c2: r.c2 });
      } else {
        const left = vMin + Math.floor(rng() * (vMax - vMin + 1));
        const cut = r.c1 + left;
        rects.push({ r1: r.r1, c1: r.c1, r2: r.r2, c2: cut - 1 });
        rects.push({ r1: r.r1, c1: cut, r2: r.r2, c2: r.c2 });
      }
    }

    if (rects.length < minRects || rects.length > maxRects) continue;

    // Build clues: one per rect, displayed on a random interior cell.
    const clues: ShikakuClue[] = [];
    const cellRect = new Array<number>(size * size).fill(-1);
    for (let i = 0; i < rects.length; i++) {
      const cells = rectCells(rects[i], size);
      for (const cell of cells) cellRect[cell] = i;
      clues.push({ area: cells.length, cell: cells[Math.floor(rng() * cells.length)] });
    }
    // Sanity: every cell covered exactly once.
    if (cellRect.some((v) => v < 0)) continue;
    return { size, clues, rects, cellRect };
  }
  return null;
}

// ─── Play state ──────────────────────────────────────────────────────────

export interface ShikakuPlacedRect extends ShikakuRect {
  /** Index into puzzle.clues — which clue this rectangle satisfies. */
  clue: number;
}

export interface ShikakuPlayState {
  size: number;
  clues: ShikakuClue[];
  /** cellOwner[cell] = index into placedRects, or -1 if empty. */
  cellOwner: number[];
  placedRects: ShikakuPlacedRect[];
}

/** Create the initial playable board: no rectangles placed yet. */
export function createShikakuBoard(puzzle: ShikakuPuzzle): ShikakuPlayState {
  return {
    size: puzzle.size,
    clues: puzzle.clues,
    cellOwner: new Array<number>(puzzle.size * puzzle.size).fill(-1),
    placedRects: [],
  };
}

/** All cells inside a rect (inclusive bounds), assuming in-range input. */
export function shikakuRectCellList(rect: ShikakuRect, size: number): number[] {
  return rectCells(rect, size);
}

/** Normalize drag corners into a valid rect, or null if degenerate/out of bounds. */
export function normalizeShikakuRect(
  a: { row: number; col: number },
  b: { row: number; col: number },
  size: number,
): ShikakuRect | null {
  const r1 = Math.min(a.row, b.row);
  const r2 = Math.max(a.row, b.row);
  const c1 = Math.min(a.col, b.col);
  const c2 = Math.max(a.col, b.col);
  if (r1 < 0 || c1 < 0 || r2 >= size || c2 >= size) return null;
  if (r1 === r2 && c1 === c2) return null;
  return { r1, c1, r2, c2 };
}

/** Clue index inside a rect, or -1 if zero/multiple clues. */
export function shikakuClueIndexInRect(state: ShikakuPlayState, rect: ShikakuRect): number {
  let found = -1;
  for (let row = rect.r1; row <= rect.r2; row++) {
    for (let col = rect.c1; col <= rect.c2; col++) {
      const cell = row * state.size + col;
      const idx = state.clues.findIndex((clue) => clue.cell === cell);
      if (idx >= 0) {
        if (found >= 0) return -1; // multiple clues — invalid
        found = idx;
      }
    }
  }
  return found;
}

/**
 * Can this rect be placed? It must be in bounds, cover only empty cells,
 * contain exactly one clue, and its area must equal that clue's number.
 */
export function canPlaceShikakuRect(
  state: ShikakuPlayState,
  rect: ShikakuRect,
): { ok: boolean; clue: number } {
  const { size, cellOwner, clues } = state;
  if (rect.r1 < 0 || rect.c1 < 0 || rect.r2 >= size || rect.c2 >= size) return { ok: false, clue: -1 };
  if (rect.r1 > rect.r2 || rect.c1 > rect.c2) return { ok: false, clue: -1 };
  const clue = shikakuClueIndexInRect(state, rect);
  if (clue < 0) return { ok: false, clue: -1 };
  const area = (rect.r2 - rect.r1 + 1) * (rect.c2 - rect.c1 + 1);
  if (area !== clues[clue].area) return { ok: false, clue };
  for (let row = rect.r1; row <= rect.r2; row++) {
    for (let col = rect.c1; col <= rect.c2; col++) {
      if (cellOwner[row * size + col] !== -1) return { ok: false, clue };
    }
  }
  return { ok: true, clue };
}

/** Place a valid rect. Returns a new state (immutable). */
export function placeShikakuRect(
  state: ShikakuPlayState,
  rect: ShikakuRect,
): ShikakuPlayState {
  const check = canPlaceShikakuRect(state, rect);
  if (!check.ok) return state;
  const placed: ShikakuPlacedRect = { ...rect, clue: check.clue };
  const cellOwner = state.cellOwner.slice();
  const ownerIndex = state.placedRects.length;
  for (const cell of rectCells(rect, state.size)) cellOwner[cell] = ownerIndex;
  return { ...state, cellOwner, placedRects: [...state.placedRects, placed] };
}

/** Remove the most recently placed rect (undo). */
export function removeLastShikakuRect(state: ShikakuPlayState): ShikakuPlayState {
  const last = state.placedRects[state.placedRects.length - 1];
  if (!last) return state;
  const cellOwner = state.cellOwner.slice();
  for (const cell of rectCells(last, state.size)) cellOwner[cell] = -1;
  return { ...state, cellOwner, placedRects: state.placedRects.slice(0, -1) };
}

/** All cells covered → win. */
export function isShikakuComplete(state: ShikakuPlayState): boolean {
  return state.cellOwner.every((v) => v >= 0);
}

/** Fraction of cells covered (0..1) — used for partial-progress scoring. */
export function shikakuProgress(state: ShikakuPlayState): number {
  const total = state.cellOwner.length;
  if (total === 0) return 0;
  return state.cellOwner.reduce((n, v) => n + (v >= 0 ? 1 : 0), 0) / total;
}

/** Index of the clue shown on a cell, or -1. */
export function shikakuClueAt(state: ShikakuPlayState, cell: number): number {
  return state.clues.findIndex((clue) => clue.cell === cell);
}

// ─── Serialization ───────────────────────────────────────────────────────

export function serializeShikakuState(state: ShikakuPlayState): string {
  return state.placedRects.map((r) => `${r.r1},${r.c1},${r.r2},${r.c2}`).join(";");
}

export function deserializeShikakuState(
  data: string,
  clues: ShikakuClue[],
  size: number,
): ShikakuPlayState {
  const state = createShikakuBoard({ size, clues, rects: [], cellRect: new Array(size * size).fill(-1) });
  for (const part of data.split(";")) {
    if (!part) continue;
    const [r1, c1, r2, c2] = part.split(",").map(Number);
    if ([r1, c1, r2, c2].some((n) => !Number.isInteger(n))) continue;
    const rect: ShikakuRect = { r1, c1, r2, c2 };
    const check = canPlaceShikakuRect(state, rect);
    if (!check.ok) continue;
    const placed: ShikakuPlacedRect = { ...rect, clue: check.clue };
    const cellOwner = state.cellOwner.slice();
    for (const cell of rectCells(rect, size)) cellOwner[cell] = state.placedRects.length;
    state.cellOwner = cellOwner;
    state.placedRects = [...state.placedRects, placed];
  }
  return state;
}

// ─── Scoring ──────────────────────────────────────────────────────────────

const SHIKAKU_BASE_POINTS: Record<ShikakuDifficulty, number> = {
  easy: 250,
  medium: 450,
  hard: 800,
  expert: 1600,
};

/** Points awarded for completing a puzzle at a difficulty. */
export function shikakuPointsFor(
  difficulty: ShikakuDifficulty,
  moves: number,
  parMoves: number,
): number {
  const eff = Math.max(moves, parMoves);
  const ratio = parMoves / eff;
  return Math.round(SHIKAKU_BASE_POINTS[difficulty] * (0.6 + 0.4 * ratio));
}

/** Par moves = number of rectangles (one placement per clue). */
export function shikakuParMoves(puzzle: ShikakuPuzzle): number {
  return Math.max(1, puzzle.clues.length);
}

const SHIKAKU_PAR_SECONDS: Record<ShikakuDifficulty, number> = {
  easy: 120, medium: 240, hard: 420, expert: 600,
};

/** Client-side display score — mirrors the server's points formula. */
export function shikakuScore(
  difficulty: ShikakuDifficulty,
  elapsedSeconds: number,
  moves: number,
  puzzle: ShikakuPuzzle,
): number {
  const parMoves = shikakuParMoves(puzzle);
  const parSec = SHIKAKU_PAR_SECONDS[difficulty];
  const timeFactor = elapsedSeconds <= parSec ? 1 : Math.max(0.5, parSec / Math.max(1, elapsedSeconds));
  const moveRatio = Math.min(1.2, parMoves / Math.max(1, moves));
  const moveFactor = 0.6 + 0.4 * Math.min(1, moveRatio);
  return Math.max(10, Math.round(shikakuPointsFor(difficulty, moves, parMoves) * timeFactor * moveFactor));
}

// ─── Daily / challenge seed helpers ──────────────────────────────────────

/** Deterministic seed for a daily challenge date + difficulty. */
export function shikakuDailySeed(dateKey: string, difficulty: ShikakuDifficulty): number {
  let h = 2166136261;
  const s = `shikaku:${dateKey}:${difficulty}`;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Build a puzzle from a numeric seed (used for challenges + daily). */
export function shikakuPuzzleFromSeed(
  difficulty: ShikakuDifficulty,
  seed: number,
): ShikakuPuzzle {
  const level = shikakuLevelById(difficulty) ?? SHIKAKU_LEVELS.easy;
  for (let i = 0; i < 200; i++) {
    const rng = shikakuRng((seed + i * 7919) >>> 0);
    const puzzle = generateShikakuPuzzle(level.size, level.minRects, level.maxRects, rng);
    if (puzzle) return puzzle;
  }
  // Fallback: should never happen for sane configs — one rect per row band.
  const size = level.size;
  const rects: ShikakuRect[] = [];
  const clues: ShikakuClue[] = [];
  const cellRect = new Array<number>(size * size).fill(-1);
  for (let r = 0; r < size; r++) {
    rects.push({ r1: r, c1: 0, r2: r, c2: size - 1 });
    clues.push({ area: size, cell: r * size });
    for (let c = 0; c < size; c++) cellRect[r * size + c] = r;
  }
  return { size, clues, rects, cellRect };
}

/** Today's daily challenge date key (YYYY-MM-DD, local time). */
export function shikakuTodayKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
