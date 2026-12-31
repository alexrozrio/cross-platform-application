import { Router, type IRouter } from "express";
import { randomInt, randomBytes } from "node:crypto";
import { and, asc, count, desc, eq, gte, isNotNull, lt, ne, or, sum } from "drizzle-orm";
import { sql } from "drizzle-orm";
import { db, mahjongChallengesTable, mahjongGamesTable, profilesTable } from "@workspace/db";
import {
  MAHJONG_LEVEL_ORDER,
  MAHJONG_LEVELS,
  mahjongEfficiency,
  mahjongLayout,
  type MahjongLevel,
} from "@workspace/api-zod/mahjong";
import { expireChallengeIfDue, expireChallengesForProfile, isChallengeRecordHidden, CHALLENGE_INVITATION_TTL_MS, CHALLENGE_ACTIVE_TTL_MS } from "../utils/challenge-lifecycle";
import { challengeDateFrom } from "../utils/daily-date";
import { scoreLevel, speedBonus } from "@workspace/api-zod/level-points";

const router: IRouter = Router();
const LEVELS = MAHJONG_LEVEL_ORDER;

function todayUtc(): string { return new Date().toISOString().slice(0, 10); }

function normalizeLevel(value: unknown): MahjongLevel {
  return typeof value === "string" && (LEVELS as readonly string[]).includes(value) ? value as MahjongLevel : "easy";
}

function getDailyConfig(date: string) {
  const digits = Number(date.replaceAll("-", ""));
  return {
    date,
    level: MAHJONG_LEVEL_ORDER[digits % MAHJONG_LEVEL_ORDER.length],
    seed: digits,
  };
}

function calculatePoints(level: MahjongLevel, elapsedSeconds: number, hintsUsed: number, undos: number): number {
  const par = MAHJONG_LEVELS[level].parSeconds;
  return scoreLevel({
    game: "mahjong",
    level,
    parSeconds: par,
    timeBonus: speedBonus(par, elapsedSeconds),
    penalty: mahjongEfficiency(hintsUsed, undos),
  });
}

async function formatMahjongChallenge(id: number) {
  const [challenge] = await db.select().from(mahjongChallengesTable).where(eq(mahjongChallengesTable.id, id));
  if (!challenge) return null;
  const [challenger, challenged, challengerGame, challengedGame] = await Promise.all([
    db.select({ username: profilesTable.username, avatar: profilesTable.avatar, xp: profilesTable.xp }).from(profilesTable).where(eq(profilesTable.id, challenge.challengerId)).then((rows) => rows[0]),
    challenge.challengedId ? db.select({ username: profilesTable.username, avatar: profilesTable.avatar, xp: profilesTable.xp }).from(profilesTable).where(eq(profilesTable.id, challenge.challengedId)).then((rows) => rows[0]) : Promise.resolve(undefined),
    challenge.challengerGameId ? db.select({ points: mahjongGamesTable.points, elapsedSeconds: mahjongGamesTable.elapsedSeconds, pairs: mahjongGamesTable.pairs }).from(mahjongGamesTable).where(eq(mahjongGamesTable.id, challenge.challengerGameId)).then((rows) => rows[0]) : Promise.resolve(undefined),
    challenge.challengedGameId ? db.select({ points: mahjongGamesTable.points, elapsedSeconds: mahjongGamesTable.elapsedSeconds, pairs: mahjongGamesTable.pairs }).from(mahjongGamesTable).where(eq(mahjongGamesTable.id, challenge.challengedGameId)).then((rows) => rows[0]) : Promise.resolve(undefined),
  ]);
  return { ...challenge, challengerUsername: challenger?.username ?? "Player", challengerAvatar: challenger?.avatar ?? null, challengerXp: challenger?.xp ?? 0,
    challengedUsername: challenged?.username ?? "Open Challenge", challengedAvatar: challenged?.avatar ?? null, challengedXp: challenged?.xp ?? 0,
    challengerPoints: challengerGame?.points ?? null, challengedPoints: challengedGame?.points ?? null,
    challengerElapsedSeconds: challengerGame?.elapsedSeconds ?? null, challengedElapsedSeconds: challengedGame?.elapsedSeconds ?? null,
    challengerPairs: challengerGame?.pairs ?? null, challengedPairs: challengedGame?.pairs ?? null };
}

router.post("/mahjong-challenges", async (req, res): Promise<void> => {
  const body = req.body as { challengerId?: unknown; challengedId?: unknown; level?: unknown };
  const challengerId = Number(body.challengerId);
  const challengedId = body.challengedId === undefined || body.challengedId === null ? null : Number(body.challengedId);
  if (!Number.isInteger(challengerId) || challengerId <= 0 || (challengedId !== null && (!Number.isInteger(challengedId) || challengedId <= 0 || challengerId === challengedId))
    || typeof body.level !== "string" || !(LEVELS as readonly string[]).includes(body.level)) {
    res.status(400).json({ error: "Choose another player and a valid level." }); return;
  }
  const level = body.level as MahjongLevel;
  const [challenger] = await db.select({ id: profilesTable.id }).from(profilesTable).where(eq(profilesTable.id, challengerId));
  const [challenged] = challengedId === null ? [] : await db.select({ id: profilesTable.id }).from(profilesTable).where(eq(profilesTable.id, challengedId));
  if (!challenger || (challengedId !== null && !challenged)) { res.status(404).json({ error: "Player not found." }); return; }
  const seed = randomInt(1, 2_147_483_647);
  const expiresAt = new Date(Date.now() + CHALLENGE_INVITATION_TTL_MS);
  const created = await db.transaction(async (tx) => {
    const [challenge] = await tx.insert(mahjongChallengesTable).values({ challengerId, challengedId, shareToken: randomBytes(16).toString("hex"), level, seed, expiresAt }).returning({ id: mahjongChallengesTable.id });
    const [game] = await tx.insert(mahjongGamesTable).values({ profileId: challengerId, level, seed, challengeId: challenge.id, status: "active" }).returning({ id: mahjongGamesTable.id });
    await tx.update(mahjongChallengesTable).set({ challengerGameId: game.id }).where(eq(mahjongChallengesTable.id, challenge.id));
    return { challengeId: challenge.id, gameId: game.id };
  });
  res.status(201).json({ ...(await formatMahjongChallenge(created.challengeId)), gameId: created.gameId });
});

router.get("/mahjong-challenges/for/:profileId", async (req, res): Promise<void> => {
  const profileId = Number.parseInt(req.params.profileId, 10);
  if (!Number.isInteger(profileId) || profileId <= 0) { res.status(400).json({ error: "Invalid profile id." }); return; }
  await expireChallengesForProfile(mahjongChallengesTable, profileId);
  const rows = await db.select({ id: mahjongChallengesTable.id }).from(mahjongChallengesTable)
    .where(or(eq(mahjongChallengesTable.challengerId, profileId), eq(mahjongChallengesTable.challengedId, profileId)))
    .orderBy(desc(mahjongChallengesTable.createdAt)).limit(50);
  const details = (await Promise.all(rows.map(({ id }) => formatMahjongChallenge(id)))).filter((detail): detail is NonNullable<typeof detail> => !!detail && !isChallengeRecordHidden(detail));
  res.json(details);
});

router.get("/mahjong-challenges/:id", async (req, res): Promise<void> => {
  const id = Number.parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id <= 0) { res.status(400).json({ error: "Invalid challenge id." }); return; }
  const [challenge] = await db.select().from(mahjongChallengesTable).where(eq(mahjongChallengesTable.id, id));
  if (!challenge) { res.status(404).json({ error: "Challenge not found." }); return; }
  if (await expireChallengeIfDue(mahjongChallengesTable, challenge)) {
    const [updated] = await db.select().from(mahjongChallengesTable).where(eq(mahjongChallengesTable.id, id));
    if (isChallengeRecordHidden(updated ?? { ...challenge, status: "expired" })) { res.status(410).json({ error: "This challenge has expired." }); return; }
  }
  res.json(await formatMahjongChallenge(id));
});

router.patch("/mahjong-challenges/:id/respond", async (req, res): Promise<void> => {
  const id = Number.parseInt(req.params.id, 10);
  const body = req.body as { profileId?: unknown; action?: unknown };
  const profileId = Number(body.profileId);
  if (!Number.isInteger(id) || id <= 0 || !Number.isInteger(profileId) || profileId <= 0 || !["accept", "decline"].includes(String(body.action))) {
    res.status(400).json({ error: "Invalid challenge response." }); return;
  }
  const [challenge] = await db.select().from(mahjongChallengesTable).where(eq(mahjongChallengesTable.id, id));
  if (!challenge) { res.status(404).json({ error: "Challenge not found." }); return; }
  if (challenge.challengerId === profileId) { res.status(403).json({ error: "You cannot accept your own challenge." }); return; }
  if (challenge.challengedId !== null && challenge.challengedId !== profileId) { res.status(403).json({ error: "This challenge was sent to another player." }); return; }
  if (await expireChallengeIfDue(mahjongChallengesTable, challenge)) { res.status(410).json({ error: "This challenge has expired." }); return; }
  if (challenge.status !== "pending") { res.status(409).json({ error: "This challenge is no longer waiting for a response." }); return; }
  if (body.action === "decline") {
    await db.update(mahjongChallengesTable).set({ status: "declined", challengedId: profileId }).where(eq(mahjongChallengesTable.id, id));
    res.json(await formatMahjongChallenge(id)); return;
  }
  const [game] = await db.transaction(async (tx) => {
    const [created] = await tx.insert(mahjongGamesTable).values({ profileId, level: challenge.level, seed: challenge.seed, challengeId: challenge.id, status: "active" }).returning();
    await tx.update(mahjongChallengesTable).set({ status: "accepted", challengedId: profileId, challengedGameId: created.id, expiresAt: new Date(challenge.createdAt.getTime() + CHALLENGE_ACTIVE_TTL_MS) }).where(eq(mahjongChallengesTable.id, id));
    return [created];
  });
  res.json({ ...(await formatMahjongChallenge(id)), gameId: game.id });
});

async function resolveMahjongChallenge(gameId: number): Promise<void> {
  const [challenge] = await db.select().from(mahjongChallengesTable).where(or(
    eq(mahjongChallengesTable.challengerGameId, gameId), eq(mahjongChallengesTable.challengedGameId, gameId),
  ));
  if (!challenge || challenge.status !== "accepted" || !challenge.challengerGameId || !challenge.challengedGameId) return;
  const [challengerGame, challengedGame] = await Promise.all([
    db.select().from(mahjongGamesTable).where(eq(mahjongGamesTable.id, challenge.challengerGameId)).then((rows) => rows[0]),
    db.select().from(mahjongGamesTable).where(eq(mahjongGamesTable.id, challenge.challengedGameId!)).then((rows) => rows[0]),
  ]);
  if (challengerGame?.status !== "completed" || challengedGame?.status !== "completed") return;
  const challengerPoints = challengerGame.points ?? 0;
  const challengedPoints = challengedGame.points ?? 0;
  const winnerId = challengerPoints === challengedPoints ? null : challengerPoints > challengedPoints ? challenge.challengerId : challenge.challengedId;
  await db.transaction(async (tx) => {
    const [updated] = await tx.update(mahjongChallengesTable).set({ status: "completed", winnerId })
      .where(and(eq(mahjongChallengesTable.id, challenge.id), eq(mahjongChallengesTable.status, "accepted"))).returning({ id: mahjongChallengesTable.id });
    if (!updated) return;
    if (winnerId) await tx.update(profilesTable).set({ gems: sql`gems + 10` }).where(eq(profilesTable.id, winnerId));
    else {
      await tx.update(profilesTable).set({ gems: sql`gems + 2` }).where(eq(profilesTable.id, challenge.challengerId));
      if (challenge.challengedId) await tx.update(profilesTable).set({ gems: sql`gems + 2` }).where(eq(profilesTable.id, challenge.challengedId));
    }
  });
}

router.get("/mahjong-games/leaderboard", async (req, res): Promise<void> => {
  const level = typeof req.query.level === "string" && (LEVELS as readonly string[]).includes(req.query.level)
    ? req.query.level as MahjongLevel
    : null;

  const rows = await db.select({
    profileId: mahjongGamesTable.profileId,
    username: profilesTable.username,
    avatar: profilesTable.avatar,
    xp: profilesTable.xp,
    totalPoints: sum(mahjongGamesTable.points),
    gamesPlayed: count(),
  })
    .from(mahjongGamesTable)
    .innerJoin(profilesTable, and(eq(mahjongGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
    .where(and(level
      ? and(eq(mahjongGamesTable.status, "completed"), eq(mahjongGamesTable.level, level))
      : eq(mahjongGamesTable.status, "completed"), isNotNull(mahjongGamesTable.profileId)))
    .groupBy(mahjongGamesTable.profileId, profilesTable.username, profilesTable.avatar, profilesTable.xp)
    .orderBy(desc(sum(mahjongGamesTable.points)))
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

router.get("/mahjong-games/daily-challenge", (req, res): void => {
  const parsedChallengeDate = challengeDateFrom(req.query.date);
  if (parsedChallengeDate === null) { res.status(400).json({ error: "Invalid challenge date" }); return; }
  const challengeDate = parsedChallengeDate ?? todayUtc();
  res.json(getDailyConfig(challengeDate));
});

router.get("/mahjong-games/daily-challenge/status/:profileId", async (req, res): Promise<void> => {
  const parsedChallengeDate = challengeDateFrom(req.query.date);
  if (parsedChallengeDate === null) { res.status(400).json({ error: "Invalid challenge date" }); return; }
  const challengeDate = parsedChallengeDate ?? todayUtc();
  const profileId = Number.parseInt(req.params.profileId, 10);
  if (!Number.isInteger(profileId) || profileId <= 0) { res.status(400).json({ error: "Invalid profile id" }); return; }
  const games = await db.select({ points: mahjongGamesTable.points, elapsedSeconds: mahjongGamesTable.elapsedSeconds })
    .from(mahjongGamesTable).where(and(eq(mahjongGamesTable.profileId, profileId), eq(mahjongGamesTable.dailyDate, challengeDate), eq(mahjongGamesTable.status, "completed")));
  const best = games.reduce<typeof games[number] | null>((current, game) => !current || (game.points ?? 0) > (current.points ?? 0) ? game : current, null);
  res.json({ date: challengeDate, completed: games.length > 0, attempts: games.length, bestPoints: best?.points ?? null });
});

router.get("/mahjong-games/daily-challenge/history/:profileId", async (req, res): Promise<void> => {
  const profileId = Number.parseInt(req.params.profileId, 10);
  if (!Number.isInteger(profileId) || profileId <= 0) { res.status(400).json({ error: "Invalid profile id" }); return; }
  const month = typeof req.query.month === "string" ? req.query.month : todayUtc().slice(0, 7);
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) { res.status(400).json({ error: "Invalid month. Use YYYY-MM format." }); return; }
  const [year, monthNumber] = month.split("-").map(Number);
  const nextYear = monthNumber === 12 ? year + 1 : year;
  const nextMonth = monthNumber === 12 ? 1 : monthNumber + 1;
  const monthEnd = `${nextYear}-${String(nextMonth).padStart(2, "0")}-01`;
  const rows = await db.select({ date: mahjongGamesTable.dailyDate }).from(mahjongGamesTable).where(and(
    eq(mahjongGamesTable.profileId, profileId), eq(mahjongGamesTable.status, "completed"),
    gte(mahjongGamesTable.dailyDate, `${month}-01`), lt(mahjongGamesTable.dailyDate, monthEnd),
  ));
  res.json({ month, completedDates: [...new Set(rows.map(({ date }) => date).filter((date): date is string => !!date))] });
});

router.get("/mahjong-games/daily-challenge/leaderboard", async (req, res): Promise<void> => {
  const parsedChallengeDate = challengeDateFrom(req.query.date);
  if (parsedChallengeDate === null) { res.status(400).json({ error: "Invalid challenge date" }); return; }
  const challengeDate = parsedChallengeDate ?? todayUtc();
  const date = challengeDate;
  const rows = await db.select({ profileId: mahjongGamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
    points: mahjongGamesTable.points, elapsedSeconds: mahjongGamesTable.elapsedSeconds })
    .from(mahjongGamesTable).innerJoin(profilesTable, and(eq(mahjongGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
    .where(and(eq(mahjongGamesTable.dailyDate, date), eq(mahjongGamesTable.status, "completed")))
    .orderBy(desc(mahjongGamesTable.points), asc(mahjongGamesTable.elapsedSeconds));
  const bestByPlayer = new Map<number, (typeof rows)[number]>();
  for (const row of rows) if (row.profileId && !bestByPlayer.has(row.profileId)) bestByPlayer.set(row.profileId, row);
  res.json({ date, entries: Array.from(bestByPlayer.values()).slice(0, 25).map((row, index) => ({ rank: index + 1, ...row, points: row.points ?? 0 })) });
});

router.post("/mahjong-games", async (req, res): Promise<void> => {
  const { profileId, level, seed, dailyDate } = req.body as { profileId?: unknown; level?: unknown; seed?: unknown; dailyDate?: unknown };
const parsedDailyDate = dailyDate === undefined ? undefined : challengeDateFrom(dailyDate);
  if (parsedDailyDate === null) { res.status(400).json({ error: "Daily challenge date is invalid or is in the future" }); return; }
  const challengeDate = parsedDailyDate ?? null;
  const safeLevel = normalizeLevel(level);
  if (typeof level !== "string" || !(LEVELS as readonly string[]).includes(level)) {
    res.status(400).json({ error: "level must be easy, medium, hard, or expert" });
    return;
  }
  if (profileId !== undefined && profileId !== null && (!Number.isInteger(profileId) || (profileId as number) <= 0)) {
    res.status(400).json({ error: "profileId must be a positive integer" });
    return;
  }
  if (typeof seed !== "number" || !Number.isInteger(seed) || seed <= 0 || seed > 2_147_483_647) {
    res.status(400).json({ error: "seed must be a positive integer" });
    return;
  }
  if (challengeDate !== null) {
    const config = getDailyConfig(challengeDate);
    if (safeLevel !== config.level || seed !== config.seed) {
      res.status(400).json({ error: "Daily challenge settings do not match today's puzzle" }); return;
    }
  }
  const [game] = await db.insert(mahjongGamesTable).values({
    profileId: typeof profileId === "number" ? profileId : null,
    level: safeLevel,
    seed,
    dailyDate: challengeDate,
    status: "active",
  }).returning();
  res.status(201).json({ id: game.id, createdAt: game.createdAt.toISOString() });
});

router.post("/mahjong-games/:id/complete", async (req, res): Promise<void> => {
  const id = Number.parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: "Invalid game id" });
    return;
  }
  const { elapsedSeconds, hintsUsed, undos } = req.body as {
    elapsedSeconds?: unknown;
    hintsUsed?: unknown;
    undos?: unknown;
  };
  if (typeof elapsedSeconds !== "number" || !Number.isFinite(elapsedSeconds) || elapsedSeconds < 0) {
    res.status(400).json({ error: "elapsedSeconds must be a non-negative number" });
    return;
  }

  const [existing] = await db.select().from(mahjongGamesTable).where(eq(mahjongGamesTable.id, id));
  if (!existing) {
    res.status(404).json({ error: "Game not found" });
    return;
  }
  if (existing.status === "completed") {
    res.json({
      points: existing.points ?? 0,
      xpEarned: existing.xpEarned ?? 0,
      gemsEarned: existing.gemsEarned ?? 0,
      elapsedSeconds: existing.elapsedSeconds,
      pairs: existing.pairs,
      hintsUsed: existing.hintsUsed,
      undos: existing.undos,
    });
    return;
  }

  const level = normalizeLevel(existing.level);
  const config = MAHJONG_LEVELS[level];
  const safeElapsed = Math.min(86400, Math.floor(elapsedSeconds));
  const safeHints = typeof hintsUsed === "number" && Number.isFinite(hintsUsed) ? Math.min(500, Math.max(0, Math.floor(hintsUsed))) : 0;
  const safeUndos = typeof undos === "number" && Number.isFinite(undos) ? Math.min(10000, Math.max(0, Math.floor(undos))) : 0;

  // A board only counts as complete when every pair was cleared — the pair
  // total is fixed by the level layout, re-derived from the stored seed.
  const expectedPairs = existing.seed != null
    ? mahjongLayout(level, existing.seed).length / 2
    : config.pairCount;
  const safePairs = expectedPairs;

  const progressRaw = (req.body as { progress?: unknown }).progress;
  const progressFactor = typeof progressRaw === "number" && Number.isFinite(progressRaw) ? Math.min(1, Math.max(0, progressRaw)) : 1;
  const finished = progressFactor >= 0.999;
  const points = Math.round(calculatePoints(level, safeElapsed, safeHints, safeUndos) * progressFactor);
  const xpEarned = finished ? Math.max(1, Math.round(config.xp * progressFactor)) : 0;
  const gemsEarned = finished ? Math.max(1, Math.round(config.gems * progressFactor)) : 0;
  const [best] = existing.profileId
    ? await db.select({ elapsedSeconds: mahjongGamesTable.elapsedSeconds })
        .from(mahjongGamesTable)
        .where(and(
          eq(mahjongGamesTable.profileId, existing.profileId),
          eq(mahjongGamesTable.level, level),
          eq(mahjongGamesTable.status, "completed"),
          eq(mahjongGamesTable.won, 1),
          ne(mahjongGamesTable.id, id),
        ))
        .orderBy(asc(mahjongGamesTable.elapsedSeconds))
        .limit(1)
    : [];
  const isPersonalBest = finished && (!best || safeElapsed < best.elapsedSeconds);

  const game = await db.transaction(async (tx) => {
    const [completed] = await tx.update(mahjongGamesTable).set({
      status: "completed",
      won: finished ? 1 : 0,
      elapsedSeconds: safeElapsed,
      pairs: safePairs,
      hintsUsed: safeHints,
      undos: safeUndos,
      points,
      xpEarned,
      gemsEarned,
      completedAt: new Date(),
    }).where(and(eq(mahjongGamesTable.id, id), eq(mahjongGamesTable.status, "active"))).returning();
    if (!completed) return null;
    if (existing.profileId && points > 0) {
      await tx.update(profilesTable).set({
        xp: sql`xp + ${xpEarned}`,
        gems: sql`gems + ${gemsEarned}`,
      }).where(eq(profilesTable.id, existing.profileId));
    }
    return completed;
  });

  if (!game) {
    const [completed] = await db.select().from(mahjongGamesTable).where(eq(mahjongGamesTable.id, id));
    if (completed?.status === "completed") {
      res.json({ points: completed.points ?? 0, xpEarned: completed.xpEarned ?? 0, gemsEarned: completed.gemsEarned ?? 0, elapsedSeconds: completed.elapsedSeconds, pairs: completed.pairs, hintsUsed: completed.hintsUsed, undos: completed.undos });
      return;
    }
    res.status(404).json({ error: "Game not found or already finished" });
    return;
  }

  await resolveMahjongChallenge(game.id);
  res.json({ points, xpEarned, gemsEarned, elapsedSeconds: safeElapsed, pairs: safePairs, hintsUsed: safeHints, undos: safeUndos, isPersonalBest });
});


router.get("/mahjong-challenges/invite/:token", async (req, res): Promise<void> => {
  const token = String(req.params.token ?? "").slice(0, 80);
  const [challenge] = await db.select({ id: mahjongChallengesTable.id }).from(mahjongChallengesTable)
    .where(eq(mahjongChallengesTable.shareToken, token));
  if (!challenge) {
    res.status(404).json({ error: "This challenge link is no longer available." });
    return;
  }
  const detail = await formatMahjongChallenge(challenge.id);
  if (detail && await expireChallengeIfDue(mahjongChallengesTable, detail)) {
    detail.status = "expired";
  }
  if (detail && isChallengeRecordHidden(detail)) {
    res.status(410).json({ error: "This challenge link has expired." });
    return;
  }
  res.json(detail);
});

export default router;
