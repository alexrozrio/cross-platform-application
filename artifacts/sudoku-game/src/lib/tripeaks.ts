// TriPeaks Solitaire engine.
//
// A single 52-card deck: 28 cards form the tableau (all dealt into three
// peaks over a shared 10-card bottom row), 1 card opens the waste, and the
// remaining 23 form the stock. Only the bottom row starts face-up — upper
// cards flip over once both cards covering them are cleared.
//
// Play: move an exposed, face-up tableau card onto the waste when its rank
// is exactly one higher or one lower than the waste top (suits don't
// matter, ranks wrap A↔K). The played card becomes the new waste top, so
// chains like 7-8-9-8-7-6 are possible. When the stock runs out the waste
// is flipped back over as a new stock (a "pass") if passes remain.
// Clear all 28 tableau cards to win. The same seed always produces the
// same deal (daily challenges, duels).
//
// Levels differ by stock passes:
//   easy   — unlimited passes
//   medium — 5 passes
//   hard   — 3 passes
//   expert — 1 pass
//
// Scoring: tableau card played +10 · stock draw +1 · stock recycle −10 ·
// win bonus +700. The in-game score can go negative mid-game; the platform
// score clamps it at 0.

export type TripeaksDifficulty = "easy" | "medium" | "hard" | "expert";

export interface TripeaksLevel {
  id: TripeaksDifficulty;
  label: string;
  maxPasses: number; // -1 = unlimited flips of the stock
  parSeconds: number;
  parMoves: number;
  basePoints: number;
  xp: number;
  gems: number;
  mode: "baby" | "adult";
}

export const TRIPEAKS_LEVELS: Record<TripeaksDifficulty, TripeaksLevel> = {
  easy: { id: "easy", label: "Easy", maxPasses: -1, parSeconds: 600, parMoves: 120, basePoints: 400, xp: 1, gems: 1, mode: "baby" },
  medium: { id: "medium", label: "Medium", maxPasses: 5, parSeconds: 900, parMoves: 150, basePoints: 700, xp: 2, gems: 2, mode: "baby" },
  hard: { id: "hard", label: "Hard", maxPasses: 3, parSeconds: 1200, parMoves: 180, basePoints: 1100, xp: 3, gems: 3, mode: "adult" },
  expert: { id: "expert", label: "Expert", maxPasses: 1, parSeconds: 1500, parMoves: 220, basePoints: 1600, xp: 4, gems: 5, mode: "adult" },
};

export const TRIPEAKS_DIFFICULTIES = Object.keys(TRIPEAKS_LEVELS) as TripeaksDifficulty[];

// Card encoding: 0–51, identical to the other card games — rank = card % 13
// (0 = Ace … 12 = King), suit = floor(card / 13)
// (0 = hearts, 1 = diamonds, 2 = clubs, 3 = spades).
export const SUITS = ["hearts", "diamonds", "clubs", "spades"] as const;
export const SUIT_SYMBOLS = ["♥", "♦", "♣", "♠"] as const;
export const RANK_LABELS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"] as const;

export function cardRank(card: number): number {
  return card % 13;
}

export function cardSuit(card: number): number {
  return Math.floor(card / 13);
}

export function cardLabel(card: number): string {
  return `${RANK_LABELS[cardRank(card)]}${SUIT_SYMBOLS[cardSuit(card)]}`;
}

/** Hearts and diamonds are red; clubs and spades are black. */
export function isRedCard(card: number): boolean {
  const suit = cardSuit(card);
  return suit === 0 || suit === 1;
}

/** Tableau layout: 10 bottom cards + 9 base + 6 middle + 3 tips = 28.
 *  Stock holds 23 cards; 1 card opens the waste. */
export const TRIPEAKS_TABLEAU = 28;
export const TRIPEAKS_STOCK = 23;

/**
 * Covering pairs: each upper tableau card is covered by the two cards
 * below it that must be cleared before it flips face-up and becomes
 * playable.
 *
 * Indices 0–9   bottom row (face-up from the start)
 * Indices 10–18 peak bases, three per peak, each straddling two bottom cards
 * Indices 19–24 peak middles, two per peak
 * Indices 25–27 peak tips
 *
 * Adjacent peaks share one bottom card at each valley (bottom 3 and 6).
 */
export const TRIPEAKS_COVERS: Readonly<Record<number, readonly [number, number]>> = {
  10: [0, 1], 11: [1, 2], 12: [2, 3],
  13: [3, 4], 14: [4, 5], 15: [5, 6],
  16: [6, 7], 17: [7, 8], 18: [8, 9],
  19: [10, 11], 20: [11, 12],
  21: [13, 14], 22: [14, 15],
  23: [16, 17], 24: [17, 18],
  25: [19, 20], 26: [21, 22], 27: [23, 24],
};

/** Display rows, top → bottom: card indices with x-offsets in card-widths.
 *  The tableau spans 10 card slots; peaks sit at x ≈ 1.5 / 4.5 / 7.5. */
export const TRIPEAKS_ROWS: ReadonlyArray<{ cards: readonly number[]; xs: readonly number[] }> = [
  { cards: [25, 26, 27], xs: [1.5, 4.5, 7.5] },
  { cards: [19, 20, 21, 22, 23, 24], xs: [1, 2, 4, 5, 7, 8] },
  { cards: [10, 11, 12, 13, 14, 15, 16, 17, 18], xs: [0.5, 1.5, 2.5, 3.5, 4.5, 5.5, 6.5, 7.5, 8.5] },
  { cards: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], xs: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] },
];

export interface TripeaksSnapshot {
  stock: number[];
  waste: number[];
  tableau: (number | null)[];
  passesUsed: number;
  passesLeft: number;
  score: number;
}

export interface TripeaksGameState {
  difficulty: TripeaksDifficulty;
  /** Stock cards, face-down. Top of stock = last element. */
  stock: number[];
  /** Waste cards, face-up. Top of waste = last element; it holds every card
   *  played from the tableau plus every card drawn from the stock. */
  waste: number[];
  /** 28 tableau cards; null once cleared onto the waste. */
  tableau: (number | null)[];
  passesUsed: number;
  passesLeft: number; // -1 = unlimited
  moves: number;
  score: number;
  history: TripeaksSnapshot[];
  startedAt: number;
  finishedAt: number | null;
  won: boolean;
}

const WIN_BONUS = 700;
const CARD_POINTS = 10;
const RECYCLE_PENALTY = 10;
const MOVE_POINTS = 1;

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Fisher–Yates shuffle of a fresh 52-card deck. */
export function shuffledDeck(seed: number): number[] {
  const deck = Array.from({ length: 52 }, (_, i) => i);
  const rand = mulberry32(seed >>> 0);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

/** Deal a new game: first 28 shuffled cards form the tableau, the next opens
 *  the waste, and the remaining 23 form the stock. */
export function createTripeaksGame(difficulty: TripeaksDifficulty, seed: number): TripeaksGameState {
  const level = TRIPEAKS_LEVELS[difficulty];
  const deck = shuffledDeck(seed);
  return {
    difficulty,
    stock: deck.slice(TRIPEAKS_TABLEAU + 1),
    waste: [deck[TRIPEAKS_TABLEAU]],
    tableau: deck.slice(0, TRIPEAKS_TABLEAU),
    passesUsed: 0,
    passesLeft: level.maxPasses,
    moves: 0,
    score: 0,
    history: [],
    startedAt: Date.now(),
    finishedAt: null,
    won: false,
  };
}

function withHistory(state: TripeaksGameState, patch: Partial<TripeaksGameState>): TripeaksGameState {
  const snapshot: TripeaksSnapshot = {
    stock: [...state.stock],
    waste: [...state.waste],
    tableau: [...state.tableau],
    passesUsed: state.passesUsed,
    passesLeft: state.passesLeft,
    score: state.score,
  };
  const next: TripeaksGameState = {
    ...state,
    ...patch,
    moves: state.moves + 1,
    history: [...state.history, snapshot],
    won: isTripeaksWon({ ...state, ...patch } as TripeaksGameState),
  };
  if (next.won && next.finishedAt === null) next.finishedAt = Date.now();
  return next;
}

/** Both cards covering this tableau card have been cleared. */
function coversCleared(state: TripeaksGameState, index: number): boolean {
  const covers = TRIPEAKS_COVERS[index];
  if (!covers) return true; // bottom row is never covered
  return state.tableau[covers[0]] === null && state.tableau[covers[1]] === null;
}

/** A tableau card is playable once it is face-up — i.e. both covering cards
 *  are gone — and it hasn't been cleared itself. */
export function tripeaksExposed(state: TripeaksGameState, index: number): boolean {
  return state.tableau[index] !== null && coversCleared(state, index);
}

/** Indices of all exposed, un-cleared tableau cards. */
export function exposedTripeaksCards(state: TripeaksGameState): number[] {
  const out: number[] = [];
  for (let i = 0; i < TRIPEAKS_TABLEAU; i++) {
    if (tripeaksExposed(state, i)) out.push(i);
  }
  return out;
}

/** Rank for matching: Ace=0 … King=12. */
export function tripeaksRank(card: number): number {
  return cardRank(card);
}

/** Two ranks are adjacent when they differ by exactly one, wrapping A↔K. */
export function tripeaksRanksAdjacent(a: number, b: number): boolean {
  const diff = Math.abs(a - b) % 13;
  return diff === 1 || diff === 12;
}

/** A tableau card can be played onto the waste top when their ranks are
 *  adjacent (±1, wrapping). */
export function tripeaksCanPlay(card: number, wasteTopCard: number): boolean {
  return tripeaksRanksAdjacent(tripeaksRank(card), tripeaksRank(wasteTopCard));
}

/** Draw one card stock → waste. */
export function drawTripeaksStock(state: TripeaksGameState): TripeaksGameState | null {
  if (state.won || state.stock.length === 0) return null;
  const card = state.stock[state.stock.length - 1];
  return withHistory(state, {
    stock: state.stock.slice(0, -1),
    waste: [...state.waste, card],
    score: state.score + MOVE_POINTS,
  });
}

/** Flip the waste pile back into the stock (order reverses, no shuffle). */
export function recycleTripeaksWaste(state: TripeaksGameState): TripeaksGameState | null {
  if (state.won || state.stock.length > 0 || state.waste.length === 0) return null;
  if (state.passesLeft === 0) return null;
  const passesLeft = state.passesLeft === -1 ? -1 : state.passesLeft - 1;
  return withHistory(state, {
    stock: [...state.waste].reverse(),
    waste: [],
    passesUsed: state.passesUsed + 1,
    passesLeft,
    score: state.score - RECYCLE_PENALTY,
  });
}

/** Play an exposed tableau card onto the waste pile. */
export function playTripeaksCard(state: TripeaksGameState, index: number): TripeaksGameState | null {
  if (state.won || state.waste.length === 0) return null;
  if (index < 0 || index >= TRIPEAKS_TABLEAU) return null;
  const card = state.tableau[index];
  if (card === null || !tripeaksExposed(state, index)) return null;
  const wasteCard = state.waste[state.waste.length - 1];
  if (!tripeaksCanPlay(card, wasteCard)) return null;
  const tableau = [...state.tableau];
  tableau[index] = null;
  return withHistory(state, {
    tableau,
    waste: [...state.waste, card],
    score: state.score + CARD_POINTS,
  });
}

/** Can the stock be drawn from right now? */
export function canDrawTripeaks(state: TripeaksGameState): boolean {
  return !state.won && state.stock.length > 0;
}

/** Can the waste be recycled into the stock right now? */
export function canRecycleTripeaks(state: TripeaksGameState): boolean {
  return !state.won && state.stock.length === 0 && state.waste.length > 0 && state.passesLeft !== 0;
}

/** Waste top card index helper — null when waste is empty. */
export function wasteTop(state: TripeaksGameState): number | null {
  return state.waste.length > 0 ? state.waste[state.waste.length - 1] : null;
}

export function isTripeaksWon(state: TripeaksGameState): boolean {
  return state.tableau.every((card) => card === null);
}

/** Fraction of the 28 tableau cards cleared (0–1). */
export function tripeaksProgress(state: TripeaksGameState): number {
  return state.tableau.filter((card) => card === null).length / TRIPEAKS_TABLEAU;
}

export function undoTripeaksMove(state: TripeaksGameState): TripeaksGameState | null {
  if (state.history.length === 0) return null;
  const prev = state.history[state.history.length - 1];
  return {
    ...state,
    stock: prev.stock,
    waste: prev.waste,
    tableau: prev.tableau,
    passesUsed: prev.passesUsed,
    passesLeft: prev.passesLeft,
    score: prev.score,
    moves: Math.max(0, state.moves - 1),
    history: state.history.slice(0, -1),
    won: false,
    finishedAt: null,
  };
}

/** Restart from the initial deal (keeps seed/difficulty, clears history). */
export function resetTripeaksGame(difficulty: TripeaksDifficulty, seed: number): TripeaksGameState {
  return createTripeaksGame(difficulty, seed);
}

export type TripeaksHint =
  | { type: "draw" }
  | { type: "recycle" }
  | { type: "play"; index: number };

/**
 * Suggest a move: prefer tableau plays onto the waste top, then drawing
 * from the stock, then recycling. Returns null when the game is won or
 * completely stuck.
 */
export function suggestTripeaksHint(state: TripeaksGameState): TripeaksHint | null {
  if (state.won) return null;
  const top = wasteTop(state);
  if (top !== null) {
    for (const i of exposedTripeaksCards(state)) {
      const card = state.tableau[i];
      if (card !== null && tripeaksCanPlay(card, top)) {
        return { type: "play", index: i };
      }
    }
  }
  if (canDrawTripeaks(state)) return { type: "draw" };
  if (canRecycleTripeaks(state)) return { type: "recycle" };
  return null;
}

/**
 * Auto-complete: greedily play every available tableau→waste move, drawing
 * and recycling the stock as needed, until stuck or won. Returns the state
 * unchanged when nothing can be done.
 */
export function autoCompleteTripeaks(state: TripeaksGameState): TripeaksGameState {
  let current = state;
  // Safety bound: at most ~4000 actions (draws + recycles + 28 plays).
  for (let steps = 0; steps < 4000 && !current.won; steps++) {
    const top = wasteTop(current);
    if (top !== null) {
      const match = exposedTripeaksCards(current).find((i) => {
        const card = current.tableau[i];
        return card !== null && tripeaksCanPlay(card, top);
      });
      if (match !== undefined) {
        const next = playTripeaksCard(current, match);
        if (next) { current = next; continue; }
      }
    }
    const drawn = drawTripeaksStock(current);
    if (drawn) { current = drawn; continue; }
    const recycled = recycleTripeaksWaste(current);
    if (recycled) { current = recycled; continue; }
    break;
  }
  return current;
}

/**
 * Platform score: the TriPeaks score clamped at 0. Used for
 * leaderboards/challenges where a completed game (win or give-up) is recorded.
 */
export function tripeaksScore(state: TripeaksGameState): number {
  return Math.max(0, state.score);
}

export function serializeTripeaksGame(state: TripeaksGameState): string {
  const payload = {
    d: state.difficulty,
    st: state.stock,
    w: state.waste,
    t: state.tableau,
    pu: state.passesUsed,
    pl: state.passesLeft,
    m: state.moves,
    s: state.score,
    h: state.history,
  };
  return btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
}

export function parseTripeaksGame(difficulty: TripeaksDifficulty, data: string | null): TripeaksGameState | null {
  if (!data) return null;
  try {
    const decoded = decodeURIComponent(escape(atob(data)));
    const saved = JSON.parse(decoded) as {
      d?: string; st?: number[]; w?: number[]; t?: (number | null)[];
      pu?: number; pl?: number; m?: number; s?: number; h?: TripeaksSnapshot[];
    };
    if (saved.d !== difficulty) return null;
    const level = TRIPEAKS_LEVELS[difficulty];
    const intArr = (input: unknown, len?: number): number[] | null =>
      Array.isArray(input)
      && (len === undefined || input.length === len)
      && input.every((v) => Number.isInteger(v) && v >= 0 && v < 52)
        ? [...input] : null;
    const stock = intArr(saved.st);
    const waste = intArr(saved.w);
    const tableau = Array.isArray(saved.t) && saved.t.length === TRIPEAKS_TABLEAU
      && saved.t.every((v) => v === null || (Number.isInteger(v) && v >= 0 && v < 52))
      ? [...saved.t] as (number | null)[] : null;
    if (!stock || !waste || !tableau) return null;
    // Multiset check: every card exactly once across live tableau + waste + stock.
    const counts = new Array(52).fill(0);
    for (const c of [...tableau.filter((v): v is number => v !== null), ...stock, ...waste]) counts[c] += 1;
    if (counts.some((n) => n !== 1)) return null;
    const passesUsed = Number.isInteger(saved.pu) && (saved.pu as number) >= 0 ? (saved.pu as number) : 0;
    const passesLeft = Number.isInteger(saved.pl) ? (saved.pl as number) : level.maxPasses;
    const moves = Number.isInteger(saved.m) && (saved.m as number) >= 0 ? (saved.m as number) : 0;
    const score = Number.isInteger(saved.s) ? (saved.s as number) : 0;
    const history: TripeaksSnapshot[] = Array.isArray(saved.h)
      ? saved.h.filter((snap): snap is TripeaksSnapshot =>
          snap && Array.isArray(snap.stock) && Array.isArray(snap.waste)
          && Array.isArray(snap.tableau) && snap.tableau.length === TRIPEAKS_TABLEAU
          && typeof snap.passesUsed === "number" && typeof snap.passesLeft === "number"
          && typeof snap.score === "number")
      : [];
    const state: TripeaksGameState = {
      difficulty,
      stock,
      waste,
      tableau,
      passesUsed,
      passesLeft: Number.isInteger(passesLeft) ? passesLeft : level.maxPasses,
      moves,
      score,
      history,
      startedAt: Date.now(),
      finishedAt: null,
      won: false,
    };
    state.won = isTripeaksWon(state);
    if (state.won) state.finishedAt = Date.now();
    return state;
  } catch {
    return null;
  }
}
