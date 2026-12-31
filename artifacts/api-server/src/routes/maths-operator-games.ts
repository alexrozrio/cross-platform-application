import { Router, type IRouter } from "express";
import { randomInt, randomBytes } from "node:crypto";
import { and, asc, count, desc, eq, gte, isNotNull, lt, or, sum } from "drizzle-orm";
import { sql } from "drizzle-orm";
import { db, profilesTable, mathsOperatorGamesTable, mathsOperatorChallengesTable } from "@workspace/db";
import { expireChallengeIfDue, expireChallengesForProfile, isChallengeRecordHidden, CHALLENGE_INVITATION_TTL_MS, CHALLENGE_ACTIVE_TTL_MS } from "../utils/challenge-lifecycle";
import { challengeDateFrom } from "../utils/daily-date";
import { scoreLevel, speedBonus, moveRatioBonus } from "@workspace/api-zod/level-points";

const router: IRouter = Router();

const DIFFICULTIES = ["easy", "medium", "hard", "expert"] as const;
const QUESTIONS: Record<string, number> = { easy: 10, medium: 12, hard: 15, expert: 20 };

const PAR_SECONDS = { easy: 180, medium: 300, hard: 420, expert: 600 } as const;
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

async function formatMathsOperatorChallenge(id: number) {
  const [challenge] = await db.select().from(mathsOperatorChallengesTable).where(eq(mathsOperatorChallengesTable.id, id));
  if (!challenge) return null;
  const [challenger, challenged, challengerGame, challengedGame] = await Promise.all([
    db.select({ username: profilesTable.username, avatar: profilesTable.avatar, xp: profilesTable.xp }).from(profilesTable).where(eq(profilesTable.id, challenge.challengerId)).then((rows) => rows[0]),
    challenge.challengedId ? db.select({ username: profilesTable.username, avatar: profilesTable.avatar, xp: profilesTable.xp }).from(profilesTable).where(eq(profilesTable.id, challenge.challengedId)).then((rows) => rows[0]) : Promise.resolve(undefined),
    challenge.challengerGameId ? db.select({ points: mathsOperatorGamesTable.points, score: mathsOperatorGamesTable.score, correct: mathsOperatorGamesTable.correct, elapsedSeconds: mathsOperatorGamesTable.elapsedSeconds }).from(mathsOperatorGamesTable).where(eq(mathsOperatorGamesTable.id, challenge.challengerGameId)).then((rows) => rows[0]) : Promise.resolve(undefined),
    challenge.challengedGameId ? db.select({ points: mathsOperatorGamesTable.points, score: mathsOperatorGamesTable.score, correct: mathsOperatorGamesTable.correct, elapsedSeconds: mathsOperatorGamesTable.elapsedSeconds }).from(mathsOperatorGamesTable).where(eq(mathsOperatorGamesTable.id, challenge.challengedGameId)).then((rows) => rows[0]) : Promise.resolve(undefined),
  ]);
  return { ...challenge, challengerUsername: challenger?.username ?? "Player", challengerAvatar: challenger?.avatar ?? null, challengerXp: challenger?.xp ?? 0,
    challengedUsername: challenged?.username ?? "Open Challenge", challengedAvatar: challenged?.avatar ?? null, challengedXp: challenged?.xp ?? 0,
    challengerPoints: challengerGame?.points ?? null, challengedPoints: challengedGame?.points ?? null,
    challengerScore: challengerGame?.score ?? null, challengedScore: challengedGame?.score ?? null,
    challengerCorrect: challengerGame?.correct ?? null, challengedCorrect: challengedGame?.correct ?? null,
    challengerElapsedSeconds: challengerGame?.elapsedSeconds ?? null, challengedElapsedSeconds: challengedGame?.elapsedSeconds ?? null };
}

router.post("/maths-operator-challenges", async (req, res): Promise<void> => {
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
    const [challenge] = await tx.insert(mathsOperatorChallengesTable).values({ challengerId, challengedId, shareToken: randomBytes(16).toString("hex"), difficulty, questions: QUESTIONS[difficulty], seed, expiresAt }).returning({ id: mathsOperatorChallengesTable.id });
    const [game] = await tx.insert(mathsOperatorGamesTable).values({ profileId: challengerId, difficulty, questions: QUESTIONS[difficulty], seed, challengeId: challenge.id, status: "active" }).returning({ id: mathsOperatorGamesTable.id });
    await tx.update(mathsOperatorChallengesTable).set({ challengerGameId: game.id }).where(eq(mathsOperatorChallengesTable.id, challenge.id));
    return { challengeId: challenge.id, gameId: game.id };
  });
  res.status(201).json({ ...(await formatMathsOperatorChallenge(created.challengeId)), gameId: created.gameId });
});

router.get("/maths-operator-challenges/for/:profileId", async (req, res): Promise<void> => {
  const profileId = Number.parseInt(req.params.profileId, 10);
  if (!Number.isInteger(profileId) || profileId <= 0) { res.status(400).json({ error: "Invalid profile id." }); return; }
  await expireChallengesForProfile(mathsOperatorChallengesTable, profileId);
  const rows = await db.select({ id: mathsOperatorChallengesTable.id }).from(mathsOperatorChallengesTable)
    .where(or(eq(mathsOperatorChallengesTable.challengerId, profileId), eq(mathsOperatorChallengesTable.challengedId, profileId)))
    .orderBy(desc(mathsOperatorChallengesTable.createdAt)).limit(50);
  const details = (await Promise.all(rows.map(({ id }) => formatMathsOperatorChallenge(id)))).filter((detail): detail is NonNullable<typeof detail> => !!detail && !isChallengeRecordHidden(detail));
  res.json(details);
});

router.get("/maths-operator-challenges/:id", async (req, res): Promise<void> => {
  const id = Number.parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id <= 0) { res.status(400).json({ error: "Invalid challenge id." }); return; }
  const [challenge] = await db.select().from(mathsOperatorChallengesTable).where(eq(mathsOperatorChallengesTable.id, id));
  if (!challenge) { res.status(404).json({ error: "Challenge not found." }); return; }
  if (await expireChallengeIfDue(mathsOperatorChallengesTable, challenge)) {
    const [updated] = await db.select().from(mathsOperatorChallengesTable).where(eq(mathsOperatorChallengesTable.id, id));
    if (isChallengeRecordHidden(updated ?? { ...challenge, status: "expired" })) { res.status(410).json({ error: "This challenge has expired." }); return; }
  }
  res.json(await formatMathsOperatorChallenge(id));
});

router.patch("/maths-operator-challenges/:id/respond", async (req, res): Promise<void> => {
  const id = Number.parseInt(req.params.id, 10);
  const body = req.body as { profileId?: unknown; action?: unknown };
  const profileId = Number(body.profileId);
  if (!Number.isInteger(id) || id <= 0 || !Number.isInteger(profileId) || profileId <= 0 || !["accept", "decline"].includes(String(body.action))) {
    res.status(400).json({ error: "Invalid challenge response." }); return;
  }
  const [challenge] = await db.select().from(mathsOperatorChallengesTable).where(eq(mathsOperatorChallengesTable.id, id));
  if (!challenge) { res.status(404).json({ error: "Challenge not found." }); return; }
  if (challenge.challengerId === profileId) { res.status(403).json({ error: "You cannot accept your own challenge." }); return; }
  if (challenge.challengedId !== null && challenge.challengedId !== profileId) { res.status(403).json({ error: "This challenge was sent to another player." }); return; }
  if (await expireChallengeIfDue(mathsOperatorChallengesTable, challenge)) { res.status(410).json({ error: "This challenge has expired." }); return; }
  if (challenge.status !== "pending") { res.status(409).json({ error: "This challenge is no longer waiting for a response." }); return; }
  if (body.action === "decline") {
    await db.update(mathsOperatorChallengesTable).set({ status: "declined", challengedId: profileId }).where(eq(mathsOperatorChallengesTable.id, id));
    res.json(await formatMathsOperatorChallenge(id)); return;
  }
  const [game] = await db.transaction(async (tx) => {
    const [created] = await tx.insert(mathsOperatorGamesTable).values({ profileId, difficulty: challenge.difficulty, questions: challenge.questions, seed: challenge.seed, challengeId: challenge.id, status: "active" }).returning();
    await tx.update(mathsOperatorChallengesTable).set({ status: "accepted", challengedId: profileId, challengedGameId: created.id, expiresAt: new Date(challenge.createdAt.getTime() + CHALLENGE_ACTIVE_TTL_MS) }).where(eq(mathsOperatorChallengesTable.id, id));
    return [created];
  });
  res.json({ ...(await formatMathsOperatorChallenge(id)), gameId: game.id });
});

async function resolveMathsOperatorChallenge(gameId: number): Promise<void> {
  const [challenge] = await db.select().from(mathsOperatorChallengesTable).where(or(
    eq(mathsOperatorChallengesTable.challengerGameId, gameId), eq(mathsOperatorChallengesTable.challengedGameId, gameId),
  ));
  if (!challenge || challenge.status !== "accepted" || !challenge.challengerGameId || !challenge.challengedGameId) return;
  const [challengerGame, challengedGame] = await Promise.all([
    db.select().from(mathsOperatorGamesTable).where(eq(mathsOperatorGamesTable.id, challenge.challengerGameId)).then((rows) => rows[0]),
    db.select().from(mathsOperatorGamesTable).where(eq(mathsOperatorGamesTable.id, challenge.challengedGameId!)).then((rows) => rows[0]),
  ]);
  if (challengerGame?.status !== "completed" || challengedGame?.status !== "completed") return;
  const challengerPoints = challengerGame.points ?? 0;
  const challengedPoints = challengedGame.points ?? 0;
  const winnerId = challengerPoints === challengedPoints ? null : challengerPoints > challengedPoints ? challenge.challengerId : challenge.challengedId;
  await db.transaction(async (tx) => {
    const [updated] = await tx.update(mathsOperatorChallengesTable).set({ status: "completed", winnerId })
      .where(and(eq(mathsOperatorChallengesTable.id, challenge.id), eq(mathsOperatorChallengesTable.status, "accepted"))).returning({ id: mathsOperatorChallengesTable.id });
    if (!updated) return;
    if (winnerId) await tx.update(profilesTable).set({ gems: sql`gems + 10` }).where(eq(profilesTable.id, winnerId));
    else {
      await tx.update(profilesTable).set({ gems: sql`gems + 2` }).where(eq(profilesTable.id, challenge.challengerId));
      if (challenge.challengedId) await tx.update(profilesTable).set({ gems: sql`gems + 2` }).where(eq(profilesTable.id, challenge.challengedId));
    }
  });
}

router.get("/maths-operator-games/leaderboard", async (_req, res): Promise<void> => {
  const rows = await db.select({
    profileId: mathsOperatorGamesTable.profileId,
    username: profilesTable.username,
    avatar: profilesTable.avatar,
    xp: profilesTable.xp,
    totalPoints: sum(mathsOperatorGamesTable.points),
    gamesPlayed: count(),
  })
    .from(mathsOperatorGamesTable)
    .innerJoin(profilesTable, and(eq(mathsOperatorGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
    .where(and(eq(mathsOperatorGamesTable.status, "completed"), isNotNull(mathsOperatorGamesTable.profileId)))
    .groupBy(mathsOperatorGamesTable.profileId, profilesTable.username, profilesTable.avatar, profilesTable.xp)
    .orderBy(desc(sum(mathsOperatorGamesTable.points)))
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

router.get("/maths-operator-daily-challenge", (req, res): void => {
  const parsedChallengeDate = challengeDateFrom(req.query.date);
  if (parsedChallengeDate === null) { res.status(400).json({ error: "Invalid challenge date" }); return; }
  const challengeDate = parsedChallengeDate ?? todayUtc();
  res.json(getDailyConfig(challengeDate));
});

router.get("/maths-operator-daily-challenge/status/:profileId", async (req, res): Promise<void> => {
  const parsedChallengeDate = challengeDateFrom(req.query.date);
  if (parsedChallengeDate === null) { res.status(400).json({ error: "Invalid challenge date" }); return; }
  const challengeDate = parsedChallengeDate ?? todayUtc();
  const profileId = Number.parseInt(req.params.profileId, 10);
  if (!Number.isInteger(profileId) || profileId <= 0) { res.status(400).json({ error: "Invalid profile id" }); return; }
  const games = await db.select({ points: mathsOperatorGamesTable.points, score: mathsOperatorGamesTable.score })
    .from(mathsOperatorGamesTable).where(and(eq(mathsOperatorGamesTable.profileId, profileId), eq(mathsOperatorGamesTable.dailyDate, challengeDate), eq(mathsOperatorGamesTable.status, "completed")));
  const best = games.reduce<typeof games[number] | null>((current, game) => !current || (game.points ?? 0) > (current.points ?? 0) ? game : current, null);
  res.json({ date: challengeDate, completed: games.length > 0, attempts: games.length, bestPoints: best?.points ?? null });
});

router.get("/maths-operator-daily-challenge/history/:profileId", async (req, res): Promise<void> => {
  const profileId = Number.parseInt(req.params.profileId, 10);
  if (!Number.isInteger(profileId) || profileId <= 0) { res.status(400).json({ error: "Invalid profile id" }); return; }
  const month = typeof req.query.month === "string" ? req.query.month : todayUtc().slice(0, 7);
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) { res.status(400).json({ error: "Invalid month. Use YYYY-MM format." }); return; }
  const [year, monthNumber] = month.split("-").map(Number);
  const nextYear = monthNumber === 12 ? year + 1 : year;
  const nextMonth = monthNumber === 12 ? 1 : monthNumber + 1;
  const monthEnd = `${nextYear}-${String(nextMonth).padStart(2, "0")}-01`;
  const rows = await db.select({ date: mathsOperatorGamesTable.dailyDate }).from(mathsOperatorGamesTable).where(and(
    eq(mathsOperatorGamesTable.profileId, profileId), eq(mathsOperatorGamesTable.status, "completed"),
    gte(mathsOperatorGamesTable.dailyDate, `${month}-01`), lt(mathsOperatorGamesTable.dailyDate, monthEnd),
  ));
  res.json({ month, completedDates: [...new Set(rows.map(({ date }) => date).filter((date): date is string => !!date))] });
});

router.get("/maths-operator-daily-challenge/leaderboard", async (req, res): Promise<void> => {
  const parsedChallengeDate = challengeDateFrom(req.query.date);
  if (parsedChallengeDate === null) { res.status(400).json({ error: "Invalid challenge date" }); return; }
  const challengeDate = parsedChallengeDate ?? todayUtc();
  const date = challengeDate;
  const rows = await db.select({ profileId: mathsOperatorGamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
    points: mathsOperatorGamesTable.points, score: mathsOperatorGamesTable.score, correct: mathsOperatorGamesTable.correct, elapsedSeconds: mathsOperatorGamesTable.elapsedSeconds })
    .from(mathsOperatorGamesTable).innerJoin(profilesTable, and(eq(mathsOperatorGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
    .where(and(eq(mathsOperatorGamesTable.dailyDate, date), eq(mathsOperatorGamesTable.status, "completed")))
    .orderBy(desc(mathsOperatorGamesTable.points), asc(mathsOperatorGamesTable.elapsedSeconds));
  const bestByPlayer = new Map<number, (typeof rows)[number]>();
  for (const row of rows) if (row.profileId && !bestByPlayer.has(row.profileId)) bestByPlayer.set(row.profileId, row);
  res.json({ date, entries: Array.from(bestByPlayer.values()).slice(0, 25).map((row, index) => ({ rank: index + 1, ...row, points: row.points ?? 0 })) });
});

// Points scale with accuracy (correct answers), a speed bonus against par
// time, and attempt efficiency (fewer wrong guesses score higher).
function accuracyFactor(questions: number, correct: number): number {
  if (questions <= 0) return 0.2;
  return 0.3 + 0.7 * Math.min(1, Math.max(0, correct / questions));
}

function performanceFactor(difficulty: Difficulty, elapsedSeconds: number, wrongAttempts: number, questions: number): number {
  const timeBonus = Math.max(0, (PAR_SECONDS[difficulty] - elapsedSeconds) / PAR_SECONDS[difficulty]) * 0.5;
  const efficiency = questions / Math.max(questions, questions + wrongAttempts);
  const attemptFactor = 0.7 + 0.3 * efficiency;
  return (1 + timeBonus) * attemptFactor;
}

function calculatePoints(difficulty: Difficulty, questions: number, correct: number, elapsedSeconds: number, wrongAttempts: number, finished = true): number {
  const par = PAR_SECONDS[difficulty];
  const accuracy = questions <= 0 ? 0 : Math.min(1, Math.max(0, correct / questions));
  return scoreLevel({
    game: "maths-operator",
    level: difficulty,
    parSeconds: par,
    efficiency: accuracy,
    timeBonus: speedBonus(par, elapsedSeconds),
    moveBonus: moveRatioBonus(questions, questions + wrongAttempts),
    won: finished,
  });
}

router.post("/maths-operator-games", async (req, res): Promise<void> => {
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
  const questionCount = QUESTIONS[diff];
  const gameSeed = Number.isInteger(seed) && (seed as number) > 0 ? Math.min(2_147_483_647, seed as number) : randomInt(1, 2_147_483_647);
  if (challengeDate !== null) {
    const config = getDailyConfig(challengeDate);
    if (diff !== config.difficulty || gameSeed !== config.seed) {
      res.status(400).json({ error: "Daily challenge settings do not match today's puzzle" }); return;
    }
  }
  const [game] = await db.insert(mathsOperatorGamesTable).values({
    profileId: typeof profileId === "number" ? profileId : null,
    difficulty: diff,
    questions: questionCount,
    seed: gameSeed,
    dailyDate: challengeDate,
    status: "active",
  }).returning();
  res.status(201).json({ id: game.id, seed: gameSeed, questions: questionCount, createdAt: game.createdAt.toISOString() });
});

router.post("/maths-operator-games/:id/complete", async (req, res): Promise<void> => {
  const id = Number.parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: "Invalid game id" });
    return;
  }
  const { elapsedSeconds, correct, wrongAttempts, score } = req.body as { elapsedSeconds?: unknown; correct?: unknown; wrongAttempts?: unknown; score?: unknown };
  if (typeof elapsedSeconds !== "number" || !Number.isFinite(elapsedSeconds) || elapsedSeconds < 0 ||
      typeof correct !== "number" || !Number.isFinite(correct) || correct < 0 ||
      typeof wrongAttempts !== "number" || !Number.isFinite(wrongAttempts) || wrongAttempts < 0 ||
      typeof score !== "number" || !Number.isFinite(score) || score < 0) {
    res.status(400).json({ error: "elapsedSeconds, correct, wrongAttempts, and score must be valid" });
    return;
  }

  const [existing] = await db.select().from(mathsOperatorGamesTable).where(eq(mathsOperatorGamesTable.id, id));
  if (!existing) {
    res.status(404).json({ error: "Game not found" });
    return;
  }
  const totalQuestions = existing.questions > 0 ? existing.questions : QUESTIONS[normalizeDifficulty(existing.difficulty)];
  if (existing.status === "completed") {
    res.json({ points: existing.points ?? 0, xpEarned: existing.xpEarned ?? 0, gemsEarned: existing.gemsEarned ?? 0, elapsedSeconds: existing.elapsedSeconds, correct: existing.correct, wrongAttempts: existing.wrongAttempts, score: existing.score, won: (existing.xpEarned ?? 0) > 0 });
    return;
  }

  const difficulty = DIFFICULTIES.includes(existing.difficulty as Difficulty)
    ? existing.difficulty as Difficulty
    : "medium";
  const safeElapsed = Math.min(86400, Math.floor(elapsedSeconds));
  const safeCorrect = Math.min(totalQuestions, Math.floor(correct));
  const safeWrong = Math.min(100000, Math.floor(wrongAttempts));
  const safeScore = Math.min(1_000_000_000, Math.floor(score));
  const progressRaw = (req.body as { progress?: unknown }).progress;
  const clientProgress = typeof progressRaw === "number" && Number.isFinite(progressRaw) ? Math.min(1, Math.max(0, progressRaw)) : 1;
  const progressFactor = clientProgress;
  const finishedRaw = (req.body as { finished?: unknown }).finished;
  const finished = finishedRaw === true || clientProgress >= 0.999;
  const points = calculatePoints(difficulty, totalQuestions, safeCorrect, safeElapsed, safeWrong, finished);
  const rewardFactor = Math.min(1.5, Math.max(0.5, performanceFactor(difficulty, safeElapsed, safeWrong, totalQuestions) * accuracyFactor(totalQuestions, safeCorrect)));
  const xpEarned = existing.profileId && finished ? Math.max(1, Math.round(XP_REWARDS[difficulty] * rewardFactor * progressFactor)) : 0;
  const gemsEarned = existing.profileId && finished ? Math.max(1, Math.round(GEM_REWARDS[difficulty] * rewardFactor * progressFactor)) : 0;
  const won = finished;

  let isPersonalBest = false;
  if (existing.profileId) {
    const [best] = await db.select({ score: mathsOperatorGamesTable.score })
      .from(mathsOperatorGamesTable)
      .where(and(
        eq(mathsOperatorGamesTable.profileId, existing.profileId),
        eq(mathsOperatorGamesTable.status, "completed"),
        eq(mathsOperatorGamesTable.difficulty, difficulty),
      ))
      .orderBy(desc(mathsOperatorGamesTable.score))
      .limit(1);
    isPersonalBest = !best || safeScore > (best.score ?? 0);
  }

  const game = await db.transaction(async (tx) => {
    const [completed] = await tx.update(mathsOperatorGamesTable).set({
      status: "completed",
      elapsedSeconds: safeElapsed,
      correct: safeCorrect,
      wrongAttempts: safeWrong,
      score: safeScore,
      points,
      xpEarned,
      gemsEarned,
      completedAt: new Date(),
    }).where(and(eq(mathsOperatorGamesTable.id, id), eq(mathsOperatorGamesTable.status, "active"))).returning();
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
    const [completed] = await db.select().from(mathsOperatorGamesTable).where(eq(mathsOperatorGamesTable.id, id));
    if (completed?.status === "completed") {
      res.json({ points: completed.points ?? 0, xpEarned: completed.xpEarned ?? 0, gemsEarned: completed.gemsEarned ?? 0, elapsedSeconds: completed.elapsedSeconds, correct: completed.correct, wrongAttempts: completed.wrongAttempts, score: completed.score, won: (completed.xpEarned ?? 0) > 0 });
      return;
    }
    res.status(404).json({ error: "Game not found or already finished" });
    return;
  }

  await resolveMathsOperatorChallenge(game.id);
  res.json({ points, xpEarned, gemsEarned, elapsedSeconds: safeElapsed, correct: safeCorrect, wrongAttempts: safeWrong, score: safeScore, won, isPersonalBest, completedAt: game.completedAt?.toISOString() });
});


router.get("/maths-operator-challenges/invite/:token", async (req, res): Promise<void> => {
  const token = String(req.params.token ?? "").slice(0, 80);
  const [challenge] = await db.select({ id: mathsOperatorChallengesTable.id }).from(mathsOperatorChallengesTable)
    .where(eq(mathsOperatorChallengesTable.shareToken, token));
  if (!challenge) {
    res.status(404).json({ error: "This challenge link is no longer available." });
    return;
  }
  const detail = await formatMathsOperatorChallenge(challenge.id);
  if (detail && await expireChallengeIfDue(mathsOperatorChallengesTable, detail)) {
    detail.status = "expired";
  }
  if (detail && isChallengeRecordHidden(detail)) {
    res.status(410).json({ error: "This challenge link has expired." });
    return;
  }
  res.json(detail);
});

export default router;
