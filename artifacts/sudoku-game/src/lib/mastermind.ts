// Mastermind engine: a hidden ordered code is cracked by submitting guesses.
// Each guess returns exact matches (right symbol, right position) and
// misplaced matches (right symbol, wrong position), with standard duplicate
// handling. Codes are deterministic per difficulty + seed so daily
// challenges and friend duels share the same secret.

export type MastermindDifficulty = "easy" | "medium" | "hard" | "expert";
export type MastermindVariant = "numbers" | "colors" | "letters" | "icons";
export type MastermindStatus = "playing" | "won" | "lost";

export interface MastermindLevel {
  difficulty: MastermindDifficulty;
  label: string;
  description: string;
  codeLength: number;
  symbolCount: number;
  maxGuesses: number;
  parSeconds: number;
  basePoints: number;
  xp: number;
  gems: number;
  mode: "baby" | "adult";
}

export const MASTERMIND_LEVELS: Record<MastermindDifficulty, MastermindLevel> = {
  easy: {
    difficulty: "easy",
    label: "Easy",
    description: "4 pegs · 4 symbols · 12 tries",
    codeLength: 4,
    symbolCount: 4,
    maxGuesses: 12,
    parSeconds: 120,
    basePoints: 250,
    xp: 1,
    gems: 1,
    mode: "baby",
  },
  medium: {
    difficulty: "medium",
    label: "Medium",
    description: "4 pegs · 5 symbols · 12 tries",
    codeLength: 4,
    symbolCount: 5,
    maxGuesses: 12,
    parSeconds: 180,
    basePoints: 450,
    xp: 2,
    gems: 2,
    mode: "baby",
  },
  hard: {
    difficulty: "hard",
    label: "Hard",
    description: "5 pegs · 6 symbols · 12 tries",
    codeLength: 5,
    symbolCount: 6,
    maxGuesses: 12,
    parSeconds: 300,
    basePoints: 800,
    xp: 3,
    gems: 3,
    mode: "adult",
  },
  expert: {
    difficulty: "expert",
    label: "Expert",
    description: "5 pegs · 7 symbols · 12 tries",
    codeLength: 5,
    symbolCount: 7,
    maxGuesses: 12,
    parSeconds: 420,
    basePoints: 1600,
    xp: 4,
    gems: 5,
    mode: "adult",
  },
};

export const MASTERMIND_DIFFICULTIES = Object.keys(MASTERMIND_LEVELS) as MastermindDifficulty[];

export function mastermindLevelById(id: string): MastermindLevel | undefined {
  return MASTERMIND_LEVELS[id as MastermindDifficulty];
}

export interface MastermindSymbolDef {
  value: number;
  label: string;
  text?: string;
  color: string;
  icon?: "star" | "heart" | "moon" | "sun" | "cloud" | "leaf" | "zap";
}

export interface MastermindVariantDef {
  id: MastermindVariant;
  label: string;
  description: string;
  symbols: MastermindSymbolDef[];
}

export const MASTERMIND_VARIANTS: Record<MastermindVariant, MastermindVariantDef> = {
  numbers: {
    id: "numbers",
    label: "Numbers",
    description: "Digits 1–7",
    symbols: [1, 2, 3, 4, 5, 6, 7].map((n, value) => ({
      value,
      label: String(n),
      text: String(n),
      color: "#4f46e5",
    })),
  },
  colors: {
    id: "colors",
    label: "Colors",
    description: "Seven paint dots",
    symbols: [
      { value: 0, label: "Red", color: "#ef4444" },
      { value: 1, label: "Blue", color: "#3b82f6" },
      { value: 2, label: "Green", color: "#16a34a" },
      { value: 3, label: "Yellow", color: "#ca8a04" },
      { value: 4, label: "Orange", color: "#f97316" },
      { value: 5, label: "Purple", color: "#a855f7" },
      { value: 6, label: "Teal", color: "#0d9488" },
    ],
  },
  letters: {
    id: "letters",
    label: "Letters",
    description: "Letters A–G",
    symbols: ["A", "B", "C", "D", "E", "F", "G"].map((letter, value) => ({
      value,
      label: letter,
      text: letter,
      color: "#be123c",
    })),
  },
  icons: {
    id: "icons",
    label: "Icons",
    description: "Icons from your Theme",
    symbols: [
      { value: 0, label: "Star", color: "#d97706", icon: "star" },
      { value: 1, label: "Heart", color: "#e11d48", icon: "heart" },
      { value: 2, label: "Moon", color: "#6366f1", icon: "moon" },
      { value: 3, label: "Sun", color: "#ca8a04", icon: "sun" },
      { value: 4, label: "Cloud", color: "#0284c7", icon: "cloud" },
      { value: 5, label: "Leaf", color: "#16a34a", icon: "leaf" },
      { value: 6, label: "Bolt", color: "#9333ea", icon: "zap" },
    ],
  },
};

export const MASTERMIND_VARIANT_IDS = Object.keys(MASTERMIND_VARIANTS) as MastermindVariant[];

export function mastermindVariantById(id: string | null | undefined): MastermindVariantDef | null {
  if (!id) return null;
  return MASTERMIND_VARIANTS[id as MastermindVariant] ?? null;
}

export function mastermindSymbolSet(variant: MastermindVariant, symbolCount: number): MastermindSymbolDef[] {
  return MASTERMIND_VARIANTS[variant].symbols.slice(0, symbolCount);
}

export const MASTERMIND_HINT_CAP = 3;

export interface MastermindGuess {
  guess: number[];
  exact: number;
  misplaced: number;
}

export interface MastermindGameState {
  difficulty: MastermindDifficulty;
  codeLength: number;
  symbolCount: number;
  maxGuesses: number;
  secret: number[];
  guesses: MastermindGuess[];
  draft: number[];
  revealed: number[];
  hintsUsed: number;
  status: MastermindStatus;
  finishedAt: number | null;
}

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

export function generateMastermindCode(difficulty: MastermindDifficulty, seed: number): number[] {
  const level = MASTERMIND_LEVELS[difficulty];
  const rng = mulberry32((seed ^ hashSeed(difficulty)) >>> 0);
  const code: number[] = [];
  for (let i = 0; i < level.codeLength; i++) {
    code.push(Math.floor(rng() * level.symbolCount));
  }
  return code;
}

export function scoreMastermindGuess(
  secret: readonly number[],
  guess: readonly number[],
): { exact: number; misplaced: number } {
  const length = Math.min(secret.length, guess.length);
  let exact = 0;
  const secretCounts = new Map<number, number>();
  const guessCounts = new Map<number, number>();
  for (let i = 0; i < length; i++) {
    if (secret[i] === guess[i]) {
      exact++;
    } else {
      secretCounts.set(secret[i], (secretCounts.get(secret[i]) ?? 0) + 1);
      guessCounts.set(guess[i], (guessCounts.get(guess[i]) ?? 0) + 1);
    }
  }
  let misplaced = 0;
  for (const [value, count] of secretCounts) {
    misplaced += Math.min(count, guessCounts.get(value) ?? 0);
  }
  return { exact, misplaced };
}

export function createMastermindGame(
  difficulty: MastermindDifficulty,
  seed: number,
): MastermindGameState {
  const level = MASTERMIND_LEVELS[difficulty];
  return {
    difficulty,
    codeLength: level.codeLength,
    symbolCount: level.symbolCount,
    maxGuesses: level.maxGuesses,
    secret: generateMastermindCode(difficulty, seed),
    guesses: [],
    draft: [],
    revealed: [],
    hintsUsed: 0,
    status: "playing",
    finishedAt: null,
  };
}

export function canPlaceMastermindPeg(state: MastermindGameState, value: number): boolean {
  return state.status === "playing" &&
    state.draft.length < state.codeLength &&
    Number.isInteger(value) && value >= 0 && value < state.symbolCount;
}

export function placeMastermindPeg(state: MastermindGameState, value: number): MastermindGameState | null {
  if (!canPlaceMastermindPeg(state, value)) return null;
  return { ...state, draft: [...state.draft, value] };
}

export function setMastermindPeg(state: MastermindGameState, position: number, value: number): MastermindGameState | null {
  if (state.status !== "playing") return null;
  if (!Number.isInteger(value) || value < 0 || value >= state.symbolCount) return null;
  if (!Number.isInteger(position) || position < 0 || position > state.draft.length || position >= state.codeLength) return null;
  const draft = [...state.draft];
  if (position === draft.length) draft.push(value);
  else draft[position] = value;
  return { ...state, draft };
}

export function removeLastMastermindPeg(state: MastermindGameState): MastermindGameState | null {
  if (state.status !== "playing" || state.draft.length === 0) return null;
  return { ...state, draft: state.draft.slice(0, -1) };
}

export function clearMastermindDraft(state: MastermindGameState): MastermindGameState | null {
  if (state.status !== "playing" || state.draft.length === 0) return null;
  return { ...state, draft: [] };
}

export function canSubmitMastermindGuess(state: MastermindGameState): boolean {
  return state.status === "playing" && state.draft.length === state.codeLength;
}

export function submitMastermindGuess(state: MastermindGameState): MastermindGameState | null {
  if (!canSubmitMastermindGuess(state)) return null;
  const { exact, misplaced } = scoreMastermindGuess(state.secret, state.draft);
  const guesses = [...state.guesses, { guess: [...state.draft], exact, misplaced }];
  let status: MastermindStatus = "playing";
  if (exact === state.codeLength) status = "won";
  else if (guesses.length >= state.maxGuesses) status = "lost";
  return {
    ...state,
    guesses,
    draft: [],
    status,
    finishedAt: status === "playing" ? null : Date.now(),
  };
}

export function canUseMastermindHint(state: MastermindGameState): boolean {
  return state.status === "playing" &&
    state.hintsUsed < MASTERMIND_HINT_CAP &&
    state.revealed.length < state.codeLength;
}

/** Reveals one unrevealed position of the secret code. */
export function useMastermindHint(state: MastermindGameState): MastermindGameState | null {
  if (!canUseMastermindHint(state)) return null;
  let position = 0;
  while (position < state.codeLength && state.revealed.includes(position)) position++;
  if (position >= state.codeLength) return null;
  return {
    ...state,
    revealed: [...state.revealed, position],
    hintsUsed: state.hintsUsed + 1,
  };
}

export function mastermindScore(
  difficulty: MastermindDifficulty,
  elapsedSeconds: number,
  guessesUsed: number,
  hintsUsed: number,
  solved = true,
): number {
  if (!solved) return 0;
  const level = MASTERMIND_LEVELS[difficulty];
  const guessBonus = Math.max(0, (level.maxGuesses - guessesUsed) / level.maxGuesses) * 0.35;
  const timeBonus = Math.max(0, (level.parSeconds - elapsedSeconds) / level.parSeconds) * 0.35;
  const hintPenalty = Math.max(0.4, 1 - hintsUsed * 0.2);
  return Math.max(10, Math.round(level.basePoints * (1 + guessBonus + timeBonus) * hintPenalty));
}

export function serializeMastermindGame(state: MastermindGameState): string {
  const payload = {
    d: state.difficulty,
    s: state.secret,
    g: state.guesses.map((entry) => entry.guess),
    dr: state.draft,
    r: state.revealed,
    h: state.hintsUsed,
  };
  return btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
}

export function parseMastermindGame(
  difficulty: MastermindDifficulty,
  data: string | null,
): MastermindGameState | null {
  if (!data) return null;
  try {
    const decoded = decodeURIComponent(escape(atob(data)));
    const saved = JSON.parse(decoded) as {
      d?: string;
      s?: number[];
      g?: number[][];
      dr?: number[];
      r?: number[];
      h?: number;
    };
    if (saved.d !== difficulty) return null;
    const level = MASTERMIND_LEVELS[difficulty];
    const validPeg = (value: unknown) =>
      Number.isInteger(value) && (value as number) >= 0 && (value as number) < level.symbolCount;
    const secret = Array.isArray(saved.s) ? saved.s.map(Number) : [];
    if (secret.length !== level.codeLength || !secret.every(validPeg)) return null;
    const rawGuesses = Array.isArray(saved.g) ? saved.g : [];
    if (rawGuesses.length > level.maxGuesses) return null;
    const guesses: MastermindGuess[] = [];
    for (const rawGuess of rawGuesses) {
      if (!Array.isArray(rawGuess) || rawGuess.length !== level.codeLength) return null;
      const guess = rawGuess.map(Number);
      if (!guess.every(validPeg)) return null;
      const feedback = scoreMastermindGuess(secret, guess);
      guesses.push({ guess, ...feedback });
    }
    const draft = Array.isArray(saved.dr) ? saved.dr.map(Number) : [];
    if (draft.length > level.codeLength || !draft.every(validPeg)) return null;
    const revealed = Array.isArray(saved.r) ? saved.r.map(Number) : [];
    if (!revealed.every((position) => Number.isInteger(position) && position >= 0 && position < level.codeLength)) return null;
    if (new Set(revealed).size !== revealed.length) return null;
    const hintsUsed = Math.max(0, Math.min(MASTERMIND_HINT_CAP, Math.floor(Number(saved.h) || 0)));
    let status: MastermindStatus = "playing";
    const last = guesses[guesses.length - 1];
    if (last && last.exact === level.codeLength) status = "won";
    else if (guesses.length >= level.maxGuesses) status = "lost";
    return {
      difficulty,
      codeLength: level.codeLength,
      symbolCount: level.symbolCount,
      maxGuesses: level.maxGuesses,
      secret,
      guesses,
      draft,
      revealed,
      hintsUsed,
      status,
      finishedAt: status === "playing" ? null : Date.now(),
    };
  } catch {
    return null;
  }
}
