import fs from "node:fs";
import path from "node:path";

const SRC = path.resolve(import.meta.dirname, "../src");

// Full visible-game tail starting at "Snake," — used to replace stale tails.
const TAIL_AND =
  "Snake, Pipe Connect, Maths Operator, Light Connect, Aptitude, Box Push, Liquid Tube, Color Loops, Ring Sort, Traffic Jam, Animal Escape, Odd Images, Memory Order, Mahjong Solitaire, and Science, Maths & GK quizzes";

const edits = [
  ["pages/not-found.tsx", [
    ["Snake, Odd Images, Memory Order, Mahjong Solitaire, and Science, Maths & GK quizzes.", `${TAIL_AND}.`],
  ]],
  ["pages/portal.tsx", [
    ["Snake, Pipe Connect, Odd Images, Memory Order, Mahjong Solitaire, and Science, Maths & GK quizzes — with daily challenges", `${TAIL_AND} — with daily challenges`],
    ["Snake, Pipe Connect, Odd Images, Memory Order, and Science, Maths & GK quizzes. Choose a game", `${TAIL_AND}. Choose a game`],
  ]],
  ["pages/profile.tsx", [
    ["Snake, Pipe Connect, Odd Images, Memory Order, and the quizzes.", `${TAIL_AND}.`],
  ]],
  ["pages/privacy-policy.tsx", [
    ["Snake, Odd Images, Memory Order, Mahjong Solitaire, and Science, Maths & GK quizzes: puzzle", `${TAIL_AND}: puzzle`],
  ]],
  ["pages/terms-of-service.tsx", [
    ["Snake, Odd Images, Memory Order, Mahjong Solitaire, and Science, Maths & GK quizzes (\"Service\")", `${TAIL_AND} ("Service")`],
  ]],
  ["pages/themes.tsx", [
    ["Snake, Odd Images, Memory Order, Mahjong Solitaire, and the quizzes. Preview", `${TAIL_AND}. Preview`],
  ]],
  ["pages/challenges.tsx", [
    ["Snake, Pipe Connect, Odd Images, Memory Order, Mahjong Solitaire, and Science, Maths & GK quizzes — compare scores", `${TAIL_AND} — compare scores`],
    ["Snake, Pipe Connect, Odd Images, Memory Order, Mahjong Solitaire, or the Science, Maths & GK quizzes. Winner takes", "Snake, Pipe Connect, Maths Operator, Light Connect, Aptitude, Box Push, Liquid Tube, Color Loops, Ring Sort, Traffic Jam, Animal Escape, Odd Images, Memory Order, Mahjong Solitaire, or the quizzes. Winner takes"],
    ["Snake, Pipe Connect, Odd Images, Memory Order, Mahjong Solitaire, or a quiz — to challenge", "Snake, Pipe Connect, Maths Operator, Light Connect, Aptitude, Box Push, Liquid Tube, Color Loops, Ring Sort, Traffic Jam, Animal Escape, Odd Images, Memory Order, Mahjong Solitaire, or a quiz — to challenge"],
  ]],
];

let totalMiss = 0;
for (const [rel, pairs] of edits) {
  const fp = path.join(SRC, rel);
  let src = fs.readFileSync(fp, "utf8");
  const orig = src;
  for (const [o, n] of pairs) {
    if (src.includes(o)) src = src.replace(o, n);
    else { totalMiss++; console.log(`MISS ${rel}: ${o.slice(0, 70)}`); }
  }
  if (src !== orig) fs.writeFileSync(fp, src);
}
console.log(totalMiss === 0 ? "all applied" : `${totalMiss} misses`);
