import { describe, expect, it } from "vitest";
import {
  SHIKAKU_LEVELS, shikakuPuzzleFromSeed, createShikakuBoard,
  canPlaceShikakuRect, placeShikakuRect, isShikakuComplete, shikakuParMoves,
  type ShikakuRect,
} from "@/lib/shikaku";

describe("shikaku generator", () => {
  it("produces a full tiling with valid clues for every level", () => {
    for (const diff of ["easy", "medium", "hard", "expert"] as const) {
      const level = SHIKAKU_LEVELS[diff];
      for (let seed = 1; seed <= 20; seed++) {
        const puzzle = shikakuPuzzleFromSeed(diff, seed * 12345 + 7);
        expect(puzzle.size).toBe(level.size);
        expect(puzzle.clues.length).toBeGreaterThanOrEqual(level.minRects);
        expect(puzzle.clues.length).toBeLessThanOrEqual(level.maxRects);
        // Every cell covered exactly once by solution rects.
        const cover = new Array(puzzle.size * puzzle.size).fill(0);
        for (const r of puzzle.rects) {
          for (let row = r.r1; row <= r.r2; row++)
            for (let col = r.c1; col <= r.c2; col++) cover[row * puzzle.size + col]++;
          expect((r.r2 - r.r1 + 1) * (r.c2 - r.c1 + 1)).toBeGreaterThanOrEqual(3);
        }
        expect(cover.every((v) => v === 1)).toBe(true);
        // Each clue sits inside its own rect and area matches.
        puzzle.clues.forEach((clue, i) => {
          const rect = puzzle.rects[i];
          const cr = Math.floor(clue.cell / puzzle.size);
          const cc = clue.cell % puzzle.size;
          expect(cr).toBeGreaterThanOrEqual(rect.r1);
          expect(cr).toBeLessThanOrEqual(rect.r2);
          expect(cc).toBeGreaterThanOrEqual(rect.c1);
          expect(cc).toBeLessThanOrEqual(rect.c2);
          expect(clue.area).toBe((rect.r2 - rect.r1 + 1) * (rect.c2 - rect.c1 + 1));
        });
        // Placing every solution rect in order must be legal and complete.
        const state = createShikakuBoard(puzzle);
        let cur = state;
        for (const rect of puzzle.rects) {
          const check = canPlaceShikakuRect(cur, rect);
          expect(check.ok).toBe(true);
          cur = placeShikakuRect(cur, rect);
        }
        expect(isShikakuComplete(cur)).toBe(true);
        expect(shikakuParMoves(puzzle)).toBe(puzzle.clues.length);
      }
    }
  });

  it("rejects invalid placements", () => {
    const puzzle = shikakuPuzzleFromSeed("easy", 42);
    const state = createShikakuBoard(puzzle);
    // A 1x1 rect has no clue inside.
    expect(canPlaceShikakuRect(state, { r1: 0, c1: 0, r2: 0, c2: 0 }).ok).toBe(false);
    // Full-board rect contains multiple clues.
    expect(canPlaceShikakuRect(state, { r1: 0, c1: 0, r2: puzzle.size - 1, c2: puzzle.size - 1 }).ok).toBe(false);
    // Wrong-area rect containing exactly one clue.
    const clue = puzzle.clues[0];
    const cr = Math.floor(clue.cell / puzzle.size);
    const cc = clue.cell % puzzle.size;
    const wrongArea: ShikakuRect = { r1: cr, c1: cc, r2: cr, c2: cc + 1 };
    const res = canPlaceShikakuRect(state, wrongArea);
    expect(res.clue).toBe(0);
    expect(res.ok).toBe(wrongArea.c2 < puzzle.size && 2 === clue.area);
  });
});
