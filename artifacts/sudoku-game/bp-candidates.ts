import { parseBoxPushLayout } from "./src/lib/box-push.ts";

function solve(p: ReturnType<typeof parseBoxPushLayout>, maxStates = 300000): number | null {
  const W = p.width;
  const dirs = [[0, -1], [0, 1], [-1, 0], [1, 0]];
  const idx = (x: number, y: number) => y * W + x;
  const targetsArr = [...p.targets];
  const floodMin = (boxes: Set<number>, start: number) => {
    const seen = new Set<number>(boxes);
    const stack = [start];
    let min = start;
    while (stack.length) {
      const c = stack.pop()!;
      if (c < min) min = c;
      const cx = c % W, cy = (c / W) | 0;
      for (const [dx, dy] of dirs) {
        const nx = cx + dx, ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= p.height) continue;
        const ni = idx(nx, ny);
        if (p.walls.has(ni) || seen.has(ni)) continue;
        seen.add(ni); stack.push(ni);
      }
    }
    return min;
  };
  const reachSet = (boxes: Set<number>, start: number) => {
    const reach = new Set<number>();
    const stack = [start];
    reach.add(start);
    while (stack.length) {
      const c = stack.pop()!;
      const cx = c % W, cy = (c / W) | 0;
      for (const [dx, dy] of dirs) {
        const nx = cx + dx, ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= p.height) continue;
        const ni = idx(nx, ny);
        if (p.walls.has(ni) || boxes.has(ni) || reach.has(ni)) continue;
        reach.add(ni); stack.push(ni);
      }
    }
    return reach;
  };
  const startBoxes = [...p.boxesStart].sort((a, b) => a - b).join(",");
  const start = startBoxes + "|" + floodMin(p.boxesStart, p.playerStart);
  const dist = new Map<string, number>([[start, 0]]);
  const q = [start];
  let head = 0;
  while (head < q.length) {
    const s = q[head++];
    const d = dist.get(s)!;
    const [bk, rk] = s.split("|");
    const boxes = new Set(bk ? bk.split(",").map(Number) : []);
    if (targetsArr.every((t) => boxes.has(t))) return d;
    if (dist.size > maxStates) return -1;
    const reach = reachSet(boxes, +rk);
    for (const b of boxes) {
      const bx = b % W, by = (b / W) | 0;
      for (const [dx, dy] of dirs) {
        const sx = bx - dx, sy = by - dy, tx = bx + dx, ty = by + dy;
        if (sx < 0 || sy < 0 || sx >= W || sy >= p.height || tx < 0 || ty < 0 || tx >= W || ty >= p.height) continue;
        const si = idx(sx, sy), ti = idx(tx, ty);
        if (p.walls.has(si) || p.walls.has(ti) || boxes.has(ti) || !reach.has(si)) continue;
        const nb = new Set(boxes);
        nb.delete(b);
        nb.add(ti);
        const nbk = [...nb].sort((a1, b1) => a1 - b1).join(",");
        const ns = nbk + "|" + floodMin(nb, b);
        if (!dist.has(ns)) {
          dist.set(ns, d + 1);
          q.push(ns);
        }
      }
    }
  }
  return null;
}

const CANDIDATES: Record<string, string[][]> = {
  easy2: [
    [
      "#########",
      "#       #",
      "#  $    #",
      "#  .    #",
      "#  $    #",
      "#  .    #",
      "#   @   #",
      "#########",
    ],
    [
      "#########",
      "#       #",
      "# $$    #",
      "# ..    #",
      "#       #",
      "#   @   #",
      "#########",
    ],
    [
      "#########",
      "#       #",
      "# .  $  #",
      "#    $  #",
      "# .     #",
      "#   @   #",
      "#########",
    ],
  ],
  medium: [
    [
      "##########",
      "#        #",
      "# .$$.   #",
      "#        #",
      "#   ..   #",
      "#        #",
      "#   @    #",
      "##########",
    ],
    [
      "##########",
      "#        #",
      "# $$  $$ #",
      "# ..  .. #",
      "#        #",
      "#   @    #",
      "##########",
    ],
    [
      "##########",
      "#   ##   #",
      "# $ $$ $ #",
      "# . .. . #",
      "#   ##   #",
      "#   @    #",
      "##########",
    ],
    [
      "##########",
      "#        #",
      "# .#  #. #",
      "# $#  #$ #",
      "# .#  #. #",
      "#   @    #",
      "##########",
    ],
  ],
  hard: [
    [
      "###########",
      "#         #",
      "# .  ##  .#",
      "# $  ##  $#",
      "# .     . #",
      "#   ##    #",
      "#  $  $   #",
      "#   @     #",
      "###########",
    ],
    [
      "###########",
      "#         #",
      "# . #  # .#",
      "# $ #  # $#",
      "# . #  # .#",
      "#   #  #  #",
      "#  $    $ #",
      "#    @    #",
      "###########",
    ],
    [
      "###########",
      "#   . .   #",
      "#  $ # $  #",
      "#  # # #  #",
      "# . # # . #",
      "#  $ # $  #",
      "#   # #   #",
      "#    @    #",
      "###########",
    ],
  ],
  expert: [
    [
      "############",
      "#          #",
      "# .  ##  . #",
      "# $  ##  $ #",
      "# .      . #",
      "#   ##     #",
      "#  $  ## $ #",
      "#  .  ## . #",
      "#     @    #",
      "############",
    ],
    [
      "############",
      "#          #",
      "# . #  # . #",
      "# $ #  # $ #",
      "# . #  # . #",
      "#   #  #   #",
      "# $ #  # $ #",
      "# . #  # . #",
      "#    @     #",
      "############",
    ],
    [
      "############",
      "#          #",
      "# . ## ## .#",
      "# $ ## ## $#",
      "# .      . #",
      "#  ##  ##  #",
      "# $ ## ## $ #",
      "# . ## ## .#",
      "#     @    #",
      "############",
    ],
  ],
};

for (const [name, layouts] of Object.entries(CANDIDATES)) {
  layouts.forEach((rows, i) => {
    const p = parseBoxPushLayout(rows);
    const boxCount = [...p.boxesStart].length;
    const tCount = p.targets.size;
    const t0 = Date.now();
    const r = solve(p);
    console.log(`${name}[${i}] boxes=${boxCount} targets=${tCount} ->`, r === null ? "UNSOLVABLE" : r === -1 ? "TIMEOUT" : `solvable pushes=${r} (${Date.now() - t0}ms)`);
  });
}
