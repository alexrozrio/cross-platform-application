import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, gamesTable, puzzlesTable, dailyChallengesTable, memoryGamesTable, jigsawGamesTable, profilesTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/achievements/:profileId", async (req, res): Promise<void> => {
  const profileId = parseInt(req.params.profileId);
  if (isNaN(profileId)) {
    res.status(400).json({ error: "Invalid profileId" });
    return;
  }

  // ── Sudoku data ────────────────────────────────────────────────────────────
  const completedSudoku = await db
    .select({
      difficulty: puzzlesTable.difficulty,
      gridSize:   puzzlesTable.gridSize,
      elapsedSeconds: gamesTable.elapsedSeconds,
      mistakeCount: gamesTable.mistakeCount,
      hintsUsed: gamesTable.hintsUsed,
    })
    .from(gamesTable)
    .innerJoin(puzzlesTable, eq(gamesTable.puzzleId, puzzlesTable.id))
    .where(and(eq(gamesTable.profileId, profileId), eq(gamesTable.status, "completed")));

  const dailyRows = await db
    .select({ puzzleId: gamesTable.puzzleId })
    .from(gamesTable)
    .innerJoin(dailyChallengesTable, eq(gamesTable.puzzleId, dailyChallengesTable.puzzleId))
    .where(and(eq(gamesTable.profileId, profileId), eq(gamesTable.status, "completed")));

  const totalWins     = completedSudoku.length;
  const dailyCount    = dailyRows.length;
  const minTime       = totalWins > 0 ? Math.min(...completedSudoku.map(g => g.elapsedSeconds)) : Infinity;
  const hasPerfect    = completedSudoku.some(g => g.mistakeCount === 0);
  const hasNoHints    = completedSudoku.some(g => g.hintsUsed === 0);
  const hasExpert     = completedSudoku.some(g => g.difficulty === "expert");
  const hasHard       = completedSudoku.some(g => g.difficulty === "hard");
  const hasMedium     = completedSudoku.some(g => g.difficulty === "medium");

  // Grid size completions
  const has3x3  = completedSudoku.some(g => g.gridSize === 3);
  const has4x4  = completedSudoku.some(g => g.gridSize === 4);
  const has6x6  = completedSudoku.some(g => g.gridSize === 6);
  const has9x9  = completedSudoku.some(g => g.gridSize === 9);
  const has16x16 = completedSudoku.some(g => g.gridSize === 16);
  const hasAllGrids = has3x3 && has4x4 && has6x6 && has9x9 && has16x16;

  // ── Memory Match data ──────────────────────────────────────────────────────
  const completedMemory = await db
    .select({
      gridSize: memoryGamesTable.gridSize,
      elapsedSeconds: memoryGamesTable.elapsedSeconds,
      flips: memoryGamesTable.flips,
    })
    .from(memoryGamesTable)
    .where(and(eq(memoryGamesTable.profileId, profileId), eq(memoryGamesTable.status, "completed")));

  const [profile] = await db.select().from(profilesTable).where(eq(profilesTable.id, profileId));

  const totalMemoryWins   = completedMemory.length;
  const memoryStreak      = profile?.memoryStreak ?? 0;
  const has8x8            = completedMemory.some(g => g.gridSize === 8);
  const hasMemory6x6      = completedMemory.some(g => g.gridSize === 6);

  // Speed: best time on a 4×4 game
  const memory4x4Games    = completedMemory.filter(g => g.gridSize === 4);
  const best4x4Time       = memory4x4Games.length > 0 ? Math.min(...memory4x4Games.map(g => g.elapsedSeconds)) : Infinity;

  // Minimum flips per grid size mirrors getPairs() in the frontend:
  //   2 → 2×4  = 4 pairs,  4 → 4×4  = 8 pairs
  //   6 → 4×8  = 16 pairs, 8 → 8×8  = 32 pairs
  function minFlipsForGrid(size: number): number {
    if (size === 2) return 4;
    if (size === 4) return 8;
    if (size === 6) return 16;
    return 32;
  }

  // Perfectionist: completed any game with the minimum possible pair-attempts
  const hasMemoryPerfect  = completedMemory.some(
    g => (g.flips ?? Infinity) <= minFlipsForGrid(g.gridSize)
  );

  // ── Jigsaw data ───────────────────────────────────────────────────────────
  const completedJigsaw = await db
    .select({
      gridSize: jigsawGamesTable.gridSize,
      level: jigsawGamesTable.level,
      elapsedSeconds: jigsawGamesTable.elapsedSeconds,
      dailyDate: jigsawGamesTable.dailyDate,
      tipsUsed: jigsawGamesTable.tipsUsed,
    })
    .from(jigsawGamesTable)
    .where(and(eq(jigsawGamesTable.profileId, profileId), eq(jigsawGamesTable.status, "completed")));
  const jigsawWins = completedJigsaw.length;
  const jigsawSizes = new Set(completedJigsaw.map((game) => game.gridSize));
  const jigsawDailyDates = new Set(completedJigsaw.flatMap((game) => game.dailyDate ? [game.dailyDate] : []));
  const hasJigsawSpeedWin = completedJigsaw.some((game) => game.gridSize === 2 && game.elapsedSeconds <= 30);
  const hasJigsawMaster = completedJigsaw.some((game) => game.gridSize === 5);
  const hasJigsawNoReference = completedJigsaw.some((game) => (game.tipsUsed ?? 1) === 0);

  res.json({
    // ── Sudoku achievements ──────────────────────────────────────────────────
    first_win:        { unlocked: totalWins >= 1,   progress: Math.min(totalWins, 1),   total: 1   },
    dedicated:        { unlocked: totalWins >= 10,  progress: Math.min(totalWins, 10),  total: 10  },
    half_century:     { unlocked: totalWins >= 50,  progress: Math.min(totalWins, 50),  total: 50  },
    century:          { unlocked: totalWins >= 100, progress: Math.min(totalWins, 100), total: 100 },

    // ── Sudoku: Grid Explorer ────────────────────────────────────────────────
    baby_steps:       { unlocked: has3x3,      progress: has3x3      ? 1 : 0, total: 1 },
    mini_master:      { unlocked: has4x4,      progress: has4x4      ? 1 : 0, total: 1 },
    dual_master:      { unlocked: has6x6,      progress: has6x6      ? 1 : 0, total: 1 },
    classic_champ:    { unlocked: has9x9,      progress: has9x9      ? 1 : 0, total: 1 },
    pro_player:       { unlocked: has16x16,    progress: has16x16    ? 1 : 0, total: 1 },
    all_grids:        { unlocked: hasAllGrids,
      progress: [has3x3, has4x4, has6x6, has9x9, has16x16].filter(Boolean).length, total: 5 },

    // ── Sudoku: Difficulty ───────────────────────────────────────────────────
    medium_solver:    { unlocked: hasMedium,  progress: hasMedium  ? 1 : 0, total: 1 },
    hard_solver:      { unlocked: hasHard,    progress: hasHard    ? 1 : 0, total: 1 },
    expert_solver:    { unlocked: hasExpert,  progress: hasExpert  ? 1 : 0, total: 1 },
    perfectionist:    { unlocked: hasPerfect, progress: hasPerfect ? 1 : 0, total: 1 },
    no_hints:         { unlocked: hasNoHints, progress: hasNoHints ? 1 : 0, total: 1 },
    speed_demon:      { unlocked: minTime <= 300, progress: minTime <= 300 ? 1 : 0, total: 1 },
    lightning:        { unlocked: minTime <= 120, progress: minTime <= 120 ? 1 : 0, total: 1 },
    daily_devotion:   { unlocked: dailyCount >= 7,  progress: Math.min(dailyCount, 7),  total: 7  },
    daily_faithful:   { unlocked: dailyCount >= 30, progress: Math.min(dailyCount, 30), total: 30 },

    // ── Memory Match achievements ────────────────────────────────────────────
    memory_first_win:     { unlocked: totalMemoryWins >= 1,   progress: Math.min(totalMemoryWins, 1),   total: 1   },
    memory_dedicated:     { unlocked: totalMemoryWins >= 10,  progress: Math.min(totalMemoryWins, 10),  total: 10  },
    memory_half_century:  { unlocked: totalMemoryWins >= 50,  progress: Math.min(totalMemoryWins, 50),  total: 50  },
    memory_big_board:     { unlocked: has8x8,           progress: has8x8           ? 1 : 0, total: 1 },
    memory_challenger:    { unlocked: hasMemory6x6,     progress: hasMemory6x6     ? 1 : 0, total: 1 },
    memory_speed_demon:   { unlocked: best4x4Time <= 45, progress: best4x4Time <= 45 ? 1 : 0, total: 1 },
    memory_lightning:     { unlocked: best4x4Time <= 25, progress: best4x4Time <= 25 ? 1 : 0, total: 1 },
    memory_perfectionist: { unlocked: hasMemoryPerfect, progress: hasMemoryPerfect ? 1 : 0, total: 1 },
    memory_streak_7:      { unlocked: memoryStreak >= 7, progress: Math.min(memoryStreak, 7), total: 7 },

    // ── Jigsaw achievements ──────────────────────────────────────────────────
    jigsaw_first_win:     { unlocked: jigsawWins >= 1, progress: Math.min(jigsawWins, 1), total: 1 },
    jigsaw_dedicated:     { unlocked: jigsawWins >= 10, progress: Math.min(jigsawWins, 10), total: 10 },
    jigsaw_all_sizes:     { unlocked: jigsawSizes.size === 4, progress: jigsawSizes.size, total: 4 },
    jigsaw_speedster:     { unlocked: hasJigsawSpeedWin, progress: hasJigsawSpeedWin ? 1 : 0, total: 1 },
    jigsaw_master:        { unlocked: hasJigsawMaster, progress: hasJigsawMaster ? 1 : 0, total: 1 },
    jigsaw_from_memory:   { unlocked: hasJigsawNoReference, progress: hasJigsawNoReference ? 1 : 0, total: 1 },
    jigsaw_daily_7:       { unlocked: jigsawDailyDates.size >= 7, progress: Math.min(jigsawDailyDates.size, 7), total: 7 },
  });
});

export default router;
