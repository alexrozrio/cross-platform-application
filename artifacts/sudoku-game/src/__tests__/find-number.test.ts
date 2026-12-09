import { describe, expect, it } from "vitest";
import {
  FIND_NUMBER_DIFFICULTIES,
  FIND_NUMBER_LEVELS,
  createFindNumberGame,
  findNumberBoardForSeed,
  findNumberProgress,
  isFindNumberWon,
  parseFindNumberGame,
  resetFindNumberGame,
  serializeFindNumberGame,
  suggestFindNumberHint,
  tapFindNumberCell,
  undoFindNumberMove,
} from "@/lib/find-number";

function findCell(state: ReturnType<typeof createFindNumberGame>, value: number) {
  for (let r = 0; r < state.size; r++) {
    for (let c = 0; c < state.size; c++) {
      if (state.cells[r][c] === value) return { r, c };
    }
  }
  throw new Error(`value ${value} not on board`);
}

describe("find-number engine", () => {
  it("deals a valid board for every difficulty", () => {
    for (const difficulty of FIND_NUMBER_DIFFICULTIES) {
      const level = FIND_NUMBER_LEVELS[difficulty];
      const state = createFindNumberGame(difficulty, 12345);
      expect(state.size).toBe(level.size);
      expect(state.count).toBe(level.count);
      // Exactly `count` numbers, each 1..count exactly once.
      const seen = new Set<number>();
      for (const row of state.cells) {
        expect(row).toHaveLength(level.size);
        for (const v of row) {
          if (v !== 0) {
            expect(v).toBeGreaterThanOrEqual(1);
            expect(v).toBeLessThanOrEqual(level.count);
            expect(seen.has(v)).toBe(false);
            seen.add(v);
          }
        }
      }
      expect(seen.size).toBe(level.count);
      // Same seed → same board.
      expect(findNumberBoardForSeed(difficulty, 12345)).toEqual(state.cells);
      expect(state.next).toBe(1);
      expect(state.won).toBe(false);
    }
  });

  it("advances only on the correct next number", () => {
    const state = createFindNumberGame("easy", 777);
    // Tap a wrong number → mistake, next unchanged.
    const wrong = findCell(state, state.next === 1 ? 2 : 1);
    const afterWrong = tapFindNumberCell(state, wrong.r, wrong.c);
    expect(afterWrong).not.toBeNull();
    expect(afterWrong!.next).toBe(1);
    expect(afterWrong!.mistakes).toBe(1);
    expect(afterWrong!.won).toBe(false);

    // Tap the correct 1 → next becomes 2, cell cleared.
    const one = findCell(state, 1);
    const afterOne = tapFindNumberCell(state, one.r, one.c);
    expect(afterOne!.next).toBe(2);
    expect(afterOne!.cells[one.r][one.c]).toBe(0);
    expect(afterOne!.mistakes).toBe(0);
    expect(findNumberProgress(afterOne!)).toBeCloseTo(1 / state.count);
  });

  it("returns null for empty cells, out-of-bounds, and won boards", () => {
    const state = createFindNumberGame("easy", 42);
    // Find an empty cell.
    let empty: { r: number; c: number } | null = null;
    for (let r = 0; r < state.size && !empty; r++) {
      for (let c = 0; c < state.size; c++) {
        if (state.cells[r][c] === 0) { empty = { r, c }; break; }
      }
    }
    expect(empty).not.toBeNull();
    expect(tapFindNumberCell(state, empty!.r, empty!.c)).toBeNull();
    expect(tapFindNumberCell(state, -1, 0)).toBeNull();
    expect(tapFindNumberCell(state, 0, state.size)).toBeNull();
  });

  it("wins after finding every number in order", () => {
    let state = createFindNumberGame("easy", 99);
    for (let n = 1; n <= state.count; n++) {
      const pos = findCell(state, n);
      const next = tapFindNumberCell(state, pos.r, pos.c);
      expect(next).not.toBeNull();
      state = next!;
      expect(state.next).toBe(n + 1);
    }
    expect(isFindNumberWon(state)).toBe(true);
    expect(state.won).toBe(true);
    expect(state.finishedAt).not.toBeNull();
    expect(findNumberProgress(state)).toBe(1);
    // No moves allowed after winning.
    const pos = { r: 0, c: 0 };
    expect(tapFindNumberCell(state, pos.r, pos.c)).toBeNull();
  });

  it("reshuffles remaining numbers on hard/expert but not easy/medium", () => {
    for (const difficulty of FIND_NUMBER_DIFFICULTIES) {
      const level = FIND_NUMBER_LEVELS[difficulty];
      let state = createFindNumberGame(difficulty, 555);
      const before = state.cells.map((row) => [...row]);
      const pos = findCell(state, 1);
      state = tapFindNumberCell(state, pos.r, pos.c)!;
      if (level.reshuffle) {
        expect(state.reshuffles).toBe(1);
        // Same multiset of remaining values, positions may differ.
        const flatBefore = before.flat().filter((v) => v !== 0 && v !== 1).sort((a, b) => a - b);
        const flatAfter = state.cells.flat().filter((v) => v !== 0).sort((a, b) => a - b);
        expect(flatAfter).toEqual(flatBefore);
      } else {
        expect(state.reshuffles).toBe(0);
        // Non-reshuffle levels keep positions (except the cleared cell).
        const expected = before.map((row, r) => row.map((v, c) => (r === pos.r && c === pos.c ? 0 : v)));
        expect(state.cells).toEqual(expected);
      }
    }
  });

  it("reshuffle sequence is deterministic for the same seed", () => {
    const a = createFindNumberGame("expert", 31337);
    const b = createFindNumberGame("expert", 31337);
    const posA = findCell(a, 1);
    const posB = findCell(b, 1);
    expect(posA).toEqual(posB);
    const nextA = tapFindNumberCell(a, posA.r, posA.c)!;
    const nextB = tapFindNumberCell(b, posB.r, posB.c)!;
    expect(nextA.cells).toEqual(nextB.cells);
    expect(nextA.reshuffles).toBe(nextB.reshuffles);
  });

  it("undo restores the previous board including reshuffles and mistakes", () => {
    const state = createFindNumberGame("hard", 2024);
    const pos = findCell(state, 1);
    const after = tapFindNumberCell(state, pos.r, pos.c)!;
    expect(after.reshuffles).toBe(1);
    const undone = undoFindNumberMove(after);
    expect(undone).not.toBeNull();
    expect(undone!.cells).toEqual(state.cells);
    expect(undone!.next).toBe(1);
    expect(undone!.reshuffles).toBe(0);
    expect(undone!.history).toHaveLength(0);
    // Undo with empty history → null.
    expect(undoFindNumberMove(undone!)).toBeNull();
  });

  it("hint points at the next number", () => {
    const state = createFindNumberGame("medium", 88);
    const hint = suggestFindNumberHint(state);
    expect(hint).not.toBeNull();
    expect(hint!.value).toBe(1);
    expect(state.cells[hint!.row][hint!.col]).toBe(1);
  });

  it("serialize/parse round-trips mid-game state", () => {
    let state = createFindNumberGame("medium", 1234);
    // Make a correct pick and a mistake.
    const pos = findCell(state, 1);
    state = tapFindNumberCell(state, pos.r, pos.c)!;
    const wrong = findCell(state, 2);
    // Tapping 2 is correct at this point; pick a genuinely wrong value instead.
    let wrongValue = -1;
    for (let r = 0; r < state.size && wrongValue < 0; r++) {
      for (let c = 0; c < state.size; c++) {
        const v = state.cells[r][c];
        if (v !== 0 && v !== state.next) { wrongValue = v; break; }
      }
    }
    expect(wrongValue).toBeGreaterThan(0);
    void wrong;
    state = tapFindNumberCell(state, 0, 0) ?? state; // may be empty — find a wrong cell properly below
    // Find the wrong cell coordinates.
    let wr = -1, wc = -1;
    for (let r = 0; r < state.size && wr < 0; r++) {
      for (let c = 0; c < state.size; c++) {
        const v = state.cells[r][c];
        if (v !== 0 && v !== state.next) { wr = r; wc = c; break; }
      }
    }
    if (wr >= 0) state = tapFindNumberCell(state, wr, wc)!;

    const encoded = serializeFindNumberGame(state);
    const parsed = parseFindNumberGame("medium", encoded);
    expect(parsed).not.toBeNull();
    expect(parsed!.cells).toEqual(state.cells);
    expect(parsed!.next).toBe(state.next);
    expect(parsed!.mistakes).toBe(state.mistakes);
    expect(parsed!.moves).toBe(state.moves);
    expect(parsed!.history).toHaveLength(state.history.length);
    // Wrong difficulty → null.
    expect(parseFindNumberGame("hard", encoded)).toBeNull();
    expect(parseFindNumberGame("medium", null)).toBeNull();
    expect(parseFindNumberGame("medium", "garbage")).toBeNull();
  });

  it("reset deals a fresh board", () => {
    const state = createFindNumberGame("easy", 7);
    const pos = findCell(state, 1);
    const played = tapFindNumberCell(state, pos.r, pos.c)!;
    const fresh = resetFindNumberGame("easy", 7);
    expect(fresh.next).toBe(1);
    expect(fresh.won).toBe(false);
    expect(fresh.history).toHaveLength(0);
    expect(fresh.cells).toEqual(state.cells);
    expect(played.next).toBe(2);
  });
});
