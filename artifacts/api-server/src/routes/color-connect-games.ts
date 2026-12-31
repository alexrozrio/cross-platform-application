import { Router, type IRouter } from "express";
import { randomInt, randomBytes } from "node:crypto";
import { and, asc, count, desc, eq, gte, isNotNull, lt, or, sum } from "drizzle-orm";
import { sql } from "drizzle-orm";
import { db, profilesTable, colorConnectGamesTable, colorConnectChallengesTable } from "@workspace/db";
import { expireChallengeIfDue, expireChallengesForProfile, isChallengeRecordHidden, CHALLENGE_INVITATION_TTL_MS, CHALLENGE_ACTIVE_TTL_MS } from "../utils/challenge-lifecycle";
import { challengeDateFrom } from "../utils/daily-date";
import { scoreLevel, speedBonus } from "@workspace/api-zod/level-points";

const router: IRouter = Router();

const DIFFICULTIES = ["easy", "medium", "hard", "expert"] as const;
const PAR_SECONDS = { easy: 120, medium: 240, hard: 420, expert: 720 } as const;
const FREE_TRIES = { easy: 2, medium: 2, hard: 3, expert: 3 } as const;
const XP_REWARDS = { easy: 1, medium: 2, hard: 3, expert: 4 } as const;
const GEM_REWARDS = { easy: 1, medium: 2, hard: 3, expert: 5 } as const;

function todayUtc(): string { return new Date().toISOString().slice(0, 10); }
function getDailyConfig(date: string) {
  const seed = Number(date.replaceAll("-", ""));
  return { date, difficulty: DIFFICULTIES[seed % DIFFICULTIES.length], seed };
}

async function formatColorConnectChallenge(id: number) {
  const [challenge] = await db.select().from(colorConnectChallengesTable).where(eq(colorConnectChallengesTable.id, id));
  if (!challenge) return null;
  const [challenger, challenged, challengerGame, challengedGame] = await Promise.all([
    db.select({ username: profilesTable.username, avatar: profilesTable.avatar, xp: profilesTable.xp }).from(profilesTable).where(eq(profilesTable.id, challenge.challengerId)).then((rows) => rows[0]),
    challenge.challengedId ? db.select({ username: profilesTable.username, avatar: profilesTable.avatar, xp: profilesTable.xp }).from(profilesTable).where(eq(profilesTable.id, challenge.challengedId)).then((rows) => rows[0]) : Promise.resolve(undefined),
    challenge.challengerGameId ? db.select({ points: colorConnectGamesTable.points, elapsedSeconds: colorConnectGamesTable.elapsedSeconds }).from(colorConnectGamesTable).where(eq(colorConnectGamesTable.id, challenge.challengerGameId)).then((rows) => rows[0]) : Promise.resolve(undefined),
    challenge.challengedGameId ? db.select({ points: colorConnectGamesTable.points, elapsedSeconds: colorConnectGamesTable.elapsedSeconds }).from(colorConnectGamesTable).where(eq(colorConnectGamesTable.id, challenge.challengedGameId)).then((rows) => rows[0]) : Promise.resolve(undefined),
  ]);
  return { ...challenge, challengerUsername: challenger?.username ?? "Player", challengerAvatar: challenger?.avatar ?? null, challengerXp: challenger?.xp ?? 0,
    challengedUsername: challenged?.username ?? "Open Challenge", challengedAvatar: challenged?.avatar ?? null, challengedXp: challenged?.xp ?? 0,
    challengerPoints: challengerGame?.points ?? null, challengedPoints: challengedGame?.points ?? null,
    challengerElapsedSeconds: challengerGame?.elapsedSeconds ?? null, challengedElapsedSeconds: challengedGame?.elapsedSeconds ?? null };
}

router.post("/color-connect-challenges", async (req, res): Promise<void> => {
  const body = req.body as { challengerId?: unknown; challengedId?: unknown; difficulty?: unknown };
  const challengerId = Number(body.challengerId);
  const challengedId = body.challengedId === undefined || body.challengedId === null ? null : Number(body.challengedId);
  if (!Number.isInteger(challengerId) || challengerId <= 0 || (challengedId !== null && (!Number.isInteger(challengedId) || challengedId <= 0 || challengerId === challengedId))
    || typeof body.difficulty !== "string" || !DIFFICULTIES.includes(body.difficulty as (typeof DIFFICULTIES)[number])) {
    res.status(400).json({ error: "Choose another player and a valid difficulty." }); return;
  }
  const [challenger] = await db.select({ id: profilesTable.id }).from(profilesTable).where(eq(profilesTable.id, challengerId));
  const [challenged] = challengedId === null ? [] : await db.select({ id: profilesTable.id }).from(profilesTable).where(eq(profilesTable.id, challengedId));
  if (!challenger || (challengedId !== null && !challenged)) { res.status(404).json({ error: "Player not found." }); return; }
  const seed = randomInt(1, 2_147_483_647);
  const expiresAt = new Date(Date.now() + CHALLENGE_INVITATION_TTL_MS);
  const created = await db.transaction(async (tx) => {
    const [challenge] = await tx.insert(colorConnectChallengesTable).values({ challengerId, challengedId, shareToken: randomBytes(16).toString("hex"), difficulty: body.difficulty as string, seed, expiresAt }).returning({ id: colorConnectChallengesTable.id });
    const [game] = await tx.insert(colorConnectGamesTable).values({ profileId: challengerId, difficulty: body.difficulty as string, challengeId: challenge.id, status: "active" }).returning({ id: colorConnectGamesTable.id });
    await tx.update(colorConnectChallengesTable).set({ challengerGameId: game.id }).where(eq(colorConnectChallengesTable.id, challenge.id));
    return { challengeId: challenge.id, gameId: game.id };
  });
  res.status(201).json({ ...(await formatColorConnectChallenge(created.challengeId)), gameId: created.gameId });
});

router.get("/color-connect-challenges/for/:profileId", async (req, res): Promise<void> => {
  const profileId = Number.parseInt(req.params.profileId, 10);
  if (!Number.isInteger(profileId) || profileId <= 0) { res.status(400).json({ error: "Invalid profile id." }); return; }
  await expireChallengesForProfile(colorConnectChallengesTable, profileId);
  const rows = await db.select({ id: colorConnectChallengesTable.id }).from(colorConnectChallengesTable)
    .where(or(eq(colorConnectChallengesTable.challengerId, profileId), eq(colorConnectChallengesTable.challengedId, profileId)))
    .orderBy(desc(colorConnectChallengesTable.createdAt)).limit(50);
  const details = (await Promise.all(rows.map(({ id }) => formatColorConnectChallenge(id)))).filter((detail): detail is NonNullable<typeof detail> => !!detail && !isChallengeRecordHidden(detail));
  res.json(details);
});

router.get("/color-connect-challenges/invite/:token", async (req, res): Promise<void> => {
  const token = String(req.params.token ?? "").slice(0, 80);
  const [challenge] = await db.select({ id: colorConnectChallengesTable.id }).from(colorConnectChallengesTable)
    .where(eq(colorConnectChallengesTable.shareToken, token));
  if (!challenge) {
    res.status(404).json({ error: "This challenge link is no longer available." });
    return;
  }
  const detail = await formatColorConnectChallenge(challenge.id);
  if (detail && await expireChallengeIfDue(colorConnectChallengesTable, detail)) {
    detail.status = "expired";
  }
  if (detail && isChallengeRecordHidden(detail)) {
    res.status(410).json({ error: "This challenge link has expired." });
    return;
  }
  res.json(detail);
});

router.get("/color-connect-challenges/:id", async (req, res): Promise<void> => {
  const id = Number.parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id <= 0) { res.status(400).json({ error: "Invalid challenge id." }); return; }
  const [challenge] = await db.select().from(colorConnectChallengesTable).where(eq(colorConnectChallengesTable.id, id));
  if (!challenge) { res.status(404).json({ error: "Challenge not found." }); return; }
  if (await expireChallengeIfDue(colorConnectChallengesTable, challenge)) {
    const [updated] = await db.select().from(colorConnectChallengesTable).where(eq(colorConnectChallengesTable.id, id));
    if (isChallengeRecordHidden(updated ?? { ...challenge, status: "expired" })) { res.status(410).json({ error: "This challenge has expired." }); return; }
  }
  res.json(await formatColorConnectChallenge(id));
});

router.patch("/color-connect-challenges/:id/respond", async (req, res): Promise<void> => {
  const id = Number.parseInt(req.params.id, 10);
  const body = req.body as { profileId?: unknown; action?: unknown };
  const profileId = Number(body.profileId);
  if (!Number.isInteger(id) || id <= 0 || !Number.isInteger(profileId) || profileId <= 0 || !["accept", "decline"].includes(String(body.action))) {
    res.status(400).json({ error: "Invalid challenge response." }); return;
  }
  const [challenge] = await db.select().from(colorConnectChallengesTable).where(eq(colorConnectChallengesTable.id, id));
  if (!challenge) { res.status(404).json({ error: "Challenge not found." }); return; }
  if (challenge.challengerId === profileId) { res.status(403).json({ error: "You cannot accept your own challenge." }); return; }
  if (challenge.challengedId !== null && challenge.challengedId !== profileId) { res.status(403).json({ error: "This challenge was sent to another player." }); return; }
  if (await expireChallengeIfDue(colorConnectChallengesTable, challenge)) { res.status(410).json({ error: "This challenge has expired." }); return; }
  if (challenge.status !== "pending") { res.status(409).json({ error: "This challenge is no longer waiting for a response." }); return; }
  if (body.action === "decline") {
    await db.update(colorConnectChallengesTable).set({ status: "declined", challengedId: profileId }).where(eq(colorConnectChallengesTable.id, id));
    res.json(await formatColorConnectChallenge(id)); return;
  }
  const [game] = await db.transaction(async (tx) => {
    const [created] = await tx.insert(colorConnectGamesTable).values({ profileId, difficulty: challenge.difficulty, challengeId: challenge.id, status: "active" }).returning();
    await tx.update(colorConnectChallengesTable).set({ status: "accepted", challengedId: profileId, challengedGameId: created.id, expiresAt: new Date(challenge.createdAt.getTime() + CHALLENGE_ACTIVE_TTL_MS) }).where(eq(colorConnectChallengesTable.id, id));
    return [created];
  });
  res.json({ ...(await formatColorConnectChallenge(id)), gameId: game.id });
});

async function resolveColorConnectChallenge(gameId: number): Promise<void> {
  const [challenge] = await db.select().from(colorConnectChallengesTable).where(or(
    eq(colorConnectChallengesTable.challengerGameId, gameId), eq(colorConnectChallengesTable.challengedGameId, gameId),
  ));
  if (!challenge || challenge.status !== "accepted" || !challenge.challengerGameId || !challenge.challengedGameId) return;
  const [challengerGame, challengedGame] = await Promise.all([
    db.select().from(colorConnectGamesTable).where(eq(colorConnectGamesTable.id, challenge.challengerGameId)).then((rows) => rows[0]),
    db.select().from(colorConnectGamesTable).where(eq(colorConnectGamesTable.id, challenge.challengedGameId!)).then((rows) => rows[0]),
  ]);
  if (challengerGame?.status !== "completed" || challengedGame?.status !== "completed") return;
  const challengerPoints = challengerGame.points ?? 0;
  const challengedPoints = challengedGame.points ?? 0;
  const winnerId = challengerPoints === challengedPoints ? null : challengerPoints > challengedPoints ? challenge.challengerId : challenge.challengedId;
  await db.transaction(async (tx) => {
    const [updated] = await tx.update(colorConnectChallengesTable).set({ status: "completed", winnerId })
      .where(and(eq(colorConnectChallengesTable.id, challenge.id), eq(colorConnectChallengesTable.status, "accepted"))).returning({ id: colorConnectChallengesTable.id });
    if (!updated) return;
    if (winnerId) await tx.update(profilesTable).set({ gems: sql`gems + 10` }).where(eq(profilesTable.id, winnerId));
    else {
      await tx.update(profilesTable).set({ gems: sql`gems + 2` }).where(eq(profilesTable.id, challenge.challengerId));
      if (challenge.challengedId) await tx.update(profilesTable).set({ gems: sql`gems + 2` }).where(eq(profilesTable.id, challenge.challengedId));
    }
  });
}

router.get("/color-connect-games/leaderboard", async (_req, res): Promise<void> => {
  const rows = await db.select({
    profileId: colorConnectGamesTable.profileId,
    username: profilesTable.username,
    avatar: profilesTable.avatar,
    xp: profilesTable.xp,
    totalPoints: sum(colorConnectGamesTable.points),
    gamesPlayed: count(),
  })
    .from(colorConnectGamesTable)
    .innerJoin(profilesTable, and(eq(colorConnectGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
    .where(and(eq(colorConnectGamesTable.status, "completed"), isNotNull(colorConnectGamesTable.profileId)))
    .groupBy(colorConnectGamesTable.profileId, profilesTable.username, profilesTable.avatar, profilesTable.xp)
    .orderBy(desc(sum(colorConnectGamesTable.points)))
    .limit(100);

  res.json(rows.map((row, index) => ({
    rank: index + 1,
    profileId: row.profileId,
    username: row.username,
    avatar: row.avatar ?? null,
    xp: row.xp ?? 0,
    totalPoints: Number(row.totalPoints ?? 0),
    gamesPlayed: Number(row.gamesPlayed ?? 0),
  })));
});

router.get("/color-connect-daily-challenge", (req, res): void => {
  const parsedChallengeDate = challengeDateFrom(req.query.date);
  if (parsedChallengeDate === null) { res.status(400).json({ error: "Invalid challenge date" }); return; }
  const challengeDate = parsedChallengeDate ?? todayUtc();
  res.json(getDailyConfig(challengeDate));
});

router.get("/color-connect-daily-challenge/status/:profileId", async (req, res): Promise<void> => {
  const parsedChallengeDate = challengeDateFrom(req.query.date);
  if (parsedChallengeDate === null) { res.status(400).json({ error: "Invalid challenge date" }); return; }
  const challengeDate = parsedChallengeDate ?? todayUtc();
  const profileId = Number.parseInt(req.params.profileId, 10);
  if (!Number.isInteger(profileId) || profileId <= 0) { res.status(400).json({ error: "Invalid profile id." }); return; }
  const games = await db.select({ points: colorConnectGamesTable.points, elapsedSeconds: colorConnectGamesTable.elapsedSeconds })
    .from(colorConnectGamesTable).where(and(eq(colorConnectGamesTable.profileId, profileId), eq(colorConnectGamesTable.dailyDate, challengeDate), eq(colorConnectGamesTable.status, "completed")));
  const best = games.reduce<typeof games[number] | null>((current, game) => !current || (game.points ?? 0) > (current.points ?? 0) ? game : current, null);
  res.json({ date: challengeDate, completed: games.length > 0, attempts: games.length, bestPoints: best?.points ?? null });
});

router.get("/color-connect-daily-challenge/history/:profileId", async (req, res): Promise<void> => {
  const profileId = Number.parseInt(req.params.profileId, 10);
  if (!Number.isInteger(profileId) || profileId <= 0) { res.status(400).json({ error: "Invalid profile id." }); return; }
  const month = typeof req.query.month === "string" ? req.query.month : todayUtc().slice(0, 7);
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) { res.status(400).json({ error: "Invalid month. Use YYYY-MM format." }); return; }
  const [year, monthNumber] = month.split("-").map(Number);
  const nextYear = monthNumber === 12 ? year + 1 : year;
  const nextMonth = monthNumber === 12 ? 1 : monthNumber + 1;
  const monthEnd = `${nextYear}-${String(nextMonth).padStart(2, "0")}-01`;
  const rows = await db.select({ date: colorConnectGamesTable.dailyDate }).from(colorConnectGamesTable).where(and(
    eq(colorConnectGamesTable.profileId, profileId), eq(colorConnectGamesTable.status, "completed"),
    gte(colorConnectGamesTable.dailyDate, `${month}-01`), lt(colorConnectGamesTable.dailyDate, monthEnd),
  ));
  res.json({ month, completedDates: [...new Set(rows.map(({ date }) => date).filter((date): date is string => !!date))] });
});

router.get("/color-connect-daily-challenge/leaderboard", async (req, res): Promise<void> => {
  const parsedChallengeDate = challengeDateFrom(req.query.date);
  if (parsedChallengeDate === null) { res.status(400).json({ error: "Invalid challenge date" }); return; }
  const date = parsedChallengeDate ?? todayUtc();
  const rows = await db.select({ profileId: colorConnectGamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
    points: colorConnectGamesTable.points, elapsedSeconds: colorConnectGamesTable.elapsedSeconds })
    .from(colorConnectGamesTable).innerJoin(profilesTable, and(eq(colorConnectGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
    .where(and(eq(colorConnectGamesTable.dailyDate, date), eq(colorConnectGamesTable.status, "completed")))
    .orderBy(desc(colorConnectGamesTable.points), asc(colorConnectGamesTable.elapsedSeconds));
  const bestByPlayer = new Map<number, (typeof rows)[number]>();
  for (const row of rows) if (row.profileId && !bestByPlayer.has(row.profileId)) bestByPlayer.set(row.profileId, row);
  res.json({ date, entries: Array.from(bestByPlayer.values()).slice(0, 25).map((row, index) => ({ rank: index + 1, ...row, points: row.points ?? 0 })) });
});

// Up to +50% for speed; each reset beyond the free allowance costs 5%
// (floor 45%) and each hint costs 20% (floor 60%).
function calculatePoints(difficulty: (typeof DIFFICULTIES)[number], elapsedSeconds: number, tries: number, tipsUsed: number): number {
  const par = PAR_SECONDS[difficulty];
  const tryPenalty = Math.max(0.45, 1 - Math.max(0, tries - FREE_TRIES[difficulty]) * 0.05);
  const tipPenalty = Math.max(0.6, 1 - tipsUsed * 0.2);
  return scoreLevel({
    game: "color-connect",
    level: difficulty,
    parSeconds: par,
    timeBonus: speedBonus(par, elapsedSeconds),
    penalty: tryPenalty * tipPenalty,
  });
}

router.post("/color-connect-games", async (req, res): Promise<void> => {
  const { profileId, difficulty, dailyDate } = req.body as { profileId?: unknown; difficulty?: unknown; dailyDate?: unknown };
  const parsedDailyDate = dailyDate === undefined ? undefined : challengeDateFrom(dailyDate);
  if (parsedDailyDate === null) { res.status(400).json({ error: "Daily challenge date is invalid or is in the future" }); return; }
  const challengeDate = parsedDailyDate ?? null;
  if (typeof difficulty !== "string" || !DIFFICULTIES.includes(difficulty as (typeof DIFFICULTIES)[number])) {
    res.status(400).json({ error: "difficulty must be easy, medium, hard, or expert" });
    return;
  }
  if (profileId !== undefined && profileId !== null && (!Number.isInteger(profileId) || (profileId as number) <= 0)) {
    res.status(400).json({ error: "profileId must be a positive integer" });
    return;
  }
  if (challengeDate !== null) {
    const config = getDailyConfig(challengeDate);
    if (difficulty !== config.difficulty) { res.status(400).json({ error: "Daily challenge settings do not match today's puzzle" }); return; }
  }
  const [game] = await db.insert(colorConnectGamesTable).values({
    profileId: typeof profileId === "number" ? profileId : null,
    difficulty,
    dailyDate: challengeDate,
    status: "active",
  }).returning();
  res.status(201).json({ id: game.id, createdAt: game.createdAt.toISOString() });
});

router.post("/color-connect-games/:id/complete", async (req, res): Promise<void> => {
  const id = Number.parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: "Invalid game id" });
    return;
  }
  const { elapsedSeconds, tries, tipsUsed } = req.body as { elapsedSeconds?: unknown; tries?: unknown; tipsUsed?: unknown };
  if (typeof elapsedSeconds !== "number" || !Number.isFinite(elapsedSeconds) || elapsedSeconds < 0 ||
      typeof tries !== "number" || !Number.isFinite(tries) || tries < 0 ||
      typeof tipsUsed !== "number" || !Number.isFinite(tipsUsed) || tipsUsed < 0) {
    res.status(400).json({ error: "elapsedSeconds, tries, and tipsUsed must be non-negative numbers" });
    return;
  }

  const [existing] = await db.select().from(colorConnectGamesTable).where(eq(colorConnectGamesTable.id, id));
  if (!existing) {
    res.status(404).json({ error: "Game not found" });
    return;
  }
  if (existing.status === "completed") {
    res.json({ points: existing.points ?? 0, xpEarned: existing.xpEarned ?? 0, gemsEarned: existing.gemsEarned ?? 0, elapsedSeconds: existing.elapsedSeconds, tries: existing.tries, tipsUsed: existing.tipsUsed });
    return;
  }

  const difficulty = DIFFICULTIES.includes(existing.difficulty as (typeof DIFFICULTIES)[number])
    ? existing.difficulty as (typeof DIFFICULTIES)[number]
    : "easy";
  const safeElapsed = Math.min(86400, Math.floor(elapsedSeconds));
  const safeTries = Math.min(10000, Math.floor(tries));
  const safeTips = Math.min(3, Math.floor(tipsUsed));
  const points = calculatePoints(difficulty, safeElapsed, safeTries, safeTips);
  const xpEarned = existing.profileId ? XP_REWARDS[difficulty] : 0;
  const gemsEarned = existing.profileId ? GEM_REWARDS[difficulty] : 0;

  let isPersonalBest = false;
  if (existing.profileId) {
    const [best] = await db.select({ elapsedSeconds: colorConnectGamesTable.elapsedSeconds })
      .from(colorConnectGamesTable)
      .where(and(
        eq(colorConnectGamesTable.profileId, existing.profileId),
        eq(colorConnectGamesTable.status, "completed"),
        eq(colorConnectGamesTable.difficulty, difficulty),
      ))
      .orderBy(asc(colorConnectGamesTable.elapsedSeconds))
      .limit(1);
    isPersonalBest = !best || safeElapsed < best.elapsedSeconds;
  }

  const game = await db.transaction(async (tx) => {
    const [completed] = await tx.update(colorConnectGamesTable).set({
      status: "completed",
      elapsedSeconds: safeElapsed,
      tries: safeTries,
      tipsUsed: safeTips,
      points,
      xpEarned,
      gemsEarned,
      completedAt: new Date(),
    }).where(and(eq(colorConnectGamesTable.id, id), eq(colorConnectGamesTable.status, "active"))).returning();
    if (!completed) return null;
    if (existing.profileId) {
      await tx.update(profilesTable).set({
        gems: sql`gems + ${gemsEarned}`,
        xp: sql`xp + ${xpEarned}`,
      }).where(eq(profilesTable.id, existing.profileId));
    }
    return completed;
  });

  if (!game) {
    const [completed] = await db.select().from(colorConnectGamesTable).where(eq(colorConnectGamesTable.id, id));
    if (completed?.status === "completed") {
      res.json({ points: completed.points ?? 0, xpEarned: completed.xpEarned ?? 0, gemsEarned: completed.gemsEarned ?? 0, elapsedSeconds: completed.elapsedSeconds, tries: completed.tries, tipsUsed: completed.tipsUsed });
      return;
    }
    res.status(404).json({ error: "Game not found or already finished" });
    return;
  }

  await resolveColorConnectChallenge(game.id);
  res.json({ points, xpEarned, gemsEarned, elapsedSeconds: safeElapsed, tries: safeTries, tipsUsed: safeTips, isPersonalBest, completedAt: game.completedAt?.toISOString() });
});

export default router;
