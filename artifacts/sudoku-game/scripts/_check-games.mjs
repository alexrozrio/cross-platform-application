import { readFileSync } from "node:fs";
const s = readFileSync("C:/Users/Alex Rozario/AppData/Roaming/devin/User/History/33be22e/o0tE.tsx", "utf8");
for (const g of ["animal-escape","traffic-jam","bolt-sort","ring-sort","color-loops","liquid-tube","box-push","aptitude","odd-images","memory-order","pipe-connect","light-connect","maths-operator","mahjong","rubiks","word-search","jigsaw","snake","minesweeper","jumble","slide-puzzle","game-2048","memory","sudoku"]) {
  console.log(g, s.split(g).length - 1);
}
