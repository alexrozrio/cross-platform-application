import { Router, type IRouter } from "express";
import { eq, and, gte, lt, inArray } from "drizzle-orm";
import { db, gamesTable, puzzlesTable, profilesTable, memoryGamesTable, jigsawGamesTable, wordSearchGamesTable, minesweeperGamesTable, slidePuzzleGamesTable, quizGamesTable, oddImageGamesTable, memoryOrderGamesTable, mahjongGamesTable, game2048GamesTable, jumbleGamesTable, snakeGamesTable, badgesTable } from "@workspace/db";
import {
  getWeekPeriod,
  getMonthPeriod,
  getWeekRange,
  getMonthRange,
  formatPeriodLabel,
  getNthPreviousWeekPeriod,
} from "../utils/periods";
import { ensureTournamentAwards } from "../utils/awards";

const router: IRouter = Router();

const VALID_GRID_SIZES = new Set([3, 4, 6, 9, 16]);
const VALID_TYPES = new Set(["weekly", "monthly", "alltime"]);

router.get("/tournaments/leaderboard", async (req, res): Promise<void> => {
  const rawType = String(req.query.type ?? "weekly");
  const type = VALID_TYPES.has(rawType) ? (rawType as "weekly" | "monthly" | "alltime") : "weekly";
  if (type !== "alltime") await ensureTournamentAwards();
  const rawGridSize = req.query.gridSize !== undefined ? Number(req.query.gridSize) : undefined;
  const gridSize = rawGridSize !== undefined && VALID_GRID_SIZES.has(rawGridSize)
    ? (rawGridSize as 3 | 4 | 6 | 9 | 16)
    : undefined;
  const rawPeriod = req.query.period ? String(req.query.period) : undefined;

  const now = new Date();
  const period = type === "alltime"
    ? "all-time"
    : rawPeriod ?? (type === "weekly" ? getWeekPeriod(now) : getMonthPeriod(now));
  const range = type === "weekly"
    ? getWeekRange(period)
    : type === "monthly"
      ? getMonthRange(period)
      : undefined;
  if (range && (isNaN(range.start.getTime()) || isNaN(range.end.getTime()))) {
    res.status(400).json({ error: "Invalid period" });
    return;
  }

  // ── Sudoku games ──────────────────────────────────────────────────────────
  const sudokuRows = await db
    .select({
      profileId: gamesTable.profileId,
      username: profilesTable.username,
      avatar: profilesTable.avatar,
      xp: profilesTable.xp,
      points: gamesTable.points,
      gridSizeVal: puzzlesTable.gridSize,
    })
    .from(gamesTable)
    .innerJoin(puzzlesTable, eq(gamesTable.puzzleId, puzzlesTable.id))
    .innerJoin(profilesTable, eq(gamesTable.profileId, profilesTable.id))
    .where(
      range
        ? and(
            eq(gamesTable.status, "completed"),
            gte(gamesTable.completedAt, range.start),
            lt(gamesTable.completedAt, range.end),
          )
        : eq(gamesTable.status, "completed"),
    );

  // ── Memory Match games (only included in "All" view, i.e. no gridSize filter) ──
  const memoryRows = gridSize === undefined
    ? await db
        .select({
          profileId: memoryGamesTable.profileId,
          username: profilesTable.username,
          avatar: profilesTable.avatar,
          xp: profilesTable.xp,
          points: memoryGamesTable.points,
        })
        .from(memoryGamesTable)
        .innerJoin(profilesTable, eq(memoryGamesTable.profileId, profilesTable.id))
        .where(
          range
            ? and(
                eq(memoryGamesTable.status, "completed"),
                gte(memoryGamesTable.completedAt, range.start),
                lt(memoryGamesTable.completedAt, range.end),
              )
            : eq(memoryGamesTable.status, "completed"),
        )
    : [];

  const jigsawRows = gridSize === undefined
    ? await db
        .select({
          profileId: jigsawGamesTable.profileId,
          username: profilesTable.username,
          avatar: profilesTable.avatar,
          xp: profilesTable.xp,
          points: jigsawGamesTable.points,
        })
        .from(jigsawGamesTable)
        .innerJoin(profilesTable, eq(jigsawGamesTable.profileId, profilesTable.id))
        .where(
          range
            ? and(
                eq(jigsawGamesTable.status, "completed"),
                gte(jigsawGamesTable.completedAt, range.start),
                lt(jigsawGamesTable.completedAt, range.end),
              )
            : eq(jigsawGamesTable.status, "completed"),
        )
    : [];

  const wordSearchRows = gridSize === undefined
    ? await db.select({ profileId: wordSearchGamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
        xp: profilesTable.xp, points: wordSearchGamesTable.points })
        .from(wordSearchGamesTable).innerJoin(profilesTable, eq(wordSearchGamesTable.profileId, profilesTable.id))
        .where(range ? and(eq(wordSearchGamesTable.status, "completed"), gte(wordSearchGamesTable.completedAt, range.start), lt(wordSearchGamesTable.completedAt, range.end)) : eq(wordSearchGamesTable.status, "completed"))
    : [];

  const minesweeperRows = gridSize === undefined
    ? await db.select({ profileId: minesweeperGamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
        xp: profilesTable.xp, points: minesweeperGamesTable.points })
        .from(minesweeperGamesTable).innerJoin(profilesTable, eq(minesweeperGamesTable.profileId, profilesTable.id))
        .where(range ? and(eq(minesweeperGamesTable.status, "completed"), gte(minesweeperGamesTable.completedAt, range.start), lt(minesweeperGamesTable.completedAt, range.end)) : eq(minesweeperGamesTable.status, "completed"))
    : [];

  const slidePuzzleRows = gridSize === undefined
    ? await db.select({ profileId: slidePuzzleGamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
        xp: profilesTable.xp, points: slidePuzzleGamesTable.points })
        .from(slidePuzzleGamesTable).innerJoin(profilesTable, eq(slidePuzzleGamesTable.profileId, profilesTable.id))
        .where(range ? and(eq(slidePuzzleGamesTable.status, "completed"), gte(slidePuzzleGamesTable.completedAt, range.start), lt(slidePuzzleGamesTable.completedAt, range.end)) : eq(slidePuzzleGamesTable.status, "completed"))
    : [];

  const game2048Rows = gridSize === undefined
    ? await db.select({ profileId: game2048GamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
        xp: profilesTable.xp, points: game2048GamesTable.points })
        .from(game2048GamesTable).innerJoin(profilesTable, eq(game2048GamesTable.profileId, profilesTable.id))
        .where(range ? and(eq(game2048GamesTable.status, "completed"), gte(game2048GamesTable.completedAt, range.start), lt(game2048GamesTable.completedAt, range.end)) : eq(game2048GamesTable.status, "completed"))
    : [];

  const jumbleRows = gridSize === undefined
    ? await db.select({ profileId: jumbleGamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
        xp: profilesTable.xp, points: jumbleGamesTable.points })
        .from(jumbleGamesTable).innerJoin(profilesTable, eq(jumbleGamesTable.profileId, profilesTable.id))
        .where(range ? and(eq(jumbleGamesTable.status, "completed"), gte(jumbleGamesTable.completedAt, range.start), lt(jumbleGamesTable.completedAt, range.end)) : eq(jumbleGamesTable.status, "completed"))
    : [];

  const snakeRows = gridSize === undefined
    ? await db.select({ profileId: snakeGamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
        xp: profilesTable.xp, points: snakeGamesTable.points })
        .from(snakeGamesTable).innerJoin(profilesTable, eq(snakeGamesTable.profileId, profilesTable.id))
        .where(range ? and(eq(snakeGamesTable.status, "completed"), gte(snakeGamesTable.completedAt, range.start), lt(snakeGamesTable.completedAt, range.end)) : eq(snakeGamesTable.status, "completed"))
    : [];

  const quizRows = gridSize === undefined
    ? await db.select({ profileId: quizGamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
        xp: profilesTable.xp, points: quizGamesTable.points, subject: quizGamesTable.subject })
        .from(quizGamesTable).innerJoin(profilesTable, eq(quizGamesTable.profileId, profilesTable.id))
        .where(range ? and(eq(quizGamesTable.status, "completed"), gte(quizGamesTable.completedAt, range.start), lt(quizGamesTable.completedAt, range.end)) : eq(quizGamesTable.status, "completed"))
    : [];

  const oddImageRows = gridSize === undefined
    ? await db.select({ profileId: oddImageGamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
        xp: profilesTable.xp, points: oddImageGamesTable.points })
        .from(oddImageGamesTable).innerJoin(profilesTable, eq(oddImageGamesTable.profileId, profilesTable.id))
        .where(range ? and(eq(oddImageGamesTable.status, "completed"), gte(oddImageGamesTable.completedAt, range.start), lt(oddImageGamesTable.completedAt, range.end)) : eq(oddImageGamesTable.status, "completed"))
    : [];

  const memoryOrderRows = gridSize === undefined
    ? await db.select({ profileId: memoryOrderGamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
        xp: profilesTable.xp, points: memoryOrderGamesTable.points })
        .from(memoryOrderGamesTable).innerJoin(profilesTable, eq(memoryOrderGamesTable.profileId, profilesTable.id))
        .where(range ? and(eq(memoryOrderGamesTable.status, "completed"), gte(memoryOrderGamesTable.completedAt, range.start), lt(memoryOrderGamesTable.completedAt, range.end)) : eq(memoryOrderGamesTable.status, "completed"))
    : [];

  const mahjongRows = gridSize === undefined
    ? await db.select({ profileId: mahjongGamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
        xp: profilesTable.xp, points: mahjongGamesTable.points })
        .from(mahjongGamesTable).innerJoin(profilesTable, eq(mahjongGamesTable.profileId, profilesTable.id))
        .where(range ? and(eq(mahjongGamesTable.status, "completed"), gte(mahjongGamesTable.completedAt, range.start), lt(mahjongGamesTable.completedAt, range.end)) : eq(mahjongGamesTable.status, "completed"))
    : [];

  // ── Filter Sudoku by gridSize if requested ────────────────────────────────
  const filteredSudoku = gridSize !== undefined
    ? sudokuRows.filter((r) => r.gridSizeVal === gridSize)
    : sudokuRows;

  // ── Aggregate by profile ──────────────────────────────────────────────────
  const grouped = new Map<
    number,
    {
      username: string;
      avatar: string | null;
      xp: number;
      totalPoints: number;
      gamesPlayed: number;
      sudokuGamesPlayed: number;
      memoryGamesPlayed: number;
      jigsawGamesPlayed: number;
      wordSearchGamesPlayed: number;
      minesweeperGamesPlayed: number;
      slidePuzzleGamesPlayed: number;
      game2048GamesPlayed: number;
      jumbleGamesPlayed: number;
      snakeGamesPlayed: number;
      oddImageGamesPlayed: number;
      memoryOrderGamesPlayed: number;
      mahjongGamesPlayed: number;
      scienceQuizGamesPlayed: number;
      mathsQuizGamesPlayed: number;
      gkQuizGamesPlayed: number;
    }
  >();

  const ensureEntry = (profileId: number, username: string, avatar: string | null, xp: number) => {
    if (!grouped.has(profileId)) {
      grouped.set(profileId, { username, avatar, xp, totalPoints: 0, gamesPlayed: 0, sudokuGamesPlayed: 0, memoryGamesPlayed: 0, jigsawGamesPlayed: 0, wordSearchGamesPlayed: 0, minesweeperGamesPlayed: 0, slidePuzzleGamesPlayed: 0, game2048GamesPlayed: 0, jumbleGamesPlayed: 0, snakeGamesPlayed: 0, oddImageGamesPlayed: 0, memoryOrderGamesPlayed: 0, mahjongGamesPlayed: 0, scienceQuizGamesPlayed: 0, mathsQuizGamesPlayed: 0, gkQuizGamesPlayed: 0 });
    }
    return grouped.get(profileId)!;
  };

  for (const row of filteredSudoku) {
    if (!row.profileId) continue;
    const entry = ensureEntry(row.profileId, row.username, row.avatar ?? null, row.xp ?? 0);
    entry.totalPoints += row.points ?? 0;
    entry.gamesPlayed += 1;
    entry.sudokuGamesPlayed += 1;
  }

  for (const row of memoryRows) {
    if (!row.profileId) continue;
    const entry = ensureEntry(row.profileId, row.username, row.avatar ?? null, row.xp ?? 0);
    entry.totalPoints += row.points ?? 0;
    entry.gamesPlayed += 1;
    entry.memoryGamesPlayed += 1;
  }

  for (const row of jigsawRows) {
    if (!row.profileId) continue;
    const entry = ensureEntry(row.profileId, row.username, row.avatar ?? null, row.xp ?? 0);
    entry.totalPoints += row.points ?? 0;
    entry.gamesPlayed += 1;
    entry.jigsawGamesPlayed += 1;
  }

  for (const row of wordSearchRows) {
    if (!row.profileId) continue;
    const entry = ensureEntry(row.profileId, row.username, row.avatar ?? null, row.xp ?? 0);
    entry.totalPoints += row.points ?? 0;
    entry.gamesPlayed += 1;
    entry.wordSearchGamesPlayed += 1;
  }

  for (const row of minesweeperRows) {
    if (!row.profileId) continue;
    const entry = ensureEntry(row.profileId, row.username, row.avatar ?? null, row.xp ?? 0);
    entry.totalPoints += row.points ?? 0;
    entry.gamesPlayed += 1;
    entry.minesweeperGamesPlayed += 1;
  }

  for (const row of slidePuzzleRows) {
    if (!row.profileId) continue;
    const entry = ensureEntry(row.profileId, row.username, row.avatar ?? null, row.xp ?? 0);
    entry.totalPoints += row.points ?? 0;
    entry.gamesPlayed += 1;
    entry.slidePuzzleGamesPlayed += 1;
  }

  for (const row of game2048Rows) {
    if (!row.profileId) continue;
    const entry = ensureEntry(row.profileId, row.username, row.avatar ?? null, row.xp ?? 0);
    entry.totalPoints += row.points ?? 0;
    entry.gamesPlayed += 1;
    entry.game2048GamesPlayed += 1;
  }

  for (const row of jumbleRows) {
    if (!row.profileId) continue;
    const entry = ensureEntry(row.profileId, row.username, row.avatar ?? null, row.xp ?? 0);
    entry.totalPoints += row.points ?? 0;
    entry.gamesPlayed += 1;
    entry.jumbleGamesPlayed += 1;
  }

  for (const row of snakeRows) {
    if (!row.profileId) continue;
    const entry = ensureEntry(row.profileId, row.username, row.avatar ?? null, row.xp ?? 0);
    entry.totalPoints += row.points ?? 0;
    entry.gamesPlayed += 1;
    entry.snakeGamesPlayed += 1;
  }

  for (const row of oddImageRows) {
    if (!row.profileId) continue;
    const entry = ensureEntry(row.profileId, row.username, row.avatar ?? null, row.xp ?? 0);
    entry.totalPoints += row.points ?? 0;
    entry.gamesPlayed += 1;
    entry.oddImageGamesPlayed += 1;
  }

  for (const row of memoryOrderRows) {
    if (!row.profileId) continue;
    const entry = ensureEntry(row.profileId, row.username, row.avatar ?? null, row.xp ?? 0);
    entry.totalPoints += row.points ?? 0;
    entry.gamesPlayed += 1;
    entry.memoryOrderGamesPlayed += 1;
  }

  for (const row of mahjongRows) {
    if (!row.profileId) continue;
    const entry = ensureEntry(row.profileId, row.username, row.avatar ?? null, row.xp ?? 0);
    entry.totalPoints += row.points ?? 0;
    entry.gamesPlayed += 1;
    entry.mahjongGamesPlayed += 1;
  }

  for (const row of quizRows) {
    if (!row.profileId) continue;
    const entry = ensureEntry(row.profileId, row.username, row.avatar ?? null, row.xp ?? 0);
    entry.totalPoints += row.points ?? 0;
    entry.gamesPlayed += 1;
    if (row.subject === "science") entry.scienceQuizGamesPlayed += 1;
    else if (row.subject === "maths") entry.mathsQuizGamesPlayed += 1;
    else entry.gkQuizGamesPlayed += 1;
  }

  const sorted = Array.from(grouped.entries())
    .sort((a, b) => b[1].totalPoints - a[1].totalPoints)
    .slice(0, 25);

  // ── Batch-fetch streak data for top players (weekly only) ─────────────────
  const profileIds = sorted.map(([id]) => id);
  let streakMap = new Map<number, number>();

  if (type === "weekly" && profileIds.length > 0) {
    const STREAK_WEEKS = 12;
    const pastPeriods = Array.from({ length: STREAK_WEEKS }, (_, i) => getNthPreviousWeekPeriod(i + 1));

    const streakBadges = await db
      .select({ profileId: badgesTable.profileId, period: badgesTable.tournamentPeriod })
      .from(badgesTable)
      .where(and(
        inArray(badgesTable.profileId, profileIds),
        inArray(badgesTable.tournamentPeriod, pastPeriods),
      ));

    const badgeSet = new Set(streakBadges.map(b => `${b.profileId}::${b.period}`));

    for (const profileId of profileIds) {
      let streak = 0;
      for (let i = 1; i <= STREAK_WEEKS; i++) {
        if (badgeSet.has(`${profileId}::${getNthPreviousWeekPeriod(i)}`)) {
          streak++;
        } else {
          break;
        }
      }
      streakMap.set(profileId, streak);
    }
  }

  const entries = sorted.map(([profileId, data], i) => ({
    rank: i + 1,
    profileId,
    username: data.username,
    avatar: data.avatar,
    xp: data.xp,
    totalPoints: data.totalPoints,
    gamesPlayed: data.gamesPlayed,
    sudokuGamesPlayed: data.sudokuGamesPlayed,
    memoryGamesPlayed: data.memoryGamesPlayed,
    jigsawGamesPlayed: data.jigsawGamesPlayed,
    wordSearchGamesPlayed: data.wordSearchGamesPlayed,
    minesweeperGamesPlayed: data.minesweeperGamesPlayed,
    slidePuzzleGamesPlayed: data.slidePuzzleGamesPlayed,
    game2048GamesPlayed: data.game2048GamesPlayed,
    jumbleGamesPlayed: data.jumbleGamesPlayed,
    snakeGamesPlayed: data.snakeGamesPlayed,
    oddImageGamesPlayed: data.oddImageGamesPlayed,
    memoryOrderGamesPlayed: data.memoryOrderGamesPlayed,
    mahjongGamesPlayed: data.mahjongGamesPlayed,
    streak: streakMap.get(profileId) ?? 0,
  }));

  res.json({
    period,
    periodLabel: type === "alltime" ? "All time" : formatPeriodLabel(period),
    type,
    entries,
  });
});

// ─── GET /tournaments/breakdown ──────────────────────────────────────────────
// Returns one user's per-grid-size / per-memory-size breakdown for the period.

router.get("/tournaments/breakdown", async (req, res): Promise<void> => {
  const profileId = parseInt(String(req.query.profileId ?? ""), 10);
  if (isNaN(profileId)) { res.status(400).json({ error: "Invalid profileId" }); return; }

  const rawType = String(req.query.type ?? "weekly");
  const type = VALID_TYPES.has(rawType) ? (rawType as "weekly" | "monthly" | "alltime") : "weekly";

  const now = new Date();
  const period = type === "alltime"
    ? "all-time"
    : req.query.period
      ? String(req.query.period)
      : type === "weekly"
        ? getWeekPeriod(now)
        : getMonthPeriod(now);
  const range = type === "weekly"
    ? getWeekRange(period)
    : type === "monthly"
      ? getMonthRange(period)
      : undefined;
  if (range && (isNaN(range.start.getTime()) || isNaN(range.end.getTime()))) {
    res.status(400).json({ error: "Invalid period" });
    return;
  }

  // Sudoku breakdown by grid size
  const sudokuRows = await db
    .select({
      gridSizeVal: puzzlesTable.gridSize,
      points: gamesTable.points,
    })
    .from(gamesTable)
    .innerJoin(puzzlesTable, eq(gamesTable.puzzleId, puzzlesTable.id))
    .where(
      range
        ? and(
            eq(gamesTable.status, "completed"),
            eq(gamesTable.profileId, profileId),
            gte(gamesTable.completedAt, range.start),
            lt(gamesTable.completedAt, range.end),
          )
        : and(
            eq(gamesTable.status, "completed"),
            eq(gamesTable.profileId, profileId),
          ),
    );

  // Memory breakdown by grid size
  const memoryRows = await db
    .select({
      gridSize: memoryGamesTable.gridSize,
      points: memoryGamesTable.points,
    })
    .from(memoryGamesTable)
    .where(
      range
        ? and(
            eq(memoryGamesTable.status, "completed"),
            eq(memoryGamesTable.profileId, profileId),
            gte(memoryGamesTable.completedAt, range.start),
            lt(memoryGamesTable.completedAt, range.end),
          )
        : and(
            eq(memoryGamesTable.status, "completed"),
            eq(memoryGamesTable.profileId, profileId),
          ),
    );

  const jigsawRows = await db
    .select({
      gridSize: jigsawGamesTable.gridSize,
      points: jigsawGamesTable.points,
    })
    .from(jigsawGamesTable)
    .where(
      range
        ? and(
            eq(jigsawGamesTable.status, "completed"),
            eq(jigsawGamesTable.profileId, profileId),
            gte(jigsawGamesTable.completedAt, range.start),
            lt(jigsawGamesTable.completedAt, range.end),
          )
        : and(
            eq(jigsawGamesTable.status, "completed"),
            eq(jigsawGamesTable.profileId, profileId),
          ),
    );

  const wordSearchRows = await db.select({ difficulty: wordSearchGamesTable.difficulty, points: wordSearchGamesTable.points })
    .from(wordSearchGamesTable).where(range ? and(eq(wordSearchGamesTable.status, "completed"), eq(wordSearchGamesTable.profileId, profileId), gte(wordSearchGamesTable.completedAt, range.start), lt(wordSearchGamesTable.completedAt, range.end)) : and(eq(wordSearchGamesTable.status, "completed"), eq(wordSearchGamesTable.profileId, profileId)));

  const minesweeperRows = await db.select({ difficulty: minesweeperGamesTable.difficulty, points: minesweeperGamesTable.points })
    .from(minesweeperGamesTable).where(range ? and(eq(minesweeperGamesTable.status, "completed"), eq(minesweeperGamesTable.profileId, profileId), gte(minesweeperGamesTable.completedAt, range.start), lt(minesweeperGamesTable.completedAt, range.end)) : and(eq(minesweeperGamesTable.status, "completed"), eq(minesweeperGamesTable.profileId, profileId)));

  // Aggregate sudoku by grid size
  const sudokuByGrid = new Map<number, { points: number; games: number }>();
  for (const row of sudokuRows) {
    const gs = row.gridSizeVal;
    const cur = sudokuByGrid.get(gs) ?? { points: 0, games: 0 };
    cur.points += row.points ?? 0;
    cur.games += 1;
    sudokuByGrid.set(gs, cur);
  }

  // Aggregate memory by grid size
  const memoryByGrid = new Map<number, { points: number; games: number }>();
  for (const row of memoryRows) {
    const gs = row.gridSize;
    const cur = memoryByGrid.get(gs) ?? { points: 0, games: 0 };
    cur.points += row.points ?? 0;
    cur.games += 1;
    memoryByGrid.set(gs, cur);
  }

  const jigsawByGrid = new Map<number, { points: number; games: number }>();
  for (const row of jigsawRows) {
    const gs = row.gridSize;
    const cur = jigsawByGrid.get(gs) ?? { points: 0, games: 0 };
    cur.points += row.points ?? 0;
    cur.games += 1;
    jigsawByGrid.set(gs, cur);
  }

  const wordSearchByDifficulty = new Map<string, { points: number; games: number }>();
  for (const row of wordSearchRows) {
    const current = wordSearchByDifficulty.get(row.difficulty) ?? { points: 0, games: 0 };
    current.points += row.points ?? 0;
    current.games += 1;
    wordSearchByDifficulty.set(row.difficulty, current);
  }

  const minesweeperByDifficulty = new Map<string, { points: number; games: number }>();
  for (const row of minesweeperRows) {
    const current = minesweeperByDifficulty.get(row.difficulty) ?? { points: 0, games: 0 };
    current.points += row.points ?? 0;
    current.games += 1;
    minesweeperByDifficulty.set(row.difficulty, current);
  }

  const slidePuzzleRows2 = await db.select({ difficulty: slidePuzzleGamesTable.difficulty, points: slidePuzzleGamesTable.points })
    .from(slidePuzzleGamesTable).where(range ? and(eq(slidePuzzleGamesTable.status, "completed"), eq(slidePuzzleGamesTable.profileId, profileId), gte(slidePuzzleGamesTable.completedAt, range.start), lt(slidePuzzleGamesTable.completedAt, range.end)) : and(eq(slidePuzzleGamesTable.status, "completed"), eq(slidePuzzleGamesTable.profileId, profileId)));

  const slidePuzzleByDifficulty = new Map<string, { points: number; games: number }>();
  for (const row of slidePuzzleRows2) {
    const current = slidePuzzleByDifficulty.get(row.difficulty) ?? { points: 0, games: 0 };
    current.points += row.points ?? 0;
    current.games += 1;
    slidePuzzleByDifficulty.set(row.difficulty, current);
  }

  const game2048Rows2 = await db.select({ difficulty: game2048GamesTable.difficulty, points: game2048GamesTable.points })
    .from(game2048GamesTable).where(range ? and(eq(game2048GamesTable.status, "completed"), eq(game2048GamesTable.profileId, profileId), gte(game2048GamesTable.completedAt, range.start), lt(game2048GamesTable.completedAt, range.end)) : and(eq(game2048GamesTable.status, "completed"), eq(game2048GamesTable.profileId, profileId)));

  const game2048ByDifficulty = new Map<string, { points: number; games: number }>();
  for (const row of game2048Rows2) {
    const current = game2048ByDifficulty.get(row.difficulty) ?? { points: 0, games: 0 };
    current.points += row.points ?? 0;
    current.games += 1;
    game2048ByDifficulty.set(row.difficulty, current);
  }

  const jumbleRows2 = await db.select({ difficulty: jumbleGamesTable.difficulty, points: jumbleGamesTable.points })
    .from(jumbleGamesTable).where(range ? and(eq(jumbleGamesTable.status, "completed"), eq(jumbleGamesTable.profileId, profileId), gte(jumbleGamesTable.completedAt, range.start), lt(jumbleGamesTable.completedAt, range.end)) : and(eq(jumbleGamesTable.status, "completed"), eq(jumbleGamesTable.profileId, profileId)));

  const jumbleByDifficulty = new Map<string, { points: number; games: number }>();
  for (const row of jumbleRows2) {
    const current = jumbleByDifficulty.get(row.difficulty) ?? { points: 0, games: 0 };
    current.points += row.points ?? 0;
    current.games += 1;
    jumbleByDifficulty.set(row.difficulty, current);
  }

  const snakeRows2 = await db.select({ difficulty: snakeGamesTable.difficulty, points: snakeGamesTable.points })
    .from(snakeGamesTable).where(range ? and(eq(snakeGamesTable.status, "completed"), eq(snakeGamesTable.profileId, profileId), gte(snakeGamesTable.completedAt, range.start), lt(snakeGamesTable.completedAt, range.end)) : and(eq(snakeGamesTable.status, "completed"), eq(snakeGamesTable.profileId, profileId)));

  const snakeByDifficulty = new Map<string, { points: number; games: number }>();
  for (const row of snakeRows2) {
    const current = snakeByDifficulty.get(row.difficulty) ?? { points: 0, games: 0 };
    current.points += row.points ?? 0;
    current.games += 1;
    snakeByDifficulty.set(row.difficulty, current);
  }

  const oddImageRows = await db.select({ level: oddImageGamesTable.level, points: oddImageGamesTable.points })
    .from(oddImageGamesTable).where(range ? and(eq(oddImageGamesTable.status, "completed"), eq(oddImageGamesTable.profileId, profileId), gte(oddImageGamesTable.completedAt, range.start), lt(oddImageGamesTable.completedAt, range.end)) : and(eq(oddImageGamesTable.status, "completed"), eq(oddImageGamesTable.profileId, profileId)));

  const oddImageByLevel = new Map<string, { points: number; games: number }>();
  for (const row of oddImageRows) {
    const current = oddImageByLevel.get(row.level) ?? { points: 0, games: 0 };
    current.points += row.points ?? 0;
    current.games += 1;
    oddImageByLevel.set(row.level, current);
  }

  const memoryOrderRows2 = await db.select({ level: memoryOrderGamesTable.level, points: memoryOrderGamesTable.points })
    .from(memoryOrderGamesTable).where(range ? and(eq(memoryOrderGamesTable.status, "completed"), eq(memoryOrderGamesTable.profileId, profileId), gte(memoryOrderGamesTable.completedAt, range.start), lt(memoryOrderGamesTable.completedAt, range.end)) : and(eq(memoryOrderGamesTable.status, "completed"), eq(memoryOrderGamesTable.profileId, profileId)));

  const memoryOrderByLevel = new Map<string, { points: number; games: number }>();
  for (const row of memoryOrderRows2) {
    const current = memoryOrderByLevel.get(row.level) ?? { points: 0, games: 0 };
    current.points += row.points ?? 0;
    current.games += 1;
    memoryOrderByLevel.set(row.level, current);
  }

  const mahjongRows2 = await db.select({ level: mahjongGamesTable.level, points: mahjongGamesTable.points })
    .from(mahjongGamesTable).where(range ? and(eq(mahjongGamesTable.status, "completed"), eq(mahjongGamesTable.profileId, profileId), gte(mahjongGamesTable.completedAt, range.start), lt(mahjongGamesTable.completedAt, range.end)) : and(eq(mahjongGamesTable.status, "completed"), eq(mahjongGamesTable.profileId, profileId)));

  const mahjongByLevel = new Map<string, { points: number; games: number }>();
  for (const row of mahjongRows2) {
    const current = mahjongByLevel.get(row.level) ?? { points: 0, games: 0 };
    current.points += row.points ?? 0;
    current.games += 1;
    mahjongByLevel.set(row.level, current);
  }

  const quizRows = await db.select({ subject: quizGamesTable.subject, level: quizGamesTable.level, points: quizGamesTable.points })
    .from(quizGamesTable).where(range ? and(eq(quizGamesTable.status, "completed"), eq(quizGamesTable.profileId, profileId), gte(quizGamesTable.completedAt, range.start), lt(quizGamesTable.completedAt, range.end)) : and(eq(quizGamesTable.status, "completed"), eq(quizGamesTable.profileId, profileId)));

  const quizBySubjectLevel = new Map<string, { points: number; games: number }>();
  for (const row of quizRows) {
    const key = `${row.subject}:${row.level}`;
    const current = quizBySubjectLevel.get(key) ?? { points: 0, games: 0 };
    current.points += row.points ?? 0;
    current.games += 1;
    quizBySubjectLevel.set(key, current);
  }

  res.json({
    profileId,
    period,
    sudoku: [3, 4, 6, 9, 16].map(gs => ({
      gridSize: gs,
      points: sudokuByGrid.get(gs)?.points ?? 0,
      games: sudokuByGrid.get(gs)?.games ?? 0,
    })),
    memory: [2, 4, 6, 8].map(gs => ({
      gridSize: gs,
      points: memoryByGrid.get(gs)?.points ?? 0,
      games: memoryByGrid.get(gs)?.games ?? 0,
    })),
    jigsaw: [2, 3, 4, 5].map(gs => ({
      gridSize: gs,
      points: jigsawByGrid.get(gs)?.points ?? 0,
      games: jigsawByGrid.get(gs)?.games ?? 0,
    })),
    wordSearch: (["beginner", "easy", "medium", "hard"] as const).map((difficulty) => ({
      difficulty,
      points: wordSearchByDifficulty.get(difficulty)?.points ?? 0,
      games: wordSearchByDifficulty.get(difficulty)?.games ?? 0,
    })),
    minesweeper: (["beginner", "easy", "medium", "hard"] as const).map((difficulty) => ({
      difficulty,
      points: minesweeperByDifficulty.get(difficulty)?.points ?? 0,
      games: minesweeperByDifficulty.get(difficulty)?.games ?? 0,
    })),
    slidePuzzle: (["2x2", "3x3", "4x4", "5x5"] as const).map((difficulty) => ({
      difficulty,
      points: slidePuzzleByDifficulty.get(difficulty)?.points ?? 0,
      games: slidePuzzleByDifficulty.get(difficulty)?.games ?? 0,
    })),
    game2048: (["3x3", "4x4", "5x5", "6x6"] as const).map((difficulty) => ({
      difficulty,
      points: game2048ByDifficulty.get(difficulty)?.points ?? 0,
      games: game2048ByDifficulty.get(difficulty)?.games ?? 0,
    })),
    jumble: (["easy", "medium", "hard", "expert"] as const).map((difficulty) => ({
      difficulty,
      points: jumbleByDifficulty.get(difficulty)?.points ?? 0,
      games: jumbleByDifficulty.get(difficulty)?.games ?? 0,
    })),
    snake: (["easy", "medium", "hard", "expert"] as const).map((difficulty) => ({
      difficulty,
      points: snakeByDifficulty.get(difficulty)?.points ?? 0,
      games: snakeByDifficulty.get(difficulty)?.games ?? 0,
    })),
    oddImages: (["easy", "medium", "hard", "expert"] as const).map((level) => ({
      level,
      points: oddImageByLevel.get(level)?.points ?? 0,
      games: oddImageByLevel.get(level)?.games ?? 0,
    })),
    memoryOrder: (["easy", "medium", "hard", "expert"] as const).map((level) => ({
      level,
      points: memoryOrderByLevel.get(level)?.points ?? 0,
      games: memoryOrderByLevel.get(level)?.games ?? 0,
    })),
    mahjong: (["easy", "medium", "hard", "expert"] as const).map((level) => ({
      level,
      points: mahjongByLevel.get(level)?.points ?? 0,
      games: mahjongByLevel.get(level)?.games ?? 0,
    })),
    quiz: (["science", "maths", "gk"] as const).flatMap((subject) =>
      (["easy", "medium", "hard", "expert"] as const).map((level) => ({
        subject,
        level,
        points: quizBySubjectLevel.get(`${subject}:${level}`)?.points ?? 0,
        games: quizBySubjectLevel.get(`${subject}:${level}`)?.games ?? 0,
      })),
    ),
  });
});

// ─── GET /tournaments/streak/:profileId ──────────────────────────────────────

router.get("/tournaments/streak/:profileId", async (req, res): Promise<void> => {
  const profileId = parseInt(req.params.profileId, 10);
  if (isNaN(profileId)) { res.status(400).json({ error: "Invalid profileId" }); return; }

  const STREAK_WEEKS = 26;
  const pastPeriods = Array.from({ length: STREAK_WEEKS }, (_, i) => getNthPreviousWeekPeriod(i + 1));

  const badges = await db
    .select({ period: badgesTable.tournamentPeriod, badgeType: badgesTable.badgeType })
    .from(badgesTable)
    .where(and(
      eq(badgesTable.profileId, profileId),
      inArray(badgesTable.tournamentPeriod, pastPeriods),
    ));

  const periodSet = new Set(badges.map(b => b.period));

  let currentStreak = 0;
  let bestStreak = 0;
  let run = 0;
  for (let i = 1; i <= STREAK_WEEKS; i++) {
    const p = getNthPreviousWeekPeriod(i);
    if (periodSet.has(p)) {
      run++;
      if (i === currentStreak + 1 || currentStreak === 0) currentStreak = run;
      bestStreak = Math.max(bestStreak, run);
    } else {
      if (currentStreak === 0) currentStreak = 0;
      run = 0;
    }
  }

  // Recalculate currentStreak properly (consecutive from most recent)
  currentStreak = 0;
  for (let i = 1; i <= STREAK_WEEKS; i++) {
    if (periodSet.has(getNthPreviousWeekPeriod(i))) currentStreak++;
    else break;
  }

  res.json({ profileId, currentStreak, bestStreak, totalTop3Finishes: periodSet.size });
});

export default router;
