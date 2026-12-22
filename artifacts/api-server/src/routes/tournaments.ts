import { Router, type IRouter } from "express";
import { eq, and, gte, lt, inArray } from "drizzle-orm";
import { db, sudokuGamesTable, sudokuPuzzlesTable, profilesTable, memoryGamesTable, jigsawGamesTable, wordSearchGamesTable, minesweeperGamesTable, slidePuzzleGamesTable, quizGamesTable, oddImageGamesTable, memoryOrderGamesTable, mahjongGamesTable, game2048GamesTable, jumbleGamesTable, snakeGamesTable, pipeConnectGamesTable, ballRollGamesTable, mazeGamesTable, mathsOperatorGamesTable, lightConnectGamesTable, aptitudeGamesTable, boxPushGamesTable, liquidTubeGamesTable, ballSortGamesTable, numberSumsGamesTable, nonogramGamesTable, findNumberGamesTable, solitaireGamesTable, spiderGamesTable, freecellGamesTable, pyramidGamesTable, tripeaksGamesTable, crescentGamesTable, colorLoopsGamesTable, colorFillGamesTable, colorBallsGamesTable, tensGamesTable, crosswordGamesTable, numberSearchGamesTable, numberPathGamesTable, colorConnectGamesTable, mastermindGamesTable, typingRushGamesTable, shikakuGamesTable, ringSortGamesTable, boltSortGamesTable, trafficJamGamesTable, parkingLotGamesTable, animalEscapeGamesTable, badgesTable } from "@workspace/db";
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
      profileId: sudokuGamesTable.profileId,
      username: profilesTable.username,
      avatar: profilesTable.avatar,
      xp: profilesTable.xp,
      points: sudokuGamesTable.points,
      gridSizeVal: sudokuPuzzlesTable.gridSize,
    })
    .from(sudokuGamesTable)
    .innerJoin(sudokuPuzzlesTable, eq(sudokuGamesTable.puzzleId, sudokuPuzzlesTable.id))
    .innerJoin(profilesTable, and(eq(sudokuGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
    .where(
      range
        ? and(
            eq(sudokuGamesTable.status, "completed"),
            gte(sudokuGamesTable.completedAt, range.start),
            lt(sudokuGamesTable.completedAt, range.end),
          )
        : eq(sudokuGamesTable.status, "completed"),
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
        .innerJoin(profilesTable, and(eq(memoryGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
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
        .innerJoin(profilesTable, and(eq(jigsawGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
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
        .from(wordSearchGamesTable).innerJoin(profilesTable, and(eq(wordSearchGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
        .where(range ? and(eq(wordSearchGamesTable.status, "completed"), gte(wordSearchGamesTable.completedAt, range.start), lt(wordSearchGamesTable.completedAt, range.end)) : eq(wordSearchGamesTable.status, "completed"))
    : [];

  const minesweeperRows = gridSize === undefined
    ? await db.select({ profileId: minesweeperGamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
        xp: profilesTable.xp, points: minesweeperGamesTable.points })
        .from(minesweeperGamesTable).innerJoin(profilesTable, and(eq(minesweeperGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
        .where(range ? and(eq(minesweeperGamesTable.status, "completed"), gte(minesweeperGamesTable.completedAt, range.start), lt(minesweeperGamesTable.completedAt, range.end)) : eq(minesweeperGamesTable.status, "completed"))
    : [];

  const slidePuzzleRows = gridSize === undefined
    ? await db.select({ profileId: slidePuzzleGamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
        xp: profilesTable.xp, points: slidePuzzleGamesTable.points })
        .from(slidePuzzleGamesTable).innerJoin(profilesTable, and(eq(slidePuzzleGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
        .where(range ? and(eq(slidePuzzleGamesTable.status, "completed"), gte(slidePuzzleGamesTable.completedAt, range.start), lt(slidePuzzleGamesTable.completedAt, range.end)) : eq(slidePuzzleGamesTable.status, "completed"))
    : [];

  const game2048Rows = gridSize === undefined
    ? await db.select({ profileId: game2048GamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
        xp: profilesTable.xp, points: game2048GamesTable.points })
        .from(game2048GamesTable).innerJoin(profilesTable, and(eq(game2048GamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
        .where(range ? and(eq(game2048GamesTable.status, "completed"), gte(game2048GamesTable.completedAt, range.start), lt(game2048GamesTable.completedAt, range.end)) : eq(game2048GamesTable.status, "completed"))
    : [];

  const jumbleRows = gridSize === undefined
    ? await db.select({ profileId: jumbleGamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
        xp: profilesTable.xp, points: jumbleGamesTable.points })
        .from(jumbleGamesTable).innerJoin(profilesTable, and(eq(jumbleGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
        .where(range ? and(eq(jumbleGamesTable.status, "completed"), gte(jumbleGamesTable.completedAt, range.start), lt(jumbleGamesTable.completedAt, range.end)) : eq(jumbleGamesTable.status, "completed"))
    : [];

  const snakeRows = gridSize === undefined
    ? await db.select({ profileId: snakeGamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
        xp: profilesTable.xp, points: snakeGamesTable.points })
        .from(snakeGamesTable).innerJoin(profilesTable, and(eq(snakeGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
        .where(range ? and(eq(snakeGamesTable.status, "completed"), gte(snakeGamesTable.completedAt, range.start), lt(snakeGamesTable.completedAt, range.end)) : eq(snakeGamesTable.status, "completed"))
    : [];

  const pipeConnectRows = gridSize === undefined
    ? await db.select({ profileId: pipeConnectGamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
        xp: profilesTable.xp, points: pipeConnectGamesTable.points })
        .from(pipeConnectGamesTable).innerJoin(profilesTable, and(eq(pipeConnectGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
        .where(range ? and(eq(pipeConnectGamesTable.status, "completed"), gte(pipeConnectGamesTable.completedAt, range.start), lt(pipeConnectGamesTable.completedAt, range.end)) : eq(pipeConnectGamesTable.status, "completed"))
    : [];

  const ballRollRows = gridSize === undefined
    ? await db.select({ profileId: ballRollGamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
        xp: profilesTable.xp, points: ballRollGamesTable.points })
        .from(ballRollGamesTable).innerJoin(profilesTable, and(eq(ballRollGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
        .where(range ? and(eq(ballRollGamesTable.status, "completed"), gte(ballRollGamesTable.completedAt, range.start), lt(ballRollGamesTable.completedAt, range.end)) : eq(ballRollGamesTable.status, "completed"))
    : [];

  const mazeRows = gridSize === undefined
    ? await db.select({ profileId: mazeGamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
        xp: profilesTable.xp, points: mazeGamesTable.points })
        .from(mazeGamesTable).innerJoin(profilesTable, and(eq(mazeGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
        .where(range ? and(eq(mazeGamesTable.status, "completed"), gte(mazeGamesTable.completedAt, range.start), lt(mazeGamesTable.completedAt, range.end)) : eq(mazeGamesTable.status, "completed"))
    : [];

  const mathsOperatorRows = gridSize === undefined
    ? await db.select({ profileId: mathsOperatorGamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
        xp: profilesTable.xp, points: mathsOperatorGamesTable.points })
        .from(mathsOperatorGamesTable).innerJoin(profilesTable, and(eq(mathsOperatorGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
        .where(range ? and(eq(mathsOperatorGamesTable.status, "completed"), gte(mathsOperatorGamesTable.completedAt, range.start), lt(mathsOperatorGamesTable.completedAt, range.end)) : eq(mathsOperatorGamesTable.status, "completed"))
    : [];

  const lightConnectRows = gridSize === undefined
    ? await db.select({ profileId: lightConnectGamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
        xp: profilesTable.xp, points: lightConnectGamesTable.points })
        .from(lightConnectGamesTable).innerJoin(profilesTable, and(eq(lightConnectGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
        .where(range ? and(eq(lightConnectGamesTable.status, "completed"), gte(lightConnectGamesTable.completedAt, range.start), lt(lightConnectGamesTable.completedAt, range.end)) : eq(lightConnectGamesTable.status, "completed"))
    : [];

  const aptitudeRows = gridSize === undefined
    ? await db.select({ profileId: aptitudeGamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
        xp: profilesTable.xp, points: aptitudeGamesTable.points })
        .from(aptitudeGamesTable).innerJoin(profilesTable, and(eq(aptitudeGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
        .where(range ? and(eq(aptitudeGamesTable.status, "completed"), gte(aptitudeGamesTable.completedAt, range.start), lt(aptitudeGamesTable.completedAt, range.end)) : eq(aptitudeGamesTable.status, "completed"))
    : [];

  const boxPushRows = gridSize === undefined
    ? await db.select({ profileId: boxPushGamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
        xp: profilesTable.xp, points: boxPushGamesTable.points })
        .from(boxPushGamesTable).innerJoin(profilesTable, and(eq(boxPushGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
        .where(range ? and(eq(boxPushGamesTable.status, "completed"), gte(boxPushGamesTable.completedAt, range.start), lt(boxPushGamesTable.completedAt, range.end)) : eq(boxPushGamesTable.status, "completed"))
    : [];

  const liquidTubeRows = gridSize === undefined
    ? await db.select({ profileId: liquidTubeGamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
        xp: profilesTable.xp, points: liquidTubeGamesTable.points })
        .from(liquidTubeGamesTable).innerJoin(profilesTable, and(eq(liquidTubeGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
        .where(range ? and(eq(liquidTubeGamesTable.status, "completed"), gte(liquidTubeGamesTable.completedAt, range.start), lt(liquidTubeGamesTable.completedAt, range.end)) : eq(liquidTubeGamesTable.status, "completed"))
    : [];

  const ballSortRows = gridSize === undefined
    ? await db.select({ profileId: ballSortGamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
        xp: profilesTable.xp, points: ballSortGamesTable.points })
        .from(ballSortGamesTable).innerJoin(profilesTable, and(eq(ballSortGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
        .where(range ? and(eq(ballSortGamesTable.status, "completed"), gte(ballSortGamesTable.completedAt, range.start), lt(ballSortGamesTable.completedAt, range.end)) : eq(ballSortGamesTable.status, "completed"))
    : [];

  const numberSumsRows = gridSize === undefined
    ? await db.select({ profileId: numberSumsGamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
        xp: profilesTable.xp, points: numberSumsGamesTable.points })
        .from(numberSumsGamesTable).innerJoin(profilesTable, and(eq(numberSumsGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
        .where(range ? and(eq(numberSumsGamesTable.status, "completed"), gte(numberSumsGamesTable.completedAt, range.start), lt(numberSumsGamesTable.completedAt, range.end)) : eq(numberSumsGamesTable.status, "completed"))
    : [];

  const nonogramRows = gridSize === undefined
    ? await db.select({ profileId: nonogramGamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
        xp: profilesTable.xp, points: nonogramGamesTable.points })
        .from(nonogramGamesTable).innerJoin(profilesTable, and(eq(nonogramGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
        .where(range ? and(eq(nonogramGamesTable.status, "completed"), gte(nonogramGamesTable.completedAt, range.start), lt(nonogramGamesTable.completedAt, range.end)) : eq(nonogramGamesTable.status, "completed"))
    : [];

  const findNumberRows = gridSize === undefined
    ? await db.select({ profileId: findNumberGamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
        xp: profilesTable.xp, points: findNumberGamesTable.points })
        .from(findNumberGamesTable).innerJoin(profilesTable, and(eq(findNumberGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
        .where(range ? and(eq(findNumberGamesTable.status, "completed"), gte(findNumberGamesTable.completedAt, range.start), lt(findNumberGamesTable.completedAt, range.end)) : eq(findNumberGamesTable.status, "completed"))
    : [];

  const solitaireRows = gridSize === undefined
    ? await db.select({ profileId: solitaireGamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
        xp: profilesTable.xp, points: solitaireGamesTable.points })
        .from(solitaireGamesTable).innerJoin(profilesTable, and(eq(solitaireGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
        .where(range ? and(eq(solitaireGamesTable.status, "completed"), gte(solitaireGamesTable.completedAt, range.start), lt(solitaireGamesTable.completedAt, range.end)) : eq(solitaireGamesTable.status, "completed"))
    : [];

  const spiderRows = gridSize === undefined
    ? await db.select({ profileId: spiderGamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
        xp: profilesTable.xp, points: spiderGamesTable.points })
        .from(spiderGamesTable).innerJoin(profilesTable, and(eq(spiderGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
        .where(range ? and(eq(spiderGamesTable.status, "completed"), gte(spiderGamesTable.completedAt, range.start), lt(spiderGamesTable.completedAt, range.end)) : eq(spiderGamesTable.status, "completed"))
    : [];

  const freecellRows = gridSize === undefined
    ? await db.select({ profileId: freecellGamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
        xp: profilesTable.xp, points: freecellGamesTable.points })
        .from(freecellGamesTable).innerJoin(profilesTable, and(eq(freecellGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
        .where(range ? and(eq(freecellGamesTable.status, "completed"), gte(freecellGamesTable.completedAt, range.start), lt(freecellGamesTable.completedAt, range.end)) : eq(freecellGamesTable.status, "completed"))
    : [];

  const pyramidRows = gridSize === undefined
    ? await db.select({ profileId: pyramidGamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
        xp: profilesTable.xp, points: pyramidGamesTable.points })
        .from(pyramidGamesTable).innerJoin(profilesTable, and(eq(pyramidGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
        .where(range ? and(eq(pyramidGamesTable.status, "completed"), gte(pyramidGamesTable.completedAt, range.start), lt(pyramidGamesTable.completedAt, range.end)) : eq(pyramidGamesTable.status, "completed"))
    : [];
  const tripeaksRows = gridSize === undefined
    ? await db.select({ profileId: tripeaksGamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
        xp: profilesTable.xp, points: tripeaksGamesTable.points })
        .from(tripeaksGamesTable).innerJoin(profilesTable, and(eq(tripeaksGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
        .where(range ? and(eq(tripeaksGamesTable.status, "completed"), gte(tripeaksGamesTable.completedAt, range.start), lt(tripeaksGamesTable.completedAt, range.end)) : eq(tripeaksGamesTable.status, "completed"))
    : [];
  const crescentRows = gridSize === undefined
    ? await db.select({ profileId: crescentGamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
        xp: profilesTable.xp, points: crescentGamesTable.points })
        .from(crescentGamesTable).innerJoin(profilesTable, and(eq(crescentGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
        .where(range ? and(eq(crescentGamesTable.status, "completed"), gte(crescentGamesTable.completedAt, range.start), lt(crescentGamesTable.completedAt, range.end)) : eq(crescentGamesTable.status, "completed"))
    : [];

  const colorLoopsRows = gridSize === undefined
    ? await db.select({ profileId: colorLoopsGamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
        xp: profilesTable.xp, points: colorLoopsGamesTable.points })
        .from(colorLoopsGamesTable).innerJoin(profilesTable, and(eq(colorLoopsGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
        .where(range ? and(eq(colorLoopsGamesTable.status, "completed"), gte(colorLoopsGamesTable.completedAt, range.start), lt(colorLoopsGamesTable.completedAt, range.end)) : eq(colorLoopsGamesTable.status, "completed"))
    : [];

  const colorFillRows = gridSize === undefined
    ? await db.select({ profileId: colorFillGamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
        xp: profilesTable.xp, points: colorFillGamesTable.points })
        .from(colorFillGamesTable).innerJoin(profilesTable, and(eq(colorFillGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
        .where(range ? and(eq(colorFillGamesTable.status, "completed"), gte(colorFillGamesTable.completedAt, range.start), lt(colorFillGamesTable.completedAt, range.end)) : eq(colorFillGamesTable.status, "completed"))
    : [];

  const colorBallsRows = gridSize === undefined
    ? await db.select({ profileId: colorBallsGamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
        xp: profilesTable.xp, points: colorBallsGamesTable.points })
        .from(colorBallsGamesTable).innerJoin(profilesTable, and(eq(colorBallsGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
        .where(range ? and(eq(colorBallsGamesTable.status, "completed"), gte(colorBallsGamesTable.completedAt, range.start), lt(colorBallsGamesTable.completedAt, range.end)) : eq(colorBallsGamesTable.status, "completed"))
    : [];
  const tensRows = gridSize === undefined
    ? await db.select({ profileId: tensGamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
        xp: profilesTable.xp, points: tensGamesTable.points })
        .from(tensGamesTable).innerJoin(profilesTable, and(eq(tensGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
        .where(range ? and(eq(tensGamesTable.status, "completed"), gte(tensGamesTable.completedAt, range.start), lt(tensGamesTable.completedAt, range.end)) : eq(tensGamesTable.status, "completed"))
    : [];

  const crosswordRows = gridSize === undefined
    ? await db.select({ profileId: crosswordGamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
        xp: profilesTable.xp, points: crosswordGamesTable.points })
        .from(crosswordGamesTable).innerJoin(profilesTable, and(eq(crosswordGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
        .where(range ? and(eq(crosswordGamesTable.status, "completed"), gte(crosswordGamesTable.completedAt, range.start), lt(crosswordGamesTable.completedAt, range.end)) : eq(crosswordGamesTable.status, "completed"))
    : [];

  const numberSearchRows = gridSize === undefined
    ? await db.select({ profileId: numberSearchGamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
        xp: profilesTable.xp, points: numberSearchGamesTable.points })
        .from(numberSearchGamesTable).innerJoin(profilesTable, and(eq(numberSearchGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
        .where(range ? and(eq(numberSearchGamesTable.status, "completed"), gte(numberSearchGamesTable.completedAt, range.start), lt(numberSearchGamesTable.completedAt, range.end)) : eq(numberSearchGamesTable.status, "completed"))
    : [];

  const numberPathRows = gridSize === undefined
    ? await db.select({ profileId: numberPathGamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
        xp: profilesTable.xp, points: numberPathGamesTable.points })
        .from(numberPathGamesTable).innerJoin(profilesTable, and(eq(numberPathGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
        .where(range ? and(eq(numberPathGamesTable.status, "completed"), gte(numberPathGamesTable.completedAt, range.start), lt(numberPathGamesTable.completedAt, range.end)) : eq(numberPathGamesTable.status, "completed"))
    : [];

  const colorConnectRows = gridSize === undefined
    ? await db.select({ profileId: colorConnectGamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
        xp: profilesTable.xp, points: colorConnectGamesTable.points })
        .from(colorConnectGamesTable).innerJoin(profilesTable, and(eq(colorConnectGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
        .where(range ? and(eq(colorConnectGamesTable.status, "completed"), gte(colorConnectGamesTable.completedAt, range.start), lt(colorConnectGamesTable.completedAt, range.end)) : eq(colorConnectGamesTable.status, "completed"))
    : [];

  const mastermindRows = gridSize === undefined
    ? await db.select({ profileId: mastermindGamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
        xp: profilesTable.xp, points: mastermindGamesTable.points })
        .from(mastermindGamesTable).innerJoin(profilesTable, and(eq(mastermindGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
        .where(range ? and(eq(mastermindGamesTable.status, "completed"), eq(mastermindGamesTable.solved, true), gte(mastermindGamesTable.completedAt, range.start), lt(mastermindGamesTable.completedAt, range.end)) : and(eq(mastermindGamesTable.status, "completed"), eq(mastermindGamesTable.solved, true)))
    : [];

  const typingRushRows = gridSize === undefined
    ? await db.select({ profileId: typingRushGamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
        xp: profilesTable.xp, points: typingRushGamesTable.points })
        .from(typingRushGamesTable).innerJoin(profilesTable, and(eq(typingRushGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
        .where(range ? and(eq(typingRushGamesTable.status, "completed"), gte(typingRushGamesTable.completedAt, range.start), lt(typingRushGamesTable.completedAt, range.end)) : eq(typingRushGamesTable.status, "completed"))
    : [];

  const shikakuRows = gridSize === undefined
    ? await db.select({ profileId: shikakuGamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
        xp: profilesTable.xp, points: shikakuGamesTable.points })
        .from(shikakuGamesTable).innerJoin(profilesTable, and(eq(shikakuGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
        .where(range ? and(eq(shikakuGamesTable.status, "completed"), gte(shikakuGamesTable.completedAt, range.start), lt(shikakuGamesTable.completedAt, range.end)) : eq(shikakuGamesTable.status, "completed"))
    : [];

  const ringSortRows = gridSize === undefined
    ? await db.select({ profileId: ringSortGamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
        xp: profilesTable.xp, points: ringSortGamesTable.points })
        .from(ringSortGamesTable).innerJoin(profilesTable, and(eq(ringSortGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
        .where(range ? and(eq(ringSortGamesTable.status, "completed"), gte(ringSortGamesTable.completedAt, range.start), lt(ringSortGamesTable.completedAt, range.end)) : eq(ringSortGamesTable.status, "completed"))
    : [];

  const boltSortRows = gridSize === undefined
    ? await db.select({ profileId: boltSortGamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
        xp: profilesTable.xp, points: boltSortGamesTable.points })
        .from(boltSortGamesTable).innerJoin(profilesTable, and(eq(boltSortGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
        .where(range ? and(eq(boltSortGamesTable.status, "completed"), gte(boltSortGamesTable.completedAt, range.start), lt(boltSortGamesTable.completedAt, range.end)) : eq(boltSortGamesTable.status, "completed"))
    : [];

  const trafficJamRows = gridSize === undefined
    ? await db.select({ profileId: trafficJamGamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
        xp: profilesTable.xp, points: trafficJamGamesTable.points })
        .from(trafficJamGamesTable).innerJoin(profilesTable, and(eq(trafficJamGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
        .where(range ? and(eq(trafficJamGamesTable.status, "completed"), gte(trafficJamGamesTable.completedAt, range.start), lt(trafficJamGamesTable.completedAt, range.end)) : eq(trafficJamGamesTable.status, "completed"))
    : [];

  const parkingLotRows = gridSize === undefined
    ? await db.select({ profileId: parkingLotGamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
        xp: profilesTable.xp, points: parkingLotGamesTable.points })
        .from(parkingLotGamesTable).innerJoin(profilesTable, and(eq(parkingLotGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
        .where(range ? and(eq(parkingLotGamesTable.status, "completed"), gte(parkingLotGamesTable.completedAt, range.start), lt(parkingLotGamesTable.completedAt, range.end)) : eq(parkingLotGamesTable.status, "completed"))
    : [];

  const animalEscapeRows = gridSize === undefined
    ? await db.select({ profileId: animalEscapeGamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
        xp: profilesTable.xp, points: animalEscapeGamesTable.points })
        .from(animalEscapeGamesTable).innerJoin(profilesTable, and(eq(animalEscapeGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
        .where(range ? and(eq(animalEscapeGamesTable.status, "completed"), gte(animalEscapeGamesTable.completedAt, range.start), lt(animalEscapeGamesTable.completedAt, range.end)) : eq(animalEscapeGamesTable.status, "completed"))
    : [];

  const quizRows = gridSize === undefined
    ? await db.select({ profileId: quizGamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
        xp: profilesTable.xp, points: quizGamesTable.points, subject: quizGamesTable.subject })
        .from(quizGamesTable).innerJoin(profilesTable, and(eq(quizGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
        .where(range ? and(eq(quizGamesTable.status, "completed"), gte(quizGamesTable.completedAt, range.start), lt(quizGamesTable.completedAt, range.end)) : eq(quizGamesTable.status, "completed"))
    : [];

  const oddImageRows = gridSize === undefined
    ? await db.select({ profileId: oddImageGamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
        xp: profilesTable.xp, points: oddImageGamesTable.points })
        .from(oddImageGamesTable).innerJoin(profilesTable, and(eq(oddImageGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
        .where(range ? and(eq(oddImageGamesTable.status, "completed"), gte(oddImageGamesTable.completedAt, range.start), lt(oddImageGamesTable.completedAt, range.end)) : eq(oddImageGamesTable.status, "completed"))
    : [];

  const memoryOrderRows = gridSize === undefined
    ? await db.select({ profileId: memoryOrderGamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
        xp: profilesTable.xp, points: memoryOrderGamesTable.points })
        .from(memoryOrderGamesTable).innerJoin(profilesTable, and(eq(memoryOrderGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
        .where(range ? and(eq(memoryOrderGamesTable.status, "completed"), gte(memoryOrderGamesTable.completedAt, range.start), lt(memoryOrderGamesTable.completedAt, range.end)) : eq(memoryOrderGamesTable.status, "completed"))
    : [];

  const mahjongRows = gridSize === undefined
    ? await db.select({ profileId: mahjongGamesTable.profileId, username: profilesTable.username, avatar: profilesTable.avatar,
        xp: profilesTable.xp, points: mahjongGamesTable.points })
        .from(mahjongGamesTable).innerJoin(profilesTable, and(eq(mahjongGamesTable.profileId, profilesTable.id), eq(profilesTable.isTester, false)))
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
      pipeConnectGamesPlayed: number;
      ballRollGamesPlayed: number;
      mazeGamesPlayed: number;
      mathsOperatorGamesPlayed: number;
      lightConnectGamesPlayed: number;
      aptitudeGamesPlayed: number;
      boxPushGamesPlayed: number;
      liquidTubeGamesPlayed: number;
      ballSortGamesPlayed: number;
      numberSumsGamesPlayed: number;
      nonogramGamesPlayed: number;
      findNumberGamesPlayed: number;
      solitaireGamesPlayed: number;
      spiderGamesPlayed: number;
      freecellGamesPlayed: number;
      pyramidGamesPlayed: number;
      tripeaksGamesPlayed: number;
      crescentGamesPlayed: number;
      colorLoopsGamesPlayed: number;
      colorFillGamesPlayed: number;
      colorBallsGamesPlayed: number;
      tensGamesPlayed: number;
      crosswordGamesPlayed: number;
      numberSearchGamesPlayed: number;
      numberPathGamesPlayed: number;
      colorConnectGamesPlayed: number;
      mastermindGamesPlayed: number;
      typingRushGamesPlayed: number;
      shikakuGamesPlayed: number;
      ringSortGamesPlayed: number;
      boltSortGamesPlayed: number;
      trafficJamGamesPlayed: number;
      parkingLotGamesPlayed: number;
      animalEscapeGamesPlayed: number;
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
      grouped.set(profileId, { username, avatar, xp, totalPoints: 0, gamesPlayed: 0, sudokuGamesPlayed: 0, memoryGamesPlayed: 0, jigsawGamesPlayed: 0, wordSearchGamesPlayed: 0, minesweeperGamesPlayed: 0, slidePuzzleGamesPlayed: 0, game2048GamesPlayed: 0, jumbleGamesPlayed: 0, snakeGamesPlayed: 0, pipeConnectGamesPlayed: 0, ballRollGamesPlayed: 0, mazeGamesPlayed: 0, mathsOperatorGamesPlayed: 0, lightConnectGamesPlayed: 0, aptitudeGamesPlayed: 0, boxPushGamesPlayed: 0, liquidTubeGamesPlayed: 0, ballSortGamesPlayed: 0, numberSumsGamesPlayed: 0, nonogramGamesPlayed: 0, findNumberGamesPlayed: 0, solitaireGamesPlayed: 0, spiderGamesPlayed: 0, freecellGamesPlayed: 0, pyramidGamesPlayed: 0, tripeaksGamesPlayed: 0, crescentGamesPlayed: 0, colorLoopsGamesPlayed: 0, colorFillGamesPlayed: 0, colorBallsGamesPlayed: 0, tensGamesPlayed: 0, crosswordGamesPlayed: 0, numberSearchGamesPlayed: 0, numberPathGamesPlayed: 0, colorConnectGamesPlayed: 0, mastermindGamesPlayed: 0, typingRushGamesPlayed: 0, shikakuGamesPlayed: 0, ringSortGamesPlayed: 0, boltSortGamesPlayed: 0, trafficJamGamesPlayed: 0, parkingLotGamesPlayed: 0, animalEscapeGamesPlayed: 0, oddImageGamesPlayed: 0, memoryOrderGamesPlayed: 0, mahjongGamesPlayed: 0, scienceQuizGamesPlayed: 0, mathsQuizGamesPlayed: 0, gkQuizGamesPlayed: 0 });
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

  for (const row of pipeConnectRows) {
    if (!row.profileId) continue;
    const entry = ensureEntry(row.profileId, row.username, row.avatar ?? null, row.xp ?? 0);
    entry.totalPoints += row.points ?? 0;
    entry.gamesPlayed += 1;
    entry.pipeConnectGamesPlayed += 1;
  }

  for (const row of ballRollRows) {
    if (!row.profileId) continue;
    const entry = ensureEntry(row.profileId, row.username, row.avatar ?? null, row.xp ?? 0);
    entry.totalPoints += row.points ?? 0;
    entry.gamesPlayed += 1;
    entry.ballRollGamesPlayed += 1;
  }

  for (const row of mazeRows) {
    if (!row.profileId) continue;
    const entry = ensureEntry(row.profileId, row.username, row.avatar ?? null, row.xp ?? 0);
    entry.totalPoints += row.points ?? 0;
    entry.gamesPlayed += 1;
    entry.mazeGamesPlayed += 1;
  }

  for (const row of mathsOperatorRows) {
    if (!row.profileId) continue;
    const entry = ensureEntry(row.profileId, row.username, row.avatar ?? null, row.xp ?? 0);
    entry.totalPoints += row.points ?? 0;
    entry.gamesPlayed += 1;
    entry.mathsOperatorGamesPlayed += 1;
  }

  for (const row of lightConnectRows) {
    if (!row.profileId) continue;
    const entry = ensureEntry(row.profileId, row.username, row.avatar ?? null, row.xp ?? 0);
    entry.totalPoints += row.points ?? 0;
    entry.gamesPlayed += 1;
    entry.lightConnectGamesPlayed += 1;
  }

  for (const row of aptitudeRows) {
    if (!row.profileId) continue;
    const entry = ensureEntry(row.profileId, row.username, row.avatar ?? null, row.xp ?? 0);
    entry.totalPoints += row.points ?? 0;
    entry.gamesPlayed += 1;
    entry.aptitudeGamesPlayed += 1;
  }

  for (const row of boxPushRows) {
    if (!row.profileId) continue;
    const entry = ensureEntry(row.profileId, row.username, row.avatar ?? null, row.xp ?? 0);
    entry.totalPoints += row.points ?? 0;
    entry.gamesPlayed += 1;
    entry.boxPushGamesPlayed += 1;
  }

  for (const row of liquidTubeRows) {
    if (!row.profileId) continue;
    const entry = ensureEntry(row.profileId, row.username, row.avatar ?? null, row.xp ?? 0);
    entry.totalPoints += row.points ?? 0;
    entry.gamesPlayed += 1;
    entry.liquidTubeGamesPlayed += 1;
  }

  for (const row of ballSortRows) {
    if (!row.profileId) continue;
    const entry = ensureEntry(row.profileId, row.username, row.avatar ?? null, row.xp ?? 0);
    entry.totalPoints += row.points ?? 0;
    entry.gamesPlayed += 1;
    entry.ballSortGamesPlayed += 1;
  }

  for (const row of numberSumsRows) {
    if (!row.profileId) continue;
    const entry = ensureEntry(row.profileId, row.username, row.avatar ?? null, row.xp ?? 0);
    entry.totalPoints += row.points ?? 0;
    entry.gamesPlayed += 1;
    entry.numberSumsGamesPlayed += 1;
  }

  for (const row of nonogramRows) {
    if (!row.profileId) continue;
    const entry = ensureEntry(row.profileId, row.username, row.avatar ?? null, row.xp ?? 0);
    entry.totalPoints += row.points ?? 0;
    entry.gamesPlayed += 1;
    entry.nonogramGamesPlayed += 1;
  }

  for (const row of findNumberRows) {
    if (!row.profileId) continue;
    const entry = ensureEntry(row.profileId, row.username, row.avatar ?? null, row.xp ?? 0);
    entry.totalPoints += row.points ?? 0;
    entry.gamesPlayed += 1;
    entry.findNumberGamesPlayed += 1;
  }

  for (const row of solitaireRows) {
    if (!row.profileId) continue;
    const entry = ensureEntry(row.profileId, row.username, row.avatar ?? null, row.xp ?? 0);
    entry.totalPoints += row.points ?? 0;
    entry.gamesPlayed += 1;
    entry.solitaireGamesPlayed += 1;
  }

  for (const row of spiderRows) {
    if (!row.profileId) continue;
    const entry = ensureEntry(row.profileId, row.username, row.avatar ?? null, row.xp ?? 0);
    entry.totalPoints += row.points ?? 0;
    entry.gamesPlayed += 1;
    entry.spiderGamesPlayed += 1;
  }

  for (const row of freecellRows) {
    if (!row.profileId) continue;
    const entry = ensureEntry(row.profileId, row.username, row.avatar ?? null, row.xp ?? 0);
    entry.totalPoints += row.points ?? 0;
    entry.gamesPlayed += 1;
    entry.freecellGamesPlayed += 1;
  }
  for (const row of pyramidRows) {
    if (!row.profileId) continue;
    const entry = ensureEntry(row.profileId, row.username, row.avatar ?? null, row.xp ?? 0);
    entry.totalPoints += row.points ?? 0;
    entry.gamesPlayed += 1;
    entry.pyramidGamesPlayed += 1;
  }
  for (const row of tripeaksRows) {
    if (!row.profileId) continue;
    const entry = ensureEntry(row.profileId, row.username, row.avatar ?? null, row.xp ?? 0);
    entry.totalPoints += row.points ?? 0;
    entry.gamesPlayed += 1;
    entry.tripeaksGamesPlayed += 1;
  }
  for (const row of crescentRows) {
    if (!row.profileId) continue;
    const entry = ensureEntry(row.profileId, row.username, row.avatar ?? null, row.xp ?? 0);
    entry.totalPoints += row.points ?? 0;
    entry.gamesPlayed += 1;
    entry.crescentGamesPlayed += 1;
  }

  for (const row of colorLoopsRows) {
    if (!row.profileId) continue;
    const entry = ensureEntry(row.profileId, row.username, row.avatar ?? null, row.xp ?? 0);
    entry.totalPoints += row.points ?? 0;
    entry.gamesPlayed += 1;
    entry.colorLoopsGamesPlayed += 1;
  }

  for (const row of colorFillRows) {
    if (!row.profileId) continue;
    const entry = ensureEntry(row.profileId, row.username, row.avatar ?? null, row.xp ?? 0);
    entry.totalPoints += row.points ?? 0;
    entry.gamesPlayed += 1;
    entry.colorFillGamesPlayed += 1;
  }

  for (const row of colorBallsRows) {
    if (!row.profileId) continue;
    const entry = ensureEntry(row.profileId, row.username, row.avatar ?? null, row.xp ?? 0);
    entry.totalPoints += row.points ?? 0;
    entry.gamesPlayed += 1;
    entry.colorBallsGamesPlayed += 1;
  }

  for (const row of tensRows) {
    if (!row.profileId) continue;
    const entry = ensureEntry(row.profileId, row.username, row.avatar ?? null, row.xp ?? 0);
    entry.totalPoints += row.points ?? 0;
    entry.gamesPlayed += 1;
    entry.tensGamesPlayed += 1;
  }

  for (const row of crosswordRows) {
    if (!row.profileId) continue;
    const entry = ensureEntry(row.profileId, row.username, row.avatar ?? null, row.xp ?? 0);
    entry.totalPoints += row.points ?? 0;
    entry.gamesPlayed += 1;
    entry.crosswordGamesPlayed += 1;
  }

  for (const row of numberSearchRows) {
    if (!row.profileId) continue;
    const entry = ensureEntry(row.profileId, row.username, row.avatar ?? null, row.xp ?? 0);
    entry.totalPoints += row.points ?? 0;
    entry.gamesPlayed += 1;
    entry.numberSearchGamesPlayed += 1;
  }

  for (const row of numberPathRows) {
    if (!row.profileId) continue;
    const entry = ensureEntry(row.profileId, row.username, row.avatar ?? null, row.xp ?? 0);
    entry.totalPoints += row.points ?? 0;
    entry.gamesPlayed += 1;
    entry.numberPathGamesPlayed += 1;
  }

  for (const row of colorConnectRows) {
    if (!row.profileId) continue;
    const entry = ensureEntry(row.profileId, row.username, row.avatar ?? null, row.xp ?? 0);
    entry.totalPoints += row.points ?? 0;
    entry.gamesPlayed += 1;
    entry.colorConnectGamesPlayed += 1;
  }

  for (const row of mastermindRows) {
    if (!row.profileId) continue;
    const entry = ensureEntry(row.profileId, row.username, row.avatar ?? null, row.xp ?? 0);
    entry.totalPoints += row.points ?? 0;
    entry.gamesPlayed += 1;
    entry.mastermindGamesPlayed += 1;
  }

  for (const row of typingRushRows) {
    if (!row.profileId) continue;
    const entry = ensureEntry(row.profileId, row.username, row.avatar ?? null, row.xp ?? 0);
    entry.totalPoints += row.points ?? 0;
    entry.gamesPlayed += 1;
    entry.typingRushGamesPlayed += 1;
  }

  for (const row of shikakuRows) {
    if (!row.profileId) continue;
    const entry = ensureEntry(row.profileId, row.username, row.avatar ?? null, row.xp ?? 0);
    entry.totalPoints += row.points ?? 0;
    entry.gamesPlayed += 1;
    entry.shikakuGamesPlayed += 1;
  }

  for (const row of ringSortRows) {
    if (!row.profileId) continue;
    const entry = ensureEntry(row.profileId, row.username, row.avatar ?? null, row.xp ?? 0);
    entry.totalPoints += row.points ?? 0;
    entry.gamesPlayed += 1;
    entry.ringSortGamesPlayed += 1;
  }

  for (const row of boltSortRows) {
    if (!row.profileId) continue;
    const entry = ensureEntry(row.profileId, row.username, row.avatar ?? null, row.xp ?? 0);
    entry.totalPoints += row.points ?? 0;
    entry.gamesPlayed += 1;
    entry.boltSortGamesPlayed += 1;
  }

  for (const row of trafficJamRows) {
    if (!row.profileId) continue;
    const entry = ensureEntry(row.profileId, row.username, row.avatar ?? null, row.xp ?? 0);
    entry.totalPoints += row.points ?? 0;
    entry.gamesPlayed += 1;
    entry.trafficJamGamesPlayed += 1;
  }

  for (const row of parkingLotRows) {
    if (!row.profileId) continue;
    const entry = ensureEntry(row.profileId, row.username, row.avatar ?? null, row.xp ?? 0);
    entry.totalPoints += row.points ?? 0;
    entry.gamesPlayed += 1;
    entry.parkingLotGamesPlayed += 1;
  }

  for (const row of animalEscapeRows) {
    if (!row.profileId) continue;
    const entry = ensureEntry(row.profileId, row.username, row.avatar ?? null, row.xp ?? 0);
    entry.totalPoints += row.points ?? 0;
    entry.gamesPlayed += 1;
    entry.animalEscapeGamesPlayed += 1;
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
    pipeConnectGamesPlayed: data.pipeConnectGamesPlayed,
    ballRollGamesPlayed: data.ballRollGamesPlayed,
    mazeGamesPlayed: data.mazeGamesPlayed,
    mathsOperatorGamesPlayed: data.mathsOperatorGamesPlayed,
    lightConnectGamesPlayed: data.lightConnectGamesPlayed,
    aptitudeGamesPlayed: data.aptitudeGamesPlayed,
    boxPushGamesPlayed: data.boxPushGamesPlayed,
    liquidTubeGamesPlayed: data.liquidTubeGamesPlayed,
    ballSortGamesPlayed: data.ballSortGamesPlayed,
    numberSumsGamesPlayed: data.numberSumsGamesPlayed,
    nonogramGamesPlayed: data.nonogramGamesPlayed,
    findNumberGamesPlayed: data.findNumberGamesPlayed,
    solitaireGamesPlayed: data.solitaireGamesPlayed,
    spiderGamesPlayed: data.spiderGamesPlayed,
    freecellGamesPlayed: data.freecellGamesPlayed,
    pyramidGamesPlayed: data.pyramidGamesPlayed,
    tripeaksGamesPlayed: data.tripeaksGamesPlayed,
    crescentGamesPlayed: data.crescentGamesPlayed,
    colorLoopsGamesPlayed: data.colorLoopsGamesPlayed,
    colorFillGamesPlayed: data.colorFillGamesPlayed,
    colorBallsGamesPlayed: data.colorBallsGamesPlayed,
    tensGamesPlayed: data.tensGamesPlayed,
    crosswordGamesPlayed: data.crosswordGamesPlayed,
    numberSearchGamesPlayed: data.numberSearchGamesPlayed,
    numberPathGamesPlayed: data.numberPathGamesPlayed,
    colorConnectGamesPlayed: data.colorConnectGamesPlayed,
    mastermindGamesPlayed: data.mastermindGamesPlayed,
    typingRushGamesPlayed: data.typingRushGamesPlayed,
    shikakuGamesPlayed: data.shikakuGamesPlayed,
    ringSortGamesPlayed: data.ringSortGamesPlayed,
    boltSortGamesPlayed: data.boltSortGamesPlayed,
    trafficJamGamesPlayed: data.trafficJamGamesPlayed,
    parkingLotGamesPlayed: data.parkingLotGamesPlayed,
    animalEscapeGamesPlayed: data.animalEscapeGamesPlayed,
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
      gridSizeVal: sudokuPuzzlesTable.gridSize,
      points: sudokuGamesTable.points,
    })
    .from(sudokuGamesTable)
    .innerJoin(sudokuPuzzlesTable, eq(sudokuGamesTable.puzzleId, sudokuPuzzlesTable.id))
    .where(
      range
        ? and(
            eq(sudokuGamesTable.status, "completed"),
            eq(sudokuGamesTable.profileId, profileId),
            gte(sudokuGamesTable.completedAt, range.start),
            lt(sudokuGamesTable.completedAt, range.end),
          )
        : and(
            eq(sudokuGamesTable.status, "completed"),
            eq(sudokuGamesTable.profileId, profileId),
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

  const pipeConnectRows2 = await db.select({ difficulty: pipeConnectGamesTable.difficulty, points: pipeConnectGamesTable.points })
    .from(pipeConnectGamesTable).where(range ? and(eq(pipeConnectGamesTable.status, "completed"), eq(pipeConnectGamesTable.profileId, profileId), gte(pipeConnectGamesTable.completedAt, range.start), lt(pipeConnectGamesTable.completedAt, range.end)) : and(eq(pipeConnectGamesTable.status, "completed"), eq(pipeConnectGamesTable.profileId, profileId)));

  const pipeConnectByDifficulty = new Map<string, { points: number; games: number }>();
  for (const row of pipeConnectRows2) {
    const current = pipeConnectByDifficulty.get(row.difficulty) ?? { points: 0, games: 0 };
    current.points += row.points ?? 0;
    current.games += 1;
    pipeConnectByDifficulty.set(row.difficulty, current);
  }

  const ballRollRows2 = await db.select({ difficulty: ballRollGamesTable.difficulty, points: ballRollGamesTable.points })
    .from(ballRollGamesTable).where(range ? and(eq(ballRollGamesTable.status, "completed"), eq(ballRollGamesTable.profileId, profileId), gte(ballRollGamesTable.completedAt, range.start), lt(ballRollGamesTable.completedAt, range.end)) : and(eq(ballRollGamesTable.status, "completed"), eq(ballRollGamesTable.profileId, profileId)));
  const ballRollByDifficulty = new Map<string, { points: number; games: number }>();
  for (const row of ballRollRows2) {
    const current = ballRollByDifficulty.get(row.difficulty) ?? { points: 0, games: 0 };
    current.points += row.points ?? 0;
    current.games += 1;
    ballRollByDifficulty.set(row.difficulty, current);
  }

  const mazeRows2 = await db.select({ difficulty: mazeGamesTable.difficulty, points: mazeGamesTable.points })
    .from(mazeGamesTable).where(range ? and(eq(mazeGamesTable.status, "completed"), eq(mazeGamesTable.profileId, profileId), gte(mazeGamesTable.completedAt, range.start), lt(mazeGamesTable.completedAt, range.end)) : and(eq(mazeGamesTable.status, "completed"), eq(mazeGamesTable.profileId, profileId)));
  const mazeByDifficulty = new Map<string, { points: number; games: number }>();
  for (const row of mazeRows2) {
    const current = mazeByDifficulty.get(row.difficulty) ?? { points: 0, games: 0 };
    current.points += row.points ?? 0;
    current.games += 1;
    mazeByDifficulty.set(row.difficulty, current);
  }

  const mathsOperatorRows2 = await db.select({ difficulty: mathsOperatorGamesTable.difficulty, points: mathsOperatorGamesTable.points })
    .from(mathsOperatorGamesTable).where(range ? and(eq(mathsOperatorGamesTable.status, "completed"), eq(mathsOperatorGamesTable.profileId, profileId), gte(mathsOperatorGamesTable.completedAt, range.start), lt(mathsOperatorGamesTable.completedAt, range.end)) : and(eq(mathsOperatorGamesTable.status, "completed"), eq(mathsOperatorGamesTable.profileId, profileId)));

  const mathsOperatorByDifficulty = new Map<string, { points: number; games: number }>();
  for (const row of mathsOperatorRows2) {
    const current = mathsOperatorByDifficulty.get(row.difficulty) ?? { points: 0, games: 0 };
    current.points += row.points ?? 0;
    current.games += 1;
    mathsOperatorByDifficulty.set(row.difficulty, current);
  }

  const lightConnectRows2 = await db.select({ difficulty: lightConnectGamesTable.difficulty, points: lightConnectGamesTable.points })
    .from(lightConnectGamesTable).where(range ? and(eq(lightConnectGamesTable.status, "completed"), eq(lightConnectGamesTable.profileId, profileId), gte(lightConnectGamesTable.completedAt, range.start), lt(lightConnectGamesTable.completedAt, range.end)) : and(eq(lightConnectGamesTable.status, "completed"), eq(lightConnectGamesTable.profileId, profileId)));

  const lightConnectByDifficulty = new Map<string, { points: number; games: number }>();
  for (const row of lightConnectRows2) {
    const current = lightConnectByDifficulty.get(row.difficulty) ?? { points: 0, games: 0 };
    current.points += row.points ?? 0;
    current.games += 1;
    lightConnectByDifficulty.set(row.difficulty, current);
  }

  const aptitudeRows2 = await db.select({ difficulty: aptitudeGamesTable.difficulty, points: aptitudeGamesTable.points })
    .from(aptitudeGamesTable).where(range ? and(eq(aptitudeGamesTable.status, "completed"), eq(aptitudeGamesTable.profileId, profileId), gte(aptitudeGamesTable.completedAt, range.start), lt(aptitudeGamesTable.completedAt, range.end)) : and(eq(aptitudeGamesTable.status, "completed"), eq(aptitudeGamesTable.profileId, profileId)));

  const aptitudeByDifficulty = new Map<string, { points: number; games: number }>();
  for (const row of aptitudeRows2) {
    const current = aptitudeByDifficulty.get(row.difficulty) ?? { points: 0, games: 0 };
    current.points += row.points ?? 0;
    current.games += 1;
    aptitudeByDifficulty.set(row.difficulty, current);
  }

  const boxPushRows2 = await db.select({ difficulty: boxPushGamesTable.difficulty, points: boxPushGamesTable.points })
    .from(boxPushGamesTable).where(range ? and(eq(boxPushGamesTable.status, "completed"), eq(boxPushGamesTable.profileId, profileId), gte(boxPushGamesTable.completedAt, range.start), lt(boxPushGamesTable.completedAt, range.end)) : and(eq(boxPushGamesTable.status, "completed"), eq(boxPushGamesTable.profileId, profileId)));

  const boxPushByDifficulty = new Map<string, { points: number; games: number }>();
  for (const row of boxPushRows2) {
    const current = boxPushByDifficulty.get(row.difficulty) ?? { points: 0, games: 0 };
    current.points += row.points ?? 0;
    current.games += 1;
    boxPushByDifficulty.set(row.difficulty, current);
  }

  const liquidTubeRows2 = await db.select({ difficulty: liquidTubeGamesTable.difficulty, points: liquidTubeGamesTable.points })
    .from(liquidTubeGamesTable).where(range ? and(eq(liquidTubeGamesTable.status, "completed"), eq(liquidTubeGamesTable.profileId, profileId), gte(liquidTubeGamesTable.completedAt, range.start), lt(liquidTubeGamesTable.completedAt, range.end)) : and(eq(liquidTubeGamesTable.status, "completed"), eq(liquidTubeGamesTable.profileId, profileId)));

  const liquidTubeByDifficulty = new Map<string, { points: number; games: number }>();
  for (const row of liquidTubeRows2) {
    const current = liquidTubeByDifficulty.get(row.difficulty) ?? { points: 0, games: 0 };
    current.points += row.points ?? 0;
    current.games += 1;
    liquidTubeByDifficulty.set(row.difficulty, current);
  }

  const ballSortRows2 = await db.select({ difficulty: ballSortGamesTable.difficulty, points: ballSortGamesTable.points })
    .from(ballSortGamesTable).where(range ? and(eq(ballSortGamesTable.status, "completed"), eq(ballSortGamesTable.profileId, profileId), gte(ballSortGamesTable.completedAt, range.start), lt(ballSortGamesTable.completedAt, range.end)) : and(eq(ballSortGamesTable.status, "completed"), eq(ballSortGamesTable.profileId, profileId)));

  const ballSortByDifficulty = new Map<string, { points: number; games: number }>();
  for (const row of ballSortRows2) {
    const current = ballSortByDifficulty.get(row.difficulty) ?? { points: 0, games: 0 };
    current.points += row.points ?? 0;
    current.games += 1;
    ballSortByDifficulty.set(row.difficulty, current);
  }

  const numberSumsRows2 = await db.select({ difficulty: numberSumsGamesTable.difficulty, points: numberSumsGamesTable.points })
    .from(numberSumsGamesTable).where(range ? and(eq(numberSumsGamesTable.status, "completed"), eq(numberSumsGamesTable.profileId, profileId), gte(numberSumsGamesTable.completedAt, range.start), lt(numberSumsGamesTable.completedAt, range.end)) : and(eq(numberSumsGamesTable.status, "completed"), eq(numberSumsGamesTable.profileId, profileId)));

  const numberSumsByDifficulty = new Map<string, { points: number; games: number }>();
  for (const row of numberSumsRows2) {
    const current = numberSumsByDifficulty.get(row.difficulty) ?? { points: 0, games: 0 };
    current.points += row.points ?? 0;
    current.games += 1;
    numberSumsByDifficulty.set(row.difficulty, current);
  }

  const nonogramRows2 = await db.select({ difficulty: nonogramGamesTable.difficulty, points: nonogramGamesTable.points })
    .from(nonogramGamesTable).where(range ? and(eq(nonogramGamesTable.status, "completed"), eq(nonogramGamesTable.profileId, profileId), gte(nonogramGamesTable.completedAt, range.start), lt(nonogramGamesTable.completedAt, range.end)) : and(eq(nonogramGamesTable.status, "completed"), eq(nonogramGamesTable.profileId, profileId)));

  const nonogramByDifficulty = new Map<string, { points: number; games: number }>();
  for (const row of nonogramRows2) {
    const current = nonogramByDifficulty.get(row.difficulty) ?? { points: 0, games: 0 };
    current.points += row.points ?? 0;
    current.games += 1;
    nonogramByDifficulty.set(row.difficulty, current);
  }

  const findNumberRows2 = await db.select({ difficulty: findNumberGamesTable.difficulty, points: findNumberGamesTable.points })
    .from(findNumberGamesTable).where(range ? and(eq(findNumberGamesTable.status, "completed"), eq(findNumberGamesTable.profileId, profileId), gte(findNumberGamesTable.completedAt, range.start), lt(findNumberGamesTable.completedAt, range.end)) : and(eq(findNumberGamesTable.status, "completed"), eq(findNumberGamesTable.profileId, profileId)));

  const findNumberByDifficulty = new Map<string, { points: number; games: number }>();
  for (const row of findNumberRows2) {
    const current = findNumberByDifficulty.get(row.difficulty) ?? { points: 0, games: 0 };
    current.points += row.points ?? 0;
    current.games += 1;
    findNumberByDifficulty.set(row.difficulty, current);
  }

  const solitaireRows2 = await db.select({ difficulty: solitaireGamesTable.difficulty, points: solitaireGamesTable.points })
    .from(solitaireGamesTable).where(range ? and(eq(solitaireGamesTable.status, "completed"), eq(solitaireGamesTable.profileId, profileId), gte(solitaireGamesTable.completedAt, range.start), lt(solitaireGamesTable.completedAt, range.end)) : and(eq(solitaireGamesTable.status, "completed"), eq(solitaireGamesTable.profileId, profileId)));

  const solitaireByDifficulty = new Map<string, { points: number; games: number }>();
  for (const row of solitaireRows2) {
    const current = solitaireByDifficulty.get(row.difficulty) ?? { points: 0, games: 0 };
    current.points += row.points ?? 0;
    current.games += 1;
    solitaireByDifficulty.set(row.difficulty, current);
  }

  const spiderRows2 = await db.select({ difficulty: spiderGamesTable.difficulty, points: spiderGamesTable.points })
    .from(spiderGamesTable).where(range ? and(eq(spiderGamesTable.status, "completed"), eq(spiderGamesTable.profileId, profileId), gte(spiderGamesTable.completedAt, range.start), lt(spiderGamesTable.completedAt, range.end)) : and(eq(spiderGamesTable.status, "completed"), eq(spiderGamesTable.profileId, profileId)));

  const spiderByDifficulty = new Map<string, { points: number; games: number }>();
  for (const row of spiderRows2) {
    const current = spiderByDifficulty.get(row.difficulty) ?? { points: 0, games: 0 };
    current.points += row.points ?? 0;
    current.games += 1;
    spiderByDifficulty.set(row.difficulty, current);
  }

  const freecellRows2 = await db.select({ difficulty: freecellGamesTable.difficulty, points: freecellGamesTable.points })
    .from(freecellGamesTable).where(range ? and(eq(freecellGamesTable.status, "completed"), eq(freecellGamesTable.profileId, profileId), gte(freecellGamesTable.completedAt, range.start), lt(freecellGamesTable.completedAt, range.end)) : and(eq(freecellGamesTable.status, "completed"), eq(freecellGamesTable.profileId, profileId)));

  const freecellByDifficulty = new Map<string, { points: number; games: number }>();
  for (const row of freecellRows2) {
    const current = freecellByDifficulty.get(row.difficulty) ?? { points: 0, games: 0 };
    current.points += row.points ?? 0;
    current.games += 1;
    freecellByDifficulty.set(row.difficulty, current);
  }

  const pyramidRows2 = await db.select({ difficulty: pyramidGamesTable.difficulty, points: pyramidGamesTable.points })
    .from(pyramidGamesTable).where(range ? and(eq(pyramidGamesTable.status, "completed"), eq(pyramidGamesTable.profileId, profileId), gte(pyramidGamesTable.completedAt, range.start), lt(pyramidGamesTable.completedAt, range.end)) : and(eq(pyramidGamesTable.status, "completed"), eq(pyramidGamesTable.profileId, profileId)));

  const tripeaksRows2 = await db.select({ difficulty: tripeaksGamesTable.difficulty, points: tripeaksGamesTable.points })
    .from(tripeaksGamesTable).where(range ? and(eq(tripeaksGamesTable.status, "completed"), eq(tripeaksGamesTable.profileId, profileId), gte(tripeaksGamesTable.completedAt, range.start), lt(tripeaksGamesTable.completedAt, range.end)) : and(eq(tripeaksGamesTable.status, "completed"), eq(tripeaksGamesTable.profileId, profileId)));
  const crescentRows2 = await db.select({ difficulty: crescentGamesTable.difficulty, points: crescentGamesTable.points })
    .from(crescentGamesTable).where(range ? and(eq(crescentGamesTable.status, "completed"), eq(crescentGamesTable.profileId, profileId), gte(crescentGamesTable.completedAt, range.start), lt(crescentGamesTable.completedAt, range.end)) : and(eq(crescentGamesTable.status, "completed"), eq(crescentGamesTable.profileId, profileId)));

  const pyramidByDifficulty = new Map<string, { points: number; games: number }>();
  for (const row of pyramidRows2) {
    const current = pyramidByDifficulty.get(row.difficulty) ?? { points: 0, games: 0 };
    current.points += row.points ?? 0;
    current.games += 1;
    pyramidByDifficulty.set(row.difficulty, current);
  }
  const tripeaksByDifficulty = new Map<string, { points: number; games: number }>();
  for (const row of tripeaksRows2) {
    const current = tripeaksByDifficulty.get(row.difficulty) ?? { points: 0, games: 0 };
    current.points += row.points ?? 0;
    current.games += 1;
    tripeaksByDifficulty.set(row.difficulty, current);
  }
  const crescentByDifficulty = new Map<string, { points: number; games: number }>();
  for (const row of crescentRows2) {
    const current = crescentByDifficulty.get(row.difficulty) ?? { points: 0, games: 0 };
    current.points += row.points ?? 0;
    current.games += 1;
    crescentByDifficulty.set(row.difficulty, current);
  }

  const colorLoopsRows2 = await db.select({ difficulty: colorLoopsGamesTable.difficulty, points: colorLoopsGamesTable.points })
    .from(colorLoopsGamesTable).where(range ? and(eq(colorLoopsGamesTable.status, "completed"), eq(colorLoopsGamesTable.profileId, profileId), gte(colorLoopsGamesTable.completedAt, range.start), lt(colorLoopsGamesTable.completedAt, range.end)) : and(eq(colorLoopsGamesTable.status, "completed"), eq(colorLoopsGamesTable.profileId, profileId)));

  const colorLoopsByDifficulty = new Map<string, { points: number; games: number }>();
  for (const row of colorLoopsRows2) {
    const current = colorLoopsByDifficulty.get(row.difficulty) ?? { points: 0, games: 0 };
    current.points += row.points ?? 0;
    current.games += 1;
    colorLoopsByDifficulty.set(row.difficulty, current);
  }

  const colorBallsRows2 = await db.select({ difficulty: colorBallsGamesTable.difficulty, points: colorBallsGamesTable.points })
    .from(colorBallsGamesTable).where(range ? and(eq(colorBallsGamesTable.status, "completed"), eq(colorBallsGamesTable.profileId, profileId), gte(colorBallsGamesTable.completedAt, range.start), lt(colorBallsGamesTable.completedAt, range.end)) : and(eq(colorBallsGamesTable.status, "completed"), eq(colorBallsGamesTable.profileId, profileId)));
  const colorBallsByDifficulty = new Map<string, { points: number; games: number }>();
  for (const row of colorBallsRows2) {
    const current = colorBallsByDifficulty.get(row.difficulty) ?? { points: 0, games: 0 };
    current.points += row.points ?? 0;
    current.games += 1;
    colorBallsByDifficulty.set(row.difficulty, current);
  }
  const tensRows2 = await db.select({ difficulty: tensGamesTable.difficulty, points: tensGamesTable.points })
    .from(tensGamesTable).where(range ? and(eq(tensGamesTable.status, "completed"), eq(tensGamesTable.profileId, profileId), gte(tensGamesTable.completedAt, range.start), lt(tensGamesTable.completedAt, range.end)) : and(eq(tensGamesTable.status, "completed"), eq(tensGamesTable.profileId, profileId)));
  const tensByDifficulty = new Map<string, { points: number; games: number }>();
  for (const row of tensRows2) {
    const current = tensByDifficulty.get(row.difficulty) ?? { points: 0, games: 0 };
    current.points += row.points ?? 0;
    current.games += 1;
    tensByDifficulty.set(row.difficulty, current);
  }
  const crosswordRows2 = await db.select({ difficulty: crosswordGamesTable.difficulty, points: crosswordGamesTable.points })
    .from(crosswordGamesTable).where(range ? and(eq(crosswordGamesTable.status, "completed"), eq(crosswordGamesTable.profileId, profileId), gte(crosswordGamesTable.completedAt, range.start), lt(crosswordGamesTable.completedAt, range.end)) : and(eq(crosswordGamesTable.status, "completed"), eq(crosswordGamesTable.profileId, profileId)));
  const crosswordByDifficulty = new Map<string, { points: number; games: number }>();
  for (const row of crosswordRows2) {
    const current = crosswordByDifficulty.get(row.difficulty) ?? { points: 0, games: 0 };
    current.points += row.points ?? 0;
    current.games += 1;
    crosswordByDifficulty.set(row.difficulty, current);
  }
  const numberSearchRows2 = await db.select({ difficulty: numberSearchGamesTable.difficulty, points: numberSearchGamesTable.points })
    .from(numberSearchGamesTable).where(range ? and(eq(numberSearchGamesTable.status, "completed"), eq(numberSearchGamesTable.profileId, profileId), gte(numberSearchGamesTable.completedAt, range.start), lt(numberSearchGamesTable.completedAt, range.end)) : and(eq(numberSearchGamesTable.status, "completed"), eq(numberSearchGamesTable.profileId, profileId)));
  const numberSearchByDifficulty = new Map<string, { points: number; games: number }>();
  for (const row of numberSearchRows2) {
    const current = numberSearchByDifficulty.get(row.difficulty) ?? { points: 0, games: 0 };
    current.points += row.points ?? 0;
    current.games += 1;
    numberSearchByDifficulty.set(row.difficulty, current);
  }
  const numberPathRows2 = await db.select({ difficulty: numberPathGamesTable.difficulty, points: numberPathGamesTable.points })
    .from(numberPathGamesTable).where(range ? and(eq(numberPathGamesTable.status, "completed"), eq(numberPathGamesTable.profileId, profileId), gte(numberPathGamesTable.completedAt, range.start), lt(numberPathGamesTable.completedAt, range.end)) : and(eq(numberPathGamesTable.status, "completed"), eq(numberPathGamesTable.profileId, profileId)));
  const numberPathByDifficulty = new Map<string, { points: number; games: number }>();
  for (const row of numberPathRows2) {
    const current = numberPathByDifficulty.get(row.difficulty) ?? { points: 0, games: 0 };
    current.points += row.points ?? 0;
    current.games += 1;
    numberPathByDifficulty.set(row.difficulty, current);
  }
  const colorConnectRows2 = await db.select({ difficulty: colorConnectGamesTable.difficulty, points: colorConnectGamesTable.points })
    .from(colorConnectGamesTable).where(range ? and(eq(colorConnectGamesTable.status, "completed"), eq(colorConnectGamesTable.profileId, profileId), gte(colorConnectGamesTable.completedAt, range.start), lt(colorConnectGamesTable.completedAt, range.end)) : and(eq(colorConnectGamesTable.status, "completed"), eq(colorConnectGamesTable.profileId, profileId)));
  const colorConnectByDifficulty = new Map<string, { points: number; games: number }>();
  for (const row of colorConnectRows2) {
    const current = colorConnectByDifficulty.get(row.difficulty) ?? { points: 0, games: 0 };
    current.points += row.points ?? 0;
    current.games += 1;
    colorConnectByDifficulty.set(row.difficulty, current);
  }
  const mastermindRows2 = await db.select({ difficulty: mastermindGamesTable.difficulty, points: mastermindGamesTable.points })
    .from(mastermindGamesTable).where(range ? and(eq(mastermindGamesTable.status, "completed"), eq(mastermindGamesTable.solved, true), eq(mastermindGamesTable.profileId, profileId), gte(mastermindGamesTable.completedAt, range.start), lt(mastermindGamesTable.completedAt, range.end)) : and(eq(mastermindGamesTable.status, "completed"), eq(mastermindGamesTable.solved, true), eq(mastermindGamesTable.profileId, profileId)));
  const mastermindByDifficulty = new Map<string, { points: number; games: number }>();
  for (const row of mastermindRows2) {
    const current = mastermindByDifficulty.get(row.difficulty) ?? { points: 0, games: 0 };
    current.points += row.points ?? 0;
    current.games += 1;
    mastermindByDifficulty.set(row.difficulty, current);
  }
  const typingRushRows2 = await db.select({ difficulty: typingRushGamesTable.difficulty, points: typingRushGamesTable.points })
    .from(typingRushGamesTable).where(range ? and(eq(typingRushGamesTable.status, "completed"), eq(typingRushGamesTable.profileId, profileId), gte(typingRushGamesTable.completedAt, range.start), lt(typingRushGamesTable.completedAt, range.end)) : and(eq(typingRushGamesTable.status, "completed"), eq(typingRushGamesTable.profileId, profileId)));
  const typingRushByDifficulty = new Map<string, { points: number; games: number }>();
  for (const row of typingRushRows2) {
    const current = typingRushByDifficulty.get(row.difficulty) ?? { points: 0, games: 0 };
    current.points += row.points ?? 0;
    current.games += 1;
    typingRushByDifficulty.set(row.difficulty, current);
  }
  const colorFillRows2 = await db.select({ difficulty: colorFillGamesTable.difficulty, points: colorFillGamesTable.points })
    .from(colorFillGamesTable).where(range ? and(eq(colorFillGamesTable.status, "completed"), eq(colorFillGamesTable.profileId, profileId), gte(colorFillGamesTable.completedAt, range.start), lt(colorFillGamesTable.completedAt, range.end)) : and(eq(colorFillGamesTable.status, "completed"), eq(colorFillGamesTable.profileId, profileId)));

  const colorFillByDifficulty = new Map<string, { points: number; games: number }>();
  for (const row of colorFillRows2) {
    const current = colorFillByDifficulty.get(row.difficulty) ?? { points: 0, games: 0 };
    current.points += row.points ?? 0;
    current.games += 1;
    colorFillByDifficulty.set(row.difficulty, current);
  }

  const shikakuRows2 = await db.select({ difficulty: shikakuGamesTable.difficulty, points: shikakuGamesTable.points })
    .from(shikakuGamesTable).where(range ? and(eq(shikakuGamesTable.status, "completed"), eq(shikakuGamesTable.profileId, profileId), gte(shikakuGamesTable.completedAt, range.start), lt(shikakuGamesTable.completedAt, range.end)) : and(eq(shikakuGamesTable.status, "completed"), eq(shikakuGamesTable.profileId, profileId)));

  const shikakuByDifficulty = new Map<string, { points: number; games: number }>();
  for (const row of shikakuRows2) {
    const current = shikakuByDifficulty.get(row.difficulty) ?? { points: 0, games: 0 };
    current.points += row.points ?? 0;
    current.games += 1;
    shikakuByDifficulty.set(row.difficulty, current);
  }

  const ringSortRows2 = await db.select({ difficulty: ringSortGamesTable.difficulty, points: ringSortGamesTable.points })
    .from(ringSortGamesTable).where(range ? and(eq(ringSortGamesTable.status, "completed"), eq(ringSortGamesTable.profileId, profileId), gte(ringSortGamesTable.completedAt, range.start), lt(ringSortGamesTable.completedAt, range.end)) : and(eq(ringSortGamesTable.status, "completed"), eq(ringSortGamesTable.profileId, profileId)));

  const ringSortByDifficulty = new Map<string, { points: number; games: number }>();
  for (const row of ringSortRows2) {
    const current = ringSortByDifficulty.get(row.difficulty) ?? { points: 0, games: 0 };
    current.points += row.points ?? 0;
    current.games += 1;
    ringSortByDifficulty.set(row.difficulty, current);
  }

  const boltSortRows2 = await db.select({ difficulty: boltSortGamesTable.difficulty, points: boltSortGamesTable.points })
    .from(boltSortGamesTable).where(range ? and(eq(boltSortGamesTable.status, "completed"), eq(boltSortGamesTable.profileId, profileId), gte(boltSortGamesTable.completedAt, range.start), lt(boltSortGamesTable.completedAt, range.end)) : and(eq(boltSortGamesTable.status, "completed"), eq(boltSortGamesTable.profileId, profileId)));

  const boltSortByDifficulty = new Map<string, { points: number; games: number }>();
  for (const row of boltSortRows2) {
    const current = boltSortByDifficulty.get(row.difficulty) ?? { points: 0, games: 0 };
    current.points += row.points ?? 0;
    current.games += 1;
    boltSortByDifficulty.set(row.difficulty, current);
  }

  const trafficJamRows2 = await db.select({ difficulty: trafficJamGamesTable.difficulty, points: trafficJamGamesTable.points })
    .from(trafficJamGamesTable).where(range ? and(eq(trafficJamGamesTable.status, "completed"), eq(trafficJamGamesTable.profileId, profileId), gte(trafficJamGamesTable.completedAt, range.start), lt(trafficJamGamesTable.completedAt, range.end)) : and(eq(trafficJamGamesTable.status, "completed"), eq(trafficJamGamesTable.profileId, profileId)));

  const trafficJamByDifficulty = new Map<string, { points: number; games: number }>();
  for (const row of trafficJamRows2) {
    const current = trafficJamByDifficulty.get(row.difficulty) ?? { points: 0, games: 0 };
    current.points += row.points ?? 0;
    current.games += 1;
    trafficJamByDifficulty.set(row.difficulty, current);
  }

  const parkingLotRows2 = await db.select({ difficulty: parkingLotGamesTable.difficulty, points: parkingLotGamesTable.points })
    .from(parkingLotGamesTable).where(range ? and(eq(parkingLotGamesTable.status, "completed"), eq(parkingLotGamesTable.profileId, profileId), gte(parkingLotGamesTable.completedAt, range.start), lt(parkingLotGamesTable.completedAt, range.end)) : and(eq(parkingLotGamesTable.status, "completed"), eq(parkingLotGamesTable.profileId, profileId)));

  const parkingLotByDifficulty = new Map<string, { points: number; games: number }>();
  for (const row of parkingLotRows2) {
    const current = parkingLotByDifficulty.get(row.difficulty) ?? { points: 0, games: 0 };
    current.points += row.points ?? 0;
    current.games += 1;
    parkingLotByDifficulty.set(row.difficulty, current);
  }

  const animalEscapeRows2 = await db.select({ difficulty: animalEscapeGamesTable.difficulty, points: animalEscapeGamesTable.points })
    .from(animalEscapeGamesTable).where(range ? and(eq(animalEscapeGamesTable.status, "completed"), eq(animalEscapeGamesTable.profileId, profileId), gte(animalEscapeGamesTable.completedAt, range.start), lt(animalEscapeGamesTable.completedAt, range.end)) : and(eq(animalEscapeGamesTable.status, "completed"), eq(animalEscapeGamesTable.profileId, profileId)));

  const animalEscapeByDifficulty = new Map<string, { points: number; games: number }>();
  for (const row of animalEscapeRows2) {
    const current = animalEscapeByDifficulty.get(row.difficulty) ?? { points: 0, games: 0 };
    current.points += row.points ?? 0;
    current.games += 1;
    animalEscapeByDifficulty.set(row.difficulty, current);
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
    pipeConnect: (["easy", "medium", "hard", "expert"] as const).map((difficulty) => ({
      difficulty,
      points: pipeConnectByDifficulty.get(difficulty)?.points ?? 0,
      games: pipeConnectByDifficulty.get(difficulty)?.games ?? 0,
    })),
    ballRoll: (["easy", "medium", "hard", "expert"] as const).map((difficulty) => ({
      difficulty,
      points: ballRollByDifficulty.get(difficulty)?.points ?? 0,
      games: ballRollByDifficulty.get(difficulty)?.games ?? 0,
    })),
    maze: (["easy", "medium", "hard", "expert"] as const).map((difficulty) => ({
      difficulty,
      points: mazeByDifficulty.get(difficulty)?.points ?? 0,
      games: mazeByDifficulty.get(difficulty)?.games ?? 0,
    })),
    mathsOperator: (["easy", "medium", "hard", "expert"] as const).map((difficulty) => ({
      difficulty,
      points: mathsOperatorByDifficulty.get(difficulty)?.points ?? 0,
      games: mathsOperatorByDifficulty.get(difficulty)?.games ?? 0,
    })),
    lightConnect: (["easy", "medium", "hard", "expert"] as const).map((difficulty) => ({
      difficulty,
      points: lightConnectByDifficulty.get(difficulty)?.points ?? 0,
      games: lightConnectByDifficulty.get(difficulty)?.games ?? 0,
    })),
    aptitude: (["easy", "medium", "hard", "expert"] as const).map((difficulty) => ({
      difficulty,
      points: aptitudeByDifficulty.get(difficulty)?.points ?? 0,
      games: aptitudeByDifficulty.get(difficulty)?.games ?? 0,
    })),
    boxPush: (["easy", "medium", "hard", "expert"] as const).map((difficulty) => ({
      difficulty,
      points: boxPushByDifficulty.get(difficulty)?.points ?? 0,
      games: boxPushByDifficulty.get(difficulty)?.games ?? 0,
    })),
    liquidTube: (["easy", "medium", "hard", "expert"] as const).map((difficulty) => ({
      difficulty,
      points: liquidTubeByDifficulty.get(difficulty)?.points ?? 0,
      games: liquidTubeByDifficulty.get(difficulty)?.games ?? 0,
    })),
    ballSort: (["easy", "medium", "hard", "expert"] as const).map((difficulty) => ({
      difficulty,
      points: ballSortByDifficulty.get(difficulty)?.points ?? 0,
      games: ballSortByDifficulty.get(difficulty)?.games ?? 0,
    })),
    numberSums: (["easy", "medium", "hard", "expert"] as const).map((difficulty) => ({
      difficulty,
      points: numberSumsByDifficulty.get(difficulty)?.points ?? 0,
      games: numberSumsByDifficulty.get(difficulty)?.games ?? 0,
    })),
    nonogram: (["easy", "medium", "hard", "expert"] as const).map((difficulty) => ({
      difficulty,
      points: nonogramByDifficulty.get(difficulty)?.points ?? 0,
      games: nonogramByDifficulty.get(difficulty)?.games ?? 0,
    })),
    findNumber: (["easy", "medium", "hard", "expert"] as const).map((difficulty) => ({
      difficulty,
      points: findNumberByDifficulty.get(difficulty)?.points ?? 0,
      games: findNumberByDifficulty.get(difficulty)?.games ?? 0,
    })),
    solitaire: (["easy", "medium", "hard", "expert"] as const).map((difficulty) => ({
      difficulty,
      points: solitaireByDifficulty.get(difficulty)?.points ?? 0,
      games: solitaireByDifficulty.get(difficulty)?.games ?? 0,
    })),
    spider: (["easy", "medium", "hard", "expert"] as const).map((difficulty) => ({
      difficulty,
      points: spiderByDifficulty.get(difficulty)?.points ?? 0,
      games: spiderByDifficulty.get(difficulty)?.games ?? 0,
    })),
    freecell: (["easy", "medium", "hard", "expert"] as const).map((difficulty) => ({
      difficulty,
      points: freecellByDifficulty.get(difficulty)?.points ?? 0,
      games: freecellByDifficulty.get(difficulty)?.games ?? 0,
    })),
    pyramid: (["easy", "medium", "hard", "expert"] as const).map((difficulty) => ({
      difficulty,
      points: pyramidByDifficulty.get(difficulty)?.points ?? 0,
      games: pyramidByDifficulty.get(difficulty)?.games ?? 0,
    })),
    crescent: (["easy", "medium", "hard", "expert"] as const).map((difficulty) => ({
      difficulty,
      points: crescentByDifficulty.get(difficulty)?.points ?? 0,
      games: crescentByDifficulty.get(difficulty)?.games ?? 0,
    })),
    tripeaks: (["easy", "medium", "hard", "expert"] as const).map((difficulty) => ({
      difficulty,
      points: tripeaksByDifficulty.get(difficulty)?.points ?? 0,
      games: tripeaksByDifficulty.get(difficulty)?.games ?? 0,
    })),
    colorLoops: (["easy", "medium", "hard", "expert"] as const).map((difficulty) => ({
      difficulty,
      points: colorLoopsByDifficulty.get(difficulty)?.points ?? 0,
      games: colorLoopsByDifficulty.get(difficulty)?.games ?? 0,
    })),
    colorBalls: (["easy", "medium", "hard", "expert"] as const).map((difficulty) => ({
      difficulty,
      points: colorBallsByDifficulty.get(difficulty)?.points ?? 0,
      games: colorBallsByDifficulty.get(difficulty)?.games ?? 0,
    })),
    tens: (["easy", "medium", "hard", "expert"] as const).map((difficulty) => ({
      difficulty,
      points: tensByDifficulty.get(difficulty)?.points ?? 0,
      games: tensByDifficulty.get(difficulty)?.games ?? 0,
    })),
    colorFill: (["easy", "medium", "hard", "expert"] as const).map((difficulty) => ({
      difficulty,
      points: colorFillByDifficulty.get(difficulty)?.points ?? 0,
      games: colorFillByDifficulty.get(difficulty)?.games ?? 0,
    })),
    crossword: (["easy", "medium", "hard", "expert"] as const).map((difficulty) => ({
      difficulty,
      points: crosswordByDifficulty.get(difficulty)?.points ?? 0,
      games: crosswordByDifficulty.get(difficulty)?.games ?? 0,
    })),
    numberSearch: (["easy", "medium", "hard", "expert"] as const).map((difficulty) => ({
      difficulty,
      points: numberSearchByDifficulty.get(difficulty)?.points ?? 0,
      games: numberSearchByDifficulty.get(difficulty)?.games ?? 0,
    })),
    numberPath: (["easy", "medium", "hard", "expert"] as const).map((difficulty) => ({
      difficulty,
      points: numberPathByDifficulty.get(difficulty)?.points ?? 0,
      games: numberPathByDifficulty.get(difficulty)?.games ?? 0,
    })),
    colorConnect: (["easy", "medium", "hard", "expert"] as const).map((difficulty) => ({
      difficulty,
      points: colorConnectByDifficulty.get(difficulty)?.points ?? 0,
      games: colorConnectByDifficulty.get(difficulty)?.games ?? 0,
    })),
    mastermind: (["easy", "medium", "hard", "expert"] as const).map((difficulty) => ({
      difficulty,
      points: mastermindByDifficulty.get(difficulty)?.points ?? 0,
      games: mastermindByDifficulty.get(difficulty)?.games ?? 0,
    })),
    typingRush: (["easy", "medium", "hard", "expert"] as const).map((difficulty) => ({
      difficulty,
      points: typingRushByDifficulty.get(difficulty)?.points ?? 0,
      games: typingRushByDifficulty.get(difficulty)?.games ?? 0,
    })),
    shikaku: (["easy", "medium", "hard", "expert"] as const).map((difficulty) => ({
      difficulty,
      points: shikakuByDifficulty.get(difficulty)?.points ?? 0,
      games: shikakuByDifficulty.get(difficulty)?.games ?? 0,
    })),
    ringSort: (["easy", "medium", "hard", "expert"] as const).map((difficulty) => ({
      difficulty,
      points: ringSortByDifficulty.get(difficulty)?.points ?? 0,
      games: ringSortByDifficulty.get(difficulty)?.games ?? 0,
    })),
    boltSort: (["easy", "medium", "hard", "expert"] as const).map((difficulty) => ({
      difficulty,
      points: boltSortByDifficulty.get(difficulty)?.points ?? 0,
      games: boltSortByDifficulty.get(difficulty)?.games ?? 0,
    })),
    trafficJam: (["easy", "medium", "hard", "expert"] as const).map((difficulty) => ({
      difficulty,
      points: trafficJamByDifficulty.get(difficulty)?.points ?? 0,
      games: trafficJamByDifficulty.get(difficulty)?.games ?? 0,
    })),
    parkingLot: (["easy", "medium", "hard", "expert"] as const).map((difficulty) => ({
      difficulty,
      points: parkingLotByDifficulty.get(difficulty)?.points ?? 0,
      games: parkingLotByDifficulty.get(difficulty)?.games ?? 0,
    })),
    animalEscape: (["easy", "medium", "hard", "expert"] as const).map((difficulty) => ({
      difficulty,
      points: animalEscapeByDifficulty.get(difficulty)?.points ?? 0,
      games: animalEscapeByDifficulty.get(difficulty)?.games ?? 0,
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
