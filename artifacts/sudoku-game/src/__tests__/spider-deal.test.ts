import { describe, it, expect } from "vitest";
import { createSpiderGame, spiderAutoPlayProbe, SPIDER_LEVELS, type SpiderDifficulty } from "@/lib/spider";

describe("spider deal winnability", () => {
  it.each(["easy", "medium", "hard"] as SpiderDifficulty[])(
    "%s: generated deals are auto-play winnable",
    (difficulty) => {
      const start = Date.now();
      for (let seed = 1; seed <= 6; seed++) {
        const g = createSpiderGame(difficulty, seed * 7919);
        const probe = spiderAutoPlayProbe(g, 15);
        console.log(`${difficulty} seed=${seed * 7919}: won=${probe.won} cleared=${probe.cleared} (${Date.now() - start}ms)`);
        expect(probe.won).toBe(true);
      }
    },
    300000,
  );

  it("expert: generated deals reach strong foundation progress (best-effort)", () => {
    const start = Date.now();
    for (let seed = 1; seed <= 4; seed++) {
      const g = createSpiderGame("expert", seed * 7919);
      const probe = spiderAutoPlayProbe(g, 15);
      console.log(`expert seed=${seed * 7919}: won=${probe.won} cleared=${probe.cleared} (${Date.now() - start}ms)`);
      expect(probe.cleared).toBeGreaterThanOrEqual(3);
    }
  }, 300000);
});
