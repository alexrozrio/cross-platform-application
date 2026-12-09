// Aptitude engine: each round mixes questions from classic aptitude topics —
// mental arithmetic, number series, analogies, coding-decoding, word problems,
// and logic reasoning. Questions are deterministic given (seed, difficulty)
// so daily challenges and duels produce identical puzzles.

export type AptitudeDifficulty = "easy" | "medium" | "hard" | "expert";

export interface AptitudeLevel {
  id: AptitudeDifficulty;
  label: string;
  questions: number;
  mode: "baby" | "adult";
  parSeconds: number;
  basePoints: number;
  xp: number;
  gems: number;
}

export const APTITUDE_LEVELS: Record<AptitudeDifficulty, AptitudeLevel> = {
  easy: { id: "easy", label: "Easy", questions: 8, mode: "baby", parSeconds: 120, basePoints: 250, xp: 1, gems: 1 },
  medium: { id: "medium", label: "Medium", questions: 10, mode: "baby", parSeconds: 200, basePoints: 450, xp: 2, gems: 2 },
  hard: { id: "hard", label: "Hard", questions: 12, mode: "adult", parSeconds: 320, basePoints: 800, xp: 3, gems: 3 },
  expert: { id: "expert", label: "Expert", questions: 15, mode: "adult", parSeconds: 460, basePoints: 1600, xp: 4, gems: 5 },
};

export const APTITUDE_DIFFICULTIES = Object.keys(APTITUDE_LEVELS) as AptitudeDifficulty[];

export interface AptitudeQuestion {
  /** Topic label shown under the prompt, e.g. "Number Series". */
  category: string;
  prompt: string;
  options: string[];
  /** Index of the correct option inside `options`. */
  answerIndex: number;
  /** The correct answer text, for feedback display. */
  answer: string;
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

function pick<T>(seed: number, salt: number, arr: readonly T[]): T {
  return arr[Math.floor(rand(seed, salt) * arr.length)];
}

/** Build 4 shuffled options around one correct answer. */
function options(seed: number, salt: number, correct: string, makeDistractors: () => string[]): { options: string[]; answerIndex: number } {
  const seen = new Set<string>([correct]);
  const distractors: string[] = [];
  for (const d of makeDistractors()) {
    if (!seen.has(d) && distractors.length < 3) { seen.add(d); distractors.push(d); }
  }
  // Fallback if distractors ran out — numeric answers get numeric extras,
  // text answers get suffixed variants (never produces duplicates).
  let n = 1;
  const numeric = Number(correct);
  while (distractors.length < 3) {
    const extra = Number.isFinite(numeric)
      ? String(numeric + n * 7 + int(seed, salt + n, 1, 9))
      : `${correct} · ${n}`;
    if (!seen.has(extra)) { seen.add(extra); distractors.push(extra); }
    n++;
  }
  const all = [correct, ...distractors];
  // Deterministic shuffle.
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(rand(seed, salt * 31 + i) * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  return { options: all, answerIndex: all.indexOf(correct) };
}

interface RawQuestion { category: string; prompt: string; correct: string; distractors: () => string[] }

// ── Category generators ────────────────────────────────────────────────────

function mentalMath(seed: number, salt: number, d: AptitudeDifficulty): RawQuestion | null {
  const big = d === "easy" ? 20 : d === "medium" ? 60 : d === "hard" ? 250 : 900;
  const kind = int(seed, salt, 0, d === "easy" ? 3 : 5);
  const a = int(seed, salt + 1, 5, big);
  const b = int(seed, salt + 2, 2, Math.max(3, Math.floor(big / 3)));
  switch (kind) {
    case 0: return { category: "Mental Math", prompt: `What is ${a} + ${b}?`, correct: String(a + b), distractors: () => [String(a + b + int(seed, salt + 3, 1, 9)), String(a + b - int(seed, salt + 4, 1, 5)), String(a * b % 100)] };
    case 1: return { category: "Mental Math", prompt: `What is ${a + b} − ${b}?`, correct: String(a), distractors: () => [String(a + int(seed, salt + 3, 1, 9)), String(a - int(seed, salt + 4, 1, 4)), String(a + b)] };
    case 2: return { category: "Mental Math", prompt: `What is ${b} × ${int(seed, salt + 5, 2, 9)}?`, correct: String(b * int(seed, salt + 5, 2, 9)), distractors: () => [String(b * int(seed, salt + 5, 2, 9) + b), String(b * int(seed, salt + 5, 2, 9) - b), String(b + int(seed, salt + 5, 2, 9))] };
    case 3: {
      const q = int(seed, salt + 6, 2, 12), div = int(seed, salt + 7, 2, 12), dividend = q * div;
      return { category: "Mental Math", prompt: `What is ${dividend} ÷ ${div}?`, correct: String(q), distractors: () => [String(q + int(seed, salt + 8, 1, 4)), String(q * 2), String(div)] };
    }
    case 4: {
      const pct = pick(seed, salt + 9, [10, 20, 25, 50] as const);
      const base = int(seed, salt + 10, 20, 400);
      return { category: "Mental Math", prompt: `What is ${pct}% of ${base}?`, correct: String(base * pct / 100), distractors: () => [String(base * pct / 100 + pct), String(base - base * pct / 100), String(base * pct / 10)] };
    }
    default: {
      const n = int(seed, salt + 11, 3, 9);
      const vals = Array.from({ length: n }, (_, i) => int(seed, salt + 12 + i, 4, 30));
      const sum = vals.reduce((s, v) => s + v, 0);
      if (sum % n !== 0) return null; // keep the average a whole number
      const avg = sum / n;
      return { category: "Mental Math", prompt: `What is the average of ${vals.join(", ")}?`, correct: String(avg), distractors: () => [String(avg + 1), String(avg - 1), String(n)] };
    }
  }
}

function numberSeries(seed: number, salt: number, d: AptitudeDifficulty): RawQuestion | null {
  const kind = int(seed, salt, 0, d === "easy" ? 2 : d === "medium" ? 4 : 6);
  const start = int(seed, salt + 1, 1, d === "expert" ? 40 : 15);
  const step = int(seed, salt + 2, 2, d === "expert" ? 13 : 9);
  const fmt = (arr: number[]) => arr.join(", ") + ", ?";
  let series: number[] = [];
  let next = 0;
  let rule = "";
  switch (kind) {
    case 0: series = [start, start + step, start + 2 * step]; next = start + 3 * step; rule = "add"; break;
    case 1: { const r = int(seed, salt + 3, 2, 3); series = [start, start * r, start * r * r]; next = start * r * r * r; rule = "multiply"; break; }
    case 2: { const base = int(seed, salt + 4, 1, 12); series = [base * base, (base + 1) * (base + 1), (base + 2) * (base + 2)]; next = (base + 3) * (base + 3); rule = "squares"; break; }
    case 3: { series = [start, start + step, start + 2 * step + 1, start + 3 * step + 3]; next = start + 4 * step + 6; rule = "add-growing"; break; }
    case 4: { const m = int(seed, salt + 5, 2, 4); series = [start, start * m - 1, start * m * m - m - 1, start * m * m * m - m * m - m - 1]; next = series[3] * m - (m * m * m - 1) / (m - 1) * 0 - series[3] + (series[3] * m - series[2] * m + series[2] - series[1]); rule = "pattern"; break; }
    case 5: { series = [start, start + 1, start + 3, start + 6]; next = start + 10; rule = "triangular"; break; }
    default: { const alt = int(seed, salt + 6, 2, 6); series = [start, start + alt, start + alt + 1, start + 2 * alt + 1]; next = start + 2 * alt + 2; rule = "alt"; break; }
  }
  // kind 4 math is convoluted — replace with a cleaner ×2−k style series.
  if (kind === 4) {
    const k = int(seed, salt + 5, 1, 4);
    series = [start, start * 2 - k, (start * 2 - k) * 2 - k, ((start * 2 - k) * 2 - k) * 2 - k];
    next = series[3] * 2 - k;
    rule = "double-minus";
  }
  if (!Number.isFinite(next)) return null;
  return {
    category: "Number Series",
    prompt: `What comes next? ${fmt(series)}`,
    correct: String(next),
    distractors: () => {
      const set = new Set<number>();
      for (let attempt = 0; attempt < 60 && set.size < 6; attempt++) {
        const delta = int(seed, salt + 20 + attempt, -step - 3, step + 3);
        const cand = next + delta + (rule === "squares" ? int(seed, salt + 30 + attempt, -5, 5) : 0);
        if (cand !== next && cand > 0) set.add(cand);
      }
      return [...set].map(String);
    },
  };
}

const ANALOGY_BANK: readonly { a: string; b: string; c: string; d: string; answer: string }[] = [
  { a: "Doctor", b: "Hospital", c: "Teacher", d: "School", answer: "School" },
  { a: "Dog", b: "Bark", c: "Cat", d: "Meow", answer: "Meow" },
  { a: "Pen", b: "Write", c: "Knife", d: "Cut", answer: "Cut" },
  { a: "Wheel", b: "Car", c: "Page", d: "Book", answer: "Book" },
  { a: "Hot", b: "Cold", c: "Day", d: "Night", answer: "Night" },
  { a: "Fish", b: "Water", c: "Bird", d: "Air", answer: "Air" },
  { a: "Eye", b: "See", c: "Ear", d: "Hear", answer: "Hear" },
  { a: "Seed", b: "Tree", c: "Egg", d: "Bird", answer: "Bird" },
  { a: "Doctor", b: "Patient", c: "Teacher", d: "Student", answer: "Student" },
  { a: "Brush", b: "Paint", c: "Pen", d: "Write", answer: "Write" },
  { a: "Big", b: "Small", c: "Tall", d: "Short", answer: "Short" },
  { a: "Bird", b: "Nest", c: "Bee", d: "Hive", answer: "Hive" },
  { a: "Cow", b: "Calf", c: "Dog", d: "Puppy", answer: "Puppy" },
  { a: "Bee", b: "Honey", c: "Hen", d: "Egg", answer: "Egg" },
  { a: "Soldier", b: "Army", c: "Sailor", d: "Navy", answer: "Navy" },
  { a: "King", b: "Queen", c: "Man", d: "Woman", answer: "Woman" },
  { a: "Win", b: "Champion", c: "Run", d: "Runner", answer: "Runner" },
  { a: "Poet", b: "Poem", c: "Painter", d: "Painting", answer: "Painting" },
  { a: "Doctor", b: "Stethoscope", c: "Chef", d: "Whisk", answer: "Whisk" },
  { a: "Owl", b: "Night", c: "Rooster", d: "Dawn", answer: "Dawn" },
  { a: "Key", b: "Lock", c: "Password", d: "Account", answer: "Account" },
  { a: "AB", b: "CD", c: "EF", d: "GH", answer: "GH" },
  { a: "Umbrella", b: "Rain", c: "Sunglasses", d: "Sun", answer: "Sun" },
  { a: "Doctor", b: "Cure", c: "Teacher", d: "Teach", answer: "Teach" },
  { a: "Lion", b: "Den", c: "Spider", d: "Web", answer: "Web" },
  { a: "Smoke", b: "Fire", c: "Steam", d: "Water", answer: "Water" },
  { a: "Chef", b: "Kitchen", c: "Pilot", d: "Cockpit", answer: "Cockpit" },
  { a: "Fast", b: "Slow", c: "Hot", d: "Cold", answer: "Cold" },
  { a: "Author", b: "Book", c: "Composer", d: "Symphony", answer: "Symphony" },
  { a: "Fish", b: "Swim", c: "Bird", d: "Fly", answer: "Fly" },
  { a: "Baby", b: "Infant", c: "Elderly", d: "Senior", answer: "Senior" },
];

const ANALOGY_DISTRACTORS = ["Market", "Hospital", "River", "Ocean", "Tree", "Flower", "Chair", "Table", "Happy", "Sad", "Fast", "Slow", "Sun", "Moon", "Dog", "Horse", "Hand", "Foot", "North", "South"];

function analogy(seed: number, salt: number): RawQuestion | null {
  const item = pick(seed, salt, ANALOGY_BANK);
  const distractors = ANALOGY_DISTRACTORS.filter((w) => w !== item.answer && w !== item.d && w !== item.c && w !== item.a && w !== item.b).slice(0, 3);
  while (distractors.length < 3) distractors.push(`Option ${distractors.length + 1}`);
  return { category: "Analogy", prompt: `${item.a} : ${item.b} :: ${item.c} : ?`, correct: item.answer, distractors: () => distractors };
}

const CODING_BANK: readonly { word: string; code: string; hint: string }[] = [
  { word: "CAT", code: "DBU", hint: "each letter +1" },
  { word: "DOG", code: "EPH", hint: "each letter +1" },
  { word: "SUN", code: "TVO", hint: "each letter +1" },
  { word: "BAT", code: "AZS", hint: "each letter −1" },
  { word: "FISH", code: "GJTI", hint: "each letter +1" },
  { word: "COW", code: "DPX", hint: "each letter +1" },
  { word: "HAT", code: "GZS", hint: "each letter −1" },
  { word: "PEN", code: "QFO", hint: "each letter +1" },
  { word: "STAR", code: "RUBS", hint: "each letter +1" },
  { word: "MOON", code: "LNNM", hint: "each letter −1" },
  { word: "BIRD", code: "CJSE", hint: "each letter +1" },
  { word: "COW", code: "BNV", hint: "each letter −1" },
  { word: "EGG", code: "FHH", hint: "each letter +1" },
  { word: "FIRE", code: "EHQD", hint: "each letter −1" },
  { word: "HAND", code: "IBOE", hint: "each letter +1" },
  { word: "JUMP", code: "ITNQ", hint: "each letter −1" },
  { word: "KITE", code: "LJUF", hint: "each letter +1" },
  { word: "LION", code: "KJPM", hint: "each letter −1" },
  { word: "MUD", code: "NVE", hint: "each letter +1" },
  { word: "NOTE", code: "OPUF", hint: "each letter +1" },
  { word: "OIL", code: "PJM", hint: "each letter +1" },
  { word: "PEN", code: "ODM", hint: "each letter −1" },
  { word: "RAIN", code: "SBJO", hint: "each letter +1" },
  { word: "TREE", code: "SQDD", hint: "each letter −1" },
  { word: "ROAD", code: "SPBE", hint: "each letter +1" },
];

const EXTRA_WORDS = ["BALL", "TREE", "FISH", "BOOK", "DESK", "LAMP", "DOOR", "ROAD", "STAR", "MOON", "CAKE", "RAIN", "BIRD", "COW", "EGG", "FIRE", "HAND", "JUMP", "KITE", "LION", "MUD", "NOTE", "OIL", "PEN"];

function shiftWord(word: string, dir: 1 | -1): string {
  return word.split("").map((ch) => String.fromCharCode(((ch.charCodeAt(0) - 65 + dir + 26) % 26) + 65)).join("");
}

function coding(seed: number, salt: number, d: AptitudeDifficulty): RawQuestion | null {
  if (d === "easy") return null; // coding starts at medium
  const dir: 1 | -1 = int(seed, salt, 0, 1) === 0 ? 1 : -1;
  const word = d === "medium" ? pick(seed, salt + 1, ["CAT", "DOG", "SUN", "BAT", "COW", "HAT"] as const) : pick(seed, salt + 1, EXTRA_WORDS);
  const example = CODING_BANK.find((w) => w.word === word && ((dir === 1 && w.hint.includes("+1")) || (dir === -1 && w.hint.includes("−1"))));
  const target = pick(seed, salt + 2, EXTRA_WORDS.filter((w) => w !== word));
  const code = shiftWord(target, dir);
  const wrongs = [...new Set(
    EXTRA_WORDS.filter((w) => w !== target)
      .map((w) => shiftWord(w, dir === 1 ? -1 : 1))
      .filter((w) => w !== code),
  )].slice(0, 3);
  return {
    category: "Coding-Decoding",
    prompt: `In a code, ${example ? `${example.word} is written as ${example.code}` : `${word} is written as ${shiftWord(word, dir)}`} (${dir === 1 ? "each letter moves one step forward" : "each letter moves one step backward"} in the alphabet). How is ${target} written?`,
    correct: code,
    distractors: () => [...wrongs],
  };
}

function wordProblem(seed: number, salt: number, d: AptitudeDifficulty): RawQuestion | null {
  const kind = int(seed, salt, 0, d === "expert" ? 5 : 4);
  const money = (n: number) => `₹${n}`;
  switch (kind) {
    case 0: {
      const price = int(seed, salt + 1, 20, d === "expert" ? 800 : 300);
      const qty = int(seed, salt + 2, 2, 12);
      const cost = price * qty;
      const discount = d === "easy" ? 0 : int(seed, salt + 3, 5, 25);
      const final = Math.round(cost * (1 - discount / 100));
      return { category: "Word Problem", prompt: `A pen costs ${money(price)}. Riya buys ${qty} pens${discount ? ` and gets a ${discount}% discount` : ""}. How much does she pay?`, correct: money(final), distractors: () => discount === 0 ? [money(cost + price), money(cost - price), money(cost * 2)] : [money(cost), money(cost + price), money(Math.round(cost * (1 + discount / 100)))] };
    }
    case 1: {
      const speed = int(seed, salt + 4, 20, d === "expert" ? 90 : 60);
      const time = int(seed, salt + 5, 2, 8);
      const dist = speed * time;
      return { category: "Word Problem", prompt: `A train travels at ${speed} km/h for ${time} hours. How far does it go?`, correct: `${dist} km`, distractors: () => [`${dist + speed} km`, `${dist - speed} km`, `${speed + time} km`] };
    }
    case 2: {
      const costPrice = int(seed, salt + 6, 100, d === "expert" ? 2000 : 900);
      const profitPct = int(seed, salt + 7, 10, 40);
      const sp = Math.round(costPrice * (1 + profitPct / 100));
      return { category: "Word Problem", prompt: `An item bought for ${money(costPrice)} is sold at a profit of ${profitPct}%. What is the selling price?`, correct: money(sp), distractors: () => [money(costPrice), money(costPrice + profitPct), money(Math.round(costPrice * (1 - profitPct / 100)))] };
    }
    case 3: {
      const principal = int(seed, salt + 8, 500, d === "expert" ? 10000 : 4000);
      const rate = pick(seed, salt + 9, [5, 8, 10, 12] as const);
      const years = int(seed, salt + 10, 1, 4);
      const si = principal * rate * years / 100;
      return { category: "Word Problem", prompt: `Simple interest on ${money(principal)} at ${rate}% per year for ${years} year${years > 1 ? "s" : ""} is?`, correct: money(si), distractors: () => [money(si * 2), money(principal), money(si + principal * rate / 100)] };
    }
    case 4: {
      const a = int(seed, salt + 11, 5, 40), b = int(seed, salt + 12, 5, 40), c = int(seed, salt + 13, 5, 40);
      if ((a + b + c) % 3 !== 0) return null;
      const avg = (a + b + c) / 3;
      return { category: "Word Problem", prompt: `The average of three numbers is ${avg}. Two of them are ${a} and ${b}. What is the third?`, correct: String(3 * avg - a - b), distractors: () => [String(avg), String(3 * avg - a), String(3 * avg - b)] };
    }
    default: {
      const total = int(seed, salt + 14, 20, 60);
      const ratioA = int(seed, salt + 15, 1, 4), ratioB = int(seed, salt + 16, 1, 4);
      const sum = ratioA + ratioB;
      const partA = total * ratioA / sum;
      return { category: "Word Problem", prompt: `₹${total} is divided between A and B in the ratio ${ratioA}:${ratioB}. How much does A get?`, correct: money(partA), distractors: () => [money(total * ratioB / sum), money(partA + 10), money(total / sum)] };
    }
  }
}

function logic(seed: number, salt: number, d: AptitudeDifficulty): RawQuestion | null {
  const kind = int(seed, salt, 0, d === "easy" ? 2 : d === "medium" ? 3 : 4);
  switch (kind) {
    case 0: {
      const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
      const today = int(seed, salt + 1, 0, 6);
      const offset = int(seed, salt + 2, 1, 6);
      const forward = int(seed, salt + 3, 0, 1) === 0;
      const target = days[(today + (forward ? offset : -offset) + 14) % 7];
      const others = days.filter((_, i) => i !== (today + (forward ? offset : -offset) + 14) % 7);
      return { category: "Logic", prompt: `If today is ${days[today]}, what day will it be ${forward ? "after" : "before"} ${offset} day${offset > 1 ? "s" : ""}?`, correct: target, distractors: () => others.slice(0, 3) };
    }
    case 1: {
      const triples: readonly [number, number, number][] = d === "easy" || d === "medium"
        ? [[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15]]
        : [[8, 15, 17], [7, 24, 25], [20, 21, 29], [12, 35, 37]];
      const [north, east, dist] = pick(seed, salt + 4, triples);
      return { category: "Logic", prompt: `A man walks ${north} km north and then ${east} km east. How far is he from the starting point?`, correct: `${dist} km`, distractors: () => [`${north + east} km`, `${Math.abs(north - east) + 2} km`, `${north * east} km`] };
    }
    case 2: {
      const items = pick(seed, salt + 6, [
        { list: "11, 13, 17, 19, ?", next: 23, wrong: [21, 25, 29] },
        { list: "4, 9, 16, 25, ?", next: 36, wrong: [30, 49, 64] },
        { list: "2, 6, 12, 20, ?", next: 30, wrong: [24, 28, 42] },
      ] as const);
      return { category: "Logic", prompt: `What comes next? ${items.list}`, correct: String(items.next), distractors: () => items.wrong.map(String) };
    }
    default: {
      const rel = pick(seed, salt + 7, [
        { prompt: "Pointing to a photograph, Ravi says, 'She is the daughter of my grandfather's only son.' How is she related to Ravi?", correct: "Sister", wrong: ["Mother", "Aunt", "Cousin"] },
        { prompt: "A is B's brother. C is B's mother. D is C's father. How is A related to D?", correct: "Grandson", wrong: ["Son", "Nephew", "Brother"] },
        { prompt: "If all Bloops are Razzies and all Razzies are Lazzies, then all Bloops are definitely?", correct: "Lazzies", wrong: ["Razzies only", "Not Lazzies", "Cannot say"] },
      ] as const);
      return { category: "Logic", prompt: rel.prompt, correct: rel.correct, distractors: () => [...rel.wrong] };
    }
  }
}

const CATEGORY_GENERATORS: Record<AptitudeDifficulty, ((seed: number, salt: number) => RawQuestion | null)[]> = {
  easy: [
    (s, i) => mentalMath(s, i, "easy"),
    (s, i) => numberSeries(s, i, "easy"),
    (s, i) => wordProblem(s, i, "easy"),
    (s, i) => logic(s, i, "easy"),
    (s, i) => analogy(s, i),
  ],
  medium: [
    (s, i) => mentalMath(s, i, "medium"),
    (s, i) => numberSeries(s, i, "medium"),
    (s, i) => wordProblem(s, i, "medium"),
    (s, i) => logic(s, i, "medium"),
    (s, i) => analogy(s, i),
    (s, i) => coding(s, i, "medium"),
  ],
  hard: [
    (s, i) => mentalMath(s, i, "hard"),
    (s, i) => numberSeries(s, i, "hard"),
    (s, i) => wordProblem(s, i, "hard"),
    (s, i) => logic(s, i, "hard"),
    (s, i) => analogy(s, i),
    (s, i) => coding(s, i, "hard"),
  ],
  expert: [
    (s, i) => mentalMath(s, i, "expert"),
    (s, i) => numberSeries(s, i, "expert"),
    (s, i) => wordProblem(s, i, "expert"),
    (s, i) => logic(s, i, "expert"),
    (s, i) => analogy(s, i),
    (s, i) => coding(s, i, "expert"),
  ],
};

/** Build the deterministic question list for a round. */
export function createAptitudeRound(difficulty: AptitudeDifficulty, seed: number): AptitudeQuestion[] {
  const level = APTITUDE_LEVELS[difficulty];
  const gens = CATEGORY_GENERATORS[difficulty];
  const questions: AptitudeQuestion[] = [];
  const usedPrompts = new Set<string>();
  for (let i = 0; i < level.questions; i++) {
    const salt = i * 131 + 7;
    // Cycle generators with a seeded offset so categories interleave evenly.
    let made: AptitudeQuestion | null = null;
    for (let attempt = 0; attempt < gens.length * 3 && !made; attempt++) {
      const gen = gens[(i * 2 + attempt) % gens.length];
      const raw = gen(seed, salt + attempt * 17);
      if (!raw || usedPrompts.has(raw.prompt)) continue;
      const { options: opts, answerIndex } = options(seed, salt + attempt * 31, raw.correct, raw.distractors);
      made = { category: raw.category, prompt: raw.prompt, options: opts, answerIndex, answer: raw.correct };
    }
    if (!made) {
      // Practically unreachable fallback.
      const a = 6 + (i % 9), b = 4 + (i % 7);
      const { options: opts, answerIndex } = options(seed, salt, String(a + b), () => [String(a + b + 1), String(a + b + 2), String(a * b)]);
      made = { category: "Mental Math", prompt: `What is ${a} + ${b}?`, options: opts, answerIndex, answer: String(a + b) };
    }
    usedPrompts.add(made.prompt);
    questions.push(made);
  }
  return questions;
}

/** Client-side score estimate — accuracy and speed drive it. */
export function aptitudeScore(difficulty: AptitudeDifficulty, elapsedSeconds: number, correct: number, total: number, wrongAttempts: number): number {
  const level = APTITUDE_LEVELS[difficulty];
  const accuracy = total > 0 ? correct / total : 0;
  const timeFactor = Math.max(0.4, Math.min(1, level.parSeconds / Math.max(1, elapsedSeconds)));
  const cleanBonus = wrongAttempts === 0 ? 1.15 : wrongAttempts <= 2 ? 1.05 : 1;
  return Math.max(0, Math.round(level.basePoints * accuracy * timeFactor * cleanBonus));
}
