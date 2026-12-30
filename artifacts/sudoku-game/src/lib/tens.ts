// Tens (10s) — connect adjacent number tiles (1–9) whose values add up to 10.
// Tap adjacent cells to build a path; when the running sum hits exactly 10,
// the connected numbers pop, tiles above fall down, and empty columns slide
// left. Each round allows one shuffle when no move looks available.

export type TensDifficulty = "easy" | "medium" | "hard" | "expert";

export interface TensLevel {
  difficulty: TensDifficulty;
  label: string;
  description: string;
  cols: number;
  rows: number;
  mode: "baby" | "adult";
}

export const TENS_LEVELS: Record<TensDifficulty, TensLevel> = {
  easy: {
    difficulty: "easy",
    label: "Easy",
    description: "6×6 grid, numbers 1–9",
    cols: 6,
    rows: 6,
    mode: "baby",
  },
  medium: {
    difficulty: "medium",
    label: "Medium",
    description: "8×8 grid, numbers 1–9",
    cols: 8,
    rows: 8,
    mode: "baby",
  },
  hard: {
    difficulty: "hard",
    label: "Hard",
    description: "10×10 grid, numbers 1–9",
    cols: 10,
    rows: 10,
    mode: "adult",
  },
  expert: {
    difficulty: "expert",
    label: "Expert",
    description: "10×12 grid, numbers 1–9",
    cols: 10,
    rows: 12,
    mode: "adult",
  },
};

export const TENS_DIFFICULTIES = Object.keys(TENS_LEVELS) as TensDifficulty[];

export function tensLevelById(id: string): TensLevel | undefined {
  return TENS_LEVELS[id as TensDifficulty];
}

export const TENS_LEVELS_BY_ID = TENS_LEVELS;

export const TENS_DIGIT_COLORS = [
  { name: "Rose", hex: "#f43f5e" },
  { name: "Amber", hex: "#f59e0b" },
  { name: "Emerald", hex: "#10b981" },
  { name: "Sky", hex: "#0ea5e9" },
  { name: "Violet", hex: "#8b5cf6" },
  { name: "Orange", hex: "#f97316" },
  { name: "Teal", hex: "#14b8a6" },
  { name: "Pink", hex: "#ec4899" },
  { name: "Indigo", hex: "#6366f1" },
] as const;

export const TENS_TARGET = 10;
export const TENS_SHUFFLES_PER_GAME = 3;

export interface TensBoard {
  cols: number;
  rows: number;
  /** Row-major grid of digits 1–9; -1 is an empty slot. */
  cells: number[];
}

export const TENS_COMPLETION_BONUS: Record<TensDifficulty, number> = {
  easy: 1000,
  medium: 1500,
  hard: 2200,
  expert: 3000,
};

/**
 * Max numbers left on the board for an ended run to still count as a win.
 * A 100% clear is very hard on the bigger boards, so a run that ends with
 * no moves/shuffles left (or via End run) at or below this remaining count
 * earns the full win rewards — points, XP, gems, and the completion bonus.
 */
export const TENS_WIN_MAX_REMAINING: Record<TensDifficulty, number> = {
  easy: 8,
  medium: 10,
  hard: 10,
  expert: 12,
};

/**
 * Chance each dealt number comes from the small pool (1–4) instead of 5–9.
 * Smaller numbers need longer sum-to-10 paths, which gives more ways to
 * finish a run — easier levels lean harder into them, expert stays mostly
 * large digits.
 */
export const TENS_SMALL_DIGIT_CHANCE: Record<TensDifficulty, number> = {
  easy: 0.6,
  medium: 0.5,
  hard: 0.4,
  expert: 0.3,
};

// Deterministic PRNG so daily challenges and friend challenges reproduce.
export function tensRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateTensBoard(cols: number, rows: number, rng: () => number, smallDigitChance = 0.5): TensBoard {
  const cells = new Array<number>(cols * rows);
  for (let i = 0; i < cells.length; i++) {
    cells[i] = rng() < smallDigitChance
      ? 1 + Math.floor(rng() * 4)
      : 5 + Math.floor(rng() * 5);
  }
  return { cols, rows, cells };
}

export function createTensBoard(difficulty: TensDifficulty, seed: number): TensBoard {
  const level = TENS_LEVELS[difficulty] ?? TENS_LEVELS.easy;
  const smallChance = TENS_SMALL_DIGIT_CHANCE[level.difficulty] ?? 0.5;
  for (let attempt = 0; attempt < 40; attempt++) {
    const rng = tensRng((seed + attempt * 7919) >>> 0);
    const board = generateTensBoard(level.cols, level.rows, rng, smallChance);
    if (tensHasMoves(board)) return board;
  }
  const fallback = generateTensBoard(level.cols, level.rows, tensRng(seed >>> 0), smallChance);
  if (fallback.cells.length >= 2) {
    fallback.cells[0] = 5;
    fallback.cells[1] = 5;
  }
  return fallback;
}

function inBounds(board: TensBoard, row: number, col: number): boolean {
  return row >= 0 && row < board.rows && col >= 0 && col < board.cols;
}

export function tensCellAt(board: TensBoard, index: number): number {
  if (!Number.isInteger(index) || index < 0 || index >= board.cells.length) return -1;
  return board.cells[index];
}

export function tensIsAdjacent(cols: number, a: number, b: number): boolean {
  if (a === b || a < 0 || b < 0) return false;
  const ar = Math.floor(a / cols), ac = a % cols;
  const br = Math.floor(b / cols), bc = b % cols;
  return Math.abs(ar - br) + Math.abs(ac - bc) === 1;
}

export function tensSelectionSum(board: TensBoard, selection: number[]): number {
  let sum = 0;
  for (const index of selection) {
    const value = tensCellAt(board, index);
    if (value >= 1) sum += value;
  }
  return sum;
}

/** True when `selection` is a connected orthogonal path of 2+ tiles summing to 10. */
export function tensValidSelection(board: TensBoard, selection: number[]): boolean {
  if (!Array.isArray(selection) || selection.length < 2) return false;
  const seen = new Set<number>();
  let sum = 0;
  for (let i = 0; i < selection.length; i++) {
    const index = selection[i];
    if (!Number.isInteger(index) || index < 0 || index >= board.cells.length || seen.has(index)) return false;
    const value = board.cells[index];
    if (value < 1 || value > 9) return false;
    if (i > 0 && !tensIsAdjacent(board.cols, selection[i - 1], index)) return false;
    seen.add(index);
    sum += value;
  }
  return sum === TENS_TARGET;
}

/**
 * Update the current selection after tapping `index`.
 * - Tapping the last selected tile backtracks one step.
 * - Tapping an earlier selected tile truncates the path there.
 * - Tapping an adjacent tile extends the path while the sum stays ≤ 10.
 * - Tapping a non-adjacent tile (or one that would exceed 10) starts fresh.
 */
export function tensNextSelection(board: TensBoard, selection: number[], index: number): number[] {
  const value = tensCellAt(board, index);
  if (value < 1 || value > 9) return [];
  const at = selection.indexOf(index);
  if (at !== -1) return selection.slice(0, at);
  if (selection.length === 0) return [index];
  const last = selection[selection.length - 1];
  if (!tensIsAdjacent(board.cols, last, index)) return [index];
  const sum = tensSelectionSum(board, selection);
  if (sum + value > TENS_TARGET) return [index];
  return [...selection, index];
}

export function tensRemaining(board: TensBoard): number {
  let count = 0;
  for (const value of board.cells) if (value >= 1) count += 1;
  return count;
}

export function tensTotal(board: TensBoard): number {
  return board.cols * board.rows;
}

/** Fraction of numbers cleared so far (0..1). */
export function tensProgress(board: TensBoard): number {
  const total = tensTotal(board);
  if (total <= 0) return 0;
  return Math.max(0, Math.min(1, 1 - tensRemaining(board) / total));
}

export function tensSelectionScore(length: number): number {
  return length >= 2 ? length * TENS_TARGET : 0;
}

/**
 * Remove a valid path summing to 10, then drop numbers within each column and
 * slide non-empty columns left so remaining tiles stay compacted together.
 * Returns null for an invalid or non-summing selection.
 */
export function clearTensSelection(
  board: TensBoard,
  selection: number[],
): { board: TensBoard; cleared: number; selection: number[] } | null {
  if (!tensValidSelection(board, selection)) return null;
  const removed = new Set(selection);
  const cols = board.cols;
  const rows = board.rows;
  const next = new Array<number>(cols * rows).fill(-1);
  let writeCol = 0;
  for (let col = 0; col < cols; col++) {
    const stack: number[] = [];
    for (let row = rows - 1; row >= 0; row--) {
      const cellIndex = row * cols + col;
      const value = board.cells[cellIndex];
      if (value < 1 || removed.has(cellIndex)) continue;
      stack.push(value);
    }
    if (stack.length === 0) continue;
    for (let i = 0; i < stack.length; i++) {
      next[(rows - 1 - i) * cols + writeCol] = stack[i];
    }
    writeCol += 1;
    if (writeCol >= cols) break;
  }
  return { board: { cols, rows, cells: next }, cleared: selection.length, selection: selection.slice() };
}

export interface TensFallOffset {
  dx: number;
  dy: number;
}

/**
 * For each remaining tile in `after`, how many columns/rows it must start
 * away from its old position so the UI can animate it falling and sliding.
 */
export function tensFallOffsets(
  before: TensBoard,
  removedGroup: number[],
  after: TensBoard,
): Record<number, TensFallOffset> {
  const removed = new Set(removedGroup);
  const { cols, rows } = before;
  const offsets: Record<number, TensFallOffset> = {};
  let writeCol = 0;
  for (let col = 0; col < cols; col++) {
    const stack: { index: number; row: number; col: number }[] = [];
    for (let row = rows - 1; row >= 0; row--) {
      const index = row * cols + col;
      const value = before.cells[index];
      if (value < 1 || removed.has(index)) continue;
      stack.push({ index, row, col });
    }
    if (stack.length === 0) continue;
    for (let i = 0; i < stack.length; i++) {
      const newRow = rows - 1 - i;
      const newIndex = newRow * cols + writeCol;
      const source = stack[i];
      if (after.cells[newIndex] !== before.cells[source.index]) continue;
      if (source.row !== newRow || source.col !== writeCol) {
        offsets[newIndex] = { dx: source.col - writeCol, dy: source.row - newRow };
      }
    }
    writeCol += 1;
    if (writeCol >= cols) break;
  }
  return offsets;
}

/**
 * Find a connected path of 2+ tiles summing to 10. Returns [] when no path
 * exists. Search is budget-capped so it stays fast even on large boards.
 */
export function tensFindHint(board: TensBoard): number[] {
  const { cols, rows, cells } = board;
  const visited = new Uint8Array(cells.length);
  let budget = 250_000;
  const path: number[] = [];

  const search = (index: number, sum: number): boolean => {
    if (budget-- <= 0) return false;
    if (sum === TENS_TARGET && path.length >= 2) return true;
    if (sum >= TENS_TARGET) return false;
    const row = Math.floor(index / cols);
    const col = index % cols;
    const neighbors: number[] = [];
    if (row > 0) neighbors.push(index - cols);
    if (row < rows - 1) neighbors.push(index + cols);
    if (col > 0) neighbors.push(index - 1);
    if (col < cols - 1) neighbors.push(index + 1);
    for (const next of neighbors) {
      if (visited[next] || !inBounds(board, Math.floor(next / cols), next % cols)) continue;
      const value = cells[next];
      if (value < 1 || value > 9 || sum + value > TENS_TARGET) continue;
      visited[next] = 1;
      path.push(next);
      if (search(next, sum + value)) return true;
      path.pop();
      visited[next] = 0;
      if (budget <= 0) return false;
    }
    return false;
  };

  for (let start = 0; start < cells.length; start++) {
    if (budget <= 0) break;
    const value = cells[start];
    if (value < 1 || value > 9) continue;
    visited[start] = 1;
    path.length = 0;
    path.push(start);
    if (search(start, value)) return path.slice();
    visited[start] = 0;
  }
  return [];
}

export function tensHasMoves(board: TensBoard): boolean {
  return tensFindHint(board).length >= 2;
}

/**
 * Shuffle the remaining tiles. Prefers to only rearrange the existing
 * numbers: when the multiset contains two values summing to 10, one such
 * pair is placed on an adjacent cell pair so a move is guaranteed while
 * every number stays the same. Only when no complementary pair exists are
 * the fewest possible tiles (one adjacent pair) given new values.
 */
export function shuffleTensBoard(board: TensBoard, rng: () => number): TensBoard {
  const { cols, rows } = board;
  const occupied: number[] = [];
  board.cells.forEach((value, index) => {
    if (value >= 1) occupied.push(index);
  });
  if (occupied.length < 2) return { cols, rows, cells: board.cells.slice() };

  const values = occupied.map((index) => board.cells[index]);
  const rand = (n: number) => Math.floor(rng() * n) % n;
  const shuffled = (input: number[]): number[] => {
    const arr = input.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = rand(i + 1);
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  };

  // Adjacent occupied cell pairs — the only places a sum-to-10 move can start.
  const pairs: Array<[number, number]> = [];
  for (let x = 0; x < occupied.length; x++) {
    for (let y = x + 1; y < occupied.length; y++) {
      if (tensIsAdjacent(cols, occupied[x], occupied[y])) pairs.push([occupied[x], occupied[y]]);
    }
  }

  // `fixed` pins specific cell indices to values; the rest of the occupied
  // cells are filled with `pool` in random order.
  const build = (fixed: Map<number, number>, pool: number[]): TensBoard => {
    const cells = board.cells.slice();
    const rest = occupied.filter((index) => !fixed.has(index));
    const deal = shuffled(pool);
    fixed.forEach((value, index) => { cells[index] = value; });
    rest.forEach((index, i) => { cells[index] = deal[i]; });
    return { cols, rows, cells };
  };

  // No adjacent tiles at all — a move is impossible regardless, so just permute.
  if (pairs.length === 0) return build(new Map(), values);

  // Does the remaining multiset contain two values that sum to 10?
  const counts = new Map<number, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  let pairA = -1;
  let pairB = -1;
  for (let a = 1; a <= 9 && pairA < 0; a++) {
    const b = TENS_TARGET - a;
    if (b < 1 || b > 9 || a > b) continue;
    const ca = counts.get(a) ?? 0;
    const cb = counts.get(b) ?? 0;
    if (a === b ? ca >= 2 : ca > 0 && cb > 0) {
      pairA = a;
      pairB = b;
    }
  }

  const [ci, cj] = pairs[rand(pairs.length)];

  if (pairA >= 0) {
    // Pure rearrangement: every number is preserved, only positions change.
    const pool = values.slice();
    for (const value of [pairA, pairB]) {
      const k = pool.indexOf(value);
      if (k >= 0) pool.splice(k, 1);
    }
    const fixed = new Map<number, number>([[ci, pairA], [cj, pairB]]);
    if (rand(2) === 1) {
      fixed.set(ci, pairB);
      fixed.set(cj, pairA);
    }
    return build(fixed, pool);
  }

  // No two remaining numbers can sum to 10 — change the minimum: this one
  // adjacent pair becomes a valid sum, every other tile keeps its number.
  const a = 1 + rand(9);
  const pool = values.filter((_, k) => occupied[k] !== ci && occupied[k] !== cj);
  return build(new Map([[ci, a], [cj, TENS_TARGET - a]]), pool);
}

// ─── Points formula (mirrors artifacts/api-server/src/routes/tens-games.ts) ──

const BASE_POINTS: Record<TensDifficulty, number> = { easy: 250, medium: 450, hard: 800, expert: 1600 };
export const TENS_PAR_SECONDS: Record<TensDifficulty, number> = { easy: 120, medium: 240, hard: 360, expert: 540 };
export const TENS_PAR_MOVES: Record<TensDifficulty, number> = { easy: 12, medium: 18, hard: 24, expert: 36 };

export function tensTimeFactor(difficulty: TensDifficulty, elapsedSeconds: number): number {
  const par = TENS_PAR_SECONDS[difficulty];
  if (elapsedSeconds <= par) return 1;
  return Math.max(0.5, par / Math.max(1, elapsedSeconds));
}

export function tensMoveFactor(difficulty: TensDifficulty, moves: number): number {
  const parMoves = TENS_PAR_MOVES[difficulty];
  const ratio = Math.min(1.2, parMoves / Math.max(1, moves));
  return 0.6 + 0.4 * Math.min(1, ratio);
}

export function tensPoints(
  difficulty: TensDifficulty,
  elapsedSeconds: number,
  moves: number,
  won: boolean,
  progress: number,
): number {
  const raw = BASE_POINTS[difficulty] *
    tensTimeFactor(difficulty, elapsedSeconds) *
    tensMoveFactor(difficulty, moves);
  const progressFactor = won ? 1 : Math.max(0.1, Math.min(1, progress));
  return Math.max(10, Math.round(raw * progressFactor));
}

// ─── Daily / challenge seed helpers ──────────────────────────────────────

/** Deterministic seed for a daily challenge date + difficulty. */
export function tensDailySeed(dateKey: string, difficulty: TensDifficulty): number {
  let h = 2166136261;
  const s = `tens:${dateKey}:${difficulty}`;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Today's daily challenge date key (YYYY-MM-DD, local time). */
export function tensTodayKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
