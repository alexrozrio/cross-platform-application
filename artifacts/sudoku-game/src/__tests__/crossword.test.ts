import { describe, it, expect } from 'vitest';
import {
  CROSSWORD_LEVELS,
  CROSSWORD_DIFFICULTIES,
  CROSSWORD_WORD_BANK,
  generateCrossword,
  crosswordTotalCells,
  crosswordTotalLetters,
  crosswordCluesForCell,
  crosswordClueSolved,
  crosswordSolvedWords,
  crosswordProgress,
  crosswordIsSolved,
  crosswordFindHint,
  crosswordStepCell,
  crosswordPoints,
  crosswordDailySeed,
  type CrosswordPuzzle,
} from '../lib/crossword';
import { summarizeCrosswordStats, type CrosswordCompletion } from '../lib/crossword-stats';

function checkPuzzleIntegrity(puzzle: CrosswordPuzzle) {
  expect(puzzle.cells).toHaveLength(puzzle.size * puzzle.size);
  expect(puzzle.clues.length).toBe(puzzle.wordCount);
  const answers = new Set<string>();
  const starts = new Set<string>();
  for (const clue of puzzle.clues) {
    expect(answers.has(clue.answer)).toBe(false);
    answers.add(clue.answer);
    expect(clue.length).toBe(clue.answer.length);
    expect(clue.cells).toHaveLength(clue.length);
    expect(clue.number).toBeGreaterThanOrEqual(1);
    const startKey = `${clue.row},${clue.col}`;
    if (starts.has(startKey)) {
      // Across and down entries may share a numbered start, but never two of
      // the same direction.
      const clash = puzzle.clues.find((c) => c !== clue && c.row === clue.row && c.col === clue.col && c.direction === clue.direction);
      expect(clash).toBeUndefined();
    }
    starts.add(startKey);
    for (let i = 0; i < clue.length; i++) {
      expect(puzzle.cells[clue.cells[i]]).toBe(clue.answer[i]);
      if (i > 0) {
        const prev = clue.cells[i - 1];
        const dr = Math.abs(Math.floor(clue.cells[i] / puzzle.size) - Math.floor(prev / puzzle.size));
        const dc = Math.abs((clue.cells[i] % puzzle.size) - (prev % puzzle.size));
        expect(dr + dc).toBe(1);
      }
    }
    const r0 = Math.floor(clue.cells[0] / puzzle.size);
    const c0 = clue.cells[0] % puzzle.size;
    if (clue.direction === 'across') expect(Math.floor(clue.cells[clue.length - 1] / puzzle.size)).toBe(r0);
    else expect(clue.cells[clue.length - 1] % puzzle.size).toBe(c0);
    expect(clue.reversed).toBe(clue.direction === 'across' ? clue.cells[0] > clue.cells[clue.length - 1] : r0 > Math.floor(clue.cells[clue.length - 1] / puzzle.size));
    expect(clue.cells[0]).toBe(r0 * puzzle.size + c0);
  }
  // No two collinear words overlap.
  for (let i = 0; i < puzzle.clues.length; i++) {
    for (let j = i + 1; j < puzzle.clues.length; j++) {
      if (puzzle.clues[i].direction !== puzzle.clues[j].direction) continue;
      const shared = puzzle.clues[i].cells.filter((cell) => puzzle.clues[j].cells.includes(cell));
      expect(shared).toHaveLength(0);
    }
  }
  // Numbering follows row-major order of starting cells.
  const sorted = [...new Set(puzzle.clues.map((c) => `${c.row},${c.col}`))].map((k) => k.split(',').map(Number)).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const uniqueNumbers = [...new Set(puzzle.clues.map((c) => c.number))].sort((a, b) => a - b);
  expect(uniqueNumbers).toEqual(sorted.map((_, i) => i + 1));
  // Every filled cell belongs to at least one clue.
  const covered = new Set<number>();
  for (const clue of puzzle.clues) for (const cell of clue.cells) covered.add(cell);
  for (let i = 0; i < puzzle.cells.length; i++) {
    if (puzzle.cells[i] != null) expect(covered.has(i)).toBe(true);
  }
  // Grid contains all letters of all entries.
  for (const clue of puzzle.clues) for (const letter of clue.answer) expect(letter).toMatch(/^[A-Z]$/);
}

describe('crossword bank and levels', () => {
  it('defines four canonical levels with increasing grids', () => {
    const levels = CROSSWORD_DIFFICULTIES.map((d) => CROSSWORD_LEVELS[d]);
    expect(levels.map((l) => l.label)).toEqual(['Easy', 'Medium', 'Hard', 'Expert']);
    expect(CROSSWORD_LEVELS.easy.allowReverse).toBe(false);
    expect(CROSSWORD_LEVELS.medium.allowReverse).toBe(false);
    expect(CROSSWORD_LEVELS.hard.allowReverse).toBe(true);
    expect(CROSSWORD_LEVELS.expert.allowReverse).toBe(true);
    for (let i = 1; i < levels.length; i++) {
      expect(levels[i].size).toBeGreaterThan(levels[i - 1].size);
      expect(levels[i].targetWords).toBeGreaterThan(levels[i - 1].targetWords);
    }
  });

  it('has a unique, uppercase word bank with clues suitable for each level', () => {
    const answers = CROSSWORD_WORD_BANK.map((e) => e.answer);
    expect(new Set(answers).size).toBe(answers.length);
    const codeSet = new Set<string>();
    for (const entry of CROSSWORD_WORD_BANK) {
      expect(entry.answer).toMatch(/^[A-Z]{3,8}$/);
      expect(entry.clue.trim().length).toBeGreaterThan(3);
      expect(codeSet.has(entry.answer)).toBe(false);
      codeSet.add(entry.answer);
    }
    for (const d of CROSSWORD_DIFFICULTIES) {
      const eligible = CROSSWORD_WORD_BANK.filter((e) => e.answer.length <= CROSSWORD_LEVELS[d].maxWordLength);
      expect(eligible.length).toBeGreaterThan(CROSSWORD_LEVELS[d].targetWords * 4);
    }
  });
});

describe('crossword generation', () => {
  it('is deterministic for a given difficulty and seed', () => {
    const a = generateCrossword('medium', 4242);
    const b = generateCrossword('medium', 4242);
    expect(a).toEqual(b);
    expect(a.size).toBe(CROSSWORD_LEVELS.medium.size);
    expect(a.seed).toBe(4242);
  });

  it('produces different words, clues, and layouts for different seeds', () => {
    const a = generateCrossword('hard', 101);
    const b = generateCrossword('hard', 102);
    expect(a.clues.map((c) => c.answer)).not.toEqual(b.clues.map((c) => c.answer));
    expect(a.cells).not.toEqual(b.cells);
  });

  it('builds a fully valid puzzle for every difficulty across many seeds', () => {
    for (const difficulty of CROSSWORD_DIFFICULTIES) {
      const level = CROSSWORD_LEVELS[difficulty];
      for (let seed = 1; seed <= 24; seed++) {
        const puzzle = generateCrossword(difficulty, seed);
        expect(puzzle.wordCount).toBe(level.targetWords);
        expect(puzzle.difficulty).toBe(difficulty);
        checkPuzzleIntegrity(puzzle);
        for (const clue of puzzle.clues) expect(clue.answer.length).toBeLessThanOrEqual(level.maxWordLength);
        if (!level.allowReverse) {
          for (const clue of puzzle.clues) expect(clue.reversed).toBe(false);
        } else if (seed <= 12) {
          expect(puzzle.clues.some((c) => c.reversed)).toBe(true);
        }
      }
    }
  });

  it('keeps all entries within grid bounds and the configured word count', () => {
    for (const difficulty of CROSSWORD_DIFFICULTIES) {
      const puzzle = generateCrossword(difficulty, 999);
      expect(puzzle.wordCount).toBe(CROSSWORD_LEVELS[difficulty].targetWords);
      expect(crosswordTotalLetters(puzzle)).toBeGreaterThanOrEqual(puzzle.wordCount * 3);
      expect(crosswordTotalCells(puzzle)).toBeGreaterThan(0);
      expect(crosswordTotalCells(puzzle)).toBeLessThanOrEqual(puzzle.size * puzzle.size);
    }
  });

  it('daily seed is deterministic per date and difficulty', () => {
    expect(crosswordDailySeed('2026-12-16', 'hard')).toBe(crosswordDailySeed('2026-12-16', 'hard'));
    expect(crosswordDailySeed('2026-12-16', 'hard')).not.toBe(crosswordDailySeed('2026-12-16', 'expert'));
    expect(crosswordDailySeed('2026-12-16', 'hard')).not.toBe(crosswordDailySeed('2026-12-17', 'hard'));
  });
});

describe('crossword play helpers', () => {
  const puzzle = generateCrossword('easy', 7);

  function solvedGrid(): string[] {
    return puzzle.cells.map((cell) => cell ?? '');
  }

  it('detects solved clues, cells, progress, and completion', () => {
    const empty = new Array(puzzle.cells.length).fill('');
    expect(crosswordProgress(puzzle, empty)).toBe(0);
    expect(crosswordIsSolved(puzzle, empty)).toBe(false);
    expect(crosswordSolvedWords(puzzle, empty)).toBe(0);

    const solution = solvedGrid();
    expect(crosswordProgress(puzzle, solution)).toBe(1);
    expect(crosswordIsSolved(puzzle, solution)).toBe(true);
    expect(crosswordSolvedWords(puzzle, solution)).toBe(puzzle.wordCount);
    for (const clue of puzzle.clues) expect(crosswordClueSolved(clue, solution)).toBe(true);

    const wrong = solution.slice();
    const target = puzzle.clues[0];
    const letter = wrong[target.cells[0]];
    wrong[target.cells[0]] = letter === 'A' ? 'B' : 'A';
    expect(crosswordClueSolved(target, wrong)).toBe(false);
    expect(crosswordIsSolved(puzzle, wrong)).toBe(false);
  });

  it('finds hints for empty or wrong cells, preferring the active clue', () => {
    const empty = new Array(puzzle.cells.length).fill('');
    const preferred = puzzle.clues[1];
    const hint = crosswordFindHint(puzzle, empty, preferred.id);
    expect(hint).not.toBeNull();
    expect(hint!.clueId).toBe(preferred.id);
    expect(hint!.cellIndex).toBe(preferred.cells[0]);
    expect(hint!.letter).toBe(preferred.answer[0]);

    const solution = solvedGrid();
    expect(crosswordFindHint(puzzle, solution)).toBeNull();
    const broken = solution.slice();
    const c = puzzle.clues[puzzle.clues.length - 1];
    broken[c.cells[2]] = c.answer[2] === 'Z' ? 'A' : 'Z';
    const found = crosswordFindHint(puzzle, broken);
    expect(found).toEqual({ clueId: c.id, cellIndex: c.cells[2], letter: c.answer[2] });
  });

  it('lists crossing clues and steps through word cells', () => {
    const clue = puzzle.clues.find((c) => c.length >= 4) ?? puzzle.clues[0];
    for (const cell of clue.cells) expect(crosswordCluesForCell(puzzle, cell)).toContainEqual(clue);
    expect(crosswordStepCell(clue, clue.cells[1], -1)).toBe(clue.cells[0]);
    expect(crosswordStepCell(clue, clue.cells[1], 1)).toBe(clue.cells[2]);
    expect(crosswordStepCell(clue, clue.cells[0], -1)).toBe(-1);
    expect(crosswordStepCell(clue, clue.cells[clue.length - 1], 1)).toBe(-1);
  });

  it('scores completed games higher than incomplete ones', () => {
    const full = crosswordPoints('medium', 120, 40, true, 1);
    const partial = crosswordPoints('medium', 120, 40, false, 0.4);
    const slow = crosswordPoints('medium', 900, 40, true, 1);
    const expert = crosswordPoints('expert', 120, 40, true, 1);
    expect(full).toBeGreaterThan(partial);
    expect(full).toBeGreaterThan(slow);
    expect(expert).toBeGreaterThan(full);
    expect(full).toBeGreaterThan(0);
  });
});

describe('crossword stats', () => {
  it('summarizes history, bests, and streaks', () => {
    const history: CrosswordCompletion[] = [
      { difficulty: 'easy', wordsSolved: 5, totalWords: 5, moves: 28, elapsedSeconds: 90, score: 320, won: true, completedAt: '2026-12-14T10:00:00.000Z' },
      { difficulty: 'easy', wordsSolved: 5, totalWords: 5, moves: 25, elapsedSeconds: 80, score: 380, won: true, completedAt: '2026-12-15T10:00:00.000Z' },
      { difficulty: 'medium', wordsSolved: 4, totalWords: 8, moves: 30, elapsedSeconds: 120, score: 200, won: false, completedAt: '2026-12-16T10:00:00.000Z' },
    ];
    const stats = summarizeCrosswordStats(history);
    expect(stats.totalGames).toBe(3);
    expect(stats.wins).toBe(2);
    expect(stats.bestScore).toBe(380);
    expect(stats.totalScore).toBe(900);
    expect(stats.bestMoves.easy).toBe(25);
    expect(stats.bestMoves.medium).toBe(30);
    expect(stats.bestTimes.easy).toBe(80);
    expect(stats.bestTimes.medium).toBeUndefined();
    expect(stats.bestStreak).toBe(3);
  });
});
