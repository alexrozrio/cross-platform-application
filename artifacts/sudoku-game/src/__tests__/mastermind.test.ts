import { describe, it, expect } from 'vitest';
import {
  MASTERMIND_LEVELS,
  MASTERMIND_DIFFICULTIES,
  MASTERMIND_VARIANTS,
  MASTERMIND_HINT_CAP,
  createMastermindGame,
  generateMastermindCode,
  scoreMastermindGuess,
  placeMastermindPeg,
  setMastermindPeg,
  removeLastMastermindPeg,
  clearMastermindDraft,
  submitMastermindGuess,
  canSubmitMastermindGuess,
  useMastermindHint,
  canUseMastermindHint,
  mastermindScore,
  serializeMastermindGame,
  parseMastermindGame,
} from '../lib/mastermind';
import { summarizeMastermindStats, type MastermindCompletion } from '../lib/mastermind-stats';

function fillDraft(game: ReturnType<typeof createMastermindGame>, guess: number[]) {
  let state = game;
  for (const peg of guess) {
    const next = placeMastermindPeg(state, peg);
    expect(next).not.toBeNull();
    state = next!;
  }
  return state;
}

describe('mastermind levels and variants', () => {
  it('defines four canonical levels with increasing challenge', () => {
    const levels = MASTERMIND_DIFFICULTIES.map((difficulty) => MASTERMIND_LEVELS[difficulty]);
    expect(levels.map((level) => level.label)).toEqual(['Easy', 'Medium', 'Hard', 'Expert']);
    expect(levels.map((level) => level.maxGuesses)).toEqual([12, 12, 12, 12]);
    expect(levels[0].symbolCount).toBeLessThan(levels[3].symbolCount);
    expect(levels[0].codeLength).toBeLessThan(levels[3].codeLength);
    for (const level of levels) {
      expect(level.description).toContain(`${level.codeLength} pegs`);
      expect(level.description).toContain(`${level.symbolCount} symbols`);
      expect(level.description).toContain(`${level.maxGuesses} tries`);
    }
    expect(levels[0].mode).toBe('baby');
    expect(levels[3].mode).toBe('adult');
  });

  it('offers four symbol variants that cover every level symbol count', () => {
    const ids = Object.keys(MASTERMIND_VARIANTS);
    expect(ids).toEqual(['numbers', 'colors', 'letters', 'icons']);
    for (const variant of Object.values(MASTERMIND_VARIANTS)) {
      expect(variant.symbols).toHaveLength(7);
      expect(new Set(variant.symbols.map((symbol) => symbol.label)).size).toBe(7);
      expect(variant.symbols.map((symbol) => symbol.value)).toEqual([0, 1, 2, 3, 4, 5, 6]);
    }
  });
});

describe('mastermind code generation', () => {
  it('is deterministic for a given difficulty and seed', () => {
    expect(generateMastermindCode('medium', 4242)).toEqual(generateMastermindCode('medium', 4242));
  });

  it('produces valid codes with different layouts for different seeds', () => {
    for (const difficulty of MASTERMIND_DIFFICULTIES) {
      const level = MASTERMIND_LEVELS[difficulty];
      for (let seed = 1; seed <= 25; seed++) {
        const code = generateMastermindCode(difficulty, seed);
        expect(code).toHaveLength(level.codeLength);
        for (const peg of code) {
          expect(Number.isInteger(peg)).toBe(true);
          expect(peg).toBeGreaterThanOrEqual(0);
          expect(peg).toBeLessThan(level.symbolCount);
        }
      }
    }
    expect(generateMastermindCode('hard', 101)).not.toEqual(generateMastermindCode('hard', 102));
  });
});

describe('mastermind feedback scoring', () => {
  it('counts exact and misplaced pegs', () => {
    expect(scoreMastermindGuess([0, 0, 1, 2], [0, 1, 0, 2])).toEqual({ exact: 2, misplaced: 2 });
    expect(scoreMastermindGuess([0, 0, 0, 0], [0, 1, 1, 1])).toEqual({ exact: 1, misplaced: 0 });
    expect(scoreMastermindGuess([0, 1, 0, 1], [1, 0, 1, 0])).toEqual({ exact: 0, misplaced: 4 });
    expect(scoreMastermindGuess([0, 1, 2, 3], [0, 1, 2, 3])).toEqual({ exact: 4, misplaced: 0 });
    expect(scoreMastermindGuess([0, 1, 2, 3], [4, 4, 4, 4])).toEqual({ exact: 0, misplaced: 0 });
  });

  it('caps duplicate symbols by availability in the secret', () => {
    expect(scoreMastermindGuess([0, 0, 0, 0], [0, 0, 1, 1])).toEqual({ exact: 2, misplaced: 0 });
    expect(scoreMastermindGuess([0, 0, 1, 2], [1, 1, 0, 0])).toEqual({ exact: 0, misplaced: 3 });
  });
});

describe('mastermind gameplay', () => {
  it('builds a draft and rejects invalid or overflowing pegs', () => {
    const game = createMastermindGame('easy', 7);
    expect(game.status).toBe('playing');
    let state = placeMastermindPeg(game, 0)!;
    expect(state.draft).toEqual([0]);
    expect(placeMastermindPeg(state, -1)).toBeNull();
    expect(placeMastermindPeg(state, state.symbolCount)).toBeNull();
    state = fillDraft(game, [0, 1, 2, 3]);
    expect(state.draft).toEqual([0, 1, 2, 3]);
    expect(placeMastermindPeg(state, 0)).toBeNull();
    expect(canSubmitMastermindGuess(createMastermindGame('easy', 7))).toBe(false);
    expect(canSubmitMastermindGuess(state)).toBe(true);
    expect(removeLastMastermindPeg(state)?.draft).toEqual([0, 1, 2]);
    expect(removeLastMastermindPeg(game)).toBeNull();
    expect(clearMastermindDraft(state)?.draft).toEqual([]);
    expect(clearMastermindDraft(game)).toBeNull();
  });

  it('lets a full or partial draft be edited position by position', () => {
    const game = createMastermindGame('easy', 7);
    let state = fillDraft(game, [0, 1, 2, 3]);
    state = setMastermindPeg(state, 1, 3)!;
    expect(state.draft).toEqual([0, 3, 2, 3]);
    state = setMastermindPeg(state, 0, 2)!;
    expect(state.draft).toEqual([2, 3, 2, 3]);
    expect(setMastermindPeg(state, 4, 0)).toBeNull();
    expect(setMastermindPeg(state, -1, 0)).toBeNull();
    expect(setMastermindPeg(state, 2, game.symbolCount)).toBeNull();

    let partial = placeMastermindPeg(game, 1)!;
    partial = setMastermindPeg(partial, 1, 2)!;
    expect(partial.draft).toEqual([1, 2]);
    expect(setMastermindPeg(partial, 3, 0)).toBeNull();
    const won = submitMastermindGuess(fillDraft(game, game.secret))!;
    expect(setMastermindPeg(won, 0, 0)).toBeNull();
  });

  it('wins on an exact guess and loses after the last try', () => {
    const game = createMastermindGame('easy', 11);
    const won = submitMastermindGuess(fillDraft(game, game.secret))!;
    expect(won.status).toBe('won');
    expect(won.guesses).toHaveLength(1);
    expect(won.guesses[0]).toEqual({ guess: game.secret, exact: game.codeLength, misplaced: 0 });
    expect(won.draft).toEqual([]);
    expect(won.finishedAt).not.toBeNull();
    expect(placeMastermindPeg(won, 0)).toBeNull();

    let losing = createMastermindGame('easy', 11);
    const wrong = Array.from({ length: losing.codeLength }, (_, i) => (losing.secret[i] + 1) % losing.symbolCount);
    for (let attempt = 0; attempt < losing.maxGuesses; attempt++) {
      losing = submitMastermindGuess(fillDraft(losing, wrong))!;
      expect(losing.status).toBe(attempt === losing.maxGuesses - 1 ? 'lost' : 'playing');
    }
    expect(losing.guesses).toHaveLength(losing.maxGuesses);
    expect(canSubmitMastermindGuess(losing)).toBe(false);
    expect(submitMastermindGuess(losing)).toBeNull();
  });

  it('reveals one secret position per hint up to the cap', () => {
    let state = createMastermindGame('hard', 3);
    expect(canUseMastermindHint(state)).toBe(true);
    for (let i = 0; i < MASTERMIND_HINT_CAP; i++) {
      const next = useMastermindHint(state);
      expect(next).not.toBeNull();
      expect(next!.revealed).toHaveLength(i + 1);
      expect(next!.hintsUsed).toBe(i + 1);
      expect(next!.revealed).toContain(i);
      state = next!;
    }
    if (state.codeLength > MASTERMIND_HINT_CAP) {
      expect(canUseMastermindHint(state)).toBe(false);
      expect(useMastermindHint(state)).toBeNull();
    }
    const won = submitMastermindGuess(fillDraft(state, state.secret))!;
    expect(useMastermindHint(won)).toBeNull();
  });

  it('scores only solved games with time, guess, and hint factors', () => {
    expect(mastermindScore('easy', 30, 2, 0)).toBeGreaterThan(mastermindScore('easy', 300, 2, 0));
    expect(mastermindScore('easy', 30, 2, 0)).toBeGreaterThan(mastermindScore('easy', 30, 7, 0));
    expect(mastermindScore('easy', 30, 2, 2)).toBeLessThan(mastermindScore('easy', 30, 2, 0));
    expect(mastermindScore('expert', 30, 2, 0)).toBeGreaterThan(mastermindScore('easy', 30, 2, 0));
    expect(mastermindScore('easy', 30, 2, 0, false)).toBe(0);
  });

  it('serializes and parses in-progress and finished games', () => {
    let game = createMastermindGame('medium', 21);
    const wrong = Array.from({ length: game.codeLength }, (_, i) => (game.secret[i] + 2) % game.symbolCount);
    game = submitMastermindGuess(fillDraft(game, wrong))!;
    game = useMastermindHint(game)!;
    game = placeMastermindPeg(game, 3)!;

    const parsed = parseMastermindGame('medium', serializeMastermindGame(game));
    expect(parsed).toMatchObject({
      difficulty: 'medium',
      secret: game.secret,
      draft: game.draft,
      revealed: game.revealed,
      hintsUsed: game.hintsUsed,
      status: 'playing',
    });
    expect(parsed?.guesses).toEqual(game.guesses);

    const won = submitMastermindGuess(fillDraft(createMastermindGame('easy', 5), createMastermindGame('easy', 5).secret))!;
    const parsedWon = parseMastermindGame('easy', serializeMastermindGame(won));
    expect(parsedWon?.status).toBe('won');
    expect(parsedWon?.finishedAt).not.toBeNull();

    expect(parseMastermindGame('easy', null)).toBeNull();
    expect(parseMastermindGame('hard', serializeMastermindGame(game))).toBeNull();
    expect(parseMastermindGame('medium', 'not-base64')).toBeNull();
  });
});

describe('mastermind stats', () => {
  it('summarizes best guesses, best times, and streaks', () => {
    const history: MastermindCompletion[] = [
      { difficulty: 'easy', guesses: 4, elapsedSeconds: 45, completedAt: '2026-12-14T10:00:00.000Z' },
      { difficulty: 'easy', guesses: 3, elapsedSeconds: 50, completedAt: '2026-12-15T10:00:00.000Z' },
      { difficulty: 'hard', guesses: 6, elapsedSeconds: 200, completedAt: '2026-12-16T10:00:00.000Z' },
    ];
    const stats = summarizeMastermindStats(history);
    expect(stats.totalGames).toBe(3);
    expect(stats.bestTimes).toEqual({ easy: 45, hard: 200 });
    expect(stats.bestGuesses).toEqual({ easy: 3, hard: 6 });
    expect(stats.averageTime).toBe(98);
    expect(stats.bestStreak).toBeGreaterThanOrEqual(3);
  });
});
