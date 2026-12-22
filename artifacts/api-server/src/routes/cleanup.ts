import { Router, type IRouter } from "express";
import { and, eq, inArray, lt } from "drizzle-orm";
import { getTableName } from "drizzle-orm";
import {
  db,
  sudokuGamesTable,
  animalEscapeGamesTable,
  aptitudeGamesTable,
  ballSortGamesTable,
  ballRollGamesTable,
  boltSortGamesTable,
  boxPushGamesTable,
  colorLoopsGamesTable,
  colorFillGamesTable,
  colorBallsGamesTable, tensGamesTable, crosswordGamesTable, numberSearchGamesTable, numberPathGamesTable, colorConnectGamesTable, mastermindGamesTable, typingRushGamesTable, typingRushChallengesTable,
  shikakuGamesTable,
  freecellGamesTable,
  pyramidGamesTable,
  tripeaksGamesTable,
  crescentGamesTable,
  game2048GamesTable,
  jigsawGamesTable,
  jumbleGamesTable,
  lightConnectGamesTable,
  liquidTubeGamesTable,
  mahjongGamesTable,
  mathsOperatorGamesTable,
  memoryGamesTable,
  memoryOrderGamesTable,
  minesweeperGamesTable,
  nonogramGamesTable,
  findNumberGamesTable,
  numberSumsGamesTable,
  oddImageGamesTable,
  pipeConnectGamesTable,
  quizGamesTable,
  ringSortGamesTable,
  rubiksGamesTable,
  slidePuzzleGamesTable,
  snakeGamesTable,
  solitaireGamesTable,
  spiderGamesTable,
  trafficJamGamesTable,
  parkingLotGamesTable,
  wordSearchGamesTable,
  challengesTable,
  animalEscapeChallengesTable,
  aptitudeChallengesTable,
  ballSortChallengesTable,
  ballRollChallengesTable,
  boltSortChallengesTable,
  boxPushChallengesTable,
  colorLoopsChallengesTable,
  colorFillChallengesTable,
  colorBallsChallengesTable, tensChallengesTable, crosswordChallengesTable, numberSearchChallengesTable, numberPathChallengesTable, colorConnectChallengesTable, mastermindChallengesTable,
  shikakuChallengesTable,
  jigsawChallengesTable,
  jumbleChallengesTable,
  lightConnectChallengesTable,
  liquidTubeChallengesTable,
  mahjongChallengesTable,
  mathsOperatorChallengesTable,
  memoryOrderChallengesTable,
  minesweeperChallengesTable,
  nonogramChallengesTable,
  findNumberChallengesTable,
  numberSumsChallengesTable,
  oddImageChallengesTable,
  pipeConnectChallengesTable,
  quizChallengesTable,
  ringSortChallengesTable,
  rubiksChallengesTable,
  slidePuzzleChallengesTable,
  snakeChallengesTable,
  freecellChallengesTable,
  pyramidChallengesTable,
  tripeaksChallengesTable,
  crescentChallengesTable,
  solitaireChallengesTable,
  spiderChallengesTable,
  trafficJamChallengesTable,
  parkingLotChallengesTable,
  wordSearchChallengesTable,
  memoryDuelsTable,
} from "@workspace/db";

const router: IRouter = Router();

const GAME_TABLES = [
  sudokuGamesTable, animalEscapeGamesTable, aptitudeGamesTable, ballSortGamesTable, ballRollGamesTable, boltSortGamesTable,
  boxPushGamesTable, colorLoopsGamesTable, colorFillGamesTable, colorBallsGamesTable, tensGamesTable, crosswordGamesTable, numberSearchGamesTable, numberPathGamesTable, colorConnectGamesTable, mastermindGamesTable, typingRushGamesTable, shikakuGamesTable, game2048GamesTable, jigsawGamesTable,
  jumbleGamesTable, lightConnectGamesTable, liquidTubeGamesTable, mahjongGamesTable,
  mathsOperatorGamesTable, memoryGamesTable, memoryOrderGamesTable, minesweeperGamesTable,
  nonogramGamesTable, findNumberGamesTable, numberSumsGamesTable, oddImageGamesTable, pipeConnectGamesTable, quizGamesTable, ringSortGamesTable,
  rubiksGamesTable, slidePuzzleGamesTable, snakeGamesTable, solitaireGamesTable, spiderGamesTable, freecellGamesTable, pyramidGamesTable, tripeaksGamesTable, crescentGamesTable, trafficJamGamesTable, parkingLotGamesTable,
  wordSearchGamesTable,
] as const;

const CHALLENGE_TABLES = [
  challengesTable, animalEscapeChallengesTable, aptitudeChallengesTable,
  ballSortChallengesTable, ballRollChallengesTable, boltSortChallengesTable, boxPushChallengesTable, colorLoopsChallengesTable, colorFillChallengesTable, colorBallsChallengesTable, tensChallengesTable, crosswordChallengesTable, numberSearchChallengesTable, numberPathChallengesTable, colorConnectChallengesTable, mastermindChallengesTable, shikakuChallengesTable,
  jigsawChallengesTable, jumbleChallengesTable, lightConnectChallengesTable,
  liquidTubeChallengesTable, mahjongChallengesTable, mathsOperatorChallengesTable,
  memoryOrderChallengesTable, minesweeperChallengesTable, nonogramChallengesTable, findNumberChallengesTable, numberSumsChallengesTable, oddImageChallengesTable,
  pipeConnectChallengesTable, quizChallengesTable, ringSortChallengesTable,
  rubiksChallengesTable, slidePuzzleChallengesTable, snakeChallengesTable,
  solitaireChallengesTable, spiderChallengesTable, freecellChallengesTable, pyramidChallengesTable, tripeaksChallengesTable, crescentChallengesTable, trafficJamChallengesTable, parkingLotChallengesTable, wordSearchChallengesTable, memoryDuelsTable,
] as const;

const ACTIVE_GAME_MAX_AGE_DAYS = 7;
const EXPIRED_CHALLENGE_GRACE_HOURS = 24;
const DEAD_CHALLENGE_STATUSES = ["pending", "accepted", "active", "expired"] as const;

// POST /api/admin/cleanup — deletes stale rows to keep the free-tier DB small.
// Guarded by the CLEANUP_SECRET env var; disabled entirely when unset.
router.post("/admin/cleanup", async (req, res): Promise<void> => {
  const secret = process.env.CLEANUP_SECRET;
  if (!secret) { res.status(404).json({ error: "Not found" }); return; }
  if (req.get("x-cleanup-secret") !== secret) { res.status(403).json({ error: "Forbidden" }); return; }

  const gameCutoff = new Date(Date.now() - ACTIVE_GAME_MAX_AGE_DAYS * 86400000);
  const challengeCutoff = new Date(Date.now() - EXPIRED_CHALLENGE_GRACE_HOURS * 3600000);

  const gamesDeleted: Record<string, number> = {};
  const challengesDeleted: Record<string, number> = {};
  const errors: string[] = [];

  // Challenges first: a pending challenge can reference an active game row,
  // and deleting the game first would hit FK constraints.
  for (const table of CHALLENGE_TABLES) {
    const name = getTableName(table);
    try {
      const deleted = await db.delete(table)
        .where(and(lt(table.expiresAt, challengeCutoff), inArray(table.status, [...DEAD_CHALLENGE_STATUSES])))
        .returning({ id: table.id });
      if (deleted.length) challengesDeleted[name] = deleted.length;
    } catch (err) {
      errors.push(`${name}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  for (const table of GAME_TABLES) {
    const name = getTableName(table);
    try {
      const deleted = await db.delete(table)
        .where(and(eq(table.status, "active"), lt(table.createdAt, gameCutoff)))
        .returning({ id: table.id });
      if (deleted.length) gamesDeleted[name] = deleted.length;
    } catch (err) {
      errors.push(`${name}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  res.json({ ok: true, gamesDeleted, challengesDeleted, errors });
});

export default router;
