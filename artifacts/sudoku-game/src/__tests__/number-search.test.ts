import { describe, it, expect } from 'vitest';
import {
  NUMBER_SEARCH_LEVELS,
  NUMBER_SEARCH_DIFFICULTIES,
  createNumberSearch,
  getNumberSearchLineCells,
  numberSearchSequenceAtCells,
  numberSearchMatch,
  type NumberSearchPuzzle,
} from '../lib/number-search';
import { summarizeNumberSearchStats, type NumberSearchCompletion } from '../lib/number-search-stats';

function checkPuzzleIntegrity(puzzle: NumberSearchPuzzle, difficulty: (typeof NUMBER_SEARCH_DIFFICULTIES)[number]) {
  const level = NUMBER_SEARCH_LEVELS[difficulty];
  expect(puzzle.grid).toHaveLength(level.size);
  for (const row of puzzle.grid) {
    expect(row).toHaveLength(level.size);
    for (const cell of row) expect(cell).toMatch(/^\d$/);
  }
  expect(puzzle.sequences).toHaveLength(level.sequenceCount);
  expect(new Set(puzzle.sequences).size).toBe(level.sequenceCount);
  for (const sequence of puzzle.sequences) {
    expect(sequence).toMatch(/^\d+$/);
    expect(sequence.length).toBeGreaterThanOrEqual(level.minLength);
    expect(sequence.length).toBeLessThanOrEqual(level.maxLength);
    const cells = puzzle.placements[sequence];
    expect(cells).toHaveLength(sequence.length);
    expect(numberSearchSequenceAtCells(puzzle, cells)).toBe(sequence);
    for (let i = 0; i < cells.length; i++) {
      const row = Math.floor(cells[i] / level.size);
      const col = cells[i] % level.size;
      expect(row).toBeGreaterThanOrEqual(0);
      expect(row).toBeLessThan(level.size);
      expect(col).toBeGreaterThanOrEqual(0);
      expect(col).toBeLessThan(level.size);
      if (i > 0) {
        const previous = cells[i - 1];
        const dr = Math.abs(row - Math.floor(previous / level.size));
        const dc = Math.abs(col - (previous % level.size));
        expect(Math.max(dr, dc)).toBe(1);
        if (level.mode === 'baby') {
          expect(row).toBeGreaterThanOrEqual(Math.floor(previous / level.size));
          expect(col).toBeGreaterThanOrEqual(previous % level.size);
        }
      }
    }
  }
  if (level.mode === 'baby') {
    const used = new Set<number>();
    for (const sequence of puzzle.sequences) {
      for (const cell of puzzle.placements[sequence]) {
        expect(used.has(cell)).toBe(false);
        used.add(cell);
      }
    }
  }
}

describe('number search levels', () => {
  it('defines four canonical levels with increasing grids and sequences', () => {
    const levels = NUMBER_SEARCH_DIFFICULTIES.map((difficulty) => NUMBER_SEARCH_LEVELS[difficulty]);
    expect(levels.map((level) => level.label)).toEqual(['Easy', 'Medium', 'Hard', 'Expert']);
    expect(levels[0].mode).toBe('baby');
    expect(levels[1].mode).toBe('baby');
    expect(levels[2].mode).toBe('adult');
    expect(levels[3].mode).toBe('adult');
    for (let i = 1; i < levels.length; i++) {
      expect(levels[i].size).toBeGreaterThan(levels[i - 1].size);
      expect(levels[i].sequenceCount).toBeGreaterThan(levels[i - 1].sequenceCount);
    }
  });
});

describe('number search generation', () => {
  it('is deterministic for a given difficulty and seed', () => {
    const a = createNumberSearch('medium', 4242);
    const b = createNumberSearch('medium', 4242);
    expect(a).toEqual(b);
  });

  it('produces different sequences and layouts for different seeds', () => {
    const a = createNumberSearch('hard', 101);
    const b = createNumberSearch('hard', 102);
    expect(a.sequences).not.toEqual(b.sequences);
    expect(a.grid).not.toEqual(b.grid);
  });

  it('builds a valid puzzle for every level across many seeds', () => {
    for (const difficulty of NUMBER_SEARCH_DIFFICULTIES) {
      const level = NUMBER_SEARCH_LEVELS[difficulty];
      for (let seed = 1; seed <= 30; seed++) {
        const puzzle = createNumberSearch(difficulty, seed);
        expect(puzzle.sequences).toHaveLength(level.sequenceCount);
        checkPuzzleIntegrity(puzzle, difficulty);
      }
    }
  });

  it('only places forward horizontal/vertical sequences on Easy and Medium', () => {
    for (const difficulty of ['easy', 'medium'] as const) {
      const puzzle = createNumberSearch(difficulty, 777);
      const size = puzzle.grid.length;
      for (const sequence of puzzle.sequences) {
        const cells = puzzle.placements[sequence];
        const first = cells[0];
        const last = cells[cells.length - 1];
        expect(last).toBeGreaterThan(first);
      }
      expect(size).toBe(NUMBER_SEARCH_LEVELS[difficulty].size);
    }
  });
});

describe('number search selection helpers', () => {
  it('returns straight line cells in all eight directions', () => {
    expect(getNumberSearchLineCells(0, 2, 5)).toEqual([0, 1, 2]);
    expect(getNumberSearchLineCells(0, 10, 5)).toEqual([0, 5, 10]);
    expect(getNumberSearchLineCells(12, 0, 5)).toEqual([12, 6, 0]);
    expect(getNumberSearchLineCells(0, 7, 5)).toEqual([]);
    expect(getNumberSearchLineCells(4, 4, 5)).toEqual([4]);
  });

  it('matches forward and reverse reads on adult levels and only exact placements on baby levels', () => {
    const puzzle: NumberSearchPuzzle = {
      grid: [
        ['1', '2', '3'],
        ['4', '5', '6'],
        ['7', '8', '9'],
      ],
      sequences: ['123'],
      placements: { '123': [0, 1, 2] },
    };
    expect(numberSearchMatch(puzzle, [0, 1, 2], [], true)).toBe('123');
    expect(numberSearchMatch(puzzle, [2, 1, 0], [], true)).toBeUndefined();
    expect(numberSearchMatch(puzzle, [2, 1, 0], [], false)).toBe('123');
    expect(numberSearchMatch(puzzle, [0, 1], [], false)).toBeUndefined();
    expect(numberSearchMatch(puzzle, [0, 1, 2], ['123'], false)).toBeUndefined();
  });
});

describe('number search stats', () => {
  it('summarizes completions and streaks', () => {
    const history: NumberSearchCompletion[] = [
      { difficulty: 'easy', elapsedSeconds: 45, completedAt: '2026-12-14T10:00:00.000Z' },
      { difficulty: 'easy', elapsedSeconds: 30, completedAt: '2026-12-15T10:00:00.000Z' },
      { difficulty: 'hard', elapsedSeconds: 200, completedAt: '2026-12-16T10:00:00.000Z' },
    ];
    const stats = summarizeNumberSearchStats(history);
    expect(stats.totalGames).toBe(3);
    expect(stats.bestTimes).toEqual({ easy: 30, hard: 200 });
    expect(stats.averageTime).toBe(92);
    expect(stats.bestStreak).toBeGreaterThanOrEqual(3);
  });
});
