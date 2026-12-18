import { describe, expect, it } from "vitest";
import {
  MAZE_DIFFICULTIES,
  MAZE_LEVELS,
  applyMazeDrag,
  createMazeGame,
  generateMaze,
  mazeCanMove,
  mazeDailySeed,
  mazeScore,
  mazeSolutionPath,
  moveMazePlayer,
  undoMazeMove,
  type MazeDirection,
} from "@/lib/maze";

const DIRECTIONS: MazeDirection[] = ["north", "east", "south", "west"];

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

  it("keeps daily seeds stable and scores wins above abandoned runs", () => {
    expect(mazeDailySeed("2026-12-15")).toBe(mazeDailySeed("2026-12-15"));
    expect(mazeDailySeed("2026-12-15")).not.toBe(mazeDailySeed("2026-12-16"));
    expect(mazeScore("easy", 30, 20, 20, true)).toBeGreaterThan(mazeScore("easy", 30, 20, 20, false));
  });
});
