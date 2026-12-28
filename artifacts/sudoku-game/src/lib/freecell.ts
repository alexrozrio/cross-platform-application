// FreeCell Solitaire engine.
//
// A single 52-card deck is shuffled with a seeded RNG and dealt face-up into
// eight tableau columns (columns 1–4 get 7 cards, 5–8 get 6). Four foundation
// piles build up Ace → King by suit, free cells hold single cards, and
// tableau columns build down in alternating colors. The same seed always
// produces the same deal (daily challenges, duels).
//
// Levels differ only by the number of free cells — the game's core resource.
// Fewer cells = exponentially tighter, but all levels stay winnable:
//   easy   — 6 free cells (gentler than classic)
//   medium — 5 free cells
//   hard   — 4 free cells (classic FreeCell)
//   expert — 3 free cells
//
// Moving a run of N tableau cards requires N − 1 free cells plus enough
// empty columns: max run = (emptyFreeCells + 1) * 2^(emptyTableauColumns).
//
// Scoring: every move +1, each card moved to a foundation +10 (so a full
// foundation pays 100), pulling a card back off a foundation costs 15, and
// winning adds a +700 bonus. The platform score clamps at 0.

import {
  cardRank,
  isRedCard,
  shuffledDeck,
  foundationAccepts,
} from "@/lib/solitaire";

export type FreecellDifficulty = "easy" | "medium" | "hard" | "expert";

export interface FreecellLevel {
  id: FreecellDifficulty;
  label: string;
  freeCells: number; // playable free cells (the difficulty knob)
  parSeconds: number;
  parMoves: number;
  basePoints: number;
  xp: number;
  gems: number;
  mode: "baby" | "adult";
}

export const FREECELL_LEVELS: Record<FreecellDifficulty, FreecellLevel> = {
  easy: { id: "easy", label: "Easy", freeCells: 6, parSeconds: 900, parMoves: 300, basePoints: 400, xp: 1, gems: 1, mode: "baby" },
  medium: { id: "medium", label: "Medium", freeCells: 5, parSeconds: 1200, parMoves: 450, basePoints: 700, xp: 2, gems: 2, mode: "baby" },
  hard: { id: "hard", label: "Hard", freeCells: 4, parSeconds: 1500, parMoves: 600, basePoints: 1100, xp: 3, gems: 3, mode: "adult" },
  expert: { id: "expert", label: "Expert", freeCells: 3, parSeconds: 1800, parMoves: 800, basePoints: 1600, xp: 4, gems: 5, mode: "adult" },
};

export const FREECELL_DIFFICULTIES = Object.keys(FREECELL_LEVELS) as FreecellDifficulty[];

export { cardRank, cardSuit, isRedCard, cardLabel, SUITS, SUIT_SYMBOLS, RANK_LABELS } from "@/lib/solitaire";

const MOVE_POINTS = 1;
const FOUNDATION_POINTS = 10;
const FOUNDATION_TO_TABLEAU_PENALTY = 15;
const WIN_BONUS = 700;

export interface FreecellGameState {
  difficulty: FreecellDifficulty;
  freeCellCount: number;
  /** Free cells, each holding at most one card (null = empty). */
  freeCells: (number | null)[];
  /** Four foundations (one per suit once started), each Ace → King. Top = last. */
  foundations: number[][];
  /** Eight tableau columns, bottom → top. All cards face-up. */
  tableau: number[][];
  moves: number;
  score: number;
  history: FreecellSnapshot[];
  startedAt: number;
  finishedAt: number | null;
  won: boolean;
}

export interface FreecellSnapshot {
  freeCells: (number | null)[];
  foundations: number[][];
  tableau: number[][];
  score: number;
}

/** Deal a new game: columns 1–4 get 7 cards, columns 5–8 get 6, all face-up. */
export function createFreecellGame(difficulty: FreecellDifficulty, seed: number): FreecellGameState {
  const level = FREECELL_LEVELS[difficulty];
  const deck = shuffledDeck(seed);
  const tableau: number[][] = [];
  let idx = 0;
  for (let col = 0; col < 8; col++) {
    const count = col < 4 ? 7 : 6;
    tableau.push(deck.slice(idx, idx + count));
    idx += count;
  }
  return {
    difficulty,
    freeCellCount: level.freeCells,
    freeCells: Array.from({ length: level.freeCells }, () => null),
    foundations: [[], [], [], []],
    tableau,
    moves: 0,
    score: 0,
    history: [],
    startedAt: Date.now(),
    finishedAt: null,
    won: false,
  };
}

function snapshot(state: FreecellGameState): FreecellSnapshot {
  return {
    freeCells: [...state.freeCells],
    foundations: state.foundations.map((f) => [...f]),
    tableau: state.tableau.map((col) => [...col]),
    score: state.score,
  };
}

function withHistory(state: FreecellGameState, patch: Partial<FreecellGameState>): FreecellGameState {
  const next: FreecellGameState = {
    ...state,
    ...patch,
    moves: state.moves + 1,
    history: [...state.history, snapshot(state)],
  };
  if (isFreecellWon(next)) {
    next.won = true;
    next.finishedAt = Date.now();
    next.score += WIN_BONUS;
  }
  return next;
}

/** Top card of a tableau column, or null when empty. */
export function freecellTableauTop(state: FreecellGameState, col: number): number | null {
  const pile = state.tableau[col];
  return pile.length ? pile[pile.length - 1] : null;
}

/** Number of empty free cells. */
export function emptyFreeCells(state: FreecellGameState): number {
  return state.freeCells.filter((c) => c === null).length;
}

/** Number of empty tableau columns. */
export function emptyTableauColumns(state: FreecellGameState): number {
  return state.tableau.filter((col) => col.length === 0).length;
}

/**
 * Flat bonus added to the supermove limit so ordinary 7–8 card sets can move
 * as one stack without leapfrogging through free cells.
 */
const FREECELL_RUN_BONUS = 4;

/**
 * Maximum number of cards that may move as one tableau stack:
 * (empty free cells + 1) × 2^(empty tableau columns) + bonus.
 */
export function freecellMaxRun(state: FreecellGameState): number {
  return (emptyFreeCells(state) + 1) * 2 ** emptyTableauColumns(state) + FREECELL_RUN_BONUS;
}

/**
 * Index where the movable run begins in column `col`: the longest top suffix
 * of descending, alternating-color cards. Returns the column length when the
 * top card cannot join any run (single-card move).
 */
export function freecellRunStart(state: FreecellGameState, col: number): number {
  const pile = state.tableau[col];
  if (pile.length <= 1) return 0;
  let start = pile.length - 1;
  while (start > 0) {
    const upper = pile[start];
    const lower = pile[start - 1];
    // `upper` sits on `lower` legally iff upper is one rank below and opposite color.
    if (cardRank(upper) === cardRank(lower) - 1 && isRedCard(upper) !== isRedCard(lower)) {
      start -= 1;
    } else {
      break;
    }
  }
  return start;
}

/** True when the top `count` cards of column `col` form a movable run. */
export function freecellRunValid(state: FreecellGameState, col: number, count: number): boolean {
  const pile = state.tableau[col];
  if (count < 1 || count > pile.length) return false;
  const start = pile.length - count;
  for (let i = start; i < pile.length - 1; i++) {
    const upper = pile[i + 1];
    const lower = pile[i];
    if (!(cardRank(upper) === cardRank(lower) - 1 && isRedCard(upper) !== isRedCard(lower))) return false;
  }
  return true;
}

/** Can `card` be placed on a tableau column? Any card on empty columns. */
export function canPlaceOnFreecellTableau(card: number, targetTop: number | null): boolean {
  if (targetTop === null) return true;
  return cardRank(targetTop) === cardRank(card) + 1 && isRedCard(card) !== isRedCard(targetTop);
}

/**
 * Move the top `count` cards of tableau column `fromCol` onto column `toCol`.
 * The cards must form a valid descending alternating run no longer than
 * freecellMaxRun(state).
 */
export function moveFreecellTableauToTableau(
  state: FreecellGameState,
  fromCol: number,
  toCol: number,
  count: number,
): FreecellGameState | null {
  if (state.won || fromCol === toCol || fromCol < 0 || fromCol > 7 || toCol < 0 || toCol > 7) return null;
  if (!freecellRunValid(state, fromCol, count)) return null;
  if (count > freecellMaxRun(state)) return null;
  const pile = state.tableau[fromCol];
  const moving = pile.slice(pile.length - count);
  if (!canPlaceOnFreecellTableau(moving[0], freecellTableauTop(state, toCol))) return null;
  const tableau = state.tableau.map((c, i) => {
    if (i === fromCol) return c.slice(0, c.length - count);
    if (i === toCol) return [...c, ...moving];
    return c;
  });
  return withHistory(state, { tableau, score: state.score + MOVE_POINTS });
}

/** Move the top card of tableau column `fromCol` onto foundation slot `slot`. */
export function moveFreecellTableauToFoundation(
  state: FreecellGameState,
  fromCol: number,
  slot: number,
): FreecellGameState | null {
  if (state.won || fromCol < 0 || fromCol > 7 || slot < 0 || slot > 3) return null;
  const pile = state.tableau[fromCol];
  if (!pile.length) return null;
  const card = pile[pile.length - 1];
  if (!foundationAccepts(state.foundations[slot], card)) return null;
  const tableau = state.tableau.map((c, i) => (i === fromCol ? c.slice(0, -1) : c));
  const foundations = state.foundations.map((f, i) => (i === slot ? [...f, card] : f));
  return withHistory(state, { tableau, foundations, score: state.score + FOUNDATION_POINTS });
}

/** Move the top card of tableau column `fromCol` into free cell `cell`. */
export function moveFreecellTableauToFreecell(
  state: FreecellGameState,
  fromCol: number,
  cell: number,
): FreecellGameState | null {
  if (state.won || fromCol < 0 || fromCol > 7 || cell < 0 || cell >= state.freeCellCount) return null;
  if (state.freeCells[cell] !== null) return null;
  const pile = state.tableau[fromCol];
  if (!pile.length) return null;
  const card = pile[pile.length - 1];
  const tableau = state.tableau.map((c, i) => (i === fromCol ? c.slice(0, -1) : c));
  const freeCells = state.freeCells.map((c, i) => (i === cell ? card : c));
  return withHistory(state, { tableau, freeCells, score: state.score + MOVE_POINTS });
}

/** Move the card in free cell `cell` onto tableau column `toCol`. */
export function moveFreecellFreecellToTableau(
  state: FreecellGameState,
  cell: number,
  toCol: number,
): FreecellGameState | null {
  if (state.won || cell < 0 || cell >= state.freeCellCount || toCol < 0 || toCol > 7) return null;
  const card = state.freeCells[cell];
  if (card === null) return null;
  if (!canPlaceOnFreecellTableau(card, freecellTableauTop(state, toCol))) return null;
  const freeCells = state.freeCells.map((c, i) => (i === cell ? null : c));
  const tableau = state.tableau.map((c, i) => (i === toCol ? [...c, card] : c));
  return withHistory(state, { freeCells, tableau, score: state.score + MOVE_POINTS });
}

/** Move the card in free cell `cell` onto foundation slot `slot`. */
export function moveFreecellFreecellToFoundation(
  state: FreecellGameState,
  cell: number,
  slot: number,
): FreecellGameState | null {
  if (state.won || cell < 0 || cell >= state.freeCellCount || slot < 0 || slot > 3) return null;
  const card = state.freeCells[cell];
  if (card === null) return null;
  if (!foundationAccepts(state.foundations[slot], card)) return null;
  const freeCells = state.freeCells.map((c, i) => (i === cell ? null : c));
  const foundations = state.foundations.map((f, i) => (i === slot ? [...f, card] : f));
  return withHistory(state, { freeCells, foundations, score: state.score + FOUNDATION_POINTS });
}

/** Move the card in free cell `from` into empty free cell `to`. */
export function moveFreecellFreecellToFreecell(
  state: FreecellGameState,
  from: number,
  to: number,
): FreecellGameState | null {
  if (state.won || from === to || from < 0 || from >= state.freeCellCount || to < 0 || to >= state.freeCellCount) return null;
  const card = state.freeCells[from];
  if (card === null || state.freeCells[to] !== null) return null;
  const freeCells = state.freeCells.map((c, i) => {
    if (i === from) return null;
    if (i === to) return card;
    return c;
  });
  return withHistory(state, { freeCells, score: state.score + MOVE_POINTS });
}

/** Move the top card of foundation slot `slot` back onto tableau column `toCol`. */
export function moveFreecellFoundationToTableau(
  state: FreecellGameState,
  slot: number,
  toCol: number,
): FreecellGameState | null {
  if (state.won || slot < 0 || slot > 3 || toCol < 0 || toCol > 7) return null;
  const foundation = state.foundations[slot];
  if (!foundation.length) return null;
  const card = foundation[foundation.length - 1];
  if (!canPlaceOnFreecellTableau(card, freecellTableauTop(state, toCol))) return null;
  const foundations = state.foundations.map((f, i) => (i === slot ? f.slice(0, -1) : f));
  const tableau = state.tableau.map((c, i) => (i === toCol ? [...c, card] : c));
  return withHistory(state, {
    foundations,
    tableau,
    score: state.score - FOUNDATION_TO_TABLEAU_PENALTY,
  });
}

export function isFreecellWon(state: FreecellGameState): boolean {
  return state.foundations.reduce((sum, f) => sum + f.length, 0) === 52;
}

/** Fraction of the 52 cards that have reached a foundation (0–1). */
export function freecellProgress(state: FreecellGameState): number {
  return state.foundations.reduce((sum, f) => sum + f.length, 0) / 52;
}

export function undoFreecellMove(state: FreecellGameState): FreecellGameState | null {
  if (state.history.length === 0) return null;
  const prev = state.history[state.history.length - 1];
  return {
    ...state,
    freeCells: prev.freeCells,
    foundations: prev.foundations,
    tableau: prev.tableau,
    score: prev.score,
    moves: Math.max(0, state.moves - 1),
    history: state.history.slice(0, -1),
    finishedAt: null,
    won: false,
  };
}

export function resetFreecellGame(difficulty: FreecellDifficulty, seed: number): FreecellGameState {
  return createFreecellGame(difficulty, seed);
}

/**
 * Greedily move every card that can go to a foundation until none remain.
 * Used by the auto-complete button; safe because foundation moves never
 * block a win in FreeCell.
 */
/** Perform a single auto-finish move, or null when nothing can go up. */
export function autoCompleteFreecellStep(state: FreecellGameState): FreecellGameState | null {
  if (state.won) return null;
  // Tableau tops → any foundation slot.
  for (let col = 0; col < 8; col++) {
    const card = freecellTableauTop(state, col);
    if (card === null) continue;
    for (let slot = 0; slot < 4; slot++) {
      const next = moveFreecellTableauToFoundation(state, col, slot);
      if (next) return next;
    }
  }
  // Free cells → any foundation slot.
  for (let cell = 0; cell < state.freeCellCount; cell++) {
    const card = state.freeCells[cell];
    if (card === null) continue;
    for (let slot = 0; slot < 4; slot++) {
      const next = moveFreecellFreecellToFoundation(state, cell, slot);
      if (next) return next;
    }
  }
  return null;
}

export function autoCompleteFreecell(state: FreecellGameState): FreecellGameState {
  let next = state;
  for (let guard = 0; guard < 200 && !next.won; guard++) {
    const step = autoCompleteFreecellStep(next);
    if (!step) break;
    next = step;
  }
  return next;
}

export type FreecellHint =
  | { kind: "tableau-to-foundation"; fromCol: number; slot: number }
  | { kind: "freecell-to-foundation"; cell: number; slot: number }
  | { kind: "tableau-to-tableau"; fromCol: number; toCol: number; count: number }
  | { kind: "freecell-to-tableau"; cell: number; toCol: number }
  | { kind: "tableau-to-freecell"; fromCol: number; cell: number }
  | { kind: "freecell-to-freecell"; from: number; to: number }
  | { kind: "foundation-to-tableau"; slot: number; toCol: number };

/** Suggest a productive move: foundations first, then freeing buried cards. */
export function suggestFreecellHint(state: FreecellGameState): FreecellHint | null {
  if (state.won) return null;
  // 1) Any card that can go straight to a foundation.
  for (let col = 0; col < 8; col++) {
    const card = freecellTableauTop(state, col);
    if (card === null) continue;
    for (let slot = 0; slot < 4; slot++) {
      if (foundationAccepts(state.foundations[slot], card)) {
        return { kind: "tableau-to-foundation", fromCol: col, slot };
      }
    }
  }
  for (let cell = 0; cell < state.freeCellCount; cell++) {
    const card = state.freeCells[cell];
    if (card === null) continue;
    for (let slot = 0; slot < 4; slot++) {
      if (foundationAccepts(state.foundations[slot], card)) {
        return { kind: "freecell-to-foundation", cell, slot };
      }
    }
  }
  // 2) A tableau move that uncovers a buried card or builds a longer run.
  for (let fromCol = 0; fromCol < 8; fromCol++) {
    const pile = state.tableau[fromCol];
    if (pile.length <= 1) continue;
    const start = freecellRunStart(state, fromCol);
    const count = pile.length - start;
    if (count > freecellMaxRun(state)) continue;
    const bottomCard = pile[start];
    for (let toCol = 0; toCol < 8; toCol++) {
      if (toCol === fromCol) continue;
      if (canPlaceOnFreecellTableau(bottomCard, freecellTableauTop(state, toCol))) {
        return { kind: "tableau-to-tableau", fromCol, toCol, count };
      }
    }
  }
  // 3) Free a buried card: move a tableau top into an empty free cell.
  if (emptyFreeCells(state) > 0) {
    for (let fromCol = 0; fromCol < 8; fromCol++) {
      if (state.tableau[fromCol].length > 1) {
        const cell = state.freeCells.findIndex((c) => c === null);
        if (cell >= 0) return { kind: "tableau-to-freecell", fromCol, cell };
      }
    }
  }
  // 4) Any legal tableau move at all.
  for (let fromCol = 0; fromCol < 8; fromCol++) {
    const pile = state.tableau[fromCol];
    if (!pile.length) continue;
    const top = pile[pile.length - 1];
    for (let toCol = 0; toCol < 8; toCol++) {
      if (toCol === fromCol) continue;
      if (canPlaceOnFreecellTableau(top, freecellTableauTop(state, toCol))) {
        return { kind: "tableau-to-tableau", fromCol, toCol, count: 1 };
      }
    }
  }
  return null;
}

/** Platform score: raw score clamped at zero. */
export function freecellScore(state: FreecellGameState): number {
  return Math.max(0, state.score);
}

export function serializeFreecellGame(state: FreecellGameState): string {
  const payload = {
    d: state.difficulty,
    fc: state.freeCellCount,
    free: state.freeCells,
    f: state.foundations,
    t: state.tableau,
    m: state.moves,
    s: state.score,
    h: state.history,
  };
  return btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
}

export function parseFreecellGame(difficulty: FreecellDifficulty, data: string | null): FreecellGameState | null {
  if (!data) return null;
  try {
    const decoded = decodeURIComponent(escape(atob(data)));
    const saved = JSON.parse(decoded) as {
      d?: string; fc?: number; free?: (number | null)[]; f?: number[][]; t?: number[][];
      m?: number; s?: number; h?: FreecellSnapshot[];
    };
    if (saved.d !== difficulty) return null;
    const level = FREECELL_LEVELS[difficulty];
    const freeCellCount = Number.isInteger(saved.fc) ? (saved.fc as number) : level.freeCells;
    if (freeCellCount < 1 || freeCellCount > 8) return null;
    const intOrNull = (v: unknown): number | null | undefined =>
      v === null ? null : Number.isInteger(v) && (v as number) >= 0 && (v as number) < 52 ? (v as number) : undefined;
    const freeCells = Array.isArray(saved.free) && saved.free.length === freeCellCount
      ? saved.free.map(intOrNull)
      : null;
    if (!freeCells || freeCells.some((c) => c === undefined)) return null;
    const foundations = Array.isArray(saved.f) && saved.f.length === 4 && saved.f.every((col) => Array.isArray(col) && col.every((c) => Number.isInteger(c) && c >= 0 && c < 52))
      ? (saved.f as number[][]).map((col) => [...col])
      : null;
    const tableau = Array.isArray(saved.t) && saved.t.length === 8
      ? saved.t.map((col) => (Array.isArray(col) && col.every((c) => Number.isInteger(c) && c >= 0 && c < 52) ? [...col] : null))
      : null;
    if (!foundations || !tableau || tableau.some((col) => col === null)) return null;
    const cols = tableau as number[][];
    // Multiset check: exactly the 52 unique cards.
    const seen = new Set<number>();
    const all = [...(freeCells as (number | null)[]).filter((c): c is number => c !== null), ...foundations.flat(), ...cols.flat()];
    if (all.length !== 52) return null;
    for (const c of all) {
      if (seen.has(c)) return null;
      seen.add(c);
    }
    const history = (Array.isArray(saved.h) ? saved.h : []).map((snap) => ({
      freeCells: Array.isArray(snap.freeCells) && snap.freeCells.length === freeCellCount
        ? snap.freeCells.map((c) => (c === null ? null : Number.isInteger(c) && c >= 0 && c < 52 ? c : null))
        : Array.from({ length: freeCellCount }, () => null),
      foundations: Array.isArray(snap.foundations) && snap.foundations.length === 4 ? snap.foundations.map((f) => [...f]) : [[], [], [], []],
      tableau: Array.isArray(snap.tableau) && snap.tableau.length === 8 ? snap.tableau.map((c) => [...c]) : [[], [], [], [], [], [], [], []],
      score: Number(snap.score) || 0,
    }));
    const probe: FreecellGameState = {
      difficulty,
      freeCellCount,
      freeCells: freeCells as (number | null)[],
      foundations,
      tableau: cols,
      moves: 0,
      score: Number(saved.s) || 0,
      history: [],
      startedAt: Date.now(),
      finishedAt: null,
      won: false,
    };
    return {
      ...probe,
      moves: Number.isInteger(saved.m) ? Math.max(0, saved.m as number) : 0,
      history,
      won: isFreecellWon(probe),
      finishedAt: isFreecellWon(probe) ? Date.now() : null,
    };
  } catch {
    return null;
  }
}

export function freecellDealForSeed(difficulty: FreecellDifficulty, seed: number): FreecellGameState {
  return createFreecellGame(difficulty, seed);
}
