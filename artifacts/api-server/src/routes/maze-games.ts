import { Router, type IRouter } from "express";
import { randomBytes, randomInt } from "node:crypto";
import { and, asc, count, desc, eq, gte, isNotNull, lt, or, sql, sum } from "drizzle-orm";
import { db, mazeGamesTable, mazeChallengesTable, profilesTable } from "@workspace/db";
import { challengeDateFrom } from "../utils/daily-date";
import { CHALLENGE_ACTIVE_TTL_MS, CHALLENGE_INVITATION_TTL_MS, expireChallengeIfDue, expireChallengesForProfile, isChallengeRecordHidden } from "../utils/challenge-lifecycle";
import { scoreLevel, speedBonus, moveRatioBonus } from "@workspace/api-zod/level-points";

const router: IRouter = Router();
const DIFFICULTIES = ["easy", "medium", "hard", "expert"] as const;
const SIZES = { easy: 8, medium: 10, hard: 12, expert: 16 } as const;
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
  const par = PAR_SECONDS[difficulty];
  return scoreLevel({
    game: "maze",
    level: difficulty,
    parSeconds: par,
    timeBonus: speedBonus(par, elapsedSeconds),
    moveBonus: moveRatioBonus(shortestMoves, moves),
    won,
  });
}

async function formatChallenge(id: number) {
  const [challenge] = await db.select().from(mazeChallengesTable).where(eq(mazeChallengesTable.id, id));
  if (!challenge) return null;
  const [challenger, challenged, challengerGame, challengedGame] = await Promise.all([
    db.select({ username: profilesTable.username, avatar: profilesTable.avatar, xp: profilesTable.xp }).from(profilesTable).where(eq(profilesTable.id, challenge.challengerId)).then((rows) => rows[0]),
    challenge.challengedId ? db.select({ username: profilesTable.username, avatar: profilesTable.avatar, xp: profilesTable.xp }).from(profilesTable).where(eq(profilesTable.id, challenge.challengedId)).then((rows) => rows[0]) : Promise.resolve(undefined),
    challenge.challengerGameId ? db.select({ points: mazeGamesTable.points, score: mazeGamesTable.score, moves: mazeGamesTable.moves, elapsedSeconds: mazeGamesTable.elapsedSeconds, won: mazeGamesTable.won }).from(mazeGamesTable).where(eq(mazeGamesTable.id, challenge.challengerGameId)).then((rows) => rows[0]) : Promise.resolve(undefined),
    challenge.challengedGameId ? db.select({ points: mazeGamesTable.points, score: mazeGamesTable.score, moves: mazeGamesTable.moves, elapsedSeconds: mazeGamesTable.elapsedSeconds, won: mazeGamesTable.won }).from(mazeGamesTable).where(eq(mazeGamesTable.id, challenge.challengedGameId)).then((rows) => rows[0]) : Promise.resolve(undefined),
  ]);
  return {
    ...challenge,
    challengerUsername: challenger?.username ?? "Player",
    challengerAvatar: challenger?.avatar ?? null,
    challengerXp: challenger?.xp ?? 0,
    challengedUsername: challenged?.username ?? "Open Challenge",
    challengedAvatar: challenged?.avatar ?? null,
    challengedXp: challenged?.xp ?? 0,
    challengerPoints: challengerGame?.points ?? null,
    challengedPoints: challengedGame?.points ?? null,
    challengerScore: challengerGame?.score ?? null,
    challengedScore: challengedGame?.score ?? null,
    challengerMoves: challengerGame?.moves ?? null,
    challengedMoves: challengedGame?.moves ?? null,
    challengerWon: challengerGame ? challengerGame.won === 1 : null,
    challengedWon: challengedGame ? challengedGame.won === 1 : null,
    challengerElapsedSeconds: challengerGame?.elapsedSeconds ?? null,
    challengedElapsedSeconds: challengedGame?.elapsedSeconds ?? null,
  };
}

async function resolveChallenge(gameId: number): Promise<void> {
  const [challenge] = await db.select().from(mazeChallengesTable).where(or(
    eq(mazeChallengesTable.challengerGameId, gameId),
    eq(mazeChallengesTable.challengedGameId, gameId),
  ));
  if (!challenge || challenge.status !== "accepted" || !challenge.challengerGameId || !challenge.challengedGameId) return;
  const [challengerGame, challengedGame] = await Promise.all([
    db.select().from(mazeGamesTable).where(eq(mazeGamesTable.id, challenge.challengerGameId)).then((rows) => rows[0]),
    db.select().from(mazeGamesTable).where(eq(mazeGamesTable.id, challenge.challengedGameId!)).then((rows) => rows[0]),
  ]);
  if (challengerGame?.status !== "completed" || challengedGame?.status !== "completed") return;
  const challengerPoints = challengerGame.points ?? 0;
  const challengedPoints = challengedGame.points ?? 0;
  const winnerId = challengerPoints === challengedPoints ? null : challengerPoints > challengedPoints ? challenge.challengerId : challenge.challengedId;
  await db.transaction(async (tx) => {
    const [updated] = await tx.update(mazeChallengesTable).set({ status: "completed", winnerId })
      .where(and(eq(mazeChallengesTable.id, challenge.id), eq(mazeChallengesTable.status, "accepted")))
      .returning({ id: mazeChallengesTable.id });
    if (!updated) return;
    if (winnerId) await tx.update(profilesTable).set({ gems: sql`gems + 10` }).where(eq(profilesTable.id, winnerId));
    else {
      await tx.update(profilesTable).set({ gems: sql`gems + 2` }).where(eq(profilesTable.id, challenge.challengerId));
      if (challenge.challengedId) await tx.update(profilesTable).set({ gems: sql`gems + 2` }).where(eq(profilesTable.id, challenge.challengedId));
    }
  });
}

router.post("/maze-challenges", async (req, res): Promise<void> => {
  const body = req.body as { challengerId?: unknown; challengedId?: unknown; difficulty?: unknown };
  const challengerId = Number(body.challengerId);
  const challengedId = body.challengedId == null ? null : Number(body.challengedId);
  const difficulty = body.difficulty;
  if (!Number.isInteger(challengerId) || challengerId <= 0 ||
      (challengedId !== null && (!Number.isInteger(challengedId) || challengedId <= 0 || challengedId === challengerId)) ||
      !validDifficulty(difficulty)) {
    res.status(400).json({ error: "Choose another player and a valid difficulty." });
    return;
  }
  const [challenger] = await db.select({ id: profilesTable.id }).from(profilesTable).where(eq(profilesTable.id, challengerId));
  const [challenged] = challengedId === null ? [] : await db.select({ id: profilesTable.id }).from(profilesTable).where(eq(profilesTable.id, challengedId));
  if (!challenger || (challengedId !== null && !challenged)) {
    res.status(404).json({ error: "Player not found." });
    return;
  }
  const seed = randomInt(1, 2_147_483_647);
  const created = await db.transaction(async (tx) => {
    const [challenge] = await tx.insert(mazeChallengesTable).values({
      challengerId, challengedId, shareToken: randomBytes(16).toString("hex"),
      difficulty, size: SIZES[difficulty], seed,
      expiresAt: new Date(Date.now() + CHALLENGE_INVITATION_TTL_MS),
    }).returning({ id: mazeChallengesTable.id });
    const [game] = await tx.insert(mazeGamesTable).values({
      profileId: challengerId, difficulty, size: SIZES[difficulty],
      seed, challengeId: challenge.id, status: "active",
    }).returning({ id: mazeGamesTable.id });
    await tx.update(mazeChallengesTable).set({ challengerGameId: game.id }).where(eq(mazeChallengesTable.id, challenge.id));
    return { challengeId: challenge.id, gameId: game.id };
  });
  res.status(201).json({ ...(await formatChallenge(created.challengeId)), gameId: created.gameId });
});

router.get("/maze-challenges/for/:profileId", async (req, res): Promise<void> => {
  const profileId = Number.parseInt(req.params.profileId, 10);
  if (!Number.isInteger(profileId) || profileId <= 0) { res.status(400).json({ error: "Invalid profile id." }); return; }
  await expireChallengesForProfile(mazeChallengesTable, profileId);
  const rows = await db.select({ id: mazeChallengesTable.id }).from(mazeChallengesTable)
    .where(or(eq(mazeChallengesTable.challengerId, profileId), eq(mazeChallengesTable.challengedId, profileId)))
    .orderBy(desc(mazeChallengesTable.createdAt)).limit(50);
  const details = (await Promise.all(rows.map(({ id }) => formatChallenge(id))))
    .filter((detail): detail is NonNullable<typeof detail> => !!detail && !isChallengeRecordHidden(detail));
  res.json(details);
});

router.get("/maze-challenges/:id", async (req, res): Promise<void> => {
  const id = Number.parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id <= 0) { res.status(400).json({ error: "Invalid challenge id." }); return; }
  const [challenge] = await db.select().from(mazeChallengesTable).where(eq(mazeChallengesTable.id, id));
  if (!challenge) { res.status(404).json({ error: "Challenge not found." }); return; }
  if (await expireChallengeIfDue(mazeChallengesTable, challenge)) {
    const [updated] = await db.select().from(mazeChallengesTable).where(eq(mazeChallengesTable.id, id));
    if (isChallengeRecordHidden(updated ?? { ...challenge, status: "expired" })) {
      res.status(410).json({ error: "This challenge has expired." });
      return;
    }
  }
  res.json(await formatChallenge(id));
});

router.patch("/maze-challenges/:id/respond", async (req, res): Promise<void> => {
  const id = Number.parseInt(req.params.id, 10);
  const body = req.body as { profileId?: unknown; action?: unknown };
  const profileId = Number(body.profileId);
  if (!Number.isInteger(id) || id <= 0 || !Number.isInteger(profileId) || profileId <= 0 ||
      !["accept", "decline"].includes(String(body.action))) {
    res.status(400).json({ error: "Invalid challenge response." });
    return;
  }
  const [challenge] = await db.select().from(mazeChallengesTable).where(eq(mazeChallengesTable.id, id));
  if (!challenge) { res.status(404).json({ error: "Challenge not found." }); return; }
  if (challenge.challengerId === profileId) { res.status(403).json({ error: "You cannot accept your own challenge." }); return; }
  if (challenge.challengedId !== null && challenge.challengedId !== profileId) {
    res.status(403).json({ error: "This challenge was sent to another player." });
    return;
  }
  if (await expireChallengeIfDue(mazeChallengesTable, challenge)) {
    res.status(410).json({ error: "This challenge has expired." });
    return;
  }
  if (challenge.status !== "pending") { res.status(409).json({ error: "This challenge is no longer waiting for a response." }); return; }
  if (body.action === "decline") {
    await db.update(mazeChallengesTable).set({ status: "declined", challengedId: profileId }).where(eq(mazeChallengesTable.id, id));
    res.json(await formatChallenge(id));
    return;
  }
  const [game] = await db.transaction(async (tx) => {
    const [created] = await tx.insert(mazeGamesTable).values({
      profileId, difficulty: challenge.difficulty, size: challenge.size, seed: challenge.seed,
      challengeId: challenge.id, status: "active",
    }).returning();
    await tx.update(mazeChallengesTable).set({
      status: "accepted", challengedId: profileId, challengedGameId: created.id,
      expiresAt: new Date(challenge.createdAt.getTime() + CHALLENGE_ACTIVE_TTL_MS),
    }).where(eq(mazeChallengesTable.id, id));
    return [created];
  });
  res.json({ ...(await formatChallenge(id)), gameId: game.id });
});

router.get("/maze-challenges/invite/:token", async (req, res): Promise<void> => {
  const token = String(req.params.token ?? "").slice(0, 80);
  const [challenge] = await db.select({ id: mazeChallengesTable.id }).from(mazeChallengesTable)
    .where(eq(mazeChallengesTable.shareToken, token));
  if (!challenge) { res.status(404).json({ error: "This challenge link is no longer available." }); return; }
  const detail = await formatChallenge(challenge.id);
  if (detail && await expireChallengeIfDue(mazeChallengesTable, detail)) detail.status = "expired";
  if (detail && isChallengeRecordHidden(detail)) { res.status(410).json({ error: "This challenge link has expired." }); return; }
  res.json(detail);
});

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
    .innerJoin(profilesTable, and(eq(mazeGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
    .where(whereClause)
    .orderBy(desc(mazeGamesTable.points), asc(mazeGamesTable.elapsedSeconds))
    .limit(200);
  const bestByPlayer = new Map<number, (typeof rows)[number]>();
  for (const row of rows) if (row.profileId && !bestByPlayer.has(row.profileId)) bestByPlayer.set(row.profileId, row);
  return Array.from(bestByPlayer.values()).slice(0, 25).map((row, index) => ({ rank: index + 1, ...row, points: row.points ?? 0 }));
}

router.get("/maze-games/leaderboard", async (_req, res): Promise<void> => {
  const rows = await db.select({
    profileId: mazeGamesTable.profileId,
    username: profilesTable.username,
    avatar: profilesTable.avatar,
    xp: profilesTable.xp,
    totalPoints: sum(mazeGamesTable.points),
    gamesPlayed: count(),
  }).from(mazeGamesTable)
    .innerJoin(profilesTable, and(eq(mazeGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
    .where(and(eq(mazeGamesTable.status, "completed"), isNotNull(mazeGamesTable.profileId)))
    .groupBy(mazeGamesTable.profileId, profilesTable.username, profilesTable.avatar, profilesTable.xp)
    .orderBy(desc(sum(mazeGamesTable.points))).limit(100);
  res.json(rows.map((row, index) => ({
    rank: index + 1, profileId: row.profileId, username: row.username, avatar: row.avatar ?? null,
    xp: row.xp ?? 0, totalPoints: Number(row.totalPoints ?? 0), gamesPlayed: Number(row.gamesPlayed ?? 0),
  })));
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

router.get("/maze-daily-challenge/history/:profileId", async (req, res): Promise<void> => {
  const profileId = Number.parseInt(req.params.profileId, 10);
  const month = typeof req.query.month === "string" ? req.query.month : new Date().toISOString().slice(0, 7);
  if (!Number.isInteger(profileId) || profileId <= 0) { res.status(400).json({ error: "Invalid profile id." }); return; }
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) { res.status(400).json({ error: "Invalid month. Use YYYY-MM format." }); return; }
  const [year, monthNumber] = month.split("-").map(Number);
  const monthEnd = `${monthNumber === 12 ? year + 1 : year}-${String(monthNumber === 12 ? 1 : monthNumber + 1).padStart(2, "0")}-01`;
  const rows = await db.select({ date: mazeGamesTable.dailyDate }).from(mazeGamesTable).where(and(
    eq(mazeGamesTable.profileId, profileId), eq(mazeGamesTable.status, "completed"),
    gte(mazeGamesTable.dailyDate, `${month}-01`), lt(mazeGamesTable.dailyDate, monthEnd),
  ));
  res.json({ month, completedDates: [...new Set(rows.map(({ date }) => date).filter((date): date is string => !!date))] });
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
  await resolveChallenge(completed.id);
  res.json({ points, xpEarned, gemsEarned, elapsedSeconds, moves, score, won, isPersonalBest: !best || score > best.score });
});

export default router;
