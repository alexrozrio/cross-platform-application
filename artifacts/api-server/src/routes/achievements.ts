import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, sudokuGamesTable, sudokuPuzzlesTable, sudokuDailyChallengesTable, memoryGamesTable, jigsawGamesTable, wordSearchGamesTable, minesweeperGamesTable, slidePuzzleGamesTable, quizGamesTable, oddImageGamesTable, memoryOrderGamesTable, mahjongGamesTable, game2048GamesTable, jumbleGamesTable, snakeGamesTable, pipeConnectGamesTable, ballRollGamesTable, mazeGamesTable, mathsOperatorGamesTable, lightConnectGamesTable, aptitudeGamesTable, boxPushGamesTable, liquidTubeGamesTable, ballSortGamesTable, numberSumsGamesTable, nonogramGamesTable, findNumberGamesTable, solitaireGamesTable, spiderGamesTable, freecellGamesTable, pyramidGamesTable, tripeaksGamesTable, crescentGamesTable, colorLoopsGamesTable, colorFillGamesTable, colorBallsGamesTable, tensGamesTable, crosswordGamesTable, numberSearchGamesTable, numberPathGamesTable, colorConnectGamesTable, mastermindGamesTable, typingRushGamesTable, shikakuGamesTable, ringSortGamesTable, boltSortGamesTable, trafficJamGamesTable, parkingLotGamesTable, animalEscapeGamesTable, profilesTable } from "@workspace/db";
import {
  countAchievementProgress,
  getJigsawAchievementProgress,
  getMahjongAchievementProgress,
  getMemoryOrderAchievementProgress,
  getOddImageAchievementProgress,
  SUDOKU_ACHIEVEMENT_TARGETS,
} from "../utils/achievement-progress";

const router: IRouter = Router();

// Mirrors the win thresholds in game-2048-games.ts / snake-games.ts so
// ended-early runs (which still earn reduced points) don't count as wins.
const GAME_2048_TARGET_TILES: Record<string, number> = { "3x3": 256, "4x4": 512, "5x5": 1024, "6x6": 2048 };
const SNAKE_TARGET_FOODS: Record<string, number> = { easy: 8, medium: 12, hard: 16, expert: 20 };
// Quiz-style rounds (aptitude/jumble/maths) have no lose state: answering every
// question completes the round and earns rewards, so xpEarned > 0 is the win
// signal. Ending early still stores reduced points but zero XP/gems.
const quizStyleWon = (xpEarned: number | null) => (xpEarned ?? 0) > 0;

router.get("/achievements/:profileId", async (req, res): Promise<void> => {
  const profileId = parseInt(req.params.profileId);
  if (isNaN(profileId)) {
    res.status(400).json({ error: "Invalid profileId" });
    return;
  }

  // Every table is queried in parallel — this endpoint runs immediately after
  // a game completes, and sequential queries delayed the unlock modal.
  const [
    completedSudoku,
    dailyRows,
    profileRow,
    completedMemory,
    completedJigsaw,
    completedWordSearch,
    completedMinesweeper,
    completedSlidePuzzle,
    completedGame2048,
    completedJumble,
    completedSnake,
    completedPipeConnect,
    completedBallRoll,
    completedMaze,
    completedMathsOperator,
    completedLightConnect,
    completedAptitude,
    completedBoxPush,
    completedLiquidTube,
    completedBallSort,
    completedNumberSums,
    completedNonogram,
    completedFindNumber,
    completedSolitaire,
    completedSpider,
    completedFreecell,
    completedPyramid,
    completedTripeaks,
    completedCrescent,
    completedColorLoops,
    completedColorFill,
    completedColorBalls,
    completedTens,
    completedCrossword,
    completedNumberSearch,
    completedNumberPath,
    completedColorConnect,
    completedMastermind,
    completedTypingRush,
    completedShikaku,
    completedRingSort,
    completedBoltSort,
    completedTrafficJam,
    completedParkingLot,
    completedAnimalEscape,
    completedOddImages,
    completedMemoryOrder,
    completedMahjong,
    completedQuiz,
  ] = await Promise.all([
    db
    .select({
      difficulty: sudokuPuzzlesTable.difficulty,
      gridSize:   sudokuPuzzlesTable.gridSize,
      elapsedSeconds: sudokuGamesTable.elapsedSeconds,
      mistakeCount:   sudokuGamesTable.mistakeCount,
      hintsUsed:      sudokuGamesTable.hintsUsed,
    })
    .from(sudokuGamesTable)
    .innerJoin(sudokuPuzzlesTable, eq(sudokuGamesTable.puzzleId, sudokuPuzzlesTable.id))
    .where(and(eq(sudokuGamesTable.profileId, profileId), eq(sudokuGamesTable.status, "completed"))),
    db
    .select({ puzzleId: sudokuGamesTable.puzzleId })
    .from(sudokuGamesTable)
    .innerJoin(sudokuDailyChallengesTable, eq(sudokuGamesTable.puzzleId, sudokuDailyChallengesTable.puzzleId))
    .where(and(eq(sudokuGamesTable.profileId, profileId), eq(sudokuGamesTable.status, "completed"))),
    db.select().from(profilesTable).where(eq(profilesTable.id, profileId)),
    db
    .select({
      gridSize:       memoryGamesTable.gridSize,
      elapsedSeconds: memoryGamesTable.elapsedSeconds,
      flips:          memoryGamesTable.flips,
    })
    .from(memoryGamesTable)
    .where(and(eq(memoryGamesTable.profileId, profileId), eq(memoryGamesTable.status, "completed"))),
    db
    .select({
      gridSize: jigsawGamesTable.gridSize,
      level: jigsawGamesTable.level,
      elapsedSeconds: jigsawGamesTable.elapsedSeconds,
      dailyDate: jigsawGamesTable.dailyDate,
      tipsUsed: jigsawGamesTable.tipsUsed,
    })
    .from(jigsawGamesTable)
    .where(and(eq(jigsawGamesTable.profileId, profileId), eq(jigsawGamesTable.status, "completed"))),
    db.select({
    difficulty: wordSearchGamesTable.difficulty,
    theme: wordSearchGamesTable.theme,
    elapsedSeconds: wordSearchGamesTable.elapsedSeconds,
    tipsUsed: wordSearchGamesTable.tipsUsed,
    dailyDate: wordSearchGamesTable.dailyDate,
  }).from(wordSearchGamesTable).where(and(
    eq(wordSearchGamesTable.profileId, profileId), eq(wordSearchGamesTable.status, "completed"),
  )),
    db.select({
    difficulty: minesweeperGamesTable.difficulty,
    elapsedSeconds: minesweeperGamesTable.elapsedSeconds,
    mistakes: minesweeperGamesTable.mistakes,
    hintsUsed: minesweeperGamesTable.hintsUsed,
    points: minesweeperGamesTable.points,
    dailyDate: minesweeperGamesTable.dailyDate,
  }).from(minesweeperGamesTable).where(and(
    eq(minesweeperGamesTable.profileId, profileId), eq(minesweeperGamesTable.status, "completed"),
  )),
    db.select({
    difficulty: slidePuzzleGamesTable.difficulty,
    tileStyle: slidePuzzleGamesTable.tileStyle,
    elapsedSeconds: slidePuzzleGamesTable.elapsedSeconds,
    hintsUsed: slidePuzzleGamesTable.hintsUsed,
    points: slidePuzzleGamesTable.points,
    dailyDate: slidePuzzleGamesTable.dailyDate,
  }).from(slidePuzzleGamesTable).where(and(
    eq(slidePuzzleGamesTable.profileId, profileId), eq(slidePuzzleGamesTable.status, "completed"),
  )),
    db.select({
    difficulty: game2048GamesTable.difficulty,
    elapsedSeconds: game2048GamesTable.elapsedSeconds,
    moves: game2048GamesTable.moves,
    maxTile: game2048GamesTable.maxTile,
    points: game2048GamesTable.points,
    dailyDate: game2048GamesTable.dailyDate,
  }).from(game2048GamesTable).where(and(
    eq(game2048GamesTable.profileId, profileId), eq(game2048GamesTable.status, "completed"),
  )),
    db.select({
    difficulty: jumbleGamesTable.difficulty,
    elapsedSeconds: jumbleGamesTable.elapsedSeconds,
    correct: jumbleGamesTable.correct,
    questions: jumbleGamesTable.questions,
    points: jumbleGamesTable.points,
    dailyDate: jumbleGamesTable.dailyDate,
    xpEarned: jumbleGamesTable.xpEarned,
  }).from(jumbleGamesTable).where(and(
    eq(jumbleGamesTable.profileId, profileId), eq(jumbleGamesTable.status, "completed"),
  )),
    db.select({
    difficulty: snakeGamesTable.difficulty,
    foods: snakeGamesTable.foods,
    foodEaten: snakeGamesTable.foodEaten,
    elapsedSeconds: snakeGamesTable.elapsedSeconds,
    points: snakeGamesTable.points,
    dailyDate: snakeGamesTable.dailyDate,
  }).from(snakeGamesTable).where(and(
    eq(snakeGamesTable.profileId, profileId), eq(snakeGamesTable.status, "completed"),
  )),
    db.select({
    difficulty: pipeConnectGamesTable.difficulty,
    size: pipeConnectGamesTable.size,
    won: pipeConnectGamesTable.won,
    moves: pipeConnectGamesTable.moves,
    elapsedSeconds: pipeConnectGamesTable.elapsedSeconds,
    points: pipeConnectGamesTable.points,
    dailyDate: pipeConnectGamesTable.dailyDate,
  }).from(pipeConnectGamesTable).where(and(
    eq(pipeConnectGamesTable.profileId, profileId), eq(pipeConnectGamesTable.status, "completed"),
  )),
    db.select({
    difficulty: ballRollGamesTable.difficulty,
    cells: ballRollGamesTable.cells,
    won: ballRollGamesTable.won,
    moves: ballRollGamesTable.moves,
    elapsedSeconds: ballRollGamesTable.elapsedSeconds,
    dailyDate: ballRollGamesTable.dailyDate,
  }).from(ballRollGamesTable).where(and(
    eq(ballRollGamesTable.profileId, profileId), eq(ballRollGamesTable.status, "completed"),
  )),
    db.select({
    difficulty: mazeGamesTable.difficulty,
    size: mazeGamesTable.size,
    won: mazeGamesTable.won,
    moves: mazeGamesTable.moves,
    elapsedSeconds: mazeGamesTable.elapsedSeconds,
    dailyDate: mazeGamesTable.dailyDate,
  }).from(mazeGamesTable).where(and(
    eq(mazeGamesTable.profileId, profileId), eq(mazeGamesTable.status, "completed"),
  )),
    db.select({
    difficulty: mathsOperatorGamesTable.difficulty,
    elapsedSeconds: mathsOperatorGamesTable.elapsedSeconds,
    correct: mathsOperatorGamesTable.correct,
    questions: mathsOperatorGamesTable.questions,
    points: mathsOperatorGamesTable.points,
    dailyDate: mathsOperatorGamesTable.dailyDate,
    xpEarned: mathsOperatorGamesTable.xpEarned,
  }).from(mathsOperatorGamesTable).where(and(
    eq(mathsOperatorGamesTable.profileId, profileId), eq(mathsOperatorGamesTable.status, "completed"),
  )),
    db.select({
    difficulty: lightConnectGamesTable.difficulty,
    size: lightConnectGamesTable.size,
    won: lightConnectGamesTable.won,
    moves: lightConnectGamesTable.moves,
    elapsedSeconds: lightConnectGamesTable.elapsedSeconds,
    points: lightConnectGamesTable.points,
    dailyDate: lightConnectGamesTable.dailyDate,
  }).from(lightConnectGamesTable).where(and(
    eq(lightConnectGamesTable.profileId, profileId), eq(lightConnectGamesTable.status, "completed"),
  )),
    db.select({
    difficulty: aptitudeGamesTable.difficulty,
    elapsedSeconds: aptitudeGamesTable.elapsedSeconds,
    correct: aptitudeGamesTable.correct,
    questions: aptitudeGamesTable.questions,
    points: aptitudeGamesTable.points,
    dailyDate: aptitudeGamesTable.dailyDate,
    xpEarned: aptitudeGamesTable.xpEarned,
  }).from(aptitudeGamesTable).where(and(
    eq(aptitudeGamesTable.profileId, profileId), eq(aptitudeGamesTable.status, "completed"),
  )),
    db.select({
    difficulty: boxPushGamesTable.difficulty,
    boxes: boxPushGamesTable.boxes,
    won: boxPushGamesTable.won,
    moves: boxPushGamesTable.moves,
    pushes: boxPushGamesTable.pushes,
    elapsedSeconds: boxPushGamesTable.elapsedSeconds,
    points: boxPushGamesTable.points,
    dailyDate: boxPushGamesTable.dailyDate,
  }).from(boxPushGamesTable).where(and(
    eq(boxPushGamesTable.profileId, profileId), eq(boxPushGamesTable.status, "completed"),
  )),
    db.select({
    difficulty: liquidTubeGamesTable.difficulty,
    colors: liquidTubeGamesTable.colors,
    won: liquidTubeGamesTable.won,
    moves: liquidTubeGamesTable.moves,
    elapsedSeconds: liquidTubeGamesTable.elapsedSeconds,
    points: liquidTubeGamesTable.points,
    dailyDate: liquidTubeGamesTable.dailyDate,
  }).from(liquidTubeGamesTable).where(and(
    eq(liquidTubeGamesTable.profileId, profileId), eq(liquidTubeGamesTable.status, "completed"),
  )),
    db.select({
    difficulty: ballSortGamesTable.difficulty,
    colors: ballSortGamesTable.colors,
    won: ballSortGamesTable.won,
    moves: ballSortGamesTable.moves,
    elapsedSeconds: ballSortGamesTable.elapsedSeconds,
    points: ballSortGamesTable.points,
    dailyDate: ballSortGamesTable.dailyDate,
  }).from(ballSortGamesTable).where(and(
    eq(ballSortGamesTable.profileId, profileId), eq(ballSortGamesTable.status, "completed"),
  )),
    db.select({
    difficulty: numberSumsGamesTable.difficulty,
    size: numberSumsGamesTable.size,
    won: numberSumsGamesTable.won,
    moves: numberSumsGamesTable.moves,
    elapsedSeconds: numberSumsGamesTable.elapsedSeconds,
    points: numberSumsGamesTable.points,
    dailyDate: numberSumsGamesTable.dailyDate,
  }).from(numberSumsGamesTable).where(and(
    eq(numberSumsGamesTable.profileId, profileId), eq(numberSumsGamesTable.status, "completed"),
  )),
    db.select({
    difficulty: nonogramGamesTable.difficulty,
    size: nonogramGamesTable.size,
    won: nonogramGamesTable.won,
    moves: nonogramGamesTable.moves,
    elapsedSeconds: nonogramGamesTable.elapsedSeconds,
    points: nonogramGamesTable.points,
    dailyDate: nonogramGamesTable.dailyDate,
  }).from(nonogramGamesTable).where(and(
    eq(nonogramGamesTable.profileId, profileId), eq(nonogramGamesTable.status, "completed"),
  )),
    db.select({
    difficulty: findNumberGamesTable.difficulty,
    size: findNumberGamesTable.size,
    won: findNumberGamesTable.won,
    moves: findNumberGamesTable.moves,
    elapsedSeconds: findNumberGamesTable.elapsedSeconds,
    points: findNumberGamesTable.points,
    dailyDate: findNumberGamesTable.dailyDate,
  }).from(findNumberGamesTable).where(and(
    eq(findNumberGamesTable.profileId, profileId), eq(findNumberGamesTable.status, "completed"),
  )),
    db.select({
    difficulty: solitaireGamesTable.difficulty,
    size: solitaireGamesTable.size,
    won: solitaireGamesTable.won,
    moves: solitaireGamesTable.moves,
    elapsedSeconds: solitaireGamesTable.elapsedSeconds,
    points: solitaireGamesTable.points,
    dailyDate: solitaireGamesTable.dailyDate,
  }).from(solitaireGamesTable).where(and(
    eq(solitaireGamesTable.profileId, profileId), eq(solitaireGamesTable.status, "completed"),
  )),
    db.select({
    difficulty: spiderGamesTable.difficulty,
    size: spiderGamesTable.size,
    won: spiderGamesTable.won,
    moves: spiderGamesTable.moves,
    elapsedSeconds: spiderGamesTable.elapsedSeconds,
    points: spiderGamesTable.points,
    dailyDate: spiderGamesTable.dailyDate,
  }).from(spiderGamesTable).where(and(
    eq(spiderGamesTable.profileId, profileId), eq(spiderGamesTable.status, "completed"),
  )),
    db.select({
    difficulty: freecellGamesTable.difficulty,
    size: freecellGamesTable.size,
    won: freecellGamesTable.won,
    moves: freecellGamesTable.moves,
    elapsedSeconds: freecellGamesTable.elapsedSeconds,
    points: freecellGamesTable.points,
    dailyDate: freecellGamesTable.dailyDate,
  }).from(freecellGamesTable).where(and(
    eq(freecellGamesTable.profileId, profileId), eq(freecellGamesTable.status, "completed"),
  )),
    db.select({
    difficulty: pyramidGamesTable.difficulty,
    size: pyramidGamesTable.size,
    won: pyramidGamesTable.won,
    moves: pyramidGamesTable.moves,
    elapsedSeconds: pyramidGamesTable.elapsedSeconds,
    points: pyramidGamesTable.points,
    dailyDate: pyramidGamesTable.dailyDate,
  }).from(pyramidGamesTable).where(and(
    eq(pyramidGamesTable.profileId, profileId), eq(pyramidGamesTable.status, "completed"),
  )),
    db.select({
    difficulty: tripeaksGamesTable.difficulty,
    size: tripeaksGamesTable.size,
    won: tripeaksGamesTable.won,
    moves: tripeaksGamesTable.moves,
    elapsedSeconds: tripeaksGamesTable.elapsedSeconds,
    points: tripeaksGamesTable.points,
    dailyDate: tripeaksGamesTable.dailyDate,
  }).from(tripeaksGamesTable).where(and(
    eq(tripeaksGamesTable.profileId, profileId), eq(tripeaksGamesTable.status, "completed"),
  )),
    db.select({
    difficulty: crescentGamesTable.difficulty,
    size: crescentGamesTable.size,
    won: crescentGamesTable.won,
    moves: crescentGamesTable.moves,
    elapsedSeconds: crescentGamesTable.elapsedSeconds,
    points: crescentGamesTable.points,
    dailyDate: crescentGamesTable.dailyDate,
  }).from(crescentGamesTable).where(and(
    eq(crescentGamesTable.profileId, profileId), eq(crescentGamesTable.status, "completed"),
  )),
    db.select({
    difficulty: colorLoopsGamesTable.difficulty,
    pairs: colorLoopsGamesTable.pairs,
    won: colorLoopsGamesTable.won,
    moves: colorLoopsGamesTable.moves,
    elapsedSeconds: colorLoopsGamesTable.elapsedSeconds,
    points: colorLoopsGamesTable.points,
    dailyDate: colorLoopsGamesTable.dailyDate,
  }).from(colorLoopsGamesTable).where(and(
    eq(colorLoopsGamesTable.profileId, profileId), eq(colorLoopsGamesTable.status, "completed"),
  )),
    db.select({
    difficulty: colorFillGamesTable.difficulty,
    regions: colorFillGamesTable.regions,
    won: colorFillGamesTable.won,
    moves: colorFillGamesTable.moves,
    elapsedSeconds: colorFillGamesTable.elapsedSeconds,
    points: colorFillGamesTable.points,
    dailyDate: colorFillGamesTable.dailyDate,
  }).from(colorFillGamesTable).where(and(
    eq(colorFillGamesTable.profileId, profileId), eq(colorFillGamesTable.status, "completed"),
  )),
    db.select({
    difficulty: colorBallsGamesTable.difficulty,
    moves: colorBallsGamesTable.moves,
    won: colorBallsGamesTable.won,
    elapsedSeconds: colorBallsGamesTable.elapsedSeconds,
    dailyDate: colorBallsGamesTable.dailyDate,
  }).from(colorBallsGamesTable).where(and(
    eq(colorBallsGamesTable.profileId, profileId), eq(colorBallsGamesTable.status, "completed"),
  )),
    db.select({
    difficulty: tensGamesTable.difficulty,
    moves: tensGamesTable.moves,
    won: tensGamesTable.won,
    elapsedSeconds: tensGamesTable.elapsedSeconds,
    dailyDate: tensGamesTable.dailyDate,
  }).from(tensGamesTable).where(and(
    eq(tensGamesTable.profileId, profileId), eq(tensGamesTable.status, "completed"),
  )),
    db.select({
    difficulty: crosswordGamesTable.difficulty,
    moves: crosswordGamesTable.moves,
    won: crosswordGamesTable.won,
    elapsedSeconds: crosswordGamesTable.elapsedSeconds,
    dailyDate: crosswordGamesTable.dailyDate,
  }).from(crosswordGamesTable).where(and(
    eq(crosswordGamesTable.profileId, profileId), eq(crosswordGamesTable.status, "completed"),
  )),
    db.select({
    difficulty: numberSearchGamesTable.difficulty,
    elapsedSeconds: numberSearchGamesTable.elapsedSeconds,
    tipsUsed: numberSearchGamesTable.tipsUsed,
    dailyDate: numberSearchGamesTable.dailyDate,
  }).from(numberSearchGamesTable).where(and(
    eq(numberSearchGamesTable.profileId, profileId), eq(numberSearchGamesTable.status, "completed"),
  )),
    db.select({
    difficulty: numberPathGamesTable.difficulty,
    elapsedSeconds: numberPathGamesTable.elapsedSeconds,
    tipsUsed: numberPathGamesTable.tipsUsed,
    dailyDate: numberPathGamesTable.dailyDate,
  }).from(numberPathGamesTable).where(and(
    eq(numberPathGamesTable.profileId, profileId), eq(numberPathGamesTable.status, "completed"),
  )),
    db.select({
    difficulty: colorConnectGamesTable.difficulty,
    elapsedSeconds: colorConnectGamesTable.elapsedSeconds,
    tipsUsed: colorConnectGamesTable.tipsUsed,
    dailyDate: colorConnectGamesTable.dailyDate,
  }).from(colorConnectGamesTable).where(and(
    eq(colorConnectGamesTable.profileId, profileId), eq(colorConnectGamesTable.status, "completed"),
  )),
    db.select({
    difficulty: mastermindGamesTable.difficulty,
    elapsedSeconds: mastermindGamesTable.elapsedSeconds,
    tipsUsed: mastermindGamesTable.tipsUsed,
    dailyDate: mastermindGamesTable.dailyDate,
  }).from(mastermindGamesTable).where(and(
    eq(mastermindGamesTable.profileId, profileId),
    eq(mastermindGamesTable.status, "completed"),
    eq(mastermindGamesTable.solved, true),
  )),
    db.select({
    difficulty: typingRushGamesTable.difficulty,
    elapsedSeconds: typingRushGamesTable.elapsedSeconds,
    promptsCompleted: typingRushGamesTable.promptsCompleted,
    correctChars: typingRushGamesTable.correctChars,
    mistakes: typingRushGamesTable.mistakes,
    tipsUsed: typingRushGamesTable.tipsUsed,
    dailyDate: typingRushGamesTable.dailyDate,
  }).from(typingRushGamesTable).where(and(
    eq(typingRushGamesTable.profileId, profileId), eq(typingRushGamesTable.status, "completed"),
  )),
    db.select({
    difficulty: shikakuGamesTable.difficulty,
    clues: shikakuGamesTable.clues,
    won: shikakuGamesTable.won,
    moves: shikakuGamesTable.moves,
    elapsedSeconds: shikakuGamesTable.elapsedSeconds,
    points: shikakuGamesTable.points,
    dailyDate: shikakuGamesTable.dailyDate,
  }).from(shikakuGamesTable).where(and(
    eq(shikakuGamesTable.profileId, profileId), eq(shikakuGamesTable.status, "completed"),
  )),
    db.select({
    difficulty: ringSortGamesTable.difficulty,
    colors: ringSortGamesTable.colors,
    won: ringSortGamesTable.won,
    moves: ringSortGamesTable.moves,
    elapsedSeconds: ringSortGamesTable.elapsedSeconds,
    points: ringSortGamesTable.points,
    dailyDate: ringSortGamesTable.dailyDate,
  }).from(ringSortGamesTable).where(and(
    eq(ringSortGamesTable.profileId, profileId), eq(ringSortGamesTable.status, "completed"),
  )),
    db.select({
    difficulty: boltSortGamesTable.difficulty,
    colors: boltSortGamesTable.colors,
    won: boltSortGamesTable.won,
    moves: boltSortGamesTable.moves,
    elapsedSeconds: boltSortGamesTable.elapsedSeconds,
    points: boltSortGamesTable.points,
    dailyDate: boltSortGamesTable.dailyDate,
  }).from(boltSortGamesTable).where(and(
    eq(boltSortGamesTable.profileId, profileId), eq(boltSortGamesTable.status, "completed"),
  )),
    db.select({
    difficulty: trafficJamGamesTable.difficulty,
    cars: trafficJamGamesTable.cars,
    won: trafficJamGamesTable.won,
    moves: trafficJamGamesTable.moves,
    elapsedSeconds: trafficJamGamesTable.elapsedSeconds,
    points: trafficJamGamesTable.points,
    dailyDate: trafficJamGamesTable.dailyDate,
  }).from(trafficJamGamesTable).where(and(
    eq(trafficJamGamesTable.profileId, profileId), eq(trafficJamGamesTable.status, "completed"),
  )),
    db.select({
    difficulty: parkingLotGamesTable.difficulty,
    vehicles: parkingLotGamesTable.vehicles,
    won: parkingLotGamesTable.won,
    moves: parkingLotGamesTable.moves,
    elapsedSeconds: parkingLotGamesTable.elapsedSeconds,
    points: parkingLotGamesTable.points,
    dailyDate: parkingLotGamesTable.dailyDate,
  }).from(parkingLotGamesTable).where(and(
    eq(parkingLotGamesTable.profileId, profileId), eq(parkingLotGamesTable.status, "completed"),
  )),
    db.select({
    difficulty: animalEscapeGamesTable.difficulty,
    animals: animalEscapeGamesTable.animals,
    won: animalEscapeGamesTable.won,
    moves: animalEscapeGamesTable.moves,
    elapsedSeconds: animalEscapeGamesTable.elapsedSeconds,
    points: animalEscapeGamesTable.points,
    dailyDate: animalEscapeGamesTable.dailyDate,
  }).from(animalEscapeGamesTable).where(and(
    eq(animalEscapeGamesTable.profileId, profileId), eq(animalEscapeGamesTable.status, "completed"),
  )),
    db.select({
    level: oddImageGamesTable.level,
    theme: oddImageGamesTable.theme,
    elapsedSeconds: oddImageGamesTable.elapsedSeconds,
    questions: oddImageGamesTable.questions,
    correct: oddImageGamesTable.correct,
    won: oddImageGamesTable.won,
    xpEarned: oddImageGamesTable.xpEarned,
    dailyDate: oddImageGamesTable.dailyDate,
  }).from(oddImageGamesTable).where(and(
    eq(oddImageGamesTable.profileId, profileId), eq(oddImageGamesTable.status, "completed"),
  )),
    db.select({
    level: memoryOrderGamesTable.level,
    theme: memoryOrderGamesTable.theme,
    elapsedSeconds: memoryOrderGamesTable.elapsedSeconds,
    questions: memoryOrderGamesTable.questions,
    correct: memoryOrderGamesTable.correct,
    won: memoryOrderGamesTable.won,
    xpEarned: memoryOrderGamesTable.xpEarned,
    dailyDate: memoryOrderGamesTable.dailyDate,
  }).from(memoryOrderGamesTable).where(and(
    eq(memoryOrderGamesTable.profileId, profileId), eq(memoryOrderGamesTable.status, "completed"),
  )),
    db.select({
    level: mahjongGamesTable.level,
    elapsedSeconds: mahjongGamesTable.elapsedSeconds,
    hintsUsed: mahjongGamesTable.hintsUsed,
    undos: mahjongGamesTable.undos,
    won: mahjongGamesTable.won,
    xpEarned: mahjongGamesTable.xpEarned,
    dailyDate: mahjongGamesTable.dailyDate,
  }).from(mahjongGamesTable).where(and(
    eq(mahjongGamesTable.profileId, profileId), eq(mahjongGamesTable.status, "completed"),
  )),
    db.select({
    subject: quizGamesTable.subject,
    level: quizGamesTable.level,
    questions: quizGamesTable.questions,
    correct: quizGamesTable.correct,
    elapsedSeconds: quizGamesTable.elapsedSeconds,
    points: quizGamesTable.points,
    dailyDate: quizGamesTable.dailyDate,
  }).from(quizGamesTable).where(and(
    eq(quizGamesTable.profileId, profileId), eq(quizGamesTable.status, "completed"),
  )),
  ]);
  const [profile] = profileRow;

  // ── Sudoku data ────────────────────────────────────────────────────────────



  const totalWins  = completedSudoku.length;
  const dailyCount = dailyRows.length;
  const loginStreak = profile?.loginStreak ?? 0;

  // Repeat-play targets spread unlocks over multiple games instead of awarding
  // several grid and skill achievements for a single first-game completion.
  const gridTarget = SUDOKU_ACHIEVEMENT_TARGETS.gridPerSize;
  const gridCounts = new Map<number, number>();
  for (const game of completedSudoku) {
    gridCounts.set(game.gridSize, (gridCounts.get(game.gridSize) ?? 0) + 1);
  }
  const gridSizes = [3, 4, 6, 9, 16];
  const gridProgress = gridSizes.filter(size => (gridCounts.get(size) ?? 0) >= gridTarget).length;
  const has3x3 = (gridCounts.get(3) ?? 0) >= gridTarget;
  const has4x4 = (gridCounts.get(4) ?? 0) >= gridTarget;
  const has6x6 = (gridCounts.get(6) ?? 0) >= gridTarget;
  const has9x9 = (gridCounts.get(9) ?? 0) >= gridTarget;
  const has16x16 = (gridCounts.get(16) ?? 0) >= gridTarget;
  const hasAllGrids = gridProgress === gridSizes.length;

  const perfectCount = completedSudoku.filter(g => g.mistakeCount === 0).length;
  const noHintsCount = completedSudoku.filter(g => g.hintsUsed === 0).length;
  const expertCount = completedSudoku.filter(g => g.difficulty === "expert").length;
  const difficultyCounts = {
    easy: completedSudoku.filter(g => g.difficulty === "easy").length,
    medium: completedSudoku.filter(g => g.difficulty === "medium").length,
    hard: completedSudoku.filter(g => g.difficulty === "hard").length,
    expert: expertCount,
  };
  const difficultyTarget = SUDOKU_ACHIEVEMENT_TARGETS.eachDifficulty;
  const difficultyProgress = Object.values(difficultyCounts)
    .filter(count => count >= difficultyTarget).length;
  const hasAllDifficulties = difficultyProgress === 4;

  const flawlessExpertCount = completedSudoku.filter(g => g.difficulty === "expert" && g.mistakeCount === 0).length;
  const flawlessHardCount = completedSudoku.filter(g => g.difficulty === "hard" && g.mistakeCount === 0).length;
  const hintFreeHardCount = completedSudoku.filter(g => g.difficulty === "hard" && g.hintsUsed === 0).length;
  const hintFreeExpertCount = completedSudoku.filter(g => g.difficulty === "expert" && g.hintsUsed === 0).length;
  const bigBrainCount = completedSudoku.filter(g =>
    g.difficulty === "expert" && g.gridSize === 9 && g.mistakeCount === 0 && g.hintsUsed === 0
  ).length;
  const comebackCount = completedSudoku.filter(g => g.mistakeCount === 2).length;

  const sudoku4x4Games = completedSudoku.filter(g => g.gridSize === 4);
  const expertGames = completedSudoku.filter(g => g.difficulty === "expert");
  const sudoku16x16Games = completedSudoku.filter(g => g.gridSize === 16);
  const speedDemonCount = completedSudoku.filter(g => g.elapsedSeconds < 300).length;
  const lightningCount = completedSudoku.filter(g => g.elapsedSeconds < 120).length;
  const speed4x4Count = sudoku4x4Games.filter(g => g.elapsedSeconds < 60).length;
  const speedExpertCount = expertGames.filter(g => g.elapsedSeconds < 600).length;
  const speed16x16Count = sudoku16x16Games.filter(g => g.elapsedSeconds < 900).length;

  // ── Memory Match data ──────────────────────────────────────────────────────

  const totalMemoryWins = completedMemory.length;
  const memoryStreak    = profile?.memoryStreak ?? 0;
  const has8x8          = completedMemory.some(g => g.gridSize === 8);
  const hasMemory6x6    = completedMemory.some(g => g.gridSize === 6);

  const memory4x4Games  = completedMemory.filter(g => g.gridSize === 4);
  const best4x4Time     = memory4x4Games.length > 0 ? Math.min(...memory4x4Games.map(g => g.elapsedSeconds)) : Infinity;

  const memory6x6Games  = completedMemory.filter(g => g.gridSize === 6);
  const best6x6Time     = memory6x6Games.length > 0 ? Math.min(...memory6x6Games.map(g => g.elapsedSeconds)) : Infinity;

  function minFlipsForGrid(size: number): number {
    if (size === 2) return 4;
    if (size === 4) return 8;
    if (size === 6) return 16;
    return 32;
  }

  const hasMemoryPerfect = completedMemory.some(
    g => (g.flips ?? Infinity) <= minFlipsForGrid(g.gridSize)
  );
  const memoryPerfectCount = completedMemory.filter(
    g => (g.flips ?? Infinity) <= minFlipsForGrid(g.gridSize)
  ).length;

  const memory2x2Games  = completedMemory.filter(g => g.gridSize === 2);
  const hasMemory2x2    = memory2x2Games.length > 0;
  const best2x2Time     = hasMemory2x2 ? Math.min(...memory2x2Games.map(g => g.elapsedSeconds)) : Infinity;
  const memory8x8Games  = completedMemory.filter(g => g.gridSize === 8);
  const best8x8Time     = memory8x8Games.length > 0 ? Math.min(...memory8x8Games.map(g => g.elapsedSeconds)) : Infinity;
  const memoryAllGrids  = hasMemory2x2 && memory4x4Games.length > 0 && hasMemory6x6 && has8x8;

  // ── Jigsaw achievements ────────────────────────────────────────────────────

  const wordSearchWins = completedWordSearch.length;
  const wordSearchDailyCount = new Set(completedWordSearch.map(({ dailyDate }) => dailyDate).filter((date): date is string => !!date)).size;
  const wordSearchThemeCount = new Set(completedWordSearch.map(({ theme }) => theme)).size;
  const wordSearchDifficultyCount = new Set(completedWordSearch.map(({ difficulty }) => difficulty)).size;
  const noTipWordSearchCount = completedWordSearch.filter(({ tipsUsed }) => tipsUsed === 0).length;
  const hasFastWordSearch = (difficulty: string, maxTime: number) => completedWordSearch.some((game) => game.difficulty === difficulty && game.elapsedSeconds < maxTime);

  // ── Minesweeper data ──────────────────────────────────────────────────────
  const minesweeperWins = completedMinesweeper.filter((game) => (game.points ?? 0) > 0);
  const minesweeperWinCount = minesweeperWins.length;
  const minesweeperDifficultyCount = new Set(minesweeperWins.map(({ difficulty }) => difficulty)).size;
  const minesweeperNoMistakeCount = minesweeperWins.filter(({ mistakes }) => mistakes === 0).length;
  const minesweeperNoHintCount = minesweeperWins.filter(({ hintsUsed }) => hintsUsed === 0).length;
  const minesweeperDailyCount = new Set(minesweeperWins.map(({ dailyDate }) => dailyDate).filter((date): date is string => !!date)).size;
  const hasFastMinesweeper = (difficulty: string, maxTime: number) => minesweeperWins.some((game) => game.difficulty === difficulty && game.elapsedSeconds < maxTime);

  // ── Slide Puzzle data ─────────────────────────────────────────────────────
  const slidePuzzleWins = completedSlidePuzzle.filter((game) => (game.points ?? 0) > 0);
  const slidePuzzleWinCount = slidePuzzleWins.length;
  const slidePuzzleDifficultyCount = new Set(slidePuzzleWins.map(({ difficulty }) => difficulty)).size;
  const slidePuzzleNoHintCount = slidePuzzleWins.filter(({ hintsUsed }) => hintsUsed === 0).length;
  const slidePuzzleStyleCount = new Set(slidePuzzleWins.map(({ tileStyle }) => tileStyle)).size;
  const slidePuzzleDailyCount = new Set(slidePuzzleWins.map(({ dailyDate }) => dailyDate).filter((date): date is string => !!date)).size;
  const hasFastSlidePuzzle = (difficulty: string, maxTime: number) => slidePuzzleWins.some((game) => game.difficulty === difficulty && game.elapsedSeconds < maxTime);

  // ── 2048 data ────────────────────────────────────────────────────────────
  const game2048Wins = completedGame2048.filter((game) => (game.maxTile ?? 0) >= (GAME_2048_TARGET_TILES[game.difficulty] ?? GAME_2048_TARGET_TILES["4x4"]));
  const game2048WinCount = game2048Wins.length;
  const game2048DifficultyCount = new Set(game2048Wins.map(({ difficulty }) => difficulty)).size;
  const game2048DailyCount = new Set(game2048Wins.map(({ dailyDate }) => dailyDate).filter((date): date is string => !!date)).size;
  const hasTile2048 = (tile: number) => game2048Wins.some((game) => (game.maxTile ?? 0) >= tile);
  const hasFastGame2048 = (difficulty: string, maxTime: number) => game2048Wins.some((game) => game.difficulty === difficulty && game.elapsedSeconds < maxTime);

  // ── Jumble Words data ────────────────────────────────────────────────────
  const jumbleWins = completedJumble.filter((game) => quizStyleWon(game.xpEarned));
  const jumbleWinCount = jumbleWins.length;
  const jumbleDifficultyCount = new Set(jumbleWins.map(({ difficulty }) => difficulty)).size;
  const jumbleDailyCount = new Set(jumbleWins.map(({ dailyDate }) => dailyDate).filter((date): date is string => !!date)).size;
  const hasPerfectJumble = jumbleWins.some((game) => game.questions > 0 && game.correct >= game.questions);
  const hasFastJumble = (difficulty: string, maxTime: number) => jumbleWins.some((game) => game.difficulty === difficulty && game.elapsedSeconds < maxTime);

  // ── Snake data ──────────────────────────────────────────────────────────
  const snakeWins = completedSnake.filter((game) => (game.foodEaten ?? 0) >= ((game.foods ?? 0) > 0 ? (game.foods ?? 0) : (SNAKE_TARGET_FOODS[game.difficulty] ?? Number.MAX_SAFE_INTEGER)));
  const snakeWinCount = snakeWins.length;
  const snakeDifficultyCount = new Set(snakeWins.map(({ difficulty }) => difficulty)).size;
  const snakeDailyCount = new Set(snakeWins.map(({ dailyDate }) => dailyDate).filter((date): date is string => !!date)).size;
  const hasCleanSnake = snakeWins.some((game) => game.foods > 0 && game.foodEaten >= game.foods);
  const hasFastSnake = (difficulty: string, maxTime: number) => snakeWins.some((game) => game.difficulty === difficulty && game.elapsedSeconds < maxTime);

  // ── Pipe Connect data ─────────────────────────────────────────────────────
  const pipeConnectWins = completedPipeConnect.filter((game) => game.won === 1);
  const pipeConnectWinCount = pipeConnectWins.length;
  const pipeConnectDifficultyCount = new Set(pipeConnectWins.map(({ difficulty }) => difficulty)).size;
  const pipeConnectDailyCount = new Set(pipeConnectWins.map(({ dailyDate }) => dailyDate).filter((date): date is string => !!date)).size;
  const hasCleanPipeConnect = completedPipeConnect.some((game) => game.won === 1 && game.size > 0 && game.moves <= game.size * game.size);
  const hasFastPipeConnect = (difficulty: string, maxTime: number) => pipeConnectWins.some((game) => game.difficulty === difficulty && game.elapsedSeconds < maxTime);

  // ── Ball Roll data ────────────────────────────────────────────────────────
  const ballRollWins = completedBallRoll.filter((game) => game.won === 1);
  const ballRollWinCount = ballRollWins.length;
  const ballRollDifficultyCount = new Set(ballRollWins.map(({ difficulty }) => difficulty)).size;
  const ballRollDailyCount = new Set(ballRollWins.map(({ dailyDate }) => dailyDate).filter((date): date is string => !!date)).size;
  const hasCleanBallRoll = ballRollWins.some((game) => game.cells > 0 && game.moves <= Math.round(Math.sqrt(game.cells) * 25));
  const hasFastBallRoll = (difficulty: string, maxTime: number) => ballRollWins.some((game) => game.difficulty === difficulty && game.elapsedSeconds < maxTime);

  // ── Maze data ────────────────────────────────────────────────────────────
  const mazeWins = completedMaze.filter((game) => game.won === 1);
  const mazeWinCount = mazeWins.length;
  const mazeDifficultyCount = new Set(mazeWins.map(({ difficulty }) => difficulty)).size;
  const mazeDailyCount = new Set(mazeWins.map(({ dailyDate }) => dailyDate).filter((date): date is string => !!date)).size;
  const hasCleanMaze = mazeWins.some((game) => game.size > 0 && game.moves <= game.size * game.size);
  const hasFastMaze = (difficulty: string, maxTime: number) => mazeWins.some((game) => game.difficulty === difficulty && game.elapsedSeconds < maxTime);

  // ── Maths Operator data ──────────────────────────────────────────────────
  const mathsOperatorWins = completedMathsOperator.filter((game) => quizStyleWon(game.xpEarned));
  const mathsOperatorWinCount = mathsOperatorWins.length;
  const mathsOperatorDifficultyCount = new Set(mathsOperatorWins.map(({ difficulty }) => difficulty)).size;
  const mathsOperatorDailyCount = new Set(mathsOperatorWins.map(({ dailyDate }) => dailyDate).filter((date): date is string => !!date)).size;
  const hasPerfectMathsOperator = mathsOperatorWins.some((game) => game.questions > 0 && game.correct >= game.questions);
  const hasFastMathsOperator = (difficulty: string, maxTime: number) => mathsOperatorWins.some((game) => game.difficulty === difficulty && game.elapsedSeconds < maxTime);

  // ── Light Connect data ──────────────────────────────────────────────────
  const lightConnectWins = completedLightConnect.filter((game) => game.won === 1);
  const lightConnectWinCount = lightConnectWins.length;
  const lightConnectDifficultyCount = new Set(lightConnectWins.map(({ difficulty }) => difficulty)).size;
  const lightConnectDailyCount = new Set(lightConnectWins.map(({ dailyDate }) => dailyDate).filter((date): date is string => !!date)).size;
  const hasCleanLightConnect = completedLightConnect.some((game) => game.won === 1 && game.size > 0 && game.moves <= game.size * game.size);
  const hasFastLightConnect = (difficulty: string, maxTime: number) => lightConnectWins.some((game) => game.difficulty === difficulty && game.elapsedSeconds < maxTime);

  // ── Aptitude data ────────────────────────────────────────────────────────
  const aptitudeWins = completedAptitude.filter((game) => quizStyleWon(game.xpEarned));
  const aptitudeWinCount = aptitudeWins.length;
  const aptitudeDifficultyCount = new Set(aptitudeWins.map(({ difficulty }) => difficulty)).size;
  const aptitudeDailyCount = new Set(aptitudeWins.map(({ dailyDate }) => dailyDate).filter((date): date is string => !!date)).size;
  const hasPerfectAptitude = aptitudeWins.some((game) => game.questions > 0 && game.correct >= game.questions);
  const hasFastAptitude = (difficulty: string, maxTime: number) => aptitudeWins.some((game) => game.difficulty === difficulty && game.elapsedSeconds < maxTime);

  // ── Box Push data ─────────────────────────────────────────────────────────
  const BOX_PUSH_PAR_MOVES: Record<string, number> = { easy: 40, medium: 80, hard: 140, expert: 220 };
  const boxPushWins = completedBoxPush.filter((game) => game.won === 1);
  const boxPushWinCount = boxPushWins.length;
  const boxPushDifficultyCount = new Set(boxPushWins.map(({ difficulty }) => difficulty)).size;
  const boxPushDailyCount = new Set(boxPushWins.map(({ dailyDate }) => dailyDate).filter((date): date is string => !!date)).size;
  const hasCleanBoxPush = completedBoxPush.some((game) => game.won === 1 && game.boxes > 0 && game.moves <= (BOX_PUSH_PAR_MOVES[game.difficulty] ?? Infinity) && game.pushes <= game.moves);
  const hasFastBoxPush = (difficulty: string, maxTime: number) => boxPushWins.some((game) => game.difficulty === difficulty && game.elapsedSeconds < maxTime);

  // ── Liquid Tube data ──────────────────────────────────────────────────────
  const LIQUID_TUBE_PAR_MOVES: Record<string, number> = { easy: 18, medium: 32, hard: 48, expert: 66 };
  const liquidTubeWins = completedLiquidTube.filter((game) => game.won === 1);
  const liquidTubeWinCount = liquidTubeWins.length;
  const liquidTubeDifficultyCount = new Set(liquidTubeWins.map(({ difficulty }) => difficulty)).size;
  const liquidTubeDailyCount = new Set(liquidTubeWins.map(({ dailyDate }) => dailyDate).filter((date): date is string => !!date)).size;
  const hasCleanLiquidTube = completedLiquidTube.some((game) => game.won === 1 && game.colors > 0 && game.moves <= (LIQUID_TUBE_PAR_MOVES[game.difficulty] ?? Infinity));
  const hasFastLiquidTube = (difficulty: string, maxTime: number) => liquidTubeWins.some((game) => game.difficulty === difficulty && game.elapsedSeconds < maxTime);

  // ── Ball Sort data ────────────────────────────────────────────────────────
  const BALL_SORT_PAR_MOVES: Record<string, number> = { easy: 18, medium: 32, hard: 48, expert: 66 };
  const ballSortWins = completedBallSort.filter((game) => game.won === 1);
  const ballSortWinCount = ballSortWins.length;
  const ballSortDifficultyCount = new Set(ballSortWins.map(({ difficulty }) => difficulty)).size;
  const ballSortDailyCount = new Set(ballSortWins.map(({ dailyDate }) => dailyDate).filter((date): date is string => !!date)).size;
  const hasCleanBallSort = completedBallSort.some((game) => game.won === 1 && game.colors > 0 && game.moves <= (BALL_SORT_PAR_MOVES[game.difficulty] ?? Infinity));
  const hasFastBallSort = (difficulty: string, maxTime: number) => ballSortWins.some((game) => game.difficulty === difficulty && game.elapsedSeconds < maxTime);

  // ── Number Sums data ──────────────────────────────────────────────────────
  const NUMBER_SUMS_PAR_MOVES: Record<string, number> = { easy: 24, medium: 40, hard: 60, expert: 90 };
  const numberSumsWins = completedNumberSums.filter((game) => game.won === 1);
  const numberSumsWinCount = numberSumsWins.length;
  const numberSumsDifficultyCount = new Set(numberSumsWins.map(({ difficulty }) => difficulty)).size;
  const numberSumsDailyCount = new Set(numberSumsWins.map(({ dailyDate }) => dailyDate).filter((date): date is string => !!date)).size;
  const hasCleanNumberSums = completedNumberSums.some((game) => game.won === 1 && game.size > 0 && game.moves <= (NUMBER_SUMS_PAR_MOVES[game.difficulty] ?? Infinity));
  const hasFastNumberSums = (difficulty: string, maxTime: number) => numberSumsWins.some((game) => game.difficulty === difficulty && game.elapsedSeconds < maxTime);

  // ── Nonogram data ─────────────────────────────────────────────────────────
  const NONOGRAM_PAR_MOVES: Record<string, number> = { easy: 35, medium: 60, hard: 100, expert: 140 };
  const nonogramWins = completedNonogram.filter((game) => game.won === 1);
  const nonogramWinCount = nonogramWins.length;
  const nonogramDifficultyCount = new Set(nonogramWins.map(({ difficulty }) => difficulty)).size;
  const nonogramDailyCount = new Set(nonogramWins.map(({ dailyDate }) => dailyDate).filter((date): date is string => !!date)).size;
  const hasCleanNonogram = completedNonogram.some((game) => game.won === 1 && game.size > 0 && game.moves <= (NONOGRAM_PAR_MOVES[game.difficulty] ?? Infinity));
  const hasFastNonogram = (difficulty: string, maxTime: number) => nonogramWins.some((game) => game.difficulty === difficulty && game.elapsedSeconds < maxTime);

  // ── Find the Number data ─────────────────────────────────────────────────────────
  const FIND_NUMBER_PAR_MOVES: Record<string, number> = { easy: 22, medium: 32, hard: 52, expert: 102 };
  const findNumberWins = completedFindNumber.filter((game) => game.won === 1);
  const findNumberWinCount = findNumberWins.length;
  const findNumberDifficultyCount = new Set(findNumberWins.map(({ difficulty }) => difficulty)).size;
  const findNumberDailyCount = new Set(findNumberWins.map(({ dailyDate }) => dailyDate).filter((date): date is string => !!date)).size;
  const hasCleanFindNumber = completedFindNumber.some((game) => game.won === 1 && game.size > 0 && game.moves <= (FIND_NUMBER_PAR_MOVES[game.difficulty] ?? Infinity));
  const hasFastFindNumber = (difficulty: string, maxTime: number) => findNumberWins.some((game) => game.difficulty === difficulty && game.elapsedSeconds < maxTime);

  // ── Solitaire data ────────────────────────────────────────────────────────
  const SOLITAIRE_PAR_MOVES: Record<string, number> = { easy: 120, medium: 200, hard: 300, expert: 400 };
  const solitaireWins = completedSolitaire.filter((game) => game.won === 1);
  const solitaireWinCount = solitaireWins.length;
  const solitaireDifficultyCount = new Set(solitaireWins.map(({ difficulty }) => difficulty)).size;
  const solitaireDailyCount = new Set(solitaireWins.map(({ dailyDate }) => dailyDate).filter((date): date is string => !!date)).size;
  const hasCleanSolitaire = completedSolitaire.some((game) => game.won === 1 && game.size > 0 && game.moves <= (SOLITAIRE_PAR_MOVES[game.difficulty] ?? Infinity));
  const hasFastSolitaire = (difficulty: string, maxTime: number) => solitaireWins.some((game) => game.difficulty === difficulty && game.elapsedSeconds < maxTime);

  // ── Spider data ───────────────────────────────────────────────────────────
  const SPIDER_PAR_MOVES: Record<string, number> = { easy: 250, medium: 400, hard: 550, expert: 650 };
  const spiderWins = completedSpider.filter((game) => game.won === 1);
  const spiderWinCount = spiderWins.length;
  const spiderDifficultyCount = new Set(spiderWins.map(({ difficulty }) => difficulty)).size;
  const spiderDailyCount = new Set(spiderWins.map(({ dailyDate }) => dailyDate).filter((date): date is string => !!date)).size;
  const hasCleanSpider = completedSpider.some((game) => game.won === 1 && game.size > 0 && game.moves <= (SPIDER_PAR_MOVES[game.difficulty] ?? Infinity));
  const hasFastSpider = (difficulty: string, maxTime: number) => spiderWins.some((game) => game.difficulty === difficulty && game.elapsedSeconds < maxTime);

  // ── FreeCell data ─────────────────────────────────────────────────────────
  const FREECELL_PAR_MOVES: Record<string, number> = { easy: 300, medium: 450, hard: 600, expert: 800 };
  const freecellWins = completedFreecell.filter((game) => game.won === 1);
  const freecellWinCount = freecellWins.length;
  const freecellDifficultyCount = new Set(freecellWins.map(({ difficulty }) => difficulty)).size;
  const freecellDailyCount = new Set(freecellWins.map(({ dailyDate }) => dailyDate).filter((date): date is string => !!date)).size;
  const hasCleanFreecell = completedFreecell.some((game) => game.won === 1 && game.size > 0 && game.moves <= (FREECELL_PAR_MOVES[game.difficulty] ?? Infinity));
  const hasFastFreecell = (difficulty: string, maxTime: number) => freecellWins.some((game) => game.difficulty === difficulty && game.elapsedSeconds < maxTime);

  // ── Pyramid data ─────────────────────────────────────────────────────────
  const PYRAMID_PAR_MOVES: Record<string, number> = { easy: 120, medium: 150, hard: 180, expert: 220 };
  const pyramidWins = completedPyramid.filter((game) => game.won === 1);
  const pyramidWinCount = pyramidWins.length;
  const pyramidDifficultyCount = new Set(pyramidWins.map(({ difficulty }) => difficulty)).size;
  const pyramidDailyCount = new Set(pyramidWins.map(({ dailyDate }) => dailyDate).filter((date): date is string => !!date)).size;
  const hasCleanPyramid = completedPyramid.some((game) => game.won === 1 && game.size !== 0 && game.moves <= (PYRAMID_PAR_MOVES[game.difficulty] ?? Infinity));
  const hasFastPyramid = (difficulty: string, maxTime: number) => pyramidWins.some((game) => game.difficulty === difficulty && game.elapsedSeconds < maxTime);
  const TRIPEAKS_PAR_MOVES: Record<string, number> = { easy: 120, medium: 150, hard: 180, expert: 220 };
  const tripeaksWins = completedTripeaks.filter((game) => game.won === 1);
  const tripeaksWinCount = tripeaksWins.length;
  const tripeaksDifficultyCount = new Set(tripeaksWins.map(({ difficulty }) => difficulty)).size;
  const tripeaksDailyCount = new Set(tripeaksWins.map(({ dailyDate }) => dailyDate).filter((date): date is string => !!date)).size;
  const hasCleanTripeaks = completedTripeaks.some((game) => game.won === 1 && game.size !== 0 && game.moves <= (TRIPEAKS_PAR_MOVES[game.difficulty] ?? Infinity));
  const hasFastTripeaks = (difficulty: string, maxTime: number) => tripeaksWins.some((game) => game.difficulty === difficulty && game.elapsedSeconds < maxTime);

  const CRESCENT_PAR_MOVES: Record<string, number> = { easy: 200, medium: 260, hard: 320, expert: 380 };
  const crescentWins = completedCrescent.filter((game) => game.won === 1);
  const crescentWinCount = crescentWins.length;
  const crescentDifficultyCount = new Set(crescentWins.map(({ difficulty }) => difficulty)).size;
  const crescentDailyCount = new Set(crescentWins.map(({ dailyDate }) => dailyDate).filter((date): date is string => !!date)).size;
  const hasCleanCrescent = completedCrescent.some((game) => game.won === 1 && game.size !== 0 && game.moves <= (CRESCENT_PAR_MOVES[game.difficulty] ?? Infinity));
  const hasFastCrescent = (difficulty: string, maxTime: number) => crescentWins.some((game) => game.difficulty === difficulty && game.elapsedSeconds < maxTime);

  // ── Color Loops data ──────────────────────────────────────────────────────
  const COLOR_LOOPS_PAR_MOVES: Record<string, number> = { easy: 8, medium: 12, hard: 16, expert: 22 };
  const colorLoopsWins = completedColorLoops.filter((game) => game.won === 1);
  const colorLoopsWinCount = colorLoopsWins.length;
  const colorLoopsDifficultyCount = new Set(colorLoopsWins.map(({ difficulty }) => difficulty)).size;
  const colorLoopsDailyCount = new Set(colorLoopsWins.map(({ dailyDate }) => dailyDate).filter((date): date is string => !!date)).size;
  const hasCleanColorLoops = completedColorLoops.some((game) => game.won === 1 && game.pairs > 0 && game.moves <= (COLOR_LOOPS_PAR_MOVES[game.difficulty] ?? Infinity));
  const hasFastColorLoops = (difficulty: string, maxTime: number) => colorLoopsWins.some((game) => game.difficulty === difficulty && game.elapsedSeconds < maxTime);

  // ── Color Fill data ───────────────────────────────────────────────────────
  const COLOR_FILL_PAR_MOVES: Record<string, number> = { easy: 21, medium: 31, hard: 43, expert: 57 };
  const colorFillWins = completedColorFill.filter((game) => game.won === 1);
  const colorFillWinCount = colorFillWins.length;
  const colorFillDifficultyCount = new Set(colorFillWins.map(({ difficulty }) => difficulty)).size;
  const colorFillDailyCount = new Set(colorFillWins.map(({ dailyDate }) => dailyDate).filter((date): date is string => !!date)).size;
  const hasCleanColorFill = completedColorFill.some((game) => game.won === 1 && game.regions > 0 && game.moves <= (COLOR_FILL_PAR_MOVES[game.difficulty] ?? Infinity));
  const hasFastColorFill = (difficulty: string, maxTime: number) => colorFillWins.some((game) => game.difficulty === difficulty && game.elapsedSeconds < maxTime);

  // ── Color Balls data ──────────────────────────────────────────────────────
  const COLOR_BALLS_PAR_MOVES: Record<string, number> = { easy: 16, medium: 24, hard: 34, expert: 46 };
  const colorBallsWins = completedColorBalls.filter((game) => game.won === 1);
  const colorBallsWinCount = colorBallsWins.length;
  const colorBallsDifficultyCount = new Set(colorBallsWins.map(({ difficulty }) => difficulty)).size;
  const colorBallsDailyCount = new Set(colorBallsWins.map(({ dailyDate }) => dailyDate).filter((date): date is string => !!date)).size;
  const hasCleanColorBalls = colorBallsWins.some((game) => game.moves <= (COLOR_BALLS_PAR_MOVES[game.difficulty] ?? Infinity));
  const hasFastColorBalls = (difficulty: string, maxTime: number) => colorBallsWins.some((game) => game.difficulty === difficulty && game.elapsedSeconds < maxTime);

  // ── Tens data ─────────────────────────────────────────────────────────────
  const TENS_PAR_MOVES: Record<string, number> = { easy: 12, medium: 18, hard: 24, expert: 36 };
  const tensWins = completedTens.filter((game) => game.won === 1);
  const tensWinCount = tensWins.length;
  const tensDifficultyCount = new Set(tensWins.map(({ difficulty }) => difficulty)).size;
  const tensDailyCount = new Set(tensWins.map(({ dailyDate }) => dailyDate).filter((date): date is string => !!date)).size;
  const hasCleanTens = tensWins.some((game) => game.moves <= (TENS_PAR_MOVES[game.difficulty] ?? Infinity));
  const hasFastTens = (difficulty: string, maxTime: number) => tensWins.some((game) => game.difficulty === difficulty && game.elapsedSeconds < maxTime);

  // ── Crossword data ────────────────────────────────────────────────────────
  const CROSSWORD_PAR_MOVES: Record<string, number> = { easy: 30, medium: 50, hard: 70, expert: 100 };
  const crosswordWins = completedCrossword.filter((game) => game.won === 1);
  const crosswordWinCount = crosswordWins.length;
  const crosswordDifficultyCount = new Set(crosswordWins.map(({ difficulty }) => difficulty)).size;
  const crosswordDailyCount = new Set(crosswordWins.map(({ dailyDate }) => dailyDate).filter((date): date is string => !!date)).size;
  const hasCleanCrossword = crosswordWins.some((game) => game.moves <= (CROSSWORD_PAR_MOVES[game.difficulty] ?? Infinity));
  const hasFastCrossword = (difficulty: string, maxTime: number) => crosswordWins.some((game) => game.difficulty === difficulty && game.elapsedSeconds < maxTime);

  // ── Number Search data ────────────────────────────────────────────────────
  const numberSearchWins = completedNumberSearch.length;
  const numberSearchDifficultyCount = new Set(completedNumberSearch.map(({ difficulty }) => difficulty)).size;
  const numberSearchDailyCount = new Set(completedNumberSearch.map(({ dailyDate }) => dailyDate).filter((date): date is string => !!date)).size;
  const noTipNumberSearchCount = completedNumberSearch.filter(({ tipsUsed }) => tipsUsed === 0).length;
  const hasFastNumberSearch = (difficulty: string, maxTime: number) => completedNumberSearch.some((game) => game.difficulty === difficulty && game.elapsedSeconds < maxTime);

  // ── Number Path data ──────────────────────────────────────────────────────
  const numberPathWins = completedNumberPath.length;
  const numberPathDifficultyCount = new Set(completedNumberPath.map(({ difficulty }) => difficulty)).size;
  const numberPathDailyCount = new Set(completedNumberPath.map(({ dailyDate }) => dailyDate).filter((date): date is string => !!date)).size;
  const noTipNumberPathCount = completedNumberPath.filter(({ tipsUsed }) => tipsUsed === 0).length;
  const hasFastNumberPath = (difficulty: string, maxTime: number) => completedNumberPath.some((game) => game.difficulty === difficulty && game.elapsedSeconds < maxTime);

  // ── Color Connect data ────────────────────────────────────────────────────
  const colorConnectWins = completedColorConnect.length;
  const colorConnectDifficultyCount = new Set(completedColorConnect.map(({ difficulty }) => difficulty)).size;
  const colorConnectDailyCount = new Set(completedColorConnect.map(({ dailyDate }) => dailyDate).filter((date): date is string => !!date)).size;
  const noTipColorConnectCount = completedColorConnect.filter(({ tipsUsed }) => tipsUsed === 0).length;
  const hasFastColorConnect = (difficulty: string, maxTime: number) => completedColorConnect.some((game) => game.difficulty === difficulty && game.elapsedSeconds < maxTime);

  // ── Mastermind data ───────────────────────────────────────────────────────
  const mastermindWins = completedMastermind.length;
  const mastermindDifficultyCount = new Set(completedMastermind.map(({ difficulty }) => difficulty)).size;
  const mastermindDailyCount = new Set(completedMastermind.map(({ dailyDate }) => dailyDate).filter((date): date is string => !!date)).size;
  const noTipMastermindCount = completedMastermind.filter(({ tipsUsed }) => tipsUsed === 0).length;
  const hasFastMastermind = (difficulty: string, maxTime: number) => completedMastermind.some((game) => game.difficulty === difficulty && game.elapsedSeconds < maxTime);

  // ── Typing Rush data ──────────────────────────────────────────────────────
  const TYPING_RUSH_TARGETS: Record<string, number> = { easy: 12, medium: 14, hard: 10, expert: 10 };
  const typingRushWinsRows = completedTypingRush.filter((game) => game.promptsCompleted >= (TYPING_RUSH_TARGETS[game.difficulty] ?? Infinity));
  const typingRushWins = typingRushWinsRows.length;
  const typingRushDifficultyCount = new Set(typingRushWinsRows.map(({ difficulty }) => difficulty)).size;
  const typingRushDailyCount = new Set(typingRushWinsRows.map(({ dailyDate }) => dailyDate).filter((date): date is string => !!date)).size;
  const noTipTypingRushCount = typingRushWinsRows.filter(({ tipsUsed }) => tipsUsed === 0).length;
  const hasAccurateTypingRush = typingRushWinsRows.some(({ correctChars, mistakes }) => {
    const total = correctChars + mistakes;
    return total > 0 && correctChars / total >= 0.95;
  });
  const hasFastTypingRush = (difficulty: string, maxTime: number) => typingRushWinsRows.some((game) => game.difficulty === difficulty && game.elapsedSeconds < maxTime);

  // ── Shikaku data ──────────────────────────────────────────────────────────
  const SHIKAKU_PAR_MOVES: Record<string, number> = { easy: 5, medium: 8, hard: 10, expert: 12 };
  const shikakuWins = completedShikaku.filter((game) => game.won === 1);
  const shikakuWinCount = shikakuWins.length;
  const shikakuDifficultyCount = new Set(shikakuWins.map(({ difficulty }) => difficulty)).size;
  const shikakuDailyCount = new Set(shikakuWins.map(({ dailyDate }) => dailyDate).filter((date): date is string => !!date)).size;
  const hasCleanShikaku = completedShikaku.some((game) => game.won === 1 && game.clues > 0 && game.moves <= (SHIKAKU_PAR_MOVES[game.difficulty] ?? Infinity));
  const hasFastShikaku = (difficulty: string, maxTime: number) => shikakuWins.some((game) => game.difficulty === difficulty && game.elapsedSeconds < maxTime);

  // ── Ring Sort data ────────────────────────────────────────────────────────
  const RING_SORT_PAR_MOVES: Record<string, number> = { easy: 30, medium: 48, hard: 66, expert: 84 };
  const ringSortWins = completedRingSort.filter((game) => game.won === 1);
  const ringSortWinCount = ringSortWins.length;
  const ringSortDifficultyCount = new Set(ringSortWins.map(({ difficulty }) => difficulty)).size;
  const ringSortDailyCount = new Set(ringSortWins.map(({ dailyDate }) => dailyDate).filter((date): date is string => !!date)).size;
  const hasCleanRingSort = completedRingSort.some((game) => game.won === 1 && game.colors > 0 && game.moves <= (RING_SORT_PAR_MOVES[game.difficulty] ?? Infinity));
  const hasFastRingSort = (difficulty: string, maxTime: number) => ringSortWins.some((game) => game.difficulty === difficulty && game.elapsedSeconds < maxTime);

  // ── Bolt Sort data ────────────────────────────────────────────────────────
  const BOLT_SORT_PAR_MOVES: Record<string, number> = { easy: 30, medium: 48, hard: 66, expert: 84 };
  const boltSortWins = completedBoltSort.filter((game) => game.won === 1);
  const boltSortWinCount = boltSortWins.length;
  const boltSortDifficultyCount = new Set(boltSortWins.map(({ difficulty }) => difficulty)).size;
  const boltSortDailyCount = new Set(boltSortWins.map(({ dailyDate }) => dailyDate).filter((date): date is string => !!date)).size;
  const hasCleanBoltSort = completedBoltSort.some((game) => game.won === 1 && game.colors > 0 && game.moves <= (BOLT_SORT_PAR_MOVES[game.difficulty] ?? Infinity));
  const hasFastBoltSort = (difficulty: string, maxTime: number) => boltSortWins.some((game) => game.difficulty === difficulty && game.elapsedSeconds < maxTime);

  // ── Traffic Jam data ──────────────────────────────────────────────────────
  const TRAFFIC_JAM_PAR_MOVES: Record<string, number> = { easy: 20, medium: 32, hard: 46, expert: 68 };
  const trafficJamWins = completedTrafficJam.filter((game) => game.won === 1);
  const trafficJamWinCount = trafficJamWins.length;
  const trafficJamDifficultyCount = new Set(trafficJamWins.map(({ difficulty }) => difficulty)).size;
  const trafficJamDailyCount = new Set(trafficJamWins.map(({ dailyDate }) => dailyDate).filter((date): date is string => !!date)).size;
  const hasCleanTrafficJam = completedTrafficJam.some((game) => game.won === 1 && game.cars > 0 && game.moves <= (TRAFFIC_JAM_PAR_MOVES[game.difficulty] ?? Infinity));
  const hasFastTrafficJam = (difficulty: string, maxTime: number) => trafficJamWins.some((game) => game.difficulty === difficulty && game.elapsedSeconds < maxTime);

  // ── Parking Lot data ──────────────────────────────────────────────────────
  const PARKING_LOT_PAR_MOVES: Record<string, number> = { easy: 6, medium: 9, hard: 12, expert: 20 };
  const parkingLotWins = completedParkingLot.filter((game) => game.won === 1);
  const parkingLotWinCount = parkingLotWins.length;
  const parkingLotDifficultyCount = new Set(parkingLotWins.map(({ difficulty }) => difficulty)).size;
  const parkingLotDailyCount = new Set(parkingLotWins.map(({ dailyDate }) => dailyDate).filter((date): date is string => !!date)).size;
  const hasCleanParkingLot = completedParkingLot.some((game) => game.won === 1 && game.vehicles > 0 && game.moves <= (PARKING_LOT_PAR_MOVES[game.difficulty] ?? Infinity));
  const hasFastParkingLot = (difficulty: string, maxTime: number) => parkingLotWins.some((game) => game.difficulty === difficulty && game.elapsedSeconds < maxTime);

  // ── Animal Escape data ──────────────────────────────────────────────────────
  const ANIMAL_ESCAPE_PAR_MOVES: Record<string, number> = { easy: 22, medium: 38, hard: 48, expert: 66 };
  const animalEscapeWins = completedAnimalEscape.filter((game) => game.won === 1);
  const animalEscapeWinCount = animalEscapeWins.length;
  const animalEscapeDifficultyCount = new Set(animalEscapeWins.map(({ difficulty }) => difficulty)).size;
  const animalEscapeDailyCount = new Set(animalEscapeWins.map(({ dailyDate }) => dailyDate).filter((date): date is string => !!date)).size;
  const hasCleanAnimalEscape = completedAnimalEscape.some((game) => game.won === 1 && game.animals > 0 && game.moves <= (ANIMAL_ESCAPE_PAR_MOVES[game.difficulty] ?? Infinity));
  const hasFastAnimalEscape = (difficulty: string, maxTime: number) => animalEscapeWins.some((game) => game.difficulty === difficulty && game.elapsedSeconds < maxTime);

  // ── Odd Images data ───────────────────────────────────────────────────────

  // ── Memory Order data ──────────────────────────────────────────────────────

  // ── Mahjong data ───────────────────────────────────────────────────────────

  // ── Quiz data (each subject has its own achievement set) ─────────────────
  const quizWinsBySubject = new Map<string, typeof completedQuiz>();
  for (const game of completedQuiz) {
    if ((game.points ?? 0) <= 0) continue;
    const wins = quizWinsBySubject.get(game.subject) ?? [];
    wins.push(game);
    quizWinsBySubject.set(game.subject, wins);
  }
  const quizAchievements: Record<string, { unlocked: boolean; progress: number; total: number }> = {};
  for (const subject of ["science", "maths", "gk"] as const) {
    const wins = quizWinsBySubject.get(subject) ?? [];
    const winCount = wins.length;
    const levelCount = new Set(wins.map(({ level }) => level)).size;
    const perfectCount = wins.filter(({ correct, questions }) => questions > 0 && correct === questions).length;
    const dailyCount = new Set(wins.map(({ dailyDate }) => dailyDate).filter((date): date is string => !!date)).size;
    const hasFast = (level: string, maxTime: number) => wins.some((game) => game.level === level && game.elapsedSeconds < maxTime);
    quizAchievements[`${subject}_first`] = { unlocked: winCount >= 1, progress: Math.min(winCount, 1), total: 1 };
    quizAchievements[`${subject}_10`] = { unlocked: winCount >= 10, progress: Math.min(winCount, 10), total: 10 };
    quizAchievements[`${subject}_50`] = { unlocked: winCount >= 50, progress: Math.min(winCount, 50), total: 50 };
    quizAchievements[`${subject}_100`] = { unlocked: winCount >= 100, progress: Math.min(winCount, 100), total: 100 };
    quizAchievements[`${subject}_all_levels`] = { unlocked: levelCount === 4, progress: levelCount, total: 4 };
    quizAchievements[`${subject}_perfect_5`] = { unlocked: perfectCount >= 5, progress: Math.min(perfectCount, 5), total: 5 };
    quizAchievements[`${subject}_speed_easy`] = { unlocked: hasFast("easy", 90), progress: hasFast("easy", 90) ? 1 : 0, total: 1 };
    quizAchievements[`${subject}_speed_medium`] = { unlocked: hasFast("medium", 150), progress: hasFast("medium", 150) ? 1 : 0, total: 1 };
    quizAchievements[`${subject}_speed_hard`] = { unlocked: hasFast("hard", 200), progress: hasFast("hard", 200) ? 1 : 0, total: 1 };
    quizAchievements[`${subject}_speed_expert`] = { unlocked: hasFast("expert", 250), progress: hasFast("expert", 250) ? 1 : 0, total: 1 };
    quizAchievements[`${subject}_daily_7`] = { unlocked: dailyCount >= 7, progress: Math.min(dailyCount, 7), total: 7 };
    quizAchievements[`${subject}_daily_30`] = { unlocked: dailyCount >= 30, progress: Math.min(dailyCount, 30), total: 30 };
    quizAchievements[`${subject}_daily_100`] = { unlocked: dailyCount >= 100, progress: Math.min(dailyCount, 100), total: 100 };
  }
  res.json({
    // ── Sudoku: Milestones ───────────────────────────────────────────────────
    first_win:        { unlocked: totalWins >= 1,   progress: Math.min(totalWins, 1),   total: 1   },
    dedicated:        { unlocked: totalWins >= 10,  progress: Math.min(totalWins, 10),  total: 10  },
    half_century:     { unlocked: totalWins >= 50,  progress: Math.min(totalWins, 50),  total: 50  },
    century:          { unlocked: totalWins >= 100, progress: Math.min(totalWins, 100), total: 100 },
    double_century:   { unlocked: totalWins >= 200, progress: Math.min(totalWins, 200), total: 200 },
    triple_century:   { unlocked: totalWins >= 300, progress: Math.min(totalWins, 300), total: 300 },
    legend:           { unlocked: totalWins >= 500, progress: Math.min(totalWins, 500), total: 500 },

    // ── Sudoku: Grid Explorer ────────────────────────────────────────────────
    baby_steps:       countAchievementProgress(gridCounts.get(3) ?? 0, gridTarget),
    mini_master:      countAchievementProgress(gridCounts.get(4) ?? 0, gridTarget),
    dual_master:      countAchievementProgress(gridCounts.get(6) ?? 0, gridTarget),
    classic_champ:    countAchievementProgress(gridCounts.get(9) ?? 0, gridTarget),
    pro_player:       countAchievementProgress(gridCounts.get(16) ?? 0, gridTarget),
    all_grids:        { unlocked: hasAllGrids, progress: gridProgress, total: gridSizes.length },

    // ── Sudoku: Difficulty ───────────────────────────────────────────────────
    medium_solver:    countAchievementProgress(difficultyCounts.medium, SUDOKU_ACHIEVEMENT_TARGETS.medium),
    hard_solver:      countAchievementProgress(difficultyCounts.hard, SUDOKU_ACHIEVEMENT_TARGETS.hard),
    expert_solver:    countAchievementProgress(expertCount, SUDOKU_ACHIEVEMENT_TARGETS.expert),
    all_difficulties: { unlocked: hasAllDifficulties, progress: difficultyProgress, total: 4 },
    expert_5:         { unlocked: expertCount >= 5,   progress: Math.min(expertCount, 5),   total: 5 },
    flawless_expert:  countAchievementProgress(flawlessExpertCount, SUDOKU_ACHIEVEMENT_TARGETS.flawlessDifficulty),
    flawless_hard:    countAchievementProgress(flawlessHardCount, SUDOKU_ACHIEVEMENT_TARGETS.flawlessDifficulty),

    // ── Sudoku: Skill ────────────────────────────────────────────────────────
    perfectionist:    countAchievementProgress(perfectCount, SUDOKU_ACHIEVEMENT_TARGETS.perfectionist),
    perfectionist_5:  { unlocked: perfectCount >= 5,  progress: Math.min(perfectCount, 5),  total: 5 },
    no_hints:         countAchievementProgress(noHintsCount, SUDOKU_ACHIEVEMENT_TARGETS.noHints),
    no_hints_10:      { unlocked: noHintsCount >= 10, progress: Math.min(noHintsCount, 10), total: 10 },
    hint_free_hard:   countAchievementProgress(hintFreeHardCount, SUDOKU_ACHIEVEMENT_TARGETS.hintFreeDifficulty),
    hint_free_expert: countAchievementProgress(hintFreeExpertCount, SUDOKU_ACHIEVEMENT_TARGETS.hintFreeDifficulty),
    big_brain:        countAchievementProgress(bigBrainCount, SUDOKU_ACHIEVEMENT_TARGETS.bigBrain),
    comeback_kid:     countAchievementProgress(comebackCount, SUDOKU_ACHIEVEMENT_TARGETS.comeback),
    speed_demon:      countAchievementProgress(speedDemonCount, SUDOKU_ACHIEVEMENT_TARGETS.speedDemon),
    lightning:        countAchievementProgress(lightningCount, SUDOKU_ACHIEVEMENT_TARGETS.lightning),
    speed_4x4:        countAchievementProgress(speed4x4Count, SUDOKU_ACHIEVEMENT_TARGETS.speedByGrid),
    speed_expert:     countAchievementProgress(speedExpertCount, SUDOKU_ACHIEVEMENT_TARGETS.speedByGrid),
    speed_16x16:      countAchievementProgress(speed16x16Count, SUDOKU_ACHIEVEMENT_TARGETS.speedByGrid),

    // ── Sudoku: Daily ────────────────────────────────────────────────────────
    daily_devotion:   { unlocked: dailyCount >= 7,   progress: Math.min(dailyCount, 7),   total: 7   },
    daily_faithful:   { unlocked: dailyCount >= 30,  progress: Math.min(dailyCount, 30),  total: 30  },
    daily_century:    { unlocked: dailyCount >= 100, progress: Math.min(dailyCount, 100), total: 100 },

    // ── Sudoku: Streaks ──────────────────────────────────────────────────────
    streak_3:         { unlocked: loginStreak >= 3,  progress: Math.min(loginStreak, 3),  total: 3  },
    streak_7:         { unlocked: loginStreak >= 7,  progress: Math.min(loginStreak, 7),  total: 7  },
    streak_30:        { unlocked: loginStreak >= 30, progress: Math.min(loginStreak, 30), total: 30 },

    // ── Memory Match: Milestones ─────────────────────────────────────────────
    memory_first_win:       { unlocked: totalMemoryWins >= 1,   progress: Math.min(totalMemoryWins, 1),   total: 1   },
    memory_dedicated:       { unlocked: totalMemoryWins >= 10,  progress: Math.min(totalMemoryWins, 10),  total: 10  },
    memory_half_century:    { unlocked: totalMemoryWins >= 50,  progress: Math.min(totalMemoryWins, 50),  total: 50  },
    memory_century:         { unlocked: totalMemoryWins >= 100, progress: Math.min(totalMemoryWins, 100), total: 100 },
    memory_double_century:  { unlocked: totalMemoryWins >= 200, progress: Math.min(totalMemoryWins, 200), total: 200 },
    memory_legend:          { unlocked: totalMemoryWins >= 500, progress: Math.min(totalMemoryWins, 500), total: 500 },

    // ── Memory Match: Grid Size ──────────────────────────────────────────────
    memory_tiny:          { unlocked: hasMemory2x2,   progress: hasMemory2x2   ? 1 : 0, total: 1 },
    memory_challenger:    { unlocked: hasMemory6x6,   progress: hasMemory6x6   ? 1 : 0, total: 1 },
    memory_big_board:     { unlocked: has8x8,         progress: has8x8         ? 1 : 0, total: 1 },
    memory_all_grids:     { unlocked: memoryAllGrids,
      progress: [hasMemory2x2, memory4x4Games.length > 0, hasMemory6x6, has8x8].filter(Boolean).length, total: 4 },
    memory_big_board_10:  { unlocked: memory8x8Games.length >= 10, progress: Math.min(memory8x8Games.length, 10), total: 10 },

    // ── Memory Match: Speed ──────────────────────────────────────────────────
    memory_speed_2x2:     { unlocked: best2x2Time <= 8,   progress: best2x2Time <= 8   ? 1 : 0, total: 1 },
    memory_speed_demon:   { unlocked: best4x4Time <= 45,  progress: best4x4Time <= 45  ? 1 : 0, total: 1 },
    memory_lightning:     { unlocked: best4x4Time <= 25,  progress: best4x4Time <= 25  ? 1 : 0, total: 1 },
    memory_speed_6x6:     { unlocked: best6x6Time <= 60,  progress: best6x6Time <= 60  ? 1 : 0, total: 1 },
    memory_speed_8x8:     { unlocked: best8x8Time <= 90,  progress: best8x8Time <= 90  ? 1 : 0, total: 1 },
    memory_lightning_8x8: { unlocked: best8x8Time <= 60,  progress: best8x8Time <= 60  ? 1 : 0, total: 1 },

    // ── Memory Match: Precision ──────────────────────────────────────────────
    memory_perfectionist: { unlocked: hasMemoryPerfect,          progress: hasMemoryPerfect          ? 1 : 0, total: 1 },
    memory_five_perfect:  { unlocked: memoryPerfectCount >= 5,   progress: Math.min(memoryPerfectCount, 5),   total: 5 },

    // ── Memory Match: Streaks ────────────────────────────────────────────────
    memory_streak_3:      { unlocked: memoryStreak >= 3,  progress: Math.min(memoryStreak, 3),  total: 3  },
    memory_streak_7:      { unlocked: memoryStreak >= 7,  progress: Math.min(memoryStreak, 7),  total: 7  },
    memory_streak_30:     { unlocked: memoryStreak >= 30, progress: Math.min(memoryStreak, 30), total: 30 },

    // ── Jigsaw ───────────────────────────────────────────────────────────────
    ...getJigsawAchievementProgress(completedJigsaw),

    // ── Word Search ─────────────────────────────────────────────────────────
    word_search_first: { unlocked: wordSearchWins >= 1, progress: Math.min(wordSearchWins, 1), total: 1 },
    word_search_10: { unlocked: wordSearchWins >= 10, progress: Math.min(wordSearchWins, 10), total: 10 },
    word_search_50: { unlocked: wordSearchWins >= 50, progress: Math.min(wordSearchWins, 50), total: 50 },
    word_search_100: { unlocked: wordSearchWins >= 100, progress: Math.min(wordSearchWins, 100), total: 100 },
    word_search_all_levels: { unlocked: wordSearchDifficultyCount === 4, progress: wordSearchDifficultyCount, total: 4 },
    word_search_themes_5: { unlocked: wordSearchThemeCount >= 5, progress: Math.min(wordSearchThemeCount, 5), total: 5 },
    word_search_no_tips_10: { unlocked: noTipWordSearchCount >= 10, progress: Math.min(noTipWordSearchCount, 10), total: 10 },
    word_search_speed_beginner: { unlocked: hasFastWordSearch("beginner", 60), progress: hasFastWordSearch("beginner", 60) ? 1 : 0, total: 1 },
    word_search_speed_easy: { unlocked: hasFastWordSearch("easy", 120), progress: hasFastWordSearch("easy", 120) ? 1 : 0, total: 1 },
    word_search_speed_medium: { unlocked: hasFastWordSearch("medium", 300), progress: hasFastWordSearch("medium", 300) ? 1 : 0, total: 1 },
    word_search_speed_hard: { unlocked: hasFastWordSearch("hard", 480), progress: hasFastWordSearch("hard", 480) ? 1 : 0, total: 1 },
    word_search_daily_7: { unlocked: wordSearchDailyCount >= 7, progress: Math.min(wordSearchDailyCount, 7), total: 7 },
    word_search_daily_30: { unlocked: wordSearchDailyCount >= 30, progress: Math.min(wordSearchDailyCount, 30), total: 30 },
    word_search_daily_100: { unlocked: wordSearchDailyCount >= 100, progress: Math.min(wordSearchDailyCount, 100), total: 100 },

    // ── Minesweeper ─────────────────────────────────────────────────────────
    minesweeper_first: { unlocked: minesweeperWinCount >= 1, progress: Math.min(minesweeperWinCount, 1), total: 1 },
    minesweeper_10: { unlocked: minesweeperWinCount >= 10, progress: Math.min(minesweeperWinCount, 10), total: 10 },
    minesweeper_50: { unlocked: minesweeperWinCount >= 50, progress: Math.min(minesweeperWinCount, 50), total: 50 },
    minesweeper_100: { unlocked: minesweeperWinCount >= 100, progress: Math.min(minesweeperWinCount, 100), total: 100 },
    minesweeper_all_levels: { unlocked: minesweeperDifficultyCount === 4, progress: minesweeperDifficultyCount, total: 4 },
    minesweeper_perfect_5: { unlocked: minesweeperNoMistakeCount >= 5, progress: Math.min(minesweeperNoMistakeCount, 5), total: 5 },
    minesweeper_no_hints_10: { unlocked: minesweeperNoHintCount >= 10, progress: Math.min(minesweeperNoHintCount, 10), total: 10 },
    minesweeper_speed_beginner: { unlocked: hasFastMinesweeper("beginner", 90), progress: hasFastMinesweeper("beginner", 90) ? 1 : 0, total: 1 },
    minesweeper_speed_easy: { unlocked: hasFastMinesweeper("easy", 180), progress: hasFastMinesweeper("easy", 180) ? 1 : 0, total: 1 },
    minesweeper_speed_medium: { unlocked: hasFastMinesweeper("medium", 360), progress: hasFastMinesweeper("medium", 360) ? 1 : 0, total: 1 },
    minesweeper_speed_hard: { unlocked: hasFastMinesweeper("hard", 600), progress: hasFastMinesweeper("hard", 600) ? 1 : 0, total: 1 },
    minesweeper_daily_7: { unlocked: minesweeperDailyCount >= 7, progress: Math.min(minesweeperDailyCount, 7), total: 7 },
    minesweeper_daily_30: { unlocked: minesweeperDailyCount >= 30, progress: Math.min(minesweeperDailyCount, 30), total: 30 },
    minesweeper_daily_100: { unlocked: minesweeperDailyCount >= 100, progress: Math.min(minesweeperDailyCount, 100), total: 100 },

    // ── Slide Puzzle ────────────────────────────────────────────────────────
    slide_puzzle_first: { unlocked: slidePuzzleWinCount >= 1, progress: Math.min(slidePuzzleWinCount, 1), total: 1 },
    slide_puzzle_10: { unlocked: slidePuzzleWinCount >= 10, progress: Math.min(slidePuzzleWinCount, 10), total: 10 },
    slide_puzzle_50: { unlocked: slidePuzzleWinCount >= 50, progress: Math.min(slidePuzzleWinCount, 50), total: 50 },
    slide_puzzle_100: { unlocked: slidePuzzleWinCount >= 100, progress: Math.min(slidePuzzleWinCount, 100), total: 100 },
    slide_puzzle_all_levels: { unlocked: slidePuzzleDifficultyCount === 4, progress: slidePuzzleDifficultyCount, total: 4 },
    slide_puzzle_styles_3: { unlocked: slidePuzzleStyleCount === 3, progress: slidePuzzleStyleCount, total: 3 },
    slide_puzzle_no_hints_10: { unlocked: slidePuzzleNoHintCount >= 10, progress: Math.min(slidePuzzleNoHintCount, 10), total: 10 },
    slide_puzzle_speed_2x2: { unlocked: hasFastSlidePuzzle("2x2", 90), progress: hasFastSlidePuzzle("2x2", 90) ? 1 : 0, total: 1 },
    slide_puzzle_speed_3x3: { unlocked: hasFastSlidePuzzle("3x3", 300), progress: hasFastSlidePuzzle("3x3", 300) ? 1 : 0, total: 1 },
    slide_puzzle_speed_4x4: { unlocked: hasFastSlidePuzzle("4x4", 1200), progress: hasFastSlidePuzzle("4x4", 1200) ? 1 : 0, total: 1 },
    slide_puzzle_speed_5x5: { unlocked: hasFastSlidePuzzle("5x5", 2700), progress: hasFastSlidePuzzle("5x5", 2700) ? 1 : 0, total: 1 },
    slide_puzzle_daily_7: { unlocked: slidePuzzleDailyCount >= 7, progress: Math.min(slidePuzzleDailyCount, 7), total: 7 },
    slide_puzzle_daily_30: { unlocked: slidePuzzleDailyCount >= 30, progress: Math.min(slidePuzzleDailyCount, 30), total: 30 },
    slide_puzzle_daily_100: { unlocked: slidePuzzleDailyCount >= 100, progress: Math.min(slidePuzzleDailyCount, 100), total: 100 },

    // ── 2048 ────────────────────────────────────────────────────────────────
    game2048_first: { unlocked: game2048WinCount >= 1, progress: Math.min(game2048WinCount, 1), total: 1 },
    game2048_10: { unlocked: game2048WinCount >= 10, progress: Math.min(game2048WinCount, 10), total: 10 },
    game2048_50: { unlocked: game2048WinCount >= 50, progress: Math.min(game2048WinCount, 50), total: 50 },
    game2048_100: { unlocked: game2048WinCount >= 100, progress: Math.min(game2048WinCount, 100), total: 100 },
    game2048_all_boards: { unlocked: game2048DifficultyCount === 4, progress: game2048DifficultyCount, total: 4 },
    game2048_tile_512: { unlocked: hasTile2048(512), progress: hasTile2048(512) ? 1 : 0, total: 1 },
    game2048_tile_1024: { unlocked: hasTile2048(1024), progress: hasTile2048(1024) ? 1 : 0, total: 1 },
    game2048_tile_2048: { unlocked: hasTile2048(2048), progress: hasTile2048(2048) ? 1 : 0, total: 1 },
    game2048_speed_3x3: { unlocked: hasFastGame2048("3x3", 300), progress: hasFastGame2048("3x3", 300) ? 1 : 0, total: 1 },
    game2048_speed_4x4: { unlocked: hasFastGame2048("4x4", 900), progress: hasFastGame2048("4x4", 900) ? 1 : 0, total: 1 },
    game2048_daily_7: { unlocked: game2048DailyCount >= 7, progress: Math.min(game2048DailyCount, 7), total: 7 },
    game2048_daily_30: { unlocked: game2048DailyCount >= 30, progress: Math.min(game2048DailyCount, 30), total: 30 },
    game2048_daily_100: { unlocked: game2048DailyCount >= 100, progress: Math.min(game2048DailyCount, 100), total: 100 },

    // ── Jumble Words ────────────────────────────────────────────────────────
    jumble_first: { unlocked: jumbleWinCount >= 1, progress: Math.min(jumbleWinCount, 1), total: 1 },
    jumble_10: { unlocked: jumbleWinCount >= 10, progress: Math.min(jumbleWinCount, 10), total: 10 },
    jumble_50: { unlocked: jumbleWinCount >= 50, progress: Math.min(jumbleWinCount, 50), total: 50 },
    jumble_100: { unlocked: jumbleWinCount >= 100, progress: Math.min(jumbleWinCount, 100), total: 100 },
    jumble_all_levels: { unlocked: jumbleDifficultyCount === 4, progress: jumbleDifficultyCount, total: 4 },
    jumble_perfect: { unlocked: hasPerfectJumble, progress: hasPerfectJumble ? 1 : 0, total: 1 },
    jumble_speed_easy: { unlocked: hasFastJumble("easy", 180), progress: hasFastJumble("easy", 180) ? 1 : 0, total: 1 },
    jumble_speed_medium: { unlocked: hasFastJumble("medium", 300), progress: hasFastJumble("medium", 300) ? 1 : 0, total: 1 },
    jumble_speed_expert: { unlocked: hasFastJumble("expert", 600), progress: hasFastJumble("expert", 600) ? 1 : 0, total: 1 },
    jumble_daily_7: { unlocked: jumbleDailyCount >= 7, progress: Math.min(jumbleDailyCount, 7), total: 7 },
    jumble_daily_30: { unlocked: jumbleDailyCount >= 30, progress: Math.min(jumbleDailyCount, 30), total: 30 },
    jumble_daily_100: { unlocked: jumbleDailyCount >= 100, progress: Math.min(jumbleDailyCount, 100), total: 100 },

    // ── Snake ──────────────────────────────────────────────────────────────
    snake_first: { unlocked: snakeWinCount >= 1, progress: Math.min(snakeWinCount, 1), total: 1 },
    snake_10: { unlocked: snakeWinCount >= 10, progress: Math.min(snakeWinCount, 10), total: 10 },
    snake_50: { unlocked: snakeWinCount >= 50, progress: Math.min(snakeWinCount, 50), total: 50 },
    snake_100: { unlocked: snakeWinCount >= 100, progress: Math.min(snakeWinCount, 100), total: 100 },
    snake_all_levels: { unlocked: snakeDifficultyCount === 4, progress: snakeDifficultyCount, total: 4 },
    snake_clean_sweep: { unlocked: hasCleanSnake, progress: hasCleanSnake ? 1 : 0, total: 1 },
    snake_speed_easy: { unlocked: hasFastSnake("easy", 180), progress: hasFastSnake("easy", 180) ? 1 : 0, total: 1 },
    snake_speed_medium: { unlocked: hasFastSnake("medium", 300), progress: hasFastSnake("medium", 300) ? 1 : 0, total: 1 },
    snake_speed_expert: { unlocked: hasFastSnake("expert", 600), progress: hasFastSnake("expert", 600) ? 1 : 0, total: 1 },
    snake_daily_7: { unlocked: snakeDailyCount >= 7, progress: Math.min(snakeDailyCount, 7), total: 7 },
    snake_daily_30: { unlocked: snakeDailyCount >= 30, progress: Math.min(snakeDailyCount, 30), total: 30 },
    snake_daily_100: { unlocked: snakeDailyCount >= 100, progress: Math.min(snakeDailyCount, 100), total: 100 },

    // ── Pipe Connect ────────────────────────────────────────────────────────
    pipe_connect_first: { unlocked: pipeConnectWinCount >= 1, progress: Math.min(pipeConnectWinCount, 1), total: 1 },
    pipe_connect_10: { unlocked: pipeConnectWinCount >= 10, progress: Math.min(pipeConnectWinCount, 10), total: 10 },
    pipe_connect_50: { unlocked: pipeConnectWinCount >= 50, progress: Math.min(pipeConnectWinCount, 50), total: 50 },
    pipe_connect_100: { unlocked: pipeConnectWinCount >= 100, progress: Math.min(pipeConnectWinCount, 100), total: 100 },
    pipe_connect_all_levels: { unlocked: pipeConnectDifficultyCount === 4, progress: pipeConnectDifficultyCount, total: 4 },
    pipe_connect_clean_solve: { unlocked: hasCleanPipeConnect, progress: hasCleanPipeConnect ? 1 : 0, total: 1 },
    pipe_connect_speed_easy: { unlocked: hasFastPipeConnect("easy", 90), progress: hasFastPipeConnect("easy", 90) ? 1 : 0, total: 1 },
    pipe_connect_speed_medium: { unlocked: hasFastPipeConnect("medium", 180), progress: hasFastPipeConnect("medium", 180) ? 1 : 0, total: 1 },
    pipe_connect_speed_expert: { unlocked: hasFastPipeConnect("expert", 600), progress: hasFastPipeConnect("expert", 600) ? 1 : 0, total: 1 },
    pipe_connect_daily_7: { unlocked: pipeConnectDailyCount >= 7, progress: Math.min(pipeConnectDailyCount, 7), total: 7 },
    pipe_connect_daily_30: { unlocked: pipeConnectDailyCount >= 30, progress: Math.min(pipeConnectDailyCount, 30), total: 30 },
    pipe_connect_daily_100: { unlocked: pipeConnectDailyCount >= 100, progress: Math.min(pipeConnectDailyCount, 100), total: 100 },

    // ── Ball Roll ───────────────────────────────────────────────────────────
    ball_roll_first: { unlocked: ballRollWinCount >= 1, progress: Math.min(ballRollWinCount, 1), total: 1 },
    ball_roll_10: { unlocked: ballRollWinCount >= 10, progress: Math.min(ballRollWinCount, 10), total: 10 },
    ball_roll_50: { unlocked: ballRollWinCount >= 50, progress: Math.min(ballRollWinCount, 50), total: 50 },
    ball_roll_100: { unlocked: ballRollWinCount >= 100, progress: Math.min(ballRollWinCount, 100), total: 100 },
    ball_roll_all_levels: { unlocked: ballRollDifficultyCount === 4, progress: ballRollDifficultyCount, total: 4 },
    ball_roll_clean_solve: { unlocked: hasCleanBallRoll, progress: hasCleanBallRoll ? 1 : 0, total: 1 },
    ball_roll_speed_easy: { unlocked: hasFastBallRoll("easy", 60), progress: hasFastBallRoll("easy", 60) ? 1 : 0, total: 1 },
    ball_roll_speed_medium: { unlocked: hasFastBallRoll("medium", 120), progress: hasFastBallRoll("medium", 120) ? 1 : 0, total: 1 },
    ball_roll_speed_expert: { unlocked: hasFastBallRoll("expert", 420), progress: hasFastBallRoll("expert", 420) ? 1 : 0, total: 1 },
    ball_roll_daily_7: { unlocked: ballRollDailyCount >= 7, progress: Math.min(ballRollDailyCount, 7), total: 7 },
    ball_roll_daily_30: { unlocked: ballRollDailyCount >= 30, progress: Math.min(ballRollDailyCount, 30), total: 30 },
    ball_roll_daily_100: { unlocked: ballRollDailyCount >= 100, progress: Math.min(ballRollDailyCount, 100), total: 100 },

    // ── Maze ────────────────────────────────────────────────────────────────
    maze_first: { unlocked: mazeWinCount >= 1, progress: Math.min(mazeWinCount, 1), total: 1 },
    maze_10: { unlocked: mazeWinCount >= 10, progress: Math.min(mazeWinCount, 10), total: 10 },
    maze_50: { unlocked: mazeWinCount >= 50, progress: Math.min(mazeWinCount, 50), total: 50 },
    maze_100: { unlocked: mazeWinCount >= 100, progress: Math.min(mazeWinCount, 100), total: 100 },
    maze_all_levels: { unlocked: mazeDifficultyCount === 4, progress: mazeDifficultyCount, total: 4 },
    maze_clean_solve: { unlocked: hasCleanMaze, progress: hasCleanMaze ? 1 : 0, total: 1 },
    maze_speed_easy: { unlocked: hasFastMaze("easy", 90), progress: hasFastMaze("easy", 90) ? 1 : 0, total: 1 },
    maze_speed_medium: { unlocked: hasFastMaze("medium", 180), progress: hasFastMaze("medium", 180) ? 1 : 0, total: 1 },
    maze_speed_expert: { unlocked: hasFastMaze("expert", 600), progress: hasFastMaze("expert", 600) ? 1 : 0, total: 1 },
    maze_daily_7: { unlocked: mazeDailyCount >= 7, progress: Math.min(mazeDailyCount, 7), total: 7 },
    maze_daily_30: { unlocked: mazeDailyCount >= 30, progress: Math.min(mazeDailyCount, 30), total: 30 },
    maze_daily_100: { unlocked: mazeDailyCount >= 100, progress: Math.min(mazeDailyCount, 100), total: 100 },

    // ── Maths Operator ──────────────────────────────────────────────────────
    maths_operator_first: { unlocked: mathsOperatorWinCount >= 1, progress: Math.min(mathsOperatorWinCount, 1), total: 1 },
    maths_operator_10: { unlocked: mathsOperatorWinCount >= 10, progress: Math.min(mathsOperatorWinCount, 10), total: 10 },
    maths_operator_50: { unlocked: mathsOperatorWinCount >= 50, progress: Math.min(mathsOperatorWinCount, 50), total: 50 },
    maths_operator_100: { unlocked: mathsOperatorWinCount >= 100, progress: Math.min(mathsOperatorWinCount, 100), total: 100 },
    maths_operator_all_levels: { unlocked: mathsOperatorDifficultyCount === 4, progress: mathsOperatorDifficultyCount, total: 4 },
    maths_operator_perfect: { unlocked: hasPerfectMathsOperator, progress: hasPerfectMathsOperator ? 1 : 0, total: 1 },
    maths_operator_speed_easy: { unlocked: hasFastMathsOperator("easy", 150), progress: hasFastMathsOperator("easy", 150) ? 1 : 0, total: 1 },
    maths_operator_speed_medium: { unlocked: hasFastMathsOperator("medium", 240), progress: hasFastMathsOperator("medium", 240) ? 1 : 0, total: 1 },
    maths_operator_speed_expert: { unlocked: hasFastMathsOperator("expert", 480), progress: hasFastMathsOperator("expert", 480) ? 1 : 0, total: 1 },
    maths_operator_daily_7: { unlocked: mathsOperatorDailyCount >= 7, progress: Math.min(mathsOperatorDailyCount, 7), total: 7 },
    maths_operator_daily_30: { unlocked: mathsOperatorDailyCount >= 30, progress: Math.min(mathsOperatorDailyCount, 30), total: 30 },
    maths_operator_daily_100: { unlocked: mathsOperatorDailyCount >= 100, progress: Math.min(mathsOperatorDailyCount, 100), total: 100 },
    light_connect_first: { unlocked: lightConnectWinCount >= 1, progress: Math.min(lightConnectWinCount, 1), total: 1 },
    light_connect_10: { unlocked: lightConnectWinCount >= 10, progress: Math.min(lightConnectWinCount, 10), total: 10 },
    light_connect_50: { unlocked: lightConnectWinCount >= 50, progress: Math.min(lightConnectWinCount, 50), total: 50 },
    light_connect_100: { unlocked: lightConnectWinCount >= 100, progress: Math.min(lightConnectWinCount, 100), total: 100 },
    light_connect_all_levels: { unlocked: lightConnectDifficultyCount === 4, progress: lightConnectDifficultyCount, total: 4 },
    light_connect_clean_solve: { unlocked: hasCleanLightConnect, progress: hasCleanLightConnect ? 1 : 0, total: 1 },
    light_connect_speed_easy: { unlocked: hasFastLightConnect("easy", 90), progress: hasFastLightConnect("easy", 90) ? 1 : 0, total: 1 },
    light_connect_speed_medium: { unlocked: hasFastLightConnect("medium", 180), progress: hasFastLightConnect("medium", 180) ? 1 : 0, total: 1 },
    light_connect_speed_expert: { unlocked: hasFastLightConnect("expert", 600), progress: hasFastLightConnect("expert", 600) ? 1 : 0, total: 1 },
    light_connect_daily_7: { unlocked: lightConnectDailyCount >= 7, progress: Math.min(lightConnectDailyCount, 7), total: 7 },
    light_connect_daily_30: { unlocked: lightConnectDailyCount >= 30, progress: Math.min(lightConnectDailyCount, 30), total: 30 },
    light_connect_daily_100: { unlocked: lightConnectDailyCount >= 100, progress: Math.min(lightConnectDailyCount, 100), total: 100 },
    aptitude_first: { unlocked: aptitudeWinCount >= 1, progress: Math.min(aptitudeWinCount, 1), total: 1 },
    aptitude_10: { unlocked: aptitudeWinCount >= 10, progress: Math.min(aptitudeWinCount, 10), total: 10 },
    aptitude_50: { unlocked: aptitudeWinCount >= 50, progress: Math.min(aptitudeWinCount, 50), total: 50 },
    aptitude_100: { unlocked: aptitudeWinCount >= 100, progress: Math.min(aptitudeWinCount, 100), total: 100 },
    aptitude_all_levels: { unlocked: aptitudeDifficultyCount === 4, progress: aptitudeDifficultyCount, total: 4 },
    aptitude_perfect: { unlocked: hasPerfectAptitude, progress: hasPerfectAptitude ? 1 : 0, total: 1 },
    aptitude_speed_easy: { unlocked: hasFastAptitude("easy", 120), progress: hasFastAptitude("easy", 120) ? 1 : 0, total: 1 },
    aptitude_speed_medium: { unlocked: hasFastAptitude("medium", 240), progress: hasFastAptitude("medium", 240) ? 1 : 0, total: 1 },
    aptitude_speed_expert: { unlocked: hasFastAptitude("expert", 600), progress: hasFastAptitude("expert", 600) ? 1 : 0, total: 1 },
    aptitude_daily_7: { unlocked: aptitudeDailyCount >= 7, progress: Math.min(aptitudeDailyCount, 7), total: 7 },
    aptitude_daily_30: { unlocked: aptitudeDailyCount >= 30, progress: Math.min(aptitudeDailyCount, 30), total: 30 },
    aptitude_daily_100: { unlocked: aptitudeDailyCount >= 100, progress: Math.min(aptitudeDailyCount, 100), total: 100 },
    box_push_first: { unlocked: boxPushWinCount >= 1, progress: Math.min(boxPushWinCount, 1), total: 1 },
    box_push_10: { unlocked: boxPushWinCount >= 10, progress: Math.min(boxPushWinCount, 10), total: 10 },
    box_push_50: { unlocked: boxPushWinCount >= 50, progress: Math.min(boxPushWinCount, 50), total: 50 },
    box_push_100: { unlocked: boxPushWinCount >= 100, progress: Math.min(boxPushWinCount, 100), total: 100 },
    box_push_all_levels: { unlocked: boxPushDifficultyCount === 4, progress: boxPushDifficultyCount, total: 4 },
    box_push_clean_solve: { unlocked: hasCleanBoxPush, progress: hasCleanBoxPush ? 1 : 0, total: 1 },
    box_push_speed_easy: { unlocked: hasFastBoxPush("easy", 90), progress: hasFastBoxPush("easy", 90) ? 1 : 0, total: 1 },
    box_push_speed_medium: { unlocked: hasFastBoxPush("medium", 180), progress: hasFastBoxPush("medium", 180) ? 1 : 0, total: 1 },
    box_push_speed_expert: { unlocked: hasFastBoxPush("expert", 450), progress: hasFastBoxPush("expert", 450) ? 1 : 0, total: 1 },
    box_push_daily_7: { unlocked: boxPushDailyCount >= 7, progress: Math.min(boxPushDailyCount, 7), total: 7 },
    box_push_daily_30: { unlocked: boxPushDailyCount >= 30, progress: Math.min(boxPushDailyCount, 30), total: 30 },
    box_push_daily_100: { unlocked: boxPushDailyCount >= 100, progress: Math.min(boxPushDailyCount, 100), total: 100 },

    // ── Liquid Tube ─────────────────────────────────────────────────────────
    liquid_tube_first: { unlocked: liquidTubeWinCount >= 1, progress: Math.min(liquidTubeWinCount, 1), total: 1 },
    liquid_tube_10: { unlocked: liquidTubeWinCount >= 10, progress: Math.min(liquidTubeWinCount, 10), total: 10 },
    liquid_tube_50: { unlocked: liquidTubeWinCount >= 50, progress: Math.min(liquidTubeWinCount, 50), total: 50 },
    liquid_tube_100: { unlocked: liquidTubeWinCount >= 100, progress: Math.min(liquidTubeWinCount, 100), total: 100 },
    liquid_tube_all_levels: { unlocked: liquidTubeDifficultyCount === 4, progress: liquidTubeDifficultyCount, total: 4 },
    liquid_tube_clean_solve: { unlocked: hasCleanLiquidTube, progress: hasCleanLiquidTube ? 1 : 0, total: 1 },
    liquid_tube_speed_easy: { unlocked: hasFastLiquidTube("easy", 90), progress: hasFastLiquidTube("easy", 90) ? 1 : 0, total: 1 },
    liquid_tube_speed_medium: { unlocked: hasFastLiquidTube("medium", 180), progress: hasFastLiquidTube("medium", 180) ? 1 : 0, total: 1 },
    liquid_tube_speed_expert: { unlocked: hasFastLiquidTube("expert", 480), progress: hasFastLiquidTube("expert", 480) ? 1 : 0, total: 1 },
    liquid_tube_daily_7: { unlocked: liquidTubeDailyCount >= 7, progress: Math.min(liquidTubeDailyCount, 7), total: 7 },
    liquid_tube_daily_30: { unlocked: liquidTubeDailyCount >= 30, progress: Math.min(liquidTubeDailyCount, 30), total: 30 },
    liquid_tube_daily_100: { unlocked: liquidTubeDailyCount >= 100, progress: Math.min(liquidTubeDailyCount, 100), total: 100 },
    ball_sort_first: { unlocked: ballSortWinCount >= 1, progress: Math.min(ballSortWinCount, 1), total: 1 },
    ball_sort_10: { unlocked: ballSortWinCount >= 10, progress: Math.min(ballSortWinCount, 10), total: 10 },
    ball_sort_50: { unlocked: ballSortWinCount >= 50, progress: Math.min(ballSortWinCount, 50), total: 50 },
    ball_sort_100: { unlocked: ballSortWinCount >= 100, progress: Math.min(ballSortWinCount, 100), total: 100 },
    ball_sort_all_levels: { unlocked: ballSortDifficultyCount === 4, progress: ballSortDifficultyCount, total: 4 },
    ball_sort_clean_solve: { unlocked: hasCleanBallSort, progress: hasCleanBallSort ? 1 : 0, total: 1 },
    ball_sort_speed_easy: { unlocked: hasFastBallSort("easy", 90), progress: hasFastBallSort("easy", 90) ? 1 : 0, total: 1 },
    ball_sort_speed_medium: { unlocked: hasFastBallSort("medium", 180), progress: hasFastBallSort("medium", 180) ? 1 : 0, total: 1 },
    ball_sort_speed_expert: { unlocked: hasFastBallSort("expert", 480), progress: hasFastBallSort("expert", 480) ? 1 : 0, total: 1 },
    ball_sort_daily_7: { unlocked: ballSortDailyCount >= 7, progress: Math.min(ballSortDailyCount, 7), total: 7 },
    ball_sort_daily_30: { unlocked: ballSortDailyCount >= 30, progress: Math.min(ballSortDailyCount, 30), total: 30 },
    ball_sort_daily_100: { unlocked: ballSortDailyCount >= 100, progress: Math.min(ballSortDailyCount, 100), total: 100 },
    number_sums_first: { unlocked: numberSumsWinCount >= 1, progress: Math.min(numberSumsWinCount, 1), total: 1 },
    number_sums_10: { unlocked: numberSumsWinCount >= 10, progress: Math.min(numberSumsWinCount, 10), total: 10 },
    number_sums_50: { unlocked: numberSumsWinCount >= 50, progress: Math.min(numberSumsWinCount, 50), total: 50 },
    number_sums_100: { unlocked: numberSumsWinCount >= 100, progress: Math.min(numberSumsWinCount, 100), total: 100 },
    number_sums_all_levels: { unlocked: numberSumsDifficultyCount === 4, progress: numberSumsDifficultyCount, total: 4 },
    number_sums_clean_solve: { unlocked: hasCleanNumberSums, progress: hasCleanNumberSums ? 1 : 0, total: 1 },
    number_sums_speed_easy: { unlocked: hasFastNumberSums("easy", 120), progress: hasFastNumberSums("easy", 120) ? 1 : 0, total: 1 },
    number_sums_speed_medium: { unlocked: hasFastNumberSums("medium", 240), progress: hasFastNumberSums("medium", 240) ? 1 : 0, total: 1 },
    number_sums_speed_expert: { unlocked: hasFastNumberSums("expert", 720), progress: hasFastNumberSums("expert", 720) ? 1 : 0, total: 1 },
    number_sums_daily_7: { unlocked: numberSumsDailyCount >= 7, progress: Math.min(numberSumsDailyCount, 7), total: 7 },
    number_sums_daily_30: { unlocked: numberSumsDailyCount >= 30, progress: Math.min(numberSumsDailyCount, 30), total: 30 },
    number_sums_daily_100: { unlocked: numberSumsDailyCount >= 100, progress: Math.min(numberSumsDailyCount, 100), total: 100 },
    nonogram_first: { unlocked: nonogramWinCount >= 1, progress: Math.min(nonogramWinCount, 1), total: 1 },
    nonogram_10: { unlocked: nonogramWinCount >= 10, progress: Math.min(nonogramWinCount, 10), total: 10 },
    nonogram_50: { unlocked: nonogramWinCount >= 50, progress: Math.min(nonogramWinCount, 50), total: 50 },
    nonogram_100: { unlocked: nonogramWinCount >= 100, progress: Math.min(nonogramWinCount, 100), total: 100 },
    nonogram_all_levels: { unlocked: nonogramDifficultyCount === 4, progress: nonogramDifficultyCount, total: 4 },
    nonogram_clean_solve: { unlocked: hasCleanNonogram, progress: hasCleanNonogram ? 1 : 0, total: 1 },
    nonogram_speed_easy: { unlocked: hasFastNonogram("easy", 200), progress: hasFastNonogram("easy", 200) ? 1 : 0, total: 1 },
    nonogram_speed_medium: { unlocked: hasFastNonogram("medium", 330), progress: hasFastNonogram("medium", 330) ? 1 : 0, total: 1 },
    nonogram_speed_expert: { unlocked: hasFastNonogram("expert", 750), progress: hasFastNonogram("expert", 750) ? 1 : 0, total: 1 },
    nonogram_daily_7: { unlocked: nonogramDailyCount >= 7, progress: Math.min(nonogramDailyCount, 7), total: 7 },
    nonogram_daily_30: { unlocked: nonogramDailyCount >= 30, progress: Math.min(nonogramDailyCount, 30), total: 30 },
    nonogram_daily_100: { unlocked: nonogramDailyCount >= 100, progress: Math.min(nonogramDailyCount, 100), total: 100 },
    find_number_first: { unlocked: findNumberWinCount >= 1, progress: Math.min(findNumberWinCount, 1), total: 1 },
    find_number_10: { unlocked: findNumberWinCount >= 10, progress: Math.min(findNumberWinCount, 10), total: 10 },
    find_number_50: { unlocked: findNumberWinCount >= 50, progress: Math.min(findNumberWinCount, 50), total: 50 },
    find_number_100: { unlocked: findNumberWinCount >= 100, progress: Math.min(findNumberWinCount, 100), total: 100 },
    find_number_all_levels: { unlocked: findNumberDifficultyCount === 4, progress: findNumberDifficultyCount, total: 4 },
    find_number_clean_solve: { unlocked: hasCleanFindNumber, progress: hasCleanFindNumber ? 1 : 0, total: 1 },
    find_number_speed_easy: { unlocked: hasFastFindNumber("easy", 60), progress: hasFastFindNumber("easy", 60) ? 1 : 0, total: 1 },
    find_number_speed_medium: { unlocked: hasFastFindNumber("medium", 100), progress: hasFastFindNumber("medium", 100) ? 1 : 0, total: 1 },
    find_number_speed_expert: { unlocked: hasFastFindNumber("expert", 360), progress: hasFastFindNumber("expert", 360) ? 1 : 0, total: 1 },
    find_number_daily_7: { unlocked: findNumberDailyCount >= 7, progress: Math.min(findNumberDailyCount, 7), total: 7 },
    find_number_daily_30: { unlocked: findNumberDailyCount >= 30, progress: Math.min(findNumberDailyCount, 30), total: 30 },
    find_number_daily_100: { unlocked: findNumberDailyCount >= 100, progress: Math.min(findNumberDailyCount, 100), total: 100 },
    solitaire_first: { unlocked: solitaireWinCount >= 1, progress: Math.min(solitaireWinCount, 1), total: 1 },
    solitaire_10: { unlocked: solitaireWinCount >= 10, progress: Math.min(solitaireWinCount, 10), total: 10 },
    solitaire_50: { unlocked: solitaireWinCount >= 50, progress: Math.min(solitaireWinCount, 50), total: 50 },
    solitaire_100: { unlocked: solitaireWinCount >= 100, progress: Math.min(solitaireWinCount, 100), total: 100 },
    solitaire_all_levels: { unlocked: solitaireDifficultyCount === 4, progress: solitaireDifficultyCount, total: 4 },
    solitaire_clean_solve: { unlocked: hasCleanSolitaire, progress: hasCleanSolitaire ? 1 : 0, total: 1 },
    solitaire_speed_easy: { unlocked: hasFastSolitaire("easy", 600), progress: hasFastSolitaire("easy", 600) ? 1 : 0, total: 1 },
    solitaire_speed_medium: { unlocked: hasFastSolitaire("medium", 900), progress: hasFastSolitaire("medium", 900) ? 1 : 0, total: 1 },
    solitaire_speed_expert: { unlocked: hasFastSolitaire("expert", 1500), progress: hasFastSolitaire("expert", 1500) ? 1 : 0, total: 1 },
    solitaire_daily_7: { unlocked: solitaireDailyCount >= 7, progress: Math.min(solitaireDailyCount, 7), total: 7 },
    solitaire_daily_30: { unlocked: solitaireDailyCount >= 30, progress: Math.min(solitaireDailyCount, 30), total: 30 },
    solitaire_daily_100: { unlocked: solitaireDailyCount >= 100, progress: Math.min(solitaireDailyCount, 100), total: 100 },
    spider_first: { unlocked: spiderWinCount >= 1, progress: Math.min(spiderWinCount, 1), total: 1 },
    spider_10: { unlocked: spiderWinCount >= 10, progress: Math.min(spiderWinCount, 10), total: 10 },
    spider_50: { unlocked: spiderWinCount >= 50, progress: Math.min(spiderWinCount, 50), total: 50 },
    spider_100: { unlocked: spiderWinCount >= 100, progress: Math.min(spiderWinCount, 100), total: 100 },
    spider_all_levels: { unlocked: spiderDifficultyCount === 4, progress: spiderDifficultyCount, total: 4 },
    spider_clean_solve: { unlocked: hasCleanSpider, progress: hasCleanSpider ? 1 : 0, total: 1 },
    spider_speed_easy: { unlocked: hasFastSpider("easy", 720), progress: hasFastSpider("easy", 720) ? 1 : 0, total: 1 },
    spider_speed_medium: { unlocked: hasFastSpider("medium", 960), progress: hasFastSpider("medium", 960) ? 1 : 0, total: 1 },
    spider_speed_expert: { unlocked: hasFastSpider("expert", 1440), progress: hasFastSpider("expert", 1440) ? 1 : 0, total: 1 },
    spider_daily_7: { unlocked: spiderDailyCount >= 7, progress: Math.min(spiderDailyCount, 7), total: 7 },
    spider_daily_30: { unlocked: spiderDailyCount >= 30, progress: Math.min(spiderDailyCount, 30), total: 30 },
    spider_daily_100: { unlocked: spiderDailyCount >= 100, progress: Math.min(spiderDailyCount, 100), total: 100 },
    freecell_first: { unlocked: freecellWinCount >= 1, progress: Math.min(freecellWinCount, 1), total: 1 },
    freecell_10: { unlocked: freecellWinCount >= 10, progress: Math.min(freecellWinCount, 10), total: 10 },
    freecell_50: { unlocked: freecellWinCount >= 50, progress: Math.min(freecellWinCount, 50), total: 50 },
    freecell_100: { unlocked: freecellWinCount >= 100, progress: Math.min(freecellWinCount, 100), total: 100 },
    freecell_all_levels: { unlocked: freecellDifficultyCount === 4, progress: freecellDifficultyCount, total: 4 },
    freecell_clean_solve: { unlocked: hasCleanFreecell, progress: hasCleanFreecell ? 1 : 0, total: 1 },
    freecell_speed_easy: { unlocked: hasFastFreecell("easy", 1080), progress: hasFastFreecell("easy", 1080) ? 1 : 0, total: 1 },
    freecell_speed_medium: { unlocked: hasFastFreecell("medium", 1440), progress: hasFastFreecell("medium", 1440) ? 1 : 0, total: 1 },
    freecell_speed_expert: { unlocked: hasFastFreecell("expert", 2160), progress: hasFastFreecell("expert", 2160) ? 1 : 0, total: 1 },
    freecell_daily_7: { unlocked: freecellDailyCount >= 7, progress: Math.min(freecellDailyCount, 7), total: 7 },
    freecell_daily_30: { unlocked: freecellDailyCount >= 30, progress: Math.min(freecellDailyCount, 30), total: 30 },
    freecell_daily_100: { unlocked: freecellDailyCount >= 100, progress: Math.min(freecellDailyCount, 100), total: 100 },
    pyramid_first: { unlocked: pyramidWinCount >= 1, progress: Math.min(pyramidWinCount, 1), total: 1 },
    pyramid_10: { unlocked: pyramidWinCount >= 10, progress: Math.min(pyramidWinCount, 10), total: 10 },
    pyramid_50: { unlocked: pyramidWinCount >= 50, progress: Math.min(pyramidWinCount, 50), total: 50 },
    pyramid_100: { unlocked: pyramidWinCount >= 100, progress: Math.min(pyramidWinCount, 100), total: 100 },
    pyramid_all_levels: { unlocked: pyramidDifficultyCount === 4, progress: pyramidDifficultyCount, total: 4 },
    pyramid_clean_solve: { unlocked: hasCleanPyramid, progress: hasCleanPyramid ? 1 : 0, total: 1 },
    pyramid_speed_easy: { unlocked: hasFastPyramid("easy", 720), progress: hasFastPyramid("easy", 720) ? 1 : 0, total: 1 },
    pyramid_speed_medium: { unlocked: hasFastPyramid("medium", 1080), progress: hasFastPyramid("medium", 1080) ? 1 : 0, total: 1 },
    pyramid_speed_expert: { unlocked: hasFastPyramid("expert", 1800), progress: hasFastPyramid("expert", 1800) ? 1 : 0, total: 1 },
    pyramid_daily_7: { unlocked: pyramidDailyCount >= 7, progress: Math.min(pyramidDailyCount, 7), total: 7 },
    pyramid_daily_30: { unlocked: pyramidDailyCount >= 30, progress: Math.min(pyramidDailyCount, 30), total: 30 },
    pyramid_daily_100: { unlocked: pyramidDailyCount >= 100, progress: Math.min(pyramidDailyCount, 100), total: 100 },
    tripeaks_first: { unlocked: tripeaksWinCount >= 1, progress: Math.min(tripeaksWinCount, 1), total: 1 },
    tripeaks_10: { unlocked: tripeaksWinCount >= 10, progress: Math.min(tripeaksWinCount, 10), total: 10 },
    tripeaks_50: { unlocked: tripeaksWinCount >= 50, progress: Math.min(tripeaksWinCount, 50), total: 50 },
    tripeaks_100: { unlocked: tripeaksWinCount >= 100, progress: Math.min(tripeaksWinCount, 100), total: 100 },
    tripeaks_all_levels: { unlocked: tripeaksDifficultyCount === 4, progress: tripeaksDifficultyCount, total: 4 },
    tripeaks_clean_solve: { unlocked: hasCleanTripeaks, progress: hasCleanTripeaks ? 1 : 0, total: 1 },
    tripeaks_speed_easy: { unlocked: hasFastTripeaks("easy", 720), progress: hasFastTripeaks("easy", 720) ? 1 : 0, total: 1 },
    tripeaks_speed_medium: { unlocked: hasFastTripeaks("medium", 1080), progress: hasFastTripeaks("medium", 1080) ? 1 : 0, total: 1 },
    tripeaks_speed_expert: { unlocked: hasFastTripeaks("expert", 1800), progress: hasFastTripeaks("expert", 1800) ? 1 : 0, total: 1 },
    tripeaks_daily_7: { unlocked: tripeaksDailyCount >= 7, progress: Math.min(tripeaksDailyCount, 7), total: 7 },
    tripeaks_daily_30: { unlocked: tripeaksDailyCount >= 30, progress: Math.min(tripeaksDailyCount, 30), total: 30 },
    tripeaks_daily_100: { unlocked: tripeaksDailyCount >= 100, progress: Math.min(tripeaksDailyCount, 100), total: 100 },
    crescent_first: { unlocked: crescentWinCount >= 1, progress: Math.min(crescentWinCount, 1), total: 1 },
    crescent_10: { unlocked: crescentWinCount >= 10, progress: Math.min(crescentWinCount, 10), total: 10 },
    crescent_50: { unlocked: crescentWinCount >= 50, progress: Math.min(crescentWinCount, 50), total: 50 },
    crescent_100: { unlocked: crescentWinCount >= 100, progress: Math.min(crescentWinCount, 100), total: 100 },
    crescent_all_levels: { unlocked: crescentDifficultyCount === 4, progress: crescentDifficultyCount, total: 4 },
    crescent_clean_solve: { unlocked: hasCleanCrescent, progress: hasCleanCrescent ? 1 : 0, total: 1 },
    crescent_speed_easy: { unlocked: hasFastCrescent("easy", 720), progress: hasFastCrescent("easy", 720) ? 1 : 0, total: 1 },
    crescent_speed_medium: { unlocked: hasFastCrescent("medium", 1080), progress: hasFastCrescent("medium", 1080) ? 1 : 0, total: 1 },
    crescent_speed_expert: { unlocked: hasFastCrescent("expert", 1800), progress: hasFastCrescent("expert", 1800) ? 1 : 0, total: 1 },
    crescent_daily_7: { unlocked: crescentDailyCount >= 7, progress: Math.min(crescentDailyCount, 7), total: 7 },
    crescent_daily_30: { unlocked: crescentDailyCount >= 30, progress: Math.min(crescentDailyCount, 30), total: 30 },
    crescent_daily_100: { unlocked: crescentDailyCount >= 100, progress: Math.min(crescentDailyCount, 100), total: 100 },
    color_loops_first: { unlocked: colorLoopsWinCount >= 1, progress: Math.min(colorLoopsWinCount, 1), total: 1 },
    color_loops_10: { unlocked: colorLoopsWinCount >= 10, progress: Math.min(colorLoopsWinCount, 10), total: 10 },
    color_loops_50: { unlocked: colorLoopsWinCount >= 50, progress: Math.min(colorLoopsWinCount, 50), total: 50 },
    color_loops_100: { unlocked: colorLoopsWinCount >= 100, progress: Math.min(colorLoopsWinCount, 100), total: 100 },
    color_loops_all_levels: { unlocked: colorLoopsDifficultyCount === 4, progress: colorLoopsDifficultyCount, total: 4 },
    color_loops_clean_solve: { unlocked: hasCleanColorLoops, progress: hasCleanColorLoops ? 1 : 0, total: 1 },
    color_loops_speed_easy: { unlocked: hasFastColorLoops("easy", 60), progress: hasFastColorLoops("easy", 60) ? 1 : 0, total: 1 },
    color_loops_speed_medium: { unlocked: hasFastColorLoops("medium", 150), progress: hasFastColorLoops("medium", 150) ? 1 : 0, total: 1 },
    color_loops_speed_expert: { unlocked: hasFastColorLoops("expert", 420), progress: hasFastColorLoops("expert", 420) ? 1 : 0, total: 1 },
    color_loops_daily_7: { unlocked: colorLoopsDailyCount >= 7, progress: Math.min(colorLoopsDailyCount, 7), total: 7 },
    color_loops_daily_30: { unlocked: colorLoopsDailyCount >= 30, progress: Math.min(colorLoopsDailyCount, 30), total: 30 },
    color_loops_daily_100: { unlocked: colorLoopsDailyCount >= 100, progress: Math.min(colorLoopsDailyCount, 100), total: 100 },
    color_fill_first: { unlocked: colorFillWinCount >= 1, progress: Math.min(colorFillWinCount, 1), total: 1 },
    color_fill_10: { unlocked: colorFillWinCount >= 10, progress: Math.min(colorFillWinCount, 10), total: 10 },
    color_fill_50: { unlocked: colorFillWinCount >= 50, progress: Math.min(colorFillWinCount, 50), total: 50 },
    color_fill_100: { unlocked: colorFillWinCount >= 100, progress: Math.min(colorFillWinCount, 100), total: 100 },
    color_fill_all_levels: { unlocked: colorFillDifficultyCount === 4, progress: colorFillDifficultyCount, total: 4 },
    color_fill_clean_solve: { unlocked: hasCleanColorFill, progress: hasCleanColorFill ? 1 : 0, total: 1 },
    color_fill_speed_easy: { unlocked: hasFastColorFill("easy", 60), progress: hasFastColorFill("easy", 60) ? 1 : 0, total: 1 },
    color_fill_speed_medium: { unlocked: hasFastColorFill("medium", 150), progress: hasFastColorFill("medium", 150) ? 1 : 0, total: 1 },
    color_fill_speed_expert: { unlocked: hasFastColorFill("expert", 420), progress: hasFastColorFill("expert", 420) ? 1 : 0, total: 1 },
    color_fill_daily_7: { unlocked: colorFillDailyCount >= 7, progress: Math.min(colorFillDailyCount, 7), total: 7 },
    color_fill_daily_30: { unlocked: colorFillDailyCount >= 30, progress: Math.min(colorFillDailyCount, 30), total: 30 },
    color_fill_daily_100: { unlocked: colorFillDailyCount >= 100, progress: Math.min(colorFillDailyCount, 100), total: 100 },
    color_balls_first: { unlocked: colorBallsWinCount >= 1, progress: Math.min(colorBallsWinCount, 1), total: 1 },
    color_balls_10: { unlocked: colorBallsWinCount >= 10, progress: Math.min(colorBallsWinCount, 10), total: 10 },
    color_balls_50: { unlocked: colorBallsWinCount >= 50, progress: Math.min(colorBallsWinCount, 50), total: 50 },
    color_balls_100: { unlocked: colorBallsWinCount >= 100, progress: Math.min(colorBallsWinCount, 100), total: 100 },
    color_balls_all_levels: { unlocked: colorBallsDifficultyCount === 4, progress: colorBallsDifficultyCount, total: 4 },
    color_balls_clean_solve: { unlocked: hasCleanColorBalls, progress: hasCleanColorBalls ? 1 : 0, total: 1 },
    color_balls_speed_easy: { unlocked: hasFastColorBalls("easy", 90), progress: hasFastColorBalls("easy", 90) ? 1 : 0, total: 1 },
    color_balls_speed_medium: { unlocked: hasFastColorBalls("medium", 210), progress: hasFastColorBalls("medium", 210) ? 1 : 0, total: 1 },
    color_balls_speed_expert: { unlocked: hasFastColorBalls("expert", 540), progress: hasFastColorBalls("expert", 540) ? 1 : 0, total: 1 },
    color_balls_daily_7: { unlocked: colorBallsDailyCount >= 7, progress: Math.min(colorBallsDailyCount, 7), total: 7 },
    color_balls_daily_30: { unlocked: colorBallsDailyCount >= 30, progress: Math.min(colorBallsDailyCount, 30), total: 30 },
    color_balls_daily_100: { unlocked: colorBallsDailyCount >= 100, progress: Math.min(colorBallsDailyCount, 100), total: 100 },
    tens_first: { unlocked: tensWinCount >= 1, progress: Math.min(tensWinCount, 1), total: 1 },
    tens_10: { unlocked: tensWinCount >= 10, progress: Math.min(tensWinCount, 10), total: 10 },
    tens_50: { unlocked: tensWinCount >= 50, progress: Math.min(tensWinCount, 50), total: 50 },
    tens_100: { unlocked: tensWinCount >= 100, progress: Math.min(tensWinCount, 100), total: 100 },
    tens_all_levels: { unlocked: tensDifficultyCount === 4, progress: tensDifficultyCount, total: 4 },
    tens_clean_solve: { unlocked: hasCleanTens, progress: hasCleanTens ? 1 : 0, total: 1 },
    tens_speed_easy: { unlocked: hasFastTens("easy", 75), progress: hasFastTens("easy", 75) ? 1 : 0, total: 1 },
    tens_speed_medium: { unlocked: hasFastTens("medium", 180), progress: hasFastTens("medium", 180) ? 1 : 0, total: 1 },
    tens_speed_expert: { unlocked: hasFastTens("expert", 420), progress: hasFastTens("expert", 420) ? 1 : 0, total: 1 },
    tens_daily_7: { unlocked: tensDailyCount >= 7, progress: Math.min(tensDailyCount, 7), total: 7 },
    tens_daily_30: { unlocked: tensDailyCount >= 30, progress: Math.min(tensDailyCount, 30), total: 30 },
    tens_daily_100: { unlocked: tensDailyCount >= 100, progress: Math.min(tensDailyCount, 100), total: 100 },
    crossword_first: { unlocked: crosswordWinCount >= 1, progress: Math.min(crosswordWinCount, 1), total: 1 },
    crossword_10: { unlocked: crosswordWinCount >= 10, progress: Math.min(crosswordWinCount, 10), total: 10 },
    crossword_50: { unlocked: crosswordWinCount >= 50, progress: Math.min(crosswordWinCount, 50), total: 50 },
    crossword_100: { unlocked: crosswordWinCount >= 100, progress: Math.min(crosswordWinCount, 100), total: 100 },
    crossword_all_levels: { unlocked: crosswordDifficultyCount === 4, progress: crosswordDifficultyCount, total: 4 },
    crossword_clean_solve: { unlocked: hasCleanCrossword, progress: hasCleanCrossword ? 1 : 0, total: 1 },
    crossword_speed_easy: { unlocked: hasFastCrossword("easy", 120), progress: hasFastCrossword("easy", 120) ? 1 : 0, total: 1 },
    crossword_speed_medium: { unlocked: hasFastCrossword("medium", 240), progress: hasFastCrossword("medium", 240) ? 1 : 0, total: 1 },
    crossword_speed_expert: { unlocked: hasFastCrossword("expert", 600), progress: hasFastCrossword("expert", 600) ? 1 : 0, total: 1 },
    crossword_daily_7: { unlocked: crosswordDailyCount >= 7, progress: Math.min(crosswordDailyCount, 7), total: 7 },
    crossword_daily_30: { unlocked: crosswordDailyCount >= 30, progress: Math.min(crosswordDailyCount, 30), total: 30 },
    crossword_daily_100: { unlocked: crosswordDailyCount >= 100, progress: Math.min(crosswordDailyCount, 100), total: 100 },
    number_search_first: { unlocked: numberSearchWins >= 1, progress: Math.min(numberSearchWins, 1), total: 1 },
    number_search_10: { unlocked: numberSearchWins >= 10, progress: Math.min(numberSearchWins, 10), total: 10 },
    number_search_50: { unlocked: numberSearchWins >= 50, progress: Math.min(numberSearchWins, 50), total: 50 },
    number_search_100: { unlocked: numberSearchWins >= 100, progress: Math.min(numberSearchWins, 100), total: 100 },
    number_search_all_levels: { unlocked: numberSearchDifficultyCount === 4, progress: numberSearchDifficultyCount, total: 4 },
    number_search_no_tips_10: { unlocked: noTipNumberSearchCount >= 10, progress: Math.min(noTipNumberSearchCount, 10), total: 10 },
    number_search_speed_easy: { unlocked: hasFastNumberSearch("easy", 60), progress: hasFastNumberSearch("easy", 60) ? 1 : 0, total: 1 },
    number_search_speed_medium: { unlocked: hasFastNumberSearch("medium", 150), progress: hasFastNumberSearch("medium", 150) ? 1 : 0, total: 1 },
    number_search_speed_hard: { unlocked: hasFastNumberSearch("hard", 300), progress: hasFastNumberSearch("hard", 300) ? 1 : 0, total: 1 },
    number_search_speed_expert: { unlocked: hasFastNumberSearch("expert", 540), progress: hasFastNumberSearch("expert", 540) ? 1 : 0, total: 1 },
    number_search_daily_7: { unlocked: numberSearchDailyCount >= 7, progress: Math.min(numberSearchDailyCount, 7), total: 7 },
    number_search_daily_30: { unlocked: numberSearchDailyCount >= 30, progress: Math.min(numberSearchDailyCount, 30), total: 30 },
    number_search_daily_100: { unlocked: numberSearchDailyCount >= 100, progress: Math.min(numberSearchDailyCount, 100), total: 100 },
    number_path_first: { unlocked: numberPathWins >= 1, progress: Math.min(numberPathWins, 1), total: 1 },
    number_path_10: { unlocked: numberPathWins >= 10, progress: Math.min(numberPathWins, 10), total: 10 },
    number_path_50: { unlocked: numberPathWins >= 50, progress: Math.min(numberPathWins, 50), total: 50 },
    number_path_100: { unlocked: numberPathWins >= 100, progress: Math.min(numberPathWins, 100), total: 100 },
    number_path_all_levels: { unlocked: numberPathDifficultyCount === 4, progress: numberPathDifficultyCount, total: 4 },
    number_path_no_tips_10: { unlocked: noTipNumberPathCount >= 10, progress: Math.min(noTipNumberPathCount, 10), total: 10 },
    number_path_speed_easy: { unlocked: hasFastNumberPath("easy", 60), progress: hasFastNumberPath("easy", 60) ? 1 : 0, total: 1 },
    number_path_speed_medium: { unlocked: hasFastNumberPath("medium", 150), progress: hasFastNumberPath("medium", 150) ? 1 : 0, total: 1 },
    number_path_speed_hard: { unlocked: hasFastNumberPath("hard", 300), progress: hasFastNumberPath("hard", 300) ? 1 : 0, total: 1 },
    number_path_speed_expert: { unlocked: hasFastNumberPath("expert", 540), progress: hasFastNumberPath("expert", 540) ? 1 : 0, total: 1 },
    number_path_daily_7: { unlocked: numberPathDailyCount >= 7, progress: Math.min(numberPathDailyCount, 7), total: 7 },
    number_path_daily_30: { unlocked: numberPathDailyCount >= 30, progress: Math.min(numberPathDailyCount, 30), total: 30 },
    number_path_daily_100: { unlocked: numberPathDailyCount >= 100, progress: Math.min(numberPathDailyCount, 100), total: 100 },
    color_connect_first: { unlocked: colorConnectWins >= 1, progress: Math.min(colorConnectWins, 1), total: 1 },
    color_connect_10: { unlocked: colorConnectWins >= 10, progress: Math.min(colorConnectWins, 10), total: 10 },
    color_connect_50: { unlocked: colorConnectWins >= 50, progress: Math.min(colorConnectWins, 50), total: 50 },
    color_connect_100: { unlocked: colorConnectWins >= 100, progress: Math.min(colorConnectWins, 100), total: 100 },
    color_connect_all_levels: { unlocked: colorConnectDifficultyCount === 4, progress: colorConnectDifficultyCount, total: 4 },
    color_connect_no_tips_10: { unlocked: noTipColorConnectCount >= 10, progress: Math.min(noTipColorConnectCount, 10), total: 10 },
    color_connect_speed_easy: { unlocked: hasFastColorConnect("easy", 60), progress: hasFastColorConnect("easy", 60) ? 1 : 0, total: 1 },
    color_connect_speed_medium: { unlocked: hasFastColorConnect("medium", 150), progress: hasFastColorConnect("medium", 150) ? 1 : 0, total: 1 },
    color_connect_speed_hard: { unlocked: hasFastColorConnect("hard", 300), progress: hasFastColorConnect("hard", 300) ? 1 : 0, total: 1 },
    color_connect_speed_expert: { unlocked: hasFastColorConnect("expert", 540), progress: hasFastColorConnect("expert", 540) ? 1 : 0, total: 1 },
    color_connect_daily_7: { unlocked: colorConnectDailyCount >= 7, progress: Math.min(colorConnectDailyCount, 7), total: 7 },
    color_connect_daily_30: { unlocked: colorConnectDailyCount >= 30, progress: Math.min(colorConnectDailyCount, 30), total: 30 },
    color_connect_daily_100: { unlocked: colorConnectDailyCount >= 100, progress: Math.min(colorConnectDailyCount, 100), total: 100 },
    mastermind_first: { unlocked: mastermindWins >= 1, progress: Math.min(mastermindWins, 1), total: 1 },
    mastermind_10: { unlocked: mastermindWins >= 10, progress: Math.min(mastermindWins, 10), total: 10 },
    mastermind_50: { unlocked: mastermindWins >= 50, progress: Math.min(mastermindWins, 50), total: 50 },
    mastermind_100: { unlocked: mastermindWins >= 100, progress: Math.min(mastermindWins, 100), total: 100 },
    mastermind_all_levels: { unlocked: mastermindDifficultyCount === 4, progress: mastermindDifficultyCount, total: 4 },
    mastermind_no_hints_10: { unlocked: noTipMastermindCount >= 10, progress: Math.min(noTipMastermindCount, 10), total: 10 },
    mastermind_speed_easy: { unlocked: hasFastMastermind("easy", 60), progress: hasFastMastermind("easy", 60) ? 1 : 0, total: 1 },
    mastermind_speed_medium: { unlocked: hasFastMastermind("medium", 90), progress: hasFastMastermind("medium", 90) ? 1 : 0, total: 1 },
    mastermind_speed_hard: { unlocked: hasFastMastermind("hard", 150), progress: hasFastMastermind("hard", 150) ? 1 : 0, total: 1 },
    mastermind_speed_expert: { unlocked: hasFastMastermind("expert", 240), progress: hasFastMastermind("expert", 240) ? 1 : 0, total: 1 },
    mastermind_daily_7: { unlocked: mastermindDailyCount >= 7, progress: Math.min(mastermindDailyCount, 7), total: 7 },
    mastermind_daily_30: { unlocked: mastermindDailyCount >= 30, progress: Math.min(mastermindDailyCount, 30), total: 30 },
    mastermind_daily_100: { unlocked: mastermindDailyCount >= 100, progress: Math.min(mastermindDailyCount, 100), total: 100 },
    typing_rush_first: { unlocked: typingRushWins >= 1, progress: Math.min(typingRushWins, 1), total: 1 },
    typing_rush_10: { unlocked: typingRushWins >= 10, progress: Math.min(typingRushWins, 10), total: 10 },
    typing_rush_50: { unlocked: typingRushWins >= 50, progress: Math.min(typingRushWins, 50), total: 50 },
    typing_rush_100: { unlocked: typingRushWins >= 100, progress: Math.min(typingRushWins, 100), total: 100 },
    typing_rush_all_levels: { unlocked: typingRushDifficultyCount === 4, progress: typingRushDifficultyCount, total: 4 },
    typing_rush_no_tips_10: { unlocked: noTipTypingRushCount >= 10, progress: Math.min(noTipTypingRushCount, 10), total: 10 },
    typing_rush_accuracy_95: { unlocked: hasAccurateTypingRush, progress: hasAccurateTypingRush ? 1 : 0, total: 1 },
    typing_rush_speed_easy: { unlocked: hasFastTypingRush("easy", 70), progress: hasFastTypingRush("easy", 70) ? 1 : 0, total: 1 },
    typing_rush_speed_medium: { unlocked: hasFastTypingRush("medium", 90), progress: hasFastTypingRush("medium", 90) ? 1 : 0, total: 1 },
    typing_rush_speed_hard: { unlocked: hasFastTypingRush("hard", 130), progress: hasFastTypingRush("hard", 130) ? 1 : 0, total: 1 },
    typing_rush_speed_expert: { unlocked: hasFastTypingRush("expert", 180), progress: hasFastTypingRush("expert", 180) ? 1 : 0, total: 1 },
    typing_rush_daily_7: { unlocked: typingRushDailyCount >= 7, progress: Math.min(typingRushDailyCount, 7), total: 7 },
    typing_rush_daily_30: { unlocked: typingRushDailyCount >= 30, progress: Math.min(typingRushDailyCount, 30), total: 30 },
    typing_rush_daily_100: { unlocked: typingRushDailyCount >= 100, progress: Math.min(typingRushDailyCount, 100), total: 100 },
    shikaku_first: { unlocked: shikakuWinCount >= 1, progress: Math.min(shikakuWinCount, 1), total: 1 },
    shikaku_10: { unlocked: shikakuWinCount >= 10, progress: Math.min(shikakuWinCount, 10), total: 10 },
    shikaku_50: { unlocked: shikakuWinCount >= 50, progress: Math.min(shikakuWinCount, 50), total: 50 },
    shikaku_100: { unlocked: shikakuWinCount >= 100, progress: Math.min(shikakuWinCount, 100), total: 100 },
    shikaku_all_levels: { unlocked: shikakuDifficultyCount === 4, progress: shikakuDifficultyCount, total: 4 },
    shikaku_clean_solve: { unlocked: hasCleanShikaku, progress: hasCleanShikaku ? 1 : 0, total: 1 },
    shikaku_speed_easy: { unlocked: hasFastShikaku("easy", 60), progress: hasFastShikaku("easy", 60) ? 1 : 0, total: 1 },
    shikaku_speed_medium: { unlocked: hasFastShikaku("medium", 150), progress: hasFastShikaku("medium", 150) ? 1 : 0, total: 1 },
    shikaku_speed_expert: { unlocked: hasFastShikaku("expert", 420), progress: hasFastShikaku("expert", 420) ? 1 : 0, total: 1 },
    shikaku_daily_7: { unlocked: shikakuDailyCount >= 7, progress: Math.min(shikakuDailyCount, 7), total: 7 },
    shikaku_daily_30: { unlocked: shikakuDailyCount >= 30, progress: Math.min(shikakuDailyCount, 30), total: 30 },
    shikaku_daily_100: { unlocked: shikakuDailyCount >= 100, progress: Math.min(shikakuDailyCount, 100), total: 100 },
    ring_sort_first: { unlocked: ringSortWinCount >= 1, progress: Math.min(ringSortWinCount, 1), total: 1 },
    ring_sort_10: { unlocked: ringSortWinCount >= 10, progress: Math.min(ringSortWinCount, 10), total: 10 },
    ring_sort_50: { unlocked: ringSortWinCount >= 50, progress: Math.min(ringSortWinCount, 50), total: 50 },
    ring_sort_100: { unlocked: ringSortWinCount >= 100, progress: Math.min(ringSortWinCount, 100), total: 100 },
    ring_sort_all_levels: { unlocked: ringSortDifficultyCount === 4, progress: ringSortDifficultyCount, total: 4 },
    ring_sort_clean_solve: { unlocked: hasCleanRingSort, progress: hasCleanRingSort ? 1 : 0, total: 1 },
    ring_sort_speed_easy: { unlocked: hasFastRingSort("easy", 60), progress: hasFastRingSort("easy", 60) ? 1 : 0, total: 1 },
    ring_sort_speed_medium: { unlocked: hasFastRingSort("medium", 150), progress: hasFastRingSort("medium", 150) ? 1 : 0, total: 1 },
    ring_sort_speed_expert: { unlocked: hasFastRingSort("expert", 420), progress: hasFastRingSort("expert", 420) ? 1 : 0, total: 1 },
    ring_sort_daily_7: { unlocked: ringSortDailyCount >= 7, progress: Math.min(ringSortDailyCount, 7), total: 7 },
    ring_sort_daily_30: { unlocked: ringSortDailyCount >= 30, progress: Math.min(ringSortDailyCount, 30), total: 30 },
    ring_sort_daily_100: { unlocked: ringSortDailyCount >= 100, progress: Math.min(ringSortDailyCount, 100), total: 100 },
    bolt_sort_first: { unlocked: boltSortWinCount >= 1, progress: Math.min(boltSortWinCount, 1), total: 1 },
    bolt_sort_10: { unlocked: boltSortWinCount >= 10, progress: Math.min(boltSortWinCount, 10), total: 10 },
    bolt_sort_50: { unlocked: boltSortWinCount >= 50, progress: Math.min(boltSortWinCount, 50), total: 50 },
    bolt_sort_100: { unlocked: boltSortWinCount >= 100, progress: Math.min(boltSortWinCount, 100), total: 100 },
    bolt_sort_all_levels: { unlocked: boltSortDifficultyCount === 4, progress: boltSortDifficultyCount, total: 4 },
    bolt_sort_clean_solve: { unlocked: hasCleanBoltSort, progress: hasCleanBoltSort ? 1 : 0, total: 1 },
    bolt_sort_speed_easy: { unlocked: hasFastBoltSort("easy", 60), progress: hasFastBoltSort("easy", 60) ? 1 : 0, total: 1 },
    bolt_sort_speed_medium: { unlocked: hasFastBoltSort("medium", 150), progress: hasFastBoltSort("medium", 150) ? 1 : 0, total: 1 },
    bolt_sort_speed_expert: { unlocked: hasFastBoltSort("expert", 420), progress: hasFastBoltSort("expert", 420) ? 1 : 0, total: 1 },
    bolt_sort_daily_7: { unlocked: boltSortDailyCount >= 7, progress: Math.min(boltSortDailyCount, 7), total: 7 },
    bolt_sort_daily_30: { unlocked: boltSortDailyCount >= 30, progress: Math.min(boltSortDailyCount, 30), total: 30 },
    bolt_sort_daily_100: { unlocked: boltSortDailyCount >= 100, progress: Math.min(boltSortDailyCount, 100), total: 100 },
    traffic_jam_first: { unlocked: trafficJamWinCount >= 1, progress: Math.min(trafficJamWinCount, 1), total: 1 },
    traffic_jam_10: { unlocked: trafficJamWinCount >= 10, progress: Math.min(trafficJamWinCount, 10), total: 10 },
    traffic_jam_50: { unlocked: trafficJamWinCount >= 50, progress: Math.min(trafficJamWinCount, 50), total: 50 },
    traffic_jam_100: { unlocked: trafficJamWinCount >= 100, progress: Math.min(trafficJamWinCount, 100), total: 100 },
    traffic_jam_all_levels: { unlocked: trafficJamDifficultyCount === 4, progress: trafficJamDifficultyCount, total: 4 },
    traffic_jam_clean_solve: { unlocked: hasCleanTrafficJam, progress: hasCleanTrafficJam ? 1 : 0, total: 1 },
    traffic_jam_speed_easy: { unlocked: hasFastTrafficJam("easy", 60), progress: hasFastTrafficJam("easy", 60) ? 1 : 0, total: 1 },
    traffic_jam_speed_medium: { unlocked: hasFastTrafficJam("medium", 150), progress: hasFastTrafficJam("medium", 150) ? 1 : 0, total: 1 },
    traffic_jam_speed_expert: { unlocked: hasFastTrafficJam("expert", 420), progress: hasFastTrafficJam("expert", 420) ? 1 : 0, total: 1 },
    traffic_jam_daily_7: { unlocked: trafficJamDailyCount >= 7, progress: Math.min(trafficJamDailyCount, 7), total: 7 },
    traffic_jam_daily_30: { unlocked: trafficJamDailyCount >= 30, progress: Math.min(trafficJamDailyCount, 30), total: 30 },
    traffic_jam_daily_100: { unlocked: trafficJamDailyCount >= 100, progress: Math.min(trafficJamDailyCount, 100), total: 100 },
    parking_lot_first: { unlocked: parkingLotWinCount >= 1, progress: Math.min(parkingLotWinCount, 1), total: 1 },
    parking_lot_10: { unlocked: parkingLotWinCount >= 10, progress: Math.min(parkingLotWinCount, 10), total: 10 },
    parking_lot_50: { unlocked: parkingLotWinCount >= 50, progress: Math.min(parkingLotWinCount, 50), total: 50 },
    parking_lot_100: { unlocked: parkingLotWinCount >= 100, progress: Math.min(parkingLotWinCount, 100), total: 100 },
    parking_lot_all_levels: { unlocked: parkingLotDifficultyCount === 4, progress: parkingLotDifficultyCount, total: 4 },
    parking_lot_clean_solve: { unlocked: hasCleanParkingLot, progress: hasCleanParkingLot ? 1 : 0, total: 1 },
    parking_lot_speed_easy: { unlocked: hasFastParkingLot("easy", 60), progress: hasFastParkingLot("easy", 60) ? 1 : 0, total: 1 },
    parking_lot_speed_medium: { unlocked: hasFastParkingLot("medium", 150), progress: hasFastParkingLot("medium", 150) ? 1 : 0, total: 1 },
    parking_lot_speed_expert: { unlocked: hasFastParkingLot("expert", 420), progress: hasFastParkingLot("expert", 420) ? 1 : 0, total: 1 },
    parking_lot_daily_7: { unlocked: parkingLotDailyCount >= 7, progress: Math.min(parkingLotDailyCount, 7), total: 7 },
    parking_lot_daily_30: { unlocked: parkingLotDailyCount >= 30, progress: Math.min(parkingLotDailyCount, 30), total: 30 },
    parking_lot_daily_100: { unlocked: parkingLotDailyCount >= 100, progress: Math.min(parkingLotDailyCount, 100), total: 100 },
    animal_escape_first: { unlocked: animalEscapeWinCount >= 1, progress: Math.min(animalEscapeWinCount, 1), total: 1 },
    animal_escape_10: { unlocked: animalEscapeWinCount >= 10, progress: Math.min(animalEscapeWinCount, 10), total: 10 },
    animal_escape_50: { unlocked: animalEscapeWinCount >= 50, progress: Math.min(animalEscapeWinCount, 50), total: 50 },
    animal_escape_100: { unlocked: animalEscapeWinCount >= 100, progress: Math.min(animalEscapeWinCount, 100), total: 100 },
    animal_escape_all_levels: { unlocked: animalEscapeDifficultyCount === 4, progress: animalEscapeDifficultyCount, total: 4 },
    animal_escape_clean_solve: { unlocked: hasCleanAnimalEscape, progress: hasCleanAnimalEscape ? 1 : 0, total: 1 },
    animal_escape_speed_easy: { unlocked: hasFastAnimalEscape("easy", 60), progress: hasFastAnimalEscape("easy", 60) ? 1 : 0, total: 1 },
    animal_escape_speed_medium: { unlocked: hasFastAnimalEscape("medium", 150), progress: hasFastAnimalEscape("medium", 150) ? 1 : 0, total: 1 },
    animal_escape_speed_expert: { unlocked: hasFastAnimalEscape("expert", 420), progress: hasFastAnimalEscape("expert", 420) ? 1 : 0, total: 1 },
    animal_escape_daily_7: { unlocked: animalEscapeDailyCount >= 7, progress: Math.min(animalEscapeDailyCount, 7), total: 7 },
    animal_escape_daily_30: { unlocked: animalEscapeDailyCount >= 30, progress: Math.min(animalEscapeDailyCount, 30), total: 30 },
    animal_escape_daily_100: { unlocked: animalEscapeDailyCount >= 100, progress: Math.min(animalEscapeDailyCount, 100), total: 100 },

    // ── Odd Images ──────────────────────────────────────────────────────────
    // `won === 1 || xpEarned > 0` keeps pre-`won`-column completions (all of
    // which were finished runs) while excluding runs ended early.
    ...getOddImageAchievementProgress(completedOddImages.filter((game) => game.won === 1 || (game.xpEarned ?? 0) > 0)),

    // ── Memory Order ────────────────────────────────────────────────────────
    ...getMemoryOrderAchievementProgress(completedMemoryOrder.filter((game) => game.won === 1 || (game.xpEarned ?? 0) > 0)),

    // ── Mahjong ─────────────────────────────────────────────────────────────
    ...getMahjongAchievementProgress(completedMahjong.filter((game) => game.won === 1 || (game.xpEarned ?? 0) > 0)),

    // ── Quiz games: Science / Maths / GK each have their own set ────────────
    ...quizAchievements,
  });
});

export default router;
