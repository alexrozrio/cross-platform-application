import { describe, it, expect } from "vitest";
import {
  FREECELL_LEVELS,
  createFreecellGame,
  freecellMaxRun,
  freecellRunStart,
  freecellRunValid,
  canPlaceOnFreecellTableau,
  moveFreecellTableauToTableau,
  moveFreecellTableauToFoundation,
  moveFreecellTableauToFreecell,
  moveFreecellFreecellToTableau,
  moveFreecellFreecellToFoundation,
  moveFreecellFreecellToFreecell,
  moveFreecellFoundationToTableau,
  isFreecellWon,
  freecellProgress,
  undoFreecellMove,
  autoCompleteFreecell,
  suggestFreecellHint,
  freecellScore,
  serializeFreecellGame,
  parseFreecellGame,
  type FreecellGameState,
} from "@/lib/freecell";
import { cardRank, cardSuit } from "@/lib/solitaire";

// card helpers: build a card from suit (0-3) + rank (0-12)
const C = (suit: number, rank: number) => suit * 13 + rank;
const hearts = (rank: number) => C(0, rank);
const diamonds = (rank: number) => C(1, rank);
const clubs = (rank: number) => C(2, rank);
const spades = (rank: number) => C(3, rank);

function baseState(overrides: Partial<FreecellGameState> = {}): FreecellGameState {
  return {
    difficulty: "easy",
    freeCellCount: 4,
    freeCells: [null, null, null, null],
    foundations: [[], [], [], []],
    tableau: [[], [], [], [], [], [], [], []],
    moves: 0,
    score: 0,
    history: [],
    startedAt: Date.now(),
    finishedAt: null,
    won: false,
    ...overrides,
  };
}

describe("createFreecellGame", () => {
  it("deals 52 unique cards across 8 columns (7/7/7/7/6/6/6/6)", () => {
    const g = createFreecellGame("easy", 42);
    expect(g.tableau.map((c) => c.length)).toEqual([7, 7, 7, 7, 6, 6, 6, 6]);
    const all = g.tableau.flat();
    expect(all).toHaveLength(52);
    expect(new Set(all).size).toBe(52);
    expect(g.freeCells).toEqual([null, null, null, null, null, null]);
    expect(g.foundations).toEqual([[], [], [], []]);
  });

  it("is deterministic per seed and differs by difficulty free cells", () => {
    const a = createFreecellGame("easy", 7);
    const b = createFreecellGame("easy", 7);
    expect(a.tableau).toEqual(b.tableau);
    expect(createFreecellGame("medium", 7).freeCells).toHaveLength(5);
    expect(createFreecellGame("hard", 7).freeCells).toHaveLength(4);
    expect(createFreecellGame("expert", 7).freeCells).toHaveLength(3);
  });

  it("exposes level config", () => {
    expect(FREECELL_LEVELS.easy.freeCells).toBe(6);
    expect(FREECELL_LEVELS.expert.freeCells).toBe(3);
    expect(FREECELL_LEVELS.expert.mode).toBe("adult");
  });
});

describe("tableau placement rules", () => {
  it("builds down alternating colors; any card on empty column", () => {
    expect(canPlaceOnFreecellTableau(hearts(5), diamonds(6))).toBe(false); // same color (both red)
    expect(canPlaceOnFreecellTableau(spades(5), hearts(6))).toBe(true); // black on red ok
    expect(canPlaceOnFreecellTableau(spades(5), clubs(6))).toBe(false); // same color no
    expect(canPlaceOnFreecellTableau(spades(5), hearts(4))).toBe(false); // wrong rank
    expect(canPlaceOnFreecellTableau(hearts(0), null)).toBe(true); // ace on empty
    expect(canPlaceOnFreecellTableau(spades(7), null)).toBe(true); // any card on empty column
  });
});

describe("supermove rule", () => {
  it("computes max run from free cells and empty columns", () => {
    const full = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => [n]);
    // 4 free cells, 0 empty cols → (4+1)*1 + 4 = 9
    expect(freecellMaxRun(baseState({ tableau: full }))).toBe(9);
    // 1 empty col → (4+1)*2 + 4 = 14
    expect(freecellMaxRun(baseState({ tableau: [[1], [], [3], [4], [5], [6], [7], [8]] }))).toBe(14);
    // expert: 3 free cells, 0 empty cols → (3+1)*1 + 4 = 8
    expect(freecellMaxRun(baseState({ difficulty: "expert", freeCellCount: 3, freeCells: [null, null, null], tableau: full }))).toBe(8);
  });

  it("rejects runs longer than the supermove limit", () => {
    // All 4 free cells occupied, no empty columns → max run = (0+1)*1 + 4 = 5.
    const state = baseState({
      freeCells: [1, 2, 3, 4],
      tableau: [
        // 6-card valid run: ♣10 ♥9 ♠8 ♦7 ♣6 ♥5 (bottom→top)
        [clubs(10), hearts(9), spades(8), diamonds(7), clubs(6), hearts(5)],
        [hearts(11)], // red J — rank 11 accepts the 10♣ run bottom (opposite color)
        [spades(10)], // black 10 — rank 10 accepts a 9♥ bottom (opposite color)
        [clubs(4)], [clubs(4)], [clubs(4)], [clubs(4)], [clubs(4)],
      ],
    });
    // 6-card run exceeds the limit of 5 → rejected even though col1 fits.
    expect(moveFreecellTableauToTableau(state, 0, 1, 6)).toBeNull();
    // 5-card run is within the limit and fits col2 → allowed.
    const next = moveFreecellTableauToTableau(state, 0, 2, 5);
    expect(next).not.toBeNull();
    expect(next!.tableau[0]).toEqual([clubs(10)]);
    expect(next!.tableau[2]).toEqual([spades(10), hearts(9), spades(8), diamonds(7), clubs(6), hearts(5)]);
  });
});

describe("moves", () => {
  it("moves a tableau run to another column", () => {
    // col0 bottom→top: 10♣, 9♥, 8♠  (9♥ on 10♣ ok, 8♠ on 9♥ ok)
    // col1 top: J♦ → 9♥? no. Put target top = J♠? 9♥ needs target rank 10 opposite color: 10♦ or 10♣.
    const state = baseState({
      tableau: [
        [clubs(10), hearts(9), spades(8)],
        [diamonds(11), clubs(10)], // top = 10♣? bottom→top: J♦ then 10♣ — 10♣ on J♦: rank 9 vs 10? cardRank(10♣)=9, cardRank(J♦)=10 → 9 = 10-1 ✓ colors: clubs black vs diamonds red differ ✓ valid
        [], [], [], [], [], [],
      ],
    });
    // Move top 2 (9♥, 8♠) onto col1 top 10♣ → need rank 9 opposite color: 9♥ is red, 10♣ black ✓
    const next = moveFreecellTableauToTableau(state, 0, 1, 2);
    expect(next).not.toBeNull();
    expect(next!.tableau[0]).toEqual([clubs(10)]);
    expect(next!.tableau[1].slice(-2)).toEqual([hearts(9), spades(8)]);
    expect(next!.moves).toBe(1);
    expect(next!.score).toBe(1);
  });

  it("rejects illegal run length and bad target", () => {
    const state = baseState({
      tableau: [
        [clubs(10), hearts(9), spades(8)],
        [diamonds(11), hearts(9)], // top 9♥ red; moving 9♥? target needs rank10 black — hearts(9) is red on hearts(9)? skip
        [], [], [], [], [], [],
      ],
    });
    // count=4 > pile length 3 → invalid
    expect(moveFreecellTableauToTableau(state, 0, 1, 4)).toBeNull();
    // same column
    expect(moveFreecellTableauToTableau(state, 0, 0, 1)).toBeNull();
  });

  it("moves single card tableau → free cell → foundation", () => {
    const state = baseState({
      tableau: [[hearts(0)], [], [], [], [], [], [], []],
    });
    const toCell = moveFreecellTableauToFreecell(state, 0, 0);
    expect(toCell).not.toBeNull();
    expect(toCell!.freeCells[0]).toBe(hearts(0));
    expect(toCell!.tableau[0]).toEqual([]);
    // occupied cell rejected
    expect(moveFreecellTableauToFreecell(toCell!, 1, 0)).toBeNull();
    const toFound = moveFreecellFreecellToFoundation(toCell!, 0, 0);
    expect(toFound).not.toBeNull();
    expect(toFound!.foundations[0]).toEqual([hearts(0)]);
    expect(toFound!.freeCells[0]).toBeNull();
    expect(toFound!.score).toBe(1 + 10);
  });

  it("free cell → tableau and free cell → free cell", () => {
    const state = baseState({
      freeCells: [spades(7), null, null, null],
      tableau: [[], [hearts(8)], [], [], [], [], [], []],
    });
    const back = moveFreecellFreecellToTableau(state, 0, 1);
    expect(back).not.toBeNull();
    expect(back!.tableau[1]).toEqual([hearts(8), spades(7)]);
    const shuffle = moveFreecellFreecellToFreecell(state, 0, 1);
    expect(shuffle).not.toBeNull();
    expect(shuffle!.freeCells[0]).toBeNull();
    expect(shuffle!.freeCells[1]).toBe(spades(7));
  });

  it("foundation → tableau costs 15", () => {
    const state = baseState({
      foundations: [[hearts(0), hearts(1)], [], [], []],
      tableau: [[spades(2)], [], [], [], [], [], [], []],
    });
    const next = moveFreecellFoundationToTableau(state, 0, 0);
    expect(next).not.toBeNull();
    expect(next!.foundations[0]).toEqual([hearts(0)]);
    expect(next!.tableau[0]).toEqual([spades(2), hearts(1)]);
    expect(next!.score).toBe(-15);
    expect(freecellScore(next!)).toBe(0);
  });

  it("foundation accepts only Ace on empty slot, then same-suit sequence", () => {
    const state = baseState({ foundations: [[], [], [], []] });
    const ace = moveFreecellFreecellToFoundation({ ...state, freeCells: [clubs(0), null, null, null] }, 0, 0);
    expect(ace).not.toBeNull();
    // 2♥ cannot go on empty foundation
    const two = moveFreecellFreecellToFoundation({ ...state, freeCells: [hearts(1), null, null, null] }, 0, 0);
    expect(two).toBeNull();
    // wrong suit on occupied foundation
    const wrong = moveFreecellFreecellToFoundation({ ...ace!, freeCells: [diamonds(1), null, null, null] }, 0, 0);
    expect(wrong).toBeNull();
  });
});

describe("win / progress / undo", () => {
  it("detects win when all 52 cards are on foundations", () => {
    const foundations = [
      Array.from({ length: 13 }, (_, r) => hearts(r)),
      Array.from({ length: 13 }, (_, r) => diamonds(r)),
      Array.from({ length: 13 }, (_, r) => clubs(r)),
      Array.from({ length: 13 }, (_, r) => spades(r)),
    ];
    const g = baseState({ foundations });
    expect(isFreecellWon(g)).toBe(true);
    expect(freecellProgress(g)).toBe(1);
  });

  it("undo restores previous state", () => {
    const state = baseState({ tableau: [[hearts(0)], [], [], [], [], [], [], []] });
    const moved = moveFreecellTableauToFreecell(state, 0, 0)!;
    const undone = undoFreecellMove(moved)!;
    expect(undone.tableau[0]).toEqual([hearts(0)]);
    expect(undone.freeCells[0]).toBeNull();
    expect(undone.moves).toBe(0);
    expect(undone.history).toHaveLength(0);
  });
});

describe("autoComplete + hint", () => {
  it("auto-completes all foundation-ready cards", () => {
    const state = baseState({
      tableau: [
        [hearts(1), hearts(0)], // 2♥ under A♥ — A goes up first, then the 2 follows
        [diamonds(0)],
        [clubs(0)],
        [spades(0)],
        [], [], [], [],
      ],
    });
    const done = autoCompleteFreecell(state);
    expect(done.foundations.flat()).toHaveLength(5);
    expect(done.tableau.every((c) => c.length === 0)).toBe(true);
  });

  it("hint prefers foundation moves", () => {
    const state = baseState({
      freeCells: [hearts(0), null, null, null],
      tableau: [[], [], [], [], [], [], [], []],
    });
    expect(suggestFreecellHint(state)).toEqual({ kind: "freecell-to-foundation", cell: 0, slot: 0 });
  });
});

describe("serialize / parse", () => {
  it("round-trips a mid-game state", () => {
    const g = createFreecellGame("medium", 123);
    const moved = moveFreecellTableauToFreecell(g, 0, 0)!;
    const parsed = parseFreecellGame("medium", serializeFreecellGame(moved));
    expect(parsed).not.toBeNull();
    expect(parsed!.difficulty).toBe("medium");
    expect(parsed!.freeCellCount).toBe(5);
    expect(parsed!.tableau).toEqual(moved.tableau);
    expect(parsed!.freeCells).toEqual(moved.freeCells);
    expect(parsed!.moves).toBe(moved.moves);
  });

  it("rejects wrong difficulty and corrupt card sets", () => {
    const g = createFreecellGame("easy", 5);
    const data = serializeFreecellGame(g);
    expect(parseFreecellGame("hard", data)).toBeNull();
    expect(parseFreecellGame("easy", "!!!")).toBeNull();
    expect(parseFreecellGame("easy", null)).toBeNull();
  });
});
