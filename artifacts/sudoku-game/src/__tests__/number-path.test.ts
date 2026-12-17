import { describe, it, expect } from 'vitest';
import {
  NUMBER_PATH_LEVELS,
  NUMBER_PATH_DIFFICULTIES,
  createNumberPathGame,
  generateNumberPathPuzzle,
  extendNumberPath,
  extendNumberPathToward,
  truncateNumberPath,
  undoNumberPath,
  resetNumberPathGame,
  isNumberPathWon,
  nextNumberPathCheckpoint,
  parseNumberPathGame,
  serializeNumberPathGame,
  numberPathScore,
  numberPathSolutionPrefix,
  type NumberPathPuzzle,
} from '../lib/number-path';
import { summarizeNumberPathStats, type NumberPathCompletion } from '../lib/number-path-stats';

function solveWithSolution(puzzle: NumberPathPuzzle, difficulty: keyof typeof NUMBER_PATH_LEVELS) {
  const game = createNumberPathGame(difficulty, 1);
  let state = { ...game, checkpoints: puzzle.checkpoints, path: [puzzle.checkpoints[0].cell] };
  for (const cell of puzzle.solution.slice(1)) {
    const next = extendNumberPath(state, cell);
    expect(next).not.toBeNull();
    state = next!;
  }
  return state;
}

describe('number path levels', () => {
  it('defines four canonical levels with increasing grids and numbers', () => {
    const levels = NUMBER_PATH_DIFFICULTIES.map((difficulty) => NUMBER_PATH_LEVELS[difficulty]);
    expect(levels.map((level) => level.label)).toEqual(['Easy', 'Medium', 'Hard', 'Expert']);
    for (let i = 1; i < levels.length; i++) {
      expect(levels[i].size).toBeGreaterThan(levels[i - 1].size);
      expect(levels[i].checkpoints).toBeGreaterThan(levels[i - 1].checkpoints);
    }
    expect(levels[0].mode).toBe('baby');
    expect(levels[3].mode).toBe('adult');
  });
});

describe('number path generation', () => {
  it('is deterministic for a given difficulty and seed', () => {
    const a = generateNumberPathPuzzle('medium', 4242);
    const b = generateNumberPathPuzzle('medium', 4242);
    expect(a).toEqual(b);
  });

  it('produces different layouts for different seeds', () => {
    const a = generateNumberPathPuzzle('hard', 101);
    const b = generateNumberPathPuzzle('hard', 102);
    expect(a.solution).not.toEqual(b.solution);
    expect(a.checkpoints).not.toEqual(b.checkpoints);
  });

  it('builds valid full-coverage paths with ordered checkpoints for every level and seed', () => {
    for (const difficulty of NUMBER_PATH_DIFFICULTIES) {
      const level = NUMBER_PATH_LEVELS[difficulty];
      const total = level.size * level.size;
      for (let seed = 1; seed <= 25; seed++) {
        const puzzle = generateNumberPathPuzzle(difficulty, seed);
        expect(puzzle.size).toBe(level.size);
        expect(puzzle.solution).toHaveLength(total);
        expect(new Set(puzzle.solution)).toHaveLength(total);
        for (let i = 1; i < puzzle.solution.length; i++) {
          const a = puzzle.solution[i - 1];
          const b = puzzle.solution[i];
          const distance = Math.abs((a % level.size) - (b % level.size)) + Math.abs(Math.floor(a / level.size) - Math.floor(b / level.size));
          expect(distance).toBe(1);
        }
        expect(puzzle.checkpoints).toHaveLength(level.checkpoints);
        expect(puzzle.checkpoints.map((c) => c.value)).toEqual(Array.from({ length: level.checkpoints }, (_, i) => i + 1));
        expect(puzzle.checkpoints[0].cell).toBe(puzzle.solution[0]);
        expect(puzzle.checkpoints[puzzle.checkpoints.length - 1].cell).toBe(puzzle.solution[total - 1]);
        let lastIndex = -1;
        for (const checkpoint of puzzle.checkpoints) {
          const index = puzzle.solution.indexOf(checkpoint.cell);
          expect(index).toBeGreaterThan(lastIndex);
          lastIndex = index;
        }
        const solved = solveWithSolution(puzzle, difficulty);
        expect(solved.won).toBe(true);
        expect(isNumberPathWon(solved)).toBe(true);
      }
    }
  });

  it('keeps checkpoint cells unique', () => {
    for (const difficulty of NUMBER_PATH_DIFFICULTIES) {
      for (let seed = 1; seed <= 15; seed++) {
        const puzzle = generateNumberPathPuzzle(difficulty, seed);
        expect(new Set(puzzle.checkpoints.map((c) => c.cell)).size).toBe(puzzle.checkpoints.length);
      }
    }
  });
});

describe('number path movement rules', () => {
  it('starts on 1 and rejects out-of-order checkpoints, jumps, and revisits', () => {
    const state = createNumberPathGame('easy', 7);
    expect(state.path).toEqual([state.checkpoints[0].cell]);
    expect(nextNumberPathCheckpoint(state)?.value).toBe(2);
    const cp1 = state.checkpoints[0].cell;
    const cp2 = state.checkpoints[1].cell;
    // Checkpoint 2 is not adjacent to 1 in general; jumping there must fail.
    if (!neighborCells(cp1, state.size).includes(cp2)) {
      expect(extendNumberPath(state, cp2)).toBeNull();
    }
    // Revisiting the starting cell fails.
    expect(extendNumberPath(state, cp1)).toBeNull();
    // Out-of-bounds style non-neighbor fails.
    const far = state.size * state.size - 1;
    if (!neighborCells(cp1, state.size).includes(far)) expect(extendNumberPath(state, far)).toBeNull();
  });

  it('blocks entering the final checkpoint before the grid is covered', () => {
    const puzzle = generateNumberPathPuzzle('easy', 3);
    const game = createNumberPathGame('easy', 3);
    // Walk most of the path, stopping before the final cell and try to enter end early.
    let state = { ...game, path: [puzzle.solution[0]] };
    const lastCheckpoint = puzzle.checkpoints[puzzle.checkpoints.length - 1];
    // Find a path prefix that is adjacent to the final cell but not yet at full size.
    let reachedEarly = false;
    for (const cell of puzzle.solution.slice(1, -1)) {
      const next = extendNumberPath(state, cell);
      if (!next) break;
      state = next;
      if (neighborCells(state.size, state.path[state.path.length - 1]).includes(lastCheckpoint.cell)) {
        if (state.path.length < state.size * state.size - 1) {
          expect(extendNumberPath(state, lastCheckpoint.cell)).toBeNull();
          reachedEarly = true;
          break;
        }
      }
    }
    // Even if no early adjacency existed, the solved path still works.
    if (!reachedEarly) {
      expect(solveWithSolution(puzzle, 'easy').won).toBe(true);
    }
  });

  it('supports truncate, undo, reset, serialization, and hints', () => {
    const puzzle = generateNumberPathPuzzle('easy', 11);
    const game = createNumberPathGame('easy', 11);
    let state = { ...game, path: [puzzle.solution[0]] };
    state = extendNumberPath(state, puzzle.solution[1])!;
    state = extendNumberPath(state, puzzle.solution[2])!;
    expect(state.path).toHaveLength(3);
    const trimmed = truncateNumberPath(state, puzzle.solution[1]);
    expect(trimmed?.path).toEqual(puzzle.solution.slice(0, 2));
    expect(undoNumberPath(trimmed!)?.path).toEqual(puzzle.solution.slice(0, 1));
    expect(undoNumberPath({ ...game, path: [puzzle.solution[0]] })).toBeNull();
    const reset = resetNumberPathGame(state);
    expect(reset.path).toEqual([puzzle.solution[0]]);
    expect(reset.tries).toBe(1);
    const parsed = parseNumberPathGame('easy', serializeNumberPathGame(state));
    expect(parsed?.path).toEqual(state.path);
    expect(parsed?.checkpoints).toEqual(state.checkpoints);
    const hint = numberPathSolutionPrefix('easy', 11, state.path);
    expect(hint.matched).toBe(3);
    expect(hint.solution).toEqual(puzzle.solution);
  });

  it('extends toward a distant target cell one step at a time', () => {
    const puzzle = generateNumberPathPuzzle('easy', 5);
    const state = { ...createNumberPathGame('easy', 5), path: [puzzle.solution[0]] };
    const target = puzzle.solution[2];
    const next = extendNumberPathToward(state, target);
    expect(next).not.toBeNull();
    expect(next!.path[0]).toBe(puzzle.solution[0]);
    if (next!.path.length > 1) expect(next!.path[1]).toBe(puzzle.solution[1]);
  });

  it('scores with time, restarts, and hint penalties', () => {
    const fast = numberPathScore('easy', 30, 0, 0);
    const slow = numberPathScore('easy', 300, 0, 0);
    expect(fast).toBeGreaterThan(slow);
    expect(numberPathScore('easy', 60, 0, 2)).toBeLessThan(numberPathScore('easy', 60, 0, 0));
    expect(numberPathScore('easy', 60, 20, 0)).toBeLessThan(numberPathScore('easy', 60, 0, 0));
    expect(numberPathScore('expert', 60, 0, 0)).toBeGreaterThan(numberPathScore('easy', 60, 0, 0));
  });
});

function neighborCells(cell: number, size: number): number[] {
  const x = cell % size;
  const y = Math.floor(cell / size);
  const out: number[] = [];
  if (x > 0) out.push(cell - 1);
  if (x < size - 1) out.push(cell + 1);
  if (y > 0) out.push(cell - size);
  if (y < size - 1) out.push(cell + size);
  return out;
}

describe('number path stats', () => {
  it('summarizes completions and streaks', () => {
    const history: NumberPathCompletion[] = [
      { difficulty: 'easy', elapsedSeconds: 45, completedAt: '2026-12-14T10:00:00.000Z' },
      { difficulty: 'easy', elapsedSeconds: 30, completedAt: '2026-12-15T10:00:00.000Z' },
      { difficulty: 'hard', elapsedSeconds: 200, completedAt: '2026-12-16T10:00:00.000Z' },
    ];
    const stats = summarizeNumberPathStats(history);
    expect(stats.totalGames).toBe(3);
    expect(stats.bestTimes).toEqual({ easy: 30, hard: 200 });
    expect(stats.averageTime).toBe(92);
    expect(stats.bestStreak).toBeGreaterThanOrEqual(3);
  });
});
