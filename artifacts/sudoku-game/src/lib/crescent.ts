// Crescent Solitaire engine.
//
// Two decks (104 cards). One Ace and one King of each suit are removed up
// front to seed eight foundation piles — four build up in suit from Ace to
// King, four build down in suit from King to Ace. The remaining 96 cards are
// dealt into 16 tableau piles of 6 cards each, traditionally arranged in a
// crescent arc.
//
// Only the top card of a tableau pile may move, and only single cards move.
// Tableau piles build up or down in suit, wrapping round-the-corner
// (King on Ace, Ace on King). Empty tableau spaces cannot be filled. A
// foundation's top card (never its base card) may move to the opposite
// foundation of the same suit when it fits — this is how cards cross between
// the up and down sequences. When no moves remain, the player may redeal:
// the bottom card of every tableau pile rotates to the top of that pile.
//
// Levels differ by card visibility and redeal count. Redeals rotate the
// bottom card of every pile to the top — generous counts keep deals winnable:
//   easy   — all cards face-up, 6 redeals
//   medium — cards face-down until exposed, 5 redeals
//   hard   — face-down, 4 redeals
//   expert — face-down, 3 redeals (classic count)
//
// Scoring: card to foundation +10 · tableau move +5 · foundation transfer +2 ·
// redeal −10 · win bonus +700. The platform score clamps at 0.

export type CrescentDifficulty = "easy" | "medium" | "hard" | "expert";

export interface CrescentLevel {
  id: CrescentDifficulty;
  label: string;
  faceUp: boolean; // false = only each pile's top card is visible
  redeals: number; // rotate-the-piles redeals allowed
  parSeconds: number;
  parMoves: number;
  basePoints: number;
  xp: number;
  gems: number;
  mode: "baby" | "adult";
}

export const CRESCENT_LEVELS: Record<CrescentDifficulty, CrescentLevel> = {
  easy: { id: "easy", label: "Easy", faceUp: true, redeals: 6, parSeconds: 600, parMoves: 200, basePoints: 400, xp: 1, gems: 1, mode: "baby" },
  medium: { id: "medium", label: "Medium", faceUp: false, redeals: 5, parSeconds: 900, parMoves: 260, basePoints: 700, xp: 2, gems: 2, mode: "baby" },
  hard: { id: "hard", label: "Hard", faceUp: false, redeals: 4, parSeconds: 1200, parMoves: 320, basePoints: 1100, xp: 3, gems: 3, mode: "adult" },
  expert: { id: "expert", label: "Expert", faceUp: false, redeals: 3, parSeconds: 1500, parMoves: 380, basePoints: 1600, xp: 4, gems: 5, mode: "adult" },
};

export const CRESCENT_DIFFICULTIES = Object.keys(CRESCENT_LEVELS) as CrescentDifficulty[];

// Card encoding: suit * 13 + rank, rank 0 = Ace … 12 = King. Two decks are
// used so each (suit, rank) pair appears twice; copies are interchangeable.
export const SUITS = ["hearts", "diamonds", "clubs", "spades"] as const;
export const SUIT_SYMBOLS = ["♥", "♦", "♣", "♠"] as const;
export const RANK_LABELS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"] as const;

export const CRESCENT_PILES = 16;
export const CRESCENT_PILE_SIZE = 6;
export const CRESCENT_FOUNDATIONS = 8; // 4 up + 4 down, one pair per suit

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

export interface CrescentSnapshot {
  tableau: number[][];
  upFoundations: number[][];
  downFoundations: number[][];
  redealsLeft: number;
  score: number;
}

export interface CrescentGameState {
  difficulty: CrescentDifficulty;
  faceUp: boolean;
  /** 16 tableau piles, bottom → top. */
  tableau: number[][];
  /** Four up-foundations (one per suit), each seeded with its Ace. */
  upFoundations: number[][];
  /** Four down-foundations (one per suit), each seeded with its King. */
  downFoundations: number[][];
  redealsLeft: number;
  moves: number;
  score: number;
  history: CrescentSnapshot[];
  startedAt: number;
  finishedAt: number | null;
  won: boolean;
}

const WIN_BONUS = 700;
const FOUNDATION_POINTS = 10;
const TABLEAU_POINTS = 5;
const TRANSFER_POINTS = 2;
const REDEAL_PENALTY = 10;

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

function snapshot(state: CrescentGameState): CrescentSnapshot {
  return {
    tableau: state.tableau.map((pile) => [...pile]),
    upFoundations: state.upFoundations.map((pile) => [...pile]),
    downFoundations: state.downFoundations.map((pile) => [...pile]),
    redealsLeft: state.redealsLeft,
    score: state.score,
  };
}

/** Build the 96-card tableau deck: two copies of every rank except one Ace
 *  and one King per suit (those seed the foundations). */
function tableauDeck(): number[] {
  const deck: number[] = [];
  for (let suit = 0; suit < 4; suit++) {
    for (let rank = 0; rank < 13; rank++) {
      const copies = rank === 0 || rank === 12 ? 1 : 2;
      for (let c = 0; c < copies; c++) deck.push(suit * 13 + rank);
    }
  }
  return deck;
}

export function shuffledCrescentDeck(seed: number): number[] {
  const deck = tableauDeck();
  const rand = mulberry32(seed >>> 0);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

/** Deal a new game: 16 tableau piles of 6, eight seeded foundations. */
export function createCrescentGame(difficulty: CrescentDifficulty, seed: number): CrescentGameState {
  const level = CRESCENT_LEVELS[difficulty];
  const deck = shuffledCrescentDeck(seed);
  const tableau: number[][] = [];
  for (let i = 0; i < CRESCENT_PILES; i++) {
    tableau.push(deck.slice(i * CRESCENT_PILE_SIZE, (i + 1) * CRESCENT_PILE_SIZE));
  }
  const upFoundations = Array.from({ length: 4 }, (_, suit) => [suit * 13]); // Ace base
  const downFoundations = Array.from({ length: 4 }, (_, suit) => [suit * 13 + 12]); // King base
  return {
    difficulty,
    faceUp: level.faceUp,
    tableau,
    upFoundations,
    downFoundations,
    redealsLeft: level.redeals,
    moves: 0,
    score: 0,
    history: [],
    startedAt: Date.now(),
    finishedAt: null,
    won: false,
  };
}

function pushHistory(state: CrescentGameState): CrescentGameState {
  return { ...state, history: [...state.history, snapshot(state)] };
}

function finish(state: CrescentGameState, won: boolean): CrescentGameState {
  return { ...state, won, finishedAt: won ? Date.now() : state.finishedAt };
}

// ── Move legality ──────────────────────────────────────────────────────────

/** Top card of a tableau pile, or null when the pile is empty. */
export function tableauTop(state: CrescentGameState, pile: number): number | null {
  const cards = state.tableau[pile];
  return cards.length ? cards[cards.length - 1] : null;
}

/** Can `card` be placed on the up-foundation of its suit? Builds A→K. */
export function canPlaceOnUpFoundation(state: CrescentGameState, card: number): boolean {
  const suit = cardSuit(card);
  const pile = state.upFoundations[suit];
  if (pile.length >= 13) return false;
  return cardRank(card) === cardRank(pile[pile.length - 1]) + 1;
}

/** Can `card` be placed on the down-foundation of its suit? Builds K→A. */
export function canPlaceOnDownFoundation(state: CrescentGameState, card: number): boolean {
  const suit = cardSuit(card);
  const pile = state.downFoundations[suit];
  if (pile.length >= 13) return false;
  return cardRank(card) === cardRank(pile[pile.length - 1]) - 1;
}

/** Can `card` be placed on the tableau pile's top card? Same suit, rank ±1
 *  with K↔A wrap. Empty piles cannot be filled. */
export function canPlaceOnTableau(state: CrescentGameState, card: number, pile: number): boolean {
  const top = tableauTop(state, pile);
  if (top === null) return false;
  if (cardSuit(card) !== cardSuit(top)) return false;
  const diff = (cardRank(card) - cardRank(top) + 13) % 13;
  return diff === 1 || diff === 12;
}

/** Which foundations a card can currently go to: "up" | "down" | null. */
export function foundationTarget(state: CrescentGameState, card: number): "up" | "down" | null {
  if (canPlaceOnUpFoundation(state, card)) return "up";
  if (canPlaceOnDownFoundation(state, card)) return "down";
  return null;
}

// ── Moves ──────────────────────────────────────────────────────────────────

function withMove(state: CrescentGameState, patch: Partial<CrescentGameState>, points: number): CrescentGameState {
  const next = pushHistory(state);
  const moved: CrescentGameState = {
    ...next,
    ...patch,
    moves: state.moves + 1,
    score: Math.max(0, state.score + points),
  };
  return finish(moved, isCrescentWon(moved));
}

/** Move the top card of tableau pile `from` onto tableau pile `to`. */
export function moveTableauToTableau(state: CrescentGameState, from: number, to: number): CrescentGameState | null {
  if (from === to || from < 0 || from >= CRESCENT_PILES || to < 0 || to >= CRESCENT_PILES) return null;
  const card = tableauTop(state, from);
  if (card === null || !canPlaceOnTableau(state, card, to)) return null;
  const tableau = state.tableau.map((pile, i) => {
    if (i === from) return pile.slice(0, -1);
    if (i === to) return [...pile, card];
    return pile;
  });
  return withMove(state, { tableau }, TABLEAU_POINTS);
}

/** Move the top card of tableau pile `from` to a foundation ("up" or "down"). */
export function moveTableauToFoundation(state: CrescentGameState, from: number, target: "up" | "down"): CrescentGameState | null {
  if (from < 0 || from >= CRESCENT_PILES) return null;
  const card = tableauTop(state, from);
  if (card === null) return null;
  if (target === "up" && !canPlaceOnUpFoundation(state, card)) return null;
  if (target === "down" && !canPlaceOnDownFoundation(state, card)) return null;
  const suit = cardSuit(card);
  const tableau = state.tableau.map((pile, i) => (i === from ? pile.slice(0, -1) : pile));
  const upFoundations = target === "up"
    ? state.upFoundations.map((pile, i) => (i === suit ? [...pile, card] : pile))
    : state.upFoundations;
  const downFoundations = target === "down"
    ? state.downFoundations.map((pile, i) => (i === suit ? [...pile, card] : pile))
    : state.downFoundations;
  return withMove(state, { tableau, upFoundations, downFoundations }, FOUNDATION_POINTS);
}

/** Move the top card of an up-foundation to the down-foundation of the same
 *  suit (or vice versa) when it fits — never moves a base card. */
export function moveFoundationTransfer(state: CrescentGameState, from: "up" | "down", suit: number): CrescentGameState | null {
  if (suit < 0 || suit >= 4) return null;
  const src = from === "up" ? state.upFoundations[suit] : state.downFoundations[suit];
  if (src.length <= 1) return null; // base card stays put
  const card = src[src.length - 1];
  const dst = from === "up" ? state.downFoundations[suit] : state.upFoundations[suit];
  const dstTop = dst[dst.length - 1];
  const fits = from === "up"
    ? cardRank(card) === cardRank(dstTop) - 1
    : cardRank(card) === cardRank(dstTop) + 1;
  if (!fits) return null;
  const upFoundations = state.upFoundations.map((pile, i) => {
    if (i !== suit) return pile;
    return from === "up" ? pile.slice(0, -1) : [...pile, card];
  });
  const downFoundations = state.downFoundations.map((pile, i) => {
    if (i !== suit) return pile;
    return from === "down" ? pile.slice(0, -1) : [...pile, card];
  });
  return withMove(state, { upFoundations, downFoundations }, TRANSFER_POINTS);
}

/** Redeal: rotate the bottom card of every tableau pile to its top. Costs one
 *  redeal and 10 points. */
export function redealCrescent(state: CrescentGameState): CrescentGameState | null {
  if (state.redealsLeft <= 0) return null;
  // Rotate: the bottom card of each pile moves to the top.
  const rotated = state.tableau.map((pile) => {
    if (pile.length < 2) return pile;
    return [...pile.slice(1), pile[0]];
  });
  return withMove(
    state,
    { tableau: rotated, redealsLeft: state.redealsLeft - 1 },
    -REDEAL_PENALTY,
  );
}

// ── Queries ────────────────────────────────────────────────────────────────

export function canRedealCrescent(state: CrescentGameState): boolean {
  return state.redealsLeft > 0;
}

export function isCrescentWon(state: CrescentGameState): boolean {
  return state.tableau.every((pile) => pile.length === 0);
}

export function crescentProgress(state: CrescentGameState): number {
  const total = CRESCENT_PILES * CRESCENT_PILE_SIZE;
  const remaining = state.tableau.reduce((n, pile) => n + pile.length, 0);
  return (total - remaining) / total;
}

export function undoCrescentMove(state: CrescentGameState): CrescentGameState | null {
  const snap = state.history[state.history.length - 1];
  if (!snap) return null;
  return {
    ...state,
    tableau: snap.tableau.map((pile) => [...pile]),
    upFoundations: snap.upFoundations.map((pile) => [...pile]),
    downFoundations: snap.downFoundations.map((pile) => [...pile]),
    redealsLeft: snap.redealsLeft,
    score: snap.score,
    moves: state.moves - 1,
    history: state.history.slice(0, -1),
    won: false,
  };
}

export function resetCrescentGame(difficulty: CrescentDifficulty, seed: number): CrescentGameState {
  return createCrescentGame(difficulty, seed);
}

// ── Hints ──────────────────────────────────────────────────────────────────

export type CrescentHint =
  | { type: "foundation"; pile: number; target: "up" | "down" }
  | { type: "tableau"; from: number; to: number }
  | { type: "transfer"; from: "up" | "down"; suit: number }
  | { type: "redeal" };

/** Suggest the best move: foundations first, then tableau builds, then a
 *  foundation transfer, then a redeal. */
export function suggestCrescentHint(state: CrescentGameState): CrescentHint | null {
  // 1. Tableau → foundation
  for (let pile = 0; pile < CRESCENT_PILES; pile++) {
    const top = tableauTop(state, pile);
    if (top === null) continue;
    const target = foundationTarget(state, top);
    if (target) return { type: "foundation", pile, target };
  }
  // 2. Tableau → tableau (prefer moves that uncover a new top card)
  for (let from = 0; from < CRESCENT_PILES; from++) {
    const card = tableauTop(state, from);
    if (card === null) continue;
    for (let to = 0; to < CRESCENT_PILES; to++) {
      if (to !== from && canPlaceOnTableau(state, card, to)) {
        return { type: "tableau", from, to };
      }
    }
  }
  // 3. Foundation transfer
  for (let suit = 0; suit < 4; suit++) {
    for (const from of ["up", "down"] as const) {
      const src = from === "up" ? state.upFoundations[suit] : state.downFoundations[suit];
      if (src.length <= 1) continue;
      const card = src[src.length - 1];
      const dst = from === "up" ? state.downFoundations[suit] : state.upFoundations[suit];
      const dstTop = dst[dst.length - 1];
      const fits = from === "up"
        ? cardRank(card) === cardRank(dstTop) - 1
        : cardRank(card) === cardRank(dstTop) + 1;
      if (fits) return { type: "transfer", from, suit };
    }
  }
  // 4. Redeal
  if (canRedealCrescent(state)) return { type: "redeal" };
  return null;
}

// ── Auto-complete ──────────────────────────────────────────────────────────

/** Greedily send every playable card to a foundation until stuck. */
export function autoCompleteCrescent(state: CrescentGameState): CrescentGameState {
  let next = state;
  let guard = 0;
  while (guard++ < 500 && !next.won) {
    const hint = suggestCrescentHint(next);
    if (!hint || hint.type !== "foundation") break;
    const moved = moveTableauToFoundation(next, hint.pile, hint.target);
    if (!moved || moved === next) break;
    next = moved;
  }
  return next;
}

// ── Scoring / serialization ────────────────────────────────────────────────

export function crescentScore(state: CrescentGameState): number {
  return state.score;
}

export function serializeCrescentGame(state: CrescentGameState): string {
  return JSON.stringify({
    t: state.tableau,
    u: state.upFoundations,
    d: state.downFoundations,
    r: state.redealsLeft,
    m: state.moves,
    s: state.score,
    w: state.won ? 1 : 0,
  });
}

export function parseCrescentGame(difficulty: CrescentDifficulty, data: string | null): CrescentGameState | null {
  if (!data) return null;
  try {
    const saved = JSON.parse(data) as Record<string, unknown>;
    const level = CRESCENT_LEVELS[difficulty];
    const tableau = Array.isArray(saved.t) && saved.t.length === CRESCENT_PILES
      ? (saved.t as unknown[]).map((pile) =>
          Array.isArray(pile) ? (pile as number[]).filter((c) => Number.isInteger(c) && c >= 0 && c < 52) : [])
      : null;
    const upFoundations = Array.isArray(saved.u) && saved.u.length === 4
      ? (saved.u as unknown[]).map((pile) => (Array.isArray(pile) ? (pile as number[]).filter((c) => Number.isInteger(c) && c >= 0 && c < 52) : []))
      : null;
    const downFoundations = Array.isArray(saved.d) && saved.d.length === 4
      ? (saved.d as unknown[]).map((pile) => (Array.isArray(pile) ? (pile as number[]).filter((c) => Number.isInteger(c) && c >= 0 && c < 52) : []))
      : null;
    if (!tableau || !upFoundations || !downFoundations) return null;
    const total = tableau.reduce((n, p) => n + p.length, 0)
      + upFoundations.reduce((n, p) => n + p.length, 0)
      + downFoundations.reduce((n, p) => n + p.length, 0);
    if (total !== 104) return null;
    const redealsLeft = Number.isInteger(saved.r) ? Math.max(0, saved.r as number) : level.redeals;
    const state: CrescentGameState = {
      difficulty,
      faceUp: level.faceUp,
      tableau,
      upFoundations,
      downFoundations,
      redealsLeft,
      moves: Number.isInteger(saved.m) ? Math.max(0, saved.m as number) : 0,
      score: Number.isInteger(saved.s) ? Math.max(0, saved.s as number) : 0,
      history: [],
      startedAt: Date.now(),
      finishedAt: null,
      won: Boolean(saved.w),
    };
    state.won = isCrescentWon(state) || state.won;
    return state;
  } catch {
    return null;
  }
}
