import { Router, type IRouter } from "express";
import { randomInt, randomBytes } from "node:crypto";
import { and, asc, count, desc, eq, gte, isNotNull, lt, or, sum } from "drizzle-orm";
import { sql } from "drizzle-orm";
import { db, profilesTable, animalEscapeGamesTable, animalEscapeChallengesTable } from "@workspace/db";
import { expireChallengeIfDue, expireChallengesForProfile, isChallengeRecordHidden, CHALLENGE_INVITATION_TTL_MS, CHALLENGE_ACTIVE_TTL_MS } from "../utils/challenge-lifecycle";
import { challengeDateFrom } from "../utils/daily-date";
import { scoreLevel, speedBonus, moveRatioBonus } from "@workspace/api-zod/level-points";

const router: IRouter = Router();

const DIFFICULTIES = ["easy", "medium", "hard", "expert"] as const;
const ANIMAL_COUNTS: Record<string, number> = { easy: 7, medium: 10, hard: 13, expert: 16 };

const PAR_SECONDS = { easy: 120, medium: 240, hard: 420, expert: 600 } as const;
// Par move counts per level (matches BOLT_SORT_LEVELS parMoves).
const PAR_MOVES = { easy: 22, medium: 38, hard: 48, expert: 66 } as const;
const XP_REWARDS = { easy: 1, medium: 2, hard: 3, expert: 4 } as const;
const GEM_REWARDS = { easy: 1, medium: 2, hard: 3, expert: 5 } as const;

type Difficulty = (typeof DIFFICULTIES)[number];

function todayUtc(): string { return new Date().toISOString().slice(0, 10); }

function normalizeDifficulty(value: unknown): Difficulty {
  return typeof value === "string" && (DIFFICULTIES as readonly string[]).includes(value) ? value as Difficulty : "medium";
}

function getDailyConfig(date: string) {
  const digits = Number(date.replaceAll("-", ""));
  return {
    date,
    difficulty: DIFFICULTIES[digits % DIFFICULTIES.length],
    seed: digits,
  };
}

async function formatAnimalEscapeChallenge(id: number) {
  const [challenge] = await db.select().from(animalEscapeChallengesTable).where(eq(animalEscapeChallengesTable.id, id));
  if (!challenge) return null;
  const [challenger, challenged, challengerGame, challengedGame] = await Promise.all([
    db.select({ username: profilesTable.username, avatar: profilesTable.avatar, xp: profilesTable.xp }).from(profilesTable).where(eq(profilesTable.id, challenge.challengerId)).then((rows) => rows[0]),
    challenge.challengedId ? db.select({ username: profilesTable.username, avatar: profilesTable.avatar, xp: profilesTable.xp }).from(profilesTable).where(eq(profilesTable.id, challenge.challengedId)).then((rows) => rows[0]) : Promise.resolve(undefined),
    challenge.challengerGameId ? db.select({ points: animalEscapeGamesTable.points, score: animalEscapeGamesTable.score, elapsedSeconds: animalEscapeGamesTable.elapsedSeconds, won: animalEscapeGamesTable.won, moves: animalEscapeGamesTable.moves }).from(animalEscapeGamesTable).where(eq(animalEscapeGamesTable.id, challenge.challengerGameId)).then((rows) => rows[0]) : Promise.resolve(undefined),
    challenge.challengedGameId ? db.select({ points: animalEscapeGamesTable.points, score: animalEscapeGamesTable.score, elapsedSeconds: animalEscapeGamesTable.elapsedSeconds, won: animalEscapeGamesTable.won, moves: animalEscapeGamesTable.moves }).from(animalEscapeGamesTable).where(eq(animalEscapeGamesTable.id, challenge.challengedGameId)).then((rows) => rows[0]) : Promise.resolve(undefined),
  ]);
  return { ...challenge, challengerUsername: challenger?.username ?? "Player", challengerAvatar: challenger?.avatar ?? null, challengerXp: challenger?.xp ?? 0,
    challengedUsername: challenged?.username ?? "Open Challenge", challengedAvatar: challenged?.avatar ?? null, challengedXp: challenged?.xp ?? 0,
    challengerPoints: challengerGame?.points ?? null, challengedPoints: challengedGame?.points ?? null,
    challengerScore: challengerGame?.score ?? null, challengedScore: challengedGame?.score ?? null,
    challengerWon: challengerGame ? challengerGame.won === 1 : null, challengedWon: challengedGame ? challengedGame.won === 1 : null,
    challengerElapsedSeconds: challengerGame?.elapsedSeconds ?? null, challengedElapsedSeconds: challengedGame?.elapsedSeconds ?? null,
    challengerMoves: challengerGame?.moves ?? null, challengedMoves: challengedGame?.moves ?? null };
}

router.post("/animal-escape-challenges", async (req, res): Promise<void> => {
  const body = req.body as { challengerId?: unknown; challengedId?: unknown; difficulty?: unknown };
  const challengerId = Number(body.challengerId);
  const challengedId = body.challengedId === undefined || body.challengedId === null ? null : Number(body.challengedId);
  const difficulty = normalizeDifficulty(body.difficulty);
  if (!Number.isInteger(challengerId) || challengerId <= 0 || (challengedId !== null && (!Number.isInteger(challengedId) || challengedId <= 0 || challengerId === challengedId))
    || typeof body.difficulty !== "string" || !DIFFICULTIES.includes(body.difficulty as Difficulty)) {
    res.status(400).json({ error: "Choose another player and a valid difficulty." }); return;
  }
  const [challenger] = await db.select({ id: profilesTable.id }).from(profilesTable).where(eq(profilesTable.id, challengerId));
  const [challenged] = challengedId === null ? [] : await db.select({ id: profilesTable.id }).from(profilesTable).where(eq(profilesTable.id, challengedId));
  if (!challenger || (challengedId !== null && !challenged)) { res.status(404).json({ error: "Player not found." }); return; }
  const seed = randomInt(1, 2_147_483_647);
  const expiresAt = new Date(Date.now() + CHALLENGE_INVITATION_TTL_MS);
  const created = await db.transaction(async (tx) => {
    const [challenge] = await tx.insert(animalEscapeChallengesTable).values({ challengerId, challengedId, shareToken: randomBytes(16).toString("hex"), difficulty, animals: ANIMAL_COUNTS[difficulty], seed, expiresAt }).returning({ id: animalEscapeChallengesTable.id });
    const [game] = await tx.insert(animalEscapeGamesTable).values({ profileId: challengerId, difficulty, animals: ANIMAL_COUNTS[difficulty], seed, challengeId: challenge.id, status: "active" }).returning({ id: animalEscapeGamesTable.id });
    await tx.update(animalEscapeChallengesTable).set({ challengerGameId: game.id }).where(eq(animalEscapeChallengesTable.id, challenge.id));
    return { challengeId: challenge.id, gameId: game.id };
  });
  res.status(201).json({ ...(await formatAnimalEscapeChallenge(created.challengeId)), gameId: created.gameId });
});

router.get("/animal-escape-challenges/for/:profileId", async (req, res): Promise<void> => {
  const profileId = Number.parseInt(req.params.profileId, 10);
  if (!Number.isInteger(profileId) || profileId <= 0) { res.status(400).json({ error: "Invalid profile id." }); return; }
  await expireChallengesForProfile(animalEscapeChallengesTable, profileId);
  const rows = await db.select({ id: animalEscapeChallengesTable.id }).from(animalEscapeChallengesTable)
    .where(or(eq(animalEscapeChallengesTable.challengerId, profileId), eq(animalEscapeChallengesTable.challengedId, profileId)))
    .orderBy(desc(animalEscapeChallengesTable.createdAt)).limit(50);
  const details = (await Promise.all(rows.map(({ id }) => formatAnimalEscapeChallenge(id)))).filter((detail): detail is NonNullable<typeof detail> => !!detail && !isChallengeRecordHidden(detail));
  res.json(details);
});

router.get("/animal-escape-challenges/:id", async (req, res): Promise<void> => {
  const id = Number.parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id <= 0) { res.status(400).json({ error: "Invalid challenge id." }); return; }
  const [challenge] = await db.select().from(animalEscapeChallengesTable).where(eq(animalEscapeChallengesTable.id, id));
  if (!challenge) { res.status(404).json({ error: "Challenge not found." }); return; }
  if (await expireChallengeIfDue(animalEscapeChallengesTable, challenge)) {
    const [updated] = await db.select().from(animalEscapeChallengesTable).where(eq(animalEscapeChallengesTable.id, id));
    if (isChallengeRecordHidden(updated ?? { ...challenge, status: "expired" })) { res.status(410).json({ error: "This challenge has expired." }); return; }
  }
  res.json(await formatAnimalEscapeChallenge(id));
});

router.patch("/animal-escape-challenges/:id/respond", async (req, res): Promise<void> => {
  const id = Number.parseInt(req.params.id, 10);
  const body = req.body as { profileId?: unknown; action?: unknown };
  const profileId = Number(body.profileId);
  if (!Number.isInteger(id) || id <= 0 || !Number.isInteger(profileId) || profileId <= 0 || !["accept", "decline"].includes(String(body.action))) {
    res.status(400).json({ error: "Invalid challenge response." }); return;
  }
  const [challenge] = await db.select().from(animalEscapeChallengesTable).where(eq(animalEscapeChallengesTable.id, id));
  if (!challenge) { res.status(404).json({ error: "Challenge not found." }); return; }
  if (challenge.challengerId === profileId) { res.status(403).json({ error: "You cannot accept your own challenge." }); return; }
  if (challenge.challengedId !== null && challenge.challengedId !== profileId) { res.status(403).json({ error: "This challenge was sent to another player." }); return; }
  if (await expireChallengeIfDue(animalEscapeChallengesTable, challenge)) { res.status(410).json({ error: "This challenge has expired." }); return; }
  if (challenge.status !== "pending") { res.status(409).json({ error: "This challenge is no longer waiting for a response." }); return; }
  if (body.action === "decline") {
    await db.update(animalEscapeChallengesTable).set({ status: "declined", challengedId: profileId }).where(eq(animalEscapeChallengesTable.id, id));
    res.json(await formatAnimalEscapeChallenge(id)); return;
  }
  const [game] = await db.transaction(async (tx) => {
    const [created] = await tx.insert(animalEscapeGamesTable).values({ profileId, difficulty: challenge.difficulty, animals: challenge.animals, seed: challenge.seed, challengeId: challenge.id, status: "active" }).returning();
    await tx.update(animalEscapeChallengesTable).set({ status: "accepted", challengedId: profileId, challengedGameId: created.id, expiresAt: new Date(challenge.createdAt.getTime() + CHALLENGE_ACTIVE_TTL_MS) }).where(eq(animalEscapeChallengesTable.id, id));
    return [created];
  });
  res.json({ ...(await formatAnimalEscapeChallenge(id)), gameId: game.id });
});

async function resolveAnimalEscapeChallenge(gameId: number): Promise<void> {
  const [challenge] = await db.select().from(animalEscapeChallengesTable).where(or(
    eq(animalEscapeChallengesTable.challengerGameId, gameId), eq(animalEscapeChallengesTable.challengedGameId, gameId),
  ));
  if (!challenge || challenge.status !== "accepted" || !challenge.challengerGameId || !challenge.challengedGameId) return;
  const [challengerGame, challengedGame] = await Promise.all([
    db.select().from(animalEscapeGamesTable).where(eq(animalEscapeGamesTable.id, challenge.challengerGameId)).then((rows) => rows[0]),
    db.select().from(animalEscapeGamesTable).where(eq(animalEscapeGamesTable.id, challenge.challengedGameId!)).then((rows) => rows[0]),
  ]);
  if (challengerGame?.status !== "completed" || challengedGame?.status !== "completed") return;
  const challengerPoints = challengerGame.points ?? 0;
  const challengedPoints = challengedGame.points ?? 0;
  const winnerId = challengerPoints === challengedPoints ? null : challengerPoints > challengedPoints ? challenge.challengerId : challenge.challengedId;
  await db.transaction(async (tx) => {
    const [updated] = await tx.update(animalEscapeChallengesTable).set({ status: "completed", winnerId })
      .where(and(eq(animalEscapeChallengesTable.id, challenge.id), eq(animalEscapeChallengesTable.status, "accepted"))).returning({ id: animalEscapeChallengesTable.id });
    if (!updated) return;
    if (winnerId) await tx.update(profilesTable).set({ gems: sql`gems + 10` }).where(eq(profilesTable.id, winnerId));
    else {
      await tx.update(profilesTable).set({ gems: sql`gems + 2` }).where(eq(profilesTable.id, challenge.challengerId));
      if (challenge.challengedId) await tx.update(profilesTable).set({ gems: sql`gems + 2` }).where(eq(profilesTable.id, challenge.challengedId));
    }
  });
}

router.get("/animal-escape-games/leaderboard", async (_req, res): Promise<void> => {
  const rows = await db.select({
    profileId: animalEscapeGamesTable.profileId,
    username: profilesTable.username,
    avatar: profilesTable.avatar,
    xp: profilesTable.xp,
    totalPoints: sum(animalEscapeGamesTable.points),
    gamesPlayed: count(),
  })
    .from(animalEscapeGamesTable)
    .innerJoin(profilesTable, and(eq(animalEscapeGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
    .where(and(eq(animalEscapeGamesTable.status, "completed"), isNotNull(animalEscapeGamesTable.profileId)))
    .groupBy(animalEscapeGamesTable.profileId, profilesTable.username, profilesTable.avatar, profilesTable.xp)
    .orderBy(desc(sum(animalEscapeGamesTable.points)))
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

router.get("/animal-escape-daily-challenge", (req, res): void => {
  const parsedChallengeDate = challengeDateFrom(req.query.date);
  if (parsedChallengeDate === null) { res.status(400).json({ error: "Invalid challenge date" }); return; }
  const challengeDate = parsedChallengeDate ?? todayUtc();
  res.json(getDailyConfig(challengeDate));
});

router.get("/animal-escape-daily-challenge/status/:profileId", async (req, res): Promise<void> => {
  const parsedChallengeDate = challengeDateFrom(req.query.date);
  if (parsedChallengeDate === null) { res.status(400).json({ error: "Invalid challenge date" }); return; }
  const challengeDate = parsedChallengeDate ?? todayUtc();
  const profileId = Number.parseInt(req.params.profileId, 10);
  if (!Number.isInteger(profileId) || profileId <= 0) { res.status(400).json({ error: "Invalid profile id" }); return; }
  const games = await db.select({ points: animalEscapeGamesTable.points, score: animalEscapeGamesTable.score })
    .from(animalEscapeGamesTable).where(and(eq(animalEscapeGamesTable.profileId, profileId), eq(animalEscapeGamesTable.dailyDate, challengeDate), eq(animalEscapeGamesTable.status, "completed")));
  const best = games.reduce<typeof games[number] | null>((current, game) => !current || (game.points ?? 0) > (current.points ?? 0) ? game : current, null);
  res.json({ date: challengeDate, completed: games.length > 0, attempts: games.length, bestPoints: best?.points ?? null });
});

router.get("/animal-escape-daily-challenge/history/:profileId", async (req, res): Promise<void> => {
  const profileId = Number.parseInt(req.params.profileId, 10);
  if (!Number.isInteger(profileId) || profileId <= 0) { res.status(400).json({ error: "Invalid profile id" }); return; }
  const month = typeof req.query.month === "string" ? req.query.month : todayUtc().slice(0, 7);
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) { res.status(400).json({ error: "Invalid month. Use YYYY-MM format." }); return; }
  const [year, monthNumber] = month.split("-").map(Number);
  const nextYear = monthNumber === 12 ? year + 1 : year;
  const nextMonth = monthNumber === 12 ? 1 : monthNumber + 1;
  const monthEnd = `${nextYear}-${String(nextMonth).padStart(2, "0")}-01`;
  const rows = await db.select({ date: animalEscapeGamesTable.dailyDate }).from(animalEscapeGamesTable).where(and(
    eq(animalEscapeGamesTable.profileId, profileId), eq(animalEscapeGamesTable.status, "completed"),
    gte(animalEscapeGamesTable.dailyDate, `${month}-01`), lt(animalEscapeGamesTable.dailyDate, monthEnd),
  ));
  res.json({ month, completedDates: [...new Set(rows.map(({ date }) => date).filter((date): date is string => !!date))] });
});

router.get("/animal-escape-daily-challenge/leaderboard", async (req, res): Promise<void> => {
  const parsedChallengeDate = challengeDateFrom(req.query.date);
  if (parsedChallengeDate === null) { res.status(400).json({ error: "Invalid challenge date" }); return; }
  const challengeDate = parsedChallengeDate ?? todayUtc();
  const date = challengeDate;
  const rows = await db.select({ profileId: animalEscapeGamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
    points: animalEscapeGamesTable.points, score: animalEscapeGamesTable.score, elapsedSeconds: animalEscapeGamesTable.elapsedSeconds })
    .from(animalEscapeGamesTable).innerJoin(profilesTable, and(eq(animalEscapeGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
    .where(and(eq(animalEscapeGamesTable.dailyDate, date), eq(animalEscapeGamesTable.status, "completed")))
    .orderBy(desc(animalEscapeGamesTable.points), asc(animalEscapeGamesTable.elapsedSeconds));
  const bestByPlayer = new Map<number, (typeof rows)[number]>();
  for (const row of rows) if (row.profileId && !bestByPlayer.has(row.profileId)) bestByPlayer.set(row.profileId, row);
  res.json({ date, entries: Array.from(bestByPlayer.values()).slice(0, 25).map((row, index) => ({ rank: index + 1, ...row, points: row.points ?? 0 })) });
});

// Points scale with a speed bonus against par time and rotation efficiency —
// fewer wasted turns and faster solves score higher. Unconnected (gave up)
// rounds still score, but at a reduced rate.
function timeFactor(difficulty: Difficulty, elapsedSeconds: number): number {
  const par = PAR_SECONDS[difficulty];
  if (elapsedSeconds <= par) return 1;
  return Math.max(0.5, par / Math.max(1, elapsedSeconds));
}

function moveFactor(difficulty: Difficulty, _boxes: number, moves: number): number {
  // Fewer moves than par earns the efficiency bonus; clamp wild values.
  const parMoves = PAR_MOVES[difficulty];
  const ratio = Math.min(1.2, parMoves / Math.max(1, moves));
  return 0.6 + 0.4 * Math.min(1, ratio);
}

function calculatePoints(difficulty: Difficulty, _boxes: number, elapsedSeconds: number, moves: number, won: boolean): number {
  const par = PAR_SECONDS[difficulty];
  return scoreLevel({
    game: "animal-escape",
    level: difficulty,
    parSeconds: par,
    timeBonus: speedBonus(par, elapsedSeconds),
    moveBonus: moveRatioBonus(PAR_MOVES[difficulty], moves),
    won,
  });
}

router.post("/animal-escape-games", async (req, res): Promise<void> => {
  const { profileId, difficulty, seed, dailyDate } = req.body as { profileId?: unknown; difficulty?: unknown; seed?: unknown; dailyDate?: unknown };
const parsedDailyDate = dailyDate === undefined ? undefined : challengeDateFrom(dailyDate);
  if (parsedDailyDate === null) { res.status(400).json({ error: "Daily challenge date is invalid or is in the future" }); return; }
  const challengeDate = parsedDailyDate ?? null;
  const diff = normalizeDifficulty(difficulty);
  if (typeof difficulty !== "string" || !DIFFICULTIES.includes(difficulty as Difficulty)) {
    res.status(400).json({ error: "difficulty must be easy, medium, hard, or expert" });
    return;
  }
  if (profileId !== undefined && profileId !== null && (!Number.isInteger(profileId) || (profileId as number) <= 0)) {
    res.status(400).json({ error: "profileId must be a positive integer" });
    return;
  }
  const animalCount = ANIMAL_COUNTS[diff];
  const gameSeed = Number.isInteger(seed) && (seed as number) > 0 ? Math.min(2_147_483_647, seed as number) : randomInt(1, 2_147_483_647);
  if (challengeDate !== null) {
    const config = getDailyConfig(challengeDate);
    if (diff !== config.difficulty || gameSeed !== config.seed) {
      res.status(400).json({ error: "Daily challenge settings do not match today's puzzle" }); return;
    }
  }
  const [game] = await db.insert(animalEscapeGamesTable).values({
    profileId: typeof profileId === "number" ? profileId : null,
    difficulty: diff,
    animals: animalCount,
    seed: gameSeed,
    dailyDate: challengeDate,
    status: "active",
  }).returning();
  res.status(201).json({ id: game.id, seed: gameSeed, animals: animalCount, createdAt: game.createdAt.toISOString() });
});

router.post("/animal-escape-games/:id/complete", async (req, res): Promise<void> => {
  const id = Number.parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: "Invalid game id" });
    return;
  }
  const { elapsedSeconds, moves, score, won } = req.body as { elapsedSeconds?: unknown; moves?: unknown; score?: unknown; won?: unknown };
  if (typeof elapsedSeconds !== "number" || !Number.isFinite(elapsedSeconds) || elapsedSeconds < 0 ||
      typeof moves !== "number" || !Number.isFinite(moves) || moves < 0 ||
      typeof score !== "number" || !Number.isFinite(score) || score < 0 ||
      typeof won !== "boolean") {
    res.status(400).json({ error: "elapsedSeconds, moves, score, and won must be valid" });
    return;
  }

  const [existing] = await db.select().from(animalEscapeGamesTable).where(eq(animalEscapeGamesTable.id, id));
  if (!existing) {
    res.status(404).json({ error: "Game not found" });
    return;
  }
  if (existing.status === "completed") {
    res.json({ points: existing.points ?? 0, xpEarned: existing.xpEarned ?? 0, gemsEarned: existing.gemsEarned ?? 0, elapsedSeconds: existing.elapsedSeconds, moves: existing.moves, score: existing.score, won: existing.won === 1, isPersonalBest: false });
    return;
  }

  const difficulty = DIFFICULTIES.includes(existing.difficulty as Difficulty)
    ? existing.difficulty as Difficulty
    : "medium";
  const animalCount = existing.animals > 0 ? existing.animals : ANIMAL_COUNTS[difficulty];
  const safeElapsed = Math.min(86400, Math.floor(elapsedSeconds));
  const safeMoves = Math.min(10_000_000, Math.floor(moves));
  const safeScore = Math.min(1_000_000_000, Math.floor(score));
  const didWin = won === true;
  const progressRaw = (req.body as { progress?: unknown }).progress;
  const clientProgress = typeof progressRaw === "number" && Number.isFinite(progressRaw) ? Math.min(1, Math.max(0, progressRaw)) : 1;
  const progressFactor = didWin ? 1 : clientProgress;
  const points = Math.round(calculatePoints(difficulty, animalCount, safeElapsed, safeMoves, didWin) * progressFactor);
  const rewardFactor = Math.min(1.5, Math.max(0.5, timeFactor(difficulty, safeElapsed) * moveFactor(difficulty, animalCount, safeMoves)));
  const xpEarned = existing.profileId && didWin ? Math.max(1, Math.round(XP_REWARDS[difficulty] * rewardFactor * progressFactor)) : 0;
  const gemsEarned = existing.profileId && didWin ? Math.max(1, Math.round(GEM_REWARDS[difficulty] * rewardFactor * progressFactor)) : 0;

  let isPersonalBest = false;
  if (existing.profileId) {
    const [best] = await db.select({ score: animalEscapeGamesTable.score })
      .from(animalEscapeGamesTable)
      .where(and(
        eq(animalEscapeGamesTable.profileId, existing.profileId),
        eq(animalEscapeGamesTable.status, "completed"),
        eq(animalEscapeGamesTable.difficulty, difficulty),
      ))
      .orderBy(desc(animalEscapeGamesTable.score))
      .limit(1);
    isPersonalBest = !best || safeScore > (best.score ?? 0);
  }

  const game = await db.transaction(async (tx) => {
    const [completed] = await tx.update(animalEscapeGamesTable).set({
      status: "completed",
      won: didWin ? 1 : 0,
      elapsedSeconds: safeElapsed,
      moves: safeMoves,
      score: safeScore,
      points,
      xpEarned,
      gemsEarned,
      completedAt: new Date(),
    }).where(and(eq(animalEscapeGamesTable.id, id), eq(animalEscapeGamesTable.status, "active"))).returning();
    if (!completed) return null;
    if (existing.profileId && (xpEarned > 0 || gemsEarned > 0)) {
      await tx.update(profilesTable).set({
        gems: sql`gems + ${gemsEarned}`,
        xp: sql`xp + ${xpEarned}`,
      }).where(eq(profilesTable.id, existing.profileId));
    }
    return completed;
  });

  if (!game) {
    const [completed] = await db.select().from(animalEscapeGamesTable).where(eq(animalEscapeGamesTable.id, id));
    if (completed?.status === "completed") {
      res.json({ points: completed.points ?? 0, xpEarned: completed.xpEarned ?? 0, gemsEarned: completed.gemsEarned ?? 0, elapsedSeconds: completed.elapsedSeconds, moves: completed.moves, score: completed.score, won: completed.won === 1, isPersonalBest: false });
      return;
    }
    res.status(404).json({ error: "Game not found or already finished" });
    return;
  }

  await resolveAnimalEscapeChallenge(game.id);
  res.json({ points, xpEarned, gemsEarned, elapsedSeconds: safeElapsed, moves: safeMoves, score: safeScore, won: didWin, isPersonalBest, completedAt: game.completedAt?.toISOString() });
});


router.get("/animal-escape-challenges/invite/:token", async (req, res): Promise<void> => {
  const token = String(req.params.token ?? "").slice(0, 80);
  const [challenge] = await db.select({ id: animalEscapeChallengesTable.id }).from(animalEscapeChallengesTable)
    .where(eq(animalEscapeChallengesTable.shareToken, token));
  if (!challenge) {
    res.status(404).json({ error: "This challenge link is no longer available." });
    return;
  }
  const detail = await formatAnimalEscapeChallenge(challenge.id);
  if (detail && await expireChallengeIfDue(animalEscapeChallengesTable, detail)) {
    detail.status = "expired";
  }
  if (detail && isChallengeRecordHidden(detail)) {
    res.status(410).json({ error: "This challenge link has expired." });
    return;
  }
  res.json(detail);
});

export default router;
