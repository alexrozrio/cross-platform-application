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
  medium: { difficulty: "medium", label: "Medium", description: "12×12 maze", size: 12, mode: "baby", parSeconds: 180, basePoints: 450, xp: 2, gems: 2 },
  hard: { difficulty: "hard", label: "Hard", description: "16×16 maze", size: 16, mode: "adult", parSeconds: 360, basePoints: 800, xp: 3, gems: 3 },
  expert: { difficulty: "expert", label: "Expert", description: "20×20 maze", size: 20, mode: "adult", parSeconds: 600, basePoints: 1600, xp: 4, gems: 5 },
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
