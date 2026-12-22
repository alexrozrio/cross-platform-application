// Color Balls — same-color group clearing puzzle (SameGame style).
// Tap/click a connected group of 2+ same-color balls to pop it. Balls above
// fall down, empty columns slide left, and the round ends when no adjacent
// same-color pair remains. Clearing the whole board earns a completion bonus.

export type ColorBallsDifficulty = "easy" | "medium" | "hard" | "expert";

export interface ColorBallsLevel {
  difficulty: ColorBallsDifficulty;
  label: string;
  description: string;
  cols: number;
  rows: number;
  colors: number;
  mode: "baby" | "adult";
}

export const COLOR_BALLS_LEVELS: Record<ColorBallsDifficulty, ColorBallsLevel> = {
  easy: {
    difficulty: "easy",
    label: "Easy",
    description: "8×8 grid, 4 colors",
    cols: 8,
    rows: 8,
    colors: 4,
    mode: "baby",
  },
  medium: {
    difficulty: "medium",
    label: "Medium",
    description: "10×10 grid, 5 colors",
    cols: 10,
    rows: 10,
    colors: 5,
    mode: "baby",
  },
  hard: {
    difficulty: "hard",
    label: "Hard",
    description: "10×12 grid, 6 colors",
    cols: 10,
    rows: 12,
    colors: 6,
    mode: "adult",
  },
  expert: {
    difficulty: "expert",
    label: "Expert",
    description: "12×14 grid, 7 colors",
    cols: 12,
    rows: 14,
    colors: 7,
    mode: "adult",
  },
};

export const COLOR_BALLS_DIFFICULTIES = Object.keys(COLOR_BALLS_LEVELS) as ColorBallsDifficulty[];

export function colorBallsLevelById(id: string): ColorBallsLevel | undefined {
  return COLOR_BALLS_LEVELS[id as ColorBallsDifficulty];
}

export const COLOR_BALLS_LEVELS_BY_ID = COLOR_BALLS_LEVELS;

export const COLOR_BALLS_PALETTE = [
  { name: "Rose", hex: "#f43f5e" },
  { name: "Amber", hex: "#f59e0b" },
  { name: "Emerald", hex: "#10b981" },
  { name: "Sky", hex: "#2563eb" },
  { name: "Violet", hex: "#8b5cf6" },
  { name: "Orange", hex: "#f97316" },
  { name: "Teal", hex: "#0891b2" },
  { name: "Pink", hex: "#ec4899" },
] as const;

export interface ColorBallsBoard {
  cols: number;
  rows: number;
  /** Row-major grid of palette indices; -1 is an empty slot. */
  cells: number[];
}

export const COLOR_BALLS_COMPLETION_BONUS: Record<ColorBallsDifficulty, number> = {
  easy: 1000,
  medium: 1500,
  hard: 2200,
  expert: 3000,
};

/**
 * Max balls left on the board for an ended run to still count as a win.
 * A 100% clear is very hard on the bigger boards, so a run that ends with
 * no moves/shuffles left (or via End run) at or below this remaining count
 * earns the full win rewards — points, XP, gems, and the completion bonus.
 */
export const COLOR_BALLS_WIN_MAX_REMAINING: Record<ColorBallsDifficulty, number> = {
  easy: 6,
  medium: 8,
  hard: 10,
  expert: 12,
};

// Deterministic PRNG so daily challenges and friend challenges reproduce.
export function colorBallsRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateColorBallsBoard(
  cols: number,
  rows: number,
  colorCount: number,
  rng: () => number,
): ColorBallsBoard {
  const safeColors = Math.max(2, Math.min(COLOR_BALLS_PALETTE.length, colorCount));
  const cells = new Array<number>(cols * rows);
  for (let i = 0; i < cells.length; i++) {
    cells[i] = Math.floor(rng() * safeColors) % safeColors;
  }
  return { cols, rows, cells };
}

export function createColorBallsBoard(difficulty: ColorBallsDifficulty, seed: number): ColorBallsBoard {
  const level = COLOR_BALLS_LEVELS[difficulty] ?? COLOR_BALLS_LEVELS.easy;
  for (let attempt = 0; attempt < 30; attempt++) {
    const rng = colorBallsRng((seed + attempt * 7919) >>> 0);
    const board = generateColorBallsBoard(level.cols, level.rows, level.colors, rng);
    if (colorBallsHasMoves(board)) return board;
  }
  return generateColorBallsBoard(level.cols, level.rows, level.colors, colorBallsRng(seed >>> 0));
}

function inBounds(board: ColorBallsBoard, row: number, col: number): boolean {
  return row >= 0 && row < board.rows && col >= 0 && col < board.cols;
}

export function colorBallsCellAt(board: ColorBallsBoard, index: number): number {
  if (!Number.isInteger(index) || index < 0 || index >= board.cells.length) return -1;
  return board.cells[index];
}

/** Flood-fill the same-color connected group at `index`. Empty cells return []. */
export function colorBallsGroupAt(board: ColorBallsBoard, index: number): number[] {
  if (!Number.isInteger(index) || index < 0 || index >= board.cells.length) return [];
  const color = board.cells[index];
  if (color < 0) return [];
  const seen = new Uint8Array(board.cells.length);
  const group: number[] = [];
  const stack = [index];
  seen[index] = 1;
  while (stack.length) {
    const current = stack.pop()!;
    group.push(current);
    const col = current % board.cols;
    const row = Math.floor(current / board.cols);
    const neighbors: [number, number][] = [];
    if (row > 0) neighbors.push([row - 1, col]);
    if (row < board.rows - 1) neighbors.push([row + 1, col]);
    if (col > 0) neighbors.push([row, col - 1]);
    if (col < board.cols - 1) neighbors.push([row, col + 1]);
    for (const [nr, nc] of neighbors) {
      if (!inBounds(board, nr, nc)) continue;
      const next = nr * board.cols + nc;
      if (!seen[next] && board.cells[next] === color) {
        seen[next] = 1;
        stack.push(next);
      }
    }
  }
  return group;
}

export function colorBallsHasMoves(board: ColorBallsBoard): boolean {
  for (let row = 0; row < board.rows; row++) {
    for (let col = 0; col < board.cols; col++) {
      const color = board.cells[row * board.cols + col];
      if (color < 0) continue;
      if (col + 1 < board.cols && board.cells[row * board.cols + col + 1] === color) return true;
      if (row + 1 < board.rows && board.cells[(row + 1) * board.cols + col] === color) return true;
    }
  }
  return false;
}

export function colorBallsRemaining(board: ColorBallsBoard): number {
  let count = 0;
  for (const value of board.cells) if (value >= 0) count += 1;
  return count;
}

export function colorBallsTotal(board: ColorBallsBoard): number {
  return board.cols * board.rows;
}

/** Fraction of balls cleared so far (0..1). */
export function colorBallsProgress(board: ColorBallsBoard): number {
  const total = colorBallsTotal(board);
  if (total <= 0) return 0;
  return Math.max(0, Math.min(1, 1 - colorBallsRemaining(board) / total));
}

export function colorBallsGroupScore(size: number): number {
  return size >= 2 ? size * (size - 1) : 0;
}

/**
 * Remove a same-color group at `index` (must have size >= 2), then drop balls
 * within each column and slide non-empty columns left so remaining balls stay
 * compacted together. Returns null for an invalid or single-ball tap.
 */
export function clearColorBallsGroup(
  board: ColorBallsBoard,
  index: number,
): { board: ColorBallsBoard; cleared: number; group: number[] } | null {
  const group = colorBallsGroupAt(board, index);
  if (group.length < 2) return null;
  const removed = new Set(group);
  const cols = board.cols;
  const rows = board.rows;
  const next = new Array<number>(cols * rows).fill(-1);
  let writeCol = 0;
  for (let col = 0; col < cols; col++) {
    const stack: number[] = [];
    for (let row = rows - 1; row >= 0; row--) {
      const cellIndex = row * cols + col;
      const color = board.cells[cellIndex];
      if (color < 0 || removed.has(cellIndex)) continue;
      stack.push(color);
    }
    if (stack.length === 0) continue;
    for (let i = 0; i < stack.length; i++) {
      next[(rows - 1 - i) * cols + writeCol] = stack[i];
    }
    writeCol += 1;
    if (writeCol >= cols) break;
  }
  return { board: { cols, rows, cells: next }, cleared: group.length, group };
}

export interface ColorBallsFallOffset {
  dx: number;
  dy: number;
}

/**
 * For each ball in `after`, how many columns/rows it must start away from its
 * old position so the UI can animate it falling and sliding into place.
 */
export function colorBallsFallOffsets(
  before: ColorBallsBoard,
  removedGroup: number[],
  after: ColorBallsBoard,
): Record<number, ColorBallsFallOffset> {
  const removed = new Set(removedGroup);
  const { cols, rows } = before;
  const offsets: Record<number, ColorBallsFallOffset> = {};
  let writeCol = 0;
  for (let col = 0; col < cols; col++) {
    const stack: { index: number; row: number; col: number }[] = [];
    for (let row = rows - 1; row >= 0; row--) {
      const index = row * cols + col;
      const color = before.cells[index];
      if (color < 0 || removed.has(index)) continue;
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

export function colorBallsFindHint(board: ColorBallsBoard): number[] {
  const visited = new Uint8Array(board.cells.length);
  let best: number[] = [];
  for (let index = 0; index < board.cells.length; index++) {
    if (visited[index] || board.cells[index] < 0) continue;
    const group = colorBallsGroupAt(board, index);
    for (const cell of group) visited[cell] = 1;
    if (group.length > best.length) best = group;
  }
  return best.length >= 2 ? best : [];
}

/**
 * Re-deal the remaining balls: permutes colors across occupied cells so the
 * per-color counts (and therefore progress/score) stay identical. Retries
 * until the shuffled board has at least one move when possible.
 */
export function shuffleColorBallsBoard(
  board: ColorBallsBoard,
  rng: () => number = Math.random,
): ColorBallsBoard {
  const occupied: number[] = [];
  for (let i = 0; i < board.cells.length; i++) if (board.cells[i] >= 0) occupied.push(i);
  if (occupied.length < 2) return board;
  const values = occupied.map((i) => board.cells[i]);
  let next = board;
  for (let attempt = 0; attempt < 80; attempt++) {
    for (let i = values.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = values[i];
      values[i] = values[j];
      values[j] = tmp;
    }
    const cells = board.cells.slice();
    for (let k = 0; k < occupied.length; k++) cells[occupied[k]] = values[k];
    next = { cols: board.cols, rows: board.rows, cells };
    if (colorBallsHasMoves(next)) return next;
  }
  return next;
}

// ─── Points formula (mirrors artifacts/api-server/src/routes/color-balls-games.ts) ──

const BASE_POINTS: Record<ColorBallsDifficulty, number> = { easy: 250, medium: 450, hard: 800, expert: 1600 };
export const COLOR_BALLS_PAR_SECONDS: Record<ColorBallsDifficulty, number> = { easy: 150, medium: 300, hard: 480, expert: 720 };
export const COLOR_BALLS_PAR_MOVES: Record<ColorBallsDifficulty, number> = { easy: 16, medium: 24, hard: 34, expert: 46 };

export function colorBallsTimeFactor(difficulty: ColorBallsDifficulty, elapsedSeconds: number): number {
  const par = COLOR_BALLS_PAR_SECONDS[difficulty];
  if (elapsedSeconds <= par) return 1;
  return Math.max(0.5, par / Math.max(1, elapsedSeconds));
}

export function colorBallsMoveFactor(difficulty: ColorBallsDifficulty, moves: number): number {
  const parMoves = COLOR_BALLS_PAR_MOVES[difficulty];
  const ratio = Math.min(1.2, parMoves / Math.max(1, moves));
  return 0.6 + 0.4 * Math.min(1, ratio);
}

export function colorBallsPoints(
  difficulty: ColorBallsDifficulty,
  elapsedSeconds: number,
  moves: number,
  won: boolean,
  progress: number,
): number {
  const raw = BASE_POINTS[difficulty] *
    colorBallsTimeFactor(difficulty, elapsedSeconds) *
    colorBallsMoveFactor(difficulty, moves);
  const progressFactor = won ? 1 : Math.max(0.1, Math.min(1, progress));
  return Math.max(10, Math.round(raw * progressFactor));
}

// ─── Daily / challenge seed helpers ──────────────────────────────────────

/** Deterministic seed for a daily challenge date + difficulty. */
export function colorBallsDailySeed(dateKey: string, difficulty: ColorBallsDifficulty): number {
  let h = 2166136261;
  const s = `color-balls:${dateKey}:${difficulty}`;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Today's daily challenge date key (YYYY-MM-DD, local time). */
export function colorBallsTodayKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
