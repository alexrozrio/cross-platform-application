import { eq, and, gte, lt, sql, inArray } from "drizzle-orm";
import {
  db,
  sudokuGamesTable,
  memoryGamesTable,
  jigsawGamesTable,
  wordSearchGamesTable,
  minesweeperGamesTable,
  slidePuzzleGamesTable,
  quizGamesTable,
  oddImageGamesTable,
  memoryOrderGamesTable,
  mahjongGamesTable,
  game2048GamesTable,
  jumbleGamesTable,
  snakeGamesTable,
  pipeConnectGamesTable,
  ballRollGamesTable,
  mazeGamesTable,
  mathsOperatorGamesTable,
  lightConnectGamesTable,
  aptitudeGamesTable,
  boxPushGamesTable,
  liquidTubeGamesTable,
  ballSortGamesTable,
  numberSumsGamesTable,
  nonogramGamesTable,
  findNumberGamesTable,
  solitaireGamesTable,
  spiderGamesTable,
  freecellGamesTable,
  pyramidGamesTable,
  tripeaksGamesTable,
  crescentGamesTable,
  colorLoopsGamesTable,
  colorFillGamesTable,
  colorBallsGamesTable, tensGamesTable, crosswordGamesTable, numberSearchGamesTable, numberPathGamesTable, colorConnectGamesTable, mastermindGamesTable, typingRushGamesTable,
  shikakuGamesTable,
  ringSortGamesTable,
  boltSortGamesTable,
  trafficJamGamesTable,
  parkingLotGamesTable,
  animalEscapeGamesTable,
  badgesTable,
  profilesTable,
} from "@workspace/db";
import {
  getWeekRange,
  getMonthRange,
  getPreviousWeekPeriod,
  getPreviousMonthPeriod,
} from "./periods";
import { logger } from "../lib/logger";
import { maybeAwardFestiveBadges } from "./festive-event";

const WEEKLY_GEMS = [20, 10, 5];
const MONTHLY_GEMS = [25, 15, 10];
let lastAwardsCheckDate: string | null = null;
let awardsCheckInFlight: Promise<void> | null = null;

async function awardBadgesForPeriod(
  period: string,
  type: "weekly" | "monthly",
): Promise<number> {
  const range = type === "weekly" ? getWeekRange(period) : getMonthRange(period);
  const gemRewards = type === "weekly" ? WEEKLY_GEMS : MONTHLY_GEMS;

  const rowsByGame = await Promise.all([
    db.select({ profileId: sudokuGamesTable.profileId, points: sudokuGamesTable.points })
      .from(sudokuGamesTable)
      .where(and(
        eq(sudokuGamesTable.status, "completed"),
        gte(sudokuGamesTable.completedAt, range.start),
        lt(sudokuGamesTable.completedAt, range.end),
      )),
    db.select({ profileId: memoryGamesTable.profileId, points: memoryGamesTable.points })
      .from(memoryGamesTable)
      .where(and(
        eq(memoryGamesTable.status, "completed"),
        gte(memoryGamesTable.completedAt, range.start),
        lt(memoryGamesTable.completedAt, range.end),
      )),
    db.select({ profileId: jigsawGamesTable.profileId, points: jigsawGamesTable.points })
      .from(jigsawGamesTable)
      .where(and(
        eq(jigsawGamesTable.status, "completed"),
        gte(jigsawGamesTable.completedAt, range.start),
        lt(jigsawGamesTable.completedAt, range.end),
      )),
    db.select({ profileId: wordSearchGamesTable.profileId, points: wordSearchGamesTable.points })
      .from(wordSearchGamesTable)
      .where(and(
        eq(wordSearchGamesTable.status, "completed"),
        gte(wordSearchGamesTable.completedAt, range.start),
        lt(wordSearchGamesTable.completedAt, range.end),
      )),
    db.select({ profileId: minesweeperGamesTable.profileId, points: minesweeperGamesTable.points })
      .from(minesweeperGamesTable)
      .where(and(
        eq(minesweeperGamesTable.status, "completed"),
        gte(minesweeperGamesTable.completedAt, range.start),
        lt(minesweeperGamesTable.completedAt, range.end),
      )),
    db.select({ profileId: slidePuzzleGamesTable.profileId, points: slidePuzzleGamesTable.points })
      .from(slidePuzzleGamesTable)
      .where(and(
        eq(slidePuzzleGamesTable.status, "completed"),
        gte(slidePuzzleGamesTable.completedAt, range.start),
        lt(slidePuzzleGamesTable.completedAt, range.end),
      )),
    db.select({ profileId: quizGamesTable.profileId, points: quizGamesTable.points })
      .from(quizGamesTable)
      .where(and(
        eq(quizGamesTable.status, "completed"),
        gte(quizGamesTable.completedAt, range.start),
        lt(quizGamesTable.completedAt, range.end),
      )),
    db.select({ profileId: oddImageGamesTable.profileId, points: oddImageGamesTable.points })
      .from(oddImageGamesTable)
      .where(and(
        eq(oddImageGamesTable.status, "completed"),
        gte(oddImageGamesTable.completedAt, range.start),
        lt(oddImageGamesTable.completedAt, range.end),
      )),
    db.select({ profileId: memoryOrderGamesTable.profileId, points: memoryOrderGamesTable.points })
      .from(memoryOrderGamesTable)
      .where(and(
        eq(memoryOrderGamesTable.status, "completed"),
        gte(memoryOrderGamesTable.completedAt, range.start),
        lt(memoryOrderGamesTable.completedAt, range.end),
      )),
    db.select({ profileId: mahjongGamesTable.profileId, points: mahjongGamesTable.points })
      .from(mahjongGamesTable)
      .where(and(
        eq(mahjongGamesTable.status, "completed"),
        gte(mahjongGamesTable.completedAt, range.start),
        lt(mahjongGamesTable.completedAt, range.end),
      )),
    db.select({ profileId: game2048GamesTable.profileId, points: game2048GamesTable.points })
      .from(game2048GamesTable)
      .where(and(
        eq(game2048GamesTable.status, "completed"),
        gte(game2048GamesTable.completedAt, range.start),
        lt(game2048GamesTable.completedAt, range.end),
      )),
    db.select({ profileId: jumbleGamesTable.profileId, points: jumbleGamesTable.points })
      .from(jumbleGamesTable)
      .where(and(
        eq(jumbleGamesTable.status, "completed"),
        gte(jumbleGamesTable.completedAt, range.start),
        lt(jumbleGamesTable.completedAt, range.end),
      )),
    db.select({ profileId: snakeGamesTable.profileId, points: snakeGamesTable.points })
      .from(snakeGamesTable)
      .where(and(
        eq(snakeGamesTable.status, "completed"),
        gte(snakeGamesTable.completedAt, range.start),
        lt(snakeGamesTable.completedAt, range.end),
      )),
    db.select({ profileId: pipeConnectGamesTable.profileId, points: pipeConnectGamesTable.points })
      .from(pipeConnectGamesTable)
      .where(and(
        eq(pipeConnectGamesTable.status, "completed"),
        gte(pipeConnectGamesTable.completedAt, range.start),
        lt(pipeConnectGamesTable.completedAt, range.end),
      )),
    db.select({ profileId: ballRollGamesTable.profileId, points: ballRollGamesTable.points })
      .from(ballRollGamesTable)
      .where(and(
        eq(ballRollGamesTable.status, "completed"),
        gte(ballRollGamesTable.completedAt, range.start),
        lt(ballRollGamesTable.completedAt, range.end),
      )),
    db.select({ profileId: mazeGamesTable.profileId, points: mazeGamesTable.points })
      .from(mazeGamesTable)
      .where(and(
        eq(mazeGamesTable.status, "completed"),
        gte(mazeGamesTable.completedAt, range.start),
        lt(mazeGamesTable.completedAt, range.end),
      )),
    db.select({ profileId: mathsOperatorGamesTable.profileId, points: mathsOperatorGamesTable.points })
      .from(mathsOperatorGamesTable)
      .where(and(
        eq(mathsOperatorGamesTable.status, "completed"),
        gte(mathsOperatorGamesTable.completedAt, range.start),
        lt(mathsOperatorGamesTable.completedAt, range.end),
      )),
    db.select({ profileId: lightConnectGamesTable.profileId, points: lightConnectGamesTable.points })
      .from(lightConnectGamesTable)
      .where(and(
        eq(lightConnectGamesTable.status, "completed"),
        gte(lightConnectGamesTable.completedAt, range.start),
        lt(lightConnectGamesTable.completedAt, range.end),
      )),
    db.select({ profileId: aptitudeGamesTable.profileId, points: aptitudeGamesTable.points })
      .from(aptitudeGamesTable)
      .where(and(
        eq(aptitudeGamesTable.status, "completed"),
        gte(aptitudeGamesTable.completedAt, range.start),
        lt(aptitudeGamesTable.completedAt, range.end),
      )),
    db.select({ profileId: boxPushGamesTable.profileId, points: boxPushGamesTable.points })
      .from(boxPushGamesTable)
      .where(and(
        eq(boxPushGamesTable.status, "completed"),
        gte(boxPushGamesTable.completedAt, range.start),
        lt(boxPushGamesTable.completedAt, range.end),
      )),
    db.select({ profileId: liquidTubeGamesTable.profileId, points: liquidTubeGamesTable.points })
      .from(liquidTubeGamesTable)
      .where(and(
        eq(liquidTubeGamesTable.status, "completed"),
        gte(liquidTubeGamesTable.completedAt, range.start),
        lt(liquidTubeGamesTable.completedAt, range.end),
      )),
    db.select({ profileId: ballSortGamesTable.profileId, points: ballSortGamesTable.points })
      .from(ballSortGamesTable)
      .where(and(
        eq(ballSortGamesTable.status, "completed"),
        gte(ballSortGamesTable.completedAt, range.start),
        lt(ballSortGamesTable.completedAt, range.end),
      )),
    db.select({ profileId: numberSumsGamesTable.profileId, points: numberSumsGamesTable.points })
      .from(numberSumsGamesTable)
      .where(and(
        eq(numberSumsGamesTable.status, "completed"),
        gte(numberSumsGamesTable.completedAt, range.start),
        lt(numberSumsGamesTable.completedAt, range.end),
      )),
    db.select({ profileId: nonogramGamesTable.profileId, points: nonogramGamesTable.points })
      .from(nonogramGamesTable)
      .where(and(
        eq(nonogramGamesTable.status, "completed"),
        gte(nonogramGamesTable.completedAt, range.start),
        lt(nonogramGamesTable.completedAt, range.end),
      )),
    db.select({ profileId: findNumberGamesTable.profileId, points: findNumberGamesTable.points })
      .from(findNumberGamesTable)
      .where(and(
        eq(findNumberGamesTable.status, "completed"),
        gte(findNumberGamesTable.completedAt, range.start),
        lt(findNumberGamesTable.completedAt, range.end),
      )),
    db.select({ profileId: solitaireGamesTable.profileId, points: solitaireGamesTable.points })
      .from(solitaireGamesTable)
      .where(and(
        eq(solitaireGamesTable.status, "completed"),
        gte(solitaireGamesTable.completedAt, range.start),
        lt(solitaireGamesTable.completedAt, range.end),
      )),
    db.select({ profileId: spiderGamesTable.profileId, points: spiderGamesTable.points })
      .from(spiderGamesTable)
      .where(and(
        eq(spiderGamesTable.status, "completed"),
        gte(spiderGamesTable.completedAt, range.start),
        lt(spiderGamesTable.completedAt, range.end),
      )),
    db.select({ profileId: freecellGamesTable.profileId, points: freecellGamesTable.points })
      .from(freecellGamesTable)
      .where(and(
        eq(freecellGamesTable.status, "completed"),
        gte(freecellGamesTable.completedAt, range.start),
        lt(freecellGamesTable.completedAt, range.end),
      )),
    db.select({ profileId: pyramidGamesTable.profileId, points: pyramidGamesTable.points })
      .from(pyramidGamesTable)
      .where(and(
        eq(pyramidGamesTable.status, "completed"),
        gte(pyramidGamesTable.completedAt, range.start),
        lt(pyramidGamesTable.completedAt, range.end),
      )),
    db.select({ profileId: tripeaksGamesTable.profileId, points: tripeaksGamesTable.points })
      .from(tripeaksGamesTable)
      .where(and(
        eq(tripeaksGamesTable.status, "completed"),
        gte(tripeaksGamesTable.completedAt, range.start),
        lt(tripeaksGamesTable.completedAt, range.end),
      )),
    db.select({ profileId: crescentGamesTable.profileId, points: crescentGamesTable.points })
      .from(crescentGamesTable)
      .where(and(
        eq(crescentGamesTable.status, "completed"),
        gte(crescentGamesTable.completedAt, range.start),
        lt(crescentGamesTable.completedAt, range.end),
      )),
    db.select({ profileId: colorLoopsGamesTable.profileId, points: colorLoopsGamesTable.points })
      .from(colorLoopsGamesTable)
      .where(and(
        eq(colorLoopsGamesTable.status, "completed"),
        gte(colorLoopsGamesTable.completedAt, range.start),
        lt(colorLoopsGamesTable.completedAt, range.end),
      )),
    db.select({ profileId: colorFillGamesTable.profileId, points: colorFillGamesTable.points })
      .from(colorFillGamesTable)
      .where(and(
        eq(colorFillGamesTable.status, "completed"),
        gte(colorFillGamesTable.completedAt, range.start),
        lt(colorFillGamesTable.completedAt, range.end),
      )),
    db.select({ profileId: colorBallsGamesTable.profileId, points: colorBallsGamesTable.points })
      .from(colorBallsGamesTable)
      .where(and(
        eq(colorBallsGamesTable.status, "completed"),
        gte(colorBallsGamesTable.completedAt, range.start),
        lt(colorBallsGamesTable.completedAt, range.end),
      )),
    db.select({ profileId: tensGamesTable.profileId, points: tensGamesTable.points })
      .from(tensGamesTable)
      .where(and(
        eq(tensGamesTable.status, "completed"),
        gte(tensGamesTable.completedAt, range.start),
        lt(tensGamesTable.completedAt, range.end),
      )),
    db.select({ profileId: crosswordGamesTable.profileId, points: crosswordGamesTable.points })
      .from(crosswordGamesTable)
      .where(and(
        eq(crosswordGamesTable.status, "completed"),
        gte(crosswordGamesTable.completedAt, range.start),
        lt(crosswordGamesTable.completedAt, range.end),
      )),
    db.select({ profileId: numberSearchGamesTable.profileId, points: numberSearchGamesTable.points })
      .from(numberSearchGamesTable)
      .where(and(
        eq(numberSearchGamesTable.status, "completed"),
        gte(numberSearchGamesTable.completedAt, range.start),
        lt(numberSearchGamesTable.completedAt, range.end),
      )),
    db.select({ profileId: numberPathGamesTable.profileId, points: numberPathGamesTable.points })
      .from(numberPathGamesTable)
      .where(and(
        eq(numberPathGamesTable.status, "completed"),
        gte(numberPathGamesTable.completedAt, range.start),
        lt(numberPathGamesTable.completedAt, range.end),
      )),
    db.select({ profileId: colorConnectGamesTable.profileId, points: colorConnectGamesTable.points })
      .from(colorConnectGamesTable)
      .where(and(
        eq(colorConnectGamesTable.status, "completed"),
        gte(colorConnectGamesTable.completedAt, range.start),
        lt(colorConnectGamesTable.completedAt, range.end),
      )),
    db.select({ profileId: mastermindGamesTable.profileId, points: mastermindGamesTable.points })
      .from(mastermindGamesTable)
      .where(and(
        eq(mastermindGamesTable.status, "completed"),
        eq(mastermindGamesTable.solved, true),
        gte(mastermindGamesTable.completedAt, range.start),
        lt(mastermindGamesTable.completedAt, range.end),
      )),
    db.select({ profileId: typingRushGamesTable.profileId, points: typingRushGamesTable.points })
      .from(typingRushGamesTable)
      .where(and(
        eq(typingRushGamesTable.status, "completed"),
        gte(typingRushGamesTable.completedAt, range.start),
        lt(typingRushGamesTable.completedAt, range.end),
      )),
    db.select({ profileId: shikakuGamesTable.profileId, points: shikakuGamesTable.points })
      .from(shikakuGamesTable)
      .where(and(
        eq(shikakuGamesTable.status, "completed"),
        gte(shikakuGamesTable.completedAt, range.start),
        lt(shikakuGamesTable.completedAt, range.end),
      )),
    db.select({ profileId: ringSortGamesTable.profileId, points: ringSortGamesTable.points })
      .from(ringSortGamesTable)
      .where(and(
        eq(ringSortGamesTable.status, "completed"),
        gte(ringSortGamesTable.completedAt, range.start),
        lt(ringSortGamesTable.completedAt, range.end),
      )),
    db.select({ profileId: boltSortGamesTable.profileId, points: boltSortGamesTable.points })
      .from(boltSortGamesTable)
      .where(and(
        eq(boltSortGamesTable.status, "completed"),
        gte(boltSortGamesTable.completedAt, range.start),
        lt(boltSortGamesTable.completedAt, range.end),
      )),
    db.select({ profileId: trafficJamGamesTable.profileId, points: trafficJamGamesTable.points })
      .from(trafficJamGamesTable)
      .where(and(
        eq(trafficJamGamesTable.status, "completed"),
        gte(trafficJamGamesTable.completedAt, range.start),
        lt(trafficJamGamesTable.completedAt, range.end),
      )),
    db.select({ profileId: parkingLotGamesTable.profileId, points: parkingLotGamesTable.points })
      .from(parkingLotGamesTable)
      .where(and(
        eq(parkingLotGamesTable.status, "completed"),
        gte(parkingLotGamesTable.completedAt, range.start),
        lt(parkingLotGamesTable.completedAt, range.end),
      )),
    db.select({ profileId: animalEscapeGamesTable.profileId, points: animalEscapeGamesTable.points })
      .from(animalEscapeGamesTable)
      .where(and(
        eq(animalEscapeGamesTable.status, "completed"),
        gte(animalEscapeGamesTable.completedAt, range.start),
        lt(animalEscapeGamesTable.completedAt, range.end),
      )),
  ]);

  const totals = new Map<number, number>();
  for (const row of rowsByGame.flat()) {
    if (!row.profileId) continue;
    totals.set(row.profileId, (totals.get(row.profileId) ?? 0) + (row.points ?? 0));
  }

  if (totals.size === 0) return 0;

  const eligibleProfiles = await db
    .select({ id: profilesTable.id })
    .from(profilesTable)
    .where(and(
      inArray(profilesTable.id, Array.from(totals.keys())),
      eq(profilesTable.isTester, false),
    ));
  const eligibleProfileIds = new Set(eligibleProfiles.map((profile) => profile.id));

  const ranked = Array.from(totals.entries())
    .filter(([profileId]) => eligibleProfileIds.has(profileId))
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);

  const BADGE_TYPES = [`${type}_1st`, `${type}_2nd`, `${type}_3rd`];
  let awarded = 0;

  for (let i = 0; i < ranked.length; i++) {
    const [profileId, totalPoints] = ranked[i];

    const result = await db
      .insert(badgesTable)
      .values({
        profileId,
        badgeType: BADGE_TYPES[i],
        tournamentPeriod: period,
        totalPoints,
        shareToken: crypto.randomUUID(),
      })
      .onConflictDoNothing()
      .returning({ id: badgesTable.id });

    if (result.length > 0) {
      awarded++;
      const gems = gemRewards[i] ?? 0;
      if (gems > 0) {
        await db
          .update(profilesTable)
          .set({ gems: sql`${profilesTable.gems} + ${gems}` })
          .where(eq(profilesTable.id, profileId));
      }
      logger.info(
        { period, type, place: i + 1, profileId, totalPoints, gems },
        "Tournament badge awarded",
      );
    }
  }

  return awarded;
}

export async function awardPreviousPeriodBadges(): Promise<void> {
  const prevWeek = getPreviousWeekPeriod();
  const weeklyExists = await db
    .select({ id: badgesTable.id })
    .from(badgesTable)
    .innerJoin(profilesTable, eq(badgesTable.profileId, profilesTable.id))
    .where(and(
      eq(badgesTable.tournamentPeriod, prevWeek),
      eq(profilesTable.isTester, false),
    ))
    .limit(1);

  if (weeklyExists.length === 0) {
    const count = await awardBadgesForPeriod(prevWeek, "weekly");
    if (count > 0) {
      logger.info({ period: prevWeek, count }, "Weekly tournament badges awarded");
    }
  }

  const prevMonth = getPreviousMonthPeriod();
  const monthlyExists = await db
    .select({ id: badgesTable.id })
    .from(badgesTable)
    .innerJoin(profilesTable, eq(badgesTable.profileId, profilesTable.id))
    .where(and(
      eq(badgesTable.tournamentPeriod, prevMonth),
      eq(profilesTable.isTester, false),
    ))
    .limit(1);

  if (monthlyExists.length === 0) {
    const count = await awardBadgesForPeriod(prevMonth, "monthly");
    if (count > 0) {
      logger.info({ period: prevMonth, count }, "Monthly tournament badges awarded");
    }
  }
}

/**
 * Run the idempotent awards check only when a user requests tournament/badge
 * data. This avoids scheduled database queries while the app is idle.
 */
export function ensureTournamentAwards(): Promise<void> {
  const today = new Date().toISOString().slice(0, 10);
  if (lastAwardsCheckDate === today) return Promise.resolve();
  if (awardsCheckInFlight) return awardsCheckInFlight;

  awardsCheckInFlight = awardPreviousPeriodBadges()
    .then(() => maybeAwardFestiveBadges())
    .then(() => {
      lastAwardsCheckDate = today;
    })
    .catch((err) => {
      logger.error({ err }, "Tournament award check failed on request");
    })
    .finally(() => {
      awardsCheckInFlight = null;
    });

  return awardsCheckInFlight;
}
