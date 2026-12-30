import { describe, it, expect } from 'vitest';
import {
  COLOR_BALLS_LEVELS,
  COLOR_BALLS_PALETTE,
  COLOR_BALLS_COMPLETION_BONUS,
  colorBallsRng,
  createColorBallsBoard,
  colorBallsGroupAt,
  colorBallsHasMoves,
  colorBallsRemaining,
  colorBallsProgress,
  colorBallsGroupScore,
  clearColorBallsGroup,
  colorBallsFallOffsets,
  colorBallsFindHint,
  colorBallsPoints,
  colorBallsDailySeed,
  type ColorBallsBoard,
} from '../lib/color-balls';
import { summarizeColorBallsStats, type ColorBallsCompletion } from '../lib/color-balls-stats';

function board(cols: number, rows: number, cells: number[]): ColorBallsBoard {
  return { cols, rows, cells };
}

describe('color balls levels', () => {
  it('defines four levels with growing grid size and color count', () => {
    const levels = [COLOR_BALLS_LEVELS.easy, COLOR_BALLS_LEVELS.medium, COLOR_BALLS_LEVELS.hard, COLOR_BALLS_LEVELS.expert];
    expect(levels.map((l) => l.label)).toEqual(['Easy', 'Medium', 'Hard', 'Expert']);
    for (let i = 0; i < levels.length; i++) {
      expect(levels[i].colors).toBeGreaterThan(1);
      expect(levels[i].colors).toBeLessThanOrEqual(COLOR_BALLS_PALETTE.length);
      expect(levels[i].cols * levels[i].rows).toBeGreaterThan(0);
      if (i > 0) {
        expect(levels[i].colors).toBeGreaterThanOrEqual(levels[i - 1].colors);
        expect(levels[i].cols * levels[i].rows).toBeGreaterThanOrEqual(levels[i - 1].cols * levels[i - 1].rows);
      }
    }
    expect(COLOR_BALLS_COMPLETION_BONUS.expert).toBeGreaterThan(COLOR_BALLS_COMPLETION_BONUS.easy);
  });
});

describe('board generation', () => {
  it('is deterministic for a given difficulty and seed', () => {
    const a = createColorBallsBoard('medium', 12345);
    const b = createColorBallsBoard('medium', 12345);
    expect(a).toEqual(b);
    expect(a.cols).toBe(COLOR_BALLS_LEVELS.medium.cols);
    expect(a.rows).toBe(COLOR_BALLS_LEVELS.medium.rows);
    expect(colorBallsRemaining(a)).toBe(a.cols * a.rows);
    expect(colorBallsHasMoves(a)).toBe(true);
    for (const cell of a.cells) {
      expect(cell).toBeGreaterThanOrEqual(0);
      expect(cell).toBeLessThan(COLOR_BALLS_LEVELS.medium.colors);
    }
  });

  it('produces different boards for different seeds', () => {
    const a = createColorBallsBoard('easy', 1);
    const b = createColorBallsBoard('easy', 2);
    expect(a.cells).not.toEqual(b.cells);
  });

  it('daily seed is deterministic per date and difficulty', () => {
    expect(colorBallsDailySeed('2026-12-16', 'hard')).toBe(colorBallsDailySeed('2026-12-16', 'hard'));
    expect(colorBallsDailySeed('2026-12-16', 'hard')).not.toBe(colorBallsDailySeed('2026-12-16', 'expert'));
    expect(colorBallsDailySeed('2026-12-16', 'hard')).not.toBe(colorBallsDailySeed('2026-12-17', 'hard'));
  });

  it('rng stays in [0, 1)', () => {
    const rng = colorBallsRng(42);
    for (let i = 0; i < 100; i++) {
      const value = rng();
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });
});

describe('flood fill groups', () => {
  it('connects same-color balls in four directions only', () => {
    // 3x3, diagonal 1s should not connect
    const b = board(3, 3, [
      1, 0, 0,
      0, 1, 0,
      0, 0, 2,
    ]);
    expect(colorBallsGroupAt(b, 0)).toEqual([0]);
    expect(colorBallsGroupAt(b, 4)).toEqual([4]);
    // Diagonal adjacency doesn't count
    const c = board(2, 2, [1, 2, 2, 1]);
    expect(colorBallsGroupAt(c, 0)).toHaveLength(1);
    expect(colorBallsGroupAt(c, 1)).toHaveLength(1);
    const d = board(2, 2, [1, 1, 2, 1]);
    expect(colorBallsGroupAt(d, 0)).toHaveLength(3);
  });

  it('returns empty for empty or invalid cells', () => {
    const b = board(2, 2, [-1, 0, 0, 1]);
    expect(colorBallsGroupAt(b, 0)).toEqual([]);
    expect(colorBallsGroupAt(b, 99)).toEqual([]);
  });

  it('detects available moves across rows and columns', () => {
    expect(colorBallsHasMoves(board(2, 1, [0, 0]))).toBe(true);
    expect(colorBallsHasMoves(board(3, 3, [0, 1, 0, 1, 0, 1, 0, 1, 0]))).toBe(false);
    // Matching vertical pair (top-left and bottom-left are both 0)
    expect(colorBallsHasMoves(board(2, 2, [0, 1, 0, 1]))).toBe(true);
  });
});

describe('clearColorBallsGroup', () => {
  it('rejects single-ball or empty taps', () => {
    const b = board(2, 2, [0, 1, 1, 0]);
    expect(clearColorBallsGroup(b, 0)).toBeNull();
    expect(clearColorBallsGroup(board(2, 2, [-1, 1, 1, 0]), 0)).toBeNull();
  });

  it('removes group, drops column contents, and compacts columns left', () => {
    // 3x3 grid:
    // 0 1 2
    // 0 1 2
    // 3 3 3   -> clear row of 3s in col 1? Let's clear the column of 1s at index 1.
    const b = board(3, 3, [
      0, 1, 2,
      0, 1, 2,
      3, 3, 3,
    ]);
    const result = clearColorBallsGroup(b, 1);
    expect(result).not.toBeNull();
    expect(result!.cleared).toBe(2);
    const next = result!.board;
    // Column 1 becomes empty (only 3 at bottom was removed? wait 3 is same color at (2,1) not in group of 1s)
    // Group of 1s is indices 1 and 4. Remaining column 1 has the 3 at bottom (index 7) which falls to bottom.
    expect(next.cells[7]).toBe(3);
    // columns 0 and 2 are full and stay; column order remains [col0, col1, col2]
    expect(next.cells[0]).toBe(0);
    expect(next.cells[3]).toBe(0);
    expect(next.cells[1]).toBe(-1);
    expect(next.cells[4]).toBe(-1);
    // Fill a whole column to test left compaction.
    const c = board(3, 2, [
      0, 1, 2,
      0, 1, 2,
    ]);
    const cleared = clearColorBallsGroup(c, 0)!;
    // remove col0; columns 1 and 2 slide left
    expect(cleared.board.cells).toEqual([
      1, 2, -1,
      1, 2, -1,
    ]);
    expect(colorBallsRemaining(cleared.board)).toBe(4);
  });

  it('drops balls above a cleared group within a column', () => {
    // 1x3 column: 0,1,1 clear the 1s at bottom, 0 falls down
    const b = board(1, 3, [0, 1, 1]);
    const result = clearColorBallsGroup(b, 1)!;
    expect(result.cleared).toBe(2);
    expect(result.board.cells).toEqual([-1, -1, 0]);
  });

  it('detects no moves after clearing leaves only singles', () => {
    // 2x1 column [0,0] -> clear leaves empty
    const b = board(2, 1, [0, 0]);
    const result = clearColorBallsGroup(b, 0)!;
    expect(colorBallsRemaining(result.board)).toBe(0);
    expect(colorBallsHasMoves(result.board)).toBe(false);
    expect(colorBallsProgress(result.board)).toBe(1);
  });

  it('scores groups quadratically and singles score zero', () => {
    expect(colorBallsGroupScore(0)).toBe(0);
    expect(colorBallsGroupScore(1)).toBe(0);
    expect(colorBallsGroupScore(2)).toBe(2);
    expect(colorBallsGroupScore(3)).toBe(6);
    expect(colorBallsGroupScore(8)).toBe(56);
  });

  it('computes fall offsets for balls that drop or slide into place', () => {
    const before = board(3, 2, [
      0, 1, 2,
      0, 1, 2,
    ]);
    const result = clearColorBallsGroup(before, 0)!;
    const offsets = colorBallsFallOffsets(before, result.group, result.board);
    // Every remaining ball moves one column left and keeps its row.
    expect(offsets[0]).toEqual({ dx: 1, dy: 0 });
    expect(offsets[3]).toEqual({ dx: 1, dy: 0 });
    expect(offsets[1]).toEqual({ dx: 1, dy: 0 });
    expect(offsets[4]).toEqual({ dx: 1, dy: 0 });

    const vertical = board(1, 3, [0, 1, 1]);
    const cleared = clearColorBallsGroup(vertical, 1)!;
    const drop = colorBallsFallOffsets(vertical, cleared.group, cleared.board);
    // The ball at the top falls two rows down to the bottom.
    expect(drop[2]).toEqual({ dx: 0, dy: -2 });
  });

  it('finds the largest group as a hint and returns empty when stuck', () => {
    const b = board(3, 1, [0, 0, 1]);
    expect(colorBallsFindHint(b).length).toBe(2);
    expect(colorBallsFindHint(board(3, 1, [0, 1, 0]))).toEqual([]);
  });
});

describe('points', () => {
  it('rewards full completion above partial play and faster solves', () => {
    const full = colorBallsPoints('easy', 60, 10, true, 1);
    const partial = colorBallsPoints('easy', 60, 10, false, 0.5);
    expect(full).toBeGreaterThan(partial);
    expect(full).toBeGreaterThanOrEqual(10);
    const slow = colorBallsPoints('easy', 1000, 10, true, 1);
    expect(full).toBeGreaterThan(slow);
    expect(colorBallsPoints('expert', 0, 1, true, 1)).toBeGreaterThan(colorBallsPoints('easy', 0, 1, true, 1));
  });
});

describe('stats summary', () => {
  const day = (offset: number) => new Date(Date.now() - offset * 86400000).toISOString().slice(0, 10);
  const sample = (): ColorBallsCompletion[] => [
    { difficulty: 'easy', moves: 12, clearedBalls: 64, totalBalls: 64, elapsedSeconds: 60, score: 1200, won: true, completedAt: `${day(2)}T10:00:00.000Z` },
    { difficulty: 'easy', moves: 16, clearedBalls: 60, totalBalls: 64, elapsedSeconds: 80, score: 900, won: false, completedAt: `${day(1)}T10:00:00.000Z` },
    { difficulty: 'easy', moves: 10, clearedBalls: 64, totalBalls: 64, elapsedSeconds: 55, score: 1400, won: true, completedAt: `${day(0)}T10:00:00.000Z` },
  ];

  it('summarizes totals, bests, and streaks', () => {
    const stats = summarizeColorBallsStats(sample());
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
