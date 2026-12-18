import { describe, it, expect } from 'vitest';
import {
  TYPING_RUSH_LEVELS,
  TYPING_RUSH_DIFFICULTIES,
  TYPING_RUSH_TIME_HINT_SECONDS,
  TYPING_RUSH_MAX_TIME_HINTS,
  createTypingRushGame,
  generateTypingRushPrompts,
  normalizeTypingText,
  currentTypingRushPrompt,
  typingRushDuration,
  typingRushRemainingSeconds,
  typingRushInputStatus,
  highlightTypingRushPrompt,
  typingRushAccuracy,
  typingRushWpm,
  registerTypingRushMistake,
  completeTypingRushPrompt,
  skipTypingRushPrompt,
  advanceTypingRushClock,
  applyTypingRushTimeHint,
  typingRushScore,
  serializeTypingRushGame,
  parseTypingRushGame,
  type TypingRushGameState,
} from '../lib/typing-rush';
import { summarizeTypingRushStats, type TypingRushCompletion } from '../lib/typing-rush-stats';

function completePrompts(state: TypingRushGameState, count: number, now = 1000): TypingRushGameState {
  let current = state;
  for (let i = 0; i < count; i++) {
    const prompt = currentTypingRushPrompt(current);
    expect(prompt).not.toBeNull();
    const next = completeTypingRushPrompt(current, prompt!, now + i);
    expect(next).not.toBeNull();
    current = next!;
  }
  return current;
}

describe('typing rush levels', () => {
  it('defines four canonical levels with increasing durations and canonical labels', () => {
    const levels = TYPING_RUSH_DIFFICULTIES.map((difficulty) => TYPING_RUSH_LEVELS[difficulty]);
    expect(levels.map((level) => level.label)).toEqual(['Easy', 'Medium', 'Hard', 'Expert']);
    for (let i = 1; i < levels.length; i++) {
      expect(levels[i].durationSeconds).toBeGreaterThan(levels[i - 1].durationSeconds);
      expect(levels[i].xp).toBeGreaterThan(levels[i - 1].xp);
    }
    expect(levels[0].mode).toBe('baby');
    expect(levels[1].mode).toBe('baby');
    expect(levels[2].mode).toBe('adult');
    expect(levels[3].mode).toBe('adult');
    expect(levels[0].promptKind).toBe('word');
    expect(levels[2].promptKind).toBe('sentence');
    // Easy and Hard are deliberately lenient on accuracy.
    expect(TYPING_RUSH_LEVELS.easy.accuracyFloor).toBeGreaterThanOrEqual(0.9);
    expect(TYPING_RUSH_LEVELS.hard.accuracyFloor).toBeGreaterThanOrEqual(0.9);
  });

  it('word or sentence length varies by level', () => {
    const easy = generateTypingRushPrompts('easy', 1);
    const medium = generateTypingRushPrompts('medium', 1);
    const hard = generateTypingRushPrompts('hard', 1);
    const expert = generateTypingRushPrompts('expert', 1);
    const words = (text: string) => text.trim().split(/\s+/).length;
    const avgLength = (items: string[]) => items.reduce((sum, item) => sum + item.length, 0) / items.length;

    expect(easy.every((item) => words(item) === 1 && item.length <= 5)).toBe(true);
    expect(medium.every((item) => words(item) === 1 && item.length >= 6)).toBe(true);
    expect(avgLength(medium)).toBeGreaterThan(avgLength(easy));
    expect(hard.every((item) => words(item) >= 4 && words(item) <= 6)).toBe(true);
    expect(expert.every((item) => words(item) >= 7 && words(item) <= 12)).toBe(true);
    expect(avgLength(expert)).toBeGreaterThan(avgLength(hard));
  });
});

describe('typing rush generation', () => {
  it('is deterministic for a given difficulty and seed', () => {
    const a = createTypingRushGame('medium', 4242);
    const b = createTypingRushGame('medium', 4242);
    expect(a).toEqual(b);
  });

  it('produces different prompts for different seeds', () => {
    const a = generateTypingRushPrompts('easy', 101);
    const b = generateTypingRushPrompts('easy', 102);
    expect(a).not.toEqual(b);
  });

  it('generates reproducible prompt lists per level', () => {
    for (const difficulty of TYPING_RUSH_DIFFICULTIES) {
      const level = TYPING_RUSH_LEVELS[difficulty];
      for (let seed = 1; seed <= 10; seed++) {
        const prompts = generateTypingRushPrompts(difficulty, seed);
        expect(prompts).toHaveLength(level.targetPrompts + level.bufferPrompts);
        for (let i = 1; i < prompts.length; i++) {
          expect(prompts[i]).not.toBe(prompts[i - 1]);
        }
        expect(prompts.every((prompt) => normalizeTypingText(prompt).length > 0)).toBe(true);
      }
    }
  });
});

describe('typing rush input rules', () => {
  it('normalizes case, punctuation, and extra spaces leniently', () => {
    expect(normalizeTypingText('  The  Cat, sleeps! ')).toBe('the cat sleeps');
    expect(typingRushInputStatus('The cat sleeps.', 'the cat sleeps')).toBe('complete');
    expect(typingRushInputStatus('The cat sleeps.', 'THE  CAT')).toBe('prefix');
    expect(typingRushInputStatus('The cat sleeps.', 'the dog')).toBe('mismatch');
    expect(typingRushInputStatus('The cat sleeps.', '   ')).toBe('empty');
  });

  it('highlights only the correctly typed prefix, including sentence spaces', () => {
    const maskFor = (prompt: string, input: string) =>
      highlightTypingRushPrompt(prompt, input)
        .map((typed, index) => (typed ? prompt[index] : '·'))
        .join('');
    expect(maskFor('cat', '')).toBe('···');
    expect(maskFor('cat', 'ca')).toBe('ca·');
    expect(maskFor('cat', 'cx')).toBe('c··');
    expect(maskFor('the cat', 'the c')).toBe('the c··');
    expect(maskFor('the cat', 'the ca')).toBe('the ca·');
    expect(maskFor('The cat.', 'THE  CA')).toBe('The ca··');
    expect(maskFor('The cat.', 'the dog')).toBe('The ····');
  });

  it('completes prompts, counts characters, and wins at the target', () => {
    let state = createTypingRushGame('easy', 7);
    const first = currentTypingRushPrompt(state)!;
    expect(completeTypingRushPrompt(state, 'wrong word')).toBeNull();
    state = completeTypingRushPrompt(state, first.toUpperCase())!;
    expect(state.promptIndex).toBe(1);
    expect(state.completedPrompts).toBe(1);
    expect(state.correctChars).toBe(normalizeTypingText(first).length);
    expect(state.won).toBe(false);

    const level = TYPING_RUSH_LEVELS.easy;
    const finished = completePrompts(state, level.targetPrompts - 1, 5000);
    expect(finished.completedPrompts).toBe(level.targetPrompts);
    expect(finished.won).toBe(true);
    expect(finished.finishedAt).not.toBeNull();
    expect(completeTypingRushPrompt(finished, 'anything')).toBeNull();
  });

  it('skips prompts without awarding progress and records mistakes', () => {
    let state = createTypingRushGame('hard', 11);
    const first = currentTypingRushPrompt(state);
    const skipped = skipTypingRushPrompt(state)!;
    expect(skipped.promptIndex).toBe(1);
    expect(skipped.skipped).toBe(1);
    expect(skipped.completedPrompts).toBe(0);
    expect(currentTypingRushPrompt(skipped)).not.toBe(first);
    const mistake = registerTypingRushMistake(skipped);
    expect(mistake.mistakes).toBe(1);
    expect(typingRushAccuracy(mistake.correctChars, mistake.mistakes)).toBe(0);
  });
});

describe('typing rush clock and hints', () => {
  it('counts down, adds time with hints, and ends when time expires', () => {
    let state = createTypingRushGame('easy', 3);
    const base = typingRushDuration(state);
    expect(base).toBe(TYPING_RUSH_LEVELS.easy.durationSeconds);
    state = applyTypingRushTimeHint(state)!;
    expect(state.hintsUsed).toBe(1);
    expect(state.bonusSeconds).toBe(TYPING_RUSH_TIME_HINT_SECONDS);
    expect(typingRushDuration(state)).toBe(base + TYPING_RUSH_TIME_HINT_SECONDS);
    expect(typingRushRemainingSeconds(state)).toBe(base + TYPING_RUSH_TIME_HINT_SECONDS);

    for (let i = 0; i < TYPING_RUSH_MAX_TIME_HINTS; i++) {
      state = applyTypingRushTimeHint(state) ?? state;
    }
    expect(state.hintsUsed).toBe(TYPING_RUSH_MAX_TIME_HINTS);
    expect(applyTypingRushTimeHint(state)).toBeNull();

    state = advanceTypingRushClock(state, 10, 2000);
    expect(state.elapsedSeconds).toBe(10);
    expect(state.finishedAt).toBeNull();
    const remaining = typingRushRemainingSeconds(state);
    state = advanceTypingRushClock(state, remaining + 5, 3000);
    expect(state.elapsedSeconds).toBe(typingRushDuration(state));
    expect(state.finishedAt).toBe(3000);
    expect(state.won).toBe(false);
  });

  it('derives only valid state from serialized payloads', () => {
    let state = createTypingRushGame('medium', 21);
    state = applyTypingRushTimeHint(state)!;
    state = completePrompts(state, 3, 9000);
    state = registerTypingRushMistake(state);
    state = advanceTypingRushClock(state, 12);
    const encoded = serializeTypingRushGame(state);
    const parsed = parseTypingRushGame('medium', encoded);
    expect(parsed).not.toBeNull();
    expect(parsed!.prompts).toEqual(state.prompts);
    expect(parsed!.promptIndex).toBe(3);
    expect(parsed!.completedPrompts).toBe(3);
    expect(parsed!.correctChars).toBe(state.correctChars);
    expect(parsed!.mistakes).toBe(1);
    expect(parsed!.hintsUsed).toBe(1);
    expect(parsed!.bonusSeconds).toBe(TYPING_RUSH_TIME_HINT_SECONDS);
    expect(parsed!.elapsedSeconds).toBe(12);
    expect(parsed!.won).toBe(false);
    expect(parseTypingRushGame('easy', encoded)).toBeNull();
    expect(parseTypingRushGame('medium', 'not-valid-base64')).toBeNull();

    const won = completePrompts(state, TYPING_RUSH_LEVELS.medium.targetPrompts - 3, 20000);
    const parsedWon = parseTypingRushGame('medium', serializeTypingRushGame(won));
    expect(parsedWon?.won).toBe(true);
    expect(parsedWon?.finishedAt).not.toBeNull();
  });
});

describe('typing rush scoring', () => {
  const baseInput = { elapsedSeconds: 90, completedPrompts: 12, correctChars: 50, mistakes: 2, hintsUsed: 0 };

  it('rewards faster completion with a time bonus', () => {
    const fast = typingRushScore('easy', { ...baseInput, elapsedSeconds: 30 });
    const slow = typingRushScore('easy', { ...baseInput, elapsedSeconds: 89 });
    const expired = typingRushScore('easy', { ...baseInput, elapsedSeconds: 90, completedPrompts: 11 });
    expect(fast).toBeGreaterThan(slow);
    expect(slow).toBeGreaterThan(expired);
  });

  it('is lenient on mistakes for easy and hard and still penalizes hints', () => {
    const clean = typingRushScore('easy', { ...baseInput, mistakes: 0 });
    const messy = typingRushScore('easy', { ...baseInput, mistakes: 40 });
    expect(messy / clean).toBeGreaterThan(0.9);
    const hardLevel = TYPING_RUSH_LEVELS.hard;
    const cleanHard = typingRushScore('hard', {
      elapsedSeconds: 120,
      completedPrompts: hardLevel.targetPrompts,
      correctChars: 220,
      mistakes: 0,
      hintsUsed: 0,
    });
    const messyHard = typingRushScore('hard', {
      elapsedSeconds: 120,
      completedPrompts: hardLevel.targetPrompts,
      correctChars: 220,
      mistakes: 60,
      hintsUsed: 0,
    });
    expect(messyHard / cleanHard).toBeGreaterThan(0.9);
    expect(typingRushScore('easy', { ...baseInput, hintsUsed: 2 })).toBeLessThan(typingRushScore('easy', baseInput));
  });

  it('scales with difficulty and elapsed time produces WPM', () => {
    expect(typingRushScore('expert', {
      elapsedSeconds: 200,
      completedPrompts: TYPING_RUSH_LEVELS.expert.targetPrompts,
      correctChars: 500,
      mistakes: 5,
      hintsUsed: 0,
    })).toBeGreaterThan(typingRushScore('easy', baseInput));
    expect(typingRushWpm(60, 300)).toBe(60);
    expect(typingRushWpm(0, 100)).toBe(0);
  });
});

describe('typing rush stats', () => {
  it('summarizes completions and streaks', () => {
    const history: TypingRushCompletion[] = [
      { difficulty: 'easy', elapsedSeconds: 30, points: 400, promptsCompleted: 12, correctChars: 48, mistakes: 1, won: true, completedAt: '2026-12-14T10:00:00.000Z' },
      { difficulty: 'easy', elapsedSeconds: 25, points: 450, promptsCompleted: 12, correctChars: 48, mistakes: 0, won: true, completedAt: '2026-12-15T10:00:00.000Z' },
      { difficulty: 'hard', elapsedSeconds: 180, points: 800, promptsCompleted: 10, correctChars: 200, mistakes: 5, won: true, completedAt: '2026-12-16T10:00:00.000Z' },
    ];
    const stats = summarizeTypingRushStats(history);
    expect(stats.totalGames).toBe(3);
    expect(stats.totalPoints).toBe(1650);
    expect(stats.totalPrompts).toBe(34);
    expect(stats.bestPoints).toEqual({ easy: 450, hard: 800 });
    expect(stats.bestWpm).toBeGreaterThan(0);
    expect(stats.bestStreak).toBeGreaterThanOrEqual(3);
  });
});
