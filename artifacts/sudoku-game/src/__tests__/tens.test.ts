import { describe, it, expect } from 'vitest';
import {
  TENS_LEVELS,
  TENS_DIGIT_COLORS,
  TENS_TARGET,
  TENS_SHUFFLES_PER_GAME,
  TENS_COMPLETION_BONUS,
  tensRng,
  createTensBoard,
  tensIsAdjacent,
  tensSelectionSum,
  tensValidSelection,
  tensNextSelection,
  tensHasMoves,
  tensRemaining,
  tensTotal,
  tensProgress,
  tensSelectionScore,
  clearTensSelection,
  tensFallOffsets,
  tensFindHint,
  shuffleTensBoard,
  tensPoints,
  tensDailySeed,
  type TensBoard,
} from '../lib/tens';
import { summarizeTensStats, type TensCompletion } from '../lib/tens-stats';

function board(cols: number, rows: number, cells: number[]): TensBoard {
  return { cols, rows, cells };
}

describe('tens levels', () => {
  it('defines four levels with growing grid size', () => {
    const levels = [TENS_LEVELS.easy, TENS_LEVELS.medium, TENS_LEVELS.hard, TENS_LEVELS.expert];
    expect(levels.map((l) => l.label)).toEqual(['Easy', 'Medium', 'Hard', 'Expert']);
    for (let i = 0; i < levels.length; i++) {
      expect(levels[i].cols * levels[i].rows).toBeGreaterThan(0);
      if (i > 0) {
        expect(levels[i].cols * levels[i].rows).toBeGreaterThanOrEqual(levels[i - 1].cols * levels[i - 1].rows);
      }
    }
    expect(TENS_COMPLETION_BONUS.expert).toBeGreaterThan(TENS_COMPLETION_BONUS.easy);
    expect(TENS_DIGIT_COLORS).toHaveLength(9);
    expect(TENS_SHUFFLES_PER_GAME).toBe(3);
  });
});

describe('board generation', () => {
  it('is deterministic for a given difficulty and seed', () => {
    const a = createTensBoard('medium', 12345);
    const b = createTensBoard('medium', 12345);
    expect(a).toEqual(b);
    expect(a.cols).toBe(TENS_LEVELS.medium.cols);
    expect(a.rows).toBe(TENS_LEVELS.medium.rows);
    expect(tensRemaining(a)).toBe(a.cols * a.rows);
    expect(tensHasMoves(a)).toBe(true);
    for (const cell of a.cells) {
      expect(cell).toBeGreaterThanOrEqual(1);
      expect(cell).toBeLessThanOrEqual(9);
    }
  });

  it('produces different boards for different seeds', () => {
    const a = createTensBoard('easy', 1);
    const b = createTensBoard('easy', 2);
    expect(a.cells).not.toEqual(b.cells);
  });

  it('daily seed is deterministic per date and difficulty', () => {
    expect(tensDailySeed('2026-12-16', 'hard')).toBe(tensDailySeed('2026-12-16', 'hard'));
    expect(tensDailySeed('2026-12-16', 'hard')).not.toBe(tensDailySeed('2026-12-16', 'expert'));
    expect(tensDailySeed('2026-12-16', 'hard')).not.toBe(tensDailySeed('2026-12-17', 'hard'));
  });

  it('rng stays in [0, 1)', () => {
    const rng = tensRng(42);
    for (let i = 0; i < 100; i++) {
      const value = rng();
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });
});

describe('selection paths', () => {
  it('detects orthogonal adjacency only', () => {
    expect(tensIsAdjacent(3, 0, 1)).toBe(true);
    expect(tensIsAdjacent(3, 0, 3)).toBe(true);
    expect(tensIsAdjacent(3, 0, 4)).toBe(false);
    expect(tensIsAdjacent(3, 0, 0)).toBe(false);
    expect(tensIsAdjacent(3, 2, 3)).toBe(false);
  });

  it('validates connected paths summing to 10', () => {
    const b = board(3, 1, [2, 3, 5]);
    expect(tensSelectionSum(b, [0, 1, 2])).toBe(TENS_TARGET);
    expect(tensValidSelection(b, [0, 1, 2])).toBe(true);
    expect(tensValidSelection(b, [0, 2])).toBe(false); // not adjacent
    expect(tensValidSelection(b, [0, 1])).toBe(false); // sums to 5
    expect(tensValidSelection(b, [2, 2])).toBe(false); // duplicate
    expect(tensValidSelection(b, [0])).toBe(false); // single tile
  });

  it('extends, backtracks, and starts fresh via tensNextSelection', () => {
    const b = board(3, 1, [2, 3, 6]);
    expect(tensNextSelection(b, [], 0)).toEqual([0]);
    expect(tensNextSelection(b, [0], 1)).toEqual([0, 1]);
    expect(tensNextSelection(b, [0, 1], 1)).toEqual([0]);
    expect(tensNextSelection(b, [0, 1], 0)).toEqual([]);
    // 5 + 6 exceeds 10, so tapping 2 starts a new path there.
    const c = board(3, 1, [5, 3, 6]);
    expect(tensNextSelection(c, [0, 1], 2)).toEqual([2]);
    // Non-adjacent tap starts over.
    const d = board(3, 2, [1, 9, 2, 4, 5, 6]);
    expect(tensNextSelection(d, [0], 4)).toEqual([4]);
    // Empty tile clears selection.
    expect(tensNextSelection(board(2, 1, [-1, 4]), [1], 0)).toEqual([]);
  });

  it('finds hints for adjacent pairs and longer chains', () => {
    const pair = board(3, 1, [1, 9, 2]);
    expect(tensFindHint(pair)).toEqual([0, 1]);
    const chain = board(3, 1, [2, 3, 5]);
    expect(tensValidSelection(chain, tensFindHint(chain))).toBe(true);
    expect(tensFindHint(board(3, 1, [1, 2, 3]))).toEqual([]);
    expect(tensHasMoves(board(3, 1, [4, 6, 1]))).toBe(true);
    expect(tensHasMoves(board(3, 1, [1, 2, 3]))).toBe(false);
    // Pair must be orthogonally adjacent; diagonal 4s and 6s don't count in 2x2.
    expect(tensHasMoves(board(2, 2, [4, 1, 1, 6]))).toBe(false);
    expect(tensHasMoves(board(2, 2, [4, 1, 6, 5]))).toBe(true); // 4+6 vertical
  });
});

describe('clearTensSelection', () => {
  it('rejects invalid or non-10 selections', () => {
    const b = board(2, 2, [4, 6, 1, 2]);
    expect(clearTensSelection(b, [0, 1, 2])).toBeNull(); // not connected to 3rd & sum 11
    expect(clearTensSelection(b, [2, 3])).toBeNull(); // 1+2 = 3
    expect(clearTensSelection(b, [0])).toBeNull(); // single
  });

  it('removes connected numbers, drops column contents, and compacts columns left', () => {
    // 3x2 grid:
    // 4 1 2
    // 6 2 8  -> clearing 4 at 0 and 6 at 3 removes the whole first column
    const b = board(3, 2, [
      4, 1, 2,
      6, 2, 8,
    ]);
    const result = clearTensSelection(b, [0, 3])!;
    expect(result.cleared).toBe(2);
    expect(result.board.cells).toEqual([
      1, 2, -1,
      2, 8, -1,
    ]);
    expect(tensRemaining(result.board)).toBe(4);
  });

  it('drops numbers above cleared cells within a column', () => {
    const b = board(1, 3, [5, 4, 6]);
    const result = clearTensSelection(b, [1, 2])!;
    expect(result.cleared).toBe(2);
    expect(result.board.cells).toEqual([-1, -1, 5]);
  });

  it('supports multi-number chains and completion progress', () => {
    const b = board(3, 1, [2, 3, 5]);
    const result = clearTensSelection(b, [0, 1, 2])!;
    expect(result.cleared).toBe(3);
    expect(tensRemaining(result.board)).toBe(0);
    expect(tensHasMoves(result.board)).toBe(false);
    expect(tensProgress(result.board)).toBe(1);
    expect(tensTotal(result.board)).toBe(3);
  });

  it('scores 10 points per cleared number and zero for singles', () => {
    expect(tensSelectionScore(0)).toBe(0);
    expect(tensSelectionScore(1)).toBe(0);
    expect(tensSelectionScore(2)).toBe(20);
    expect(tensSelectionScore(3)).toBe(30);
    expect(tensSelectionScore(5)).toBe(50);
  });

  it('computes fall offsets for tiles that drop or slide into place', () => {
    const before = board(3, 2, [
      4, 1, 2,
      6, 2, 8,
    ]);
    const result = clearTensSelection(before, [0, 3])!;
    const offsets = tensFallOffsets(before, [0, 3], result.board);
    expect(offsets[0]).toEqual({ dx: 1, dy: 0 });
    expect(offsets[3]).toEqual({ dx: 1, dy: 0 });
    expect(offsets[1]).toEqual({ dx: 1, dy: 0 });
    expect(offsets[4]).toEqual({ dx: 1, dy: 0 });

    const vertical = board(1, 3, [5, 4, 6]);
    const cleared = clearTensSelection(vertical, [1, 2])!;
    const drop = tensFallOffsets(vertical, [1, 2], cleared.board);
    expect(drop[2]).toEqual({ dx: 0, dy: -2 });
  });
});

describe('shuffle', () => {
  it('keeps every remaining tile value and leaves a playable board when a pair exists', () => {
    const b = board(2, 2, [1, 2, 9, 3]); // 1+9 vertical playable
    const shuffled = shuffleTensBoard(b, tensRng(7));
    expect(tensRemaining(shuffled)).toBe(4);
    expect([...shuffled.cells].sort((a, z) => a - z)).toEqual([1, 2, 3, 9]);
    for (const value of shuffled.cells) {
      expect(value).toBeGreaterThanOrEqual(1);
      expect(value).toBeLessThanOrEqual(9);
    }
    expect(tensHasMoves(shuffled)).toBe(true);
  });

  it('only permutes a stuck board without rotating in new numbers', () => {
    const stuck = board(2, 2, [1, 1, 1, 1]);
    expect(tensHasMoves(stuck)).toBe(false);
    for (let seed = 1; seed <= 10; seed++) {
      const shuffled = shuffleTensBoard(stuck, tensRng(seed));
      expect(tensRemaining(shuffled)).toBe(4);
      expect(shuffled.cells).toEqual([1, 1, 1, 1]);
      expect(tensHasMoves(shuffled)).toBe(false);
    }
  });

  it('leaves a single remaining tile unchanged', () => {
    const single = board(2, 2, [-1, -1, -1, 7]);
    const shuffled = shuffleTensBoard(single, tensRng(9));
    expect(shuffled.cells).toEqual(single.cells);
    expect(tensHasMoves(shuffled)).toBe(false);
  });
});

describe('points', () => {
  it('rewards full completion above partial play and faster solves', () => {
    const full = tensPoints('easy', 60, 10, true, 1);
    const partial = tensPoints('easy', 60, 10, false, 0.5);
    expect(full).toBeGreaterThan(partial);
    expect(full).toBeGreaterThanOrEqual(10);
    const slow = tensPoints('easy', 1000, 10, true, 1);
    expect(full).toBeGreaterThan(slow);
    expect(tensPoints('expert', 0, 1, true, 1)).toBeGreaterThan(tensPoints('easy', 0, 1, true, 1));
  });
});

describe('stats summary', () => {
  const day = (offset: number) => new Date(Date.now() - offset * 86400000).toISOString().slice(0, 10);
  const sample = (): TensCompletion[] => [
    { difficulty: 'easy', moves: 12, clearedNumbers: 36, totalNumbers: 36, elapsedSeconds: 60, score: 1200, won: true, completedAt: `${day(2)}T10:00:00.000Z` },
    { difficulty: 'easy', moves: 16, clearedNumbers: 30, totalNumbers: 36, elapsedSeconds: 80, score: 900, won: false, completedAt: `${day(1)}T10:00:00.000Z` },
    { difficulty: 'easy', moves: 10, clearedNumbers: 36, totalNumbers: 36, elapsedSeconds: 55, score: 1400, won: true, completedAt: `${day(0)}T10:00:00.000Z` },
  ];

  it('summarizes totals, bests, and streaks', () => {
    const stats = summarizeTensStats(sample());
    expect(stats.totalGames).toBe(3);
    expect(stats.wins).toBe(2);
    expect(stats.totalScore).toBe(3500);
    expect(stats.bestScore).toBe(1400);
    expect(stats.bestMoves.easy).toBe(10);
    expect(stats.bestTimes.easy).toBe(55);
    expect(stats.bestStreak).toBe(3);
    expect(stats.currentStreak).toBe(3);
  });
});
