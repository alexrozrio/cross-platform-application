import { Router, type IRouter } from "express";
import { randomInt, randomBytes } from "node:crypto";
import { and, asc, count, desc, eq, gte, isNotNull, lt, or, sum } from "drizzle-orm";
import { sql } from "drizzle-orm";
import { db, profilesTable, typingRushGamesTable, typingRushChallengesTable } from "@workspace/db";
import { expireChallengeIfDue, expireChallengesForProfile, isChallengeRecordHidden, CHALLENGE_INVITATION_TTL_MS, CHALLENGE_ACTIVE_TTL_MS } from "../utils/challenge-lifecycle";
import { challengeDateFrom } from "../utils/daily-date";

const router: IRouter = Router();

const DIFFICULTIES = ["easy", "medium", "hard", "expert"] as const;
type Difficulty = (typeof DIFFICULTIES)[number];

// Mirrors artifacts/sudoku-game/src/lib/typing-rush.ts scoring constants.
const DURATION_SECONDS = { easy: 90, medium: 120, hard: 180, expert: 240 } as const;
const TARGET_PROMPTS = { easy: 12, medium: 14, hard: 10, expert: 10 } as const;
const BASE_POINTS = { easy: 300, medium: 500, hard: 800, expert: 1400 } as const;
const UNIT_POINTS = { easy: 20, medium: 30, hard: 50, expert: 70 } as const;
const TIME_BONUS_RATE = { easy: 0.6, medium: 0.75, hard: 0.9, expert: 1 } as const;
const ACCURACY_FLOOR = { easy: 0.92, medium: 0.8, hard: 0.9, expert: 0.75 } as const;
const XP_REWARDS = { easy: 1, medium: 2, hard: 3, expert: 4 } as const;
const GEM_REWARDS = { easy: 1, medium: 2, hard: 3, expert: 5 } as const;
const MAX_TIME_HINTS = 3;
const MAX_CORRECT_CHARS = 5000;

function todayUtc(): string { return new Date().toISOString().slice(0, 10); }
function getDailyConfig(date: string) {
  const seed = Number(date.replaceAll("-", ""));
  return { date, difficulty: DIFFICULTIES[seed % DIFFICULTIES.length], seed };
}

async function formatTypingRushChallenge(id: number) {
  const [challenge] = await db.select().from(typingRushChallengesTable).where(eq(typingRushChallengesTable.id, id));
  if (!challenge) return null;
  const [challenger, challenged, challengerGame, challengedGame] = await Promise.all([
    db.select({ username: profilesTable.username, avatar: profilesTable.avatar, xp: profilesTable.xp }).from(profilesTable).where(eq(profilesTable.id, challenge.challengerId)).then((rows) => rows[0]),
    challenge.challengedId ? db.select({ username: profilesTable.username, avatar: profilesTable.avatar, xp: profilesTable.xp }).from(profilesTable).where(eq(profilesTable.id, challenge.challengedId)).then((rows) => rows[0]) : Promise.resolve(undefined),
    challenge.challengerGameId ? db.select({ points: typingRushGamesTable.points, elapsedSeconds: typingRushGamesTable.elapsedSeconds, promptsCompleted: typingRushGamesTable.promptsCompleted }).from(typingRushGamesTable).where(eq(typingRushGamesTable.id, challenge.challengerGameId)).then((rows) => rows[0]) : Promise.resolve(undefined),
    challenge.challengedGameId ? db.select({ points: typingRushGamesTable.points, elapsedSeconds: typingRushGamesTable.elapsedSeconds, promptsCompleted: typingRushGamesTable.promptsCompleted }).from(typingRushGamesTable).where(eq(typingRushGamesTable.id, challenge.challengedGameId)).then((rows) => rows[0]) : Promise.resolve(undefined),
  ]);
  return { ...challenge, challengerUsername: challenger?.username ?? "Player", challengerAvatar: challenger?.avatar ?? null, challengerXp: challenger?.xp ?? 0,
    challengedUsername: challenged?.username ?? "Open Challenge", challengedAvatar: challenged?.avatar ?? null, challengedXp: challenged?.xp ?? 0,
    challengerPoints: challengerGame?.points ?? null, challengedPoints: challengedGame?.points ?? null,
    challengerElapsedSeconds: challengerGame?.elapsedSeconds ?? null, challengedElapsedSeconds: challengedGame?.elapsedSeconds ?? null,
    challengerPromptsCompleted: challengerGame?.promptsCompleted ?? null, challengedPromptsCompleted: challengedGame?.promptsCompleted ?? null };
}

router.post("/typing-rush-challenges", async (req, res): Promise<void> => {
  const body = req.body as { challengerId?: unknown; challengedId?: unknown; difficulty?: unknown };
  const challengerId = Number(body.challengerId);
  const challengedId = body.challengedId === undefined || body.challengedId === null ? null : Number(body.challengedId);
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
    const [challenge] = await tx.insert(typingRushChallengesTable).values({ challengerId, challengedId, shareToken: randomBytes(16).toString("hex"), difficulty: body.difficulty as string, seed, expiresAt }).returning({ id: typingRushChallengesTable.id });
    const [game] = await tx.insert(typingRushGamesTable).values({ profileId: challengerId, difficulty: body.difficulty as string, challengeId: challenge.id, status: "active" }).returning({ id: typingRushGamesTable.id });
    await tx.update(typingRushChallengesTable).set({ challengerGameId: game.id }).where(eq(typingRushChallengesTable.id, challenge.id));
    return { challengeId: challenge.id, gameId: game.id };
  });
  res.status(201).json({ ...(await formatTypingRushChallenge(created.challengeId)), gameId: created.gameId });
});

router.get("/typing-rush-challenges/for/:profileId", async (req, res): Promise<void> => {
  const profileId = Number.parseInt(req.params.profileId, 10);
  if (!Number.isInteger(profileId) || profileId <= 0) { res.status(400).json({ error: "Invalid profile id." }); return; }
  await expireChallengesForProfile(typingRushChallengesTable, profileId);
  const rows = await db.select({ id: typingRushChallengesTable.id }).from(typingRushChallengesTable)
    .where(or(eq(typingRushChallengesTable.challengerId, profileId), eq(typingRushChallengesTable.challengedId, profileId)))
    .orderBy(desc(typingRushChallengesTable.createdAt)).limit(50);
  const details = (await Promise.all(rows.map(({ id }) => formatTypingRushChallenge(id)))).filter((detail): detail is NonNullable<typeof detail> => !!detail && !isChallengeRecordHidden(detail));
  res.json(details);
});

router.get("/typing-rush-challenges/invite/:token", async (req, res): Promise<void> => {
  const token = String(req.params.token ?? "").slice(0, 80);
  const [challenge] = await db.select({ id: typingRushChallengesTable.id }).from(typingRushChallengesTable)
    .where(eq(typingRushChallengesTable.shareToken, token));
  if (!challenge) {
    res.status(404).json({ error: "This challenge link is no longer available." });
    return;
  }
  const detail = await formatTypingRushChallenge(challenge.id);
  if (detail && await expireChallengeIfDue(typingRushChallengesTable, detail)) {
    detail.status = "expired";
  }
  if (detail && isChallengeRecordHidden(detail)) {
    res.status(410).json({ error: "This challenge link has expired." });
    return;
  }
  res.json(detail);
});

router.get("/typing-rush-challenges/:id", async (req, res): Promise<void> => {
  const id = Number.parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id <= 0) { res.status(400).json({ error: "Invalid challenge id." }); return; }
  const [challenge] = await db.select().from(typingRushChallengesTable).where(eq(typingRushChallengesTable.id, id));
  if (!challenge) { res.status(404).json({ error: "Challenge not found." }); return; }
  if (await expireChallengeIfDue(typingRushChallengesTable, challenge)) {
    const [updated] = await db.select().from(typingRushChallengesTable).where(eq(typingRushChallengesTable.id, id));
    if (isChallengeRecordHidden(updated ?? { ...challenge, status: "expired" })) { res.status(410).json({ error: "This challenge has expired." }); return; }
  }
  res.json(await formatTypingRushChallenge(id));
});

router.patch("/typing-rush-challenges/:id/respond", async (req, res): Promise<void> => {
  const id = Number.parseInt(req.params.id, 10);
  const body = req.body as { profileId?: unknown; action?: unknown };
  const profileId = Number(body.profileId);
  if (!Number.isInteger(id) || id <= 0 || !Number.isInteger(profileId) || profileId <= 0 || !["accept", "decline"].includes(String(body.action))) {
    res.status(400).json({ error: "Invalid challenge response." }); return;
  }
  const [challenge] = await db.select().from(typingRushChallengesTable).where(eq(typingRushChallengesTable.id, id));
  if (!challenge) { res.status(404).json({ error: "Challenge not found." }); return; }
  if (challenge.challengerId === profileId) { res.status(403).json({ error: "You cannot accept your own challenge." }); return; }
  if (challenge.challengedId !== null && challenge.challengedId !== profileId) { res.status(403).json({ error: "This challenge was sent to another player." }); return; }
  if (await expireChallengeIfDue(typingRushChallengesTable, challenge)) { res.status(410).json({ error: "This challenge has expired." }); return; }
  if (challenge.status !== "pending") { res.status(409).json({ error: "This challenge is no longer waiting for a response." }); return; }
  if (body.action === "decline") {
    await db.update(typingRushChallengesTable).set({ status: "declined", challengedId: profileId }).where(eq(typingRushChallengesTable.id, id));
    res.json(await formatTypingRushChallenge(id)); return;
  }
  const [game] = await db.transaction(async (tx) => {
    const [created] = await tx.insert(typingRushGamesTable).values({ profileId, difficulty: challenge.difficulty, challengeId: challenge.id, status: "active" }).returning();
    await tx.update(typingRushChallengesTable).set({ status: "accepted", challengedId: profileId, challengedGameId: created.id, expiresAt: new Date(challenge.createdAt.getTime() + CHALLENGE_ACTIVE_TTL_MS) }).where(eq(typingRushChallengesTable.id, id));
    return [created];
  });
  res.json({ ...(await formatTypingRushChallenge(id)), gameId: game.id });
});

async function resolveTypingRushChallenge(gameId: number): Promise<void> {
  const [challenge] = await db.select().from(typingRushChallengesTable).where(or(
    eq(typingRushChallengesTable.challengerGameId, gameId), eq(typingRushChallengesTable.challengedGameId, gameId),
  ));
  if (!challenge || challenge.status !== "accepted" || !challenge.challengerGameId || !challenge.challengedGameId) return;
  const [challengerGame, challengedGame] = await Promise.all([
    db.select().from(typingRushGamesTable).where(eq(typingRushGamesTable.id, challenge.challengerGameId)).then((rows) => rows[0]),
    db.select().from(typingRushGamesTable).where(eq(typingRushGamesTable.id, challenge.challengedGameId!)).then((rows) => rows[0]),
  ]);
  if (challengerGame?.status !== "completed" || challengedGame?.status !== "completed") return;
  const challengerPoints = challengerGame.points ?? 0;
  const challengedPoints = challengedGame.points ?? 0;
  const winnerId = challengerPoints === challengedPoints ? null : challengerPoints > challengedPoints ? challenge.challengerId : challenge.challengedId;
  await db.transaction(async (tx) => {
    const [updated] = await tx.update(typingRushChallengesTable).set({ status: "completed", winnerId })
      .where(and(eq(typingRushChallengesTable.id, challenge.id), eq(typingRushChallengesTable.status, "accepted"))).returning({ id: typingRushChallengesTable.id });
    if (!updated) return;
    if (winnerId) await tx.update(profilesTable).set({ gems: sql`gems + 10` }).where(eq(profilesTable.id, winnerId));
    else {
      await tx.update(profilesTable).set({ gems: sql`gems + 2` }).where(eq(profilesTable.id, challenge.challengerId));
      if (challenge.challengedId) await tx.update(profilesTable).set({ gems: sql`gems + 2` }).where(eq(profilesTable.id, challenge.challengedId));
    }
  });
}

router.get("/typing-rush-games/leaderboard", async (_req, res): Promise<void> => {
  const rows = await db.select({
    profileId: typingRushGamesTable.profileId,
    username: profilesTable.username,
    avatar: profilesTable.avatar,
    xp: profilesTable.xp,
    totalPoints: sum(typingRushGamesTable.points),
    gamesPlayed: count(),
  })
    .from(typingRushGamesTable)
    .innerJoin(profilesTable, and(eq(typingRushGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
    .where(and(eq(typingRushGamesTable.status, "completed"), isNotNull(typingRushGamesTable.profileId)))
    .groupBy(typingRushGamesTable.profileId, profilesTable.username, profilesTable.avatar, profilesTable.xp)
    .orderBy(desc(sum(typingRushGamesTable.points)))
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

router.get("/typing-rush-daily-challenge", (req, res): void => {
  const parsedChallengeDate = challengeDateFrom(req.query.date);
  if (parsedChallengeDate === null) { res.status(400).json({ error: "Invalid challenge date" }); return; }
  const challengeDate = parsedChallengeDate ?? todayUtc();
  res.json(getDailyConfig(challengeDate));
});

router.get("/typing-rush-daily-challenge/status/:profileId", async (req, res): Promise<void> => {
  const parsedChallengeDate = challengeDateFrom(req.query.date);
  if (parsedChallengeDate === null) { res.status(400).json({ error: "Invalid challenge date" }); return; }
  const challengeDate = parsedChallengeDate ?? todayUtc();
  const profileId = Number.parseInt(req.params.profileId, 10);
  if (!Number.isInteger(profileId) || profileId <= 0) { res.status(400).json({ error: "Invalid profile id." }); return; }
  const games = await db.select({ points: typingRushGamesTable.points, elapsedSeconds: typingRushGamesTable.elapsedSeconds })
    .from(typingRushGamesTable).where(and(eq(typingRushGamesTable.profileId, profileId), eq(typingRushGamesTable.dailyDate, challengeDate), eq(typingRushGamesTable.status, "completed")));
  const best = games.reduce<typeof games[number] | null>((current, game) => !current || (game.points ?? 0) > (current.points ?? 0) ? game : current, null);
  res.json({ date: challengeDate, completed: games.length > 0, attempts: games.length, bestPoints: best?.points ?? null });
});

router.get("/typing-rush-daily-challenge/history/:profileId", async (req, res): Promise<void> => {
  const profileId = Number.parseInt(req.params.profileId, 10);
  if (!Number.isInteger(profileId) || profileId <= 0) { res.status(400).json({ error: "Invalid profile id." }); return; }
  const month = typeof req.query.month === "string" ? req.query.month : todayUtc().slice(0, 7);
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) { res.status(400).json({ error: "Invalid month. Use YYYY-MM format." }); return; }
  const [year, monthNumber] = month.split("-").map(Number);
  const nextYear = monthNumber === 12 ? year + 1 : year;
  const nextMonth = monthNumber === 12 ? 1 : monthNumber + 1;
  const monthEnd = `${nextYear}-${String(nextMonth).padStart(2, "0")}-01`;
  const rows = await db.select({ date: typingRushGamesTable.dailyDate }).from(typingRushGamesTable).where(and(
    eq(typingRushGamesTable.profileId, profileId), eq(typingRushGamesTable.status, "completed"),
    gte(typingRushGamesTable.dailyDate, `${month}-01`), lt(typingRushGamesTable.dailyDate, monthEnd),
  ));
  res.json({ month, completedDates: [...new Set(rows.map(({ date }) => date).filter((date): date is string => !!date))] });
});

router.get("/typing-rush-daily-challenge/leaderboard", async (req, res): Promise<void> => {
  const parsedChallengeDate = challengeDateFrom(req.query.date);
  if (parsedChallengeDate === null) { res.status(400).json({ error: "Invalid challenge date" }); return; }
  const date = parsedChallengeDate ?? todayUtc();
  const rows = await db.select({ profileId: typingRushGamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
    points: typingRushGamesTable.points, elapsedSeconds: typingRushGamesTable.elapsedSeconds })
    .from(typingRushGamesTable).innerJoin(profilesTable, and(eq(typingRushGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
    .where(and(eq(typingRushGamesTable.dailyDate, date), eq(typingRushGamesTable.status, "completed")))
    .orderBy(desc(typingRushGamesTable.points), asc(typingRushGamesTable.elapsedSeconds));
  const bestByPlayer = new Map<number, (typeof rows)[number]>();
  for (const row of rows) if (row.profileId && !bestByPlayer.has(row.profileId)) bestByPlayer.set(row.profileId, row);
  res.json({ date, entries: Array.from(bestByPlayer.values()).slice(0, 25).map((row, index) => ({ rank: index + 1, ...row, points: row.points ?? 0 })) });
});

// Mirrors typingRushScore in the frontend engine: base points for completed
// prompts and typed characters, lenient accuracy factor, a speed bonus for
// finishing early, and a light hint penalty. Minimum 10 points for progress.
function calculatePoints(
  difficulty: Difficulty,
  elapsedSeconds: number,
  completedPrompts: number,
  correctChars: number,
  mistakes: number,
  tipsUsed: number,
): number {
  const duration = DURATION_SECONDS[difficulty];
  const target = TARGET_PROMPTS[difficulty];
  const completed = Math.min(target, Math.max(0, Math.floor(completedPrompts)));
  const chars = Math.max(0, Math.floor(correctChars));
  const errors = Math.max(0, Math.floor(mistakes));
  const hints = Math.max(0, Math.floor(tipsUsed));
  const elapsed = Math.max(0, Math.min(duration + MAX_TIME_HINTS * 5, elapsedSeconds));
  const won = completed >= target;
  const totalChars = chars + errors;
  const accuracy = totalChars === 0 ? 1 : Math.min(1, Math.max(0, chars) / totalChars);
  const accuracyFactor = ACCURACY_FLOOR[difficulty] + (1 - ACCURACY_FLOOR[difficulty]) * accuracy;
  const base = completed * UNIT_POINTS[difficulty] + chars;
  const timeSaved = won ? Math.max(0, duration - elapsed) : 0;
  const timeBonus = won ? Math.round(BASE_POINTS[difficulty] * (timeSaved / duration) * TIME_BONUS_RATE[difficulty]) : 0;
  const hintFactor = Math.max(0.7, 1 - hints * 0.1);
  const raw = Math.round(base * accuracyFactor * hintFactor + timeBonus);
  return base > 0 ? Math.max(10, raw) : 0;
}

router.post("/typing-rush-games", async (req, res): Promise<void> => {
  const { profileId, difficulty, dailyDate } = req.body as { profileId?: unknown; difficulty?: unknown; dailyDate?: unknown };
  const parsedDailyDate = dailyDate === undefined ? undefined : challengeDateFrom(dailyDate);
  if (parsedDailyDate === null) { res.status(400).json({ error: "Daily challenge date is invalid or is in the future" }); return; }
  const challengeDate = parsedDailyDate ?? null;
  if (typeof difficulty !== "string" || !DIFFICULTIES.includes(difficulty as Difficulty)) {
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
  const [game] = await db.insert(typingRushGamesTable).values({
    profileId: typeof profileId === "number" ? profileId : null,
    difficulty,
    dailyDate: challengeDate,
    status: "active",
  }).returning();
  res.status(201).json({ id: game.id, createdAt: game.createdAt.toISOString() });
});

router.post("/typing-rush-games/:id/complete", async (req, res): Promise<void> => {
  const id = Number.parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: "Invalid game id" });
    return;
  }
  const { elapsedSeconds, completedPrompts, correctChars, mistakes, skipped, tipsUsed } = req.body as {
    elapsedSeconds?: unknown; completedPrompts?: unknown; correctChars?: unknown; mistakes?: unknown; skipped?: unknown; tipsUsed?: unknown;
  };
  if (typeof elapsedSeconds !== "number" || !Number.isFinite(elapsedSeconds) || elapsedSeconds < 0 ||
      typeof completedPrompts !== "number" || !Number.isFinite(completedPrompts) || completedPrompts < 0 ||
      typeof correctChars !== "number" || !Number.isFinite(correctChars) || correctChars < 0 ||
      typeof mistakes !== "number" || !Number.isFinite(mistakes) || mistakes < 0 ||
      typeof skipped !== "number" || !Number.isFinite(skipped) || skipped < 0 ||
      typeof tipsUsed !== "number" || !Number.isFinite(tipsUsed) || tipsUsed < 0) {
    res.status(400).json({ error: "elapsedSeconds and typing counters must be non-negative numbers" });
    return;
  }

  const [existing] = await db.select().from(typingRushGamesTable).where(eq(typingRushGamesTable.id, id));
  if (!existing) {
    res.status(404).json({ error: "Game not found" });
    return;
  }
  const completedPayload = (game: typeof existing) => ({
    points: game.points ?? 0, xpEarned: game.xpEarned ?? 0, gemsEarned: game.gemsEarned ?? 0,
    elapsedSeconds: game.elapsedSeconds, promptsCompleted: game.promptsCompleted, correctChars: game.correctChars,
    mistakes: game.mistakes, skipped: game.skipped, tipsUsed: game.tipsUsed,
  });
  if (existing.status === "completed") {
    res.json(completedPayload(existing));
    return;
  }

  const difficulty = DIFFICULTIES.includes(existing.difficulty as Difficulty) ? existing.difficulty as Difficulty : "easy";
  const safeElapsed = Math.min(DURATION_SECONDS[difficulty] + MAX_TIME_HINTS * 5, Math.floor(elapsedSeconds));
  const safeCompleted = Math.min(TARGET_PROMPTS[difficulty], Math.floor(completedPrompts));
  const safeChars = Math.min(MAX_CORRECT_CHARS, Math.floor(correctChars));
  const safeMistakes = Math.min(100000, Math.floor(mistakes));
  const safeSkipped = Math.min(100, Math.floor(skipped));
  const safeTips = Math.min(MAX_TIME_HINTS, Math.floor(tipsUsed));
  const points = calculatePoints(difficulty, safeElapsed, safeCompleted, safeChars, safeMistakes, safeTips);
  const earnedRewards = existing.profileId !== null && safeCompleted > 0;
  const xpEarned = earnedRewards ? XP_REWARDS[difficulty] : 0;
  const gemsEarned = earnedRewards ? GEM_REWARDS[difficulty] : 0;

  let isPersonalBest = false;
  if (existing.profileId) {
    const [best] = await db.select({ points: typingRushGamesTable.points })
      .from(typingRushGamesTable)
      .where(and(
        eq(typingRushGamesTable.profileId, existing.profileId),
        eq(typingRushGamesTable.status, "completed"),
        eq(typingRushGamesTable.difficulty, difficulty),
      ))
      .orderBy(desc(typingRushGamesTable.points))
      .limit(1);
    isPersonalBest = points > 0 && (!best || points > (best.points ?? 0));
  }

  const game = await db.transaction(async (tx) => {
    const [completed] = await tx.update(typingRushGamesTable).set({
      status: "completed",
      elapsedSeconds: safeElapsed,
      promptsCompleted: safeCompleted,
      correctChars: safeChars,
      mistakes: safeMistakes,
      skipped: safeSkipped,
      tipsUsed: safeTips,
      points,
      xpEarned,
      gemsEarned,
      completedAt: new Date(),
    }).where(and(eq(typingRushGamesTable.id, id), eq(typingRushGamesTable.status, "active"))).returning();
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
    const [completed] = await db.select().from(typingRushGamesTable).where(eq(typingRushGamesTable.id, id));
    if (completed?.status === "completed") {
      res.json(completedPayload(completed));
      return;
    }
    res.status(404).json({ error: "Game not found or already finished" });
    return;
  }

  await resolveTypingRushChallenge(game.id);
  res.json({ points, xpEarned, gemsEarned, elapsedSeconds: safeElapsed, promptsCompleted: safeCompleted, correctChars: safeChars, mistakes: safeMistakes, skipped: safeSkipped, tipsUsed: safeTips, isPersonalBest, completedAt: game.completedAt?.toISOString() });
});

export default router;
