import { describe, expect, it } from "vitest";
import {
  NUMBER_SUMS_DIFFICULTIES,
  NUMBER_SUMS_LEVELS,
  createNumberSumsGame,
  cycleNumberSumsCell,
  generateNumberSumsPuzzle,
  isNumberSumsWon,
  numberSumsProgress,
  serializeNumberSumsGame,
  parseNumberSumsGame,
  countNumberSumSolutions,
  CELL_SELECTED,
  CELL_UNDECIDED,
} from "@/lib/number-sums";

describe("number-sums engine", () => {
  it("generates unique-solution puzzles for every difficulty", () => {
    for (const difficulty of NUMBER_SUMS_DIFFICULTIES) {
      const start = Date.now();
      const puzzle = generateNumberSumsPuzzle(difficulty, 12345);
      expect(puzzle.size).toBe(NUMBER_SUMS_LEVELS[difficulty].size);
      expect(countNumberSumSolutions(puzzle.values, puzzle.rowTargets, puzzle.colTargets, 2)).toBe(1);
      // Same seed → same puzzle.
      const again = generateNumberSumsPuzzle(difficulty, 12345);
      expect(again.values).toEqual(puzzle.values);
      expect(again.rowTargets).toEqual(puzzle.rowTargets);
      // eslint-disable-next-line no-console
      console.log(`${difficulty}: ${Date.now() - start}ms`);
    }
  }, 120_000);

  it("produces several different puzzles across seeds", () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 8; seed++) {
      const p = generateNumberSumsPuzzle("easy", seed * 7919);
      seen.add(JSON.stringify(p.values) + JSON.stringify(p.rowTargets));
    }
    expect(seen.size).toBe(8);
  }, 120_000);

  it("toggle → solution state wins the game", () => {
    let state = createNumberSumsGame("easy", 777);
    expect(state.won).toBe(false);
    expect(numberSumsProgress(state)).toBeLessThan(1);
    // Apply the solution: solution cells get toggled on; everything else
    // (unselected cells and dead zeros) stays undecided.
    for (let r = 0; r < state.size; r++) {
      for (let c = 0; c < state.size; c++) {
        if (state.values[r][c] === 0) continue; // dead cells can't be toggled
        const target = state.solution[r][c] === 1 ? CELL_SELECTED : CELL_UNDECIDED;
        if (state.cells[r][c] === target) continue;
        const next = cycleNumberSumsCell(state, r, c);
        expect(next).not.toBeNull();
        state = next!;
        expect(state.cells[r][c]).toBe(target);
      }
    }
    expect(isNumberSumsWon(state)).toBe(true);
    expect(state.won).toBe(true);
    expect(numberSumsProgress(state)).toBe(1);
  }, 120_000);

  it("serialize/parse round-trips", () => {
    const state = createNumberSumsGame("medium", 4242);
    const parsed = parseNumberSumsGame("medium", serializeNumberSumsGame(state));
    expect(parsed).not.toBeNull();
    expect(parsed!.values).toEqual(state.values);
    expect(parsed!.cells).toEqual(state.cells);
    expect(parsed!.rowTargets).toEqual(state.rowTargets);
    // Wrong difficulty rejected.
    expect(parseNumberSumsGame("hard", serializeNumberSumsGame(state))).toBeNull();
  }, 120_000);

  it("puzzles contain no zero cells and every cell toggles", () => {
    const state = createNumberSumsGame("easy", 99);
    for (const row of state.values) for (const v of row) expect(v).toBeGreaterThanOrEqual(1);
    // Toggling any cell selects it.
    const next = cycleNumberSumsCell(state, 0, 0)!;
    expect(next.cells[0][0]).toBe(CELL_SELECTED);
    // Toggling again unselects it.
    const back = cycleNumberSumsCell(next, 0, 0)!;
    expect(back.cells[0][0]).toBe(CELL_UNDECIDED);
  }, 120_000);
});
