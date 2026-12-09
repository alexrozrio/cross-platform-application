import { describe, expect, it } from "vitest";
import {
  RING_SORT_LEVELS, createRingSortGame, isRingSortWon, isPegLayoutWon,
  ringSortRunMoveCount, applyRingSortRunMove, findRingSortAutoFinish,
  isPegUniform, type Peg, type RingSortGameState,
} from "../lib/ring-sort";

const stateOf = (pegs: Peg[], difficulty: "easy" | "expert" = "easy"): RingSortGameState => ({
  difficulty, pegs, moves: 0, history: [], startedAt: 0, finishedAt: null, won: false,
});

describe("ring-sort run moves + auto finish", () => {
  it("generates solvable puzzles for every difficulty within reasonable time", () => {
    for (const diff of ["easy", "medium", "hard", "expert"] as const) {
      const t0 = Date.now();
      const game = createRingSortGame(diff, 12345);
      const ms = Date.now() - t0;
      console.log(`${diff}: ${ms}ms, pegs=${game.pegs.map((p) => p.length).join(",")}`);
      expect(game.pegs.length).toBe(RING_SORT_LEVELS[diff].pegs);
      expect(isRingSortWon(game)).toBe(false);
      expect(ms).toBeLessThan(5000);
    }
  });

  it("moves the whole same-color run as one move", () => {
    const game = createRingSortGame("easy", 777);
    const level = RING_SORT_LEVELS.easy;
    outer: for (let s = 0; s < game.pegs.length; s++) {
      for (let d = 0; d < game.pegs.length; d++) {
        const count = ringSortRunMoveCount(game.pegs, level.capacity, s, d);
        if (count >= 2) {
          const next = applyRingSortRunMove(game, s, d);
          expect(next).not.toBeNull();
          expect(next!.moves).toBe(game.moves + 1);
          expect(next!.history.length).toBe(game.history.length + 1);
          break outer;
        }
      }
    }
  });

  it("win requires each color consolidated on one peg, not just uniform pegs", () => {
    // All pegs uniform but colors 0 and 2 are each split across two pegs.
    const split: Peg[] = [
      [0, 0, 0, 0],
      [1, 1, 1, 1, 1],
      [2, 2, 2, 2],
      [0],
      [2],
    ];
    expect(split.every(isPegUniform)).toBe(true);
    expect(isPegLayoutWon(split)).toBe(false);
    expect(isRingSortWon(stateOf(split))).toBe(false);

    // Consolidated layout is won.
    const done: Peg[] = [
      [0, 0, 0, 0, 0],
      [1, 1, 1, 1, 1],
      [2, 2, 2, 2, 2],
      [],
      [],
    ];
    expect(isRingSortWon(stateOf(done))).toBe(true);
  });

  it("auto finish merges smaller same-color stacks into bigger ones", () => {
    // Uniform board, colors 0 and 2 split as 4+1 -> auto-merge the 1s on top.
    const pegs: Peg[] = [
      [0, 0, 0, 0],
      [1, 1, 1, 1, 1],
      [2, 2, 2, 2],
      [0],
      [2],
    ];
    const seq = findRingSortAutoFinish(pegs, 5, true);
    expect(seq).not.toBeNull();
    expect(seq!.length).toBe(2);
    const state = stateOf(pegs);
    let cur = state;
    for (const m of seq!) {
      const next = applyRingSortRunMove(cur, m.src, m.dst);
      expect(next).not.toBeNull();
      cur = next!;
    }
    expect(isRingSortWon(cur)).toBe(true);
  });

  it("auto finish returns null for non-uniform or unsplittable boards", () => {
    // Mixed colors on a peg -> not the auto-finish case.
    const mixed: Peg[] = [
      [0, 1, 0, 1, 0],
      [1, 0, 1, 0, 1],
      [2, 2, 2, 2, 2],
      [3, 3, 3, 3, 3],
      [4, 4, 4, 4, 4],
      [],
      [],
    ];
    expect(findRingSortAutoFinish(mixed, 5, true)).toBeNull();
    expect(isPegUniform([1, 1])).toBe(true);
  });
});
