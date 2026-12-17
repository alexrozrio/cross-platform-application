import { describe, it, expect } from 'vitest';
import {
  COLOR_CONNECT_LEVELS,
  COLOR_CONNECT_DIFFICULTIES,
  COLOR_CONNECT_ORIENTATIONS,
  createColorConnectGame,
  generateColorConnectPuzzle,
  commitColorConnectStroke,
  resetColorConnectGame,
  isColorConnectWon,
  isColorConnectPathComplete,
  colorConnectConnectedCount,
  colorConnectSegmentBlocked,
  findColorConnectEndpoint,
  findColorConnectHint,
  parseColorConnectGame,
  serializeColorConnectGame,
  colorConnectScore,
  colorConnectOrientationLabel,
  type ColorConnectPuzzle,
  type ColorConnectDifficulty,
  type ColorConnectGameState,
} from '../lib/color-connect';
import { summarizeColorConnectStats, type ColorConnectCompletion } from '../lib/color-connect-stats';

function stateForPuzzle(puzzle: ColorConnectPuzzle, difficulty: ColorConnectDifficulty): ColorConnectGameState {
  const base = createColorConnectGame(difficulty, 1);
  return {
    ...base,
    orientation: puzzle.orientation,
    pairs: puzzle.pairs,
    paths: puzzle.pairs.map(() => []),
    moves: 0,
    resets: 0,
    hintsUsed: 0,
    won: false,
    finishedAt: null,
  };
}

function solveWithSolution(puzzle: ColorConnectPuzzle, difficulty: ColorConnectDifficulty) {
  let state = stateForPuzzle(puzzle, difficulty);
  for (let color = 0; color < puzzle.pairs.length; color++) {
    const next = commitColorConnectStroke(state, color, puzzle.solution[color]);
    expect(next).not.toBeNull();
    state = next!;
  }
  return state;
}

describe('color connect levels', () => {
  it('defines four canonical levels with increasing color pairs', () => {
    const levels = COLOR_CONNECT_DIFFICULTIES.map((difficulty) => COLOR_CONNECT_LEVELS[difficulty]);
    expect(levels.map((level) => level.label)).toEqual(['Easy', 'Medium', 'Hard', 'Expert']);
    for (let i = 1; i < levels.length; i++) {
      expect(levels[i].pairs).toBeGreaterThan(levels[i - 1].pairs);
    }
    expect(levels[0].mode).toBe('baby');
    expect(levels[3].mode).toBe('adult');
    expect(colorConnectOrientationLabel('vertical')).toBe('Top ↔ Bottom');
    expect(colorConnectOrientationLabel('horizontal')).toBe('Left ↔ Right');
  });
});

describe('color connect generation', () => {
  it('is deterministic for a given difficulty and seed', () => {
    const a = generateColorConnectPuzzle('medium', 4242);
    const b = generateColorConnectPuzzle('medium', 4242);
    expect(a).toEqual(b);
  });

  it('produces different layouts for different seeds', () => {
    const a = generateColorConnectPuzzle('hard', 101);
    const b = generateColorConnectPuzzle('hard', 102);
    expect(a.solution).not.toEqual(b.solution);
    expect(a.pairs).not.toEqual(b.pairs);
  });

  it('shuffles edge color order while guaranteeing non-crossing solutions', () => {
    for (const difficulty of COLOR_CONNECT_DIFFICULTIES) {
      const level = COLOR_CONNECT_LEVELS[difficulty];
      for (let seed = 1; seed <= 30; seed++) {
        const puzzle = generateColorConnectPuzzle(difficulty, seed);
        expect(COLOR_CONNECT_ORIENTATIONS).toContain(puzzle.orientation);
        expect(puzzle.pairs).toHaveLength(level.pairs);
        expect(puzzle.solution).toHaveLength(level.pairs);
        const axis = puzzle.orientation === 'vertical' ? 'x' : 'y';
        const topColors = [...puzzle.pairs].sort((a, b) => a.start[axis] - b.start[axis]).map((pair) => pair.color);
        const bottomColors = [...puzzle.pairs].sort((a, b) => a.end[axis] - b.end[axis]).map((pair) => pair.color);
        expect(topColors).not.toEqual(bottomColors);
        const endpoints = new Set<string>();
        for (let color = 0; color < level.pairs; color++) {
          const pair = puzzle.pairs[color];
          const path = puzzle.solution[color];
          expect(pair.color).toBe(color);
          expect(path.length).toBeGreaterThanOrEqual(2);
          expect(path[0]).toEqual(pair.start);
          expect(path[path.length - 1]).toEqual(pair.end);
          expect(pair.start).not.toEqual(pair.end);
          endpoints.add(`${pair.start.x},${pair.start.y}`);
          endpoints.add(`${pair.end.x},${pair.end.y}`);
          if (puzzle.orientation === 'vertical') {
            expect(pair.start.y).toBeLessThan(0.5);
            expect(pair.end.y).toBeGreaterThan(0.5);
          } else {
            expect(pair.start.x).toBeLessThan(0.5);
            expect(pair.end.x).toBeGreaterThan(0.5);
          }
        }
        expect(endpoints.size).toBe(level.pairs * 2);
        expect(puzzle.solution.some((path) => path.length > 2)).toBe(true);
        const solved = solveWithSolution(puzzle, difficulty);
        expect(solved.won).toBe(true);
        expect(isColorConnectWon(solved)).toBe(true);
        expect(colorConnectConnectedCount(solved)).toBe(level.pairs);
      }
    }
  }, 30000);

  it('uses both board orientations across seeds', () => {
    const seen = new Set<string>();
    for (const difficulty of COLOR_CONNECT_DIFFICULTIES) {
      for (let seed = 1; seed <= 30; seed++) {
        seen.add(generateColorConnectPuzzle(difficulty, seed).orientation);
      }
    }
    expect(seen.has('vertical')).toBe(true);
    expect(seen.has('horizontal')).toBe(true);
  }, 30000);
});

describe('color connect freehand rules', () => {
  it('accepts freehand strokes from either endpoint and normalizes direction', () => {
    const puzzle = generateColorConnectPuzzle('easy', 7);
    const pair = puzzle.pairs[0];
    const stroke = puzzle.solution[pair.color];
    let state = stateForPuzzle(puzzle, 'easy');
    state = commitColorConnectStroke(state, pair.color, stroke)!;
    expect(state).not.toBeNull();
    expect(isColorConnectPathComplete(pair, state.paths[pair.color])).toBe(true);
    expect(state.paths[pair.color][0]).toEqual(pair.start);
    expect(state.paths[pair.color][state.paths[pair.color].length - 1]).toEqual(pair.end);

    const reverseState = stateForPuzzle(puzzle, 'easy');
    const reversed = [...stroke].reverse();
    const fromEnd = commitColorConnectStroke(reverseState, pair.color, reversed);
    expect(fromEnd).not.toBeNull();
    expect(fromEnd!.paths[pair.color][0]).toEqual(pair.start);
    expect(fromEnd!.paths[pair.color][fromEnd!.paths[pair.color].length - 1]).toEqual(pair.end);
  });

  it('rejects strokes that do not connect matching endpoints or leave the board', () => {
    const puzzle = generateColorConnectPuzzle('easy', 9);
    const state = stateForPuzzle(puzzle, 'easy');
    const red = puzzle.pairs[0];
    const blue = puzzle.pairs[1];
    expect(commitColorConnectStroke(state, red.color, [red.start])).toBeNull();
    expect(commitColorConnectStroke(state, red.color, [red.start, blue.end])).toBeNull();
    expect(commitColorConnectStroke(state, red.color, [blue.start, red.end])).toBeNull();
    expect(commitColorConnectStroke(state, red.color, [red.start, { x: 0, y: 0 }, red.end])).toBeNull();
    expect(commitColorConnectStroke(state, red.color, [red.start, { x: 1.2, y: 0.5 }, red.end])).toBeNull();
    expect(state.paths.every((path) => path.length === 0)).toBe(true);
    expect(state.moves).toBe(0);
  });

  it('blocks crossing another color line or dot, including bounds for drafts', () => {
    const puzzle = generateColorConnectPuzzle('medium', 11);
    let state = stateForPuzzle(puzzle, 'medium');
    const first = puzzle.pairs[0];
    state = commitColorConnectStroke(state, first.color, puzzle.solution[0])!;
    expect(state).not.toBeNull();
    const other = puzzle.pairs[1];
    const existing = state.paths[first.color];
    const midpoint = {
      x: (existing[0].x + existing[1].x) / 2,
      y: (existing[0].y + existing[1].y) / 2,
    };
    expect(colorConnectSegmentBlocked(state, other.color, other.start, midpoint)).toBe(true);
    expect(commitColorConnectStroke(state, other.color, [other.start, midpoint, other.end])).toBeNull();
    expect(state.paths[other.color]).toEqual([]);
    expect(commitColorConnectStroke(state, other.color, [other.start, first.start, other.end])).toBeNull();
    expect(colorConnectSegmentBlocked(state, other.color, other.start, { x: 0.005, y: 0.5 })).toBe(true);
    expect(state.moves).toBe(1);
  }, 15000);

  it('finds endpoints by proximity and clears all paths on reset', () => {
    const puzzle = generateColorConnectPuzzle('easy', 5);
    const state = stateForPuzzle(puzzle, 'easy');
    const pair = puzzle.pairs[2];
    const startHit = findColorConnectEndpoint(state, pair.start);
    expect(startHit?.color).toBe(pair.color);
    expect(startHit?.side).toBe('start');
    const endHit = findColorConnectEndpoint(state, pair.end);
    expect(endHit?.color).toBe(pair.color);
    expect(endHit?.side).toBe('end');
    expect(findColorConnectEndpoint(state, { x: 0.5, y: 0.5 })).toBeNull();
    const solved = solveWithSolution(puzzle, 'easy');
    const reset = resetColorConnectGame(solved);
    expect(reset.paths.every((path) => path.length === 0)).toBe(true);
    expect(reset.resets).toBe(1);
    expect(reset.won).toBe(false);
  });

  it('serializes, parses, validates, and hints valid states', () => {
    const puzzle = generateColorConnectPuzzle('medium', 21);
    let state = stateForPuzzle(puzzle, 'medium');
    state = commitColorConnectStroke(state, 0, puzzle.solution[0])!;
    expect(state).not.toBeNull();
    const parsed = parseColorConnectGame('medium', serializeColorConnectGame(state));
    expect(parsed?.orientation).toBe(state.orientation);
    expect(parsed?.paths).toEqual(state.paths);
    expect(parsed?.pairs).toEqual(state.pairs);
    expect(parseColorConnectGame('easy', serializeColorConnectGame(state))).toBeNull();
    expect(parseColorConnectGame('medium', 'not-valid-base64')).toBeNull();
    const hint = findColorConnectHint(puzzle, state);
    expect(hint.color).toBe(1);
    expect(hint.points).toEqual(puzzle.solution[1]);
    const solved = solveWithSolution(puzzle, 'medium');
    const parsedSolved = parseColorConnectGame('medium', serializeColorConnectGame(solved));
    expect(parsedSolved?.won).toBe(true);
    expect(isColorConnectPathComplete(parsedSolved!.pairs[0], parsedSolved!.paths[0])).toBe(true);
    expect(findColorConnectHint(puzzle, solved).pathMatchesSolution).toBe(true);
  }, 15000);

  it('scores with time, reset, and hint penalties', () => {
    const fast = colorConnectScore('easy', 30, 0, 0);
    const slow = colorConnectScore('easy', 300, 0, 0);
    expect(fast).toBeGreaterThan(slow);
    expect(colorConnectScore('easy', 60, 0, 2)).toBeLessThan(colorConnectScore('easy', 60, 0, 0));
    expect(colorConnectScore('easy', 60, 20, 0)).toBeLessThan(colorConnectScore('easy', 60, 0, 0));
    expect(colorConnectScore('expert', 60, 0, 0)).toBeGreaterThan(colorConnectScore('easy', 60, 0, 0));
  });
});

describe('color connect stats', () => {
  it('summarizes completions and streaks', () => {
    const history: ColorConnectCompletion[] = [
      { difficulty: 'easy', elapsedSeconds: 45, completedAt: '2026-12-14T10:00:00.000Z' },
      { difficulty: 'easy', elapsedSeconds: 30, completedAt: '2026-12-15T10:00:00.000Z' },
      { difficulty: 'hard', elapsedSeconds: 200, completedAt: '2026-12-16T10:00:00.000Z' },
    ];
    const stats = summarizeColorConnectStats(history);
    expect(stats.totalGames).toBe(3);
    expect(stats.bestTimes).toEqual({ easy: 30, hard: 200 });
    expect(stats.averageTime).toBe(92);
    expect(stats.bestStreak).toBeGreaterThanOrEqual(3);
  });
});
