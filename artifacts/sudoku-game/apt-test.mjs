// src/lib/aptitude.ts
var APTITUDE_LEVELS = {
  easy: { id: "easy", label: "Easy", questions: 8, mode: "baby", parSeconds: 120, basePoints: 300, xp: 1, gems: 1 },
  medium: { id: "medium", label: "Medium", questions: 10, mode: "baby", parSeconds: 200, basePoints: 650, xp: 2, gems: 2 },
  hard: { id: "hard", label: "Hard", questions: 12, mode: "adult", parSeconds: 320, basePoints: 1300, xp: 3, gems: 3 },
  expert: { id: "expert", label: "Expert", questions: 15, mode: "adult", parSeconds: 460, basePoints: 2400, xp: 4, gems: 5 }
};
var APTITUDE_DIFFICULTIES = Object.keys(APTITUDE_LEVELS);
function rand(seed, salt) {
  let a2 = seed >>> 0 ^ Math.imul(salt + 1, 2654435761);
  a2 |= 0;
  a2 = a2 + 1831565813 | 0;
  let t = Math.imul(a2 ^ a2 >>> 15, 1 | a2);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
}
function int(seed, salt, min, max) {
  return min + Math.floor(rand(seed, salt) * (max - min + 1));
}
function pick(seed, salt, arr) {
  return arr[Math.floor(rand(seed, salt) * arr.length)];
}
function options(seed, salt, correct, makeDistractors) {
  const seen = /* @__PURE__ */ new Set([correct]);
  const distractors = [];
  for (const d of makeDistractors()) {
    if (!seen.has(d) && distractors.length < 3) {
      seen.add(d);
      distractors.push(d);
    }
  }
  let n = 1;
  const numeric = Number(correct);
  while (distractors.length < 3) {
    const extra = Number.isFinite(numeric) ? String(numeric + n * 7 + int(seed, salt + n, 1, 9)) : `${correct} \xB7 ${n}`;
    if (!seen.has(extra)) {
      seen.add(extra);
      distractors.push(extra);
    }
    n++;
  }
  const all = [correct, ...distractors];
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(rand(seed, salt * 31 + i) * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  return { options: all, answerIndex: all.indexOf(correct) };
}
function mentalMath(seed, salt, d) {
  const big = d === "easy" ? 20 : d === "medium" ? 60 : d === "hard" ? 250 : 900;
  const kind = int(seed, salt, 0, d === "easy" ? 3 : 5);
  const a2 = int(seed, salt + 1, 5, big);
  const b2 = int(seed, salt + 2, 2, Math.max(3, Math.floor(big / 3)));
  switch (kind) {
    case 0:
      return { category: "Mental Math", prompt: `What is ${a2} + ${b2}?`, correct: String(a2 + b2), distractors: () => [String(a2 + b2 + int(seed, salt + 3, 1, 9)), String(a2 + b2 - int(seed, salt + 4, 1, 5)), String(a2 * b2 % 100)] };
    case 1:
      return { category: "Mental Math", prompt: `What is ${a2 + b2} \u2212 ${b2}?`, correct: String(a2), distractors: () => [String(a2 + int(seed, salt + 3, 1, 9)), String(a2 - int(seed, salt + 4, 1, 4)), String(a2 + b2)] };
    case 2:
      return { category: "Mental Math", prompt: `What is ${b2} \xD7 ${int(seed, salt + 5, 2, 9)}?`, correct: String(b2 * int(seed, salt + 5, 2, 9)), distractors: () => [String(b2 * int(seed, salt + 5, 2, 9) + b2), String(b2 * int(seed, salt + 5, 2, 9) - b2), String(b2 + int(seed, salt + 5, 2, 9))] };
    case 3: {
      const q = int(seed, salt + 6, 2, 12), div = int(seed, salt + 7, 2, 12), dividend = q * div;
      return { category: "Mental Math", prompt: `What is ${dividend} \xF7 ${div}?`, correct: String(q), distractors: () => [String(q + int(seed, salt + 8, 1, 4)), String(q * 2), String(div)] };
    }
    case 4: {
      const pct = pick(seed, salt + 9, [10, 20, 25, 50]);
      const base = int(seed, salt + 10, 20, 400);
      return { category: "Mental Math", prompt: `What is ${pct}% of ${base}?`, correct: String(base * pct / 100), distractors: () => [String(base * pct / 100 + pct), String(base - base * pct / 100), String(base * pct / 10)] };
    }
    default: {
      const n = int(seed, salt + 11, 3, 9);
      const vals = Array.from({ length: n }, (_, i) => int(seed, salt + 12 + i, 4, 30));
      const sum = vals.reduce((s, v) => s + v, 0);
      if (sum % n !== 0) return null;
      const avg = sum / n;
      return { category: "Mental Math", prompt: `What is the average of ${vals.join(", ")}?`, correct: String(avg), distractors: () => [String(avg + 1), String(avg - 1), String(n)] };
    }
  }
}
function numberSeries(seed, salt, d) {
  const kind = int(seed, salt, 0, d === "easy" ? 2 : d === "medium" ? 4 : 6);
  const start = int(seed, salt + 1, 1, d === "expert" ? 40 : 15);
  const step = int(seed, salt + 2, 2, d === "expert" ? 13 : 9);
  const fmt = (arr) => arr.join(", ") + ", ?";
  let series = [];
  let next = 0;
  let rule = "";
  switch (kind) {
    case 0:
      series = [start, start + step, start + 2 * step];
      next = start + 3 * step;
      rule = "add";
      break;
    case 1: {
      const r = int(seed, salt + 3, 2, 3);
      series = [start, start * r, start * r * r];
      next = start * r * r * r;
      rule = "multiply";
      break;
    }
    case 2: {
      const base = int(seed, salt + 4, 1, 12);
      series = [base * base, (base + 1) * (base + 1), (base + 2) * (base + 2)];
      next = (base + 3) * (base + 3);
      rule = "squares";
      break;
    }
    case 3: {
      series = [start, start + step, start + 2 * step + 1, start + 3 * step + 3];
      next = start + 4 * step + 6;
      rule = "add-growing";
      break;
    }
    case 4: {
      const m = int(seed, salt + 5, 2, 4);
      series = [start, start * m - 1, start * m * m - m - 1, start * m * m * m - m * m - m - 1];
      next = series[3] * m - (m * m * m - 1) / (m - 1) * 0 - series[3] + (series[3] * m - series[2] * m + series[2] - series[1]);
      rule = "pattern";
      break;
    }
    case 5: {
      series = [start, start + 1, start + 3, start + 6];
      next = start + 10;
      rule = "triangular";
      break;
    }
    default: {
      const alt = int(seed, salt + 6, 2, 6);
      series = [start, start + alt, start + alt + 1, start + 2 * alt + 1];
      next = start + 2 * alt + 2;
      rule = "alt";
      break;
    }
  }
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
      const set = /* @__PURE__ */ new Set();
      for (let attempt = 0; attempt < 60 && set.size < 6; attempt++) {
        const delta = int(seed, salt + 20 + attempt, -step - 3, step + 3);
        const cand = next + delta + (rule === "squares" ? int(seed, salt + 30 + attempt, -5, 5) : 0);
        if (cand !== next && cand > 0) set.add(cand);
      }
      return [...set].map(String);
    }
  };
}
var ANALOGY_BANK = [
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
  { a: "Bird", b: "Nest", c: "Bee", d: "Hive", answer: "Hive" }
];
var ANALOGY_DISTRACTORS = ["Market", "Hospital", "River", "Ocean", "Tree", "Flower", "Chair", "Table", "Happy", "Sad", "Fast", "Slow", "Sun", "Moon", "Dog", "Horse", "Hand", "Foot", "North", "South"];
function analogy(seed, salt) {
  const item = pick(seed, salt, ANALOGY_BANK);
  const distractors = ANALOGY_DISTRACTORS.filter((w) => w !== item.answer && w !== item.d && w !== item.c && w !== item.a && w !== item.b).slice(0, 3);
  while (distractors.length < 3) distractors.push(`Option ${distractors.length + 1}`);
  return { category: "Analogy", prompt: `${item.a} : ${item.b} :: ${item.c} : ?`, correct: item.answer, distractors: () => distractors };
}
var CODING_BANK = [
  { word: "CAT", code: "DBU", hint: "each letter +1" },
  { word: "DOG", code: "EPH", hint: "each letter +1" },
  { word: "SUN", code: "TVO", hint: "each letter +1" },
  { word: "BAT", code: "AZS", hint: "each letter \u22121" },
  { word: "FISH", code: "GJTI", hint: "each letter +1" },
  { word: "COW", code: "DPX", hint: "each letter +1" },
  { word: "HAT", code: "GZS", hint: "each letter \u22121" },
  { word: "PEN", code: "QFO", hint: "each letter +1" },
  { word: "STAR", code: "RUBS", hint: "each letter +1" },
  { word: "MOON", code: "LNNM", hint: "each letter \u22121" }
];
var EXTRA_WORDS = ["BALL", "TREE", "FISH", "BOOK", "DESK", "LAMP", "DOOR", "ROAD", "STAR", "MOON", "CAKE", "RAIN"];
function shiftWord(word, dir) {
  return word.split("").map((ch) => String.fromCharCode((ch.charCodeAt(0) - 65 + dir + 26) % 26 + 65)).join("");
}
function coding(seed, salt, d) {
  if (d === "easy") return null;
  const dir = int(seed, salt, 0, 1) === 0 ? 1 : -1;
  const word = d === "medium" ? pick(seed, salt + 1, ["CAT", "DOG", "SUN", "BAT", "COW", "HAT"]) : pick(seed, salt + 1, EXTRA_WORDS);
  const example = CODING_BANK.find((w) => w.word === word && (dir === 1 && w.hint.includes("+1") || dir === -1 && w.hint.includes("\u22121")));
  const target = pick(seed, salt + 2, EXTRA_WORDS.filter((w) => w !== word));
  const code = shiftWord(target, dir);
  const wrongs = [...new Set(
    EXTRA_WORDS.filter((w) => w !== target).map((w) => shiftWord(w, dir === 1 ? -1 : 1)).filter((w) => w !== code)
  )].slice(0, 3);
  return {
    category: "Coding-Decoding",
    prompt: `In a code, ${example ? `${example.word} is written as ${example.code}` : `${word} is written as ${shiftWord(word, dir)}`} (${dir === 1 ? "each letter moves one step forward" : "each letter moves one step backward"} in the alphabet). How is ${target} written?`,
    correct: code,
    distractors: () => [...wrongs]
  };
}
function wordProblem(seed, salt, d) {
  const kind = int(seed, salt, 0, d === "expert" ? 5 : 4);
  const money = (n) => `\u20B9${n}`;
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
      const costPrice = int(seed, salt + 6, 100, d === "expert" ? 2e3 : 900);
      const profitPct = int(seed, salt + 7, 10, 40);
      const sp = Math.round(costPrice * (1 + profitPct / 100));
      return { category: "Word Problem", prompt: `An item bought for ${money(costPrice)} is sold at a profit of ${profitPct}%. What is the selling price?`, correct: money(sp), distractors: () => [money(costPrice), money(costPrice + profitPct), money(Math.round(costPrice * (1 - profitPct / 100)))] };
    }
    case 3: {
      const principal = int(seed, salt + 8, 500, d === "expert" ? 1e4 : 4e3);
      const rate = pick(seed, salt + 9, [5, 8, 10, 12]);
      const years = int(seed, salt + 10, 1, 4);
      const si = principal * rate * years / 100;
      return { category: "Word Problem", prompt: `Simple interest on ${money(principal)} at ${rate}% per year for ${years} year${years > 1 ? "s" : ""} is?`, correct: money(si), distractors: () => [money(si * 2), money(principal), money(si + principal * rate / 100)] };
    }
    case 4: {
      const a2 = int(seed, salt + 11, 5, 40), b2 = int(seed, salt + 12, 5, 40), c = int(seed, salt + 13, 5, 40);
      if ((a2 + b2 + c) % 3 !== 0) return null;
      const avg = (a2 + b2 + c) / 3;
      return { category: "Word Problem", prompt: `The average of three numbers is ${avg}. Two of them are ${a2} and ${b2}. What is the third?`, correct: String(3 * avg - a2 - b2), distractors: () => [String(avg), String(3 * avg - a2), String(3 * avg - b2)] };
    }
    default: {
      const total = int(seed, salt + 14, 20, 60);
      const ratioA = int(seed, salt + 15, 1, 4), ratioB = int(seed, salt + 16, 1, 4);
      const sum = ratioA + ratioB;
      const partA = total * ratioA / sum;
      return { category: "Word Problem", prompt: `\u20B9${total} is divided between A and B in the ratio ${ratioA}:${ratioB}. How much does A get?`, correct: money(partA), distractors: () => [money(total * ratioB / sum), money(partA + 10), money(total / sum)] };
    }
  }
}
function logic(seed, salt, d) {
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
      const triples = d === "easy" || d === "medium" ? [[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15]] : [[8, 15, 17], [7, 24, 25], [20, 21, 29], [12, 35, 37]];
      const [north, east, dist] = pick(seed, salt + 4, triples);
      return { category: "Logic", prompt: `A man walks ${north} km north and then ${east} km east. How far is he from the starting point?`, correct: `${dist} km`, distractors: () => [`${north + east} km`, `${Math.abs(north - east) + 2} km`, `${north * east} km`] };
    }
    case 2: {
      const items = pick(seed, salt + 6, [
        { list: "11, 13, 17, 19, ?", next: 23, wrong: [21, 25, 29] },
        { list: "4, 9, 16, 25, ?", next: 36, wrong: [30, 49, 64] },
        { list: "2, 6, 12, 20, ?", next: 30, wrong: [24, 28, 42] }
      ]);
      return { category: "Logic", prompt: `What comes next? ${items.list}`, correct: String(items.next), distractors: () => items.wrong.map(String) };
    }
    default: {
      const rel = pick(seed, salt + 7, [
        { prompt: "Pointing to a photograph, Ravi says, 'She is the daughter of my grandfather's only son.' How is she related to Ravi?", correct: "Sister", wrong: ["Mother", "Aunt", "Cousin"] },
        { prompt: "A is B's brother. C is B's mother. D is C's father. How is A related to D?", correct: "Grandson", wrong: ["Son", "Nephew", "Brother"] },
        { prompt: "If all Bloops are Razzies and all Razzies are Lazzies, then all Bloops are definitely?", correct: "Lazzies", wrong: ["Razzies only", "Not Lazzies", "Cannot say"] }
      ]);
      return { category: "Logic", prompt: rel.prompt, correct: rel.correct, distractors: () => [...rel.wrong] };
    }
  }
}
var CATEGORY_GENERATORS = {
  easy: [
    (s, i) => mentalMath(s, i, "easy"),
    (s, i) => numberSeries(s, i, "easy"),
    (s, i) => wordProblem(s, i, "easy"),
    (s, i) => logic(s, i, "easy"),
    (s, i) => analogy(s, i)
  ],
  medium: [
    (s, i) => mentalMath(s, i, "medium"),
    (s, i) => numberSeries(s, i, "medium"),
    (s, i) => wordProblem(s, i, "medium"),
    (s, i) => logic(s, i, "medium"),
    (s, i) => analogy(s, i),
    (s, i) => coding(s, i, "medium")
  ],
  hard: [
    (s, i) => mentalMath(s, i, "hard"),
    (s, i) => numberSeries(s, i, "hard"),
    (s, i) => wordProblem(s, i, "hard"),
    (s, i) => logic(s, i, "hard"),
    (s, i) => analogy(s, i),
    (s, i) => coding(s, i, "hard")
  ],
  expert: [
    (s, i) => mentalMath(s, i, "expert"),
    (s, i) => numberSeries(s, i, "expert"),
    (s, i) => wordProblem(s, i, "expert"),
    (s, i) => logic(s, i, "expert"),
    (s, i) => analogy(s, i),
    (s, i) => coding(s, i, "expert")
  ]
};
function createAptitudeRound(difficulty, seed) {
  const level = APTITUDE_LEVELS[difficulty];
  const gens = CATEGORY_GENERATORS[difficulty];
  const questions = [];
  const usedPrompts = /* @__PURE__ */ new Set();
  for (let i = 0; i < level.questions; i++) {
    const salt = i * 131 + 7;
    let made = null;
    for (let attempt = 0; attempt < gens.length * 3 && !made; attempt++) {
      const gen = gens[(i * 2 + attempt) % gens.length];
      const raw = gen(seed, salt + attempt * 17);
      if (!raw || usedPrompts.has(raw.prompt)) continue;
      const { options: opts, answerIndex } = options(seed, salt + attempt * 31, raw.correct, raw.distractors);
      made = { category: raw.category, prompt: raw.prompt, options: opts, answerIndex, answer: raw.correct };
    }
    if (!made) {
      const a2 = 6 + i % 9, b2 = 4 + i % 7;
      const { options: opts, answerIndex } = options(seed, salt, String(a2 + b2), () => [String(a2 + b2 + 1), String(a2 + b2 + 2), String(a2 * b2)]);
      made = { category: "Mental Math", prompt: `What is ${a2} + ${b2}?`, options: opts, answerIndex, answer: String(a2 + b2) };
    }
    usedPrompts.add(made.prompt);
    questions.push(made);
  }
  return questions;
}
function aptitudeScore(difficulty, elapsedSeconds, correct, total, wrongAttempts) {
  const level = APTITUDE_LEVELS[difficulty];
  const accuracy = total > 0 ? correct / total : 0;
  const timeFactor = Math.max(0.4, Math.min(1, level.parSeconds / Math.max(1, elapsedSeconds)));
  const cleanBonus = wrongAttempts === 0 ? 1.15 : wrongAttempts <= 2 ? 1.05 : 1;
  return Math.max(0, Math.round(level.basePoints * accuracy * timeFactor * cleanBonus));
}

// apt-test.ts
for (const d of ["easy", "medium", "hard", "expert"]) {
  let bad = 0;
  const cats = /* @__PURE__ */ new Set();
  for (let seed = 1; seed <= 200; seed++) {
    const qs = createAptitudeRound(d, seed);
    if (qs.length !== APTITUDE_LEVELS[d].questions) {
      bad++;
      console.log(d, seed, "count", qs.length);
      continue;
    }
    for (const q of qs) {
      cats.add(q.category);
      if (q.options.length !== 4) {
        bad++;
        console.log("opts", d, seed, q.prompt);
      }
      if (new Set(q.options).size !== 4) {
        bad++;
        console.log("dup", d, seed, q.options);
      }
      if (q.options[q.answerIndex] !== q.answer) {
        bad++;
        console.log("ans", d, seed, q.prompt, q.answerIndex, q.options);
      }
    }
  }
  console.log(d, "questions:", APTITUDE_LEVELS[d].questions, "categories:", [...cats].join(", "), "bad:", bad);
}
var a = createAptitudeRound("hard", 42);
var b = createAptitudeRound("hard", 42);
console.log("deterministic:", JSON.stringify(a) === JSON.stringify(b));
console.log("score sample:", aptitudeScore("expert", 300, 15, 15, 0));
for (const q of createAptitudeRound("medium", 7).slice(0, 4)) console.log("Q:", q.prompt, "\u2192", q.answer, "|", q.options.join(" / "));
for (const q of createAptitudeRound("expert", 9).slice(0, 4)) console.log("Q:", q.prompt, "\u2192", q.answer, "|", q.options.join(" / "));
