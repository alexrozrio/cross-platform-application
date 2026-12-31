import { Router, type IRouter } from "express";
import { randomBytes, randomInt } from "node:crypto";
import { and, asc, count, desc, eq, gte, isNotNull, lt, or, sql, sum } from "drizzle-orm";
import { db, ballRollGamesTable, ballRollChallengesTable, profilesTable } from "@workspace/db";
import { CHALLENGE_ACTIVE_TTL_MS, CHALLENGE_INVITATION_TTL_MS, expireChallengeIfDue, expireChallengesForProfile, isChallengeRecordHidden } from "../utils/challenge-lifecycle";
import { challengeDateFrom } from "../utils/daily-date";
import { scoreLevel, speedBonus, moveRatioBonus } from "@workspace/api-zod/level-points";

const router: IRouter = Router();
const DIFFICULTIES = ["easy", "medium", "hard", "expert"] as const;
const SIZES = { easy: 4, medium: 6, hard: 8, expert: 10 } as const;
const PAR_SECONDS = { easy: 60, medium: 120, hard: 240, expert: 420 } as const;
const XP_REWARDS = { easy: 1, medium: 2, hard: 3, expert: 4 } as const;
const GEM_REWARDS = { easy: 1, medium: 2, hard: 3, expert: 5 } as const;
type Difficulty = (typeof DIFFICULTIES)[number];

const todayUtc = () => new Date().toISOString().slice(0, 10);
const validDifficulty = (value: unknown): value is Difficulty =>
  typeof value === "string" && DIFFICULTIES.includes(value as Difficulty);

function dailyConfig(date: string) {
  const dateSeed = Number(date.replaceAll("-", ""));
  return { date, difficulty: DIFFICULTIES[dateSeed % DIFFICULTIES.length], seed: dateSeed };
}

async function formatChallenge(id: number) {
  const [challenge] = await db.select().from(ballRollChallengesTable).where(eq(ballRollChallengesTable.id, id));
  if (!challenge) return null;
  const [challenger, challenged, challengerGame, challengedGame] = await Promise.all([
    db.select({ username: profilesTable.username, avatar: profilesTable.avatar, xp: profilesTable.xp }).from(profilesTable).where(eq(profilesTable.id, challenge.challengerId)).then((rows) => rows[0]),
    challenge.challengedId ? db.select({ username: profilesTable.username, avatar: profilesTable.avatar, xp: profilesTable.xp }).from(profilesTable).where(eq(profilesTable.id, challenge.challengedId)).then((rows) => rows[0]) : Promise.resolve(undefined),
    challenge.challengerGameId ? db.select({ points: ballRollGamesTable.points, score: ballRollGamesTable.score, moves: ballRollGamesTable.moves, elapsedSeconds: ballRollGamesTable.elapsedSeconds, won: ballRollGamesTable.won }).from(ballRollGamesTable).where(eq(ballRollGamesTable.id, challenge.challengerGameId)).then((rows) => rows[0]) : Promise.resolve(undefined),
    challenge.challengedGameId ? db.select({ points: ballRollGamesTable.points, score: ballRollGamesTable.score, moves: ballRollGamesTable.moves, elapsedSeconds: ballRollGamesTable.elapsedSeconds, won: ballRollGamesTable.won }).from(ballRollGamesTable).where(eq(ballRollGamesTable.id, challenge.challengedGameId)).then((rows) => rows[0]) : Promise.resolve(undefined),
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
  const [challenge] = await db.select().from(ballRollChallengesTable).where(or(
    eq(ballRollChallengesTable.challengerGameId, gameId),
    eq(ballRollChallengesTable.challengedGameId, gameId),
  ));
  if (!challenge || challenge.status !== "accepted" || !challenge.challengerGameId || !challenge.challengedGameId) return;
  const [challengerGame, challengedGame] = await Promise.all([
    db.select().from(ballRollGamesTable).where(eq(ballRollGamesTable.id, challenge.challengerGameId)).then((rows) => rows[0]),
    db.select().from(ballRollGamesTable).where(eq(ballRollGamesTable.id, challenge.challengedGameId!)).then((rows) => rows[0]),
  ]);
  if (challengerGame?.status !== "completed" || challengedGame?.status !== "completed") return;
  const challengerPoints = challengerGame.points ?? 0;
  const challengedPoints = challengedGame.points ?? 0;
  const winnerId = challengerPoints === challengedPoints ? null : challengerPoints > challengedPoints ? challenge.challengerId : challenge.challengedId;
  await db.transaction(async (tx) => {
    const [updated] = await tx.update(ballRollChallengesTable).set({ status: "completed", winnerId })
      .where(and(eq(ballRollChallengesTable.id, challenge.id), eq(ballRollChallengesTable.status, "accepted")))
      .returning({ id: ballRollChallengesTable.id });
    if (!updated) return;
    if (winnerId) await tx.update(profilesTable).set({ gems: sql`gems + 10` }).where(eq(profilesTable.id, winnerId));
    else {
      await tx.update(profilesTable).set({ gems: sql`gems + 2` }).where(eq(profilesTable.id, challenge.challengerId));
      if (challenge.challengedId) await tx.update(profilesTable).set({ gems: sql`gems + 2` }).where(eq(profilesTable.id, challenge.challengedId));
    }
  });
}

router.post("/ball-roll-challenges", async (req, res): Promise<void> => {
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
    const [challenge] = await tx.insert(ballRollChallengesTable).values({
      challengerId, challengedId, shareToken: randomBytes(16).toString("hex"),
      difficulty, cells: SIZES[difficulty] ** 2, seed,
      expiresAt: new Date(Date.now() + CHALLENGE_INVITATION_TTL_MS),
    }).returning({ id: ballRollChallengesTable.id });
    const [game] = await tx.insert(ballRollGamesTable).values({
      profileId: challengerId, difficulty, cells: SIZES[difficulty] ** 2,
      seed, challengeId: challenge.id, status: "active",
    }).returning({ id: ballRollGamesTable.id });
    await tx.update(ballRollChallengesTable).set({ challengerGameId: game.id }).where(eq(ballRollChallengesTable.id, challenge.id));
    return { challengeId: challenge.id, gameId: game.id };
  });
  res.status(201).json({ ...(await formatChallenge(created.challengeId)), gameId: created.gameId });
});

router.get("/ball-roll-challenges/for/:profileId", async (req, res): Promise<void> => {
  const profileId = Number.parseInt(req.params.profileId, 10);
  if (!Number.isInteger(profileId) || profileId <= 0) { res.status(400).json({ error: "Invalid profile id." }); return; }
  await expireChallengesForProfile(ballRollChallengesTable, profileId);
  const rows = await db.select({ id: ballRollChallengesTable.id }).from(ballRollChallengesTable)
    .where(or(eq(ballRollChallengesTable.challengerId, profileId), eq(ballRollChallengesTable.challengedId, profileId)))
    .orderBy(desc(ballRollChallengesTable.createdAt)).limit(50);
  const details = (await Promise.all(rows.map(({ id }) => formatChallenge(id))))
    .filter((detail): detail is NonNullable<typeof detail> => !!detail && !isChallengeRecordHidden(detail));
  res.json(details);
});

router.get("/ball-roll-challenges/:id", async (req, res): Promise<void> => {
  const id = Number.parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id <= 0) { res.status(400).json({ error: "Invalid challenge id." }); return; }
  const [challenge] = await db.select().from(ballRollChallengesTable).where(eq(ballRollChallengesTable.id, id));
  if (!challenge) { res.status(404).json({ error: "Challenge not found." }); return; }
  if (await expireChallengeIfDue(ballRollChallengesTable, challenge)) {
    const [updated] = await db.select().from(ballRollChallengesTable).where(eq(ballRollChallengesTable.id, id));
    if (isChallengeRecordHidden(updated ?? { ...challenge, status: "expired" })) {
      res.status(410).json({ error: "This challenge has expired." });
      return;
    }
  }
  res.json(await formatChallenge(id));
});

router.patch("/ball-roll-challenges/:id/respond", async (req, res): Promise<void> => {
  const id = Number.parseInt(req.params.id, 10);
  const body = req.body as { profileId?: unknown; action?: unknown };
  const profileId = Number(body.profileId);
  if (!Number.isInteger(id) || id <= 0 || !Number.isInteger(profileId) || profileId <= 0 ||
      !["accept", "decline"].includes(String(body.action))) {
    res.status(400).json({ error: "Invalid challenge response." });
    return;
  }
  const [challenge] = await db.select().from(ballRollChallengesTable).where(eq(ballRollChallengesTable.id, id));
  if (!challenge) { res.status(404).json({ error: "Challenge not found." }); return; }
  if (challenge.challengerId === profileId) { res.status(403).json({ error: "You cannot accept your own challenge." }); return; }
  if (challenge.challengedId !== null && challenge.challengedId !== profileId) {
    res.status(403).json({ error: "This challenge was sent to another player." });
    return;
  }
  if (await expireChallengeIfDue(ballRollChallengesTable, challenge)) {
    res.status(410).json({ error: "This challenge has expired." });
    return;
  }
  if (challenge.status !== "pending") { res.status(409).json({ error: "This challenge is no longer waiting for a response." }); return; }
  if (body.action === "decline") {
    await db.update(ballRollChallengesTable).set({ status: "declined", challengedId: profileId }).where(eq(ballRollChallengesTable.id, id));
    res.json(await formatChallenge(id));
    return;
  }
  const [game] = await db.transaction(async (tx) => {
    const [created] = await tx.insert(ballRollGamesTable).values({
      profileId, difficulty: challenge.difficulty, cells: challenge.cells, seed: challenge.seed,
      challengeId: challenge.id, status: "active",
    }).returning();
    await tx.update(ballRollChallengesTable).set({
      status: "accepted", challengedId: profileId, challengedGameId: created.id,
      expiresAt: new Date(challenge.createdAt.getTime() + CHALLENGE_ACTIVE_TTL_MS),
    }).where(eq(ballRollChallengesTable.id, id));
    return [created];
  });
  res.json({ ...(await formatChallenge(id)), gameId: game.id });
});

router.get("/ball-roll-games/leaderboard", async (_req, res): Promise<void> => {
  const rows = await db.select({
    profileId: ballRollGamesTable.profileId,
    username: profilesTable.username,
    avatar: profilesTable.avatar,
    xp: profilesTable.xp,
    totalPoints: sum(ballRollGamesTable.points),
    gamesPlayed: count(),
  }).from(ballRollGamesTable)
    .innerJoin(profilesTable, and(eq(ballRollGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
    .where(and(eq(ballRollGamesTable.status, "completed"), isNotNull(ballRollGamesTable.profileId)))
    .groupBy(ballRollGamesTable.profileId, profilesTable.username, profilesTable.avatar, profilesTable.xp)
    .orderBy(desc(sum(ballRollGamesTable.points))).limit(100);
  res.json(rows.map((row, index) => ({
    rank: index + 1, profileId: row.profileId, username: row.username, avatar: row.avatar ?? null,
    xp: row.xp ?? 0, totalPoints: Number(row.totalPoints ?? 0), gamesPlayed: Number(row.gamesPlayed ?? 0),
  })));
});

router.get("/ball-roll-daily-challenge", (req, res): void => {
  const parsedDate = challengeDateFrom(req.query.date);
  if (parsedDate === null) { res.status(400).json({ error: "Invalid challenge date." }); return; }
  res.json(dailyConfig(parsedDate ?? todayUtc()));
});

router.get("/ball-roll-daily-challenge/status/:profileId", async (req, res): Promise<void> => {
  const parsedDate = challengeDateFrom(req.query.date);
  const profileId = Number.parseInt(req.params.profileId, 10);
  if (parsedDate === null) { res.status(400).json({ error: "Invalid challenge date." }); return; }
  if (!Number.isInteger(profileId) || profileId <= 0) { res.status(400).json({ error: "Invalid profile id." }); return; }
  const date = parsedDate ?? todayUtc();
  const games = await db.select({ points: ballRollGamesTable.points })
    .from(ballRollGamesTable).where(and(
      eq(ballRollGamesTable.profileId, profileId), eq(ballRollGamesTable.dailyDate, date),
      eq(ballRollGamesTable.status, "completed"),
    ));
  const best = games.reduce<number | null>((value, game) => Math.max(value ?? 0, game.points ?? 0), null);
  res.json({ date, completed: games.length > 0, attempts: games.length, bestPoints: best });
});

router.get("/ball-roll-daily-challenge/history/:profileId", async (req, res): Promise<void> => {
  const profileId = Number.parseInt(req.params.profileId, 10);
  const month = typeof req.query.month === "string" ? req.query.month : todayUtc().slice(0, 7);
  if (!Number.isInteger(profileId) || profileId <= 0) { res.status(400).json({ error: "Invalid profile id." }); return; }
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) { res.status(400).json({ error: "Invalid month. Use YYYY-MM format." }); return; }
  const [year, monthNumber] = month.split("-").map(Number);
  const monthEnd = `${monthNumber === 12 ? year + 1 : year}-${String(monthNumber === 12 ? 1 : monthNumber + 1).padStart(2, "0")}-01`;
  const rows = await db.select({ date: ballRollGamesTable.dailyDate }).from(ballRollGamesTable).where(and(
    eq(ballRollGamesTable.profileId, profileId), eq(ballRollGamesTable.status, "completed"),
    gte(ballRollGamesTable.dailyDate, `${month}-01`), lt(ballRollGamesTable.dailyDate, monthEnd),
  ));
  res.json({ month, completedDates: [...new Set(rows.map(({ date }) => date).filter((date): date is string => !!date))] });
});

router.get("/ball-roll-daily-challenge/leaderboard", async (req, res): Promise<void> => {
  const parsedDate = challengeDateFrom(req.query.date);
  if (parsedDate === null) { res.status(400).json({ error: "Invalid challenge date." }); return; }
  const date = parsedDate ?? todayUtc();
  const rows = await db.select({
    profileId: ballRollGamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
    points: ballRollGamesTable.points, score: ballRollGamesTable.score, elapsedSeconds: ballRollGamesTable.elapsedSeconds,
  }).from(ballRollGamesTable).innerJoin(profilesTable, and(eq(ballRollGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
    .where(and(eq(ballRollGamesTable.dailyDate, date), eq(ballRollGamesTable.status, "completed")))
    .orderBy(desc(ballRollGamesTable.points), asc(ballRollGamesTable.elapsedSeconds));
  const bestByPlayer = new Map<number, (typeof rows)[number]>();
  for (const row of rows) if (row.profileId && !bestByPlayer.has(row.profileId)) bestByPlayer.set(row.profileId, row);
  res.json({ date, entries: Array.from(bestByPlayer.values()).slice(0, 25).map((row, index) => ({ rank: index + 1, ...row, points: row.points ?? 0 })) });
});

router.post("/ball-roll-games", async (req, res): Promise<void> => {
  const body = req.body as { profileId?: unknown; difficulty?: unknown; seed?: unknown; dailyDate?: unknown };
  const parsedDate = body.dailyDate === undefined ? undefined : challengeDateFrom(body.dailyDate);
  if (parsedDate === null) { res.status(400).json({ error: "Daily challenge date is invalid or in the future." }); return; }
  if (!validDifficulty(body.difficulty)) { res.status(400).json({ error: "difficulty must be easy, medium, hard, or expert." }); return; }
  if (body.profileId != null && (!Number.isInteger(body.profileId) || Number(body.profileId) <= 0)) {
    res.status(400).json({ error: "profileId must be a positive integer." });
    return;
  }
  const dailyDate = parsedDate ?? null;
  const seed = Number.isInteger(body.seed) && Number(body.seed) > 0 ? Math.min(2_147_483_647, Number(body.seed)) : randomInt(1, 2_147_483_647);
  if (dailyDate) {
    const config = dailyConfig(dailyDate);
    if (body.difficulty !== config.difficulty || seed !== config.seed) {
      res.status(400).json({ error: "Daily challenge settings do not match the shared puzzle." });
      return;
    }
  }
  const cells = SIZES[body.difficulty] ** 2;
  const [game] = await db.insert(ballRollGamesTable).values({
    profileId: typeof body.profileId === "number" ? body.profileId : null,
    difficulty: body.difficulty, cells, seed, dailyDate, status: "active",
  }).returning();
  res.status(201).json({ id: game.id, seed, cells, createdAt: game.createdAt.toISOString() });
});

router.post("/ball-roll-games/:id/complete", async (req, res): Promise<void> => {
  const id = Number.parseInt(req.params.id, 10);
  const body = req.body as { elapsedSeconds?: unknown; moves?: unknown; score?: unknown; won?: unknown; progress?: unknown };
  if (!Number.isInteger(id) || id <= 0) { res.status(400).json({ error: "Invalid game id." }); return; }
  if (typeof body.elapsedSeconds !== "number" || !Number.isFinite(body.elapsedSeconds) || body.elapsedSeconds < 0 ||
      typeof body.moves !== "number" || !Number.isFinite(body.moves) || body.moves < 0 ||
      typeof body.score !== "number" || !Number.isFinite(body.score) || body.score < 0 ||
      typeof body.won !== "boolean") {
    res.status(400).json({ error: "elapsedSeconds, moves, score, and won must be valid." });
    return;
  }
  const [existing] = await db.select().from(ballRollGamesTable).where(eq(ballRollGamesTable.id, id));
  if (!existing) { res.status(404).json({ error: "Game not found." }); return; }
  if (existing.status === "completed") {
    res.json({ points: existing.points ?? 0, xpEarned: existing.xpEarned ?? 0, gemsEarned: existing.gemsEarned ?? 0, elapsedSeconds: existing.elapsedSeconds, moves: existing.moves, score: existing.score, won: existing.won === 1, isPersonalBest: false });
    return;
  }
  const difficulty = validDifficulty(existing.difficulty) ? existing.difficulty : "medium";
  const safeElapsed = Math.min(86400, Math.floor(body.elapsedSeconds));
  const safeMoves = Math.min(10_000_000, Math.floor(body.moves));
  const safeScore = Math.min(1_000_000_000, Math.floor(body.score));
  const won = body.won;
  const progress = typeof body.progress === "number" && Number.isFinite(body.progress) ? Math.min(1, Math.max(0, body.progress)) : 1;
  const cells = Math.max(1, existing.cells || SIZES[difficulty] ** 2);
  const timeFactor = safeElapsed <= PAR_SECONDS[difficulty] ? 1 : Math.max(0.5, PAR_SECONDS[difficulty] / Math.max(1, safeElapsed));
  const parMoves = Math.max(1, Math.round((cells - 2) * 1.25));
  const moveFactor = 0.6 + 0.4 * Math.min(1, parMoves / Math.max(1, safeMoves));
  const points = scoreLevel({
    game: "ball-roll",
    level: difficulty,
    parSeconds: PAR_SECONDS[difficulty],
    efficiency: won ? 1 : progress,
    timeBonus: speedBonus(PAR_SECONDS[difficulty], safeElapsed),
    moveBonus: moveRatioBonus(parMoves, safeMoves),
    won,
  });
  const rewardFactor = Math.min(1.5, Math.max(0.5, timeFactor * moveFactor));
  const xpEarned = existing.profileId && won ? Math.max(1, Math.round(XP_REWARDS[difficulty] * rewardFactor * progress)) : 0;
  const gemsEarned = existing.profileId && won ? Math.max(1, Math.round(GEM_REWARDS[difficulty] * rewardFactor * progress)) : 0;
  let isPersonalBest = false;
  if (existing.profileId) {
    const [best] = await db.select({ score: ballRollGamesTable.score }).from(ballRollGamesTable)
      .where(and(eq(ballRollGamesTable.profileId, existing.profileId), eq(ballRollGamesTable.status, "completed"), eq(ballRollGamesTable.difficulty, difficulty)))
      .orderBy(desc(ballRollGamesTable.score)).limit(1);
    isPersonalBest = !best || safeScore > best.score;
  }
  const completed = await db.transaction(async (tx) => {
    const [row] = await tx.update(ballRollGamesTable).set({
      status: "completed", won: won ? 1 : 0, elapsedSeconds: safeElapsed,
      moves: safeMoves, score: safeScore, points, xpEarned, gemsEarned, completedAt: new Date(),
    }).where(and(eq(ballRollGamesTable.id, id), eq(ballRollGamesTable.status, "active"))).returning();
    if (!row) return null;
    if (existing.profileId && (xpEarned > 0 || gemsEarned > 0)) {
      await tx.update(profilesTable).set({ gems: sql`gems + ${gemsEarned}`, xp: sql`xp + ${xpEarned}` })
        .where(eq(profilesTable.id, existing.profileId));
    }
    return row;
  });
  if (!completed) {
    const [row] = await db.select().from(ballRollGamesTable).where(eq(ballRollGamesTable.id, id));
    if (row?.status === "completed") {
      res.json({ points: row.points ?? 0, xpEarned: row.xpEarned ?? 0, gemsEarned: row.gemsEarned ?? 0, elapsedSeconds: row.elapsedSeconds, moves: row.moves, score: row.score, won: row.won === 1, isPersonalBest: false });
      return;
    }
    res.status(404).json({ error: "Game not found or already finished." });
    return;
  }
  await resolveChallenge(completed.id);
  res.json({ points, xpEarned, gemsEarned, elapsedSeconds: safeElapsed, moves: safeMoves, score: safeScore, won, isPersonalBest, completedAt: completed.completedAt?.toISOString() });
});

router.get("/ball-roll-challenges/invite/:token", async (req, res): Promise<void> => {
  const token = String(req.params.token ?? "").slice(0, 80);
  const [challenge] = await db.select({ id: ballRollChallengesTable.id }).from(ballRollChallengesTable)
    .where(eq(ballRollChallengesTable.shareToken, token));
  if (!challenge) { res.status(404).json({ error: "This challenge link is no longer available." }); return; }
  const detail = await formatChallenge(challenge.id);
  if (detail && await expireChallengeIfDue(ballRollChallengesTable, detail)) detail.status = "expired";
  if (detail && isChallengeRecordHidden(detail)) { res.status(410).json({ error: "This challenge link has expired." }); return; }
  res.json(detail);
});

export default router;
