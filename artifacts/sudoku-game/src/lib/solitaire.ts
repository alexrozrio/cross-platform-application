// Classic Klondike Solitaire engine.
//
// A 52-card deck is shuffled with a seeded RNG and dealt: 7 tableau columns
// (column i gets i+1 cards, only the top card face-up) and a 24-card stock.
// The player draws from the stock to the waste, builds tableau piles down in
// alternating colors, and moves cards up to the four foundations (Ace → King
// per suit). The same seed always produces the same deal (daily challenges,
// duels).
//
// Levels differ by draw count and redeal allowance:
//   easy   — draw 1, unlimited redeals
//   medium — draw 3, unlimited redeals
//   hard   — draw 3, 3 redeals
//   expert — draw 3, 1 redeal
//
// Scoring follows classic Klondike rules:
//   waste → tableau 5 · waste → foundation 10 · tableau → tableau 5 ·
//   tableau → foundation 10 · foundation → tableau −15 · stock redeal −20 ·
//   win bonus +700. The in-game score can go negative mid-game; the platform
//   score clamps it at 0.

export type SolitaireDifficulty = "easy" | "medium" | "hard" | "expert";

export interface SolitaireLevel {
  id: SolitaireDifficulty;
  label: string;
  drawCount: number; // cards moved stock → waste per draw
  maxRedeals: number; // -1 = unlimited passes through the deck
  parSeconds: number;
  parMoves: number;
  basePoints: number;
  xp: number;
  gems: number;
  mode: "baby" | "adult";
}

export const SOLITAIRE_LEVELS: Record<SolitaireDifficulty, SolitaireLevel> = {
  easy: { id: "easy", label: "Easy", drawCount: 1, maxRedeals: -1, parSeconds: 600, parMoves: 120, basePoints: 400, xp: 1, gems: 1, mode: "baby" },
  medium: { id: "medium", label: "Medium", drawCount: 3, maxRedeals: -1, parSeconds: 900, parMoves: 200, basePoints: 700, xp: 2, gems: 2, mode: "baby" },
  hard: { id: "hard", label: "Hard", drawCount: 3, maxRedeals: 3, parSeconds: 1200, parMoves: 300, basePoints: 1100, xp: 3, gems: 3, mode: "adult" },
  expert: { id: "expert", label: "Expert", drawCount: 3, maxRedeals: 1, parSeconds: 1500, parMoves: 400, basePoints: 1600, xp: 4, gems: 5, mode: "adult" },
};

export const SOLITAIRE_DIFFICULTIES = Object.keys(SOLITAIRE_LEVELS) as SolitaireDifficulty[];

// Card encoding: 0–51. rank = card % 13 (0 = Ace … 12 = King),
// suit = floor(card / 13) (0 = hearts, 1 = diamonds, 2 = clubs, 3 = spades).
export const SUITS = ["hearts", "diamonds", "clubs", "spades"] as const;
export const SUIT_SYMBOLS = ["♥", "♦", "♣", "♠"] as const;
export const RANK_LABELS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"] as const;

export function cardRank(card: number): number {
  return card % 13;
}

export function cardSuit(card: number): number {
  return Math.floor(card / 13);
}

export function isRedCard(card: number): boolean {
  return cardSuit(card) <= 1;
}

export function cardLabel(card: number): string {
  return `${RANK_LABELS[cardRank(card)]}${SUIT_SYMBOLS[cardSuit(card)]}`;
}

export interface SolitaireGameState {
  difficulty: SolitaireDifficulty;
  drawCount: number;
  /** Stock cards, face-down. Top of stock = last element. */
  stock: number[];
  /** Waste cards, face-up. Top of waste = last element. */
  waste: number[];
  /** Four foundations (one per suit), each Ace → King. Top = last element. */
  foundations: number[][];
  /** Seven tableau columns, bottom → top. */
  tableau: number[][];
  /** Per column, how many leading cards are still face-down. */
  tableauHidden: number[];
  redealsLeft: number; // -1 = unlimited
  moves: number;
  score: number;
  history: SolitaireSnapshot[];
  startedAt: number;
  finishedAt: number | null;
  won: boolean;
}

export interface SolitaireSnapshot {
  stock: number[];
  waste: number[];
  foundations: number[][];
  tableau: number[][];
  tableauHidden: number[];
  redealsLeft: number;
  score: number;
}

const WIN_BONUS = 700;
const REDEAL_PENALTY = 20;
const FOUNDATION_TO_TABLEAU_PENALTY = 15;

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

/** Deal a new game: tableau columns 1–7 cards (top face-up), rest to stock. */
export function createSolitaireGame(difficulty: SolitaireDifficulty, seed: number): SolitaireGameState {
  const level = SOLITAIRE_LEVELS[difficulty];
  const deck = shuffledDeck(seed);
  const tableau: number[][] = [];
  const tableauHidden: number[] = [];
  let idx = 0;
  for (let col = 0; col < 7; col++) {
    const count = col + 1;
    tableau.push(deck.slice(idx, idx + count));
    tableauHidden.push(count - 1); // all but the top card face-down
    idx += count;
  }
  return {
    difficulty,
    drawCount: level.drawCount,
    stock: deck.slice(idx),
    waste: [],
    foundations: [[], [], [], []],
    tableau,
    tableauHidden,
    redealsLeft: level.maxRedeals,
    moves: 0,
    score: 0,
    history: [],
    startedAt: Date.now(),
    finishedAt: null,
    won: false,
  };
}

function snapshot(state: SolitaireGameState): SolitaireSnapshot {
  return {
    stock: [...state.stock],
    waste: [...state.waste],
    foundations: state.foundations.map((f) => [...f]),
    tableau: state.tableau.map((col) => [...col]),
    tableauHidden: [...state.tableauHidden],
    redealsLeft: state.redealsLeft,
    score: state.score,
  };
}

function withHistory(state: SolitaireGameState, patch: Partial<SolitaireGameState>): SolitaireGameState {
  const next: SolitaireGameState = {
    ...state,
    ...patch,
    moves: state.moves + 1,
    history: [...state.history, snapshot(state)],
  };
  if (isSolitaireWon(next)) {
    next.won = true;
    next.finishedAt = Date.now();
    next.score += WIN_BONUS;
  }
  return next;
}

/** Top card of a tableau column, or null when empty. */
export function tableauTop(state: SolitaireGameState, col: number): number | null {
  const pile = state.tableau[col];
  return pile.length ? pile[pile.length - 1] : null;
}

/** True when every card in the column is face-up. */
export function tableauRevealed(state: SolitaireGameState, col: number): boolean {
  return state.tableauHidden[col] === 0;
}

/** Index of the first face-up card in a column (cards below are face-down). */
export function tableauFaceUpStart(state: SolitaireGameState, col: number): number {
  return state.tableauHidden[col];
}

/** Can `card` be placed on a tableau column? Kings only on empty columns. */
export function canPlaceOnTableau(card: number, targetTop: number | null): boolean {
  if (targetTop === null) return cardRank(card) === 12;
  return cardRank(targetTop) === cardRank(card) + 1 && isRedCard(card) !== isRedCard(targetTop);
}

/**
 * Can `card` go on foundation slot `slot`? An empty slot accepts any Ace and
 * then "becomes" that suit; an occupied slot builds Ace → King in one suit.
 */
export function foundationAccepts(foundation: number[], card: number): boolean {
  if (foundation.length === 0) return cardRank(card) === 0;
  return cardSuit(foundation[0]) === cardSuit(card) && foundation.length === cardRank(card);
}

/** Draw from stock → waste, or recycle waste → stock when stock is empty. */
export function drawSolitaireStock(state: SolitaireGameState): SolitaireGameState | null {
  if (state.won) return null;
  if (state.stock.length > 0) {
    // Stock top is the LAST element. Cards flip one at a time, so the first
    // card drawn (stock top) lands at the BOTTOM of the new waste group and
    // the last drawn card becomes the playable waste top.
    const take = Math.min(state.drawCount, state.stock.length);
    const drawn = state.stock.slice(state.stock.length - take).reverse();
    const stock = state.stock.slice(0, state.stock.length - take);
    return withHistory(state, { stock, waste: [...state.waste, ...drawn] });
  }
  // Stock empty: recycle waste back into stock (order reverses, no shuffle).
  if (state.waste.length === 0) return null;
  if (state.redealsLeft === 0) return null;
  const redealsLeft = state.redealsLeft === -1 ? -1 : state.redealsLeft - 1;
  return withHistory(state, {
    stock: [...state.waste].reverse(),
    waste: [],
    redealsLeft,
    score: state.score - REDEAL_PENALTY,
  });
}

/** Move the top waste card onto tableau column `col`. */
export function moveSolitaireWasteToTableau(state: SolitaireGameState, col: number): SolitaireGameState | null {
  if (state.won || state.waste.length === 0) return null;
  const card = state.waste[state.waste.length - 1];
  if (!canPlaceOnTableau(card, tableauTop(state, col))) return null;
  const waste = state.waste.slice(0, -1);
  const tableau = state.tableau.map((c, i) => (i === col ? [...c, card] : c));
  return withHistory(state, { waste, tableau, score: state.score + 5 });
}

/** Move the top waste card onto foundation slot `slot` (0–3). */
export function moveSolitaireWasteToFoundation(state: SolitaireGameState, slot: number): SolitaireGameState | null {
  if (state.won || state.waste.length === 0 || slot < 0 || slot > 3) return null;
  const card = state.waste[state.waste.length - 1];
  if (!foundationAccepts(state.foundations[slot], card)) return null;
  const waste = state.waste.slice(0, -1);
  const foundations = state.foundations.map((f, i) => (i === slot ? [...f, card] : f));
  return withHistory(state, { waste, foundations, score: state.score + 10 });
}

/** Move a face-up tableau stack (from `startIdx` to top) onto column `toCol`. */
export function moveSolitaireTableauToTableau(
  state: SolitaireGameState,
  fromCol: number,
  toCol: number,
  startIdx: number,
): SolitaireGameState | null {
  if (state.won || fromCol === toCol) return null;
  const pile = state.tableau[fromCol];
  if (startIdx < state.tableauHidden[fromCol] || startIdx >= pile.length) return null;
  const moving = pile.slice(startIdx);
  const bottomCard = moving[0];
  if (!canPlaceOnTableau(bottomCard, tableauTop(state, toCol))) return null;
  const tableau = state.tableau.map((c, i) => {
    if (i === fromCol) return c.slice(0, startIdx);
    if (i === toCol) return [...c, ...moving];
    return c;
  });
  const tableauHidden = [...state.tableauHidden];
  // Flip the newly exposed card if the source column still has face-down cards.
  if (tableau[fromCol].length > 0 && tableauHidden[fromCol] === tableau[fromCol].length) {
    tableauHidden[fromCol] -= 1;
  }
  // Empty column clears hidden count.
  if (tableau[fromCol].length === 0) tableauHidden[fromCol] = 0;
  return withHistory(state, { tableau, tableauHidden, score: state.score + 5 });
}

/** Move the top card of tableau column `fromCol` onto foundation slot `slot`. */
export function moveSolitaireTableauToFoundation(
  state: SolitaireGameState,
  fromCol: number,
  slot: number,
): SolitaireGameState | null {
  if (state.won || slot < 0 || slot > 3) return null;
  const pile = state.tableau[fromCol];
  if (!pile.length) return null;
  const card = pile[pile.length - 1];
  if (!foundationAccepts(state.foundations[slot], card)) return null;
  const tableau = state.tableau.map((c, i) => (i === fromCol ? c.slice(0, -1) : c));
  const tableauHidden = [...state.tableauHidden];
  if (tableau[fromCol].length > 0 && tableauHidden[fromCol] === tableau[fromCol].length) {
    tableauHidden[fromCol] -= 1;
  }
  if (tableau[fromCol].length === 0) tableauHidden[fromCol] = 0;
  const foundations = state.foundations.map((f, i) => (i === slot ? [...f, card] : f));
  return withHistory(state, { tableau, tableauHidden, foundations, score: state.score + 10 });
}

/** Move the top foundation card of slot `slot` back onto tableau column `toCol`. */
export function moveSolitaireFoundationToTableau(
  state: SolitaireGameState,
  slot: number,
  toCol: number,
): SolitaireGameState | null {
  if (state.won || slot < 0 || slot > 3) return null;
  const foundation = state.foundations[slot];
  if (!foundation.length) return null;
  const card = foundation[foundation.length - 1];
  if (!canPlaceOnTableau(card, tableauTop(state, toCol))) return null;
  const foundations = state.foundations.map((f, i) => (i === slot ? f.slice(0, -1) : f));
  const tableau = state.tableau.map((c, i) => (i === toCol ? [...c, card] : c));
  return withHistory(state, {
    foundations,
    tableau,
    score: state.score - FOUNDATION_TO_TABLEAU_PENALTY,
  });
}

export function isSolitaireWon(state: SolitaireGameState): boolean {
  return state.foundations.every((f) => f.length === 13);
}

/** Fraction of the 52 cards that have reached a foundation (0–1). */
export function solitaireProgress(state: SolitaireGameState): number {
  const inFoundations = state.foundations.reduce((sum, f) => sum + f.length, 0);
  return inFoundations / 52;
}

export function undoSolitaireMove(state: SolitaireGameState): SolitaireGameState | null {
  if (state.history.length === 0) return null;
  const prev = state.history[state.history.length - 1];
  return {
    ...state,
    stock: prev.stock,
    waste: prev.waste,
    foundations: prev.foundations,
    tableau: prev.tableau,
    tableauHidden: prev.tableauHidden,
    redealsLeft: prev.redealsLeft,
    score: prev.score,
    moves: Math.max(0, state.moves - 1),
    history: state.history.slice(0, -1),
    won: false,
    finishedAt: null,
  };
}

/** Restart from the initial deal (keeps seed/difficulty, clears history). */
export function resetSolitaireGame(difficulty: SolitaireDifficulty, seed: number): SolitaireGameState {
  return createSolitaireGame(difficulty, seed);
}

/**
 * Auto-complete: greedily move every card that can reach a foundation —
 * tableau tops first, then waste — until nothing more can move. Returns a
 * new state (unchanged when no moves are possible). Safe to call anytime.
 */
export function autoCompleteSolitaire(state: SolitaireGameState): SolitaireGameState {
  let current = state;
  for (let guard = 0; guard < 200 && !current.won; guard++) {
    let moved = false;
    // 1) Tableau tops → foundations (prefer lowest rank? any order works —
    //    foundations are per-suit so order within a suit is forced).
    for (let col = 0; col < 7 && !current.won; col++) {
      if (!current.tableau[col].length) continue;
      for (let slot = 0; slot < 4; slot++) {
        const next = moveSolitaireTableauToFoundation(current, col, slot);
        if (next) {
          current = next;
          moved = true;
          break;
        }
      }
      if (moved) break;
    }
    if (moved) continue;
    // 2) Waste top → foundation.
    if (current.waste.length) {
      for (let slot = 0; slot < 4; slot++) {
        const next = moveSolitaireWasteToFoundation(current, slot);
        if (next) {
          current = next;
          moved = true;
          break;
        }
      }
    }
    if (!moved) break;
  }
  return current;
}

export type SolitaireHint =
  | { type: "draw" }
  | { type: "waste-tableau"; col: number }
  | { type: "waste-foundation"; slot: number }
  | { type: "tableau-tableau"; fromCol: number; toCol: number; startIdx: number }
  | { type: "tableau-foundation"; fromCol: number; slot: number }
  | { type: "foundation-tableau"; slot: number; toCol: number };

/**
 * Suggest the "best" available move: prefer sending cards to foundations,
 * then tableau plays, then a stock draw. Returns null when the game is won
 * or completely stuck.
 */
export function suggestSolitaireHint(state: SolitaireGameState): SolitaireHint | null {
  if (state.won) return null;
  // Foundation moves first — they are almost always correct.
  if (state.waste.length) {
    const card = state.waste[state.waste.length - 1];
    for (let slot = 0; slot < 4; slot++) {
      if (foundationAccepts(state.foundations[slot], card)) return { type: "waste-foundation", slot };
    }
  }
  for (let col = 0; col < 7; col++) {
    const pile = state.tableau[col];
    if (!pile.length) continue;
    const card = pile[pile.length - 1];
    for (let slot = 0; slot < 4; slot++) {
      if (foundationAccepts(state.foundations[slot], card)) return { type: "tableau-foundation", fromCol: col, slot };
    }
  }
  // Then any legal tableau → tableau stack move. Prefer moves that uncover a
  // face-down card (they reveal information), scanning face-up stacks
  // bottom-up so whole-stack moves are suggested before partial ones.
  for (let pass = 0; pass < 2; pass++) {
    for (let from = 0; from < 7; from++) {
      const hidden = state.tableauHidden[from];
      const pile = state.tableau[from];
      for (let startIdx = hidden; startIdx < pile.length; startIdx++) {
        const uncovers = startIdx === hidden && hidden > 0;
        if ((pass === 0) !== uncovers) continue;
        const card = pile[startIdx];
        for (let to = 0; to < 7; to++) {
          if (to === from) continue;
          if (canPlaceOnTableau(card, tableauTop(state, to))) {
            return { type: "tableau-tableau", fromCol: from, toCol: to, startIdx };
          }
        }
      }
    }
  }
  if (state.waste.length) {
    const card = state.waste[state.waste.length - 1];
    for (let col = 0; col < 7; col++) {
      if (canPlaceOnTableau(card, tableauTop(state, col))) return { type: "waste-tableau", col };
    }
  }
  if (state.stock.length > 0 || (state.waste.length > 0 && state.redealsLeft !== 0)) {
    return { type: "draw" };
  }
  return null;
}

/**
 * Platform score: the classic Klondike score clamped at 0. Used for
 * leaderboards/challenges where a completed game (win or give-up) is recorded.
 */
export function solitaireScore(state: SolitaireGameState): number {
  return Math.max(0, state.score);
}

export function serializeSolitaireGame(state: SolitaireGameState): string {
  const payload = {
    d: state.difficulty,
    dc: state.drawCount,
    st: state.stock,
    w: state.waste,
    f: state.foundations,
    t: state.tableau,
    th: state.tableauHidden,
    rl: state.redealsLeft,
    m: state.moves,
    sc: state.score,
    h: state.history,
  };
  return btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
}

export function parseSolitaireGame(difficulty: SolitaireDifficulty, data: string | null): SolitaireGameState | null {
  if (!data) return null;
  try {
    const decoded = decodeURIComponent(escape(atob(data)));
    const saved = JSON.parse(decoded) as {
      d?: string; dc?: number; st?: number[]; w?: number[]; f?: number[][];
      t?: number[][]; th?: number[]; rl?: number; m?: number; sc?: number;
      h?: SolitaireSnapshot[];
    };
    if (saved.d !== difficulty) return null;
    const level = SOLITAIRE_LEVELS[difficulty];
    const intArr = (input: unknown): number[] | null =>
      Array.isArray(input) && input.every((v) => Number.isInteger(v) && v >= 0 && v < 52) ? [...input] : null;
    const stock = intArr(saved.st);
    const waste = intArr(saved.w);
    const tableauHidden = Array.isArray(saved.th) && saved.th.length === 7 && saved.th.every((v) => Number.isInteger(v) && v >= 0)
      ? [...saved.th]
      : null;
    const foundations = Array.isArray(saved.f) && saved.f.length === 4
      ? saved.f.map((pile) => intArr(pile))
      : null;
    const tableau = Array.isArray(saved.t) && saved.t.length === 7
      ? saved.t.map((col) => intArr(col))
      : null;
    if (!stock || !waste || !foundations || !foundations.every(Boolean) || !tableau || !tableau.every(Boolean) || !tableauHidden) return null;
    // Every card 0–51 must appear exactly once across stock+waste+foundations+tableau.
    const seen = new Set<number>();
    const all = [...stock, ...waste, ...(foundations as number[][]).flat(), ...(tableau as number[][]).flat()];
    if (all.length !== 52 || all.some((c) => seen.has(c) || !seen.add(c))) return null;
    // Hidden counts must not exceed column lengths.
    if (tableauHidden.some((h, i) => h > tableau[i]!.length)) return null;
    const history = (Array.isArray(saved.h) ? saved.h : []).map((snap) => ({
      stock: intArr(snap.stock) ?? [],
      waste: intArr(snap.waste) ?? [],
      foundations: Array.isArray(snap.foundations) ? snap.foundations.map((p) => intArr(p) ?? []) : [[], [], [], []],
      tableau: Array.isArray(snap.tableau) ? snap.tableau.map((c) => intArr(c) ?? []) : [[], [], [], [], [], [], []],
      tableauHidden: Array.isArray(snap.tableauHidden) ? [...snap.tableauHidden] : [0, 0, 0, 0, 0, 0, 0],
      redealsLeft: Number.isInteger(snap.redealsLeft) ? snap.redealsLeft : level.maxRedeals,
      score: Number(snap.score) || 0,
    }));
    const probe: SolitaireGameState = {
      difficulty,
      drawCount: level.drawCount,
      stock,
      waste,
      foundations: foundations as number[][],
      tableau: tableau as number[][],
      tableauHidden,
      redealsLeft: typeof saved.rl === "number" && Number.isInteger(saved.rl) ? saved.rl : level.maxRedeals,
      moves: 0,
      score: Number(saved.sc) || 0,
      history: [],
      startedAt: Date.now(),
      finishedAt: null,
      won: false,
    };
    const won = isSolitaireWon(probe);
    return {
      ...probe,
      moves: Math.max(0, Number(saved.m) || 0),
      history,
      finishedAt: won ? Date.now() : null,
      won,
    };
  } catch {
    return null;
  }
}

/** Regenerate the deal for a difficulty+seed (server-side parity / tests). */
export function solitaireDealForSeed(difficulty: SolitaireDifficulty, seed: number): SolitaireGameState {
  return createSolitaireGame(difficulty, seed);
}
