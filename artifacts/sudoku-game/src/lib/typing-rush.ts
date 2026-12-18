// Typing Rush engine: a countdown typing challenge. A word or sentence is
// shown and the player types it into the box below. Prompts are drawn from
// deterministic seeded banks per level, so daily challenges and duels are
// reproducible from the same seed.

export type TypingRushDifficulty = "easy" | "medium" | "hard" | "expert";

export interface TypingRushLevel {
  difficulty: TypingRushDifficulty;
  label: string;
  description: string;
  promptKind: "word" | "sentence";
  minWords: number;
  maxWords: number;
  durationSeconds: number;
  targetPrompts: number;
  bufferPrompts: number;
  basePoints: number;
  unitPoints: number;
  timeBonusRate: number;
  accuracyFloor: number;
  xp: number;
  gems: number;
  mode: "baby" | "adult";
}

export const TYPING_RUSH_TIME_HINT_SECONDS = 5;
export const TYPING_RUSH_MAX_TIME_HINTS = 3;

export const TYPING_RUSH_LEVELS: Record<TypingRushDifficulty, TypingRushLevel> = {
  easy: {
    difficulty: "easy",
    label: "Easy",
    description: "12 short words · 90s",
    promptKind: "word",
    minWords: 1,
    maxWords: 1,
    durationSeconds: 90,
    targetPrompts: 12,
    bufferPrompts: 8,
    basePoints: 300,
    unitPoints: 20,
    timeBonusRate: 0.6,
    accuracyFloor: 0.92,
    xp: 1,
    gems: 1,
    mode: "baby",
  },
  medium: {
    difficulty: "medium",
    label: "Medium",
    description: "14 longer words · 2:00",
    promptKind: "word",
    minWords: 1,
    maxWords: 1,
    durationSeconds: 120,
    targetPrompts: 14,
    bufferPrompts: 8,
    basePoints: 500,
    unitPoints: 30,
    timeBonusRate: 0.75,
    accuracyFloor: 0.8,
    xp: 2,
    gems: 2,
    mode: "baby",
  },
  hard: {
    difficulty: "hard",
    label: "Hard",
    description: "10 short sentences · 3:00",
    promptKind: "sentence",
    minWords: 4,
    maxWords: 6,
    durationSeconds: 180,
    targetPrompts: 10,
    bufferPrompts: 10,
    basePoints: 800,
    unitPoints: 50,
    timeBonusRate: 0.9,
    accuracyFloor: 0.9,
    xp: 3,
    gems: 3,
    mode: "adult",
  },
  expert: {
    difficulty: "expert",
    label: "Expert",
    description: "10 long sentences · 4:00",
    promptKind: "sentence",
    minWords: 8,
    maxWords: 12,
    durationSeconds: 240,
    targetPrompts: 10,
    bufferPrompts: 10,
    basePoints: 1400,
    unitPoints: 70,
    timeBonusRate: 1,
    accuracyFloor: 0.75,
    xp: 4,
    gems: 5,
    mode: "adult",
  },
};

export const TYPING_RUSH_DIFFICULTIES = Object.keys(TYPING_RUSH_LEVELS) as TypingRushDifficulty[];

export function typingRushLevelById(id: string): TypingRushLevel | undefined {
  return TYPING_RUSH_LEVELS[id as TypingRushDifficulty];
}

const WORD_BANK_EASY: readonly string[] = [
  "cat", "dog", "sun", "map", "cup", "pen", "red", "box", "top", "hat",
  "tree", "fish", "book", "star", "moon", "rain", "fire", "wind", "leaf", "bird",
  "blue", "gold", "jump", "play", "read", "walk", "swim", "sing", "cake", "milk",
  "frog", "duck", "ship", "road", "hill", "lake", "sand", "snow", "hand", "door",
  "lamp", "ring", "song", "time", "hope", "game", "kite", "nest", "park", "rock",
  "salt", "team", "wave", "yard", "zero", "apple", "bread", "chair", "dream", "earth",
  "flame", "grape", "house", "light", "music", "night", "ocean", "paper", "queen", "river",
  "smile", "stone", "tiger", "train", "water", "young", "cloud", "plant", "sugar", "table",
];

const WORD_BANK_MEDIUM: readonly string[] = [
  "planet", "garden", "bridge", "silver", "castle", "forest", "island", "mirror", "puzzle", "rocket",
  "summer", "winter", "yellow", "purple", "bright", "friend", "travel", "simple", "pocket", "market",
  "camera", "dragon", "flower", "guitar", "letter", "magnet", "window", "button", "safety", "famous",
  "freedom", "journey", "kitchen", "lantern", "machine", "morning", "mystery", "pattern", "picture", "student",
  "teacher", "thought", "village", "weather", "welcome", "whisper", "balance", "captain", "crystal", "diamond",
  "evening", "feather", "fishing", "harmony", "history", "holiday", "library", "measure", "million", "natural",
  "orchard", "perfect", "pioneer", "popular", "promise", "rainbow", "reading", "science", "shelter", "society",
  "station", "stretch", "sunrise", "theatre", "thunder", "tonight", "tourism", "trouble", "uniform", "variety",
  "volcano", "wealthy", "writing", "blanket", "capture", "curious", "electric", "festival", "horizon", "painting",
];

const SENTENCE_BANK_HARD: readonly string[] = [
  "the cat sleeps on the sofa",
  "we walk to the park today",
  "fresh bread smells very good",
  "birds sing in the tall trees",
  "the river flows past our house",
  "she reads a book every night",
  "cold rain fell all morning",
  "the old train moved slowly",
  "we shared fresh apples at lunch",
  "a small boat crossed the lake",
  "the lamp glows beside my bed",
  "dogs love to run in grass",
  "bright stars fill the dark sky",
  "he packed a warm blue coat",
  "the market opens early each day",
  "my sister baked a sweet cake",
  "wind blew the yellow leaves away",
  "they planted flowers near the gate",
  "the little duck swam quite fast",
  "we watched clouds drift over hills",
  "a quiet room helps me think",
  "the train arrived right on time",
  "she painted a picture of home",
  "warm tea feels good in winter",
  "the children played until sunset",
  "an orange kite rose above us",
  "he fixed the broken wooden chair",
  "we found shells along the shore",
  "the garden looks lovely this spring",
  "a gentle breeze cooled the room",
  "they built a snowman yesterday",
  "the clock on the wall stopped",
  "she wrote a letter to grandma",
  "fresh fruit makes a great snack",
  "we heard music from the street",
  "the puppy chased its own tail",
  "dark clouds gathered before noon",
  "he drew a map of home",
  "the bakery smells wonderful today",
  "our team won the final game",
  "please close the window now",
  "children laughed at the funny story",
  "we picked berries from the bush",
  "a bright fire kept us warm",
];

const SENTENCE_BANK_EXPERT: readonly string[] = [
  "The early morning sun warmed the quiet coastal town.",
  "She packed a small bag and walked to the station.",
  "Every summer the old library holds a reading contest.",
  "The baker opened his shop early and filled the shelves.",
  "A narrow path winds through the forest to a hidden lake.",
  "Our neighbor planted bright flowers along the fence beside the road.",
  "The train moved slowly through the mountains while snow fell.",
  "He kept a folded map in his pocket through the whole trip.",
  "The little boat rocked gently as the sun sank behind the hills.",
  "A cool breeze swept across the open field and carried fresh grass.",
  "The teacher wrote a simple puzzle on the board for us.",
  "We watched the last light fade before walking back home.",
  "The market was busy with people buying fruit and fresh cakes.",
  "She found an old photograph hidden inside a book and smiled.",
  "The quiet village wakes slowly on Sunday when the roads stay empty.",
  "He learned to play the guitar by listening to his favorite songs.",
  "The river curves around the valley and passes beneath a stone bridge.",
  "On clear nights we spread a blanket and count the bright stars.",
  "A friendly dog waited by the gate until the children returned.",
  "Warm sunlight filled the kitchen while coffee drifted through the house.",
  "They built a small garden behind the school and grew fresh herbs.",
  "The clock above the door chimed softly as midnight finally arrived.",
  "We collected dry leaves along the trail and pressed them carefully.",
  "The writer sat beside the window waiting for the right first sentence.",
  "A sudden gust of wind lifted the papers across the yard.",
  "The village festival began with music dancing and lanterns above the square.",
  "He carried the heavy box upstairs and set it beside the fireplace.",
  "The pond froze overnight and children hurried outside to test the ice.",
  "A bridge connects the two halves of the town across the river.",
  "Bright stars filled the sky while the quiet lake mirrored the moon.",
  "Our team practiced every evening until the final match arrived.",
  "Fresh bread cooled on the table while the kettle began to sing.",
];

const PROMPT_BANKS: Record<TypingRushDifficulty, readonly string[]> = {
  easy: WORD_BANK_EASY,
  medium: WORD_BANK_MEDIUM,
  hard: SENTENCE_BANK_HARD,
  expert: SENTENCE_BANK_EXPERT,
};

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

function shuffleWith<T>(items: readonly T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function generateTypingRushPrompts(
  difficulty: TypingRushDifficulty,
  seed: number,
): string[] {
  const level = TYPING_RUSH_LEVELS[difficulty];
  const bank = PROMPT_BANKS[difficulty];
  const rng = mulberry32((seed ^ hashSeed(difficulty)) >>> 0);
  const total = level.targetPrompts + level.bufferPrompts;
  const prompts: string[] = [];
  let pool: string[] = [];
  let guard = 0;
  while (prompts.length < total && guard++ < total * 4) {
    if (pool.length === 0) {
      pool = shuffleWith(bank, rng);
    }
    const last = prompts[prompts.length - 1];
    let index = 0;
    if (last !== undefined && pool[0] === last && pool.length > 1) index = 1;
    const [next] = pool.splice(index, 1);
    prompts.push(next);
  }
  return prompts;
}

export interface TypingRushGameState {
  difficulty: TypingRushDifficulty;
  prompts: string[];
  promptIndex: number;
  completedPrompts: number;
  correctChars: number;
  mistakes: number;
  skipped: number;
  hintsUsed: number;
  bonusSeconds: number;
  elapsedSeconds: number;
  won: boolean;
  finishedAt: number | null;
}

/** Lenient normalisation: ignore case, punctuation, and extra spaces. */
export function normalizeTypingText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function createTypingRushGame(
  difficulty: TypingRushDifficulty,
  seed: number,
): TypingRushGameState {
  return {
    difficulty,
    prompts: generateTypingRushPrompts(difficulty, seed),
    promptIndex: 0,
    completedPrompts: 0,
    correctChars: 0,
    mistakes: 0,
    skipped: 0,
    hintsUsed: 0,
    bonusSeconds: 0,
    elapsedSeconds: 0,
    won: false,
    finishedAt: null,
  };
}

export function currentTypingRushPrompt(state: Pick<TypingRushGameState, "prompts" | "promptIndex">): string | null {
  return state.prompts[state.promptIndex] ?? null;
}

export function typingRushDuration(state: Pick<TypingRushGameState, "difficulty" | "bonusSeconds">): number {
  return TYPING_RUSH_LEVELS[state.difficulty].durationSeconds + Math.max(0, state.bonusSeconds);
}

export function typingRushRemainingSeconds(state: Pick<TypingRushGameState, "difficulty" | "bonusSeconds" | "elapsedSeconds">): number {
  return Math.max(0, typingRushDuration(state) - Math.max(0, state.elapsedSeconds));
}

export type TypingRushInputStatus = "empty" | "prefix" | "mismatch" | "complete";

export function typingRushInputStatus(prompt: string, input: string): TypingRushInputStatus {
  const typed = normalizeTypingText(input);
  if (typed.length === 0) return "empty";
  const target = normalizeTypingText(prompt);
  if (typed === target) return "complete";
  return target.startsWith(typed) ? "prefix" : "mismatch";
}

function typingRushTokens(value: string): Array<{ ch: string; sourceIndex: number }> {
  const tokens: Array<{ ch: string; sourceIndex: number }> = [];
  let pendingSpace: number | null = null;
  const chars = Array.from(value);
  for (let i = 0; i < chars.length; i++) {
    const folded = chars[i].toLowerCase().normalize("NFKD");
    for (const ch of folded) {
      if (ch === "’" || ch === "'") continue;
      if (/[a-z0-9]/.test(ch)) {
        if (pendingSpace !== null) {
          tokens.push({ ch: " ", sourceIndex: pendingSpace });
          pendingSpace = null;
        }
        tokens.push({ ch, sourceIndex: i });
      } else if (tokens.length > 0) {
        pendingSpace = i;
      }
    }
  }
  return tokens;
}

/** Marks prompt characters that match the correctly typed prefix of input. */
export function highlightTypingRushPrompt(prompt: string, input: string): boolean[] {
  const chars = Array.from(prompt);
  const mask = chars.map(() => false);
  const promptTokens = typingRushTokens(prompt);
  const inputTokens = typingRushTokens(input);
  const matched = Math.min(promptTokens.length, inputTokens.length);
  for (let i = 0; i < matched; i++) {
    if (promptTokens[i].ch !== inputTokens[i].ch) break;
    mask[promptTokens[i].sourceIndex] = true;
  }
  return mask;
}

export function typingRushAccuracy(correctChars: number, mistakes: number): number {
  const total = Math.max(0, correctChars) + Math.max(0, mistakes);
  return total === 0 ? 1 : Math.min(1, Math.max(0, correctChars) / total);
}

export function typingRushWpm(elapsedSeconds: number, correctChars: number): number {
  const minutes = Math.max(0, elapsedSeconds) / 60;
  if (minutes <= 0) return 0;
  return Math.round(Math.max(0, correctChars) / 5 / minutes);
}

export function registerTypingRushMistake(state: TypingRushGameState): TypingRushGameState {
  if (state.finishedAt !== null) return state;
  return { ...state, mistakes: state.mistakes + 1 };
}

export function completeTypingRushPrompt(
  state: TypingRushGameState,
  input: string,
  now: number = Date.now(),
): TypingRushGameState | null {
  if (state.finishedAt !== null) return null;
  const prompt = currentTypingRushPrompt(state);
  if (!prompt) return null;
  if (typingRushInputStatus(prompt, input) !== "complete") return null;
  const level = TYPING_RUSH_LEVELS[state.difficulty];
  const completedPrompts = state.completedPrompts + 1;
  const next: TypingRushGameState = {
    ...state,
    promptIndex: state.promptIndex + 1,
    completedPrompts,
    correctChars: state.correctChars + normalizeTypingText(prompt).length,
  };
  next.won = completedPrompts >= level.targetPrompts;
  if (next.won || next.promptIndex >= next.prompts.length) {
    next.finishedAt = now;
  }
  return next;
}

export function skipTypingRushPrompt(state: TypingRushGameState, now: number = Date.now()): TypingRushGameState | null {
  if (state.finishedAt !== null) return null;
  const nextIndex = state.promptIndex + 1;
  if (nextIndex >= state.prompts.length) return null;
  const next: TypingRushGameState = {
    ...state,
    promptIndex: nextIndex,
    skipped: state.skipped + 1,
  };
  return next;
}

/** Advances the countdown; call with 1 each second while the game is active. */
export function advanceTypingRushClock(
  state: TypingRushGameState,
  seconds: number = 1,
  now: number = Date.now(),
): TypingRushGameState {
  if (state.finishedAt !== null) return state;
  const duration = typingRushDuration(state);
  const elapsedSeconds = Math.min(duration, Math.max(0, state.elapsedSeconds) + Math.max(0, seconds));
  const next: TypingRushGameState = { ...state, elapsedSeconds };
  if (elapsedSeconds >= duration) {
    next.finishedAt = now;
    next.won = next.completedPrompts >= TYPING_RUSH_LEVELS[state.difficulty].targetPrompts;
  }
  return next;
}

/** Adds +5 seconds to the countdown, capped at three hints per round. */
export function applyTypingRushTimeHint(state: TypingRushGameState): TypingRushGameState | null {
  if (state.finishedAt !== null) return null;
  if (state.hintsUsed >= TYPING_RUSH_MAX_TIME_HINTS) return null;
  return {
    ...state,
    hintsUsed: state.hintsUsed + 1,
    bonusSeconds: state.bonusSeconds + TYPING_RUSH_TIME_HINT_SECONDS,
  };
}

export interface TypingRushScoreInput {
  elapsedSeconds: number;
  completedPrompts: number;
  correctChars: number;
  mistakes: number;
  hintsUsed: number;
}

export function typingRushScore(
  difficulty: TypingRushDifficulty,
  input: TypingRushScoreInput,
): number {
  const level = TYPING_RUSH_LEVELS[difficulty];
  const completed = Math.min(level.targetPrompts, Math.max(0, Math.floor(input.completedPrompts)));
  const correctChars = Math.max(0, Math.floor(input.correctChars));
  const mistakes = Math.max(0, Math.floor(input.mistakes));
  const hintsUsed = Math.max(0, Math.floor(input.hintsUsed));
  const elapsed = Math.max(0, Math.min(level.durationSeconds + TYPING_RUSH_MAX_TIME_HINTS * TYPING_RUSH_TIME_HINT_SECONDS, input.elapsedSeconds));
  const won = completed >= level.targetPrompts;
  const accuracy = typingRushAccuracy(correctChars, mistakes);
  const accuracyFactor = level.accuracyFloor + (1 - level.accuracyFloor) * accuracy;
  const base = completed * level.unitPoints + correctChars;
  const timeSaved = won ? Math.max(0, level.durationSeconds - elapsed) : 0;
  const timeBonus = won
    ? Math.round(level.basePoints * (timeSaved / level.durationSeconds) * level.timeBonusRate)
    : 0;
  const hintFactor = Math.max(0.7, 1 - hintsUsed * 0.1);
  const raw = Math.round(base * accuracyFactor * hintFactor + timeBonus);
  return base > 0 ? Math.max(10, raw) : 0;
}

export function typingRushGameScore(state: TypingRushGameState): number {
  return typingRushScore(state.difficulty, state);
}

export function serializeTypingRushGame(state: TypingRushGameState): string {
  const payload = {
    d: state.difficulty,
    p: state.prompts,
    i: state.promptIndex,
    c: state.completedPrompts,
    k: state.correctChars,
    m: state.mistakes,
    s: state.skipped,
    h: state.hintsUsed,
    b: state.bonusSeconds,
    e: Math.round(state.elapsedSeconds),
  };
  return btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
}

export function parseTypingRushGame(
  difficulty: TypingRushDifficulty,
  data: string | null,
): TypingRushGameState | null {
  if (!data) return null;
  try {
    const decoded = decodeURIComponent(escape(atob(data)));
    const saved = JSON.parse(decoded) as {
      d?: string;
      p?: unknown;
      i?: number;
      c?: number;
      k?: number;
      m?: number;
      s?: number;
      h?: number;
      b?: number;
      e?: number;
    };
    if (saved.d !== difficulty) return null;
    const level = TYPING_RUSH_LEVELS[difficulty];
    if (!Array.isArray(saved.p)) return null;
    const prompts = saved.p.filter((item): item is string => typeof item === "string" && normalizeTypingText(item).length > 0);
    if (prompts.length !== saved.p.length) return null;
    const total = level.targetPrompts + level.bufferPrompts;
    if (prompts.length !== total) return null;
    const promptIndex = Math.floor(Number(saved.i) || 0);
    if (promptIndex < 0 || promptIndex > prompts.length) return null;
    const completedPrompts = Math.max(0, Math.min(level.targetPrompts, Math.floor(Number(saved.c) || 0)));
    const correctChars = Math.max(0, Math.floor(Number(saved.k) || 0));
    const mistakes = Math.max(0, Math.floor(Number(saved.m) || 0));
    const skipped = Math.max(0, Math.floor(Number(saved.s) || 0));
    const hintsUsed = Math.max(0, Math.min(TYPING_RUSH_MAX_TIME_HINTS, Math.floor(Number(saved.h) || 0)));
    const bonusSeconds = hintsUsed * TYPING_RUSH_TIME_HINT_SECONDS;
    const maxElapsed = level.durationSeconds + bonusSeconds;
    const elapsedSeconds = Math.max(0, Math.min(maxElapsed, Math.floor(Number(saved.e) || 0)));
    if (completedPrompts > promptIndex) return null;
    const state: TypingRushGameState = {
      difficulty,
      prompts,
      promptIndex,
      completedPrompts,
      correctChars,
      mistakes,
      skipped,
      hintsUsed,
      bonusSeconds,
      elapsedSeconds,
      won: false,
      finishedAt: null,
    };
    if (completedPrompts >= level.targetPrompts) {
      state.won = true;
      state.finishedAt = Date.now();
    } else if (promptIndex >= prompts.length || elapsedSeconds >= maxElapsed) {
      state.finishedAt = Date.now();
    }
    return state;
  } catch {
    return null;
  }
}
