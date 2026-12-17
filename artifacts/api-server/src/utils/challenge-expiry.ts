import {
  challengesTable,
  memoryDuelsTable,
  jigsawChallengesTable,
  snakeChallengesTable,
  aptitudeChallengesTable,
  jumbleChallengesTable,
  mathsOperatorChallengesTable,
  trafficJamChallengesTable,
  parkingLotChallengesTable,
  animalEscapeChallengesTable,
  minesweeperChallengesTable,
  wordSearchChallengesTable,
  slidePuzzleChallengesTable,
  freecellChallengesTable,
  pyramidChallengesTable,
  tripeaksChallengesTable,
  crescentChallengesTable,
  solitaireChallengesTable,
  spiderChallengesTable,
  mahjongChallengesTable,
  memoryOrderChallengesTable,
  numberSumsChallengesTable,
  nonogramChallengesTable,
  findNumberChallengesTable,
  oddImageChallengesTable,
  boltSortChallengesTable,
  boxPushChallengesTable,
  colorLoopsChallengesTable,
  colorFillChallengesTable,
  colorBallsChallengesTable, tensChallengesTable, crosswordChallengesTable, numberSearchChallengesTable,
  numberPathChallengesTable,
  colorConnectChallengesTable,
  mastermindChallengesTable,
  typingRushChallengesTable,
  shikakuChallengesTable,
  lightConnectChallengesTable,
  liquidTubeChallengesTable,
  ballSortChallengesTable,
  pipeConnectChallengesTable,
  ballRollChallengesTable,
  ringSortChallengesTable,
  game2048ChallengesTable,
  quizChallengesTable,
  rubiksChallengesTable,
} from "@workspace/db";
import { expireChallengeIfDue, expireChallengesForProfile } from "./challenge-lifecycle";

// Maps invite `type` slugs to their challenge tables. Slugs match the API
// route prefixes (e.g. "odd-image" for /odd-image-challenges).
export const CHALLENGE_TABLES = {
  sudoku: challengesTable,
  memory: memoryDuelsTable,
  jigsaw: jigsawChallengesTable,
  snake: snakeChallengesTable,
  aptitude: aptitudeChallengesTable,
  jumble: jumbleChallengesTable,
  "maths-operator": mathsOperatorChallengesTable,
  "traffic-jam": trafficJamChallengesTable,
  "parking-lot": parkingLotChallengesTable,
  "animal-escape": animalEscapeChallengesTable,
  minesweeper: minesweeperChallengesTable,
  "word-search": wordSearchChallengesTable,
  "slide-puzzle": slidePuzzleChallengesTable,
  mahjong: mahjongChallengesTable,
  "memory-order": memoryOrderChallengesTable,
  "odd-image": oddImageChallengesTable,
  "bolt-sort": boltSortChallengesTable,
  "box-push": boxPushChallengesTable,
  "color-loops": colorLoopsChallengesTable,
  "color-fill": colorFillChallengesTable,
  "color-balls": colorBallsChallengesTable,
  "tens": tensChallengesTable,
  "crossword": crosswordChallengesTable,
  "number-search": numberSearchChallengesTable,
  "number-path": numberPathChallengesTable,
  "color-connect": colorConnectChallengesTable,
  mastermind: mastermindChallengesTable,
  "typing-rush": typingRushChallengesTable,
  "shikaku": shikakuChallengesTable,
  "light-connect": lightConnectChallengesTable,
  "liquid-tube": liquidTubeChallengesTable,
  "ball-sort": ballSortChallengesTable,
  "number-sums": numberSumsChallengesTable,
  "nonogram": nonogramChallengesTable,
  "find-number": findNumberChallengesTable,
  solitaire: solitaireChallengesTable,
  spider: spiderChallengesTable,
  freecell: freecellChallengesTable,
  pyramid: pyramidChallengesTable,
  tripeaks: tripeaksChallengesTable,
  crescent: crescentChallengesTable,
  "pipe-connect": pipeConnectChallengesTable,
  "ball-roll": ballRollChallengesTable,
  "ring-sort": ringSortChallengesTable,
  "game-2048": game2048ChallengesTable,
  quiz: quizChallengesTable,
  rubiks: rubiksChallengesTable,
} as const;

export type ChallengeInviteType = keyof typeof CHALLENGE_TABLES;

type ChallengeInvitation = {
  type: ChallengeInviteType;
  record: { id: number; status: string; challengerId: number; challengedId: number | null; createdAt: Date; expiresAt: Date | null };
};

export async function expireInvitationIfDue(
  invitation: ChallengeInvitation,
  now = new Date(),
): Promise<boolean> {
  const table = CHALLENGE_TABLES[invitation.type];
  return expireChallengeIfDue(table, invitation.record, now);
}

export async function expirePendingInvitationsForProfile(profileId: number, now = new Date()) {
  const entries = await Promise.all(
    Object.values(CHALLENGE_TABLES).map((table) => expireChallengesForProfile(table, profileId, now)),
  );

  return entries.reduce((acc, count) => acc + count, 0);
}
