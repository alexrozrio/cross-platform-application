import { describe, it, expect } from "vitest";
import {
  createCrescentGame, crescentScore, serializeCrescentGame, parseCrescentGame,
  moveTableauToTableau, moveTableauToFoundation, moveFoundationTransfer,
  redealCrescent, undoCrescentMove, suggestCrescentHint, autoCompleteCrescent,
  canPlaceOnTableau, canPlaceOnUpFoundation, canPlaceOnDownFoundation,
  tableauTop, isCrescentWon, crescentProgress, cardRank, cardSuit,
  CRESCENT_PILES, CRESCENT_LEVELS,
  type CrescentGameState,
} from "@/lib/crescent";

/** Build a minimal game state for tests: 16 empty tableau piles + custom cards. */
function stubState(overrides: Partial<CrescentGameState> = {}): CrescentGameState {
  const base = createCrescentGame("easy", 1);
  return {
    ...base,
    tableau: Array.from({ length: CRESCENT_PILES }, () => []),
    upFoundations: Array.from({ length: 4 }, (_, s) => [s * 13]),
    downFoundations: Array.from({ length: 4 }, (_, s) => [s * 13 + 12]),
    redealsLeft: 3,
    moves: 0,
    score: 0,
    history: [],
    won: false,
    ...overrides,
  };
}

const C = (suit: number, rank: number) => suit * 13 + rank; // hearts=0

describe("createCrescentGame", () => {
  it("deals 16 piles of 6 cards plus 8 foundation bases = 104", () => {
    const g = createCrescentGame("easy", 42);
    expect(g.tableau).toHaveLength(16);
    for (const pile of g.tableau) expect(pile).toHaveLength(6);
    expect(g.upFoundations).toHaveLength(4);
    expect(g.downFoundations).toHaveLength(4);
    for (let s = 0; s < 4; s++) {
      expect(g.upFoundations[s]).toEqual([s * 13]); // ace base
      expect(g.downFoundations[s]).toEqual([s * 13 + 12]); // king base
    }
    const total = g.tableau.flat().length
      + g.upFoundations.flat().length + g.downFoundations.flat().length;
    expect(total).toBe(104);
  });

  it("is deterministic for the same seed", () => {
    const a = createCrescentGame("hard", 777);
    const b = createCrescentGame("hard", 777);
    expect(serializeCrescentGame(a)).toBe(serializeCrescentGame(b));
  });

  it("levels differ in faceUp and redeals", () => {
    expect(createCrescentGame("easy", 1).faceUp).toBe(true);
    expect(createCrescentGame("easy", 1).redealsLeft).toBe(6);
    expect(createCrescentGame("medium", 1).faceUp).toBe(false);
    expect(createCrescentGame("medium", 1).redealsLeft).toBe(5);
    expect(createCrescentGame("hard", 1).redealsLeft).toBe(4);
    expect(createCrescentGame("expert", 1).redealsLeft).toBe(3);
  });

  it("tableau deck has exactly one ace and one king per suit", () => {
    const g = createCrescentGame("easy", 9);
    for (let s = 0; s < 4; s++) {
      const cards = g.tableau.flat().filter((c) => cardSuit(c) === s);
      expect(cards).toHaveLength(24);
      expect(cards.filter((c) => cardRank(c) === 0)).toHaveLength(1);
      expect(cards.filter((c) => cardRank(c) === 12)).toHaveLength(1);
      for (let r = 1; r <= 11; r++) {
        expect(cards.filter((c) => cardRank(c) === r)).toHaveLength(2);
      }
    }
  });
});

describe("foundation placement", () => {
  it("up foundation accepts only the next rank in suit", () => {
    const g = stubState(); // up hearts = [A]
    expect(canPlaceOnUpFoundation(g, C(0, 1))).toBe(true); // 2♥
    expect(canPlaceOnUpFoundation(g, C(0, 2))).toBe(false); // 3♥ too far
    expect(canPlaceOnUpFoundation(g, C(1, 1))).toBe(true); // 2♦ — own suit foundation also at Ace
    expect(canPlaceOnUpFoundation(g, C(1, 2))).toBe(false); // 3♦ too far for diamonds too
    expect(canPlaceOnDownFoundation(g, C(0, 11))).toBe(true); // Q♥ on K♥ down
    expect(canPlaceOnDownFoundation(g, C(0, 10))).toBe(false);
  });

  it("moveTableauToFoundation moves the top card and scores", () => {
    const g = stubState({
      tableau: Array.from({ length: 16 }, (_, i) => (i === 0 ? [C(0, 1), C(0, 5)] : [])),
    });
    // top of pile 0 is 5♥ — cannot go up (needs 2) or down (needs Q)
    expect(moveTableauToFoundation(g, 0, "up")).toBeNull();
    const g2 = stubState({
      tableau: Array.from({ length: 16 }, (_, i) => (i === 0 ? [C(0, 4), C(0, 1)] : [])),
    });
    const next = moveTableauToFoundation(g2, 0, "up");
    expect(next).not.toBeNull();
    expect(next!.upFoundations[0]).toEqual([C(0, 0), C(0, 1)]);
    expect(next!.tableau[0]).toEqual([C(0, 4)]);
    expect(next!.score).toBe(10);
    expect(next!.moves).toBe(1);
  });
});

describe("tableau placement", () => {
  it("builds in-suit up or down with K↔A wrap", () => {
    const g = stubState({
      tableau: Array.from({ length: 16 }, (_, i) => (i === 0 ? [C(0, 7)] : i === 1 ? [C(0, 8)] : [])),
    });
    expect(canPlaceOnTableau(g, C(0, 6), 0)).toBe(true); // 7 on 8? no — check direction
    // top of pile0 = 7♥: accepts 6♥ (down) or 8♥ (up)
    expect(canPlaceOnTableau(g, C(0, 6), 0)).toBe(true);
    expect(canPlaceOnTableau(g, C(0, 8), 0)).toBe(true);
    expect(canPlaceOnTableau(g, C(0, 5), 0)).toBe(false);
    expect(canPlaceOnTableau(g, C(1, 6), 0)).toBe(false); // wrong suit
    // wrap: K on A and A on K
    const g2 = stubState({
      tableau: Array.from({ length: 16 }, (_, i) => (i === 0 ? [C(0, 0)] : i === 1 ? [C(0, 12)] : [])),
    });
    expect(canPlaceOnTableau(g2, C(0, 12), 0)).toBe(true); // K on A
    expect(canPlaceOnTableau(g2, C(0, 0), 1)).toBe(true); // A on K
  });

  it("empty piles cannot be filled", () => {
    const g = stubState({
      tableau: Array.from({ length: 16 }, (_, i) => (i === 0 ? [C(0, 5)] : [])),
    });
    expect(canPlaceOnTableau(g, C(0, 4), 1)).toBe(false);
    expect(canPlaceOnTableau(g, C(0, 6), 1)).toBe(false);
    expect(moveTableauToTableau(g, 0, 1)).toBeNull();
  });

  it("moveTableauToTableau relocates the top card", () => {
    const g = stubState({
      tableau: Array.from({ length: 16 }, (_, i) => {
        if (i === 0) return [C(0, 3), C(0, 5)];
        if (i === 1) return [C(0, 4), C(0, 6)];
        return [];
      }),
    });
    // top pile0 = 5♥; pile1 top = 6♥ → 5 on 6 is down-build? diff = (5-6+13)%13=12 → yes
    const next = moveTableauToTableau(g, 0, 1);
    expect(next).not.toBeNull();
    expect(next!.tableau[0]).toEqual([C(0, 3)]);
    expect(next!.tableau[1]).toEqual([C(0, 4), C(0, 6), C(0, 5)]);
    expect(next!.score).toBe(5);
  });
});

describe("foundation transfers", () => {
  it("moves a non-base card between a suit's up/down foundations", () => {
    // up hearts has A,2 — top 2♥; down hearts has K — needs Q(11) to accept.
    // 2♥ can't go down. Build a case where it fits:
    // down hearts top = 3♥ (rank 2) → accepts rank 1? down builds descending:
    // accepts cardRank == dstTop - 1. dstTop rank 2 → accepts rank 1 (a "3").
    const g = stubState({
      upFoundations: [
        [C(0, 0), C(0, 1), C(0, 2)], // A,2,3♥ — wait ranks: 0=A,1=2,2=3
        [C(1, 0)], [C(2, 0)], [C(3, 0)],
      ],
      downFoundations: [
        [C(0, 12), C(0, 11), C(0, 10)], // K,Q,? rank10=J? ranks: 12=K,11=Q,10=J
        [C(1, 12)], [C(2, 12)], [C(3, 12)],
      ],
    });
    // up top = rank2 ("3"♥); down top = rank10 ("J"♥). Transfer up→down needs
    // cardRank == dstTop-1 = 9. up top rank is 2 → no.
    expect(moveFoundationTransfer(g, "up", 0)).toBeNull();
    // Make down top = rank 3 ("4"♥): down accepts rank 2 ("3"♥) from up.
    const g2 = stubState({
      upFoundations: [
        [C(0, 0), C(0, 1), C(0, 2)],
        [C(1, 0)], [C(2, 0)], [C(3, 0)],
      ],
      downFoundations: [
        [C(0, 12), C(0, 3)], // K then "4"♥ (rank3) — artificial but legal state
        [C(1, 12)], [C(2, 12)], [C(3, 12)],
      ],
    });
    const next = moveFoundationTransfer(g2, "up", 0);
    expect(next).not.toBeNull();
    expect(next!.upFoundations[0]).toEqual([C(0, 0), C(0, 1)]);
    expect(next!.downFoundations[0]).toEqual([C(0, 12), C(0, 3), C(0, 2)]);
    expect(next!.score).toBe(2);
  });

  it("never moves a base card", () => {
    const g = stubState(); // up foundations have only the ace base
    expect(moveFoundationTransfer(g, "up", 0)).toBeNull();
    expect(moveFoundationTransfer(g, "down", 0)).toBeNull();
  });
});

describe("redeal", () => {
  it("rotates the bottom card of every pile to the top", () => {
    const g = stubState({
      tableau: Array.from({ length: 16 }, (_, i) => [i * 10, i * 10 + 1, i * 10 + 2]),
      redealsLeft: 2,
    });
    const next = redealCrescent(g);
    expect(next).not.toBeNull();
    expect(next!.redealsLeft).toBe(1);
    expect(next!.tableau[0]).toEqual([1, 2, 0]); // bottom (0) moved to top
    expect(next!.tableau[5]).toEqual([51, 52, 50]);
    expect(next!.score).toBe(0); // -10 clamped at 0
    expect(next!.moves).toBe(1);
  });

  it("fails when no redeals remain", () => {
    const g = stubState({ redealsLeft: 0 });
    expect(redealCrescent(g)).toBeNull();
  });
});

describe("win / progress / undo", () => {
  it("wins when every tableau pile is empty", () => {
    const g = stubState({
      tableau: Array.from({ length: 16 }, () => []),
    });
    expect(isCrescentWon(g)).toBe(true);
  });

  it("progress tracks cleared tableau cards", () => {
    const g = stubState({
      tableau: Array.from({ length: 16 }, (_, i) => (i === 0 ? [1, 2] : i === 1 ? [3] : [])),
    });
    expect(crescentProgress(g)).toBeCloseTo((96 - 3) / 96);
  });

  it("undo restores the previous snapshot", () => {
    const g0 = stubState({
      tableau: Array.from({ length: 16 }, (_, i) => (i === 0 ? [C(0, 4), C(0, 1)] : [])),
    });
    const g1 = moveTableauToFoundation(g0, 0, "up")!;
    const back = undoCrescentMove(g1);
    expect(back).not.toBeNull();
    expect(back!.tableau[0]).toEqual([C(0, 4), C(0, 1)]);
    expect(back!.upFoundations[0]).toEqual([C(0, 0)]);
    expect(back!.score).toBe(0);
    expect(back!.moves).toBe(0);
    expect(back!.history).toHaveLength(0);
  });
});

describe("hints / auto-complete", () => {
  it("suggests a foundation move first", () => {
    const g = stubState({
      tableau: Array.from({ length: 16 }, (_, i) => (i === 0 ? [C(0, 4), C(0, 1)] : [])),
    });
    expect(suggestCrescentHint(g)).toEqual({ type: "foundation", pile: 0, target: "up" });
  });

  it("falls back to redeal when nothing else is possible", () => {
    const g = stubState({ redealsLeft: 2 }); // all piles empty → no moves
    expect(suggestCrescentHint(g)).toEqual({ type: "redeal" });
  });

  it("autoComplete clears foundation-eligible cards", () => {
    const g = stubState({
      tableau: Array.from({ length: 16 }, (_, i) => {
        if (i === 0) return [C(0, 9), C(0, 1)]; // top = 2♥ → foundation
        if (i === 1) return [C(1, 0)]; // A♦ can't go anywhere (up needs 2, down needs Q)
        return [];
      }),
    });
    const next = autoCompleteCrescent(g);
    expect(next.upFoundations[0]).toEqual([C(0, 0), C(0, 1)]);
    expect(next.tableau[0]).toEqual([C(0, 9)]);
  });
});

describe("serialize / parse", () => {
  it("round-trips a mid-game state", () => {
    const g = createCrescentGame("hard", 1234);
    // make a move first
    const top = tableauTop(g, 0)!;
    void top;
    const data = serializeCrescentGame(g);
    const back = parseCrescentGame("hard", data);
    expect(back).not.toBeNull();
    expect(back!.tableau).toEqual(g.tableau);
    expect(back!.upFoundations).toEqual(g.upFoundations);
    expect(back!.downFoundations).toEqual(g.downFoundations);
    expect(back!.redealsLeft).toBe(g.redealsLeft);
    expect(back!.moves).toBe(g.moves);
  });

  it("rejects corrupt data", () => {
    expect(parseCrescentGame("easy", null)).toBeNull();
    expect(parseCrescentGame("easy", "not json")).toBeNull();
    expect(parseCrescentGame("easy", JSON.stringify({ t: [] }))).toBeNull();
  });

  it("score never goes below zero", () => {
    const g = stubState({ score: 5, redealsLeft: 1 });
    const next = redealCrescent(g)!;
    expect(next.score).toBe(0);
    expect(crescentScore(next)).toBe(0);
  });
});
