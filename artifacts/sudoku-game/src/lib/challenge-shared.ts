import type {
  WordSearchDifficulty,
  WordSearchTheme,
} from "@/lib/word-search";
import type { MinesweeperDifficulty } from "@/lib/minesweeper";
import type { SlidePuzzleDifficulty, SlidePuzzleTileStyle } from "@/lib/slide-puzzle";
import type { Game2048Difficulty } from "@/lib/game-2048";
import type { JumbleDifficulty } from "@/lib/jumble-words";
import type { SnakeDifficulty } from "@/lib/snake";
import type { PipeConnectDifficulty } from "@/lib/pipe-connect";
import type { BallRollDifficulty } from "@/lib/ball-roll";
import type { MazeDifficulty } from "@/lib/maze";
import type { MathsOperatorDifficulty } from "@/lib/maths-operator";
import type { LightConnectDifficulty } from "@/lib/light-connect";
import type { AptitudeDifficulty } from "@/lib/aptitude";
import type { BoxPushDifficulty } from "@/lib/box-push";
import type { LiquidTubeDifficulty } from "@/lib/liquid-tube";
import type { BallSortDifficulty } from "@/lib/ball-sort";
import type { NumberSumsDifficulty } from "@/lib/number-sums";
import type { NonogramDifficulty } from "@/lib/nonogram";
import type { FindNumberDifficulty } from "@/lib/find-number";
import type { SolitaireDifficulty } from "@/lib/solitaire";
import type { SpiderDifficulty } from "@/lib/spider";
import type { FreecellDifficulty } from "@/lib/freecell";
import type { PyramidDifficulty } from "@/lib/pyramid";
import type { TripeaksDifficulty } from "@/lib/tripeaks";
import type { CrescentDifficulty } from "@/lib/crescent";
import type { ColorLoopsDifficulty } from "@/lib/color-loops";
import type { ColorFillDifficulty } from "@/lib/color-fill";
import type { ColorBallsDifficulty } from "@/lib/color-balls";
import type { TensDifficulty } from "@/lib/tens";
import type { CrosswordDifficulty } from "@/lib/crossword";
import type { NumberSearchDifficulty } from "@/lib/number-search";
import type { NumberPathDifficulty } from "@/lib/number-path";
import type { ColorConnectDifficulty } from "@/lib/color-connect";
import type { MastermindDifficulty } from "@/lib/mastermind";
import type { TypingRushDifficulty } from "@/lib/typing-rush";
import type { ShikakuDifficulty } from "@/lib/shikaku";
import type { RingSortDifficulty } from "@/lib/ring-sort";
import type { BoltSortDifficulty } from "@/lib/bolt-sort";
import type { TrafficJamDifficulty } from "@/lib/traffic-jam";
import type { ParkingLotDifficulty } from "@/lib/parking-lot";
import type { AnimalEscapeDifficulty } from "@/lib/animal-escape";
import type { OddImageLevel } from "@/lib/odd-images";
import type { MemoryOrderLevel } from "@/lib/memory-order";
import type { MahjongLevel } from "@/lib/mahjong";
import type { RubiksPuzzle } from "@/lib/rubiks";
import type { QuizGameId, QuizLevel, QuizSubject } from "@/lib/quiz";
import { QUIZ_SUBJECTS, quizSubjectForGameId } from "@/lib/quiz";

// Shared challenge types, presets, and option lists used by the Challenges
// page and the reusable NewChallengeDialog component.

// ─── Types ────────────────────────────────────────────────────────────────────

export type Difficulty = "easy" | "medium" | "hard" | "expert";
export type SudokuGridSize = 3 | 4 | 6 | 9 | 16;
export type MemoryGridSize = 2 | 4 | 6 | 8;
export type JigsawGridSize = 2 | 3 | 4 | 5;
export type JigsawLevel = 1 | 2 | 3;
export type ChallengeStatus = "pending" | "accepted" | "declined" | "completed" | "expired";
export type GameType = "sudoku" | "memory" | "jigsaw" | "word-search" | "minesweeper" | "slide-puzzle" | "game-2048" | "jumble" | "snake" | "pipe-connect" | "ball-roll" | "maze" | "maths-operator" | "light-connect" | "aptitude" | "box-push" | "liquid-tube" | "ball-sort" | "number-sums" | "nonogram" | "find-number" | "solitaire" | "spider" | "freecell" | "pyramid" | "tripeaks" | "crescent" | "color-loops" | "color-fill" | "color-balls" | "tens" | "shikaku" | "crossword" | "number-search" | "number-path" | "color-connect" | "mastermind" | "typing-rush" | "ring-sort" | "bolt-sort" | "traffic-jam" | "parking-lot" | "animal-escape" | "odd-images" | "memory-order" | "mahjong" | "rubiks" | QuizGameId;
export type ChallengeTab = "recent" | GameType;

export interface ChallengeDetail {
  id: number;
  challengerId: number;
  challengedId: number;
  puzzleId: number;
  status: ChallengeStatus;
  challengerGameId: number | null;
  challengedGameId: number | null;
  winnerId: number | null;
  challengerUsername: string;
  challengedUsername: string;
  challengerAvatar: string | null;
  challengedAvatar: string | null;
  challengerXp: number;
  challengedXp: number;
  challengerPoints: number | null;
  challengedPoints: number | null;
  difficulty: Difficulty;
  gridSize: number;
  shareToken: string | null;
  createdAt: string;
}

export interface MemoryDuelDetail {
  id: number;
  gameType: "memory";
  challengerId: number;
  challengedId: number;
  gridSize: number;
  status: ChallengeStatus;
  challengerGameId: number | null;
  challengedGameId: number | null;
  winnerId: number | null;
  challengerUsername: string;
  challengedUsername: string;
  challengerAvatar: string | null;
  challengedAvatar: string | null;
  challengerXp: number;
  challengedXp: number;
  challengerPoints: number | null;
  challengedPoints: number | null;
  shareToken: string | null;
  createdAt: string;
}

export interface JigsawChallengeDetail {
  id: number;
  gameType: "jigsaw";
  challengerId: number;
  challengedId: number | null;
  gridSize: JigsawGridSize;
  level: JigsawLevel;
  imageKey: number;
  status: ChallengeStatus;
  challengerGameId: number | null;
  challengedGameId: number | null;
  winnerId: number | null;
  challengerUsername: string;
  challengedUsername: string | null;
  challengerAvatar: string | null;
  challengedAvatar: string | null;
  challengerXp: number;
  challengedXp: number;
  challengerPoints: number | null;
  challengedPoints: number | null;
  shareToken: string | null;
  createdAt: string;
}

export interface WordSearchChallengeDetail {
  id: number; challengerId: number; challengedId: number; difficulty: WordSearchDifficulty; theme: WordSearchTheme; seed: number;
  status: ChallengeStatus; challengerGameId: number | null; challengedGameId: number | null; winnerId: number | null;
  challengerUsername: string; challengedUsername: string; challengerAvatar: string | null; challengedAvatar: string | null;
  challengerXp: number; challengedXp: number; challengerPoints: number | null; challengedPoints: number | null; createdAt: string; gameId?: number;
}

export interface MinesweeperChallengeDetail {
  id: number; challengerId: number; challengedId: number; difficulty: MinesweeperDifficulty; seed: number;
  status: ChallengeStatus; challengerGameId: number | null; challengedGameId: number | null; winnerId: number | null;
  challengerUsername: string; challengedUsername: string; challengerAvatar: string | null; challengedAvatar: string | null;
  challengerXp: number; challengedXp: number; challengerPoints: number | null; challengedPoints: number | null; createdAt: string; gameId?: number;
}

export interface SlidePuzzleChallengeDetail {
  id: number; challengerId: number; challengedId: number; difficulty: SlidePuzzleDifficulty;
  tileStyle: SlidePuzzleTileStyle; themeId: string | null; seed: number;
  status: ChallengeStatus; challengerGameId: number | null; challengedGameId: number | null; winnerId: number | null;
  challengerUsername: string; challengedUsername: string; challengerAvatar: string | null; challengedAvatar: string | null;
  challengerXp: number; challengedXp: number; challengerPoints: number | null; challengedPoints: number | null;
  challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null;
  createdAt: string; gameId?: number;
}

export interface Game2048ChallengeDetail {
  id: number; challengerId: number; challengedId: number; difficulty: Game2048Difficulty; size: number; seed: number;
  status: ChallengeStatus; challengerGameId: number | null; challengedGameId: number | null; winnerId: number | null;
  challengerUsername: string; challengedUsername: string; challengerAvatar: string | null; challengedAvatar: string | null;
  challengerXp: number; challengedXp: number; challengerPoints: number | null; challengedPoints: number | null;
  challengerScore: number | null; challengedScore: number | null;
  challengerMaxTile: number | null; challengedMaxTile: number | null;
  challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null;
  createdAt: string; gameId?: number;
}

export interface JumbleChallengeDetail {
  id: number; challengerId: number; challengedId: number; difficulty: JumbleDifficulty; questions: number; seed: number;
  status: ChallengeStatus; challengerGameId: number | null; challengedGameId: number | null; winnerId: number | null;
  challengerUsername: string; challengedUsername: string; challengerAvatar: string | null; challengedAvatar: string | null;
  challengerXp: number; challengedXp: number; challengerPoints: number | null; challengedPoints: number | null;
  challengerScore: number | null; challengedScore: number | null;
  challengerCorrect: number | null; challengedCorrect: number | null;
  challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null;
  createdAt: string; expiresAt?: string; gameId?: number;
}

export interface SnakeChallengeDetail {
  id: number; challengerId: number; challengedId: number; difficulty: SnakeDifficulty; seed: number;
  status: ChallengeStatus; challengerGameId: number | null; challengedGameId: number | null; winnerId: number | null;
  challengerUsername: string; challengedUsername: string; challengerAvatar: string | null; challengedAvatar: string | null;
  challengerXp: number; challengedXp: number; challengerPoints: number | null; challengedPoints: number | null;
  challengerScore: number | null; challengedScore: number | null;
  challengerFoodEaten: number | null; challengedFoodEaten: number | null;
  challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null;
  createdAt: string; expiresAt?: string; gameId?: number;
}

export interface PipeConnectChallengeDetail {
  id: number; challengerId: number; challengedId: number; difficulty: PipeConnectDifficulty; seed: number;
  status: ChallengeStatus; challengerGameId: number | null; challengedGameId: number | null; winnerId: number | null;
  challengerUsername: string; challengedUsername: string; challengerAvatar: string | null; challengedAvatar: string | null;
  challengerXp: number; challengedXp: number; challengerPoints: number | null; challengedPoints: number | null;
  challengerScore: number | null; challengedScore: number | null;
  challengerMoves: number | null; challengedMoves: number | null;
  challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null;
  createdAt: string; expiresAt?: string; gameId?: number;
}

export interface BallRollChallengeDetail {
  id: number; challengerId: number; challengedId: number | null; difficulty: BallRollDifficulty; seed: number;
  status: ChallengeStatus; challengerGameId: number | null; challengedGameId: number | null; winnerId: number | null;
  challengerUsername: string; challengedUsername: string; challengerAvatar: string | null; challengedAvatar: string | null;
  challengerXp: number; challengedXp: number; challengerPoints: number | null; challengedPoints: number | null;
  challengerScore: number | null; challengedScore: number | null;
  challengerMoves: number | null; challengedMoves: number | null;
  challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null;
  createdAt: string; expiresAt?: string; gameId?: number;
}

export interface MazeChallengeDetail {
  id: number; challengerId: number; challengedId: number | null; difficulty: MazeDifficulty; size: number; seed: number;
  status: ChallengeStatus; challengerGameId: number | null; challengedGameId: number | null; winnerId: number | null;
  challengerUsername: string; challengedUsername: string; challengerAvatar: string | null; challengedAvatar: string | null;
  challengerXp: number; challengedXp: number; challengerPoints: number | null; challengedPoints: number | null;
  challengerScore: number | null; challengedScore: number | null;
  challengerMoves: number | null; challengedMoves: number | null;
  challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null;
  createdAt: string; expiresAt?: string; gameId?: number;
}

export interface BoxPushChallengeDetail {
  id: number; challengerId: number; challengedId: number; difficulty: BoxPushDifficulty; seed: number;
  status: ChallengeStatus; challengerGameId: number | null; challengedGameId: number | null; winnerId: number | null;
  challengerUsername: string; challengedUsername: string; challengerAvatar: string | null; challengedAvatar: string | null;
  challengerXp: number; challengedXp: number; challengerPoints: number | null; challengedPoints: number | null;
  challengerScore: number | null; challengedScore: number | null;
  challengerMoves: number | null; challengedMoves: number | null;
  challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null;
  createdAt: string; expiresAt?: string; gameId?: number;
}

export interface LiquidTubeChallengeDetail {
  id: number; challengerId: number; challengedId: number; difficulty: LiquidTubeDifficulty; seed: number;
  status: ChallengeStatus; challengerGameId: number | null; challengedGameId: number | null; winnerId: number | null;
  challengerUsername: string; challengedUsername: string; challengerAvatar: string | null; challengedAvatar: string | null;
  challengerXp: number; challengedXp: number; challengerPoints: number | null; challengedPoints: number | null;
  challengerScore: number | null; challengedScore: number | null;
  challengerMoves: number | null; challengedMoves: number | null;
  challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null;
  createdAt: string; expiresAt?: string; gameId?: number;
}

export interface BallSortChallengeDetail {
  id: number; challengerId: number; challengedId: number; difficulty: BallSortDifficulty; seed: number;
  status: ChallengeStatus; challengerGameId: number | null; challengedGameId: number | null; winnerId: number | null;
  challengerUsername: string; challengedUsername: string; challengerAvatar: string | null; challengedAvatar: string | null;
  challengerXp: number; challengedXp: number; challengerPoints: number | null; challengedPoints: number | null;
  challengerScore: number | null; challengedScore: number | null;
  challengerMoves: number | null; challengedMoves: number | null;
  challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null;
  createdAt: string; expiresAt?: string; gameId?: number;
}

export interface NumberSumsChallengeDetail {
  id: number; challengerId: number; challengedId: number; difficulty: NumberSumsDifficulty; seed: number;
  status: ChallengeStatus; challengerGameId: number | null; challengedGameId: number | null; winnerId: number | null;
  challengerUsername: string; challengedUsername: string; challengerAvatar: string | null; challengedAvatar: string | null;
  challengerXp: number; challengedXp: number; challengerPoints: number | null; challengedPoints: number | null;
  challengerScore: number | null; challengedScore: number | null;
  challengerMoves: number | null; challengedMoves: number | null;
  challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null;
  createdAt: string; expiresAt?: string; gameId?: number;
}

export interface NonogramChallengeDetail {
  id: number; challengerId: number; challengedId: number; difficulty: NonogramDifficulty; seed: number;
  status: ChallengeStatus; challengerGameId: number | null; challengedGameId: number | null; winnerId: number | null;
  challengerUsername: string; challengedUsername: string; challengerAvatar: string | null; challengedAvatar: string | null;
  challengerXp: number; challengedXp: number; challengerPoints: number | null; challengedPoints: number | null;
  challengerScore: number | null; challengedScore: number | null;
  challengerMoves: number | null; challengedMoves: number | null;
  challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null;
  createdAt: string; expiresAt?: string; gameId?: number;
}

export interface FindNumberChallengeDetail {
  id: number; challengerId: number; challengedId: number; difficulty: FindNumberDifficulty; seed: number;
  status: ChallengeStatus; challengerGameId: number | null; challengedGameId: number | null; winnerId: number | null;
  challengerUsername: string; challengedUsername: string; challengerAvatar: string | null; challengedAvatar: string | null;
  challengerXp: number; challengedXp: number; challengerPoints: number | null; challengedPoints: number | null;
  challengerScore: number | null; challengedScore: number | null;
  challengerMoves: number | null; challengedMoves: number | null;
  challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null;
  createdAt: string; expiresAt?: string; gameId?: number;
}

export interface SpiderChallengeDetail {
  id: number; challengerId: number; challengedId: number; difficulty: SpiderDifficulty; seed: number;
  status: ChallengeStatus; challengerGameId: number | null; challengedGameId: number | null; winnerId: number | null;
  challengerUsername: string; challengedUsername: string; challengerAvatar: string | null; challengedAvatar: string | null;
  challengerXp: number; challengedXp: number; challengerPoints: number | null; challengedPoints: number | null;
  challengerScore: number | null; challengedScore: number | null;
  challengerMoves: number | null; challengedMoves: number | null;
  challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null;
  createdAt: string; expiresAt?: string; gameId?: number;
}

export interface PyramidChallengeDetail {
  id: number; challengerId: number; challengedId: number; difficulty: PyramidDifficulty; seed: number;
  status: ChallengeStatus; challengerGameId: number | null; challengedGameId: number | null; winnerId: number | null;
  challengerUsername: string; challengedUsername: string; challengerAvatar: string | null; challengedAvatar: string | null;
  challengerXp: number; challengedXp: number; challengerPoints: number | null; challengedPoints: number | null;
  challengerScore: number | null; challengedScore: number | null;
  challengerMoves: number | null; challengedMoves: number | null;
  challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null;
  createdAt: string; expiresAt?: string; gameId?: number;
}

export interface TripeaksChallengeDetail {
  id: number; challengerId: number; challengedId: number; difficulty: TripeaksDifficulty; seed: number;
  status: ChallengeStatus; challengerGameId: number | null; challengedGameId: number | null; winnerId: number | null;
  challengerUsername: string; challengedUsername: string; challengerAvatar: string | null; challengedAvatar: string | null;
  challengerXp: number; challengedXp: number; challengerPoints: number | null; challengedPoints: number | null;
  challengerScore: number | null; challengedScore: number | null;
  challengerMoves: number | null; challengedMoves: number | null;
  challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null;
  createdAt: string; expiresAt?: string; gameId?: number;
}

export interface CrescentChallengeDetail {
  id: number; challengerId: number; challengedId: number; difficulty: CrescentDifficulty; seed: number;
  status: ChallengeStatus; challengerGameId: number | null; challengedGameId: number | null; winnerId: number | null;
  challengerUsername: string; challengedUsername: string; challengerAvatar: string | null; challengedAvatar: string | null;
  challengerXp: number; challengedXp: number; challengerPoints: number | null; challengedPoints: number | null;
  challengerScore: number | null; challengedScore: number | null;
  challengerMoves: number | null; challengedMoves: number | null;
  challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null;
  createdAt: string; expiresAt?: string; gameId?: number;
}

export interface FreecellChallengeDetail {
  id: number; challengerId: number; challengedId: number; difficulty: FreecellDifficulty; seed: number;
  status: ChallengeStatus; challengerGameId: number | null; challengedGameId: number | null; winnerId: number | null;
  challengerUsername: string; challengedUsername: string; challengerAvatar: string | null; challengedAvatar: string | null;
  challengerXp: number; challengedXp: number; challengerPoints: number | null; challengedPoints: number | null;
  challengerScore: number | null; challengedScore: number | null;
  challengerMoves: number | null; challengedMoves: number | null;
  challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null;
  createdAt: string; expiresAt?: string; gameId?: number;
}

export interface SolitaireChallengeDetail {
  id: number; challengerId: number; challengedId: number; difficulty: SolitaireDifficulty; seed: number;
  status: ChallengeStatus; challengerGameId: number | null; challengedGameId: number | null; winnerId: number | null;
  challengerUsername: string; challengedUsername: string; challengerAvatar: string | null; challengedAvatar: string | null;
  challengerXp: number; challengedXp: number; challengerPoints: number | null; challengedPoints: number | null;
  challengerScore: number | null; challengedScore: number | null;
  challengerMoves: number | null; challengedMoves: number | null;
  challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null;
  createdAt: string; expiresAt?: string; gameId?: number;
}

export interface ColorLoopsChallengeDetail {
  id: number; challengerId: number; challengedId: number; difficulty: ColorLoopsDifficulty; seed: number;
  status: ChallengeStatus; challengerGameId: number | null; challengedGameId: number | null; winnerId: number | null;
  challengerUsername: string; challengedUsername: string; challengerAvatar: string | null; challengedAvatar: string | null;
  challengerXp: number; challengedXp: number; challengerPoints: number | null; challengedPoints: number | null;
  challengerScore: number | null; challengedScore: number | null;
  challengerMoves: number | null; challengedMoves: number | null;
  challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null;
  createdAt: string; expiresAt?: string; gameId?: number;
}

export interface ColorFillChallengeDetail {
  id: number; challengerId: number; challengedId: number; difficulty: ColorFillDifficulty; seed: number;
  status: ChallengeStatus; challengerGameId: number | null; challengedGameId: number | null; winnerId: number | null;
  challengerUsername: string; challengedUsername: string; challengerAvatar: string | null; challengedAvatar: string | null;
  challengerXp: number; challengedXp: number; challengerPoints: number | null; challengedPoints: number | null;
  challengerScore: number | null; challengedScore: number | null;
  challengerMoves: number | null; challengedMoves: number | null;
  challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null;
  createdAt: string; expiresAt?: string; gameId?: number;
}

export interface ColorBallsChallengeDetail {
  id: number; challengerId: number; challengedId: number; difficulty: ColorBallsDifficulty; seed: number;
  status: ChallengeStatus; challengerGameId: number | null; challengedGameId: number | null; winnerId: number | null;
  challengerUsername: string; challengedUsername: string; challengerAvatar: string | null; challengedAvatar: string | null;
  challengerXp: number; challengedXp: number; challengerPoints: number | null; challengedPoints: number | null;
  challengerScore: number | null; challengedScore: number | null;
  challengerMoves: number | null; challengedMoves: number | null;
  challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null;
  createdAt: string; expiresAt?: string; gameId?: number;
}

export interface TensChallengeDetail {
  id: number; challengerId: number; challengedId: number; difficulty: TensDifficulty; seed: number;
  status: ChallengeStatus; challengerGameId: number | null; challengedGameId: number | null; winnerId: number | null;
  challengerUsername: string; challengedUsername: string; challengerAvatar: string | null; challengedAvatar: string | null;
  challengerXp: number; challengedXp: number; challengerPoints: number | null; challengedPoints: number | null;
  challengerScore: number | null; challengedScore: number | null;
  challengerMoves: number | null; challengedMoves: number | null;
  challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null;
  createdAt: string; expiresAt?: string; gameId?: number;
}

export interface CrosswordChallengeDetail {
  id: number; challengerId: number; challengedId: number; difficulty: CrosswordDifficulty; seed: number; size: number; wordCount: number;
  status: ChallengeStatus; challengerGameId: number | null; challengedGameId: number | null; winnerId: number | null;
  challengerUsername: string; challengedUsername: string; challengerAvatar: string | null; challengedAvatar: string | null;
  challengerXp: number; challengedXp: number; challengerPoints: number | null; challengedPoints: number | null;
  challengerScore: number | null; challengedScore: number | null;
  challengerMoves: number | null; challengedMoves: number | null;
  challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null;
  createdAt: string; expiresAt?: string; gameId?: number;
}

export interface NumberSearchChallengeDetail {
  id: number; challengerId: number; challengedId: number; difficulty: NumberSearchDifficulty; seed: number;
  status: ChallengeStatus; challengerGameId: number | null; challengedGameId: number | null; winnerId: number | null;
  challengerUsername: string; challengedUsername: string; challengerAvatar: string | null; challengedAvatar: string | null;
  challengerXp: number; challengedXp: number; challengerPoints: number | null; challengedPoints: number | null;
  challengerScore: number | null; challengedScore: number | null;
  challengerMoves: number | null; challengedMoves: number | null;
  challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null;
  createdAt: string; expiresAt?: string; gameId?: number;
}

export interface NumberPathChallengeDetail {
  id: number; challengerId: number; challengedId: number; difficulty: NumberPathDifficulty; seed: number;
  status: ChallengeStatus; challengerGameId: number | null; challengedGameId: number | null; winnerId: number | null;
  challengerUsername: string; challengedUsername: string; challengerAvatar: string | null; challengedAvatar: string | null;
  challengerXp: number; challengedXp: number; challengerPoints: number | null; challengedPoints: number | null;
  challengerScore: number | null; challengedScore: number | null;
  challengerMoves: number | null; challengedMoves: number | null;
  challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null;
  createdAt: string; expiresAt?: string; gameId?: number;
}

export interface TypingRushChallengeDetail {
  id: number; challengerId: number; challengedId: number; difficulty: TypingRushDifficulty; seed: number;
  status: ChallengeStatus; challengerGameId: number | null; challengedGameId: number | null; winnerId: number | null;
  challengerUsername: string; challengedUsername: string; challengerAvatar: string | null; challengedAvatar: string | null;
  challengerXp: number; challengedXp: number; challengerPoints: number | null; challengedPoints: number | null;
  challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null;
  challengerPromptsCompleted: number | null; challengedPromptsCompleted: number | null;
  createdAt: string; expiresAt?: string; gameId?: number;
}

export interface ColorConnectChallengeDetail {
  id: number; challengerId: number; challengedId: number; difficulty: ColorConnectDifficulty; seed: number;
  status: ChallengeStatus; challengerGameId: number | null; challengedGameId: number | null; winnerId: number | null;
  challengerUsername: string; challengedUsername: string; challengerAvatar: string | null; challengedAvatar: string | null;
  challengerXp: number; challengedXp: number; challengerPoints: number | null; challengedPoints: number | null;
  challengerScore: number | null; challengedScore: number | null;
  challengerMoves: number | null; challengedMoves: number | null;
  challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null;
  createdAt: string; expiresAt?: string; gameId?: number;
}

export interface MastermindChallengeDetail {
  id: number; challengerId: number; challengedId: number; difficulty: MastermindDifficulty; seed: number;
  status: ChallengeStatus; challengerGameId: number | null; challengedGameId: number | null; winnerId: number | null;
  challengerUsername: string; challengedUsername: string; challengerAvatar: string | null; challengedAvatar: string | null;
  challengerXp: number; challengedXp: number; challengerPoints: number | null; challengedPoints: number | null;
  challengerScore: number | null; challengedScore: number | null;
  challengerMoves: number | null; challengedMoves: number | null;
  challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null;
  challengerTries?: number | null; challengedTries?: number | null;
  challengerSolved?: boolean | null; challengedSolved?: boolean | null;
  createdAt: string; expiresAt?: string; gameId?: number;
}

export interface ShikakuChallengeDetail {
  id: number; challengerId: number; challengedId: number; difficulty: ShikakuDifficulty; seed: number; clues: number;
  status: ChallengeStatus; challengerGameId: number | null; challengedGameId: number | null; winnerId: number | null;
  challengerUsername: string; challengedUsername: string; challengerAvatar: string | null; challengedAvatar: string | null;
  challengerXp: number; challengedXp: number; challengerPoints: number | null; challengedPoints: number | null;
  challengerScore: number | null; challengedScore: number | null;
  challengerMoves: number | null; challengedMoves: number | null;
  challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null;
  createdAt: string; expiresAt?: string; gameId?: number;
}

export interface RingSortChallengeDetail {
  id: number; challengerId: number; challengedId: number; difficulty: RingSortDifficulty; seed: number;
  status: ChallengeStatus; challengerGameId: number | null; challengedGameId: number | null; winnerId: number | null;
  challengerUsername: string; challengedUsername: string; challengerAvatar: string | null; challengedAvatar: string | null;
  challengerXp: number; challengedXp: number; challengerPoints: number | null; challengedPoints: number | null;
  challengerScore: number | null; challengedScore: number | null;
  challengerMoves: number | null; challengedMoves: number | null;
  challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null;
  createdAt: string; expiresAt?: string; gameId?: number;
}

export interface BoltSortChallengeDetail {
  id: number; challengerId: number; challengedId: number; difficulty: BoltSortDifficulty; seed: number;
  status: ChallengeStatus; challengerGameId: number | null; challengedGameId: number | null; winnerId: number | null;
  challengerUsername: string; challengedUsername: string; challengerAvatar: string | null; challengedAvatar: string | null;
  challengerXp: number; challengedXp: number; challengerPoints: number | null; challengedPoints: number | null;
  challengerScore: number | null; challengedScore: number | null;
  challengerMoves: number | null; challengedMoves: number | null;
  challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null;
  createdAt: string; expiresAt?: string; gameId?: number;
}

export interface TrafficJamChallengeDetail {
  id: number; challengerId: number; challengedId: number; difficulty: TrafficJamDifficulty; seed: number;
  status: ChallengeStatus; challengerGameId: number | null; challengedGameId: number | null; winnerId: number | null;
  challengerUsername: string; challengedUsername: string; challengerAvatar: string | null; challengedAvatar: string | null;
  challengerXp: number; challengedXp: number; challengerPoints: number | null; challengedPoints: number | null;
  challengerScore: number | null; challengedScore: number | null;
  challengerMoves: number | null; challengedMoves: number | null;
  challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null;
  createdAt: string; expiresAt?: string; gameId?: number;
}

export interface ParkingLotChallengeDetail {
  id: number; challengerId: number; challengedId: number; difficulty: ParkingLotDifficulty; seed: number;
  status: ChallengeStatus; challengerGameId: number | null; challengedGameId: number | null; winnerId: number | null;
  challengerUsername: string; challengedUsername: string; challengerAvatar: string | null; challengedAvatar: string | null;
  challengerXp: number; challengedXp: number; challengerPoints: number | null; challengedPoints: number | null;
  challengerScore: number | null; challengedScore: number | null;
  challengerMoves: number | null; challengedMoves: number | null;
  challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null;
  createdAt: string; expiresAt?: string; gameId?: number;
}

export interface AnimalEscapeChallengeDetail {
  id: number; challengerId: number; challengedId: number; difficulty: AnimalEscapeDifficulty; seed: number;
  status: ChallengeStatus; challengerGameId: number | null; challengedGameId: number | null; winnerId: number | null;
  challengerUsername: string; challengedUsername: string; challengerAvatar: string | null; challengedAvatar: string | null;
  challengerXp: number; challengedXp: number; challengerPoints: number | null; challengedPoints: number | null;
  challengerScore: number | null; challengedScore: number | null;
  challengerMoves: number | null; challengedMoves: number | null;
  challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null;
  createdAt: string; expiresAt?: string; gameId?: number;
}

export interface LightConnectChallengeDetail {
  id: number; challengerId: number; challengedId: number; difficulty: LightConnectDifficulty; seed: number;
  status: ChallengeStatus; challengerGameId: number | null; challengedGameId: number | null; winnerId: number | null;
  challengerUsername: string; challengedUsername: string; challengerAvatar: string | null; challengedAvatar: string | null;
  challengerXp: number; challengedXp: number; challengerPoints: number | null; challengedPoints: number | null;
  challengerScore: number | null; challengedScore: number | null;
  challengerMoves: number | null; challengedMoves: number | null;
  challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null;
  createdAt: string; expiresAt?: string; gameId?: number;
}

export interface MathsOperatorChallengeDetail {
  id: number; challengerId: number; challengedId: number; difficulty: MathsOperatorDifficulty; seed: number;
  status: ChallengeStatus; challengerGameId: number | null; challengedGameId: number | null; winnerId: number | null;
  challengerUsername: string; challengedUsername: string; challengerAvatar: string | null; challengedAvatar: string | null;
  challengerXp: number; challengedXp: number; challengerPoints: number | null; challengedPoints: number | null;
  challengerScore: number | null; challengedScore: number | null;
  challengerCorrect: number | null; challengedCorrect: number | null;
  challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null;
  createdAt: string; expiresAt?: string; gameId?: number;
}

export interface AptitudeChallengeDetail {
  id: number; challengerId: number; challengedId: number; difficulty: AptitudeDifficulty; seed: number;
  status: ChallengeStatus; challengerGameId: number | null; challengedGameId: number | null; winnerId: number | null;
  challengerUsername: string; challengedUsername: string; challengerAvatar: string | null; challengedAvatar: string | null;
  challengerXp: number; challengedXp: number; challengerPoints: number | null; challengedPoints: number | null;
  challengerScore: number | null; challengedScore: number | null;
  challengerCorrect: number | null; challengedCorrect: number | null;
  challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null;
  createdAt: string; expiresAt?: string; gameId?: number;
}

export interface MahjongChallengeDetail {
  id: number; challengerId: number; challengedId: number; level: MahjongLevel; seed: number;
  status: ChallengeStatus; challengerGameId: number | null; challengedGameId: number | null; winnerId: number | null;
  challengerUsername: string; challengedUsername: string; challengerAvatar: string | null; challengedAvatar: string | null;
  challengerXp: number; challengedXp: number; challengerPoints: number | null; challengedPoints: number | null;
  challengerPairs: number | null; challengedPairs: number | null;
  challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null;
  createdAt: string; expiresAt?: string; gameId?: number;
}

export interface OddImageChallengeDetail {
  id: number; challengerId: number; challengedId: number; level: OddImageLevel; theme: string; seed: number;
  status: ChallengeStatus; challengerGameId: number | null; challengedGameId: number | null; winnerId: number | null;
  challengerUsername: string; challengedUsername: string; challengerAvatar: string | null; challengedAvatar: string | null;
  challengerXp: number; challengedXp: number; challengerPoints: number | null; challengedPoints: number | null;
  challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null;
  challengerCorrect: number | null; challengerQuestions: number | null;
  challengedCorrect: number | null; challengedQuestions: number | null;
  createdAt: string; expiresAt: string; gameId?: number;
}

export interface MemoryOrderChallengeDetail {
  id: number; challengerId: number; challengedId: number; level: MemoryOrderLevel; theme: string; seed: number;
  status: ChallengeStatus; challengerGameId: number | null; challengedGameId: number | null; winnerId: number | null;
  challengerUsername: string; challengedUsername: string; challengerAvatar: string | null; challengedAvatar: string | null;
  challengerXp: number; challengedXp: number; challengerPoints: number | null; challengedPoints: number | null;
  challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null;
  challengerCorrect: number | null; challengerQuestions: number | null;
  challengedCorrect: number | null; challengedQuestions: number | null;
  createdAt: string; expiresAt: string; gameId?: number;
}

export interface RubiksChallengeDetail {
  id: number; challengerId: number; challengedId: number; puzzle: RubiksPuzzle; scrambleSeed: number;
  status: ChallengeStatus; challengerGameId: number | null; challengedGameId: number | null; winnerId: number | null;
  challengerUsername: string; challengedUsername: string; challengerAvatar: string | null; challengedAvatar: string | null;
  challengerXp: number; challengedXp: number; challengerPoints: number | null; challengedPoints: number | null;
  challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null;
  createdAt: string; gameId?: number;
}

export interface QuizChallengeDetail {
  id: number; challengerId: number; challengedId: number; subject: QuizSubject; level: QuizLevel; seed: number;
  status: ChallengeStatus; challengerGameId: number | null; challengedGameId: number | null; winnerId: number | null;
  challengerUsername: string; challengedUsername: string; challengerAvatar: string | null; challengedAvatar: string | null;
  challengerXp: number; challengedXp: number; challengerPoints: number | null; challengedPoints: number | null;
  challengerCorrect: number | null; challengerQuestions: number | null;
  challengedCorrect: number | null; challengedQuestions: number | null;
  challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null;
  createdAt: string; gameId?: number;
}

export interface ProfileSummary {
  id: number;
  username: string;
  avatar: string | null;
  gems: number;
}

export interface RematchData {
  opponent?: ProfileSummary;
  gameType: GameType;
  difficulty?: Difficulty;
  sudokuGridSize?: SudokuGridSize;
  memoryGridSize?: MemoryGridSize;
  jigsawGridSize?: JigsawGridSize;
  jigsawImageKey?: number;
  wordSearchDifficulty?: WordSearchDifficulty;
  wordSearchTheme?: WordSearchTheme;
  minesweeperDifficulty?: MinesweeperDifficulty;
  slidePuzzleDifficulty?: SlidePuzzleDifficulty;
  slidePuzzleTileStyle?: SlidePuzzleTileStyle;
  slidePuzzleThemeId?: string | null;
  game2048Difficulty?: Game2048Difficulty;
  jumbleDifficulty?: JumbleDifficulty;
  snakeDifficulty?: SnakeDifficulty;
  pipeConnectDifficulty?: PipeConnectDifficulty;
  ballRollDifficulty?: BallRollDifficulty;
  mazeDifficulty?: MazeDifficulty;
  mathsOperatorDifficulty?: MathsOperatorDifficulty;
  lightConnectDifficulty?: LightConnectDifficulty;
  aptitudeDifficulty?: AptitudeDifficulty;
  boxPushDifficulty?: BoxPushDifficulty;
  liquidTubeDifficulty?: LiquidTubeDifficulty;
  ballSortDifficulty?: BallSortDifficulty;
  numberSumsDifficulty?: NumberSumsDifficulty;
  nonogramDifficulty?: NonogramDifficulty;
  findNumberDifficulty?: FindNumberDifficulty;
  solitaireDifficulty?: SolitaireDifficulty;
  spiderDifficulty?: SpiderDifficulty;
  freecellDifficulty?: FreecellDifficulty;
  pyramidDifficulty?: PyramidDifficulty;
  tripeaksDifficulty?: TripeaksDifficulty;
  crescentDifficulty?: CrescentDifficulty;
  colorLoopsDifficulty?: ColorLoopsDifficulty;
  colorFillDifficulty?: ColorFillDifficulty;
  colorBallsDifficulty?: ColorBallsDifficulty;
  tensDifficulty?: TensDifficulty;
  shikakuDifficulty?: ShikakuDifficulty;
  crosswordDifficulty?: CrosswordDifficulty;
  numberSearchDifficulty?: NumberSearchDifficulty;
  numberPathDifficulty?: NumberPathDifficulty;
  colorConnectDifficulty?: ColorConnectDifficulty;
  mastermindDifficulty?: MastermindDifficulty;
  typingRushDifficulty?: TypingRushDifficulty;
  ringSortDifficulty?: RingSortDifficulty;
  boltSortDifficulty?: BoltSortDifficulty;
  trafficJamDifficulty?: TrafficJamDifficulty;
  parkingLotDifficulty?: ParkingLotDifficulty;
  animalEscapeDifficulty?: AnimalEscapeDifficulty;
  oddImageLevel?: OddImageLevel;
  oddImageTheme?: string;
  memoryOrderLevel?: MemoryOrderLevel;
  memoryOrderTheme?: string;
  mahjongLevel?: MahjongLevel;
  quizSubject?: QuizSubject;
  quizLevel?: QuizLevel;
  rubiksPuzzle?: RubiksPuzzle;
}

export type GameMode = 'children' | 'adult' | '4all';

// ─── Challenge option presets ─────────────────────────────────────────────────

export const SUDOKU_SIZE_OPTIONS: { value: SudokuGridSize; label: string }[] = [
  { value: 3,  label: '3×3 Baby' },
  { value: 4,  label: '4×4 Mini' },
  { value: 6,  label: '6×6 Dual' },
  { value: 9,  label: '9×9 Classic' },
  { value: 16, label: '16×16 Pro' },
];

export const MEMORY_SIZE_OPTIONS: { value: MemoryGridSize; label: string }[] = [
  { value: 2, label: 'Easy · 2×4 · 4 pairs' },
  { value: 4, label: 'Medium · 4×4 · 8 pairs' },
  { value: 6, label: 'Hard · 8×4 · 16 pairs' },
  { value: 8, label: 'Expert · 8×8 · 32 pairs' },
];

export const JIGSAW_SIZE_OPTIONS: { value: JigsawGridSize; label: string }[] = [
  { value: 2, label: 'Easy · 2×2 · 4 pieces' },
  { value: 3, label: 'Medium · 3×3 · 9 pieces' },
  { value: 4, label: 'Hard · 4×4 · 16 pieces' },
  { value: 5, label: 'Expert · 5×5 · 25 pieces' },
];

export const DIFFICULTY_OPTIONS: { value: Difficulty; label: string }[] = [
  { value: 'easy',   label: 'Easy' },
  { value: 'medium', label: 'Medium' },
  { value: 'hard',   label: 'Hard' },
  { value: 'expert', label: 'Expert' },
];

export function filteredSudokuSizes(gameMode: GameMode) {
  return SUDOKU_SIZE_OPTIONS.filter(o =>
    gameMode === 'children' ? [3, 4, 6].includes(o.value) :
    gameMode === 'adult'    ? [9, 16].includes(o.value) :
    true
  );
}

export function filteredMemorySizes(gameMode: GameMode) {
  return MEMORY_SIZE_OPTIONS.filter(o =>
    gameMode === 'children' ? [2, 4].includes(o.value) :
    gameMode === 'adult'    ? [6, 8].includes(o.value) :
    true
  );
}

export function filteredJigsawSizes(gameMode: GameMode) {
  return JIGSAW_SIZE_OPTIONS.filter(o =>
    gameMode === 'children' ? [2, 3].includes(o.value) :
    gameMode === 'adult'    ? [4, 5].includes(o.value) :
    true
  );
}

export function filteredDifficulties(_gameMode: GameMode) {
  return DIFFICULTY_OPTIONS;
}

// ─── Game display names ───────────────────────────────────────────────────────

const BASE_GAME_NAMES: Record<Exclude<GameType, QuizGameId>, string> = {
  sudoku: "Sudoku",
  memory: "Memory Match",
  jigsaw: "Jigsaw",
  "word-search": "Word Search",
  minesweeper: "Minesweeper",
  "slide-puzzle": "Slide Puzzle",
  "game-2048": "2048",
  jumble: "Jumble Words",
  snake: "Snake",
  "pipe-connect": "Pipe Connect",
  "ball-roll": "Ball Roll",
  maze: "Maze",
  "maths-operator": "Maths Operator",
  "light-connect": "Light Connect",
  aptitude: "Aptitude",
  "box-push": "Box Push",
  "liquid-tube": "Liquid Tube",
  "ball-sort": "Ball Sort",
  "number-sums": "Number Sums",
  "nonogram": "Nonogram",
  "find-number": "Find the Number",
  solitaire: "Solitaire",
  spider: "Spider Solitaire",
  freecell: "FreeCell Solitaire",
  pyramid: "Pyramid Solitaire",
  tripeaks: "Tripeaks Solitaire",
  crescent: "Crescent Solitaire",
  "color-loops": "Color Loops",
  "color-fill": "Color Fill",
  "color-balls": "Color Balls",
  "tens": "Tens",
  "shikaku": "Shikaku",
  "crossword": "Crossword",
  "number-search": "Number Search",
  "number-path": "Number Path",
  "color-connect": "Color Connect",
  mastermind: "Mastermind",
  "typing-rush": "Typing Rush",
  "ring-sort": "Ring Sort",
  "bolt-sort": "Bolt Sort",
  "traffic-jam": "Traffic Jam",
  "parking-lot": "Parking Lot",
  "animal-escape": "Animal Escape",
  "odd-images": "Odd Images",
  "memory-order": "Memory Order",
  mahjong: "Mahjong Solitaire",
  rubiks: "Rubik's Cube",
};

export function challengeGameName(gameType: GameType): string {
  const subject = quizSubjectForGameId(gameType);
  if (subject) return QUIZ_SUBJECTS[subject].name;
  return BASE_GAME_NAMES[gameType as Exclude<GameType, QuizGameId>] ?? "Game";
}

export function challengeShareLabel(gameType: GameType): string {
  return "I challenge you to a " + challengeGameName(gameType) + "!";
}
