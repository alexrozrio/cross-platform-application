export type MazeDifficulty = "easy" | "medium" | "hard" | "expert";
export type MazeDirection = "north" | "east" | "south" | "west";

export interface MazeLevel {
  difficulty: MazeDifficulty;
  label: string;
  description: string;
  size: number;
  mode: "baby" | "adult";
  parSeconds: number;
  basePoints: number;
  xp: number;
  gems: number;
}

export const MAZE_LEVELS: Record<MazeDifficulty, MazeLevel> = {
  easy: { difficulty: "easy", label: "Easy", description: "8×8 maze", size: 8, mode: "baby", parSeconds: 90, basePoints: 250, xp: 1, gems: 1 },
  medium: { difficulty: "medium", label: "Medium", description: "10×10 maze", size: 10, mode: "baby", parSeconds: 180, basePoints: 450, xp: 2, gems: 2 },
  hard: { difficulty: "hard", label: "Hard", description: "12×12 maze", size: 12, mode: "adult", parSeconds: 360, basePoints: 800, xp: 3, gems: 3 },
  expert: { difficulty: "expert", label: "Expert", description: "16×16 maze", size: 16, mode: "adult", parSeconds: 600, basePoints: 1600, xp: 4, gems: 5 },
};

export const MAZE_DIFFICULTIES = Object.keys(MAZE_LEVELS) as MazeDifficulty[];

const NORTH = 1;
const EAST = 2;
const SOUTH = 4;
const WEST = 8;
const DIRECTIONS: Record<MazeDirection, { wall: number; opposite: number; dx: number; dy: number }> = {
  north: { wall: NORTH, opposite: SOUTH, dx: 0, dy: -1 },
  east: { wall: EAST, opposite: WEST, dx: 1, dy: 0 },
  south: { wall: SOUTH, opposite: NORTH, dx: 0, dy: 1 },
  west: { wall: WEST, opposite: EAST, dx: -1, dy: 0 },
};

export interface MazePuzzle {
  difficulty: MazeDifficulty;
  size: number;
  seed: number;
  /** Closed-side bitmask for each cell, row-major. */
  walls: number[];
  start: number;
  exit: number;
}

export interface MazeGameState {
  puzzle: MazePuzzle;
  player: number;
  moves: number;
  path: number[];
  won: boolean;
}

function createRng(seed: number): () => number {
  let state = (seed >>> 0) || 0x9e3779b9;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 0x100000000;
  };
}

export function generateMaze(difficulty: MazeDifficulty, seed: number): MazePuzzle {
  const size = MAZE_LEVELS[difficulty].size;
  const walls = new Array<number>(size * size).fill(NORTH | EAST | SOUTH | WEST);
  const visited = new Uint8Array(size * size);
  const stack = [0];
  visited[0] = 1;
  const rng = createRng(seed);

  while (stack.length) {
    const current = stack[stack.length - 1];
    const col = current % size;
    const row = Math.floor(current / size);
    const options = (Object.entries(DIRECTIONS) as [MazeDirection, typeof DIRECTIONS[MazeDirection]][])
      .map(([direction, delta]) => ({ direction, ...delta, nextCol: col + delta.dx, nextRow: row + delta.dy }))
      .filter(({ nextCol, nextRow }) =>
        nextCol >= 0 && nextRow >= 0 && nextCol < size && nextRow < size &&
        !visited[nextRow * size + nextCol],
      );
    if (!options.length) {
      stack.pop();
      continue;
    }
    const next = options[Math.floor(rng() * options.length)];
    const nextIndex = next.nextRow * size + next.nextCol;
    walls[current] &= ~next.wall;
    walls[nextIndex] &= ~next.opposite;
    visited[nextIndex] = 1;
    stack.push(nextIndex);
  }

  const exit = size * size - 1;
  walls[0] &= ~NORTH;
  walls[exit] &= ~SOUTH;
  return { difficulty, size, seed, walls, start: 0, exit };
}

export function mazeCanMove(puzzle: MazePuzzle, from: number, direction: MazeDirection): boolean {
  if (!Number.isInteger(from) || from < 0 || from >= puzzle.walls.length) return false;
  const { wall, dx, dy } = DIRECTIONS[direction];
  if (puzzle.walls[from] & wall) return false;
  const col = from % puzzle.size;
  const row = Math.floor(from / puzzle.size);
  const nextCol = col + dx;
  const nextRow = row + dy;
  return nextCol >= 0 && nextRow >= 0 && nextCol < puzzle.size && nextRow < puzzle.size;
}

export function moveMazePlayer(state: MazeGameState, direction: MazeDirection): MazeGameState {
  if (state.won || !mazeCanMove(state.puzzle, state.player, direction)) return state;
  const { dx, dy } = DIRECTIONS[direction];
  const next = state.player + dy * state.puzzle.size + dx;
  return {
    ...state,
    player: next,
    moves: state.moves + 1,
    path: [...state.path, next],
    won: next === state.puzzle.exit,
  };
}

export function undoMazeMove(state: MazeGameState): MazeGameState {
  if (state.won || state.path.length <= 1) return state;
  const path = state.path.slice(0, -1);
  return { ...state, player: path[path.length - 1], moves: Math.max(0, state.moves - 1), path };
}

/**
 * Moves one cell, trimming the colored trail whenever the player steps back
 * onto a cell they have already visited. Keeps touch, keyboard, and pad
 * movement on the same simple-path invariant so the trail never runs ahead.
 */
export function stepMazeWithUndo(state: MazeGameState, direction: MazeDirection): { state: MazeGameState; moved: boolean } {
  if (state.won || !mazeCanMove(state.puzzle, state.player, direction)) return { state, moved: false };
  const { dx, dy } = DIRECTIONS[direction];
  const target = state.player + dy * state.puzzle.size + dx;
  const visitedAt = state.path.indexOf(target);
  if (visitedAt >= 0) {
    const path = state.path.slice(0, visitedAt + 1);
    return { state: { ...state, player: target, path, moves: path.length - 1, won: false }, moved: true };
  }
  const next = moveMazePlayer(state, direction);
  return next === state ? { state, moved: false } : { state: next, moved: true };
}

/**
 * First step along the real maze passage from the player toward `target`.
 * Uses BFS over open walls instead of geometric interpolation so a finger
 * that is ahead of the player (or past a wall, or off-axis on a small cell)
 * can never strand the player — the maze always has a way forward.
 */
export function mazeDirectionToward(state: MazeGameState, target: number): MazeDirection | null {
  if (state.won || !Number.isInteger(target) || target < 0 || target >= state.puzzle.walls.length) return null;
  if (target === state.player) return null;
  const size = state.puzzle.size;
  const previous = new Int32Array(state.puzzle.walls.length).fill(-1);
  const firstStep = new Array<MazeDirection | null>(state.puzzle.walls.length).fill(null);
  previous[state.player] = state.player;
  const queue = [state.player];
  for (let head = 0; head < queue.length; head++) {
    const cell = queue[head];
    if (cell === target) break;
    for (const direction of Object.keys(DIRECTIONS) as MazeDirection[]) {
      if (!mazeCanMove(state.puzzle, cell, direction)) continue;
      const { dx, dy } = DIRECTIONS[direction];
      const next = cell + dy * size + dx;
      if (previous[next] !== -1) continue;
      previous[next] = cell;
      firstStep[next] = cell === state.player ? direction : firstStep[cell];
      queue.push(next);
    }
  }
  return firstStep[target];
}

export interface MazeDragAnchor {
  anchorX: number;
  anchorY: number;
  threshold: number;
}

export interface MazeDragResult {
  state: MazeGameState;
  anchorX: number;
  anchorY: number;
  moved: boolean;
  won: boolean;
}

/**
 * Advances the player from finger displacement rather than absolute cell
 * positions, so drags keep working when cells are small.
 */
export function applyMazeDrag(
  state: MazeGameState,
  anchor: MazeDragAnchor,
  clientX: number,
  clientY: number,
): MazeDragResult {
  if (state.won) {
    return { state, anchorX: anchor.anchorX, anchorY: anchor.anchorY, moved: false, won: true };
  }
  const threshold = Math.max(1, anchor.threshold);
  let nextState = state;
  let anchorX = anchor.anchorX;
  let anchorY = anchor.anchorY;
  let moved = false;

  // A browser can deliver a single touch event after the finger has already
  // crossed several cells. Consume each threshold so fast swipes keep moving
  // instead of discarding all but the first cell of that distance.
  while (!nextState.won) {
    const dx = clientX - anchorX;
    const dy = clientY - anchorY;
    const candidates: { direction: MazeDirection; distance: number }[] = [];
    if (Math.abs(dx) >= threshold) {
      candidates.push({ direction: dx > 0 ? "east" : "west", distance: Math.abs(dx) });
    }
    if (Math.abs(dy) >= threshold) {
      candidates.push({ direction: dy > 0 ? "south" : "north", distance: Math.abs(dy) });
    }
    if (!candidates.length) break;

    candidates.sort((a, b) => b.distance - a.distance);
    let advanced = false;
    for (const candidate of candidates) {
      const attempt = stepMazeWithUndo(nextState, candidate.direction);
      if (!attempt.moved) continue;
      nextState = attempt.state;
      moved = true;
      advanced = true;
      if (candidate.direction === "east" || candidate.direction === "west") {
        anchorX += (candidate.direction === "east" ? 1 : -1) * threshold;
        anchorY = clientY;
      } else {
        anchorY += (candidate.direction === "south" ? 1 : -1) * threshold;
        anchorX = clientX;
      }
      break;
    }

    // Hitting a wall consumes the attempted swipe so the next gesture can
    // immediately choose a different direction.
    if (!advanced) {
      anchorX = clientX;
      anchorY = clientY;
      break;
    }
  }

  return { state: nextState, anchorX, anchorY, moved, won: nextState.won };
}

export function createMazeGame(difficulty: MazeDifficulty, seed: number): MazeGameState {
  const puzzle = generateMaze(difficulty, seed);
  return { puzzle, player: puzzle.start, moves: 0, path: [puzzle.start], won: false };
}

export function mazeSolutionPath(puzzle: MazePuzzle): number[] {
  const previous = new Array<number>(puzzle.walls.length).fill(-1);
  previous[puzzle.start] = puzzle.start;
  const queue = [puzzle.start];
  for (let head = 0; head < queue.length && previous[puzzle.exit] === -1; head++) {
    const current = queue[head];
    for (const direction of Object.keys(DIRECTIONS) as MazeDirection[]) {
      if (!mazeCanMove(puzzle, current, direction)) continue;
      const { dx, dy } = DIRECTIONS[direction];
      const next = current + dy * puzzle.size + dx;
      if (previous[next] !== -1) continue;
      previous[next] = current;
      queue.push(next);
    }
  }
  const path: number[] = [];
  for (let cell = puzzle.exit; cell !== puzzle.start; cell = previous[cell]) {
    if (cell < 0 || previous[cell] < 0) return [];
    path.push(cell);
  }
  path.push(puzzle.start);
  return path.reverse();
}

export function mazeDailySeed(date: string): number {
  let hash = 2166136261;
  const source = `maze:${date}`;
  for (let i = 0; i < source.length; i++) {
    hash ^= source.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) % 2_147_483_647 || 1;
}

export function mazeScore(
  difficulty: MazeDifficulty,
  elapsedSeconds: number,
  moves: number,
  shortestMoves: number,
  won: boolean,
): number {
  const level = MAZE_LEVELS[difficulty];
  const timeFactor = elapsedSeconds <= level.parSeconds
    ? 1
    : Math.max(0.5, level.parSeconds / Math.max(1, elapsedSeconds));
  const efficiency = Math.min(1, shortestMoves / Math.max(1, moves));
  const raw = level.basePoints * timeFactor * (0.6 + 0.4 * efficiency);
  return Math.max(10, Math.round(raw * (won ? 1 : 0.25)));
}
