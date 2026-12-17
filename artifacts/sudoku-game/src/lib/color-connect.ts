// Color Connect engine: free-style line drawing. Matching colored endpoints
// are arranged on opposite edges of the board (top/bottom or left/right) and
// the player draws freehand lines between pairs without crossing another
// color's line or dot. Puzzles are deterministic per difficulty + seed and
// guaranteed solvable because pairs keep the same order on both edges.

export type ColorConnectDifficulty = "easy" | "medium" | "hard" | "expert";
export type ColorConnectOrientation = "vertical" | "horizontal";

export interface ColorConnectLevel {
  difficulty: ColorConnectDifficulty;
  label: string;
  description: string;
  pairs: number;
  parSeconds: number;
  basePoints: number;
  xp: number;
  gems: number;
  mode: "baby" | "adult";
}

export const COLOR_CONNECT_LEVELS: Record<ColorConnectDifficulty, ColorConnectLevel> = {
  easy: {
    difficulty: "easy",
    label: "Easy",
    description: "4 color pairs",
    pairs: 4,
    parSeconds: 120,
    basePoints: 250,
    xp: 1,
    gems: 1,
    mode: "baby",
  },
  medium: {
    difficulty: "medium",
    label: "Medium",
    description: "5 color pairs",
    pairs: 5,
    parSeconds: 240,
    basePoints: 450,
    xp: 2,
    gems: 2,
    mode: "baby",
  },
  hard: {
    difficulty: "hard",
    label: "Hard",
    description: "6 color pairs",
    pairs: 6,
    parSeconds: 420,
    basePoints: 800,
    xp: 3,
    gems: 3,
    mode: "adult",
  },
  expert: {
    difficulty: "expert",
    label: "Expert",
    description: "7 color pairs",
    pairs: 7,
    parSeconds: 720,
    basePoints: 1600,
    xp: 4,
    gems: 5,
    mode: "adult",
  },
};

export const COLOR_CONNECT_DIFFICULTIES = Object.keys(COLOR_CONNECT_LEVELS) as ColorConnectDifficulty[];
export const COLOR_CONNECT_ORIENTATIONS: ColorConnectOrientation[] = ["vertical", "horizontal"];

export function colorConnectLevelById(id: string): ColorConnectLevel | undefined {
  return COLOR_CONNECT_LEVELS[id as ColorConnectDifficulty];
}

export function colorConnectOrientationLabel(orientation: ColorConnectOrientation): string {
  return orientation === "vertical" ? "Top ↔ Bottom" : "Left ↔ Right";
}

export interface ColorConnectColorDef {
  value: number;
  name: string;
  hex: string;
}

export const COLOR_CONNECT_COLORS: ColorConnectColorDef[] = [
  { value: 0, name: "Red", hex: "#ef4444" },
  { value: 1, name: "Blue", hex: "#3b82f6" },
  { value: 2, name: "Green", hex: "#22c55e" },
  { value: 3, name: "Yellow", hex: "#facc15" },
  { value: 4, name: "Purple", hex: "#a855f7" },
  { value: 5, name: "Orange", hex: "#fb923c" },
  { value: 6, name: "Cyan", hex: "#22d3ee" },
];

export const COLOR_CONNECT_FREE_RESETS: Record<ColorConnectDifficulty, number> = {
  easy: 2,
  medium: 2,
  hard: 3,
  expert: 3,
};

export const COLOR_CONNECT_ENDPOINT_HIT_RADIUS = 0.065;
export const COLOR_CONNECT_LINE_CLEARANCE = 0.026;
export const COLOR_CONNECT_DOT_CLEARANCE = 0.045;
export const COLOR_CONNECT_BOUNDS_MARGIN = 0.015;
const PATH_ENDPOINT_TOLERANCE = 0.002;
const SLOT_START = 0.1;
const SLOT_END = 0.9;
const SLOT_JITTER_RATIO = 0.12;
const EDGE_INSET = 0.14;
const MAX_STROKE_POINTS = 2000;
const SOLVER_GRID = 57;
const SOLVER_SAFETY = 0.003;
const SOLVER_ORDER_ATTEMPTS = 8;
const SOLVER_LAYOUT_ATTEMPTS = 16;

export interface ColorConnectPoint {
  x: number;
  y: number;
}

export interface ColorConnectPair {
  color: number;
  name: string;
  hex: string;
  start: ColorConnectPoint;
  end: ColorConnectPoint;
}

export interface ColorConnectPuzzle {
  orientation: ColorConnectOrientation;
  pairs: ColorConnectPair[];
  solution: ColorConnectPoint[][];
}

export interface ColorConnectGameState {
  difficulty: ColorConnectDifficulty;
  orientation: ColorConnectOrientation;
  pairs: ColorConnectPair[];
  paths: ColorConnectPoint[][];
  moves: number;
  resets: number;
  hintsUsed: number;
  won: boolean;
  finishedAt: number | null;
}

export interface ColorConnectHint {
  color: number;
  points: ColorConnectPoint[];
  pathMatchesSolution: boolean;
}

export interface ColorConnectEndpointHit {
  color: number;
  side: "start" | "end";
  point: ColorConnectPoint;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function shuffled<T>(items: T[], rng: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function roundCoord(value: number): number {
  return Math.round(value * 10000) / 10000;
}

function roundPoint(point: ColorConnectPoint): ColorConnectPoint {
  return { x: roundCoord(point.x), y: roundCoord(point.y) };
}

function slotPositions(count: number, rng: () => number): number[] {
  if (count <= 1) return [0.5];
  const spacing = (SLOT_END - SLOT_START) / (count - 1);
  const jitter = spacing * SLOT_JITTER_RATIO;
  return Array.from({ length: count }, (_, index) => {
    const base = SLOT_START + spacing * index;
    const value = base + (rng() * 2 - 1) * jitter;
    return roundCoord(Math.min(0.93, Math.max(0.07, value)));
  });
}

type SolverSegment = [ColorConnectPoint, ColorConnectPoint];

function solveColorConnectRoutes(
  pairs: readonly ColorConnectPair[],
  solveSeed: number,
): ColorConnectPoint[][] | null {
  const count = pairs.length;
  const step = 1 / (SOLVER_GRID - 1);
  const coord = (index: number) => index * step;
  const gridIndex = (value: number) => Math.max(0, Math.min(SOLVER_GRID - 1, Math.round(value / step)));
  const nodeKey = (i: number, j: number) => j * SOLVER_GRID + i;
  const gridLineClear = COLOR_CONNECT_LINE_CLEARANCE + step * 0.9;
  const gridDotClear = COLOR_CONNECT_DOT_CLEARANCE + step * 0.9;
  const exactLineClear = COLOR_CONNECT_LINE_CLEARANCE + SOLVER_SAFETY;
  const exactDotClear = COLOR_CONNECT_DOT_CLEARANCE + SOLVER_SAFETY;

  const pointBlocked = (
    x: number,
    y: number,
    color: number,
    routed: readonly (readonly SolverSegment[])[],
  ): boolean => {
    const point = { x, y };
    if (!isPointInBounds(point)) return true;
    for (let other = 0; other < count; other++) {
      if (other === color) continue;
      const pair = pairs[other];
      if (distanceBetween(point, pair.start) < gridDotClear) return true;
      if (distanceBetween(point, pair.end) < gridDotClear) return true;
    }
    for (const segments of routed) {
      for (const [a, b] of segments) {
        if (pointToSegmentDistance(point, a, b) < gridLineClear) return true;
      }
    }
    return false;
  };

  const segmentSafe = (
    a: ColorConnectPoint,
    b: ColorConnectPoint,
    color: number,
    routed: readonly (readonly SolverSegment[])[],
  ): boolean => {
    if (!isPointInBounds(a) || !isPointInBounds(b)) return false;
    for (let other = 0; other < count; other++) {
      if (other === color) continue;
      const pair = pairs[other];
      if (pointToSegmentDistance(pair.start, a, b) < exactDotClear) return false;
      if (pointToSegmentDistance(pair.end, a, b) < exactDotClear) return false;
    }
    for (const segments of routed) {
      for (const [c, d] of segments) {
        if (segmentDistance(a, b, c, d) < exactLineClear) return false;
      }
    }
    return true;
  };

  const routeColor = (
    color: number,
    routed: readonly (readonly SolverSegment[])[],
  ): ColorConnectPoint[] | null => {
    const pair = pairs[color];
    const mask = new Uint8Array(SOLVER_GRID * SOLVER_GRID);
    for (let j = 0; j < SOLVER_GRID; j++) {
      for (let i = 0; i < SOLVER_GRID; i++) {
        if (pointBlocked(coord(i), coord(j), color, routed)) mask[nodeKey(i, j)] = 1;
      }
    }
    const startI = gridIndex(pair.start.x);
    const startJ = gridIndex(pair.start.y);
    const goalI = gridIndex(pair.end.x);
    const goalJ = gridIndex(pair.end.y);
    const startNode = nodeKey(startI, startJ);
    const goalNode = nodeKey(goalI, goalJ);
    mask[startNode] = 0;
    mask[goalNode] = 0;

    const total = SOLVER_GRID * SOLVER_GRID;
    const gScore = new Float32Array(total).fill(Infinity);
    const cameFrom = new Int32Array(total).fill(-1);
    const closed = new Uint8Array(total);
    const open: Array<[number, number]> = [];
    const pushOpen = (score: number, node: number) => {
      open.push([score, node]);
      let index = open.length - 1;
      while (index > 0) {
        const parent = (index - 1) >> 1;
        if (open[parent][0] <= open[index][0]) break;
        [open[parent], open[index]] = [open[index], open[parent]];
        index = parent;
      }
    };
    const popOpen = (): [number, number] => {
      const top = open[0];
      const last = open.pop()!;
      if (open.length > 0) {
        open[0] = last;
        let index = 0;
        for (;;) {
          const left = index * 2 + 1;
          const right = left + 1;
          let smallest = index;
          if (left < open.length && open[left][0] < open[smallest][0]) smallest = left;
          if (right < open.length && open[right][0] < open[smallest][0]) smallest = right;
          if (smallest === index) break;
          [open[smallest], open[index]] = [open[index], open[smallest]];
          index = smallest;
        }
      }
      return top;
    };
    const heuristic = (i: number, j: number) => Math.hypot(i - goalI, j - goalJ);

    gScore[startNode] = 0;
    pushOpen(heuristic(startI, startJ), startNode);
    let found = false;
    while (open.length > 0) {
      const [, node] = popOpen();
      if (closed[node]) continue;
      closed[node] = 1;
      if (node === goalNode) {
        found = true;
        break;
      }
      const i = node % SOLVER_GRID;
      const j = (node - i) / SOLVER_GRID;
      for (let dj = -1; dj <= 1; dj++) {
        for (let di = -1; di <= 1; di++) {
          if (!di && !dj) continue;
          const ni = i + di;
          const nj = j + dj;
          if (ni < 0 || nj < 0 || ni >= SOLVER_GRID || nj >= SOLVER_GRID) continue;
          const next = nodeKey(ni, nj);
          if (mask[next] || closed[next]) continue;
          if (di && dj && (mask[nodeKey(i + di, j)] || mask[nodeKey(i, j + dj)])) continue;
          const tentative = gScore[node] + (di && dj ? Math.SQRT2 : 1);
          if (tentative < gScore[next]) {
            gScore[next] = tentative;
            cameFrom[next] = node;
            pushOpen(tentative + heuristic(ni, nj), next);
          }
        }
      }
    }
    if (!found) return null;

    const nodes: Array<{ i: number; j: number }> = [];
    let current = goalNode;
    while (current !== -1) {
      const i = current % SOLVER_GRID;
      nodes.push({ i, j: (current - i) / SOLVER_GRID });
      current = cameFrom[current];
    }
    nodes.reverse();
    const raw = nodes.map(({ i, j }) => ({ x: roundCoord(coord(i)), y: roundCoord(coord(j)) }));
    raw[0] = { ...pair.start };
    raw[raw.length - 1] = { ...pair.end };
    const deduped: ColorConnectPoint[] = [];
    for (const point of raw) {
      if (deduped.length === 0 || distanceBetween(deduped[deduped.length - 1], point) > 1e-6) {
        deduped.push(point);
      }
    }
    if (deduped.length < 2) return null;
    for (let index = 1; index < deduped.length; index++) {
      if (!segmentSafe(deduped[index - 1], deduped[index], color, routed)) return null;
    }
    const smoothed: ColorConnectPoint[] = [deduped[0]];
    let index = 0;
    while (index < deduped.length - 1) {
      let far = index + 1;
      for (let candidate = deduped.length - 1; candidate > index + 1; candidate--) {
        if (segmentSafe(deduped[index], deduped[candidate], color, routed)) {
          far = candidate;
          break;
        }
      }
      smoothed.push(deduped[far]);
      index = far;
    }
    for (let segment = 1; segment < smoothed.length; segment++) {
      if (!segmentSafe(smoothed[segment - 1], smoothed[segment], color, routed)) return null;
    }
    return smoothed;
  };

  const colors = Array.from({ length: count }, (_, index) => index);
  const byDistance = [...colors].sort(
    (a, b) => distanceBetween(pairs[a].start, pairs[a].end) - distanceBetween(pairs[b].start, pairs[b].end),
  );
  const orders: number[][] = [byDistance, [...byDistance].reverse()];
  const orderRng = mulberry32((solveSeed ^ 0x9e3779b9) >>> 0);
  for (let attempt = 0; attempt < SOLVER_ORDER_ATTEMPTS; attempt++) {
    orders.push(shuffled(colors, orderRng));
  }

  for (const order of orders) {
    const paths: ColorConnectPoint[][] = new Array(count);
    const routed: SolverSegment[][] = Array.from({ length: count }, () => []);
    let complete = true;
    for (const color of order) {
      const path = routeColor(color, routed);
      if (!path) {
        complete = false;
        break;
      }
      paths[color] = path;
      const segments: SolverSegment[] = [];
      for (let index = 1; index < path.length; index++) {
        segments.push([path[index - 1], path[index]]);
      }
      routed[color] = segments;
    }
    if (!complete) continue;
    let valid = true;
    for (let color = 0; color < count && valid; color++) {
      const path = paths[color];
      for (let other = 0; other < count && valid; other++) {
        if (other === color) continue;
        const otherPair = pairs[other];
        for (let index = 1; index < path.length && valid; index++) {
          const a = path[index - 1];
          const b = path[index];
          if (!isPointInBounds(a) || !isPointInBounds(b)) {
            valid = false;
            break;
          }
          if (
            pointToSegmentDistance(otherPair.start, a, b) < COLOR_CONNECT_DOT_CLEARANCE + 0.001 ||
            pointToSegmentDistance(otherPair.end, a, b) < COLOR_CONNECT_DOT_CLEARANCE + 0.001
          ) {
            valid = false;
            break;
          }
          for (const [c, d] of routed[other]) {
            if (segmentDistance(a, b, c, d) < COLOR_CONNECT_LINE_CLEARANCE + 0.001) {
              valid = false;
              break;
            }
          }
        }
      }
    }
    if (valid) return paths;
  }
  return null;
}

const puzzleCache = new Map<string, ColorConnectPuzzle>();

export function generateColorConnectPuzzle(
  difficulty: ColorConnectDifficulty,
  seed: number,
): ColorConnectPuzzle {
  const cacheKey = `${difficulty}:${seed}`;
  const cached = puzzleCache.get(cacheKey);
  if (cached) return cached;
  const store = (puzzle: ColorConnectPuzzle) => {
    puzzleCache.set(cacheKey, puzzle);
    if (puzzleCache.size > 256) {
      const oldest = puzzleCache.keys().next().value;
      if (oldest !== undefined) puzzleCache.delete(oldest);
    }
    return puzzle;
  };
  const level = COLOR_CONNECT_LEVELS[difficulty];
  for (let attempt = 0; attempt < SOLVER_LAYOUT_ATTEMPTS; attempt++) {
    const rng = mulberry32((seed ^ hashSeed(`color-connect:${difficulty}:${attempt}`)) >>> 0);
    const orientation: ColorConnectOrientation = rng() < 0.5 ? "vertical" : "horizontal";
    const topOrder = shuffled(
      Array.from({ length: level.pairs }, (_, index) => index),
      rng,
    );
    let bottomOrder = shuffled(
      Array.from({ length: level.pairs }, (_, index) => index),
      rng,
    );
    let guard = 0;
    while (bottomOrder.every((color, index) => color === topOrder[index]) && guard++ < 30) {
      bottomOrder = shuffled(
        Array.from({ length: level.pairs }, (_, index) => index),
        rng,
      );
    }
    if (bottomOrder.every((color, index) => color === topOrder[index])) {
      [bottomOrder[0], bottomOrder[1]] = [bottomOrder[1], bottomOrder[0]];
    }
    const startSlots = slotPositions(level.pairs, rng);
    const endSlots = slotPositions(level.pairs, rng);
    const starts: ColorConnectPoint[] = new Array(level.pairs);
    const ends: ColorConnectPoint[] = new Array(level.pairs);
    for (let slot = 0; slot < level.pairs; slot++) {
      const color = topOrder[slot];
      starts[color] = orientation === "vertical"
        ? { x: startSlots[slot], y: EDGE_INSET }
        : { x: EDGE_INSET, y: startSlots[slot] };
      const endColor = bottomOrder[slot];
      ends[endColor] = orientation === "vertical"
        ? { x: endSlots[slot], y: roundCoord(1 - EDGE_INSET) }
        : { x: roundCoord(1 - EDGE_INSET), y: endSlots[slot] };
    }
    const pairs: ColorConnectPair[] = [];
    for (let color = 0; color < level.pairs; color++) {
      const def = COLOR_CONNECT_COLORS[color];
      pairs[color] = {
        color,
        name: def.name,
        hex: def.hex,
        start: starts[color],
        end: ends[color],
      };
    }
    const solution = solveColorConnectRoutes(
      pairs,
      (seed ^ hashSeed(`color-connect-routes:${difficulty}:${attempt}`)) >>> 0,
    );
    if (solution) return store({ orientation, pairs, solution });
  }
  const rng = mulberry32((seed ^ hashSeed(`color-connect-fallback:${difficulty}`)) >>> 0);
  const orientation: ColorConnectOrientation = rng() < 0.5 ? "vertical" : "horizontal";
  const order = shuffled(Array.from({ length: level.pairs }, (_, index) => index), rng);
  const startSlots = slotPositions(level.pairs, rng);
  const endSlots = slotPositions(level.pairs, rng);
  const pairs: ColorConnectPair[] = [];
  for (let slot = 0; slot < level.pairs; slot++) {
    const color = order[slot];
    const def = COLOR_CONNECT_COLORS[color];
    const start: ColorConnectPoint = orientation === "vertical"
      ? { x: startSlots[slot], y: EDGE_INSET }
      : { x: EDGE_INSET, y: startSlots[slot] };
    const end: ColorConnectPoint = orientation === "vertical"
      ? { x: endSlots[slot], y: roundCoord(1 - EDGE_INSET) }
      : { x: roundCoord(1 - EDGE_INSET), y: endSlots[slot] };
    pairs[color] = { color, name: def.name, hex: def.hex, start, end };
  }
  return store({ orientation, pairs, solution: pairs.map((pair) => [pair.start, pair.end]) });
}

function distanceBetween(a: ColorConnectPoint, b: ColorConnectPoint): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function pointToSegmentDistance(
  point: ColorConnectPoint,
  a: ColorConnectPoint,
  b: ColorConnectPoint,
): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lengthSquared = dx * dx + dy * dy;
  if (lengthSquared === 0) return distanceBetween(point, a);
  let t = ((point.x - a.x) * dx + (point.y - a.y) * dy) / lengthSquared;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(point.x - (a.x + t * dx), point.y - (a.y + t * dy));
}

function segmentsIntersect(
  a: ColorConnectPoint,
  b: ColorConnectPoint,
  c: ColorConnectPoint,
  d: ColorConnectPoint,
): boolean {
  const cross = (p: ColorConnectPoint, q: ColorConnectPoint, r: ColorConnectPoint) =>
    (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
  const d1 = cross(c, d, a);
  const d2 = cross(c, d, b);
  const d3 = cross(a, b, c);
  const d4 = cross(a, b, d);
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) &&
    ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
}

function segmentDistance(
  a: ColorConnectPoint,
  b: ColorConnectPoint,
  c: ColorConnectPoint,
  d: ColorConnectPoint,
): number {
  if (segmentsIntersect(a, b, c, d)) return 0;
  return Math.min(
    pointToSegmentDistance(a, c, d),
    pointToSegmentDistance(b, c, d),
    pointToSegmentDistance(c, a, b),
    pointToSegmentDistance(d, a, b),
  );
}

function isPointInBounds(point: ColorConnectPoint): boolean {
  return Number.isFinite(point.x) && Number.isFinite(point.y) &&
    point.x >= COLOR_CONNECT_BOUNDS_MARGIN && point.x <= 1 - COLOR_CONNECT_BOUNDS_MARGIN &&
    point.y >= COLOR_CONNECT_BOUNDS_MARGIN && point.y <= 1 - COLOR_CONNECT_BOUNDS_MARGIN;
}

export function isColorConnectPathComplete(
  pair: ColorConnectPair,
  path: readonly ColorConnectPoint[],
): boolean {
  if (path.length < 2) return false;
  const first = path[0];
  const last = path[path.length - 1];
  const forward = distanceBetween(first, pair.start) <= PATH_ENDPOINT_TOLERANCE &&
    distanceBetween(last, pair.end) <= PATH_ENDPOINT_TOLERANCE;
  const backward = distanceBetween(first, pair.end) <= PATH_ENDPOINT_TOLERANCE &&
    distanceBetween(last, pair.start) <= PATH_ENDPOINT_TOLERANCE;
  return forward || backward;
}

export function colorConnectConnectedCount(state: ColorConnectGameState): number {
  let count = 0;
  for (let color = 0; color < state.pairs.length; color++) {
    if (isColorConnectPathComplete(state.pairs[color], state.paths[color] ?? [])) count++;
  }
  return count;
}

export function isColorConnectWon(state: ColorConnectGameState): boolean {
  return state.pairs.length > 0 && colorConnectConnectedCount(state) === state.pairs.length;
}

export function findColorConnectEndpoint(
  state: ColorConnectGameState,
  point: ColorConnectPoint,
  radius = COLOR_CONNECT_ENDPOINT_HIT_RADIUS,
): ColorConnectEndpointHit | null {
  let best: ColorConnectEndpointHit | null = null;
  let bestDistance = radius;
  for (const pair of state.pairs) {
    const startDistance = distanceBetween(point, pair.start);
    if (startDistance <= bestDistance) {
      bestDistance = startDistance;
      best = { color: pair.color, side: "start", point: pair.start };
    }
    const endDistance = distanceBetween(point, pair.end);
    if (endDistance <= bestDistance) {
      bestDistance = endDistance;
      best = { color: pair.color, side: "end", point: pair.end };
    }
  }
  return best;
}

export function colorConnectSegmentBlocked(
  state: ColorConnectGameState,
  color: number,
  from: ColorConnectPoint,
  to: ColorConnectPoint,
): boolean {
  if (!isPointInBounds(from) || !isPointInBounds(to)) return true;
  for (let other = 0; other < state.pairs.length; other++) {
    if (other === color) continue;
    const path = state.paths[other] ?? [];
    for (let index = 1; index < path.length; index++) {
      if (segmentDistance(from, to, path[index - 1], path[index]) < COLOR_CONNECT_LINE_CLEARANCE) {
        return true;
      }
    }
    const pair = state.pairs[other];
    if (pointToSegmentDistance(pair.start, from, to) < COLOR_CONNECT_DOT_CLEARANCE) return true;
    if (pointToSegmentDistance(pair.end, from, to) < COLOR_CONNECT_DOT_CLEARANCE) return true;
  }
  return false;
}

function buildValidatedStroke(
  state: ColorConnectGameState,
  color: number,
  rawPoints: readonly ColorConnectPoint[],
): ColorConnectPoint[] | null {
  const pair = state.pairs[color];
  if (!pair || rawPoints.length < 2 || rawPoints.length > MAX_STROKE_POINTS) return null;
  for (const point of rawPoints) {
    if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y)) return null;
  }
  const first = rawPoints[0];
  const last = rawPoints[rawPoints.length - 1];
  const startsAtStart = distanceBetween(first, pair.start) <= COLOR_CONNECT_ENDPOINT_HIT_RADIUS &&
    distanceBetween(last, pair.end) <= COLOR_CONNECT_ENDPOINT_HIT_RADIUS;
  const startsAtEnd = distanceBetween(first, pair.end) <= COLOR_CONNECT_ENDPOINT_HIT_RADIUS &&
    distanceBetween(last, pair.start) <= COLOR_CONNECT_ENDPOINT_HIT_RADIUS;
  if (!startsAtStart && !startsAtEnd) return null;
  const ordered = startsAtStart ? rawPoints : [...rawPoints].reverse();
  const points: ColorConnectPoint[] = [{ ...pair.start }];
  for (let index = 1; index < ordered.length - 1; index++) {
    const point = roundPoint(ordered[index]);
    if (!isPointInBounds(point)) return null;
    if (distanceBetween(point, points[points.length - 1]) < 0.002) continue;
    points.push(point);
  }
  if (distanceBetween(points[points.length - 1], pair.end) < 0.002) {
    points[points.length - 1] = { ...pair.end };
  } else {
    points.push({ ...pair.end });
  }
  if (points.length < 2) return null;
  for (let index = 1; index < points.length; index++) {
    if (colorConnectSegmentBlocked(state, color, points[index - 1], points[index])) return null;
  }
  return points;
}

export function createColorConnectGame(
  difficulty: ColorConnectDifficulty,
  seed: number,
): ColorConnectGameState {
  const puzzle = generateColorConnectPuzzle(difficulty, seed);
  return {
    difficulty,
    orientation: puzzle.orientation,
    pairs: puzzle.pairs,
    paths: puzzle.pairs.map(() => []),
    moves: 0,
    resets: 0,
    hintsUsed: 0,
    won: false,
    finishedAt: null,
  };
}

export function commitColorConnectStroke(
  state: ColorConnectGameState,
  color: number,
  rawPoints: readonly ColorConnectPoint[],
): ColorConnectGameState | null {
  if (state.won) return null;
  const pair = state.pairs[color];
  if (!pair) return null;
  const points = buildValidatedStroke(state, color, rawPoints);
  if (!points) return null;
  const paths = state.paths.map((entry, index) => (index === color ? points : entry));
  const next: ColorConnectGameState = {
    ...state,
    paths,
    moves: state.moves + 1,
    won: false,
    finishedAt: null,
  };
  const won = isColorConnectWon(next);
  return { ...next, won, finishedAt: won ? Date.now() : null };
}

export function resetColorConnectGame(state: ColorConnectGameState): ColorConnectGameState {
  return {
    ...state,
    paths: state.pairs.map(() => []),
    moves: state.moves + 1,
    resets: state.resets + 1,
    won: false,
    finishedAt: null,
  };
}

export function findColorConnectHint(
  puzzle: ColorConnectPuzzle,
  state: ColorConnectGameState,
): ColorConnectHint {
  let target = puzzle.pairs.findIndex((pair, color) =>
    !isColorConnectPathComplete(pair, state.paths[color] ?? []),
  );
  if (target === -1) {
    target = puzzle.solution.findIndex((solutionPath, color) => {
      const path = state.paths[color] ?? [];
      return path.length !== solutionPath.length ||
        path.some((point, index) => distanceBetween(point, solutionPath[index]) > PATH_ENDPOINT_TOLERANCE);
    });
  }
  if (target === -1) target = 0;
  const solutionPath = puzzle.solution[target] ?? [];
  const path = state.paths[target] ?? [];
  const pathMatchesSolution = path.length === solutionPath.length &&
    path.every((point, index) => distanceBetween(point, solutionPath[index]) <= PATH_ENDPOINT_TOLERANCE);
  return {
    color: target,
    points: solutionPath.map((point) => ({ ...point })),
    pathMatchesSolution,
  };
}

export function colorConnectScore(
  difficulty: ColorConnectDifficulty,
  elapsedSeconds: number,
  resets: number,
  hintsUsed: number,
  solved = true,
): number {
  if (!solved) return 0;
  const level = COLOR_CONNECT_LEVELS[difficulty];
  const timeBonus = Math.max(0, (level.parSeconds - elapsedSeconds) / level.parSeconds) * 0.5;
  const resetPenalty = Math.max(0.45, 1 - Math.max(0, resets - COLOR_CONNECT_FREE_RESETS[difficulty]) * 0.05);
  const hintPenalty = Math.max(0.6, 1 - hintsUsed * 0.2);
  return Math.max(10, Math.round(level.basePoints * (1 + timeBonus) * resetPenalty * hintPenalty));
}

export function serializeColorConnectGame(state: ColorConnectGameState): string {
  const payload = {
    v: 2,
    d: state.difficulty,
    o: state.orientation,
    p: state.pairs.map((pair) => [
      roundCoord(pair.start.x),
      roundCoord(pair.start.y),
      roundCoord(pair.end.x),
      roundCoord(pair.end.y),
    ]),
    pa: state.paths.map((path) => path.map((point) => [roundCoord(point.x), roundCoord(point.y)])),
    m: state.moves,
    r: state.resets,
    h: state.hintsUsed,
  };
  return btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
}

export function parseColorConnectGame(
  difficulty: ColorConnectDifficulty,
  data: string | null,
): ColorConnectGameState | null {
  if (!data) return null;
  try {
    const decoded = decodeURIComponent(escape(atob(data)));
    const saved = JSON.parse(decoded) as {
      v?: unknown;
      d?: unknown;
      o?: unknown;
      p?: unknown;
      pa?: unknown;
      m?: unknown;
      r?: unknown;
      h?: unknown;
    };
    if (saved.v !== 2 || saved.d !== difficulty) return null;
    if (saved.o !== "vertical" && saved.o !== "horizontal") return null;
    const orientation = saved.o as ColorConnectOrientation;
    const level = COLOR_CONNECT_LEVELS[difficulty];
    const rawPairs = Array.isArray(saved.p) ? saved.p : [];
    if (rawPairs.length !== level.pairs) return null;
    const pairs: ColorConnectPair[] = [];
    const endpoints: ColorConnectPoint[] = [];
    for (let color = 0; color < level.pairs; color++) {
      const rawPair = rawPairs[color];
      if (!Array.isArray(rawPair) || rawPair.length !== 4) return null;
      const values = rawPair.map(Number);
      if (values.some((value) => !Number.isFinite(value) || value < 0 || value > 1)) return null;
      const start: ColorConnectPoint = { x: roundCoord(values[0]), y: roundCoord(values[1]) };
      const end: ColorConnectPoint = { x: roundCoord(values[2]), y: roundCoord(values[3]) };
      if (!isPointInBounds(start) || !isPointInBounds(end)) return null;
      if (distanceBetween(start, end) < 0.02) return null;
      if (orientation === "vertical" && !(start.y < 0.5 && end.y > 0.5)) return null;
      if (orientation === "horizontal" && !(start.x < 0.5 && end.x > 0.5)) return null;
      if (endpoints.some((point) => distanceBetween(point, start) < 0.03 || distanceBetween(point, end) < 0.03)) {
        return null;
      }
      endpoints.push(start, end);
      const def = COLOR_CONNECT_COLORS[color];
      pairs.push({ color, name: def.name, hex: def.hex, start, end });
    }
    const rawPaths = Array.isArray(saved.pa) ? saved.pa : [];
    if (rawPaths.length !== level.pairs) return null;
    const state: ColorConnectGameState = {
      difficulty,
      orientation,
      pairs,
      paths: pairs.map(() => []),
      moves: 0,
      resets: 0,
      hintsUsed: 0,
      won: false,
      finishedAt: null,
    };
    for (let color = 0; color < level.pairs; color++) {
      const rawPath = rawPaths[color];
      if (!Array.isArray(rawPath)) return null;
      if (rawPath.length > MAX_STROKE_POINTS) return null;
      if (rawPath.length === 0) continue;
      const points: ColorConnectPoint[] = [];
      for (const rawPoint of rawPath) {
        if (!Array.isArray(rawPoint) || rawPoint.length !== 2) return null;
        const x = Number(rawPoint[0]);
        const y = Number(rawPoint[1]);
        if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
        const point: ColorConnectPoint = { x: roundCoord(x), y: roundCoord(y) };
        if (!isPointInBounds(point)) return null;
        points.push(point);
      }
      const validated = buildValidatedStroke(state, color, points);
      if (!validated) return null;
      state.paths[color] = validated;
    }
    const moves = Number.isFinite(Number(saved.m)) ? Math.max(0, Math.floor(Number(saved.m))) : 0;
    const resets = Number.isFinite(Number(saved.r)) ? Math.max(0, Math.floor(Number(saved.r))) : 0;
    const hintsUsed = Number.isFinite(Number(saved.h)) ? Math.max(0, Math.floor(Number(saved.h))) : 0;
    const base: ColorConnectGameState = { ...state, moves, resets, hintsUsed };
    const won = isColorConnectWon(base);
    return { ...base, won, finishedAt: won ? Date.now() : null };
  } catch {
    return null;
  }
}
