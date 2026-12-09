import { describe, it, expect } from "vitest";
import {
  SPIDER_LEVELS,
  createSpiderGame,
  dealSpiderStock,
  moveSpiderTableauToTableau,
  isMovableSpiderStack,
  canPlaceOnTableau,
  isSpiderWon,
  spiderProgress,
  undoSpiderMove,
  resetSpiderGame,
  suggestSpiderHint,
  spiderScore,
  serializeSpiderGame,
  parseSpiderGame,
  cardRank,
  cardSuit,
  tableauTop,
  type SpiderGameState,
} from "@/lib/spider";

// Card helpers: build ids directly (suit*13+rank, duplicates allowed).
const C = (suit: number, rank: number) => suit * 13 + rank;
const K = (suit: number) => C(suit, 12);
const A = (suit: number) => C(suit, 0);

function emptyState(overrides: Partial<SpiderGameState> = {}): SpiderGameState {
  return {
    difficulty: "hard",
    suitCount: 4,
    stock: [],
    tableau: Array.from({ length: 10 }, () => []),
    tableauHidden: Array.from({ length: 10 }, () => 0),
    foundationsCleared: 0,
    moves: 0,
    score: 0,
    history: [],
    startedAt: Date.now(),
    finishedAt: null,
    won: false,
    ...overrides,
  };
}

describe("createSpiderGame", () => {
  it("deals 54 tableau cards and a 50-card stock for 5-deal levels", () => {
    const g = createSpiderGame("hard", 42);
    const tableauCount = g.tableau.reduce((n, c) => n + c.length, 0);
    expect(tableauCount).toBe(54);
    expect(g.stock.length).toBe(50);
    expect(g.tableau).toHaveLength(10);
    expect(g.tableauHidden[0]).toBe(5); // col 0 has 6 cards, 5 hidden
    expect(g.tableauHidden[9]).toBe(4); // col 9 has 5 cards, 4 hidden
  });

  it("expert uses a deeper tableau and only 4 stock deals", () => {
    const g = createSpiderGame("expert", 7);
    expect(g.stock.length).toBe(40);
    expect(g.tableau.reduce((n, c) => n + c.length, 0)).toBe(64);
    // 64 + 40 = all 104 cards remain in play
    expect(g.tableau.flat().length + g.stock.length).toBe(104);
  });

  it("is deterministic per seed and differs across seeds", () => {
    const a = createSpiderGame("medium", 123);
    const b = createSpiderGame("medium", 123);
    const c = createSpiderGame("medium", 124);
    expect(a.tableau).toEqual(b.tableau);
    expect(a.stock).toEqual(b.stock);
    expect(a.tableau).not.toEqual(c.tableau);
  });

  it("1-suit deals contain only spades; 4-suit contains all suits", () => {
    const one = createSpiderGame("easy", 5);
    const all = [...one.tableau.flat(), ...one.stock];
    expect(all.every((card) => cardSuit(card) === 3)).toBe(true);
    expect(all.length).toBe(104);
    const four = createSpiderGame("hard", 5);
    const suits = new Set([...four.tableau.flat(), ...four.stock].map(cardSuit));
    expect(suits.size).toBe(4);
  });
});

describe("canPlaceOnTableau / isMovableSpiderStack", () => {
  it("any card may fill an empty column", () => {
    expect(canPlaceOnTableau(C(0, 5), null)).toBe(true);
    expect(canPlaceOnTableau(K(3), null)).toBe(true);
    expect(canPlaceOnTableau(A(1), null)).toBe(true);
  });

  it("non-empty columns require target one rank higher, any suit", () => {
    expect(canPlaceOnTableau(C(0, 4), C(2, 5))).toBe(true); // 5 on... wait direction
    expect(canPlaceOnTableau(C(2, 4), C(0, 5))).toBe(true); // 4 under 5, mixed suits ok
    expect(canPlaceOnTableau(C(0, 5), C(0, 5))).toBe(false); // same rank
    expect(canPlaceOnTableau(C(0, 3), C(0, 5))).toBe(false); // gap of 2
  });

  it("single cards always movable; multi-card stacks need same-suit descent", () => {
    expect(isMovableSpiderStack([C(0, 7)])).toBe(true);
    expect(isMovableSpiderStack([C(0, 7), C(0, 6), C(0, 5)])).toBe(true);
    expect(isMovableSpiderStack([C(0, 7), C(1, 6)])).toBe(false); // mixed suit
    expect(isMovableSpiderStack([C(0, 7), C(0, 5)])).toBe(false); // rank gap
    expect(isMovableSpiderStack([C(0, 7), C(0, 6), C(1, 5)])).toBe(false); // tail mixed
  });
});

describe("moveSpiderTableauToTableau", () => {
  it("moves a single card onto a higher-rank top card", () => {
    const g = emptyState({
      tableau: [
        [C(0, 4)],
        [C(1, 9), C(2, 5)],
        ...Array.from({ length: 8 }, () => []),
      ],
    });
    const next = moveSpiderTableauToTableau(g, 0, 1, 0);
    expect(next).not.toBeNull();
    expect(next!.tableau[0]).toEqual([]);
    expect(next!.tableau[1]).toEqual([C(1, 9), C(2, 5), C(0, 4)]);
    expect(next!.score).toBe(5);
    expect(next!.moves).toBe(1);
  });

  it("rejects illegal placements and face-down cards", () => {
    const g = emptyState({
      tableau: [
        [C(0, 4)],
        [C(1, 4)], // same rank — illegal
        [C(2, 9), C(3, 2)],
        [C(3, 3)], // rank 3 accepts the 2
        ...Array.from({ length: 6 }, () => []),
      ],
      tableauHidden: [0, 0, 1, 0, ...Array.from({ length: 6 }, () => 0)],
    });
    expect(moveSpiderTableauToTableau(g, 0, 1, 0)).toBeNull();
    // startIdx inside face-down region rejected
    expect(moveSpiderTableauToTableau(g, 2, 0, 0)).toBeNull();
    // but the face-up top card can move
    const ok = moveSpiderTableauToTableau(g, 2, 3, 1);
    expect(ok).not.toBeNull();
    expect(ok!.tableau[3]).toEqual([C(3, 3), C(3, 2)]);
    expect(ok!.tableauHidden[2]).toBe(0); // exposed card flipped
  });

  it("moves same-suit sequences as a unit but rejects mixed-suit stacks", () => {
    const g = emptyState({
      tableau: [
        [C(0, 8), C(0, 7), C(0, 6), C(1, 5)], // top 3 are same-suit run
        [C(2, 6)], // rank 6 accepts the 5
        ...Array.from({ length: 8 }, () => []),
      ],
    });
    // startIdx=1 moves [7,6,5] — mixed suit, not movable as a unit
    expect(moveSpiderTableauToTableau(g, 0, 1, 1)).toBeNull();
    // startIdx=3 moves single [5] onto the 6
    const single = moveSpiderTableauToTableau(g, 0, 1, 3);
    expect(single).not.toBeNull();
    // build a clean same-suit stack instead
    const g2 = emptyState({
      tableau: [
        [C(0, 9), C(0, 8), C(0, 7)],
        [C(1, 10)],
        ...Array.from({ length: 8 }, () => []),
      ],
    });
    const stack = moveSpiderTableauToTableau(g2, 0, 1, 0);
    expect(stack).not.toBeNull();
    expect(stack!.tableau[1]).toEqual([C(1, 10), C(0, 9), C(0, 8), C(0, 7)]);
  });

  it("any card can fill an empty column", () => {
    const g = emptyState({
      tableau: [
        [C(0, 3)],
        [],
        ...Array.from({ length: 8 }, () => []),
      ],
    });
    const next = moveSpiderTableauToTableau(g, 0, 1, 0);
    expect(next).not.toBeNull();
    expect(next!.tableau[1]).toEqual([C(0, 3)]);
  });
});

describe("stock deals and collections", () => {
  it("deals one card per column only when no column is empty", () => {
    const stock = Array.from({ length: 50 }, (_, i) => i % 52);
    const g = emptyState({
      stock,
      tableau: Array.from({ length: 10 }, (_, i) => [C(0, i % 13)]),
    });
    const next = dealSpiderStock(g);
    expect(next).not.toBeNull();
    expect(next!.stock.length).toBe(40);
    expect(next!.tableau.every((col) => col.length === 2)).toBe(true);
    // empty column blocks the deal
    const blocked = emptyState({
      stock,
      tableau: [[], ...Array.from({ length: 9 }, () => [C(0, 5)])],
    });
    expect(dealSpiderStock(blocked)).toBeNull();
    // exhausted stock
    const dry = emptyState({ stock: [], tableau: Array.from({ length: 10 }, () => [C(0, 5)]) });
    expect(dealSpiderStock(dry)).toBeNull();
  });

  it("auto-collects a complete same-suit King→Ace run", () => {
    // Column 0: K..A of suit 0 face-up on top of a decoy card.
    const run = Array.from({ length: 13 }, (_, i) => C(0, 12 - i));
    const g = emptyState({
      tableau: [
        [C(1, 4), ...run],
        [C(2, 5)],
        [C(3, 4)], // rank 5 accepts the 4
        ...Array.from({ length: 7 }, () => [C(0, 6)]),
      ],
    });
    // Any legal move triggers the collection pass over the whole tableau.
    const moved = moveSpiderTableauToTableau(g, 2, 1, 0);
    expect(moved).not.toBeNull();
    // The run on col0 was already complete before the move — but collection only
    // runs inside withHistory, so it should have been collected by `moved`.
    expect(moved!.foundationsCleared).toBe(1);
    expect(moved!.tableau[0]).toEqual([C(1, 4)]);
    expect(moved!.score).toBe(500 + 5);
    expect(spiderProgress(moved!)).toBeCloseTo(1 / 8);
  });

  it("does not collect runs containing face-down cards", () => {
    // 14 cards: a decoy on the bottom, then a K→A run. hidden=2 puts the
    // run's King face-down, so the top-13 window is not fully revealed.
    const run = Array.from({ length: 13 }, (_, i) => C(0, 12 - i));
    const g = emptyState({
      tableau: [
        [C(1, 4), ...run],
        [C(3, 6)],
        [C(2, 7)],
        ...Array.from({ length: 7 }, () => [C(0, 6)]),
      ],
      tableauHidden: [2, 0, 0, ...Array.from({ length: 7 }, () => 0)],
    });
    // Move the 6 onto the 7 elsewhere to trigger the collection pass.
    const moved = moveSpiderTableauToTableau(g, 1, 2, 0);
    expect(moved).not.toBeNull();
    expect(moved!.foundationsCleared).toBe(0);
    expect(moved!.tableau[0].length).toBe(14); // run left in place
  });
});

describe("win / progress / undo / reset", () => {
  it("wins when all 8 runs are cleared", () => {
    const g = emptyState({ foundationsCleared: 8 });
    expect(isSpiderWon(g)).toBe(true);
    expect(spiderProgress(g)).toBe(1);
    const seven = emptyState({ foundationsCleared: 7 });
    expect(isSpiderWon(seven)).toBe(false);
    expect(spiderProgress(seven)).toBeCloseTo(7 / 8);
  });

  it("undo restores tableau, stock and score", () => {
    const g = emptyState({
      tableau: [
        [C(0, 4)],
        [C(1, 5)],
        ...Array.from({ length: 8 }, () => [C(2, 6)]),
      ],
    });
    const next = moveSpiderTableauToTableau(g, 0, 1, 0)!;
    const undone = undoSpiderMove(next)!;
    expect(undone.tableau).toEqual(g.tableau);
    expect(undone.score).toBe(0);
    expect(undone.moves).toBe(0);
    expect(undoSpiderMove(emptyState())).toBeNull();
  });

  it("reset deals the same seed fresh", () => {
    const a = createSpiderGame("easy", 99);
    const b = resetSpiderGame("easy", 99);
    expect(a.tableau).toEqual(b.tableau);
    expect(b.history).toEqual([]);
    expect(b.moves).toBe(0);
  });
});

describe("hint / score / serialize", () => {
  it("suggests a revealing move before a stock deal", () => {
    const g = emptyState({
      stock: Array.from({ length: 50 }, () => C(0, 5)),
      tableau: [
        [C(0, 4), C(0, 3)], // hidden=0 here; make one hidden col
        [C(1, 5)],
        [C(2, 4)],
        ...Array.from({ length: 7 }, () => [C(0, 6)]),
      ],
      tableauHidden: [1, 0, 0, ...Array.from({ length: 7 }, () => 0)],
    });
    // col0 has hidden=1 → card idx1 (C(0,3)) is face-up? hidden counts leading
    // cards; idx0 hidden, idx1 face-up. Move idx1 (3) onto col2's 4 → reveals.
    const hint = suggestSpiderHint(g);
    expect(hint).toEqual({ type: "tableau-tableau", fromCol: 0, toCol: 2, startIdx: 1 });
  });

  it("suggests a stock deal when no moves exist", () => {
    const g = emptyState({
      stock: Array.from({ length: 50 }, () => C(0, 5)),
      tableau: Array.from({ length: 10 }, (_, i) => [C(i % 4, 12)]), // all Kings — nothing builds on K except... K needs target 13? impossible
    });
    const hint = suggestSpiderHint(g);
    expect(hint).toEqual({ type: "deal" });
  });

  it("score clamps negative values at zero", () => {
    const g = emptyState({ score: -50 });
    expect(spiderScore(g)).toBe(0);
    const h = emptyState({ score: 1234 });
    expect(spiderScore(h)).toBe(1234);
  });

  it("serialize/parse round-trips a mid-game state", () => {
    const g = createSpiderGame("medium", 2024);
    const dealt = dealSpiderStock(g)!;
    const moved = moveSpiderTableauToTableau(dealt, 0, 1, dealt.tableauHidden[0]) ?? dealt;
    const data = serializeSpiderGame(moved);
    const back = parseSpiderGame("medium", data);
    expect(back).not.toBeNull();
    expect(back!.tableau).toEqual(moved.tableau);
    expect(back!.stock).toEqual(moved.stock);
    expect(back!.tableauHidden).toEqual(moved.tableauHidden);
    expect(back!.score).toBe(moved.score);
    expect(back!.history.length).toBe(moved.history.length);
    // wrong difficulty rejected
    expect(parseSpiderGame("hard", data)).toBeNull();
    expect(parseSpiderGame("medium", "garbage")).toBeNull();
  });
});
