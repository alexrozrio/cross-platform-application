import { describe, expect, it } from "vitest";
import {
  NONOGRAM_DIFFICULTIES,
  NONOGRAM_LEVELS,
  createNonogramGame,
  cycleNonogramCell,
  generateNonogramPuzzle,
  isNonogramWon,
  nonogramColClue,
  nonogramColDone,
  nonogramProgress,
  nonogramPuzzleForSeed,
  nonogramRowClue,
  nonogramRowDone,
  serializeNonogramGame,
  parseNonogramGame,
  lineClue,
  CELL_EMPTY,
  CELL_FILLED,
} from "@/lib/nonogram";

describe("nonogram engine", () => {
  it("generates valid puzzles for every difficulty", () => {
    for (const difficulty of NONOGRAM_DIFFICULTIES) {
      const start = Date.now();
      const puzzle = generateNonogramPuzzle(difficulty, 12345);
      const size = NONOGRAM_LEVELS[difficulty].size;
      expect(puzzle.size).toBe(size);
      // Same seed → same puzzle.
      const again = generateNonogramPuzzle(difficulty, 12345);
      expect(again.solution).toEqual(puzzle.solution);
      expect(again.rowClues).toEqual(puzzle.rowClues);
      // Clues match the reference picture.
      for (let r = 0; r < size; r++) expect(nonogramRowClueFromBits(puzzle.solution[r])).toEqual(puzzle.rowClues[r]);
      for (let c = 0; c < size; c++) expect(lineClue(puzzle.solution.map((row) => row[c]))).toEqual(puzzle.colClues[c]);
      // No fully-empty lines, reasonable density.
      for (const clue of [...puzzle.rowClues, ...puzzle.colClues]) expect(clue.length).toBeGreaterThan(0);
      // eslint-disable-next-line no-console
      console.log(`${difficulty}: ${Date.now() - start}ms`);
    }
  }, 120_000);

  it("produces several different puzzles across seeds", () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 8; seed++) {
      const p = generateNonogramPuzzle("easy", seed * 7919);
      seen.add(JSON.stringify(p.solution));
    }
    expect(seen.size).toBe(8);
  }, 120_000);

  it("filling the reference picture wins the game", () => {
    const state = createNonogramGame("easy", 777);
    expect(state.won).toBe(false);
    // Fill exactly the reference picture's cells.
    let s = state;
    for (let r = 0; r < s.size; r++) {
      for (let c = 0; c < s.size; c++) {
        if (s.solution[r][c] === 1 && s.cells[r][c] !== CELL_FILLED) {
          const next = cycleNonogramCell(s, r, c);
          expect(next).not.toBeNull();
          s = next!;
        }
      }
    }
    expect(isNonogramWon(s)).toBe(true);
    expect(s.won).toBe(true);
    expect(nonogramProgress(s)).toBe(1);
  }, 120_000);

  it("toggling a filled cell back to empty un-fills it", () => {
    const state = createNonogramGame("easy", 99);
    const filled = cycleNonogramCell(state, 0, 0)!;
    expect(filled.cells[0][0]).toBe(CELL_FILLED);
    const empty = cycleNonogramCell(filled, 0, 0)!;
    expect(empty.cells[0][0]).toBe(CELL_EMPTY);
  }, 120_000);

  it("row/col done flags track clue satisfaction", () => {
    const puzzle = nonogramPuzzleForSeed("easy", 42);
    const state = createNonogramGame("easy", 42);
    expect(puzzle.rowClues.length).toBe(state.size);
    expect(puzzle.colClues.length).toBe(state.size);
    // Initially nothing is done (clues require fills).
    expect(nonogramRowDone(state, 0)).toBe(false);
    // Manually fill row 0 to match its clue, then check.
    let s = state;
    const target = puzzle.solution[0];
    for (let c = 0; c < s.size; c++) {
      if (target[c] === 1 && s.cells[0][c] !== CELL_FILLED) s = cycleNonogramCell(s, 0, c)!;
    }
    expect(nonogramRowClue(s, 0)).toEqual(puzzle.rowClues[0]);
    expect(nonogramRowDone(s, 0)).toBe(true);
  }, 120_000);

  it("serialize/parse round-trips", () => {
    const state = createNonogramGame("medium", 4242);
    // Make a couple of moves first.
    let s = cycleNonogramCell(state, 0, 0)!;
    s = cycleNonogramCell(s, 1, 1)!;
    const parsed = parseNonogramGame("medium", serializeNonogramGame(s));
    expect(parsed).not.toBeNull();
    expect(parsed!.solution).toEqual(s.solution);
    expect(parsed!.cells).toEqual(s.cells);
    expect(parsed!.rowClues).toEqual(s.rowClues);
    expect(parsed!.moves).toBe(s.moves);
    // Wrong difficulty rejected.
    expect(parseNonogramGame("hard", serializeNonogramGame(s))).toBeNull();
  }, 120_000);
});

function nonogramRowClueFromBits(line: number[]): number[] {
  return lineClue(line);
}
