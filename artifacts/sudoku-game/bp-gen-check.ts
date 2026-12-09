import { BOX_PUSH_LEVELS, generateBoxPushPuzzle, createBoxPushGame, applyBoxPushMove, BOX_PUSH_DIRECTIONS } from "./src/lib/box-push.ts";
for (const diff of ["easy","medium","hard","expert"] as const) {
  const t0=Date.now();
  let minP=1e9,maxP=0,sum=0;
  for(let s=1;s<=50;s++){
    const g=createBoxPushGame(diff, s*104729+7);
    // count initial boxes on targets & verify puzzle dims
    if(g.puzzle.boxesStart.size!==BOX_PUSH_LEVELS[diff].boxes) console.log(diff,"BOX MISMATCH",g.puzzle.boxesStart.size);
    minP=Math.min(minP,g.puzzle.targets.size); // targets count sanity
  }
  console.log(diff,"gen 50 puzzles in",Date.now()-t0,"ms; targets=",minP);
}
// quick move smoke test
const g=createBoxPushGame("easy",42);
let st=g;
for(let i=0;i<200 && !st.won;i++){
  const d=BOX_PUSH_DIRECTIONS[Math.floor(Math.random()*4)];
  const n=applyBoxPushMove(st,d);
  if(n) st=n;
}
console.log("smoke: moves",st.moves,"pushes",st.pushes,"won",st.won);
