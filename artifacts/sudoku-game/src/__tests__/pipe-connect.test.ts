import { describe, expect, it } from "vitest";
import {
  PIPE_CONNECT_LEVELS,
  createPipeConnectGame,
  generatePipeConnectPuzzle,
  isPipeConnected,
  parsePipeConnectGame,
  pipeConnectFlowPaths,
  pipePairsConnected,
  pipeReachablePairs,
  rotatePipeTile,
  serializePipeConnectGame,
  tileMask,
  type PipeConnectDifficulty,
} from "@/lib/pipe-connect";

const DIFFICULTIES: PipeConnectDifficulty[] = ["easy", "medium", "hard", "expert"];

function solvedState(difficulty: PipeConnectDifficulty, seed: number) {
  const puzzle = generatePipeConnectPuzzle(difficulty, seed);
  const tiles = puzzle.tiles.map((t) => ({ ...t, rot: 0 }));
  return { puzzle: { ...puzzle, tiles }, moves: 0, connected: false };
}

describe("pipe-connect multi-pair generation", () => {
  it.each(DIFFICULTIES)("%s: correct pair count and all pairs connect when solved", (difficulty) => {
    const expected = PIPE_CONNECT_LEVELS[difficulty].pairs;
    for (let seed = 1; seed <= 15; seed++) {
      const puzzle = generatePipeConnectPuzzle(difficulty, seed);
      expect(puzzle.pairs).toHaveLength(expected);
      expect(puzzle.tiles).toHaveLength(puzzle.size * puzzle.size);

      const solved = solvedState(difficulty, seed);
      expect(pipePairsConnected(solved.puzzle)).toEqual(Array(expected).fill(true));
      expect(isPipeConnected(solved.puzzle)).toBe(true);

      const reachable = pipeReachablePairs(solved.puzzle);
      reachable.forEach((set, i) => {
        expect(set.has(solved.puzzle.pairs[i].inletIndex)).toBe(true);
        expect(set.has(solved.puzzle.pairs[i].outletIndex)).toBe(true);
      });
      expect(pipeConnectFlowPaths(solved.puzzle).every((p) => p.length >= 2)).toBe(true);
    }
  });

  it("keeps pair networks disjoint in the solved orientation", () => {
    for (let seed = 1; seed <= 10; seed++) {
      const puzzle = generatePipeConnectPuzzle("expert", seed);
      const owner = new Map<number, number>();
      puzzle.tiles.forEach((t, i) => { if (t.pair !== undefined) owner.set(i, t.pair); });
      // Every non-empty tile belongs to exactly one pair.
      puzzle.tiles.forEach((t, i) => {
        if (t.empty) expect(t.pair).toBeUndefined();
        else expect(owner.has(i)).toBe(true);
      });
      // Solved masks only open toward same-pair neighbours.
      puzzle.tiles.forEach((tile, i) => {
        if (tile.empty || tile.pair === undefined) return;
        const x = i % puzzle.size, y = Math.floor(i / puzzle.size);
        const dirs = [
          { dx: 0, dy: -1, bit: 1 }, { dx: 1, dy: 0, bit: 2 },
          { dx: 0, dy: 1, bit: 4 }, { dx: -1, dy: 0, bit: 8 },
        ];
        for (const d of dirs) {
          if (!(tile.mask & d.bit)) continue;
          const nx = x + d.dx, ny = y + d.dy;
          if (nx < 0 || ny < 0 || nx >= puzzle.size || ny >= puzzle.size) continue;
          const j = ny * puzzle.size + nx;
          const other = puzzle.tiles[j];
          expect(other.pair).toBe(tile.pair);
        }
      });
    }
  });

  it("generated boards are not already solved and serialize/parse roundtrips", () => {
    for (const difficulty of DIFFICULTIES) {
      const state = createPipeConnectGame(difficulty, 42);
      expect(state.connected).toBe(false);
      const raw = serializePipeConnectGame(state);
      const parsed = parsePipeConnectGame(raw, difficulty, 42);
      expect(parsed).not.toBeNull();
      expect(parsed!.moves).toBe(state.moves);
      expect(parsed!.puzzle.tiles.map((t) => t.rot)).toEqual(state.puzzle.tiles.map((t) => t.rot));
      expect(parsed!.puzzle.pairs).toEqual(state.puzzle.pairs);
    }
  });

  it("rejects legacy (unversioned) saves", () => {
    expect(parsePipeConnectGame(JSON.stringify({ r: [0, 0], m: 3 }), "easy", 1)).toBeNull();
  });

  it("rotating tiles can complete every pair", () => {
    // Solve an easy board tile-by-tile and confirm the win flag flips.
    const state = createPipeConnectGame("easy", 7);
    let current = state;
    for (let i = 0; i < current.puzzle.tiles.length && !current.connected; i++) {
      const tile = current.puzzle.tiles[i];
      if (tile.empty || tile.terminal) continue;
      while (tileMask(current.puzzle.tiles[i]) !== current.puzzle.tiles[i].mask) {
        current = rotatePipeTile(current, i);
      }
    }
    expect(current.connected).toBe(true);
  });
});
