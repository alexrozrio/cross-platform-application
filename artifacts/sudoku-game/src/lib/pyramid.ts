// Pyramid Solitaire engine.
//
// A single 52-card deck: 28 cards form the pyramid (all face-up) and the
// remaining 24 form the stock. Pyramid cards pair off when their values sum
// to 13 (A=1 … Q=12, K=13 alone), but only exposed cards can be played —
// the bottom row is always exposed; any other card is exposed once both
// cards covering it in the row below are removed. The stock deals one card
// at a time onto the waste; when the stock runs out the waste is flipped
// back over (a "pass") if passes remain. Clear all 28 pyramid cards to win.
// The same seed always produces the same deal (daily challenges, duels).
//
// Levels differ by stock passes:
//   easy   — unlimited passes
//   medium — 5 passes
//   hard   — 3 passes (classic default)
//   expert — 1 pass
//
// Scoring: pair removed +10 · stock recycle −10 · win bonus +700.
// The in-game score can go negative mid-game; the platform score clamps
// it at 0.

export type PyramidDifficulty = "easy" | "medium" | "hard" | "expert";

export interface PyramidLevel {
  id: PyramidDifficulty;
  label: string;
  maxPasses: number; // -1 = unlimited flips of the stock
  parSeconds: number;
  parMoves: number;
  basePoints: number;
  xp: number;
  gems: number;
  mode: "baby" | "adult";
}

export const PYRAMID_LEVELS: Record<PyramidDifficulty, PyramidLevel> = {
  easy: { id: "easy", label: "Easy", maxPasses: -1, parSeconds: 600, parMoves: 120, basePoints: 400, xp: 1, gems: 1, mode: "baby" },
  medium: { id: "medium", label: "Medium", maxPasses: 5, parSeconds: 900, parMoves: 150, basePoints: 700, xp: 2, gems: 2, mode: "baby" },
  hard: { id: "hard", label: "Hard", maxPasses: 3, parSeconds: 1200, parMoves: 180, basePoints: 1100, xp: 3, gems: 3, mode: "adult" },
  expert: { id: "expert", label: "Expert", maxPasses: 1, parSeconds: 1500, parMoves: 220, basePoints: 1600, xp: 4, gems: 5, mode: "adult" },
};

export const PYRAMID_DIFFICULTIES = Object.keys(PYRAMID_LEVELS) as PyramidDifficulty[];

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

/** Pyramid has 7 rows of 1–7 cards = 28 cards; stock holds the other 24. */
export const PYRAMID_CARDS = 28;
export const PYRAMID_STOCK = 24;
export const PYRAMID_ROWS = 7;

/** Flat index of pyramid card (row, pos): rows are offset r*(r+1)/2. */
export function pyramidIndex(row: number, pos: number): number {
  return (row * (row + 1)) / 2 + pos;
}

/** Row and position of a flat pyramid index. */
export function pyramidRowPos(index: number): { row: number; pos: number } {
  let row = 0;
  while (pyramidIndex(row + 1, 0) <= index) row += 1;
  return { row, pos: index - pyramidIndex(row, 0) };
}

export interface PyramidSnapshot {
  stock: number[];
  waste: number[];
  removed: boolean[];
  passesUsed: number;
  passesLeft: number;
  score: number;
}

export interface PyramidGameState {
  difficulty: PyramidDifficulty;
  /** Stock cards, face-down. Top of stock = last element. */
  stock: number[];
  /** Waste cards, face-up, drawn in order. Top of waste = last element. */
  waste: number[];
  /** 28 pyramid cards in flat row-major order. */
  pyramid: number[];
  /** Which pyramid cards have been removed (paired off). */
  removed: boolean[];
  passesUsed: number;
  passesLeft: number; // -1 = unlimited
  moves: number;
  score: number;
  history: PyramidSnapshot[];
  startedAt: number;
  finishedAt: number | null;
  won: boolean;
}

const WIN_BONUS = 700;
const PAIR_POINTS = 10;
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

// ---------------------------------------------------------------------------
// Deal winnability solver — a depth-first search over the deal's real move
// space, used at deal time to prefer deals that can actually be finished.
// ---------------------------------------------------------------------------

const PYRAMID_SOLVER_BUDGET = 60_000;
const PYRAMID_MAX_CANDIDATES = 24;

function pyramidRowOf(index: number): { row: number; pos: number } {
  let row = 0;
  while (pyramidIndex(row + 1, 0) <= index) row += 1;
  return { row, pos: index - pyramidIndex(row, 0) };
}

/** Exposed check against a removed bitmask (index < 28). */
function pyramidMaskExposed(mask: number, index: number): boolean {
  if (mask & (1 << index)) return false;
  const { row, pos } = pyramidRowOf(index);
  if (row === PYRAMID_ROWS - 1) return true;
  const belowLeft = pyramidIndex(row + 1, pos);
  return (mask & (1 << belowLeft)) !== 0 && (mask & (1 << (belowLeft + 1))) !== 0;
}

interface PyramidSolver {
  pyramid: number[];
  memo: Set<string>;
  budget: number;
}

/**
 * DFS over (removed mask, draw queue, waste stack, passes left).
 * queue[0] is the next card drawn; waste is bottom→top. Returns true when a
 * winning line exists within the node budget.
 */
function pyramidSolveRec(
  s: PyramidSolver,
  mask: number,
  queue: number[],
  waste: number[],
  passesLeft: number,
): boolean {
  if (mask === (1 << PYRAMID_CARDS) - 1) return true;
  if (s.budget-- <= 0) return false;
  const key = `${mask}|${passesLeft}|${queue.join(",")}|${waste.join(",")}`;
  if (s.memo.has(key)) return false;
  s.memo.add(key);

  const exposed: number[] = [];
  for (let i = 0; i < PYRAMID_CARDS; i++) {
    if (pyramidMaskExposed(mask, i)) exposed.push(i);
  }

  // Waste top: pair with an exposed card, or discard a lone King.
  if (waste.length) {
    const wc = waste[waste.length - 1];
    const wv = waste.slice(0, -1);
    if (pyramidCardSolo(wc)) {
      if (pyramidSolveRec(s, mask, queue, wv, passesLeft)) return true;
    } else {
      for (const i of exposed) {
        if (wastePairsWith(wc, s.pyramid[i])) {
          if (pyramidSolveRec(s, mask | (1 << i), queue, wv, passesLeft)) return true;
        }
      }
    }
  }
  // Exposed pyramid pairs and lone Kings.
  for (let x = 0; x < exposed.length; x++) {
    for (let y = x + 1; y < exposed.length; y++) {
      const a = exposed[x];
      const b = exposed[y];
      if (pyramidCardsPair(s.pyramid[a], s.pyramid[b])) {
        if (pyramidSolveRec(s, mask | (1 << a) | (1 << b), queue, waste, passesLeft)) return true;
      }
    }
  }
  for (const i of exposed) {
    if (pyramidCardSolo(s.pyramid[i])) {
      if (pyramidSolveRec(s, mask | (1 << i), queue, waste, passesLeft)) return true;
    }
  }
  // Draw the next stock card onto the waste.
  if (queue.length) {
    if (pyramidSolveRec(s, mask, queue.slice(1), [...waste, queue[0]], passesLeft)) return true;
  }
  // Recycle the waste back into the stock when passes remain.
  if (!queue.length && waste.length && passesLeft !== 0) {
    const next = passesLeft === -1 ? -1 : passesLeft - 1;
    if (pyramidSolveRec(s, mask, waste.slice(), [], next)) return true;
  }
  return false;
}

/**
 * True when the deal can be won with perfect play (within the node budget).
 * Used only at deal-generation time.
 */
export function pyramidDealWinnable(state: PyramidGameState, budget = PYRAMID_SOLVER_BUDGET): boolean {
  const queue = [...state.stock].reverse(); // stock top (last) draws first
  const solver: PyramidSolver = { pyramid: state.pyramid, memo: new Set(), budget };
  return pyramidSolveRec(solver, 0, queue, [], state.passesLeft);
}

/** Deal a new game: first 28 shuffled cards form the pyramid, rest the stock. */
export function createPyramidGame(difficulty: PyramidDifficulty, seed: number): PyramidGameState {
  const level = PYRAMID_LEVELS[difficulty];
  const deal = (s: number) => {
    const deck = shuffledDeck(s);
    return {
      difficulty,
      stock: deck.slice(PYRAMID_CARDS),
      waste: [] as number[],
      pyramid: deck.slice(0, PYRAMID_CARDS),
      removed: new Array(PYRAMID_CARDS).fill(false),
      passesUsed: 0,
      passesLeft: level.maxPasses,
      moves: 0,
      score: 0,
      history: [] as PyramidSnapshot[],
      startedAt: Date.now(),
      finishedAt: null,
      won: false,
    } satisfies PyramidGameState;
  };
  // Try seed variants until the solver proves the deal winnable; keep the
  // best-progress deal as fallback (same seed still maps deterministically).
  let fallback: PyramidGameState | null = null;
  let fallbackProgress = -1;
  for (let attempt = 0; attempt < PYRAMID_MAX_CANDIDATES; attempt++) {
    const candidate = deal((seed + attempt * 7919) >>> 0);
    if (pyramidDealWinnable(candidate)) return candidate;
    const progress = pyramidProgress(autoCompletePyramid(candidate));
    if (progress > fallbackProgress) {
      fallbackProgress = progress;
      fallback = candidate;
    }
  }
  return fallback ?? deal(seed);
}

function withHistory(state: PyramidGameState, patch: Partial<PyramidGameState>): PyramidGameState {
  const snapshot: PyramidSnapshot = {
    stock: [...state.stock],
    waste: [...state.waste],
    removed: [...state.removed],
    passesUsed: state.passesUsed,
    passesLeft: state.passesLeft,
    score: state.score,
  };
  const next: PyramidGameState = {
    ...state,
    ...patch,
    moves: state.moves + 1,
    history: [...state.history, snapshot],
    won: isPyramidWon({ ...state, ...patch } as PyramidGameState),
  };
  if (next.won && next.finishedAt === null) next.finishedAt = Date.now();
  return next;
}

/** Cards cover pyramid card (row,pos) when they sit at (row+1,pos) and (row+1,pos+1). */
export function pyramidExposed(state: PyramidGameState, index: number): boolean {
  if (state.removed[index]) return false;
  const { row, pos } = pyramidRowPos(index);
  if (row === PYRAMID_ROWS - 1) return true; // bottom row always exposed
  const belowLeft = pyramidIndex(row + 1, pos);
  const belowRight = pyramidIndex(row + 1, pos + 1);
  return state.removed[belowLeft] && state.removed[belowRight];
}

/** Indices of all exposed, unremoved pyramid cards. */
export function exposedPyramidCards(state: PyramidGameState): number[] {
  const out: number[] = [];
  for (let i = 0; i < PYRAMID_CARDS; i++) {
    if (pyramidExposed(state, i)) out.push(i);
  }
  return out;
}

/** Card value for pairing: Ace=1 … King=13. */
export function pyramidValue(card: number): number {
  return cardRank(card) + 1;
}

/** Two pyramid cards pair when their values sum to 13. */
export function pyramidCardsPair(a: number, b: number): boolean {
  return pyramidValue(a) + pyramidValue(b) === 13;
}

/** A lone card can be removed by itself only when it is a King (value 13). */
export function pyramidCardSolo(card: number): boolean {
  return pyramidValue(card) === 13;
}

/** Waste top card pairs with an exposed pyramid card (or is a King solo). */
export function wastePairsWith(card: number, pyramidCard: number): boolean {
  return pyramidCardsPair(card, pyramidCard);
}

/** Draw one card stock → waste. */
export function drawPyramidStock(state: PyramidGameState): PyramidGameState | null {
  if (state.won || state.stock.length === 0) return null;
  const card = state.stock[state.stock.length - 1];
  return withHistory(state, {
    stock: state.stock.slice(0, -1),
    waste: [...state.waste, card],
    score: state.score + MOVE_POINTS,
  });
}

/** Flip the waste pile back into the stock (order reverses, no shuffle). */
export function recyclePyramidWaste(state: PyramidGameState): PyramidGameState | null {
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

/** Remove two exposed pyramid cards that pair to 13. */
export function removePyramidPair(
  state: PyramidGameState,
  a: number,
  b: number,
): PyramidGameState | null {
  if (state.won || a === b) return null;
  if (a < 0 || b < 0 || a >= PYRAMID_CARDS || b >= PYRAMID_CARDS) return null;
  if (state.removed[a] || state.removed[b]) return null;
  if (!pyramidExposed(state, a) || !pyramidExposed(state, b)) return null;
  if (!pyramidCardsPair(state.pyramid[a], state.pyramid[b])) return null;
  const removed = [...state.removed];
  removed[a] = true;
  removed[b] = true;
  return withHistory(state, { removed, score: state.score + PAIR_POINTS });
}

/** Remove a lone exposed King from the pyramid. */
export function removePyramidKing(state: PyramidGameState, index: number): PyramidGameState | null {
  if (state.won || index < 0 || index >= PYRAMID_CARDS) return null;
  if (state.removed[index] || !pyramidExposed(state, index)) return null;
  if (!pyramidCardSolo(state.pyramid[index])) return null;
  const removed = [...state.removed];
  removed[index] = true;
  return withHistory(state, { removed, score: state.score + PAIR_POINTS });
}

/** Pair the waste top card with an exposed pyramid card, or discard a King. */
export function removeWasteWithPyramid(state: PyramidGameState, index: number): PyramidGameState | null {
  if (state.won || state.waste.length === 0) return null;
  if (index < 0 || index >= PYRAMID_CARDS) return null;
  if (state.removed[index] || !pyramidExposed(state, index)) return null;
  const wasteCard = state.waste[state.waste.length - 1];
  const pyramidCard = state.pyramid[index];
  const wasteKing = pyramidCardSolo(wasteCard);
  const pairs = wastePairsWith(wasteCard, pyramidCard);
  if (!wasteKing && !pairs) return null;
  const removed = [...state.removed];
  const waste = [...state.waste];
  waste.pop();
  if (!wasteKing) removed[index] = true;
  // A waste King discards alone; a pyramid King pairs normally with the waste card.
  return withHistory(state, { removed, waste, score: state.score + PAIR_POINTS });
}

/** Discard the waste top card when it is a King (solo removal). */
export function discardWasteKing(state: PyramidGameState): PyramidGameState | null {
  if (state.won || state.waste.length === 0) return null;
  const wasteCard = state.waste[state.waste.length - 1];
  if (!pyramidCardSolo(wasteCard)) return null;
  const waste = [...state.waste];
  waste.pop();
  return withHistory(state, { waste, score: state.score + PAIR_POINTS });
}

/** Can the stock be drawn from right now? */
export function canDrawPyramid(state: PyramidGameState): boolean {
  return !state.won && state.stock.length > 0;
}

/** Can the waste be recycled into the stock right now? */
export function canRecyclePyramid(state: PyramidGameState): boolean {
  return !state.won && state.stock.length === 0 && state.waste.length > 0 && state.passesLeft !== 0;
}

/** Waste top card index helper — null when waste is empty. */
export function wasteTop(state: PyramidGameState): number | null {
  return state.waste.length > 0 ? state.waste[state.waste.length - 1] : null;
}

export function isPyramidWon(state: PyramidGameState): boolean {
  return state.removed.every(Boolean);
}

/** Fraction of the 28 pyramid cards removed (0–1). */
export function pyramidProgress(state: PyramidGameState): number {
  return state.removed.filter(Boolean).length / PYRAMID_CARDS;
}

export function undoPyramidMove(state: PyramidGameState): PyramidGameState | null {
  if (state.history.length === 0) return null;
  const prev = state.history[state.history.length - 1];
  return {
    ...state,
    stock: prev.stock,
    waste: prev.waste,
    removed: prev.removed,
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
export function resetPyramidGame(difficulty: PyramidDifficulty, seed: number): PyramidGameState {
  return createPyramidGame(difficulty, seed);
}

export type PyramidHint =
  | { type: "draw" }
  | { type: "recycle" }
  | { type: "pair"; a: number; b: number }
  | { type: "king"; index: number }
  | { type: "waste-pair"; index: number }
  | { type: "waste-king" };

/**
 * Suggest a move: prefer waste+pyramid pairs and exposed pyramid pairs,
 * then lone Kings, then drawing from the stock, then recycling.
 * Returns null when the game is won or completely stuck.
 */
export function suggestPyramidHint(state: PyramidGameState): PyramidHint | null {
  if (state.won) return null;
  const exposed = exposedPyramidCards(state);
  const wasteCard = wasteTop(state);
  if (wasteCard !== null) {
    if (pyramidCardSolo(wasteCard)) return { type: "waste-king" };
    for (const i of exposed) {
      if (wastePairsWith(wasteCard, state.pyramid[i])) {
        return { type: "waste-pair", index: i };
      }
    }
  }
  for (let x = 0; x < exposed.length; x++) {
    for (let y = x + 1; y < exposed.length; y++) {
      if (pyramidCardsPair(state.pyramid[exposed[x]], state.pyramid[exposed[y]])) {
        return { type: "pair", a: exposed[x], b: exposed[y] };
      }
    }
  }
  for (const i of exposed) {
    if (pyramidCardSolo(state.pyramid[i])) return { type: "king", index: i };
  }
  if (canDrawPyramid(state)) return { type: "draw" };
  if (canRecyclePyramid(state)) return { type: "recycle" };
  return null;
}

/**
 * Auto-complete: greedily remove every available pair/King, drawing and
 * recycling the stock as needed, until stuck or won. Returns the state
 * unchanged when nothing can be done.
 */
export function autoCompletePyramid(state: PyramidGameState): PyramidGameState {
  let current = state;
  // Safety bound: at most ~2000 actions (24 draws × passes + 28 removals).
  for (let steps = 0; steps < 2000 && !current.won; steps++) {
    const exposed = exposedPyramidCards(current);
    const wasteCard = wasteTop(current);
    let acted = false;

    // 1) Waste top + exposed pyramid pair, or waste King discard.
    if (wasteCard !== null) {
      if (pyramidCardSolo(wasteCard)) {
        const next = discardWasteKing(current);
        if (next) { current = next; acted = true; continue; }
      } else {
        const match = exposed.find((i) => wastePairsWith(wasteCard, current.pyramid[i]));
        if (match !== undefined) {
          const next = removeWasteWithPyramid(current, match);
          if (next) { current = next; acted = true; continue; }
        }
      }
    }
    // 2) Exposed pyramid pair.
    let pairDone = false;
    for (let x = 0; x < exposed.length && !pairDone; x++) {
      for (let y = x + 1; y < exposed.length && !pairDone; y++) {
        const a = exposed[x];
        const b = exposed[y];
        if (!pyramidCardsPair(current.pyramid[a], current.pyramid[b])) continue;
        const next = removePyramidPair(current, a, b);
        if (next) { current = next; pairDone = true; acted = true; }
      }
    }
    if (pairDone) continue;
    // 3) Lone exposed King.
    const king = exposed.find((i) => pyramidCardSolo(current.pyramid[i]));
    if (king !== undefined) {
      const next = removePyramidKing(current, king);
      if (next) { current = next; acted = true; continue; }
    }
    // 4) Draw or recycle.
    const drawn = drawPyramidStock(current);
    if (drawn) { current = drawn; continue; }
    const recycled = recyclePyramidWaste(current);
    if (recycled) { current = recycled; continue; }
    if (!acted) break;
  }
  return current;
}

/**
 * Platform score: the Pyramid score clamped at 0. Used for
 * leaderboards/challenges where a completed game (win or give-up) is recorded.
 */
export function pyramidScore(state: PyramidGameState): number {
  return Math.max(0, state.score);
}

export function serializePyramidGame(state: PyramidGameState): string {
  const payload = {
    d: state.difficulty,
    st: state.stock,
    w: state.waste,
    p: state.pyramid,
    r: state.removed,
    pu: state.passesUsed,
    pl: state.passesLeft,
    m: state.moves,
    s: state.score,
    h: state.history,
  };
  return btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
}

export function parsePyramidGame(difficulty: PyramidDifficulty, data: string | null): PyramidGameState | null {
  if (!data) return null;
  try {
    const decoded = decodeURIComponent(escape(atob(data)));
    const saved = JSON.parse(decoded) as {
      d?: string; st?: number[]; w?: number[]; p?: number[]; r?: boolean[];
      pu?: number; pl?: number; m?: number; s?: number; h?: PyramidSnapshot[];
    };
    if (saved.d !== difficulty) return null;
    const level = PYRAMID_LEVELS[difficulty];
    const intArr = (input: unknown, len?: number): number[] | null =>
      Array.isArray(input)
      && (len === undefined || input.length === len)
      && input.every((v) => Number.isInteger(v) && v >= 0 && v < 52)
        ? [...input] : null;
    const stock = intArr(saved.st);
    const waste = intArr(saved.w);
    const pyramid = intArr(saved.p, PYRAMID_CARDS);
    const removed = Array.isArray(saved.r) && saved.r.length === PYRAMID_CARDS && saved.r.every((v) => typeof v === "boolean")
      ? [...saved.r] as boolean[] : null;
    if (!stock || !waste || !pyramid || !removed) return null;
    // Multiset check: all 52 cards exactly once across pyramid + stock + waste.
    const counts = new Array(52).fill(0);
    for (const c of [...pyramid, ...stock, ...waste]) counts[c] += 1;
    if (counts.some((n) => n !== 1)) return null;
    const passesUsed = Number.isInteger(saved.pu) && (saved.pu as number) >= 0 ? (saved.pu as number) : 0;
    const passesLeft = Number.isInteger(saved.pl) ? (saved.pl as number) : level.maxPasses;
    const moves = Number.isInteger(saved.m) && (saved.m as number) >= 0 ? (saved.m as number) : 0;
    const score = Number.isInteger(saved.s) ? (saved.s as number) : 0;
    const history: PyramidSnapshot[] = Array.isArray(saved.h)
      ? saved.h.filter((snap): snap is PyramidSnapshot =>
          snap && Array.isArray(snap.stock) && Array.isArray(snap.waste)
          && Array.isArray(snap.removed) && snap.removed.length === PYRAMID_CARDS
          && typeof snap.passesUsed === "number" && typeof snap.passesLeft === "number"
          && typeof snap.score === "number")
      : [];
    const state: PyramidGameState = {
      difficulty,
      stock,
      waste,
      pyramid,
      removed,
      passesUsed,
      passesLeft: Number.isInteger(passesLeft) ? passesLeft : level.maxPasses,
      moves,
      score,
      history,
      startedAt: Date.now(),
      finishedAt: null,
      won: false,
    };
    state.won = isPyramidWon(state);
    if (state.won) state.finishedAt = Date.now();
    return state;
  } catch {
    return null;
  }
}
