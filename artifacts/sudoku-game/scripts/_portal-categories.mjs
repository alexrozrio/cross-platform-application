import { readFileSync, writeFileSync } from "node:fs";
const file = "src/pages/portal.tsx";
let src = readFileSync(file, "utf8");
const CAT = {
  number: ["sudoku", "game-2048", "maths-operator"],
  word: ["word-search", "jumble"],
  memory: ["memory", "memory-order", "odd-images"],
  puzzle: ["jigsaw", "slide-puzzle", "pipe-connect", "light-connect", "box-push", "liquid-tube", "color-loops", "ring-sort", "bolt-sort", "traffic-jam", "animal-escape", "mahjong"],
  arcade: ["minesweeper", "snake", "rubiks"],
  quiz: ["aptitude"],
};
let count = 0;
for (const [cat, ids] of Object.entries(CAT)) {
  for (const id of ids) {
    const needle = `id: "${id}", name:`;
    const replacement = `id: "${id}", category: "${cat}", name:`;
    const occurrences = src.split(needle).length - 1;
    if (occurrences !== 1) { console.log(`WARN ${id}: ${occurrences}`); continue; }
    src = src.replace(needle, replacement);
    count++;
  }
}
const qNeedle = "id: quizGameId(id), name:";
if (src.split(qNeedle).length - 1 === 1) {
  src = src.replace(qNeedle, 'id: quizGameId(id), category: "quiz", name:');
  count++;
} else console.log("WARN quizGameId:", src.split(qNeedle).length - 1);
console.log("categories added:", count);
writeFileSync(file, src);
