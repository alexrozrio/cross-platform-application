// Number Search — a seeded number-sequence finder on a 0–9 digit grid.
// Easy and Medium place sequences left-to-right and top-to-bottom; Hard and
// Expert use all eight directions, including diagonals and reverse sequences.

export type NumberSearchDifficulty = "easy" | "medium" | "hard" | "expert";

export interface NumberSearchLevel {
  difficulty: NumberSearchDifficulty;
  label: string;
  description: string;
  size: number;
  sequenceCount: number;
  minLength: number;
  maxLength: number;
  mode: "baby" | "adult";
}

export const NUMBER_SEARCH_LEVELS: Record<NumberSearchDifficulty, NumberSearchLevel> = {
  easy: {
    difficulty: "easy",
    label: "Easy",
    description: "6×6 · 5 sequences · 3 digits",
    size: 6,
    sequenceCount: 5,
    minLength: 3,
    maxLength: 3,
    mode: "baby",
  },
  medium: {
    difficulty: "medium",
    label: "Medium",
    description: "8×8 · 7 sequences · 3–4 digits",
    size: 8,
    sequenceCount: 7,
    minLength: 3,
    maxLength: 4,
    mode: "baby",
  },
  hard: {
    difficulty: "hard",
    label: "Hard",
    description: "10×10 · 9 sequences · 4–5 digits · all directions",
    size: 10,
    sequenceCount: 9,
    minLength: 4,
    maxLength: 5,
    mode: "adult",
  },
  expert: {
    difficulty: "expert",
    label: "Expert",
    description: "12×12 · 12 sequences · 4–6 digits · all directions",
    size: 12,
    sequenceCount: 12,
    minLength: 4,
    maxLength: 6,
    mode: "adult",
  },
};

export const NUMBER_SEARCH_DIFFICULTIES = Object.keys(NUMBER_SEARCH_LEVELS) as NumberSearchDifficulty[];

export function numberSearchLevelById(id: string): NumberSearchLevel | undefined {
  return NUMBER_SEARCH_LEVELS[id as NumberSearchDifficulty];
}

export interface NumberSearchPuzzle {
  grid: string[][];
  sequences: string[];
  placements: Record<string, number[]>;
}

const DIRECTIONS = [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]] as const;
const BABY_DIRECTIONS = [[0, 1], [1, 0]] as const;
const DIGITS = "0123456789";

function generateSequences(
  random: () => number,
  level: NumberSearchLevel,
): string[] {
  const sequences: string[] = [];
  const seen = new Set<string>();
  let guard = 0;
  while (sequences.length < level.sequenceCount && guard < level.sequenceCount * 100) {
    guard++;
    const length = level.minLength + Math.floor(random() * (level.maxLength - level.minLength + 1));
    let value = String(1 + Math.floor(random() * 9));
    for (let i = 1; i < length; i++) value += DIGITS[Math.floor(random() * DIGITS.length)];
    const reversed = [...value].reverse().join("");
    if (seen.has(value) || seen.has(reversed)) continue;
    seen.add(value);
    seen.add(reversed);
    sequences.push(value);
  }
  return sequences;
}

function tryCreateNumberSearch(difficulty: NumberSearchDifficulty, seed: number, fixedSequences?: string[]): NumberSearchPuzzle | null {
  const random = (() => {
    let n = seed >>> 0;
    return () => ((n = (n * 1664525 + 1013904223) >>> 0) / 4294967296);
  })();
  const level = NUMBER_SEARCH_LEVELS[difficulty];
  const { size } = level;
  const grid = Array.from({ length: size }, () => Array<string>(size).fill(""));
  const sequences = fixedSequences ?? generateSequences(random, level);
  const babyLevel = level.mode === "baby";
  const directions = babyLevel ? BABY_DIRECTIONS : DIRECTIONS;
  const placements: Record<string, number[]> = {};

  for (const sequence of sequences) {
    let placed = false;
    for (let attempt = 0; attempt < 500 && !placed; attempt++) {
      const [dr, dc] = directions[Math.floor(random() * directions.length)];
      const row = Math.floor(random() * size);
      const col = Math.floor(random() * size);
      const endRow = row + dr * (sequence.length - 1);
      const endCol = col + dc * (sequence.length - 1);
      if (endRow < 0 || endRow >= size || endCol < 0 || endCol >= size) continue;
      const cells = Array.from({ length: sequence.length }, (_, i) => (row + dr * i) * size + col + dc * i);
      if (cells.some((index, i) => {
        const value = grid[Math.floor(index / size)][index % size];
        return babyLevel ? Boolean(value) : Boolean(value && value !== sequence[i]);
      })) continue;
      cells.forEach((index, i) => { grid[Math.floor(index / size)][index % size] = sequence[i]; });
      placements[sequence] = cells;
      placed = true;
    }
    if (!placed) return null;
  }
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (!grid[r][c]) grid[r][c] = DIGITS[Math.floor(random() * DIGITS.length)];
    }
  }
  return { grid, sequences, placements };
}

export function createNumberSearch(difficulty: NumberSearchDifficulty, seed = Date.now(), sequences?: string[]): NumberSearchPuzzle {
  let currentSeed = seed >>> 0;
  for (let retry = 0; retry < 200; retry++) {
    const puzzle = tryCreateNumberSearch(difficulty, currentSeed, sequences);
    if (puzzle) return puzzle;
    currentSeed = (currentSeed + 1) >>> 0;
  }
  throw new Error(`Could not generate a Number Search puzzle for ${difficulty}`);
}

export function getNumberSearchLineCells(start: number, end: number, size: number): number[] {
  const sr = Math.floor(start / size), sc = start % size;
  const er = Math.floor(end / size), ec = end % size;
  const dr = er - sr, dc = ec - sc;
  if (dr !== 0 && dc !== 0 && Math.abs(dr) !== Math.abs(dc)) return [];
  const steps = Math.max(Math.abs(dr), Math.abs(dc));
  if (steps === 0) return [start];
  const rowStep = Math.sign(dr), colStep = Math.sign(dc);
  return Array.from({ length: steps + 1 }, (_, i) => (sr + rowStep * i) * size + sc + colStep * i);
}

export function numberSearchSequenceAtCells(puzzle: NumberSearchPuzzle, cells: number[]): string {
  const { size } = { size: puzzle.grid.length };
  return cells.map((index) => puzzle.grid[Math.floor(index / size)][index % size]).join("");
}

export function numberSearchMatch(
  puzzle: NumberSearchPuzzle,
  line: number[],
  found: string[],
  babyLevel: boolean,
): string | undefined {
  if (!line.length) return undefined;
  const read = numberSearchSequenceAtCells(puzzle, line);
  const reverse = [...read].reverse().join("");
  return puzzle.sequences.find((sequence) => {
    if (found.includes(sequence)) return false;
    if (!babyLevel) return sequence === read || sequence === reverse;
    const placement = puzzle.placements[sequence];
    return sequence === read && placement?.length === line.length && placement.every((cell, index) => cell === line[index]);
  });
}
