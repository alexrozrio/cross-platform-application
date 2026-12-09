// Maths Operator engine: each round shows equations with the operator hidden
// (e.g. "7 ? 5 = 12") and the player picks +, -, × or ÷. Questions are
// deterministic given (seed, difficulty) so daily challenges and duels
// produce identical puzzles.

export type MathsOperatorDifficulty = "easy" | "medium" | "hard" | "expert";
export type MathsOperator = "+" | "-" | "×" | "÷";

export interface MathsOperatorLevel {
  id: MathsOperatorDifficulty;
  label: string;
  questions: number;
  mode: "baby" | "adult";
  parSeconds: number;
  basePoints: number;
  xp: number;
  gems: number;
  /** Operators that can appear at this level. */
  ops: MathsOperator[];
}

export const MATHS_OPERATOR_LEVELS: Record<MathsOperatorDifficulty, MathsOperatorLevel> = {
  easy: { id: "easy", label: "Easy", questions: 10, mode: "baby", parSeconds: 150, basePoints: 250, xp: 1, gems: 1, ops: ["+", "-"] },
  medium: { id: "medium", label: "Medium", questions: 12, mode: "baby", parSeconds: 240, basePoints: 450, xp: 2, gems: 2, ops: ["+", "-", "×"] },
  hard: { id: "hard", label: "Hard", questions: 15, mode: "adult", parSeconds: 360, basePoints: 800, xp: 3, gems: 3, ops: ["+", "-", "×", "÷"] },
  expert: { id: "expert", label: "Expert", questions: 20, mode: "adult", parSeconds: 480, basePoints: 1600, xp: 4, gems: 5, ops: ["+", "-", "×", "÷"] },
};

export const MATHS_OPERATOR_DIFFICULTIES = Object.keys(MATHS_OPERATOR_LEVELS) as MathsOperatorDifficulty[];

export const OPERATOR_SYMBOLS: MathsOperator[] = ["+", "-", "×", "÷"];

export interface MathsOperatorQuestion {
  a: number;
  b: number;
  /** The result shown to the player — they must pick the operator. */
  answer: number;
  op: MathsOperator;
}

/** Deterministic PRNG in [0,1) for (seed, salt). */
function rand(seed: number, salt: number): number {
  let a = (seed >>> 0) ^ Math.imul(salt + 1, 0x9E3779B1);
  a |= 0; a = (a + 0x6D2B79F5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function int(seed: number, salt: number, min: number, max: number): number {
  return min + Math.floor(rand(seed, salt) * (max - min + 1));
}

interface OperandRange { minA: number; maxA: number; minB: number; maxB: number }

const RANGES: Record<MathsOperatorDifficulty, Partial<Record<MathsOperator, OperandRange>>> = {
  easy: {
    "+": { minA: 1, maxA: 10, minB: 1, maxB: 10 },
    "-": { minA: 1, maxA: 10, minB: 1, maxB: 10 },
  },
  medium: {
    "+": { minA: 5, maxA: 25, minB: 3, maxB: 20 },
    "-": { minA: 5, maxA: 25, minB: 3, maxB: 20 },
    "×": { minA: 2, maxA: 9, minB: 2, maxB: 9 },
  },
  hard: {
    "+": { minA: 15, maxA: 99, minB: 11, maxB: 89 },
    "-": { minA: 20, maxA: 99, minB: 11, maxB: 85 },
    "×": { minA: 3, maxA: 12, minB: 3, maxB: 12 },
    "÷": { minA: 12, maxA: 144, minB: 2, maxB: 12 },
  },
  expert: {
    "+": { minA: 40, maxA: 250, minB: 25, maxB: 210 },
    "-": { minA: 45, maxA: 260, minB: 25, maxB: 200 },
    "×": { minA: 6, maxA: 15, minB: 6, maxB: 15 },
    "÷": { minA: 24, maxA: 225, minB: 3, maxB: 15 },
  },
};

function applyOp(op: MathsOperator, a: number, b: number): number | null {
  switch (op) {
    case "+": return a + b;
    case "-": return a >= b ? a - b : null;
    case "×": return a * b;
    case "÷": return b !== 0 && a % b === 0 ? a / b : null;
  }
}

/** True when `answer` can ONLY be produced by `op` with these operands. */
function isUnambiguous(a: number, b: number, answer: number, op: MathsOperator): boolean {
  for (const other of OPERATOR_SYMBOLS) {
    if (other === op) continue;
    if (applyOp(other, a, b) === answer) return false;
  }
  return true;
}

function genOperands(op: MathsOperator, range: OperandRange, seed: number, salt: number): { a: number; b: number; answer: number } | null {
  for (let attempt = 0; attempt < 40; attempt++) {
    let a: number, b: number;
    if (op === "÷") {
      // Pick divisor and quotient first so the dividend is always exact.
      b = int(seed, salt * 97 + attempt, range.minB, range.maxB);
      const qMin = Math.max(2, Math.ceil(range.minA / b));
      const qMax = Math.floor(range.maxA / b);
      if (qMax < qMin) continue;
      const q = int(seed, salt * 131 + attempt, qMin, qMax);
      a = b * q;
    } else {
      a = int(seed, salt * 97 + attempt, range.minA, range.maxA);
      b = int(seed, salt * 131 + attempt, range.minB, range.maxB);
    }
    const answer = applyOp(op, a, b);
    if (answer === null || answer <= 0) continue;
    if (!isUnambiguous(a, b, answer, op)) continue;
    return { a, b, answer };
  }
  return null;
}

/** Build the deterministic question list for a round. */
export function createMathsOperatorRound(difficulty: MathsOperatorDifficulty, seed: number): MathsOperatorQuestion[] {
  const level = MATHS_OPERATOR_LEVELS[difficulty];
  const ranges = RANGES[difficulty];
  const questions: MathsOperatorQuestion[] = [];
  for (let i = 0; i < level.questions; i++) {
    const salt = i * 977 + 13;
    // Try operators in a seeded order so all allowed ops appear evenly.
    const order = [...level.ops];
    for (let k = order.length - 1; k > 0; k--) {
      const j = Math.floor(rand(seed, salt + k * 7) * (k + 1));
      [order[k], order[j]] = [order[j], order[k]];
    }
    let made: MathsOperatorQuestion | null = null;
    for (const op of order) {
      const range = ranges[op];
      if (!range) continue;
      const gen = genOperands(op, range, seed, salt);
      if (gen) { made = { ...gen, op }; break; }
    }
    if (!made) {
      // Practically unreachable fallback: simple addition.
      const a = 2 + (i % 8), b = 3 + (i % 5);
      made = { a, b, answer: a + b, op: "+" };
    }
    questions.push(made);
  }
  return questions;
}

/** Client-side score estimate — accuracy and speed drive it. */
export function mathsOperatorScore(difficulty: MathsOperatorDifficulty, elapsedSeconds: number, correct: number, total: number, wrongAttempts: number): number {
  const level = MATHS_OPERATOR_LEVELS[difficulty];
  const accuracy = total > 0 ? correct / total : 0;
  const timeFactor = Math.max(0.4, Math.min(1, level.parSeconds / Math.max(1, elapsedSeconds)));
  const cleanBonus = wrongAttempts === 0 ? 1.15 : wrongAttempts <= 2 ? 1.05 : 1;
  return Math.max(0, Math.round(level.basePoints * accuracy * timeFactor * cleanBonus));
}
