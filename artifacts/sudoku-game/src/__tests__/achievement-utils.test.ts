import { describe, it, expect } from 'vitest';
import { ACHIEVEMENT_META } from '../lib/achievement-utils';

describe('ACHIEVEMENT_META', () => {
  it('is a non-empty array', () => {
    expect(Array.isArray(ACHIEVEMENT_META)).toBe(true);
    expect(ACHIEVEMENT_META.length).toBeGreaterThan(0);
  });

  it('contains achievements for every supported game', () => {
    const games = new Set(ACHIEVEMENT_META.map(a => a.game));
    expect(games).toContain('sudoku');
    expect(games).toContain('memory');
    expect(games).toContain('jigsaw');
  });

  it('all achievements have required string fields', () => {
    for (const a of ACHIEVEMENT_META) {
      expect(typeof a.id).toBe('string');
      expect(typeof a.emoji).toBe('string');
      expect(typeof a.title).toBe('string');
      expect(typeof a.description).toBe('string');
      expect(typeof a.group).toBe('string');
    }
  });

  it('all achievements have non-empty fields', () => {
    for (const a of ACHIEVEMENT_META) {
      expect(a.id.length).toBeGreaterThan(0);
      expect(a.emoji.length).toBeGreaterThan(0);
      expect(a.title.length).toBeGreaterThan(0);
      expect(a.description.length).toBeGreaterThan(0);
      expect(a.group.length).toBeGreaterThan(0);
    }
  });

  it('all game values are supported game types', () => {
    const supported = [
      'sudoku', 'memory', 'jigsaw', 'word-search', 'minesweeper',
      'slide-puzzle', 'odd-images', 'memory-order', 'mahjong', 'snake',
      'find-number',
      'science-quiz', 'maths-quiz', 'gk-quiz',
      'game-2048', 'jumble',
      'pipe-connect', 'ball-roll', 'maths-operator', 'light-connect', 'aptitude',
      'box-push', 'liquid-tube', 'ball-sort', 'number-sums', 'nonogram', 'color-loops', 'color-fill', 'color-balls', 'tens', 'shikaku', 'crossword', 'number-search', 'number-path', 'color-connect', 'mastermind', 'typing-rush', 'ring-sort', 'bolt-sort',
      'traffic-jam', 'parking-lot', 'animal-escape', 'maze',
      'solitaire', 'spider', 'freecell', 'pyramid', 'tripeaks', 'crescent', 'rubiks',
    ];
    for (const a of ACHIEVEMENT_META) {
      expect(supported).toContain(a.game);
    }
  });

  it('all achievement IDs are unique', () => {
    const ids = ACHIEVEMENT_META.map(a => a.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('includes key sudoku milestone achievements', () => {
    const ids = ACHIEVEMENT_META.map(a => a.id);
    expect(ids).toContain('first_win');
    expect(ids).toContain('dedicated');
    expect(ids).toContain('century');
  });

  it('includes key skill-based achievements', () => {
    const ids = ACHIEVEMENT_META.map(a => a.id);
    expect(ids).toContain('perfectionist');
    expect(ids).toContain('no_hints');
    expect(ids).toContain('speed_demon');
  });

  it('includes memory match milestone achievements', () => {
    const ids = ACHIEVEMENT_META.map(a => a.id);
    expect(ids).toContain('memory_first_win');
    expect(ids).toContain('memory_dedicated');
  });

  it('sudoku achievements belong to logical groups', () => {
    const sudokuGroups = new Set(
      ACHIEVEMENT_META.filter(a => a.game === 'sudoku').map(a => a.group)
    );
    expect(sudokuGroups).toContain('Milestones');
    expect(sudokuGroups).toContain('Difficulty');
    expect(sudokuGroups).toContain('Skill');
  });

  it('describes Sudoku achievements as repeat-play goals', () => {
    const byId = new Map(ACHIEVEMENT_META.map(a => [a.id, a]));
    expect(byId.get('baby_steps')?.description).toContain('3 3×3');
    expect(byId.get('medium_solver')?.description).toContain('3 Medium');
    expect(byId.get('hard_solver')?.description).toContain('5 Hard');
    expect(byId.get('expert_solver')?.description).toContain('10 Expert');
    expect(byId.get('perfectionist')?.description).toContain('3 Sudoku');
    expect(byId.get('no_hints')?.description).toContain('5 Sudoku');
  });
});
