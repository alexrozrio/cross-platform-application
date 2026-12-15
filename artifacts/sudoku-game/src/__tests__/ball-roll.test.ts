import { describe, expect, it } from "vitest";
import {
  BALL_ROLL_DIFFICULTIES,
  ballRollConnectedRoute,
  ballRollDailySeed,
  ballRollParMoves,
  ballRollProgress,
  ballRollPuzzleFromSeed,
  ballRollRoutePoints,
  ballRollTileMask,
  createBallRollGame,
  isBallRollConnected,
  parseBallRollGame,
  rotateBallRollTile,
  undoBallRollMove,
} from "@/lib/ball-roll";

describe("ball-roll pipe puzzle", () => {
  it("generates deterministic, unsolved top-to-bottom boards for every difficulty", () => {
    for (const difficulty of BALL_ROLL_DIFFICULTIES) {
      const first = ballRollPuzzleFromSeed(difficulty, 12345);
      const again = ballRollPuzzleFromSeed(difficulty, 12345);
      expect(again.tiles).toEqual(first.tiles);
      expect(first.sourceIndex).toBe(first.entranceCol);
      expect(first.destinationIndex).toBe((first.rows - 1) * first.cols + first.exitCol);
      expect(isBallRollConnected(first)).toBe(false);

      const solved = {
        ...first,
        tiles: first.tiles.map((tile) => ({ ...tile, rot: 0 })),
      };
      expect(isBallRollConnected(solved)).toBe(true);
      const route = ballRollConnectedRoute(solved);
      expect(route[0]).toBe(first.sourceIndex);
      expect(route.at(-1)).toBe(first.destinationIndex);
      expect(ballRollRoutePoints(solved)).toHaveLength(route.length + 2);
    }
  });

  it("only places pipes on the required route", () => {
    for (const difficulty of BALL_ROLL_DIFFICULTIES) {
      const puzzle = ballRollPuzzleFromSeed(difficulty, 777);
      const pipes = puzzle.tiles.filter((tile) => !tile.empty);
      expect(pipes.length).toBeGreaterThan(2);
      expect(pipes.length).toBeLessThan(puzzle.tiles.length);
      for (const tile of pipes) {
        const portCount = [1, 2, 4, 8].filter((bit) => tile.mask & bit).length;
        // Terminals have a single port; route tiles connect exactly two cells.
        expect(portCount).toBe(tile.terminal ? 1 : 2);
      }
      const solved = { ...puzzle, tiles: puzzle.tiles.map((tile) => ({ ...tile, rot: 0 })) };
      expect(ballRollConnectedRoute(solved)).toHaveLength(pipes.length);
    }
  });

  it("rotates pipes, tracks progress, and undoes the last turn", () => {
    const game = createBallRollGame("easy", 42);
    const index = game.puzzle.tiles.findIndex((tile) => !tile.terminal && !tile.empty);
    const before = game.puzzle.tiles[index].rot;
    const rotated = rotateBallRollTile(game, index);

    expect(rotated).not.toBe(game);
    expect(rotated.puzzle.tiles[index].rot).toBe((before + 1) % 4);
    expect(rotated.moves).toBe(1);
    expect(ballRollProgress(rotated)).toBeGreaterThanOrEqual(ballRollProgress(game));
    expect(undoBallRollMove(rotated)).toEqual(game);
  });

  it("wins by rotating the generated tiles into their connected orientation", () => {
    let game = createBallRollGame("medium", 2024);
    for (let index = 0; index < game.puzzle.tiles.length && !game.connected; index++) {
      if (game.puzzle.tiles[index].terminal || game.puzzle.tiles[index].empty) continue;
      while (ballRollTileMask(game.puzzle.tiles[index]) !== game.puzzle.tiles[index].mask && !game.connected) {
        game = rotateBallRollTile(game, index);
      }
    }

    expect(game.connected).toBe(true);
    expect(ballRollConnectedRoute(game.puzzle)).toContain(game.puzzle.destinationIndex);
  });

  it("does not rotate terminals or mutate an already connected board", () => {
    const game = createBallRollGame("easy", 42);
    const terminal = game.puzzle.tiles.findIndex((tile) => tile.terminal);
    expect(rotateBallRollTile(game, terminal)).toBe(game);

    const solved = {
      ...game,
      puzzle: {
        ...game.puzzle,
        tiles: game.puzzle.tiles.map((tile) => ({ ...tile, rot: 0 })),
      },
      connected: true,
    };
    expect(rotateBallRollTile(solved, 1)).toBe(solved);
  });

  it("restores saved rotations and generates stable daily seeds", () => {
    const game = createBallRollGame("medium", 2024);
    const rotated = rotateBallRollTile(game, game.puzzle.tiles.findIndex((tile) => !tile.terminal && !tile.empty));
    const saved = JSON.stringify({
      rotations: rotated.puzzle.tiles.map((tile) => tile.rot),
      moves: rotated.moves,
      history: rotated.history,
    });

    expect(parseBallRollGame(saved, "medium", 2024)).toEqual(rotated);
    expect(parseBallRollGame(saved, "hard", 2024)).toBeNull();
    expect(ballRollDailySeed("2026-12-15", "easy")).toBe(ballRollDailySeed("2026-12-15", "easy"));
    expect(ballRollParMoves(game.puzzle)).toBeGreaterThan(0);
    // The source pipe opens toward the next cell on the route (exactly one port).
    expect([1, 2, 4, 8].filter((bit) => ballRollTileMask(game.puzzle.tiles[game.puzzle.sourceIndex]) & bit)).toHaveLength(1);
  });
});
