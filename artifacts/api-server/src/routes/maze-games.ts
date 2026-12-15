import { Router, type IRouter } from "express";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { db, mazeGamesTable, profilesTable } from "@workspace/db";
import { challengeDateFrom } from "../utils/daily-date";

const router: IRouter = Router();
const DIFFICULTIES = ["easy", "medium", "hard", "expert"] as const;
const SIZES = { easy: 8, medium: 12, hard: 16, expert: 20 } as const;
const BASE_POINTS = { easy: 250, medium: 450, hard: 800, expert: 1600 } as const;
const PAR_SECONDS = { easy: 90, medium: 180, hard: 360, expert: 600 } as const;
const XP_REWARDS = { easy: 1, medium: 2, hard: 3, expert: 4 } as const;
const GEM_REWARDS = { easy: 1, medium: 2, hard: 3, expert: 5 } as const;
type Difficulty = (typeof DIFFICULTIES)[number];

const validDifficulty = (value: unknown): value is Difficulty =>
  typeof value === "string" && DIFFICULTIES.includes(value as Difficulty);

function dailySeed(date: string): number {
  let hash = 2166136261;
  const source = `maze:${date}`;
  for (let i = 0; i < source.length; i++) {
    hash ^= source.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) % 2_147_483_647 || 1;
}

function dailyConfig(date: string) {
  const dateNumber = Number(date.replaceAll("-", ""));
  return { date, difficulty: DIFFICULTIES[dateNumber % DIFFICULTIES.length], seed: dailySeed(date) };
}

function timeFactor(difficulty: Difficulty, elapsedSeconds: number): number {
  const par = PAR_SECONDS[difficulty];
  return elapsedSeconds <= par ? 1 : Math.max(0.5, par / Math.max(1, elapsedSeconds));
}

function scoreFor(
  difficulty: Difficulty,
  elapsedSeconds: number,
  moves: number,
  shortestMoves: number,
  won: boolean,
): number {
  const efficiency = Math.min(1, shortestMoves / Math.max(1, moves));
  const raw = BASE_POINTS[difficulty] * timeFactor(difficulty, elapsedSeconds) * (0.6 + 0.4 * efficiency);
  return Math.max(10, Math.round(raw * (won ? 1 : 0.25)));
}

async function leaderboard(date?: string) {
  const whereClause = date
    ? and(eq(mazeGamesTable.dailyDate, date), eq(mazeGamesTable.status, "completed"), eq(mazeGamesTable.won, 1))
    : and(eq(mazeGamesTable.status, "completed"), eq(mazeGamesTable.won, 1));
  const rows = await db.select({
    profileId: mazeGamesTable.profileId,
    username: profilesTable.username,
    avatar: profilesTable.avatar,
    xp: profilesTable.xp,
    points: mazeGamesTable.points,
    score: mazeGamesTable.score,
    elapsedSeconds: mazeGamesTable.elapsedSeconds,
  }).from(mazeGamesTable)
    .innerJoin(profilesTable, eq(mazeGamesTable.profileId, profilesTable.id))
    .where(whereClause)
    .orderBy(desc(mazeGamesTable.points), asc(mazeGamesTable.elapsedSeconds))
    .limit(200);
  const bestByPlayer = new Map<number, (typeof rows)[number]>();
  for (const row of rows) if (row.profileId && !bestByPlayer.has(row.profileId)) bestByPlayer.set(row.profileId, row);
  return Array.from(bestByPlayer.values()).slice(0, 25).map((row, index) => ({ rank: index + 1, ...row, points: row.points ?? 0 }));
}

router.get("/maze-games/leaderboard", async (_req, res): Promise<void> => {
  res.json(await leaderboard());
});

router.get("/maze-games/stats/:profileId", async (req, res): Promise<void> => {
  const profileId = Number.parseInt(req.params.profileId, 10);
  if (!Number.isInteger(profileId) || profileId <= 0) { res.status(400).json({ error: "Invalid profile id." }); return; }
  const rows = await db.select({
    difficulty: mazeGamesTable.difficulty,
    moves: mazeGamesTable.moves,
    elapsedSeconds: mazeGamesTable.elapsedSeconds,
    score: mazeGamesTable.score,
    won: mazeGamesTable.won,
  }).from(mazeGamesTable).where(and(eq(mazeGamesTable.profileId, profileId), eq(mazeGamesTable.status, "completed")));
  const bestTimes: Partial<Record<Difficulty, number>> = {};
  const bestMoves: Partial<Record<Difficulty, number>> = {};
  for (const row of rows) {
    if (!validDifficulty(row.difficulty)) continue;
    bestMoves[row.difficulty] = Math.min(bestMoves[row.difficulty] ?? Infinity, row.moves);
    if (row.won === 1) bestTimes[row.difficulty] = Math.min(bestTimes[row.difficulty] ?? Infinity, row.elapsedSeconds);
  }
  res.json({
    totalGames: rows.length,
    wins: rows.filter((row) => row.won === 1).length,
    bestScore: rows.reduce((best, row) => Math.max(best, row.score), 0),
    bestTimes,
    bestMoves,
  });
});

router.get("/maze-daily-challenge", (req, res): void => {
  const parsedDate = req.query.date === undefined ? undefined : challengeDateFrom(req.query.date);
  if (parsedDate === null) { res.status(400).json({ error: "Invalid or future challenge date." }); return; }
  res.json(dailyConfig(parsedDate ?? new Date().toISOString().slice(0, 10)));
});

router.get("/maze-daily-challenge/status/:profileId", async (req, res): Promise<void> => {
  const profileId = Number.parseInt(req.params.profileId, 10);
  const parsedDate = req.query.date === undefined ? undefined : challengeDateFrom(req.query.date);
  if (!Number.isInteger(profileId) || profileId <= 0 || parsedDate === null) {
    res.status(400).json({ error: "Invalid profile id or challenge date." }); return;
  }
  const date = parsedDate ?? new Date().toISOString().slice(0, 10);
  const rows = await db.select({ points: mazeGamesTable.points, won: mazeGamesTable.won })
    .from(mazeGamesTable)
    .where(and(eq(mazeGamesTable.profileId, profileId), eq(mazeGamesTable.dailyDate, date), eq(mazeGamesTable.status, "completed")));
  const wins = rows.filter((row) => row.won === 1);
  res.json({
    date,
    completed: wins.length > 0,
    attempts: rows.length,
    bestPoints: wins.reduce<number | null>((best, row) => row.points == null ? best : Math.max(best ?? 0, row.points), null),
  });
});

router.get("/maze-daily-challenge/leaderboard", async (req, res): Promise<void> => {
  const parsedDate = req.query.date === undefined ? undefined : challengeDateFrom(req.query.date);
  if (parsedDate === null) { res.status(400).json({ error: "Invalid or future challenge date." }); return; }
  const date = parsedDate ?? new Date().toISOString().slice(0, 10);
  res.json({ date, entries: await leaderboard(date) });
});

router.post("/maze-games", async (req, res): Promise<void> => {
  const body = req.body as { profileId?: unknown; difficulty?: unknown; seed?: unknown; dailyDate?: unknown };
  const parsedDate = body.dailyDate === undefined ? undefined : challengeDateFrom(body.dailyDate);
  if (parsedDate === null) { res.status(400).json({ error: "Daily challenge date is invalid or in the future." }); return; }
  if (!validDifficulty(body.difficulty)) { res.status(400).json({ error: "difficulty must be easy, medium, hard, or expert." }); return; }
  if (body.profileId != null && (!Number.isInteger(body.profileId) || Number(body.profileId) <= 0)) {
    res.status(400).json({ error: "profileId must be a positive integer." }); return;
  }
  const date = parsedDate ?? null;
  const config = date ? dailyConfig(date) : null;
  const seed = Number.isInteger(body.seed) && Number(body.seed) > 0
    ? Math.min(2_147_483_647, Number(body.seed))
    : Math.floor(Math.random() * 2_147_483_646) + 1;
  if (config && (body.difficulty !== config.difficulty || seed !== config.seed)) {
    res.status(400).json({ error: "Daily challenge settings do not match the shared maze." }); return;
  }
  const [game] = await db.insert(mazeGamesTable).values({
    profileId: typeof body.profileId === "number" ? body.profileId : null,
    difficulty: body.difficulty,
    size: SIZES[body.difficulty],
    seed,
    dailyDate: date,
  }).returning();
  res.status(201).json({ id: game.id, seed, size: game.size, createdAt: game.createdAt.toISOString() });
});

router.post("/maze-games/:id/complete", async (req, res): Promise<void> => {
  const id = Number.parseInt(req.params.id, 10);
  const body = req.body as { elapsedSeconds?: unknown; moves?: unknown; shortestMoves?: unknown; score?: unknown; won?: unknown };
  if (!Number.isInteger(id) || id <= 0) { res.status(400).json({ error: "Invalid game id." }); return; }
  if (typeof body.elapsedSeconds !== "number" || !Number.isFinite(body.elapsedSeconds) || body.elapsedSeconds < 0 ||
      typeof body.moves !== "number" || !Number.isFinite(body.moves) || body.moves < 0 ||
      typeof body.shortestMoves !== "number" || !Number.isFinite(body.shortestMoves) || body.shortestMoves < 1 ||
      typeof body.score !== "number" || !Number.isFinite(body.score) || body.score < 0 ||
      typeof body.won !== "boolean") {
    res.status(400).json({ error: "elapsedSeconds, moves, shortestMoves, score, and won must be valid." }); return;
  }
  const [existing] = await db.select().from(mazeGamesTable).where(eq(mazeGamesTable.id, id));
  if (!existing) { res.status(404).json({ error: "Game not found." }); return; }
  if (existing.status === "completed") {
    res.json({ points: existing.points ?? 0, xpEarned: existing.xpEarned ?? 0, gemsEarned: existing.gemsEarned ?? 0, elapsedSeconds: existing.elapsedSeconds, moves: existing.moves, score: existing.score, won: existing.won === 1, isPersonalBest: false });
    return;
  }
  const difficulty = validDifficulty(existing.difficulty) ? existing.difficulty : "medium";
  const elapsedSeconds = Math.min(86400, Math.floor(body.elapsedSeconds));
  const moves = Math.min(existing.size * existing.size * 20, Math.floor(body.moves));
  const shortestMoves = Math.min(existing.size * existing.size, Math.floor(body.shortestMoves));
  const score = Math.min(1_000_000_000, Math.floor(body.score));
  const won = body.won;
  const points = scoreFor(difficulty, elapsedSeconds, moves, shortestMoves, won);
  const rewardFactor = Math.min(1.5, Math.max(0.5, timeFactor(difficulty, elapsedSeconds) * (0.6 + 0.4 * Math.min(1, shortestMoves / Math.max(1, moves)))));
  const xpEarned = existing.profileId && won ? Math.max(1, Math.round(XP_REWARDS[difficulty] * rewardFactor)) : 0;
  const gemsEarned = existing.profileId && won ? Math.max(1, Math.round(GEM_REWARDS[difficulty] * rewardFactor)) : 0;
  const [best] = existing.profileId
    ? await db.select({ score: mazeGamesTable.score }).from(mazeGamesTable)
      .where(and(eq(mazeGamesTable.profileId, existing.profileId), eq(mazeGamesTable.status, "completed"), eq(mazeGamesTable.difficulty, difficulty)))
      .orderBy(desc(mazeGamesTable.score)).limit(1)
    : [];
  const completed = await db.transaction(async (tx) => {
    const [row] = await tx.update(mazeGamesTable).set({
      status: "completed",
      won: won ? 1 : 0,
      moves,
      elapsedSeconds,
      score,
      points,
      xpEarned,
      gemsEarned,
      completedAt: new Date(),
    }).where(and(eq(mazeGamesTable.id, id), eq(mazeGamesTable.status, "active"))).returning();
    if (!row) return null;
    if (existing.profileId && (xpEarned || gemsEarned)) {
      await tx.update(profilesTable).set({ gems: sql`gems + ${gemsEarned}`, xp: sql`xp + ${xpEarned}` })
        .where(eq(profilesTable.id, existing.profileId));
    }
    return row;
  });
  if (!completed) { res.status(409).json({ error: "Game already completed." }); return; }
  res.json({ points, xpEarned, gemsEarned, elapsedSeconds, moves, score, won, isPersonalBest: !best || score > best.score });
});

export default router;
