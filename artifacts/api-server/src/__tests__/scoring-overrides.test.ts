import { afterEach, describe, expect, it } from "vitest";
import {
  SCORING_BASE_ENTRIES,
  SCORING_OVERRIDE_SETTING_KEY,
} from "@workspace/api-zod/scoring-catalog";
import { getLevelBase, scoreLevel, setBaseOverrideResolver } from "@workspace/api-zod/level-points";
import { calcPoints } from "../utils/points";

afterEach(() => {
  setBaseOverrideResolver(null);
});

describe("admin scoring base catalog", () => {
  it("exposes the setting key and one unique row for every scored level", () => {
    expect(SCORING_OVERRIDE_SETTING_KEY).toBe("scoring_base_overrides");
    expect(SCORING_BASE_ENTRIES).toHaveLength(208);
    expect(new Set(SCORING_BASE_ENTRIES.map((entry) => entry.key)).size).toBe(208);
    for (const entry of SCORING_BASE_ENTRIES) {
      expect(entry.defaultBase).toBeGreaterThan(0);
      expect(entry.parSeconds).toBeGreaterThan(0);
    }
  });

  it("uses an exact admin override instead of the computed default base", () => {
    setBaseOverrideResolver((key) => (key === "pipe-connect:easy" ? 123 : undefined));
    expect(getLevelBase("pipe-connect", "easy", 90)).toBe(123);
    // Other games/levels keep their built-in base.
    expect(getLevelBase("pipe-connect", "medium", 180)).toBe(353);
  });

  it("uses Sudoku grid + difficulty override keys in calcPoints", () => {
    setBaseOverrideResolver((key) => (key === "sudoku:9:expert" ? 4321 : undefined));
    // At par with no mistakes/hints, the performance multiplier is exactly 1.
    expect(calcPoints(9, "expert", 900, 0, 0)).toBe(4321);
    expect(calcPoints(9, "easy", 900, 0, 0)).toBe(356);
  });

  it("honors an explicit zero base override instead of applying the 10-point floor", () => {
    setBaseOverrideResolver((key) => (key === "pipe-connect:easy" ? 0 : undefined));
    expect(getLevelBase("pipe-connect", "easy", 90)).toBe(0);
    expect(scoreLevel({ game: "pipe-connect", level: "easy", parSeconds: 90 })).toBe(0);
  });
});
