import { Router, type IRouter } from "express";
import { eq, desc, and, asc, gte } from "drizzle-orm";
import { db, sudokuGamesTable, sudokuPuzzlesTable, profilesTable, sudokuDailyChallengesTable } from "@workspace/db";
import {
  CreateGameBody,
  GetGameParams,
  GetGameResponse,
  SaveGameParams,
  SaveGameBody,
  SaveGameResponse,
  CompleteGameParams,
  CompleteGameBody,
  CompleteGameResponse,
} from "@workspace/api-zod";
import { calcPoints, calcGems } from "../utils/points";
import { XP_PER_DIFFICULTY } from "../utils/levels";
import { awardPreviousPeriodBadges } from "../utils/awards";
import { resolveChallengeForGame } from "./challenges";
import { sql } from "drizzle-orm";

async function updateStreakIfDailyChallenge(profileId: number, puzzleId: number): Promise<void> {
  // The puzzle may belong to any past daily challenge, not just today's.
  const [challenge] = await db
    .select({ date: sudokuDailyChallengesTable.date })
    .from(sudokuDailyChallengesTable)
    .where(eq(sudokuDailyChallengesTable.puzzleId, puzzleId));

  if (!challenge) return;

  const [profile] = await db.select().from(profilesTable).where(eq(profilesTable.id, profileId));
  if (!profile) return;

  // Recompute the streak from every completed daily-challenge date so that
  // replaying a past challenge extends the run correctly.
  const rows = await db
    .select({ date: sudokuDailyChallengesTable.date })
    .from(sudokuGamesTable)
    .innerJoin(sudokuDailyChallengesTable, eq(sudokuGamesTable.puzzleId, sudokuDailyChallengesTable.puzzleId))
    .where(and(eq(sudokuGamesTable.profileId, profileId), eq(sudokuGamesTable.status, "completed")));

  const dates = [...new Set(rows.map((r) => r.date))].sort().reverse();
  if (dates.length === 0) return;

  const DAY = 86400000;
  const toTime = (d: string) => new Date(`${d}T00:00:00Z`).getTime();
  let longestStreak = 1;
  let run = 1;
  for (let i = 1; i < dates.length; i++) {
    run = toTime(dates[i - 1]) - toTime(dates[i]) === DAY ? run + 1 : 1;
    longestStreak = Math.max(longestStreak, run);
  }
  // currentStreak is the run ending at the most recent completed date (dates[0]).
  let currentStreak = 1;
  for (let i = 1; i < dates.length; i++) {
    if (toTime(dates[i - 1]) - toTime(dates[i]) !== DAY) break;
    currentStreak++;
  }

  await db
    .update(profilesTable)
    .set({ currentStreak, longestStreak, lastChallengeDate: dates[0] })
    .where(eq(profilesTable.id, profileId));
}

const router: IRouter = Router();

function formatGame(game: typeof sudokuGamesTable.$inferSelect, puzzle?: typeof sudokuPuzzlesTable.$inferSelect) {
  return {
    ...game,
    puzzle: puzzle ? {
      ...puzzle,
      createdAt: puzzle.createdAt.toISOString(),
    } : undefined,
    completedAt: game.completedAt ? game.completedAt.toISOString() : null,
    createdAt: game.createdAt.toISOString(),
  };
}

router.post(["/sudoku-games", "/games"], async (req, res): Promise<void> => {
  const parsed = CreateGameBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [puzzle] = await db.select().from(sudokuPuzzlesTable).where(eq(sudokuPuzzlesTable.id, parsed.data.puzzleId));
  if (!puzzle) {
    res.status(404).json({ error: "Puzzle not found" });
    return;
  }

  // A profile can resume only one Sudoku game. Retire any previous active
  // rows before creating the replacement so a new game cannot leave a stale
  // Resume Game card behind it.
  if (parsed.data.profileId != null) {
    await db
      .update(sudokuGamesTable)
      .set({ status: "failed" })
      .where(and(
        eq(sudokuGamesTable.profileId, parsed.data.profileId),
        eq(sudokuGamesTable.status, "active"),
      ));
  }

  const [game] = await db.insert(sudokuGamesTable).values({
    profileId: parsed.data.profileId ?? null,
    puzzleId: parsed.data.puzzleId,
    status: "active",
    currentGrid: puzzle.grid,
    elapsedSeconds: 0,
    mistakeCount: 0,
    hintsUsed: 0,
  }).returning();

  res.status(201).json(GetGameResponse.parse(formatGame(game, puzzle)));
});

router.get(["/sudoku-games/active/:profileId", "/games/active/:profileId"], async (req, res): Promise<void> => {
  const profileId = parseInt(String(req.params.profileId), 10);
  if (isNaN(profileId)) {
    res.status(400).json({ error: "Invalid profileId" });
    return;
  }
  // Only surface games created within the last 7 days — older ones are considered stale
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const [game] = await db
    .select()
    .from(sudokuGamesTable)
    .where(and(
      eq(sudokuGamesTable.profileId, profileId),
      eq(sudokuGamesTable.status, "active"),
      gte(sudokuGamesTable.createdAt, sevenDaysAgo),
    ))
    .orderBy(desc(sudokuGamesTable.createdAt))
    .limit(1);
  if (!game) {
    // Also clean up any lingering stale active games for this profile
    await db
      .update(sudokuGamesTable)
      .set({ status: "failed" })
      .where(and(eq(sudokuGamesTable.profileId, profileId), eq(sudokuGamesTable.status, "active")));
    res.status(404).json({ error: "No active game" });
    return;
  }
  const [puzzle] = await db.select().from(sudokuPuzzlesTable).where(eq(sudokuPuzzlesTable.id, game.puzzleId));
  res.json(formatGame(game, puzzle ?? undefined));
});

router.get(["/sudoku-games/:id", "/games/:id"], async (req, res): Promise<void> => {
  const params = GetGameParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [game] = await db.select().from(sudokuGamesTable).where(eq(sudokuGamesTable.id, params.data.id));
  if (!game) {
    res.status(404).json({ error: "Game not found" });
    return;
  }

  const [puzzle] = await db.select().from(sudokuPuzzlesTable).where(eq(sudokuPuzzlesTable.id, game.puzzleId));

  res.json(GetGameResponse.parse(formatGame(game, puzzle)));
});

router.patch(["/sudoku-games/:id", "/games/:id"], async (req, res): Promise<void> => {
  const params = SaveGameParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = SaveGameBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Record<string, unknown> = {};
  if (parsed.data.currentGrid !== undefined) updateData.currentGrid = parsed.data.currentGrid;
  if (parsed.data.elapsedSeconds !== undefined) updateData.elapsedSeconds = parsed.data.elapsedSeconds;
  if (parsed.data.mistakeCount !== undefined) updateData.mistakeCount = parsed.data.mistakeCount;
  if (parsed.data.hintsUsed !== undefined) updateData.hintsUsed = parsed.data.hintsUsed;

  const [game] = await db.update(sudokuGamesTable).set(updateData).where(eq(sudokuGamesTable.id, params.data.id)).returning();
  if (!game) {
    res.status(404).json({ error: "Game not found" });
    return;
  }

  const [puzzle] = await db.select().from(sudokuPuzzlesTable).where(eq(sudokuPuzzlesTable.id, game.puzzleId));

  res.json(SaveGameResponse.parse(formatGame(game, puzzle)));
});

router.post(["/sudoku-games/:id/abandon", "/games/:id/abandon"], async (req, res): Promise<void> => {
  const id = parseInt(String(req.params.id), 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid game id" });
    return;
  }
  const [game] = await db
    .update(sudokuGamesTable)
    .set({ status: "failed" })
    .where(and(eq(sudokuGamesTable.id, id), eq(sudokuGamesTable.status, "active")))
    .returning();
  if (!game) {
    res.status(404).json({ error: "Game not found or already finished" });
    return;
  }
  res.json({ ok: true });
});

router.post(["/sudoku-games/:id/complete", "/games/:id/complete"], async (req, res): Promise<void> => {
  const params = CompleteGameParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = CompleteGameBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [existing] = await db.select().from(sudokuGamesTable).where(eq(sudokuGamesTable.id, params.data.id));
  if (!existing) {
    res.status(404).json({ error: "Game not found" });
    return;
  }

  const [puzzle] = await db.select().from(sudokuPuzzlesTable).where(eq(sudokuPuzzlesTable.id, existing.puzzleId));

  // Completion requests can be retried after a lost network response. Do not
  // award XP, gems, or stats a second time for an already completed game.
  if (existing.status === "completed") {
    res.json({ ...CompleteGameResponse.parse(formatGame(existing, puzzle)), isPersonalBest: false });
    return;
  }

  // Check for personal best (fastest prior completion for same profile+gridSize+difficulty)
  let isPersonalBest = false;
  if (existing.profileId && puzzle) {
    const [prevBest] = await db
      .select({ elapsedSeconds: sudokuGamesTable.elapsedSeconds })
      .from(sudokuGamesTable)
      .innerJoin(sudokuPuzzlesTable, eq(sudokuGamesTable.puzzleId, sudokuPuzzlesTable.id))
      .where(and(
        eq(sudokuGamesTable.profileId, existing.profileId),
        eq(sudokuGamesTable.status, "completed"),
        eq(sudokuPuzzlesTable.gridSize, puzzle.gridSize),
        eq(sudokuPuzzlesTable.difficulty, puzzle.difficulty),
      ))
      .orderBy(asc(sudokuGamesTable.elapsedSeconds))
      .limit(1);
    isPersonalBest = !prevBest || parsed.data.elapsedSeconds < (prevBest.elapsedSeconds ?? Infinity);
  }

  const mistakes = parsed.data.mistakeCount ?? 0;
  const hints = parsed.data.hintsUsed ?? 0;
  const elapsed = parsed.data.elapsedSeconds;
  const points = puzzle
    ? calcPoints(puzzle.gridSize, puzzle.difficulty, elapsed, mistakes, hints)
    : 0;
  const gemsEarned = puzzle ? calcGems(puzzle.difficulty) : 1;
  const xpEarned = puzzle ? (XP_PER_DIFFICULTY[puzzle.difficulty] ?? 1) : 1;

  const [game] = await db
    .update(sudokuGamesTable)
    .set({
      status: "completed",
      elapsedSeconds: elapsed,
      mistakeCount: mistakes,
      hintsUsed: hints,
      points,
      xpEarned,
      completedAt: new Date(),
    })
    .where(and(eq(sudokuGamesTable.id, params.data.id), eq(sudokuGamesTable.status, "active")))
    .returning();
  if (!game) {
    const [completedGame] = await db.select().from(sudokuGamesTable).where(eq(sudokuGamesTable.id, params.data.id));
    if (completedGame?.status === "completed") {
      res.json({ ...CompleteGameResponse.parse(formatGame(completedGame, puzzle)), isPersonalBest: false });
      return;
    }
    res.status(404).json({ error: "Game not found or already finished" });
    return;
  }

  // Award gems and XP to the player's profile
  if (existing.profileId) {
    await db
      .update(profilesTable)
      .set({ gems: sql`gems + ${gemsEarned}`, xp: sql`xp + ${xpEarned}` })
      .where(eq(profilesTable.id, existing.profileId));

    updateStreakIfDailyChallenge(existing.profileId, existing.puzzleId).catch(() => {});
  }

  res.json({ ...CompleteGameResponse.parse(formatGame(game, puzzle)), isPersonalBest });

  awardPreviousPeriodBadges().catch(() => {});
  resolveChallengeForGame(params.data.id).catch(() => {});
});

export default router;
