import { Router, type IRouter } from "express";
import { eq, and, asc, gte, lt } from "drizzle-orm";
import { db, puzzlesTable, gamesTable, profilesTable, dailyChallengesTable } from "@workspace/db";
import { generatePuzzle } from "../lib/sudoku";
import { challengeDateFrom } from "../utils/daily-date";

const router: IRouter = Router();

function todayDateString(): string {
  return new Date().toISOString().slice(0, 10);
}

function resolveChallengeDate(req: { query: Record<string, unknown> }): string | null {
  const parsed = challengeDateFrom(req.query.date);
  return parsed === null ? null : parsed ?? todayDateString();
}

let dailyChallengeCache: { date: string; value: Promise<{ challenge: typeof dailyChallengesTable.$inferSelect; puzzle: typeof puzzlesTable.$inferSelect }> } | null = null;

function getOrCreateChallenge(date: string) {
  if (dailyChallengeCache?.date === date) {
    return dailyChallengeCache.value;
  }

  const value = (async () => {
    const [existing] = await db
      .select()
      .from(dailyChallengesTable)
      .where(eq(dailyChallengesTable.date, date));

    if (existing) {
      const [puzzle] = await db.select().from(puzzlesTable).where(eq(puzzlesTable.id, existing.puzzleId));
      return { challenge: existing, puzzle };
    }

    const { grid, solution } = generatePuzzle("medium", 9);
    const [puzzle] = await db
      .insert(puzzlesTable)
      .values({ difficulty: "medium", gridSize: 9, grid, solution })
      .returning();

    const [challenge] = await db
      .insert(dailyChallengesTable)
      .values({ date, puzzleId: puzzle.id })
      .returning();

    return { challenge, puzzle };
  })();

  dailyChallengeCache = { date, value };
  value.catch(() => {
    if (dailyChallengeCache?.value === value) {
      dailyChallengeCache = null;
    }
  });
  return value;
}

router.get("/daily-challenge", async (req, res): Promise<void> => {
  try {
    const date = resolveChallengeDate(req);
    if (!date) { res.status(400).json({ error: "Invalid challenge date" }); return; }
    const { challenge, puzzle } = await getOrCreateChallenge(date);
    res.json({
      puzzleId: puzzle.id,
      date: challenge.date,
      difficulty: puzzle.difficulty,
      gridSize: puzzle.gridSize,
      grid: puzzle.grid,
      solution: puzzle.solution,
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to get daily challenge" });
  }
});

router.get("/daily-challenge/for-puzzle/:puzzleId", async (req, res): Promise<void> => {
  try {
    const puzzleId = Number(req.params.puzzleId);
    if (!Number.isInteger(puzzleId) || puzzleId <= 0) {
      res.status(400).json({ error: "Invalid puzzleId" });
      return;
    }
    const [row] = await db
      .select({ date: dailyChallengesTable.date })
      .from(dailyChallengesTable)
      .where(eq(dailyChallengesTable.puzzleId, puzzleId));
    res.json({ date: row?.date ?? null });
  } catch (err) {
    res.status(500).json({ error: "Failed to look up daily challenge" });
  }
});

router.get("/daily-challenge/status/:profileId", async (req, res): Promise<void> => {
  try {
    const profileId = Number(req.params.profileId);
    if (isNaN(profileId)) { res.status(400).json({ error: "Invalid profileId" }); return; }
    const date = resolveChallengeDate(req);
    if (!date) { res.status(400).json({ error: "Invalid challenge date" }); return; }

    const [challenge] = await db
      .select({ puzzleId: dailyChallengesTable.puzzleId })
      .from(dailyChallengesTable)
      .where(eq(dailyChallengesTable.date, date));
    if (!challenge) {
      res.json({ date, completed: false, best: null });
      return;
    }

    const [best] = await db
      .select({
        elapsedSeconds: gamesTable.elapsedSeconds,
        mistakeCount: gamesTable.mistakeCount,
        completedAt: gamesTable.completedAt,
      })
      .from(gamesTable)
      .where(
        and(
          eq(gamesTable.profileId, profileId),
          eq(gamesTable.puzzleId, challenge.puzzleId),
          eq(gamesTable.status, "completed"),
        ),
      )
      .orderBy(asc(gamesTable.elapsedSeconds))
      .limit(1);

    res.json({
      date,
      completed: Boolean(best),
      best: best
        ? {
            elapsedSeconds: best.elapsedSeconds,
            mistakeCount: best.mistakeCount,
            completedAt: best.completedAt ? best.completedAt.toISOString() : null,
          }
        : null,
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to get challenge status" });
  }
});

router.get("/daily-challenge/leaderboard", async (req, res): Promise<void> => {
  try {
    const date = resolveChallengeDate(req);
    if (!date) { res.status(400).json({ error: "Invalid challenge date" }); return; }
    const { puzzle } = await getOrCreateChallenge(date);

    const entries = await db
      .select({
        profileId: gamesTable.profileId,
        elapsedSeconds: gamesTable.elapsedSeconds,
        mistakeCount: gamesTable.mistakeCount,
        completedAt: gamesTable.completedAt,
        username: profilesTable.username,
        avatar: profilesTable.avatar,
      })
      .from(gamesTable)
      .innerJoin(profilesTable, and(eq(gamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
      .where(
        and(
          eq(gamesTable.puzzleId, puzzle.id),
          eq(gamesTable.status, "completed"),
        ),
      )
      .orderBy(asc(gamesTable.elapsedSeconds))
      .limit(20);

    // The puzzle id uniquely identifies the challenge date, so replays of past
    // daily challenges count even when completed on a later calendar day.
    const filtered = entries.filter((e) => Boolean(e.completedAt));

    res.json(
      filtered.map((e, i) => ({
        rank: i + 1,
        profileId: e.profileId!,
        username: e.username,
        avatar: e.avatar ?? null,
        elapsedSeconds: e.elapsedSeconds,
        mistakeCount: e.mistakeCount,
        completedAt: e.completedAt!.toISOString(),
      })),
    );
  } catch (err) {
    res.status(500).json({ error: "Failed to get leaderboard" });
  }
});

router.get("/daily-challenge/history/:profileId", async (req, res): Promise<void> => {
  const profileId = Number(req.params.profileId);
  if (isNaN(profileId)) { res.status(400).json({ error: "Invalid profileId" }); return; }

  // month param: "YYYY-MM", defaults to current month
  const monthParam = typeof req.query.month === "string" ? req.query.month : todayDateString().slice(0, 7);
  const [year, mon] = monthParam.split("-").map(Number);
  if (!year || !mon) { res.status(400).json({ error: "Invalid month" }); return; }

  const monthStart = `${year}-${String(mon).padStart(2, "0")}-01`;
  const nextYear = mon === 12 ? year + 1 : year;
  const nextMon = mon === 12 ? 1 : mon + 1;
  const monthEnd = `${nextYear}-${String(nextMon).padStart(2, "0")}-01`;

  const rows = await db
    .select({ date: dailyChallengesTable.date })
    .from(gamesTable)
    .innerJoin(dailyChallengesTable, eq(gamesTable.puzzleId, dailyChallengesTable.puzzleId))
    .where(
      and(
        eq(gamesTable.profileId, profileId),
        eq(gamesTable.status, "completed"),
        gte(dailyChallengesTable.date, monthStart),
        lt(dailyChallengesTable.date, monthEnd),
      )
    );

  const dates = [...new Set(rows.map(r => r.date))];
  res.json({ month: monthParam, completedDates: dates });
});

router.get("/daily-challenge/streak/:profileId", async (req, res): Promise<void> => {
  const profileId = Number(req.params.profileId);
  if (isNaN(profileId)) { res.status(400).json({ error: "Invalid profileId" }); return; }

  const [profile] = await db.select().from(profilesTable).where(eq(profilesTable.id, profileId));
  if (!profile) { res.status(404).json({ error: "Profile not found" }); return; }

  const today = todayDateString();
  const completedToday = profile.lastChallengeDate === today;

  res.json({
    currentStreak: profile.currentStreak,
    longestStreak: profile.longestStreak,
    lastChallengeDate: profile.lastChallengeDate ?? null,
    completedToday,
  });
});

export default router;
