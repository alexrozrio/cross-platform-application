import { describe, expect, it } from "vitest";
import {
  MAZE_DIFFICULTIES,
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

  it("keeps daily seeds stable and scores wins above abandoned runs", () => {
    expect(mazeDailySeed("2026-12-15")).toBe(mazeDailySeed("2026-12-15"));
    expect(mazeDailySeed("2026-12-15")).not.toBe(mazeDailySeed("2026-12-16"));
    expect(mazeScore("easy", 30, 20, 20, true)).toBeGreaterThan(mazeScore("easy", 30, 20, 20, false));
  });
});
