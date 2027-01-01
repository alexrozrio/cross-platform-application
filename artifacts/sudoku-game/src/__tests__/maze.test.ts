import { describe, expect, it } from "vitest";
import {
  MAZE_DIFFICULTIES,
  MAZE_LEVELS,
  applyMazeDrag,
  createMazeGame,
  generateMaze,
  mazeCanMove,
  mazeDailySeed,
  mazeDirectionToward,
  mazeScore,
  mazeSolutionPath,
  moveMazePlayer,
  stepMazeWithUndo,
  undoMazeMove,
  type MazeDirection,
  type MazeGameState,
} from "@/lib/maze";

const DIRECTIONS: MazeDirection[] = ["north", "east", "south", "west"];

function directionBetween(from: number, to: number, size: number): MazeDirection | null {
  const delta = to - from;
  if (delta === -size) return "north";
  if (delta === size) return "south";
  if (delta === 1 && Math.floor(to / size) === Math.floor(from / size)) return "east";
  if (delta === -1 && Math.floor(to / size) === Math.floor(from / size)) return "west";
  return null;
}

function shortestPathBetween(state: MazeGameState, from: number, to: number): MazeDirection[] {
  const size = state.puzzle.size;
  const previous = new Map<number, { cell: number; direction: MazeDirection }>();
  const queue = [from];
  previous.set(from, { cell: -1, direction: "north" });
  for (let head = 0; head < queue.length; head++) {
    const current = queue[head];
    if (current === to) break;
    for (const direction of DIRECTIONS) {
      if (!mazeCanMove(state.puzzle, current, direction)) continue;
      const { dx, dy } = { north: { dx: 0, dy: -1 }, east: { dx: 1, dy: 0 }, south: { dx: 0, dy: 1 }, west: { dx: -1, dy: 0 } }[direction];
      const next = current + dy * size + dx;
      if (previous.has(next)) continue;
      previous.set(next, { cell: current, direction });
      queue.push(next);
    }
  }
  if (!previous.has(to)) return [];
  const directions: MazeDirection[] = [];
  let cell = to;
  while (cell !== from) {
    const step = previous.get(cell)!;
    directions.push(step.direction);
    cell = step.cell;
  }
  return directions.reverse();
}

describe("maze game", () => {
  it("generates deterministic, fully connected mazes at every difficulty", () => {
    for (const difficulty of MAZE_DIFFICULTIES) {
      const puzzle = generateMaze(difficulty, 12345);
      expect(generateMaze(difficulty, 12345)).toEqual(puzzle);
      expect(puzzle.walls).toHaveLength(puzzle.size * puzzle.size);
      expect(puzzle.walls[0] & 1).toBe(0);
      expect(puzzle.walls[puzzle.exit] & 4).toBe(0);
      const solution = mazeSolutionPath(puzzle);
      expect(solution[0]).toBe(puzzle.start);
      expect(solution.at(-1)).toBe(puzzle.exit);
      expect(solution.length).toBeGreaterThan(1);
      for (let i = 1; i < solution.length; i++) {
        const delta = solution[i] - solution[i - 1];
        const direction = delta === -puzzle.size ? "north"
          : delta === 1 ? "east"
            : delta === puzzle.size ? "south" : "west";
        expect(mazeCanMove(puzzle, solution[i - 1], direction)).toBe(true);
      }
    }
  });

  it("moves only through openings, supports undo, and wins at the exit", () => {
    const game = createMazeGame("easy", 42);
    const firstMove = DIRECTIONS.find((direction) => mazeCanMove(game.puzzle, game.player, direction));
    expect(firstMove).toBeDefined();
    const moved = moveMazePlayer(game, firstMove!);
    expect(moved.player).not.toBe(game.player);
    expect(moved.moves).toBe(1);
    expect(undoMazeMove(moved)).toEqual(game);

    let solved = game;
    const route = mazeSolutionPath(game.puzzle);
    for (let i = 1; i < route.length; i++) {
      const delta = route[i] - route[i - 1];
      const direction = delta === -game.puzzle.size ? "north"
        : delta === 1 ? "east"
          : delta === game.puzzle.size ? "south" : "west";
      solved = moveMazePlayer(solved, direction);
    }
    expect(solved.won).toBe(true);
    expect(solved.player).toBe(game.puzzle.exit);
    expect(moveMazePlayer(solved, "north")).toBe(solved);
  });

  it("keeps the larger maze boards compact", () => {
    expect(MAZE_LEVELS.easy.size).toBe(8);
    expect(MAZE_LEVELS.medium.size).toBe(10);
    expect(MAZE_LEVELS.hard.size).toBe(12);
    expect(MAZE_LEVELS.expert.size).toBe(16);
  });

  it("moves continuously with drag displacement and follows the solution path", () => {
    const game = createMazeGame("expert", 12345);
    const route = mazeSolutionPath(game.puzzle);
    const threshold = 20;
    let state = game;
    let anchor = { anchorX: 0, anchorY: 0, threshold };
    let fingerX = 0;
    let fingerY = 0;
    for (let i = 1; i < route.length; i++) {
      const delta = route[i] - route[i - 1];
      if (delta === -game.puzzle.size) fingerY -= threshold;
      else if (delta === 1) fingerX += threshold;
      else if (delta === game.puzzle.size) fingerY += threshold;
      else fingerX -= threshold;
      const result = applyMazeDrag(state, anchor, fingerX, fingerY);
      state = result.state;
      anchor = { anchorX: result.anchorX, anchorY: result.anchorY, threshold };
    }
    expect(state.won).toBe(true);
    expect(state.player).toBe(game.puzzle.exit);
    expect(state.moves).toBe(route.length - 1);
  });

  it("recovers from a blocked drag and undoes when dragging back", () => {
    const game = createMazeGame("hard", 7);
    const valid = DIRECTIONS.find((direction) => mazeCanMove(game.puzzle, game.player, direction));
    const blocked = DIRECTIONS.find((direction) => !mazeCanMove(game.puzzle, game.player, direction));
    expect(valid).toBeDefined();
    expect(blocked).toBeDefined();
    const threshold = 20;
    const blockedDelta = blocked === "east" ? [threshold, 0]
      : blocked === "west" ? [-threshold, 0]
        : blocked === "south" ? [0, threshold] : [0, -threshold];
    const blockedResult = applyMazeDrag(game, { anchorX: 0, anchorY: 0, threshold }, blockedDelta[0], blockedDelta[1]);
    expect(blockedResult.moved).toBe(false);
    expect(blockedResult.state.player).toBe(game.player);

    const validDelta = valid === "east" ? [threshold, 0]
      : valid === "west" ? [-threshold, 0]
        : valid === "south" ? [0, threshold] : [0, -threshold];
    const forward = applyMazeDrag(
      blockedResult.state,
      { anchorX: blockedResult.anchorX, anchorY: blockedResult.anchorY, threshold },
      blockedResult.anchorX + validDelta[0],
      blockedResult.anchorY + validDelta[1],
    );
    expect(forward.moved).toBe(true);
    expect(forward.state.moves).toBe(1);
    const back = applyMazeDrag(
      forward.state,
      { anchorX: forward.anchorX, anchorY: forward.anchorY, threshold },
      forward.anchorX - validDelta[0],
      forward.anchorY - validDelta[1],
    );
    expect(back.moved).toBe(true);
    expect(back.state.player).toBe(game.player);
    expect(back.state.moves).toBe(0);
  });

  it("undoes backtracking before a direction change so the trail never runs ahead of the player", () => {
    const game = createMazeGame("expert", 12345);
    const size = game.puzzle.size;
    // Find a junction with a side branch and a distinct onward direction.
    const junction = Array.from({ length: size * size }, (_, cell) => cell).find((cell) => {
      const open = DIRECTIONS.filter((direction) => mazeCanMove(game.puzzle, cell, direction));
      return open.length >= 3;
    });
    expect(junction).toBeDefined();
    const approach = shortestPathBetween(game, game.player, junction!);
    let state = game;
    for (const direction of approach) {
      const step = stepMazeWithUndo(state, direction);
      expect(step.moved).toBe(true);
      state = step.state;
    }
    expect(state.player).toBe(junction);

    const open = DIRECTIONS.filter((direction) => mazeCanMove(state.puzzle, state.player, direction));
    const branch = open[0];
    const turn = open[1];
    const intoBranch = stepMazeWithUndo(state, branch);
    expect(intoBranch.moved).toBe(true);
    state = intoBranch.state;

    // Stepping back onto the previous cell removes the colored branch cell.
    const reverseBranch = directionBetween(state.player, junction!, size);
    expect(reverseBranch).toBeDefined();
    const back = stepMazeWithUndo(state, reverseBranch!);
    expect(back.moved).toBe(true);
    expect(back.state.player).toBe(junction);
    expect(back.state.moves).toBe(state.moves - 1);
    expect(back.state.path.at(-1)).toBe(junction);

    // Turning immediately after backtracking must move into the new corridor.
    const turned = stepMazeWithUndo(back.state, turn);
    expect(turned.moved).toBe(true);
    expect(turned.state.player).not.toBe(junction);
    expect(new Set(turned.state.path).size).toBe(turned.state.path.length);
    expect(turned.state.path.at(-1)).toBe(turned.state.player);

    // A random walk with many reversals must still be able to reach the exit.
    let rng = 987654321;
    for (let i = 0; i < 250 && !state.won; i++) {
      rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0;
      const step = stepMazeWithUndo(state, DIRECTIONS[rng % 4]);
      if (!step.moved) continue;
      state = step.state;
      expect(state.path.at(-1)).toBe(state.player);
      expect(state.moves).toBe(state.path.length - 1);
      expect(new Set(state.path).size).toBe(state.path.length);
    }
    const routeHome = shortestPathBetween(state, state.player, state.puzzle.exit);
    expect(routeHome.length).toBeGreaterThan(0);
    for (const direction of routeHome) {
      state = stepMazeWithUndo(state, direction).state;
    }
    expect(state.won).toBe(true);
    expect(state.player).toBe(state.puzzle.exit);
    expect(new Set(state.path).size).toBe(state.path.length);
  });

  it("always finds a passage when the finger is past a wall or off-axis", () => {
    // Simulates an Expert-mode trace where a fast swipe leaves the finger
    // several cells ahead of the player on the far side of a wall. The old
    // geometric tracer re-anchored at the wall and ignored perpendicular turns.
    const deltas: Record<MazeDirection, [number, number]> = {
      north: [0, -3], east: [3, 0], south: [0, 3], west: [-3, 0],
    };
    for (const seed of [1, 7, 42, 12345, 99991]) {
      const game = createMazeGame("expert", seed);
      const size = game.puzzle.size;
      for (let cell = 0; cell < size * size; cell++) {
        for (const direction of DIRECTIONS) {
          if (mazeCanMove(game.puzzle, cell, direction)) continue;
          const [dx, dy] = deltas[direction];
          const col = Math.max(0, Math.min(size - 1, (cell % size) + dx));
          const row = Math.max(0, Math.min(size - 1, Math.floor(cell / size) + dy));
          const finger = row * size + col;
          if (finger === cell) continue; // clamped at the board edge
          const state: MazeGameState = { ...game, player: cell, path: [cell] };
          const chosen = mazeDirectionToward(state, finger);
          expect(chosen).not.toBeNull();
          expect(mazeCanMove(game.puzzle, cell, chosen!)).toBe(true);
        }
      }
    }
  });

  it("never strands the player at any cell on an Expert maze", () => {
    const game = createMazeGame("expert", 12345);
    for (let cell = 0; cell < game.puzzle.walls.length; cell++) {
      const state: MazeGameState = { ...game, player: cell, path: [cell] };
      const towardExit = mazeDirectionToward(state, game.puzzle.exit);
      if (cell !== game.puzzle.exit) {
        expect(towardExit).not.toBeNull();
        expect(mazeCanMove(game.puzzle, cell, towardExit!)).toBe(true);
      } else {
        expect(towardExit).toBeNull();
      }
      expect(mazeDirectionToward(state, cell)).toBeNull();
    }
  });

  it("retraces the existing trail when tracing backward toward an earlier cell", () => {
    const game = createMazeGame("expert", 12345);
    const route = mazeSolutionPath(game.puzzle).slice(0, 12);
    let state = game;
    for (let i = 1; i < route.length; i++) {
      const direction = directionBetween(state.player, route[i], game.puzzle.size)!;
      state = stepMazeWithUndo(state, direction).state;
    }
    const earlier = route[3];
    while (state.player !== earlier) {
      const direction = mazeDirectionToward(state, earlier);
      expect(direction).not.toBeNull();
      const step = stepMazeWithUndo(state, direction!);
      expect(step.moved).toBe(true);
      state = step.state;
    }
    expect(state.path).toEqual(route.slice(0, 4));
    expect(state.moves).toBe(3);
  });

  it("keeps daily seeds stable and scores wins above abandoned runs", () => {
    expect(mazeDailySeed("2026-12-15")).toBe(mazeDailySeed("2026-12-15"));
    expect(mazeDailySeed("2026-12-15")).not.toBe(mazeDailySeed("2026-12-16"));
    expect(mazeScore("easy", 30, 20, 20, true)).toBeGreaterThan(mazeScore("easy", 30, 20, 20, false));
  });
});
