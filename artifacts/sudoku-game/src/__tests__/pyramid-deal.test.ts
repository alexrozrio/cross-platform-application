import { describe, it, expect } from "vitest";
import { createPyramidGame, pyramidDealWinnable, pyramidProgress, autoCompletePyramid, type PyramidDifficulty } from "@/lib/pyramid";

describe("pyramid deal winnability", () => {
  it.each(["easy", "medium", "hard", "expert"] as PyramidDifficulty[])(
    "%s: generated deals are solver-winnable",
    (difficulty) => {
      const start = Date.now();
      for (let seed = 1; seed <= 5; seed++) {
        const g = createPyramidGame(difficulty, seed * 7919);
        const winnable = pyramidDealWinnable(g);
        const auto = pyramidProgress(autoCompletePyramid(g));
        console.log(`${difficulty} seed=${seed * 7919}: winnable=${winnable} autoProgress=${auto.toFixed(2)} (${Date.now() - start}ms)`);
        expect(winnable).toBe(true);
      }
    },
    300000,
  );
});
