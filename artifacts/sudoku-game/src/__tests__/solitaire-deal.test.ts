import { describe, expect, it } from "vitest";
import {
  SOLITAIRE_LEVELS,
  createSolitaireGame,
  solitaireAutoPlayProgress,
  type SolitaireDifficulty,
} from "@/lib/solitaire";

const DIFFICULTIES: SolitaireDifficulty[] = ["easy", "medium", "hard", "expert"];

describe("solitaire winnable deals", () => {
  it.each(["easy", "medium"] as SolitaireDifficulty[])("%s: generated deal is always auto-play winnable", (difficulty) => {
    for (let seed = 1; seed <= 8; seed++) {
      const state = createSolitaireGame(difficulty, seed * 7919);
      expect(solitaireAutoPlayProgress(state)).toBe(52);
    }
  }, 30000);

  it.each(["hard", "expert"] as SolitaireDifficulty[])("%s: generated deal reaches a strong foundation progress", (difficulty) => {
    for (let seed = 1; seed <= 5; seed++) {
      const state = createSolitaireGame(difficulty, seed * 7919);
      const progress = solitaireAutoPlayProgress(state);
      console.log(`${difficulty} seed=${seed * 7919} progress=${progress}/52`);
      expect(progress).toBeGreaterThan(30);
    }
  }, 30000);

  it("is deterministic per seed", () => {
    for (const d of DIFFICULTIES) {
      const a = createSolitaireGame(d, 12345);
      const b = createSolitaireGame(d, 12345);
      expect(a.stock).toEqual(b.stock);
      expect(a.tableau).toEqual(b.tableau);
      expect(a.tableauHidden).toEqual(b.tableauHidden);
    }
  }, 30000);
});
