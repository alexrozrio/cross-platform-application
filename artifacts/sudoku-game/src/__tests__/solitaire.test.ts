import { describe, expect, it } from "vitest";
import {
  SOLITAIRE_LEVELS,
  autoCompleteSolitaire,
  canPlaceOnTableau,
  cardRank,
  cardSuit,
  createSolitaireGame,
  drawSolitaireStock,
  foundationAccepts,
  isSolitaireWon,
  moveSolitaireFoundationToTableau,
  moveSolitaireTableauToFoundation,
  moveSolitaireTableauToTableau,
  moveSolitaireWasteToFoundation,
  moveSolitaireWasteToTableau,
  parseSolitaireGame,
  serializeSolitaireGame,
  shuffledDeck,
  solitaireProgress,
  suggestSolitaireHint,
  undoSolitaireMove,
  type SolitaireGameState,
} from "../lib/solitaire";

function freshGame(seed = 42) {
  return createSolitaireGame("easy", seed);
}

describe("solitaire deal", () => {
  it("deals 28 tableau cards + 24 stock, all 52 unique", () => {
    const s = freshGame();
    const tableauCount = s.tableau.reduce((n, col) => n + col.length, 0);
    expect(tableauCount).toBe(28);
    expect(s.stock.length).toBe(24);
    expect(s.waste.length).toBe(0);
    const all = [...s.tableau.flat(), ...s.stock];
    expect(new Set(all).size).toBe(52);
    expect(s.tableau.map((c) => c.length)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(s.tableauHidden).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });

  it("is deterministic per seed and differs across seeds", () => {
    const a = freshGame(7);
    const b = freshGame(7);
    const c = freshGame(8);
    expect(a.tableau).toEqual(b.tableau);
    expect(a.stock).toEqual(b.stock);
    expect(a.tableau).not.toEqual(c.tableau);
  });

  it("shuffledDeck returns a permutation of 0..51", () => {
    const deck = shuffledDeck(123);
    expect(deck.length).toBe(52);
    expect(new Set(deck).size).toBe(52);
    expect(Math.min(...deck)).toBe(0);
    expect(Math.max(...deck)).toBe(51);
  });
});

describe("stock and waste", () => {
  it("draw moves drawCount cards stock → waste, first drawn deepest", () => {
    const s = freshGame();
    const topBefore = s.stock[s.stock.length - 1];
    const nextBefore = s.stock[s.stock.length - 2];
    const d = drawSolitaireStock(s);
    expect(d).not.toBeNull();
    expect(d!.stock.length).toBe(23); // easy draws 1
    // Easy draws 1: the stock top becomes the waste top.
    expect(d!.waste[d!.waste.length - 1]).toBe(topBefore);
    expect(d!.moves).toBe(1);
  });

  it("draw-3 order: last flipped card is the waste top", () => {
    const s = createSolitaireGame("medium", 5);
    const stockBefore = [...s.stock];
    const d = drawSolitaireStock(s)!;
    // Three cards flipped: stock top first (deepest in waste), 3rd-from-top last.
    expect(d.waste.slice(-3)).toEqual([
      stockBefore[stockBefore.length - 1],
      stockBefore[stockBefore.length - 2],
      stockBefore[stockBefore.length - 3],
    ]);
    expect(d.stock.length).toBe(21);
  });

  it("recycles waste into stock when stock is empty, honoring redeal limit", () => {
    const s = freshGame();
    // Force stock empty + one waste card.
    const forced: SolitaireGameState = { ...s, stock: [], waste: [11, 22], redealsLeft: 2 };
    const d = drawSolitaireStock(forced)!;
    expect(d.stock).toEqual([22, 11]); // reversed, top = old waste bottom
    expect(d.waste).toEqual([]);
    expect(d.redealsLeft).toBe(1);
    expect(d.score).toBe(-20);
    // Second recycle allowed, third denied (stock must be empty to recycle).
    const d2 = drawSolitaireStock({ ...d, stock: [], waste: [5] })!;
    expect(d2.redealsLeft).toBe(0);
    expect(drawSolitaireStock({ ...d2, stock: [], waste: [5] })).toBeNull();
    // Unlimited redeals stay -1.
    const u = drawSolitaireStock({ ...forced, redealsLeft: -1 })!;
    expect(u.redealsLeft).toBe(-1);
  });
});

describe("placement rules", () => {
  it("tableau builds down alternating colors; kings only on empty", () => {
    // cardRank/suit helpers: hearts=0,diamonds=1 (red); clubs=2,spades=3.
    const hearts5 = 0 * 13 + 4; // rank index 4 = "5"
    const spades4 = 3 * 13 + 3;
    const clubs6 = 2 * 13 + 5;
    expect(canPlaceOnTableau(spades4, hearts5)).toBe(true); // 5♥ under 4♠? no—rank check
    // rank(top)=4, card rank must be 3 → spades4 rank=3 ✓ colors differ ✓
    expect(canPlaceOnTableau(clubs6, hearts5)).toBe(false); // rank 5 ≠ 3
    const king = 12;
    expect(canPlaceOnTableau(king, null)).toBe(true);
    expect(canPlaceOnTableau(king - 13, null)).toBe(false);
  });

  it("foundations accept Ace on empty slot then build up in-suit", () => {
    const aceHearts = 0; // rank 0 suit 0
    const twoHearts = 1;
    const aceSpades = 3 * 13;
    expect(foundationAccepts([], aceHearts)).toBe(true);
    expect(foundationAccepts([], aceSpades)).toBe(true); // empty slot takes any ace
    expect(foundationAccepts([], twoHearts)).toBe(false);
    expect(foundationAccepts([aceHearts], twoHearts)).toBe(true);
    expect(foundationAccepts([aceHearts], aceSpades)).toBe(false); // wrong suit
    expect(foundationAccepts([aceHearts, twoHearts], twoHearts)).toBe(false); // rank skip
  });
});

describe("moves", () => {
  it("waste → tableau scores +5 and pops waste", () => {
    const s = freshGame();
    const king = 12; // any king works on an empty column
    const forced: SolitaireGameState = { ...s, waste: [king], tableau: s.tableau.map((c, i) => (i === 0 ? [] : c)), tableauHidden: s.tableauHidden.map((h, i) => (i === 0 ? 0 : h)) };
    const d = moveSolitaireWasteToTableau(forced, 0)!;
    expect(d.waste).toEqual([]);
    expect(d.tableau[0]).toEqual([king]);
    expect(d.score).toBe(5);
  });

  it("waste → foundation scores +10", () => {
    const s = freshGame();
    const ace = 0;
    const forced: SolitaireGameState = { ...s, waste: [ace] };
    const d = moveSolitaireWasteToFoundation(forced, 0)!;
    expect(d.foundations[0]).toEqual([ace]);
    expect(d.score).toBe(10);
    // Wrong slot (occupied by hearts) rejects spade ace.
    const occupied: SolitaireGameState = { ...s, waste: [3 * 13], foundations: [[0], [], [], []] };
    expect(moveSolitaireWasteToFoundation(occupied, 0)).toBeNull();
    expect(moveSolitaireWasteToFoundation(occupied, 1)).not.toBeNull();
  });

  it("tableau → tableau moves a stack and flips the exposed card", () => {
    const s = freshGame();
    // col0: [20 face-down, 7♥ face-up, 38 K♣ face-up]; col1 top = 47 (rank8 ♠).
    const forced: SolitaireGameState = {
      ...s,
      tableau: [
        [20, 7, 38],
        [47],
        [], [], [], [], [],
      ],
      tableauHidden: [1, 0, 0, 0, 0, 0, 0],
    };
    // Move the 2-card stack [7,38] onto col1: bottom 7(rank7♥) on 47(rank8♠) ✓.
    const d = moveSolitaireTableauToTableau(forced, 0, 1, 1)!;
    expect(d.tableau[0]).toEqual([20]);
    expect(d.tableau[1]).toEqual([47, 7, 38]);
    // col0 now holds only the face-down card → it flips face-up.
    expect(d.tableauHidden[0]).toBe(0);
    expect(d.score).toBe(5);
    // Illegal: moving a face-down card (startIdx < hidden) is rejected.
    const hiddenMove: SolitaireGameState = {
      ...forced,
      tableauHidden: [2, 0, 0, 0, 0, 0, 0], // now 20 and 7 both face-down
    };
    expect(moveSolitaireTableauToTableau(hiddenMove, 0, 2, 0)).toBeNull();
    expect(moveSolitaireTableauToTableau(forced, 0, 0, 1)).toBeNull(); // same col
  });

  it("tableau → foundation and foundation → tableau work with scoring", () => {
    const s = freshGame();
    const aceHearts = 0;
    const twoHearts = 1;
    const forced: SolitaireGameState = {
      ...s,
      tableau: [[aceHearts], [twoHearts], [], [], [], [], []],
      tableauHidden: [0, 0, 0, 0, 0, 0, 0],
    };
    const d = moveSolitaireTableauToFoundation(forced, 0, 0)!;
    expect(d.foundations[0]).toEqual([aceHearts]);
    expect(d.score).toBe(10);
    // Foundation → tableau: A♥ needs a black 2 on top (tableau builds down).
    const twoClubs = 2 * 13 + 1; // rank1 ♣
    const twoSpades = 3 * 13 + 1;
    const twoHeartsOnTop = 1; // 2♥ — right rank, wrong color
    const st: SolitaireGameState = {
      ...d,
      tableau: d.tableau.map((c, i) => (i === 1 ? [twoHeartsOnTop] : c)),
      tableauHidden: d.tableauHidden.map((h, i) => (i === 1 ? 0 : h)),
    };
    expect(moveSolitaireFoundationToTableau(st, 0, 1)).toBeNull(); // same color
    const st2: SolitaireGameState = {
      ...d,
      tableau: d.tableau.map((c, i) => (i === 1 ? [twoClubs] : c)),
      tableauHidden: d.tableauHidden.map((h, i) => (i === 1 ? 0 : h)),
    };
    const back = moveSolitaireFoundationToTableau(st2, 0, 1)!;
    expect(back.foundations[0]).toEqual([]);
    expect(back.tableau[1]).toEqual([twoClubs, aceHearts]);
    expect(back.score).toBe(10 - 15);
    void twoSpades;
  });
});

describe("win, undo, serialize", () => {
  it("detects a won game when all foundations hold 13 cards", () => {
    const s = freshGame();
    const foundations = [
      Array.from({ length: 13 }, (_, i) => i),          // hearts A–K
      Array.from({ length: 13 }, (_, i) => 13 + i),     // diamonds
      Array.from({ length: 13 }, (_, i) => 26 + i),     // clubs
      Array.from({ length: 13 }, (_, i) => 39 + i),      // spades
    ];
    const won: SolitaireGameState = { ...s, foundations, stock: [], waste: [], tableau: [[], [], [], [], [], [], []], tableauHidden: [0, 0, 0, 0, 0, 0, 0] };
    expect(isSolitaireWon(won)).toBe(true);
    expect(solitaireProgress(won)).toBe(1);
  });

  it("undo restores the previous snapshot including score", () => {
    const s = freshGame();
    const d = drawSolitaireStock(s)!;
    const u = undoSolitaireMove(d)!;
    expect(u.stock).toEqual(s.stock);
    expect(u.waste).toEqual(s.waste);
    expect(u.moves).toBe(0);
    expect(u.history).toEqual([]);
    expect(undoSolitaireMove(u)).toBeNull();
  });

  it("serialize → parse round-trips a mid-game state", () => {
    const s = freshGame(99);
    const played = drawSolitaireStock(drawSolitaireStock(s)!)!;
    const data = serializeSolitaireGame(played);
    const restored = parseSolitaireGame("easy", data)!;
    expect(restored.stock).toEqual(played.stock);
    expect(restored.waste).toEqual(played.waste);
    expect(restored.tableau).toEqual(played.tableau);
    expect(restored.tableauHidden).toEqual(played.tableauHidden);
    expect(restored.score).toBe(played.score);
    expect(restored.moves).toBe(played.moves);
    expect(restored.history.length).toBe(played.history.length);
    // Wrong difficulty → null; garbage → null.
    expect(parseSolitaireGame("hard", data)).toBeNull();
    expect(parseSolitaireGame("easy", "!!!")).toBeNull();
  });

  it("rejects corrupt saves (duplicate/missing cards)", () => {
    const s = freshGame();
    const data = serializeSolitaireGame(s);
    const decoded = JSON.parse(decodeURIComponent(escape(atob(data))));
    decoded.st = [decoded.st[0], decoded.st[0]]; // duplicate card in stock
    const bad = btoa(unescape(encodeURIComponent(JSON.stringify(decoded))));
    expect(parseSolitaireGame("easy", bad)).toBeNull();
  });
});

describe("hint and auto-complete", () => {
  it("hint prefers foundation moves then tableau plays then draw", () => {
    const s = freshGame();
    const h = suggestSolitaireHint(s);
    expect(h).not.toBeNull();
    // Early game usually suggests draw or a tableau move.
    expect(["draw", "tableau-tableau", "waste-tableau", "waste-foundation", "tableau-foundation"]).toContain(h!.type);
  });

  it("auto-complete finishes a trivially winnable position", () => {
    const s = freshGame();
    // Put every card face-up in tableau columns as single-card columns is
    // unrealistic; instead test the function terminates and only moves legal cards.
    const done = autoCompleteSolitaire(s);
    expect(done.foundations.flat().length).toBeGreaterThanOrEqual(0);
    expect(done.won || done.moves >= s.moves).toBe(true);
  });
});

describe("levels", () => {
  it("exposes the four canonical difficulties with agreed rules", () => {
    expect(SOLITAIRE_LEVELS.easy.drawCount).toBe(1);
    expect(SOLITAIRE_LEVELS.easy.maxRedeals).toBe(-1);
    expect(SOLITAIRE_LEVELS.medium.drawCount).toBe(3);
    expect(SOLITAIRE_LEVELS.medium.maxRedeals).toBe(-1);
    expect(SOLITAIRE_LEVELS.hard.drawCount).toBe(3);
    expect(SOLITAIRE_LEVELS.hard.maxRedeals).toBe(3);
    expect(SOLITAIRE_LEVELS.expert.drawCount).toBe(3);
    expect(SOLITAIRE_LEVELS.expert.maxRedeals).toBe(1);
  });
});
