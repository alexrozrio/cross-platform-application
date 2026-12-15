// Color Fill — flood-fill region puzzle.
// The board is a size x size grid. A handful of "seed" cells show a number:
// that number is the exact size of the color region that must grow from the
// seed through empty cells (4-directional). Each region belongs to a fixed
// color. Fill every cell so each color claims exactly its numbered count.

export type ColorFillDifficulty = "easy" | "medium" | "hard" | "expert";

export interface ColorFillLevel {
  difficulty: ColorFillDifficulty;
  label: string;
  description: string;
  size: number;
  colors: number;
  minRegion: number;
  maxRegion: number;
  mode: "baby" | "adult";
}

export const COLOR_FILL_LEVELS: Record<ColorFillDifficulty, ColorFillLevel> = {
  easy: {
    difficulty: "easy",
    label: "Easy",
    description: "5×5 grid, 4 colors",
    size: 5,
    colors: 4,
    minRegion: 3,
    maxRegion: 9,
    mode: "baby",
  },
  medium: {
    difficulty: "medium",
    label: "Medium",
    description: "6×6 grid, 5 colors",
    size: 6,
    colors: 5,
    minRegion: 4,
    maxRegion: 12,
    mode: "baby",
  },
  hard: {
    difficulty: "hard",
    label: "Hard",
    description: "7×7 grid, 6 colors",
    size: 7,
    colors: 6,
    minRegion: 5,
    maxRegion: 16,
    mode: "adult",
  },
  expert: {
    difficulty: "expert",
    label: "Expert",
    description: "8×8 grid, 7 colors",
    size: 8,
    colors: 7,
    minRegion: 6,
    maxRegion: 20,
    mode: "adult",
  },
};

export const COLOR_FILL_DIFFICULTIES = Object.keys(COLOR_FILL_LEVELS) as ColorFillDifficulty[];

export function colorFillLevelById(id: string): ColorFillLevel | undefined {
  return COLOR_FILL_LEVELS[id as ColorFillDifficulty];
}

export const COLOR_FILL_LEVELS_BY_ID = COLOR_FILL_LEVELS;

export const COLOR_FILL_PALETTE = [
  { name: "Rose", hex: "#f43f5e" },
  { name: "Amber", hex: "#f59e0b" },
  { name: "Emerald", hex: "#10b981" },
  { name: "Sky", hex: "#0ea5e9" },
  { name: "Violet", hex: "#8b5cf6" },
  { name: "Orange", hex: "#f97316" },
  { name: "Teal", hex: "#14b8a6" },
  { name: "Pink", hex: "#ec4899" },
] as const;

export interface ColorFillRegion {
  /** Index into COLOR_FILL_PALETTE. */
  color: number;
  /** Exact number of cells this region must occupy. */
  target: number;
  /** Seed cell index (row * size + col) that displays the target number. */
  seed: number;
}

export interface ColorFillPuzzle {
  size: number;
  regions: ColorFillRegion[];
  /** solution[cell] = region index that owns the cell in the generated partition. */
  solution: number[];
}

export function colorFillNeighbors(index: number, size: number): number[] {
  const r = Math.floor(index / size);
  const c = index % size;
  const out: number[] = [];
  if (r > 0) out.push(index - size);
  if (r < size - 1) out.push(index + size);
  if (c > 0) out.push(index - 1);
  if (c < size - 1) out.push(index + 1);
  return out;
}

// Deterministic PRNG so daily challenges and friend challenges reproduce.
export function colorFillRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled<T>(arr: T[], rng: () => number): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Generate a puzzle: partition the grid into `colors` connected regions,
 * each of an exact target size, seeded at one cell per region.
 * Returns null if generation fails (caller retries with another seed).
 */
export function generateColorFillPuzzle(
  size: number,
  colorCount: number,
  minRegion: number,
  maxRegion: number,
  rng: () => number,
): ColorFillPuzzle | null {
  const total = size * size;

  for (let attempt = 0; attempt < 60; attempt++) {
    // 1. Pick well-spread seeds.
    const seeds: number[] = [];
    const minDist = Math.max(1, Math.floor(size / 2));
    const candidates = shuffled(
      Array.from({ length: total }, (_, i) => i),
      rng,
    );
    for (const cell of candidates) {
      if (seeds.length >= colorCount) break;
      const cr = Math.floor(cell / size);
      const cc = cell % size;
      const far = seeds.every((s) => {
        const sr = Math.floor(s / size);
        const sc = s % size;
        return Math.abs(sr - cr) + Math.abs(sc - cc) >= minDist;
      });
      if (far || seeds.length === 0) seeds.push(cell);
    }
    if (seeds.length < colorCount) continue;

    // 2. Distribute target sizes summing to `total`, each within bounds.
    const targets = distributeSizes(total, colorCount, minRegion, maxRegion, rng);
    if (!targets) continue;

    // 3. Grow regions to their quotas via randomized frontier expansion.
    const regionOf = new Array<number>(total).fill(-1);
    const frontiers: Set<number>[] = seeds.map(() => new Set());
    seeds.forEach((s, i) => {
      regionOf[s] = i;
      for (const n of colorFillNeighbors(s, size)) {
        if (regionOf[n] === -1) frontiers[i].add(n);
      }
    });
    const remaining = targets.slice();
    seeds.forEach((_, i) => {
      remaining[i] -= 1;
    });

    let failed = false;
    let guard = total * total;
    while (remaining.some((r) => r > 0) && guard-- > 0) {
      // Regions that still need cells and have a frontier.
      const active = remaining
        .map((r, i) => ({ r, i }))
        .filter(({ r, i }) => r > 0 && frontiers[i].size > 0);
      if (active.length === 0) {
        failed = true;
        break;
      }
      // Pick the most constrained region most of the time.
      active.sort((a, b) => a.r - b.r);
      const pick = rng() < 0.7 ? active[0] : active[Math.floor(rng() * active.length)];
      const i = pick.i;
      // Choose a random frontier cell.
      const cells = Array.from(frontiers[i]);
      const cell = cells[Math.floor(rng() * cells.length)];
      regionOf[cell] = i;
      remaining[i] -= 1;
      frontiers[i].delete(cell);
      for (const n of colorFillNeighbors(cell, size)) {
        if (regionOf[n] === -1) frontiers[i].add(n);
      }
    }
    if (failed || remaining.some((r) => r > 0)) continue;

    // Assign colors: shuffle palette indices so seeds don't bias colors.
    const colorOrder = shuffled(
      Array.from({ length: colorCount }, (_, i) => i),
      rng,
    );
    const regions: ColorFillRegion[] = seeds.map((seed, i) => ({
      color: colorOrder[i] % COLOR_FILL_PALETTE.length,
      target: targets[i],
      seed,
    }));

    return { size, regions, solution: regionOf };
  }
  return null;
}

function distributeSizes(
  total: number,
  count: number,
  min: number,
  max: number,
  rng: () => number,
): number[] | null {
  if (count * min > total || count * max < total) return null;
  // Start at min, distribute the remainder randomly within caps.
  const sizes = new Array<number>(count).fill(min);
  let left = total - count * min;
  const cap = max - min;
  let guard = total * 10;
  while (left > 0 && guard-- > 0) {
    const i = Math.floor(rng() * count);
    const add = Math.min(cap - (sizes[i] - min), left, 1 + Math.floor(rng() * 4));
    if (add <= 0) continue;
    sizes[i] += add;
    left -= add;
  }
  if (left > 0) return null;
  return shuffled(sizes, rng);
}

export interface ColorFillPlayState {
  size: number;
  /** cellRegion[cell] = region index that owns the cell, or -1 if empty. */
  cellRegion: number[];
  regions: ColorFillRegion[];
}

/** Create the initial playable board: only seed cells are filled. */
export function createColorFillBoard(puzzle: ColorFillPuzzle): ColorFillPlayState {
  const cellRegion = new Array<number>(puzzle.size * puzzle.size).fill(-1);
  puzzle.regions.forEach((r, i) => {
    cellRegion[r.seed] = i;
  });
  return { size: puzzle.size, cellRegion, regions: puzzle.regions };
}

/** Cells claimed so far per region. */
export function colorFillCounts(state: ColorFillPlayState): number[] {
  const counts = state.regions.map(() => 0);
  for (const v of state.cellRegion) if (v >= 0) counts[v] += 1;
  return counts;
}

/**
 * Can region `regionIdx` claim `cell`? Cell must be empty, in bounds, and
 * 4-adjacent to a cell already owned by that region. Regions may grow past
 * their target — overfilling is a mistake the player fixes with undo; only
 * an exact partition wins.
 */
export function canColorFillClaim(
  state: ColorFillPlayState,
  regionIdx: number,
  cell: number,
): boolean {
  const { size, cellRegion } = state;
  if (cell < 0 || cell >= cellRegion.length) return false;
  if (cellRegion[cell] !== -1) return false;
  return colorFillNeighbors(cell, size).some((n) => cellRegion[n] === regionIdx);
}

/** Claim a cell for a region. Returns a new state (immutable). */
export function claimColorFillCell(
  state: ColorFillPlayState,
  regionIdx: number,
  cell: number,
): ColorFillPlayState {
  if (!canColorFillClaim(state, regionIdx, cell)) return state;
  const cellRegion = state.cellRegion.slice();
  cellRegion[cell] = regionIdx;
  return { ...state, cellRegion };
}

/** All cells filled AND every region at its target → win. */
export function isColorFillComplete(state: ColorFillPlayState): boolean {
  const counts = colorFillCounts(state);
  return state.cellRegion.every((v) => v >= 0) &&
    counts.every((c, i) => c === state.regions[i].target);
}

/** Fraction of cells claimed (0..1) — used for partial-progress scoring. */
export function colorFillProgress(state: ColorFillPlayState): number {
  const total = state.cellRegion.length;
  if (total === 0) return 0;
  return state.cellRegion.reduce((n, v) => n + (v >= 0 ? 1 : 0), 0) / total;
}

/** Region index that owns a cell, or -1. */
export function colorFillRegionAt(state: ColorFillPlayState, cell: number): number {
  return state.cellRegion[cell] ?? -1;
}

// ─── Serialization (for challenge/game persistence) ──────────────────────

export function serializeColorFillState(state: ColorFillPlayState): string {
  return state.cellRegion.join("");
}

export function deserializeColorFillState(
  data: string,
  regions: ColorFillRegion[],
  size: number,
): ColorFillPlayState {
  const cellRegion = data
    .split("")
    .map((ch) => {
      const n = Number(ch);
      return Number.isInteger(n) && n >= 0 && n < regions.length ? n : -1;
    });
  // Pad/truncate defensively.
  while (cellRegion.length < size * size) cellRegion.push(-1);
  return { size, cellRegion: cellRegion.slice(0, size * size), regions };
}

// ─── Scoring ──────────────────────────────────────────────────────────────

/** Points awarded for completing a puzzle at a difficulty. */
export function colorFillPointsFor(
  difficulty: ColorFillDifficulty,
  moves: number,
  parMoves: number,
): number {
  const base: Record<ColorFillDifficulty, number> = {
    easy: 100,
    medium: 200,
    hard: 350,
    expert: 500,
  };
  const eff = Math.max(moves, parMoves);
  const ratio = parMoves / eff;
  return Math.round(base[difficulty] * (0.6 + 0.4 * ratio));
}

/** Par moves estimate: total cells minus regions (one claim per cell after seeds). */
export function colorFillParMoves(puzzle: ColorFillPuzzle): number {
  const totalClaims = puzzle.regions.reduce((a, r) => a + r.target, 0);
  const seeds = puzzle.regions.length;
  return Math.max(1, totalClaims - seeds);
}

const COLOR_FILL_PAR_SECONDS: Record<ColorFillDifficulty, number> = {
  easy: 120, medium: 240, hard: 420, expert: 600,
};

/** Client-side display score — mirrors the server's points formula. */
export function colorFillScore(
  difficulty: ColorFillDifficulty,
  elapsedSeconds: number,
  moves: number,
  puzzle: ColorFillPuzzle,
): number {
  const parMoves = colorFillParMoves(puzzle);
  const parSec = COLOR_FILL_PAR_SECONDS[difficulty];
  const timeFactor = elapsedSeconds <= parSec ? 1 : Math.max(0.5, parSec / Math.max(1, elapsedSeconds));
  const moveRatio = Math.min(1.2, parMoves / Math.max(1, moves));
  const moveFactor = 0.6 + 0.4 * Math.min(1, moveRatio);
  return Math.max(10, Math.round(colorFillPointsFor(difficulty, moves, parMoves) * timeFactor * moveFactor));
}

// ─── Daily / challenge seed helpers ──────────────────────────────────────

/** Deterministic seed for a daily challenge date + difficulty. */
export function colorFillDailySeed(dateKey: string, difficulty: ColorFillDifficulty): number {
  let h = 2166136261;
  const s = `color-fill:${dateKey}:${difficulty}`;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Build a puzzle from a numeric seed (used for challenges + daily). */
export function colorFillPuzzleFromSeed(
  difficulty: ColorFillDifficulty,
  seed: number,
): ColorFillPuzzle {
  const level = colorFillLevelById(difficulty) ?? COLOR_FILL_LEVELS.easy;
  for (let i = 0; i < 200; i++) {
    const rng = colorFillRng((seed + i * 7919) >>> 0);
    const puzzle = generateColorFillPuzzle(
      level.size,
      level.colors,
      level.minRegion,
      level.maxRegion,
      rng,
    );
    if (puzzle) return puzzle;
  }
  // Fallback: should never happen for sane configs.
  const cells = level.size * level.size;
  return {
    size: level.size,
    regions: [{ color: 0, target: cells, seed: 0 }],
    solution: new Array<number>(cells).fill(0),
  };
}

/** Today's daily challenge date key (YYYY-MM-DD, local time). */
export function colorFillTodayKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
