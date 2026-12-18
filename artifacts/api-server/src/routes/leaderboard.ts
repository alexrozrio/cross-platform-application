import { Router, type IRouter } from "express";
import { eq, desc, asc, and, count, isNotNull, sql, sum } from "drizzle-orm";
import { db, gamesTable, puzzlesTable, profilesTable } from "@workspace/db";
import { XP_PER_DIFFICULTY } from "../utils/levels";

const router: IRouter = Router();

router.get("/leaderboard", async (req, res): Promise<void> => {
  const rawGridSize = req.query.gridSize !== undefined ? Number(req.query.gridSize) : undefined;
  const gridSize: number | undefined =
    rawGridSize !== undefined && [3, 4, 6, 9, 16].includes(rawGridSize)
      ? rawGridSize
      : undefined;

  const rawLimit = req.query.limit !== undefined ? Number(req.query.limit) : undefined;
  const limit = (rawLimit && rawLimit > 0) ? rawLimit : 10;

  if (gridSize === undefined) {
    // ── "All" tab: one aggregated row per player ──────────────────────────────
    const xpFallback = sql`case ${puzzlesTable.difficulty} ${sql.join(
      Object.entries(XP_PER_DIFFICULTY).map(([d, v]) => sql`when ${d} then ${v}`),
      sql` `,
    )} else 0 end`;

    const rows = await db
      .select({
        profileId: gamesTable.profileId,
        username: profilesTable.username,
        avatar: profilesTable.avatar,
        xp: profilesTable.xp,
        totalPoints: sum(gamesTable.points),
        gamesPlayed: count(),
        totalXpEarned: sum(sql`coalesce(${gamesTable.xpEarned}, ${xpFallback})`),
      })
      .from(gamesTable)
      .innerJoin(puzzlesTable, eq(gamesTable.puzzleId, puzzlesTable.id))
      .innerJoin(profilesTable, and(eq(gamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
      .where(and(eq(gamesTable.status, "completed"), isNotNull(gamesTable.profileId)))
      .groupBy(gamesTable.profileId, profilesTable.username, profilesTable.avatar, profilesTable.xp)
      .orderBy(desc(sum(gamesTable.points)))
      .limit(limit);

    const sorted = rows.map((row, i) => ({
      rank: i + 1,
      profileId: row.profileId!,
      username: row.username,
      avatar: row.avatar ?? null,
      xp: row.xp ?? 0,
      totalPoints: Number(row.totalPoints ?? 0),
      gamesPlayed: Number(row.gamesPlayed ?? 0),
      xpEarned: Number(row.totalXpEarned ?? 0),
      // null fields not applicable for aggregate view
      points: Number(row.totalPoints ?? 0),
      difficulty: null,
      gridSize: null,
      elapsedSeconds: null,
      mistakeCount: null,
      completedAt: null,
    }));

    res.json(sorted);
    return;
  }

  // ── Single grid size: fastest time per game ───────────────────────────────
  const rows = await db
    .select({
      gameId: gamesTable.id,
      profileId: gamesTable.profileId,
      points: gamesTable.points,
      elapsedSeconds: gamesTable.elapsedSeconds,
      mistakeCount: gamesTable.mistakeCount,
      completedAt: gamesTable.completedAt,
      difficulty: puzzlesTable.difficulty,
      gridSize: puzzlesTable.gridSize,
      username: profilesTable.username,
      avatar: profilesTable.avatar,
      xp: profilesTable.xp,
      xpEarned: gamesTable.xpEarned,
    })
    .from(gamesTable)
    .innerJoin(puzzlesTable, eq(gamesTable.puzzleId, puzzlesTable.id))
    .innerJoin(profilesTable, and(eq(gamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
    .where(and(eq(gamesTable.status, "completed"), eq(puzzlesTable.gridSize, gridSize)))
    .orderBy(asc(gamesTable.elapsedSeconds))
    .limit(limit);

  res.json(rows.map((g, i) => ({
    rank: i + 1,
    profileId: g.profileId!,
    username: g.username,
    avatar: g.avatar ?? null,
    xp: g.xp ?? 0,
    difficulty: g.difficulty,
    gridSize: g.gridSize,
    points: g.points ?? 0,
    totalPoints: null,
    gamesPlayed: null,
    xpEarned: g.xpEarned ?? XP_PER_DIFFICULTY[g.difficulty as keyof typeof XP_PER_DIFFICULTY] ?? 0,
    elapsedSeconds: g.elapsedSeconds,
    mistakeCount: g.mistakeCount,
    completedAt: g.completedAt?.toISOString() ?? null,
  })));
});

export default router;
