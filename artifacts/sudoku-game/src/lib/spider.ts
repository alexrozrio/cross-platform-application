// Spider Solitaire engine.
//
// Two decks (104 cards) shuffled with a seeded RNG. The tableau holds 54
// cards across 10 columns — columns 1–4 get 6 cards, columns 5–10 get 5,
// only the top card of each column face-up. The remaining 50 cards form the
// stock, dealt in packets of 10 (one face-up card per column) — only when
// no column is empty.
//
// Cards build down in rank regardless of suit, but a multi-card sequence can
// only move as a unit when every card shares one suit in consecutive
// descending order. Any card or valid sequence may fill an empty column.
// A complete King→Ace run of a single suit is lifted off automatically;
// clearing all eight runs wins the game. The same seed always produces the
// same deal (daily challenges, duels).
//
// Levels differ by suit count, tableau depth and stock deals:
//   easy   — 1 suit, 54-card tableau, 5 stock deals
//   medium — 2 suits, 54-card tableau, 5 stock deals
//   hard   — 4 suits, 54-card tableau, 5 stock deals
//   expert — 4 suits, 64-card tableau, 4 stock deals
//
// Deals are generated as same-suit King→Ace run chunks (seeded order) and
// verified with an auto-play probe, so easy/medium/hard deals are practically
// always finishable; expert falls back to the best-progress structured deal.
//
// Scoring: tableau move +5 · completed run +500 · win bonus +700.
// The in-game score can go negative mid-game; the platform score clamps
// it at 0.

export type SpiderDifficulty = "easy" | "medium" | "hard" | "expert";

export interface SpiderLevel {
  id: SpiderDifficulty;
  label: string;
  suitCount: number; // 1, 2 or 4 distinct suits in play
  tableauCards: number; // 54 (standard) or 64 (expert)
  stockDeals: number; // packets of 10 cards dealt from the stock
  parSeconds: number;
  parMoves: number;
  basePoints: number;
  xp: number;
  gems: number;
  mode: "baby" | "adult";
}

export const SPIDER_LEVELS: Record<SpiderDifficulty, SpiderLevel> = {
  easy: { id: "easy", label: "Easy", suitCount: 1, tableauCards: 54, stockDeals: 5, parSeconds: 900, parMoves: 250, basePoints: 400, xp: 1, gems: 1, mode: "baby" },
  medium: { id: "medium", label: "Medium", suitCount: 2, tableauCards: 54, stockDeals: 5, parSeconds: 1200, parMoves: 400, basePoints: 700, xp: 2, gems: 2, mode: "baby" },
  hard: { id: "hard", label: "Hard", suitCount: 4, tableauCards: 54, stockDeals: 5, parSeconds: 1500, parMoves: 550, basePoints: 1100, xp: 3, gems: 3, mode: "adult" },
  expert: { id: "expert", label: "Expert", suitCount: 4, tableauCards: 64, stockDeals: 4, parSeconds: 1800, parMoves: 650, basePoints: 1600, xp: 4, gems: 5, mode: "adult" },
};

export const SPIDER_DIFFICULTIES = Object.keys(SPIDER_LEVELS) as SpiderDifficulty[];

// Card encoding: 0–51, identical to Klondike — rank = card % 13
// (0 = Ace … 12 = King), suit = floor(card / 13)
// (0 = hearts, 1 = diamonds, 2 = clubs, 3 = spades). Two decks are used, so
// each (suit, rank) pair appears copiesPer times; copies are interchangeable.
export const SUITS = ["hearts", "diamonds", "clubs", "spades"] as const;
export const SUIT_SYMBOLS = ["♥", "♦", "♣", "♠"] as const;
export const RANK_LABELS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"] as const;

/** Suit indices in play for a level. 1 suit = spades, 2 suits adds hearts,
 *  4 suits uses the full deck. */
export function spiderSuitPool(suitCount: number): number[] {
  if (suitCount <= 1) return [3];
  if (suitCount === 2) return [3, 0];
  return [0, 1, 2, 3];
}

/** Copies of each (suit, rank) pair: 8 / suitCount (8, 4 or 2). */
export function spiderCopiesPer(suitCount: number): number {
  return 8 / spiderSuitPool(suitCount).length;
}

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

export interface SpiderGameState {
  difficulty: SpiderDifficulty;
  suitCount: number;
  /** Stock cards not yet dealt, bottom → top. Dealt packets take from the end. */
  stock: number[];
  /** Ten tableau columns, bottom → top. */
  tableau: number[][];
  /** Per column, how many leading cards are still face-down. */
  tableauHidden: number[];
  /** Completed same-suit King→Ace runs removed from play (0–8). */
  foundationsCleared: number;
  moves: number;
  score: number;
  history: SpiderSnapshot[];
  startedAt: number;
  finishedAt: number | null;
  won: boolean;
}

export interface SpiderSnapshot {
  stock: number[];
  tableau: number[][];
  tableauHidden: number[];
  foundationsCleared: number;
  score: number;
}

const WIN_BONUS = 700;
const MOVE_POINTS = 5;
const FOUNDATION_POINTS = 500;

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

/** Build the 104-card deck for a suit count and Fisher–Yates shuffle it. */
export function shuffledSpiderDeck(seed: number, suitCount: number): number[] {
  const copies = spiderCopiesPer(suitCount);
  const deck: number[] = [];
  for (const suit of spiderSuitPool(suitCount)) {
    for (let rank = 0; rank < 13; rank++) {
      for (let copy = 0; copy < copies; copy++) deck.push(suit * 13 + rank);
    }
  }
  const rand = mulberry32(seed >>> 0);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

/** Cards per tableau column: first 4 columns get one extra card. */
export function spiderTableauSizes(tableauCards: number): number[] {
  const per = tableauCards / 10;
  return Array.from({ length: 10 }, (_, i) => (i < 4 ? Math.ceil(per) : Math.floor(per)));
}

/**
 * Structured deck for winnable deals: each suit contributes `copies`
 * consecutive King->Ace runs (one copy of each rank per run). Runs are
 * interleaved in seeded random order so dealt cards look shuffled while
 * preserving each run's descending order (which keeps deals auto-play friendly).
 */
export function structuredSpiderDeck(seed: number, suitCount: number): number[] {
  const rand = mulberry32(seed >>> 0);
  const pool = [...spiderSuitPool(suitCount)];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const copies = spiderCopiesPer(suitCount);
  const runs: number[][] = [];
  for (const suit of pool) {
    for (let run = 0; run < copies; run++) {
      const seq: number[] = [];
      for (let rank = 12; rank >= 0; rank--) seq.push(suit * 13 + rank);
      runs.push(seq);
    }
  }
  for (let i = runs.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [runs[i], runs[j]] = [runs[j], runs[i]];
  }
  // Interleave cards from runs so the deal is not visibly ordered.
  const deck: number[] = [];
  const pos = Array.from({ length: runs.length }, () => 0);
  let remaining = runs.reduce((n, run) => n + run.length, 0);
  while (remaining > 0) {
    let pick = Math.floor(rand() * remaining);
    for (let r = 0; r < runs.length; r++) {
      const left = runs[r].length - pos[r];
      if (left <= 0) continue;
      if (pick < left) {
        deck.push(runs[r][pos[r]++]);
        remaining--;
        break;
      }
      pick -= left;
    }
  }
  return deck;
}

/** Deal a prepared 104-card deck into tableau + stock for a level. */
function dealSpiderDeck(deck: number[], level: SpiderLevel): SpiderGameState {
  const tableau: number[][] = [];
  const tableauHidden: number[] = [];
  let idx = 0;
  for (const count of spiderTableauSizes(level.tableauCards)) {
    tableau.push(deck.slice(idx, idx + count));
    tableauHidden.push(count - 1); // all but the top card face-down
    idx += count;
  }
  return {
    difficulty: level.id,
    suitCount: level.suitCount,
    // Only stockDeals packets enter play; the rest of the deck is unused.
    stock: deck.slice(idx, idx + level.stockDeals * 10),
    tableau,
    tableauHidden,
    foundationsCleared: 0,
    moves: 0,
    score: 0,
    history: [],
    startedAt: Date.now(),
    finishedAt: null,
    won: false,
  };
}

// ---------------------------------------------------------------------------
// Deal winnability probe — a greedy auto-player used at deal time to prefer
// deals that can actually be finished. Not used during play.
// ---------------------------------------------------------------------------

interface SpiderAutoMove {
  from: number;
  to: number;
  startIdx: number;
  score: number;
}

const SPIDER_AUTO_W = {
  uncover: 100,
  suitMatch: 150,
  emptyCol: -20,
  kingEmpty: 20,
  splitRun: -300,
  stackSize: -2,
};
// Deal the stock instead of making a move weaker than this.
const SPIDER_AUTO_DEAL_THRESHOLD = 60;
const SPIDER_AUTO_MAX_MOVES = 4000;

/** Longest same-suit consecutive-descending face-up suffix ending at top. */
function spiderTailSequence(state: SpiderGameState, col: number): { suit: number; length: number } {
  const pile = state.tableau[col];
  const start = state.tableauHidden[col];
  if (pile.length <= start) return { suit: -1, length: 0 };
  const top = pile[pile.length - 1];
  const suit = cardSuit(top);
  let length = 1;
  for (let i = pile.length - 2; i >= start; i--) {
    if (cardSuit(pile[i]) === suit && cardRank(pile[i]) === cardRank(pile[i + 1]) + 1) length++;
    else break;
  }
  return { suit, length };
}

function spiderAutoMoves(state: SpiderGameState): SpiderAutoMove[] {
  const moves: SpiderAutoMove[] = [];
  for (let from = 0; from < 10; from++) {
    const hidden = state.tableauHidden[from];
    const pile = state.tableau[from];
    for (let startIdx = hidden; startIdx < pile.length; startIdx++) {
      const moving = pile.slice(startIdx);
      if (!isMovableSpiderStack(moving)) continue;
      const bottomCard = moving[0];
      for (let to = 0; to < 10; to++) {
        if (to === from) continue;
        const targetTop = tableauTop(state, to);
        if (!canPlaceOnTableau(bottomCard, targetTop)) continue;
        let score = 0;
        if (startIdx === hidden && hidden > 0) score += SPIDER_AUTO_W.uncover;
        if (targetTop !== null) {
          if (cardSuit(bottomCard) === cardSuit(targetTop)) score += SPIDER_AUTO_W.suitMatch;
          const tail = spiderTailSequence(state, to);
          if (tail.suit === cardSuit(bottomCard) && tail.length > 1) score += SPIDER_AUTO_W.suitMatch;
          if (tail.suit !== cardSuit(bottomCard) && tail.length > 1) score -= SPIDER_AUTO_W.suitMatch;
        } else {
          score += SPIDER_AUTO_W.emptyCol;
          if (cardRank(bottomCard) === 12) score += SPIDER_AUTO_W.kingEmpty;
        }
        if (startIdx > hidden) {
          const below = pile[startIdx - 1];
          if (
            cardSuit(below) === cardSuit(moving[0]) &&
            cardRank(below) === cardRank(moving[0]) + 1
          ) {
            score += SPIDER_AUTO_W.splitRun;
          }
        }
        score += SPIDER_AUTO_W.stackSize * moving.length;
        moves.push({ from, to, startIdx, score });
      }
    }
  }
  return moves;
}

function spiderAutoKey(state: SpiderGameState): string {
  return JSON.stringify([state.tableau, state.tableauHidden, state.stock, state.foundationsCleared]);
}

function spiderAutoApply(state: SpiderGameState, m: SpiderAutoMove): SpiderGameState | null {
  const next = moveSpiderTableauToTableau(state, m.from, m.to, m.startIdx, { collect: false });
  return next ? collectSpiderRuns(next) : null;
}

function spiderAutoPlayOnce(state: SpiderGameState, rand: () => number, topK: number): SpiderGameState {
  let s = state;
  const seen = new Set<string>([spiderAutoKey(s)]);
  let guard = 0;
  while (!s.won && guard++ < SPIDER_AUTO_MAX_MOVES) {
    const canDeal = s.stock.length >= 10 && s.tableau.every((c) => c.length > 0);
    const moves = spiderAutoMoves(s).sort((a, b) => b.score - a.score);
    if (canDeal && (moves.length === 0 || moves[0].score < SPIDER_AUTO_DEAL_THRESHOLD)) {
      const dealt = dealSpiderStock(s, { collect: false });
      if (!dealt) break;
      const next = collectSpiderRuns(dealt);
      const key = spiderAutoKey(next);
      if (seen.has(key)) break;
      seen.add(key);
      s = next;
      continue;
    }
    const pool = moves.slice(0, Math.min(topK, moves.length));
    const order = pool.map((m) => ({ m, r: rand() })).sort((a, b) => a.r - b.r);
    let advanced = false;
    for (const { m } of order) {
      const next = spiderAutoApply(s, m);
      if (!next) continue;
      const key = spiderAutoKey(next);
      if (seen.has(key)) continue;
      seen.add(key);
      s = next;
      advanced = true;
      break;
    }
    if (advanced) continue;
    if (canDeal) {
      const dealt = dealSpiderStock(s, { collect: false });
      if (!dealt) break;
      const next = collectSpiderRuns(dealt);
      const key = spiderAutoKey(next);
      if (seen.has(key)) break;
      seen.add(key);
      s = next;
      continue;
    }
    break;
  }
  return s;
}

/**
 * Probe a deal with several randomized greedy playthroughs.
 * Returns the best outcome: `won` if any attempt finished, otherwise the
 * highest number of foundation runs cleared.
 */
export function spiderAutoPlayProbe(
  state: SpiderGameState,
  attempts: number,
): { won: boolean; cleared: number } {
  let best = state.foundationsCleared;
  for (let i = 0; i < attempts; i++) {
    const rand = mulberry32((0x9e3779b9 + i * 2654435761) >>> 0);
    const end = spiderAutoPlayOnce(state, rand, 6);
    if (end.won) return { won: true, cleared: 8 };
    if (end.foundationsCleared > best) best = end.foundationsCleared;
  }
  return { won: best >= 8, cleared: best };
}

/** Deal a new game across the level's tableau size and stock deal count. */
export function createSpiderGame(difficulty: SpiderDifficulty, seed: number): SpiderGameState {
  const level = SPIDER_LEVELS[difficulty];
  // Candidate decks: structured run-chunk deals (usually winnable) with
  // deterministic per-attempt seed variation; verify with the auto-player
  // and keep the first deal it can finish, else the best-progress deal.
  const maxCandidates = difficulty === "expert" ? 8 : 12;
  const attempts = difficulty === "expert" ? 8 : 12;
  let best: SpiderGameState | null = null;
  let bestCleared = -1;
  for (let attempt = 0; attempt < maxCandidates; attempt++) {
    const deck = structuredSpiderDeck((seed + attempt * 7919) >>> 0, level.suitCount);
    const candidate = dealSpiderDeck(deck, level);
    const probe = spiderAutoPlayProbe(candidate, attempts);
    if (probe.won) return candidate;
    if (probe.cleared > bestCleared) {
      bestCleared = probe.cleared;
      best = candidate;
    }
  }
  return best ?? dealSpiderDeck(shuffledSpiderDeck(seed, level.suitCount), level);
}

function snapshot(state: SpiderGameState): SpiderSnapshot {
  return {
    stock: [...state.stock],
    tableau: state.tableau.map((col) => [...col]),
    tableauHidden: [...state.tableauHidden],
    foundationsCleared: state.foundationsCleared,
    score: state.score,
  };
}

/** Top 13 cards of a column form a same-suit King→Ace run? */
function columnHasCompleteRun(col: number[]): boolean {
  if (col.length < 13) return false;
  const run = col.slice(col.length - 13);
  const suit = cardSuit(run[0]);
  // run[0] is the bottom of the sequence — must be King; top must be Ace.
  if (cardRank(run[0]) !== 12 || cardRank(run[12]) !== 0) return false;
  for (let i = 0; i < 13; i++) {
    if (cardSuit(run[i]) !== suit || cardRank(run[i]) !== 12 - i) return false;
  }
  return true;
}

/** Remove every complete same-suit run sitting on top of the tableau. */
function applyCollections(state: SpiderGameState): { state: SpiderGameState; cleared: number } {
  let cleared = 0;
  let score = state.score;
  const tableau = state.tableau.map((col) => [...col]);
  for (let col = 0; col < 10; col++) {
    // The run's 13 cards must all be face-up — hidden cards sit at the
    // bottom of the column, so hidden count must leave them all exposed.
    while (tableau[col].length >= 13 && state.tableauHidden[col] <= tableau[col].length - 13 && columnHasCompleteRun(tableau[col])) {
      tableau[col] = tableau[col].slice(0, -13);
      cleared += 1;
      score += FOUNDATION_POINTS;
    }
  }
  if (cleared === 0) return { state, cleared: 0 };
  const tableauHidden = [...state.tableauHidden];
  for (let col = 0; col < 10; col++) {
    if (tableau[col].length === 0) tableauHidden[col] = 0;
    else {
      tableauHidden[col] = Math.min(tableauHidden[col], tableau[col].length);
      // Collection exposed a face-down top card — flip it face-up.
      if (tableauHidden[col] === tableau[col].length) tableauHidden[col] -= 1;
    }
  }
  return {
    state: {
      ...state,
      tableau,
      tableauHidden,
      foundationsCleared: state.foundationsCleared + cleared,
      score,
    },
    cleared,
  };
}

function withHistory(state: SpiderGameState, patch: Partial<SpiderGameState>, collect = true): SpiderGameState {
  const merged: SpiderGameState = { ...state, ...patch, moves: state.moves + 1 };
  const collected = collect ? applyCollections(merged) : { state: merged, cleared: 0 };
  const next: SpiderGameState = {
    ...collected.state,
    moves: merged.moves,
    history: [...state.history, snapshot(state)],
  };
  if (isSpiderWon(next)) {
    next.won = true;
    next.finishedAt = Date.now();
    next.score += WIN_BONUS;
  }
  return next;
}

/**
 * Complete same-suit K→A runs currently sitting on tableau tops, bottom→top
 * card order per run. Mirrors what applyCollections would remove — used to
 * animate run clearing before committing the collection.
 */
export interface SpiderTableauRun {
  col: number;
  startIdx: number; // column index of the run's King (bottom of run)
  cards: number[]; // 13 cards, index 0 = King (bottom of run), 12 = Ace (top)
}

export function spiderTableauRuns(state: SpiderGameState): SpiderTableauRun[] {
  const runs: SpiderTableauRun[] = [];
  for (let col = 0; col < 10; col++) {
    const pile = state.tableau[col];
    let offset = 0;
    while (
      pile.length - offset >= 13 &&
      state.tableauHidden[col] <= pile.length - offset - 13
    ) {
      const startIdx = pile.length - offset - 13;
      const top13 = pile.slice(startIdx, pile.length - offset);
      if (!columnHasCompleteRun(top13)) break;
      runs.push({ col, startIdx, cards: top13 });
      offset += 13;
    }
  }
  return runs;
}

/** Commit deferred run collections (score bonus + win check). */
export function collectSpiderRuns(state: SpiderGameState): SpiderGameState {
  const collected = applyCollections(state);
  const next: SpiderGameState = { ...collected.state, moves: state.moves };
  if (isSpiderWon(next)) {
    next.won = true;
    next.finishedAt = Date.now();
    next.score += WIN_BONUS;
  }
  return next;
}

/** Top card of a tableau column, or null when empty. */
export function tableauTop(state: SpiderGameState, col: number): number | null {
  const pile = state.tableau[col];
  return pile.length ? pile[pile.length - 1] : null;
}

/** True when every card in the column is face-up. */
export function tableauRevealed(state: SpiderGameState, col: number): boolean {
  return state.tableauHidden[col] === 0;
}

/** Index of the first face-up card in a column (cards below are face-down). */
export function tableauFaceUpStart(state: SpiderGameState, col: number): number {
  return state.tableauHidden[col];
}

/**
 * Can the face-up stack `cards` (bottom → top) move as a unit?
 * A single card always can; longer stacks must be one suit in consecutive
 * descending rank order.
 */
export function isMovableSpiderStack(cards: number[]): boolean {
  if (cards.length <= 1) return true;
  const suit = cardSuit(cards[0]);
  for (let i = 1; i < cards.length; i++) {
    if (cardSuit(cards[i]) !== suit || cardRank(cards[i]) !== cardRank(cards[i - 1]) - 1) return false;
  }
  return true;
}

/**
 * Can `card` (the bottom card of a moving stack) be placed on a tableau
 * column? Any card may fill an empty column; otherwise the target top must
 * be exactly one rank higher (suit does not matter).
 */
export function canPlaceOnTableau(card: number, targetTop: number | null): boolean {
  if (targetTop === null) return true;
  return cardRank(targetTop) === cardRank(card) + 1;
}

/** Deal one stock packet: one face-up card onto each of the 10 columns. */
export function dealSpiderStock(state: SpiderGameState, opts?: { collect?: boolean }): SpiderGameState | null {
  if (state.won || state.stock.length < 10) return null;
  // Standard Spider rule: no empty column may exist when dealing.
  if (state.tableau.some((col) => col.length === 0)) return null;
  const deal = state.stock.slice(state.stock.length - 10);
  const stock = state.stock.slice(0, state.stock.length - 10);
  const tableau = state.tableau.map((col, i) => [...col, deal[i]]);
  return withHistory(state, { stock, tableau }, opts?.collect !== false);
}

/** Move a face-up tableau stack (from `startIdx` to top) onto column `toCol`. */
export function moveSpiderTableauToTableau(
  state: SpiderGameState,
  fromCol: number,
  toCol: number,
  startIdx: number,
  opts?: { collect?: boolean },
): SpiderGameState | null {
  if (state.won || fromCol === toCol) return null;
  const pile = state.tableau[fromCol];
  if (startIdx < state.tableauHidden[fromCol] || startIdx >= pile.length) return null;
  const moving = pile.slice(startIdx);
  if (!isMovableSpiderStack(moving)) return null;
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
  return withHistory(state, { tableau, tableauHidden, score: state.score + MOVE_POINTS }, opts?.collect !== false);
}

export function isSpiderWon(state: SpiderGameState): boolean {
  return state.foundationsCleared >= 8;
}

/** Fraction of the 104 cards cleared to foundations (0–1). */
export function spiderProgress(state: SpiderGameState): number {
  return state.foundationsCleared / 8;
}

export function undoSpiderMove(state: SpiderGameState): SpiderGameState | null {
  if (state.history.length === 0) return null;
  const prev = state.history[state.history.length - 1];
  return {
    ...state,
    stock: prev.stock,
    tableau: prev.tableau,
    tableauHidden: prev.tableauHidden,
    foundationsCleared: prev.foundationsCleared,
    score: prev.score,
    moves: Math.max(0, state.moves - 1),
    history: state.history.slice(0, -1),
    won: false,
    finishedAt: null,
  };
}

/** Restart from the initial deal (keeps seed/difficulty, clears history). */
export function resetSpiderGame(difficulty: SpiderDifficulty, seed: number): SpiderGameState {
  return createSpiderGame(difficulty, seed);
}

/**
 * Auto-complete: Spider has no waste or manual foundations — completed runs
 * are collected automatically after every move. Returns the state unchanged;
 * kept for API parity with the other game engines.
 */
export function autoCompleteSpider(state: SpiderGameState): SpiderGameState {
  return state;
}

export type SpiderHint =
  | { type: "deal" }
  | { type: "tableau-tableau"; fromCol: number; toCol: number; startIdx: number };

/**
 * Suggest a move: prefer tableau plays that reveal a face-down card or
 * extend a same-suit run, then any legal move, then a stock deal.
 * Returns null when the game is won or completely stuck.
 */
export function suggestSpiderHint(state: SpiderGameState): SpiderHint | null {
  if (state.won) return null;
  // Pass 0: moves that uncover a face-down card. Pass 1: any legal move.
  for (let pass = 0; pass < 2; pass++) {
    for (let from = 0; from < 10; from++) {
      const hidden = state.tableauHidden[from];
      const pile = state.tableau[from];
      for (let startIdx = hidden; startIdx < pile.length; startIdx++) {
        const uncovers = startIdx === hidden && hidden > 0;
        if ((pass === 0) !== uncovers) continue;
        const moving = pile.slice(startIdx);
        if (!isMovableSpiderStack(moving)) continue;
        const bottomCard = moving[0];
        for (let to = 0; to < 10; to++) {
          if (to === from) continue;
          if (canPlaceOnTableau(bottomCard, tableauTop(state, to))) {
            return { type: "tableau-tableau", fromCol: from, toCol: to, startIdx };
          }
        }
      }
    }
  }
  if (state.stock.length >= 10 && state.tableau.every((col) => col.length > 0)) {
    return { type: "deal" };
  }
  return null;
}

/**
 * Platform score: the Spider score clamped at 0. Used for
 * leaderboards/challenges where a completed game (win or give-up) is recorded.
 */
export function spiderScore(state: SpiderGameState): number {
  return Math.max(0, state.score);
}

export function serializeSpiderGame(state: SpiderGameState): string {
  const payload = {
    d: state.difficulty,
    su: state.suitCount,
    st: state.stock,
    t: state.tableau,
    th: state.tableauHidden,
    fc: state.foundationsCleared,
    m: state.moves,
    s: state.score,
    h: state.history,
  };
  return btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
}

export function parseSpiderGame(difficulty: SpiderDifficulty, data: string | null): SpiderGameState | null {
  if (!data) return null;
  try {
    const decoded = decodeURIComponent(escape(atob(data)));
    const saved = JSON.parse(decoded) as {
      d?: string; su?: number; st?: number[]; t?: number[][]; th?: number[];
      fc?: number; m?: number; s?: number; h?: SpiderSnapshot[];
    };
    if (saved.d !== difficulty) return null;
    const level = SPIDER_LEVELS[difficulty];
    const suitCount: number = Number.isInteger(saved.su) ? (saved.su as number) : level.suitCount;
    const intArr = (input: unknown): number[] | null =>
      Array.isArray(input) && input.every((v) => Number.isInteger(v) && v >= 0 && v < 52) ? [...input] : null;
    const stock = intArr(saved.st);
    const tableauHidden = Array.isArray(saved.th) && saved.th.length === 10 && saved.th.every((v) => Number.isInteger(v) && v >= 0)
      ? [...saved.th]
      : null;
    const tableau = Array.isArray(saved.t) && saved.t.length === 10
      ? saved.t.map((col) => intArr(col))
      : null;
    if (!stock || !tableau || !tableau.every(Boolean) || !tableauHidden) return null;
    // Multiset check: 104 cards total; each (suit, rank) appears exactly
    // copiesPer times for suits in play and never for suits out of play.
    const counts = new Array(52).fill(0);
    const tableauCols = tableau as number[][];
    const all = [...stock, ...tableauCols.flat()];
    for (const c of all) counts[c] += 1;
    if (all.length !== 104) return null;
    const copies = spiderCopiesPer(suitCount);
    const pool = new Set(spiderSuitPool(suitCount));
    for (let suit = 0; suit < 4; suit++) {
      for (let rank = 0; rank < 13; rank++) {
        const expected = pool.has(suit) ? copies : 0;
        if (counts[suit * 13 + rank] !== expected) return null;
      }
    }
    // Hidden counts must not exceed column lengths.
    if (tableauHidden.some((h, i) => h > tableauCols[i]!.length)) return null;
    const history = (Array.isArray(saved.h) ? saved.h : []).map((snap) => ({
      stock: intArr(snap.stock) ?? [],
      tableau: Array.isArray(snap.tableau) && snap.tableau.length === 10 ? snap.tableau.map((c) => intArr(c) ?? []) : [[], [], [], [], [], [], [], [], [], []],
      tableauHidden: Array.isArray(snap.tableauHidden) && snap.tableauHidden.length === 10 ? [...snap.tableauHidden] : [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      foundationsCleared: Number.isInteger(snap.foundationsCleared) ? snap.foundationsCleared : 0,
      score: Number(snap.score) || 0,
    }));
    const probe: SpiderGameState = {
      difficulty,
      suitCount,
      stock,
      tableau: tableauCols,
      tableauHidden,
      foundationsCleared: Number.isInteger(saved.fc) ? Math.min(8, Math.max(0, saved.fc as number)) : 0,
      moves: 0,
      score: Number(saved.s) || 0,
      history: [],
      startedAt: Date.now(),
      finishedAt: null,
      won: false,
    };
    const won = isSpiderWon(probe);
    return { ...probe, won, finishedAt: won ? Date.now() : null, history };
  } catch {
    return null;
  }
}
