import fs from "node:fs";
import path from "node:path";

const fp = path.resolve(import.meta.dirname, "../scripts/prerender-public.mjs");
let src = fs.readFileSync(fp, "utf8");
const orig = src;

const FULL =
  "Sudoku, Memory Match, Jigsaw, Word Search, Minesweeper, Slide Puzzle, 2048, Jumble Words, Snake, Pipe Connect, Maths Operator, Light Connect, Aptitude, Box Push, Liquid Tube, Color Loops, Ring Sort, Traffic Jam, Animal Escape, Odd Images, Memory Order, Mahjong Solitaire, and Science, Maths & GK quizzes";

const edits = [
  // home description
  ["Snake, Pipe Connect, Maths Operator, Odd Images, Memory Order, Mahjong Solitaire, and Science, Maths & GK quizzes — with daily challenges, leaderboards, and guest play.",
   `${FULL} — with daily challenges, leaderboards, and guest play.`],
  // home Q&A answer
  ["Snake, Pipe Connect, Maths Operator, Odd Images, Memory Order, and Mahjong Solitaire — plus timed Science, Maths, and GK quizzes.",
   `${FULL} — plus timed Science, Maths, and GK quizzes.`],
  // guides description (had Rubik's + missing games)
  ["Snake, Odd Images, Memory Order, Mahjong Solitaire, Rubik's Cube, and Science, Maths & GK quizzes — with practical strategies",
   `${FULL} — with practical strategies`],
  // leaderboard description
  ["Snake, Odd Images, Memory Order, Mahjong Solitaire, and Science, Maths & GK quizzes — on weekly, monthly, and all-time boards.",
   `${FULL} — on weekly, monthly, and all-time boards.`],
  // leaderboard section
  ["Snake, Odd Images, Memory Order, and the Science, Maths & GK quizzes — contribute points",
   `${FULL} — contribute points`],
  // challenges description
  ["Snake, Odd Images, Memory Order, and the quizzes — compare scores",
   `${FULL} — compare scores`],
  // challenges "every game supported" section
  ["Duels are available for Sudoku, Memory Match, Jigsaw, Word Search, Minesweeper, Slide Puzzle, Odd Images, Memory Order, and the Science, Maths & GK quizzes.",
   `Duels are available for every game — ${FULL}.`],
  // about description
  ["Snake, Odd Images, Memory Order, Mahjong Solitaire, and Science, Maths & GK quizzes — board choices",
   `${FULL} — board choices`],
  // privacy(?) description line 621
  ["Snake, Pipe Connect, Maths Operator, Odd Images, Memory Order, Mahjong Solitaire, and Science, Maths & GK quizzes — plus daily challenges, leaderboards, and achievements.",
   `${FULL} — plus daily challenges, leaderboards, and achievements.`],
  // terms intro
  ["including its Sudoku, Memory Match, Jigsaw, Word Search, Minesweeper, Slide Puzzle, Odd Images, Memory Order, and quiz games, accounts, challenges, and virtual rewards.",
   `including its ${FULL}, accounts, challenges, and virtual rewards.`],
];

let misses = 0;
for (const [oldStr, newStr] of edits) {
  if (src.includes(oldStr)) {
    src = src.replace(oldStr, newStr);
  } else {
    misses++;
    console.log("MISS:", oldStr.slice(0, 80));
  }
}
if (src !== orig) fs.writeFileSync(fp, src);
console.log(misses === 0 ? "all applied" : `${misses} misses`);
