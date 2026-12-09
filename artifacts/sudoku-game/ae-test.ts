import { generateAnimalEscapePuzzle, ANIMAL_ESCAPE_LEVELS, solveAnimalEscape, animalEscapePiecesForSeed } from "./src/lib/animal-escape";
for (const d of ["easy","medium","hard","expert"] as const) {
  const t0 = Date.now();
  const times: number[] = [];
  for (let s = 1; s <= 5; s++) {
    const t = Date.now();
    const pieces = generateAnimalEscapePuzzle(d, s * 7919);
    times.push(Date.now() - t);
    const sol = solveAnimalEscape(pieces, ANIMAL_ESCAPE_LEVELS[d].size, 100000);
    console.log(d, "seed", s, "gen", times[times.length-1], "ms", "bfs", sol, "pieces", pieces.length);
  }
  console.log(d, "avg gen", Math.round(times.reduce((a,b)=>a+b,0)/times.length), "ms");
}
