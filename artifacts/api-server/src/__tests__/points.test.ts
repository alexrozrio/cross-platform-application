import { describe, it, expect } from 'vitest';
import { calcPoints, calcGems } from '../utils/points';

// ─── calcPoints ────────────────────────────────────────────────────────────────
// Sudoku uses the shared two-axis model:
//   Base = LEVEL_ANCHOR[difficulty] × 1.30 effort × timeScale(grid par)
//   points = Base × (1 + 0.10·timeBonus) × mistakePenalty × hintPenalty
// 9×9 par = 900s → timeScale ≈ 1.0955; bases are 356 / 641 / 1068 / 1709.

describe('calcPoints', () => {
  it('returns the level base at par time with no mistakes or hints', () => {
    expect(calcPoints(9, 'easy', 900, 0, 0)).toBe(356);
  });

  it('applies the unified 10% max time bonus when elapsed is 0', () => {
    // 356 × 1.10 = 391.6 → 392
    expect(calcPoints(9, 'easy', 0, 0, 0)).toBe(392);
  });

  it('gives no time bonus when elapsed exceeds par', () => {
    expect(calcPoints(9, 'easy', 9999, 0, 0)).toBe(356);
  });

  it('scales medium by its level anchor and grid time scale', () => {
    expect(calcPoints(9, 'medium', 900, 0, 0)).toBe(641);
  });

  it('scales hard by its level anchor and grid time scale', () => {
    expect(calcPoints(9, 'hard', 900, 0, 0)).toBe(1068);
  });

  it('scales expert by its level anchor and grid time scale', () => {
    expect(calcPoints(9, 'expert', 900, 0, 0)).toBe(1709);
  });

  it('applies mistake penalty (5% per mistake)', () => {
    const clean = calcPoints(9, 'easy', 900, 0, 0);
    const messy = calcPoints(9, 'easy', 900, 10, 0); // penalty = max(0.5, 1 - 0.5) = 0.5
    expect(messy).toBe(Math.round(clean * 0.5));
  });

  it('clamps mistake penalty floor at 0.5', () => {
    expect(calcPoints(9, 'easy', 900, 100, 0)).toBe(Math.round(356 * 0.5));
  });

  it('applies hint penalty (10% per hint)', () => {
    const clean = calcPoints(9, 'easy', 900, 0, 0);
    const hinted = calcPoints(9, 'easy', 900, 0, 3); // penalty = max(0.7, 1 - 0.3) = 0.7
    expect(hinted).toBe(Math.round(clean * 0.7));
  });

  it('clamps hint penalty floor at 0.7', () => {
    expect(calcPoints(9, 'easy', 900, 0, 100)).toBe(Math.round(356 * 0.7));
  });

  it('scales correctly for 16×16 expert at par', () => {
    // 1200 × 1.30 × 1.15 time scale = 1794
    expect(calcPoints(16, 'expert', 2700, 0, 0)).toBe(1794);
  });

  it('scales correctly for 4×4 medium', () => {
    // 450 × 1.30 × timeScale(300s) ≈ 572
    expect(calcPoints(4, 'medium', 300, 0, 0)).toBe(572);
  });

  it('returns at least 10 points regardless of penalties', () => {
    expect(calcPoints(9, 'easy', 99999, 100, 100)).toBeGreaterThanOrEqual(10);
  });

  it('uses the 9×9 par fallback for an unknown gridSize', () => {
    expect(calcPoints(99, 'easy', 900, 0, 0)).toBe(356);
  });

  it('treats an unknown difficulty as easy', () => {
    expect(calcPoints(9, 'unknown', 900, 0, 0)).toBe(356);
  });

  it('combines time bonus and mistake penalty multiplicatively', () => {
    // elapsed=0 → timeBonus=1 → ×1.10; 10 mistakes → ×0.5
    const p = calcPoints(9, 'easy', 0, 10, 0);
    expect(p).toBe(Math.round(356 * 1.1 * 0.5));
  });
});

// ─── calcGems ─────────────────────────────────────────────────────────────────

describe('calcGems', () => {
  it('returns 1 gem for any points below 5000', () => {
    expect(calcGems(0)).toBe(1);
    expect(calcGems(1)).toBe(1);
    expect(calcGems(4999)).toBe(1);
  });

  it('returns 1 gem at exactly 5000 points', () => {
    expect(calcGems(5000)).toBe(1);
  });

  it('returns 2 gems at 10000 points', () => {
    expect(calcGems(10000)).toBe(2);
  });

  it('returns 3 gems at 15000 points', () => {
    expect(calcGems(15000)).toBe(3);
  });

  it('floors partial gem amounts', () => {
    expect(calcGems(7499)).toBe(1);
    expect(calcGems(9999)).toBe(1);
  });

  it('scales linearly with point multiples of 5000', () => {
    for (let mult = 1; mult <= 5; mult++) {
      expect(calcGems(mult * 5000)).toBe(mult);
    }
  });
});
