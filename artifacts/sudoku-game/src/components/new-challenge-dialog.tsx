import React, { useState, useCallback, useEffect } from "react";
import { useLocation, useSearch } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { customFetch, useGetProfile } from "@workspace/api-client-react";
import { Capacitor } from "@capacitor/core";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Swords, Trophy, Clock, Search, Gem, CircleCheck as CheckCircle2, Circle as XCircle, Loader as Loader2, ChevronRight, Crown, Minus, Brain, Grid3x3, Puzzle, RotateCcw, Share2, Copy, Check, ExternalLink, Link as LinkIcon, Bomb, Box, Images, LayoutGrid, ListOrdered, Layers, Calculator } from "lucide-react";
import { toast } from "sonner";
import { showEventModal } from "@/hooks/use-event-modal";
import { LevelBadge } from "@/components/level-badge";
import { usePageMeta } from "@/components/page-meta";
import { MobileContentDisclosure } from "@/components/mobile-content-disclosure";
import { GameCombobox } from "@/components/game-combobox";
import { shareOrDownloadShareCard } from "@/lib/share-card";
import { ShareCardPreview } from "@/components/share-card-preview";
import { challengeInviteUrl } from "@/lib/app-links";
import { WORD_SEARCH_LEVELS, WORD_SEARCH_THEMES, type WordSearchDifficulty, type WordSearchTheme } from "@/lib/word-search";
import { MINESWEEPER_LEVELS, type MinesweeperDifficulty } from "@/lib/minesweeper";
import { SLIDE_PUZZLE_LEVELS, SLIDE_PUZZLE_TILE_STYLES, type SlidePuzzleDifficulty, type SlidePuzzleTileStyle } from "@/lib/slide-puzzle";
import { GAME_2048_LEVELS, type Game2048Difficulty } from "@/lib/game-2048";
import { JUMBLE_LEVELS, type JumbleDifficulty } from "@/lib/jumble-words";
import { SNAKE_LEVELS, type SnakeDifficulty } from "@/lib/snake";
import { PIPE_CONNECT_LEVELS, type PipeConnectDifficulty } from "@/lib/pipe-connect";
import { BALL_ROLL_LEVELS, type BallRollDifficulty } from "@/lib/ball-roll";
import { MAZE_LEVELS, type MazeDifficulty } from "@/lib/maze";
import { MATHS_OPERATOR_LEVELS, type MathsOperatorDifficulty } from "@/lib/maths-operator";
import { LIGHT_CONNECT_LEVELS, type LightConnectDifficulty } from "@/lib/light-connect";
import { APTITUDE_LEVELS, type AptitudeDifficulty } from "@/lib/aptitude";
import { BOX_PUSH_LEVELS, type BoxPushDifficulty } from "@/lib/box-push";
import { LIQUID_TUBE_LEVELS, type LiquidTubeDifficulty } from "@/lib/liquid-tube";
import { BALL_SORT_LEVELS, type BallSortDifficulty } from "@/lib/ball-sort";
import { NUMBER_SUMS_LEVELS, type NumberSumsDifficulty } from "@/lib/number-sums";
import { NONOGRAM_LEVELS, type NonogramDifficulty } from "@/lib/nonogram";
import { FIND_NUMBER_LEVELS, type FindNumberDifficulty } from "@/lib/find-number";
import { SOLITAIRE_LEVELS, type SolitaireDifficulty } from "@/lib/solitaire";
import { SPIDER_LEVELS, type SpiderDifficulty } from "@/lib/spider";
import { FREECELL_LEVELS, type FreecellDifficulty } from "@/lib/freecell";
import { PYRAMID_LEVELS, type PyramidDifficulty } from "@/lib/pyramid";
import { TRIPEAKS_LEVELS, type TripeaksDifficulty } from "@/lib/tripeaks";
import { CRESCENT_LEVELS, type CrescentDifficulty } from "@/lib/crescent";
import { COLOR_LOOPS_LEVELS, type ColorLoopsDifficulty } from "@/lib/color-loops";
import { COLOR_FILL_LEVELS, type ColorFillDifficulty } from "@/lib/color-fill";
import { COLOR_BALLS_LEVELS, type ColorBallsDifficulty } from "@/lib/color-balls";
import { TENS_LEVELS, type TensDifficulty } from "@/lib/tens";
import { CROSSWORD_LEVELS, type CrosswordDifficulty } from "@/lib/crossword";
import { NUMBER_SEARCH_LEVELS, type NumberSearchDifficulty } from "@/lib/number-search";
import { NUMBER_PATH_LEVELS, type NumberPathDifficulty } from "@/lib/number-path";
import { COLOR_CONNECT_LEVELS, type ColorConnectDifficulty } from "@/lib/color-connect";
import { MASTERMIND_LEVELS, type MastermindDifficulty } from "@/lib/mastermind";
import { TYPING_RUSH_LEVELS, type TypingRushDifficulty } from "@/lib/typing-rush";
import { SHIKAKU_LEVELS, type ShikakuDifficulty } from "@/lib/shikaku";
import { RING_SORT_LEVELS, type RingSortDifficulty } from "@/lib/ring-sort";
import { BOLT_SORT_LEVELS, BOLT_SORT_VISIBLE, type BoltSortDifficulty } from "@/lib/bolt-sort";
import { TRAFFIC_JAM_LEVELS, type TrafficJamDifficulty } from "@/lib/traffic-jam";
import { PARKING_LOT_LEVELS, type ParkingLotDifficulty } from "@/lib/parking-lot";
import { ANIMAL_ESCAPE_LEVELS, type AnimalEscapeDifficulty } from "@/lib/animal-escape";
import { ODD_IMAGE_LEVELS, ODD_IMAGE_LEVEL_ORDER, type OddImageLevel } from "@/lib/odd-images";
import { MEMORY_ORDER_LEVELS, MEMORY_ORDER_LEVEL_ORDER, type MemoryOrderLevel } from "@/lib/memory-order";
import { MAHJONG_LEVELS, MAHJONG_LEVEL_ORDER, type MahjongLevel } from "@/lib/mahjong";
import { RUBIKS_LEVELS, RUBIKS_VISIBLE, isRubiksPuzzle, levelForPuzzle, type RubiksPuzzle } from "@/lib/rubiks";
import { QUIZ_LEVELS, QUIZ_SUBJECTS, quizGameId, quizSubjectForGameId, isQuizSubject, type QuizGameId, type QuizLevel, type QuizSubject } from "@/lib/quiz";
import { useUnlockedImageThemes } from "@/hooks/use-unlocked-items";
import { GAME_ICONS, gameIconColor } from "@/lib/game-icons";
import { GAME_CATEGORY_LABELS, categoryRank, gameCategoryFor } from "@/lib/game-categories";
import { Avatar } from "@/components/user-avatar";
import {
  DIFFICULTY_OPTIONS,
  JIGSAW_SIZE_OPTIONS,
  MEMORY_SIZE_OPTIONS,
  SUDOKU_SIZE_OPTIONS,
  filteredDifficulties,
  filteredJigsawSizes,
  filteredMemorySizes,
  filteredSudokuSizes,
  type ChallengeDetail,
  type MemoryDuelDetail,
  type JigsawChallengeDetail,
  type WordSearchChallengeDetail,
  type MinesweeperChallengeDetail,
  type SlidePuzzleChallengeDetail,
  type Game2048ChallengeDetail,
  type JumbleChallengeDetail,
  type SnakeChallengeDetail,
  type PipeConnectChallengeDetail,
  type BallRollChallengeDetail,
  type MazeChallengeDetail,
  type BoxPushChallengeDetail,
  type LiquidTubeChallengeDetail,
  type BallSortChallengeDetail,
  type NumberSumsChallengeDetail,
  type NonogramChallengeDetail,
  type FindNumberChallengeDetail,
  type SolitaireChallengeDetail,
  type SpiderChallengeDetail,
  type FreecellChallengeDetail,
  type PyramidChallengeDetail,
  type TripeaksChallengeDetail,
  type CrescentChallengeDetail,
  type ColorLoopsChallengeDetail,
  type ColorFillChallengeDetail,
  type ColorBallsChallengeDetail,
  type TensChallengeDetail,
  type CrosswordChallengeDetail,
  type NumberSearchChallengeDetail,
  type NumberPathChallengeDetail,
  type ColorConnectChallengeDetail,
  type MastermindChallengeDetail,
  type TypingRushChallengeDetail,
  type ShikakuChallengeDetail,
  type RingSortChallengeDetail,
  type BoltSortChallengeDetail,
  type TrafficJamChallengeDetail,
  type ParkingLotChallengeDetail,
  type AnimalEscapeChallengeDetail,
  type LightConnectChallengeDetail,
  type MathsOperatorChallengeDetail,
  type AptitudeChallengeDetail,
  type MahjongChallengeDetail,
  type OddImageChallengeDetail,
  type MemoryOrderChallengeDetail,
  type RubiksChallengeDetail,
  type QuizChallengeDetail,
  type ProfileSummary,
  type RematchData,
  type GameMode,
  type GameType,
  type Difficulty,
  type SudokuGridSize,
  type MemoryGridSize,
  type JigsawGridSize,
  type JigsawLevel,
} from "@/lib/challenge-shared";

// ─── New Challenge Dialog ────────────────────────────────────────────────────
// Shared "challenge a friend" dialog extracted from the Challenges page so game
// home screens can reuse it. Supports picking a player (all games) and, for
// sudoku/memory/jigsaw only, creating a shareable challenge link.

export function NewChallengeDialog({
  open,
  onClose,
  myProfileId,
  gameMode,
  initialData,
  onShareCreated,
  initialGameType,
  allowShareLink = true,
  lockGameType = false,
}: {
  open: boolean;
  onClose: () => void;
  myProfileId: number;
  gameMode: GameMode;
  initialData?: RematchData;
  onShareCreated?: (data: { token: string; gameId: number; gameType: GameType; gridSize?: number }) => void;
  initialGameType?: GameType;
  allowShareLink?: boolean;
  /** When true, the game picker is locked to initialGameType (game home screens). */
  lockGameType?: boolean;
}) {
  const queryClient = useQueryClient();
  const { imageThemes, isLoading: imageThemesLoading } = useUnlockedImageThemes(myProfileId);
  const imageThemeIds = imageThemes.map((theme) => theme.id);
  const imageThemeIdsKey = imageThemeIds.join("|");
  const defaultImageThemeId = imageThemeIds[0] ?? "shapes";
  const [, setLocation] = useLocation();
  const [dialogMode, setDialogMode] = useState<"player" | "open">("player");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<ProfileSummary | null>(null);
  const [gameType, setGameType] = useState<GameType>(initialGameType ?? "sudoku");
  const sudokuSizes = filteredSudokuSizes(gameMode);
  const memorySizes = filteredMemorySizes(gameMode);
  const jigsawSizes = filteredJigsawSizes(gameMode);
  const diffs = filteredDifficulties(gameMode);
  const wordSearchLevels = (Object.keys(WORD_SEARCH_LEVELS) as WordSearchDifficulty[]).filter((level) => gameMode === "children" ? WORD_SEARCH_LEVELS[level].mode === "baby" : gameMode === "adult" ? WORD_SEARCH_LEVELS[level].mode === "adult" : true);
  const minesweeperLevels = (Object.keys(MINESWEEPER_LEVELS) as MinesweeperDifficulty[]).filter((level) => gameMode === "children" ? MINESWEEPER_LEVELS[level].mode === "baby" : gameMode === "adult" ? MINESWEEPER_LEVELS[level].mode === "adult" : true);
  const slidePuzzleLevels = (Object.keys(SLIDE_PUZZLE_LEVELS) as SlidePuzzleDifficulty[]).filter((level) => gameMode === "children" ? SLIDE_PUZZLE_LEVELS[level].mode === "baby" : gameMode === "adult" ? SLIDE_PUZZLE_LEVELS[level].mode === "adult" : true);
  const game2048Levels = (Object.keys(GAME_2048_LEVELS) as Game2048Difficulty[]).filter((level) => gameMode === "children" ? GAME_2048_LEVELS[level].mode === "baby" : gameMode === "adult" ? GAME_2048_LEVELS[level].mode === "adult" : true);
  const jumbleLevels = (Object.keys(JUMBLE_LEVELS) as JumbleDifficulty[]).filter((level) => gameMode === "children" ? JUMBLE_LEVELS[level].mode === "baby" : gameMode === "adult" ? JUMBLE_LEVELS[level].mode === "adult" : true);
  const snakeLevels = (Object.keys(SNAKE_LEVELS) as SnakeDifficulty[]).filter((level) => gameMode === "children" ? SNAKE_LEVELS[level].mode === "baby" : gameMode === "adult" ? SNAKE_LEVELS[level].mode === "adult" : true);
  const pipeConnectLevels = (Object.keys(PIPE_CONNECT_LEVELS) as PipeConnectDifficulty[]).filter((level) => gameMode === "children" ? PIPE_CONNECT_LEVELS[level].mode === "baby" : gameMode === "adult" ? PIPE_CONNECT_LEVELS[level].mode === "adult" : true);
  const ballRollLevels = (Object.keys(BALL_ROLL_LEVELS) as BallRollDifficulty[]).filter((level) => gameMode === "children" ? BALL_ROLL_LEVELS[level].mode === "baby" : gameMode === "adult" ? BALL_ROLL_LEVELS[level].mode === "adult" : true);
  const mazeLevels = (Object.keys(MAZE_LEVELS) as MazeDifficulty[]).filter((level) => gameMode === "children" ? MAZE_LEVELS[level].mode === "baby" : gameMode === "adult" ? MAZE_LEVELS[level].mode === "adult" : true);
  const mathsOperatorLevels = (Object.keys(MATHS_OPERATOR_LEVELS) as MathsOperatorDifficulty[]).filter((level) => gameMode === "children" ? MATHS_OPERATOR_LEVELS[level].mode === "baby" : gameMode === "adult" ? MATHS_OPERATOR_LEVELS[level].mode === "adult" : true);
  const lightConnectLevels = (Object.keys(LIGHT_CONNECT_LEVELS) as LightConnectDifficulty[]).filter((level) => gameMode === "children" ? LIGHT_CONNECT_LEVELS[level].mode === "baby" : gameMode === "adult" ? LIGHT_CONNECT_LEVELS[level].mode === "adult" : true);
  const aptitudeLevels = (Object.keys(APTITUDE_LEVELS) as AptitudeDifficulty[]).filter((level) => gameMode === "children" ? APTITUDE_LEVELS[level].mode === "baby" : gameMode === "adult" ? APTITUDE_LEVELS[level].mode === "adult" : true);
  const boxPushLevels = (Object.keys(BOX_PUSH_LEVELS) as BoxPushDifficulty[]).filter((level) => gameMode === "children" ? BOX_PUSH_LEVELS[level].mode === "baby" : gameMode === "adult" ? BOX_PUSH_LEVELS[level].mode === "adult" : true);
  const liquidTubeLevels = (Object.keys(LIQUID_TUBE_LEVELS) as LiquidTubeDifficulty[]).filter((level) => gameMode === "children" ? LIQUID_TUBE_LEVELS[level].mode === "baby" : gameMode === "adult" ? LIQUID_TUBE_LEVELS[level].mode === "adult" : true);
  const ballSortLevels = (Object.keys(BALL_SORT_LEVELS) as BallSortDifficulty[]).filter((level) => gameMode === "children" ? BALL_SORT_LEVELS[level].mode === "baby" : gameMode === "adult" ? BALL_SORT_LEVELS[level].mode === "adult" : true);
  const numberSumsLevels = (Object.keys(NUMBER_SUMS_LEVELS) as NumberSumsDifficulty[]).filter((level) => gameMode === "children" ? NUMBER_SUMS_LEVELS[level].mode === "baby" : gameMode === "adult" ? NUMBER_SUMS_LEVELS[level].mode === "adult" : true);
  const nonogramLevels = (Object.keys(NONOGRAM_LEVELS) as NonogramDifficulty[]).filter((level) => gameMode === "children" ? NONOGRAM_LEVELS[level].mode === "baby" : gameMode === "adult" ? NONOGRAM_LEVELS[level].mode === "adult" : true);
  const findNumberLevels = (Object.keys(FIND_NUMBER_LEVELS) as FindNumberDifficulty[]).filter((level) => gameMode === "children" ? FIND_NUMBER_LEVELS[level].mode === "baby" : gameMode === "adult" ? FIND_NUMBER_LEVELS[level].mode === "adult" : true);
  const solitaireLevels = (Object.keys(SOLITAIRE_LEVELS) as SolitaireDifficulty[]).filter((level) => gameMode === "children" ? SOLITAIRE_LEVELS[level].mode === "baby" : gameMode === "adult" ? SOLITAIRE_LEVELS[level].mode === "adult" : true);
  const spiderLevels = (Object.keys(SPIDER_LEVELS) as SpiderDifficulty[]).filter((level) => gameMode === "children" ? SPIDER_LEVELS[level].mode === "baby" : gameMode === "adult" ? SPIDER_LEVELS[level].mode === "adult" : true);
  const freecellLevels = (Object.keys(FREECELL_LEVELS) as FreecellDifficulty[]).filter((level) => gameMode === "children" ? FREECELL_LEVELS[level].mode === "baby" : gameMode === "adult" ? FREECELL_LEVELS[level].mode === "adult" : true);
  const pyramidLevels = (Object.keys(PYRAMID_LEVELS) as PyramidDifficulty[]).filter((level) => gameMode === "children" ? PYRAMID_LEVELS[level].mode === "baby" : gameMode === "adult" ? PYRAMID_LEVELS[level].mode === "adult" : true);
  const tripeaksLevels = (Object.keys(TRIPEAKS_LEVELS) as TripeaksDifficulty[]).filter((level) => gameMode === "children" ? TRIPEAKS_LEVELS[level].mode === "baby" : gameMode === "adult" ? TRIPEAKS_LEVELS[level].mode === "adult" : true);
  const crescentLevels = (Object.keys(CRESCENT_LEVELS) as CrescentDifficulty[]).filter((level) => gameMode === "children" ? CRESCENT_LEVELS[level].mode === "baby" : gameMode === "adult" ? CRESCENT_LEVELS[level].mode === "adult" : true);
  const colorLoopsLevels = (Object.keys(COLOR_LOOPS_LEVELS) as ColorLoopsDifficulty[]).filter((level) => gameMode === "children" ? COLOR_LOOPS_LEVELS[level].mode === "baby" : gameMode === "adult" ? COLOR_LOOPS_LEVELS[level].mode === "adult" : true);
  const colorFillLevels = (Object.keys(COLOR_FILL_LEVELS) as ColorFillDifficulty[]).filter((level) => gameMode === "children" ? COLOR_FILL_LEVELS[level].mode === "baby" : gameMode === "adult" ? COLOR_FILL_LEVELS[level].mode === "adult" : true);
  const colorBallsLevels = (Object.keys(COLOR_BALLS_LEVELS) as ColorBallsDifficulty[]).filter((level) => gameMode === "children" ? COLOR_BALLS_LEVELS[level].mode === "baby" : gameMode === "adult" ? COLOR_BALLS_LEVELS[level].mode === "adult" : true);
  const tensLevels = (Object.keys(TENS_LEVELS) as TensDifficulty[]).filter((level) => gameMode === "children" ? TENS_LEVELS[level].mode === "baby" : gameMode === "adult" ? TENS_LEVELS[level].mode === "adult" : true);
  const crosswordLevels = (Object.keys(CROSSWORD_LEVELS) as CrosswordDifficulty[]).filter((level) => gameMode === "children" ? CROSSWORD_LEVELS[level].mode === "baby" : gameMode === "adult" ? CROSSWORD_LEVELS[level].mode === "adult" : true);
  const numberSearchLevels = (Object.keys(NUMBER_SEARCH_LEVELS) as NumberSearchDifficulty[]).filter((level) => gameMode === "children" ? NUMBER_SEARCH_LEVELS[level].mode === "baby" : gameMode === "adult" ? NUMBER_SEARCH_LEVELS[level].mode === "adult" : true);
  const numberPathLevels = (Object.keys(NUMBER_PATH_LEVELS) as NumberPathDifficulty[]).filter((level) => gameMode === "children" ? NUMBER_PATH_LEVELS[level].mode === "baby" : gameMode === "adult" ? NUMBER_PATH_LEVELS[level].mode === "adult" : true);
  const colorConnectLevels = (Object.keys(COLOR_CONNECT_LEVELS) as ColorConnectDifficulty[]).filter((level) => gameMode === "children" ? COLOR_CONNECT_LEVELS[level].mode === "baby" : gameMode === "adult" ? COLOR_CONNECT_LEVELS[level].mode === "adult" : true);
  const mastermindLevels = (Object.keys(MASTERMIND_LEVELS) as MastermindDifficulty[]).filter((level) => gameMode === "children" ? MASTERMIND_LEVELS[level].mode === "baby" : gameMode === "adult" ? MASTERMIND_LEVELS[level].mode === "adult" : true);
  const typingRushLevels = (Object.keys(TYPING_RUSH_LEVELS) as TypingRushDifficulty[]).filter((level) => gameMode === "children" ? TYPING_RUSH_LEVELS[level].mode === "baby" : gameMode === "adult" ? TYPING_RUSH_LEVELS[level].mode === "adult" : true);
  const shikakuLevels = (Object.keys(SHIKAKU_LEVELS) as ShikakuDifficulty[]).filter((level) => gameMode === "children" ? SHIKAKU_LEVELS[level].mode === "baby" : gameMode === "adult" ? SHIKAKU_LEVELS[level].mode === "adult" : true);
  const boltSortLevels = (Object.keys(BOLT_SORT_LEVELS) as BoltSortDifficulty[]).filter((level) => gameMode === "children" ? BOLT_SORT_LEVELS[level].mode === "baby" : gameMode === "adult" ? BOLT_SORT_LEVELS[level].mode === "adult" : true);
  const ringSortLevels = (Object.keys(RING_SORT_LEVELS) as RingSortDifficulty[]).filter((level) => gameMode === "children" ? RING_SORT_LEVELS[level].mode === "baby" : gameMode === "adult" ? RING_SORT_LEVELS[level].mode === "adult" : true);
  const oddImageLevels = ODD_IMAGE_LEVEL_ORDER.filter((level) => gameMode === "children" ? ODD_IMAGE_LEVELS[level].mode === "baby" : gameMode === "adult" ? ODD_IMAGE_LEVELS[level].mode === "adult" : true);
  const memoryOrderLevels = MEMORY_ORDER_LEVEL_ORDER.filter((level) => gameMode === "children" ? MEMORY_ORDER_LEVELS[level].mode === "baby" : gameMode === "adult" ? MEMORY_ORDER_LEVELS[level].mode === "adult" : true);
  const mahjongLevels = MAHJONG_LEVEL_ORDER.filter((level) => gameMode === "children" ? MAHJONG_LEVELS[level].mode === "baby" : gameMode === "adult" ? MAHJONG_LEVELS[level].mode === "adult" : true);
  const quizGameSubject = quizSubjectForGameId(gameType);
  const quizSubject: QuizSubject = quizGameSubject ?? "science";
  const quizLevels = QUIZ_LEVELS.filter((level) => gameMode === "children" ? QUIZ_SUBJECTS[quizSubject].levels[level].mode === "baby" : gameMode === "adult" ? QUIZ_SUBJECTS[quizSubject].levels[level].mode === "adult" : true);
  const defaultSudokuSize = sudokuSizes[0]?.value ?? 9;
  const defaultMemorySize = memorySizes[0]?.value ?? 4;
  const defaultJigsawSize = jigsawSizes[0]?.value ?? 2;
  const defaultDiff = diffs[0]?.value ?? 'medium';
  const defaultJigsawImageKey = 1;
  const defaultWordSearchDifficulty = wordSearchLevels[0] ?? "beginner";
  const defaultMinesweeperDifficulty = minesweeperLevels[0] ?? "beginner";
  const defaultSlidePuzzleDifficulty = slidePuzzleLevels[0] ?? "3x3";
  const defaultGame2048Difficulty = game2048Levels[0] ?? "4x4";
  const defaultJumbleDifficulty: JumbleDifficulty = jumbleLevels[0] ?? "medium";
  const defaultSnakeDifficulty: SnakeDifficulty = snakeLevels[0] ?? "classic";
  const defaultPipeConnectDifficulty: PipeConnectDifficulty = pipeConnectLevels[0] ?? "easy";
  const defaultBallRollDifficulty: BallRollDifficulty = ballRollLevels[0] ?? "easy";
  const defaultMazeDifficulty: MazeDifficulty = mazeLevels[0] ?? "easy";
  const defaultMathsOperatorDifficulty: MathsOperatorDifficulty = mathsOperatorLevels[0] ?? "easy";
  const defaultLightConnectDifficulty: LightConnectDifficulty = lightConnectLevels[0] ?? "easy";
  const defaultAptitudeDifficulty: AptitudeDifficulty = aptitudeLevels[0] ?? "easy";
  const defaultBoxPushDifficulty: BoxPushDifficulty = boxPushLevels[0] ?? "easy";
  const defaultLiquidTubeDifficulty: LiquidTubeDifficulty = liquidTubeLevels[0] ?? "easy";
  const defaultBallSortDifficulty: BallSortDifficulty = ballSortLevels[0] ?? "easy";
  const defaultNumberSumsDifficulty: NumberSumsDifficulty = numberSumsLevels[0] ?? "easy";
  const defaultNonogramDifficulty: NonogramDifficulty = nonogramLevels[0] ?? "easy";
  const defaultFindNumberDifficulty: FindNumberDifficulty = findNumberLevels[0] ?? "easy";
  const defaultSolitaireDifficulty: SolitaireDifficulty = solitaireLevels[0] ?? "easy";
  const defaultSpiderDifficulty: SpiderDifficulty = spiderLevels[0] ?? "easy";
  const defaultFreecellDifficulty: FreecellDifficulty = freecellLevels[0] ?? "easy";
  const defaultPyramidDifficulty: PyramidDifficulty = pyramidLevels[0] ?? "easy";
  const defaultTripeaksDifficulty: TripeaksDifficulty = tripeaksLevels[0] ?? "easy";
  const defaultCrescentDifficulty: CrescentDifficulty = crescentLevels[0] ?? "easy";
  const defaultColorLoopsDifficulty: ColorLoopsDifficulty = colorLoopsLevels[0] ?? "easy";
  const defaultColorFillDifficulty: ColorFillDifficulty = colorFillLevels[0] ?? "easy";
  const defaultColorBallsDifficulty: ColorBallsDifficulty = colorBallsLevels[0] ?? "easy";
  const defaultTensDifficulty: TensDifficulty = tensLevels[0] ?? "easy";
  const defaultCrosswordDifficulty: CrosswordDifficulty = crosswordLevels[0] ?? "easy";
  const defaultNumberSearchDifficulty: NumberSearchDifficulty = numberSearchLevels[0] ?? "easy";
  const defaultNumberPathDifficulty: NumberPathDifficulty = numberPathLevels[0] ?? "easy";
  const defaultColorConnectDifficulty: ColorConnectDifficulty = colorConnectLevels[0] ?? "easy";
  const defaultMastermindDifficulty: MastermindDifficulty = mastermindLevels[0] ?? "easy";
  const defaultTypingRushDifficulty: TypingRushDifficulty = typingRushLevels[0] ?? "easy";
  const defaultShikakuDifficulty: ShikakuDifficulty = shikakuLevels[0] ?? "easy";
  const defaultBoltSortDifficulty: BoltSortDifficulty = boltSortLevels[0] ?? "easy";
  const trafficJamLevels = (Object.keys(TRAFFIC_JAM_LEVELS) as TrafficJamDifficulty[]).filter((level) => gameMode === "children" ? TRAFFIC_JAM_LEVELS[level].mode === "baby" : gameMode === "adult" ? TRAFFIC_JAM_LEVELS[level].mode === "adult" : true);
  const defaultTrafficJamDifficulty: TrafficJamDifficulty = trafficJamLevels[0] ?? "easy";
  const parkingLotLevels = (Object.keys(PARKING_LOT_LEVELS) as ParkingLotDifficulty[]).filter((level) => gameMode === "children" ? PARKING_LOT_LEVELS[level].mode === "baby" : gameMode === "adult" ? PARKING_LOT_LEVELS[level].mode === "adult" : true);
  const defaultParkingLotDifficulty: ParkingLotDifficulty = parkingLotLevels[0] ?? "easy";
  const animalEscapeLevels = (Object.keys(ANIMAL_ESCAPE_LEVELS) as AnimalEscapeDifficulty[]).filter((level) => gameMode === "children" ? ANIMAL_ESCAPE_LEVELS[level].mode === "baby" : gameMode === "adult" ? ANIMAL_ESCAPE_LEVELS[level].mode === "adult" : true);
  const defaultAnimalEscapeDifficulty: AnimalEscapeDifficulty = animalEscapeLevels[0] ?? "easy";
  const defaultRingSortDifficulty: RingSortDifficulty = ringSortLevels[0] ?? "easy";
  const defaultOddImageLevel: OddImageLevel = oddImageLevels[0] ?? "easy";
  const defaultMemoryOrderLevel: MemoryOrderLevel = memoryOrderLevels[0] ?? "easy";
  const defaultMahjongLevel: MahjongLevel = mahjongLevels[0] ?? "easy";
  const defaultQuizLevel: QuizLevel = "easy";
  const [difficulty, setDifficulty] = useState<Difficulty>(defaultDiff);
  const [sudokuGridSize, setSudokuGridSize] = useState<SudokuGridSize>(defaultSudokuSize);
  const [memoryGridSize, setMemoryGridSize] = useState<MemoryGridSize>(defaultMemorySize);
  const [jigsawGridSize, setJigsawGridSize] = useState<JigsawGridSize>(defaultJigsawSize);
  const [jigsawImageKey, setJigsawImageKey] = useState<number>(defaultJigsawImageKey);
  const [wordSearchDifficulty, setWordSearchDifficulty] = useState<WordSearchDifficulty>(defaultWordSearchDifficulty);
  const [wordSearchTheme, setWordSearchTheme] = useState<WordSearchTheme>("animals");
  const [minesweeperDifficulty, setMinesweeperDifficulty] = useState<MinesweeperDifficulty>(defaultMinesweeperDifficulty);
  const [slidePuzzleDifficulty, setSlidePuzzleDifficulty] = useState<SlidePuzzleDifficulty>(defaultSlidePuzzleDifficulty);
  const [slidePuzzleTileStyle, setSlidePuzzleTileStyle] = useState<SlidePuzzleTileStyle>("numbers");
  const [slidePuzzleThemeId, setSlidePuzzleThemeId] = useState<string | null>(null);
  const [game2048Difficulty, setGame2048Difficulty] = useState<Game2048Difficulty>(defaultGame2048Difficulty);
  const [jumbleDifficulty, setJumbleDifficulty] = useState<JumbleDifficulty>(defaultJumbleDifficulty);
  const [snakeDifficulty, setSnakeDifficulty] = useState<SnakeDifficulty>(defaultSnakeDifficulty);
  const [pipeConnectDifficulty, setPipeConnectDifficulty] = useState<PipeConnectDifficulty>(defaultPipeConnectDifficulty);
  const [ballRollDifficulty, setBallRollDifficulty] = useState<BallRollDifficulty>(defaultBallRollDifficulty);
  const [mazeDifficulty, setMazeDifficulty] = useState<MazeDifficulty>(defaultMazeDifficulty);
  const [mathsOperatorDifficulty, setMathsOperatorDifficulty] = useState<MathsOperatorDifficulty>(defaultMathsOperatorDifficulty);
  const [lightConnectDifficulty, setLightConnectDifficulty] = useState<LightConnectDifficulty>(defaultLightConnectDifficulty);
  const [aptitudeDifficulty, setAptitudeDifficulty] = useState<AptitudeDifficulty>(defaultAptitudeDifficulty);
  const [boxPushDifficulty, setBoxPushDifficulty] = useState<BoxPushDifficulty>(defaultBoxPushDifficulty);
  const [liquidTubeDifficulty, setLiquidTubeDifficulty] = useState<LiquidTubeDifficulty>(defaultLiquidTubeDifficulty);
  const [ballSortDifficulty, setBallSortDifficulty] = useState<BallSortDifficulty>(defaultBallSortDifficulty);
  const [numberSumsDifficulty, setNumberSumsDifficulty] = useState<NumberSumsDifficulty>(defaultNumberSumsDifficulty);
  const [nonogramDifficulty, setNonogramDifficulty] = useState<NonogramDifficulty>(defaultNonogramDifficulty);
  const [findNumberDifficulty, setFindNumberDifficulty] = useState<FindNumberDifficulty>(defaultFindNumberDifficulty);
  const [solitaireDifficulty, setSolitaireDifficulty] = useState<SolitaireDifficulty>(defaultSolitaireDifficulty);
  const [spiderDifficulty, setSpiderDifficulty] = useState<SpiderDifficulty>(defaultSpiderDifficulty);
  const [freecellDifficulty, setFreecellDifficulty] = useState<FreecellDifficulty>(defaultFreecellDifficulty);
  const [pyramidDifficulty, setPyramidDifficulty] = useState<PyramidDifficulty>(defaultPyramidDifficulty);
  const [tripeaksDifficulty, setTripeaksDifficulty] = useState<TripeaksDifficulty>(defaultTripeaksDifficulty);
  const [crescentDifficulty, setCrescentDifficulty] = useState<CrescentDifficulty>(defaultCrescentDifficulty);
  const [colorLoopsDifficulty, setColorLoopsDifficulty] = useState<ColorLoopsDifficulty>(defaultColorLoopsDifficulty);
  const [colorFillDifficulty, setColorFillDifficulty] = useState<ColorFillDifficulty>(defaultColorFillDifficulty);
  const [colorBallsDifficulty, setColorBallsDifficulty] = useState<ColorBallsDifficulty>(defaultColorBallsDifficulty);
  const [tensDifficulty, setTensDifficulty] = useState<TensDifficulty>(defaultTensDifficulty);
  const [crosswordDifficulty, setCrosswordDifficulty] = useState<CrosswordDifficulty>(defaultCrosswordDifficulty);
  const [numberSearchDifficulty, setNumberSearchDifficulty] = useState<NumberSearchDifficulty>(defaultNumberSearchDifficulty);
  const [numberPathDifficulty, setNumberPathDifficulty] = useState<NumberPathDifficulty>(defaultNumberPathDifficulty);
  const [colorConnectDifficulty, setColorConnectDifficulty] = useState<ColorConnectDifficulty>(defaultColorConnectDifficulty);
  const [mastermindDifficulty, setMastermindDifficulty] = useState<MastermindDifficulty>(defaultMastermindDifficulty);
  const [typingRushDifficulty, setTypingRushDifficulty] = useState<TypingRushDifficulty>(defaultTypingRushDifficulty);
  const [shikakuDifficulty, setShikakuDifficulty] = useState<ShikakuDifficulty>(defaultShikakuDifficulty);
  const [boltSortDifficulty, setBoltSortDifficulty] = useState<BoltSortDifficulty>(defaultBoltSortDifficulty);
  const [trafficJamDifficulty, setTrafficJamDifficulty] = useState<TrafficJamDifficulty>(defaultTrafficJamDifficulty);
  const [parkingLotDifficulty, setParkingLotDifficulty] = useState<ParkingLotDifficulty>(defaultParkingLotDifficulty);
  const [animalEscapeDifficulty, setAnimalEscapeDifficulty] = useState<AnimalEscapeDifficulty>(defaultAnimalEscapeDifficulty);
  const [ringSortDifficulty, setRingSortDifficulty] = useState<RingSortDifficulty>(defaultRingSortDifficulty);
  const [oddImageLevel, setOddImageLevel] = useState<OddImageLevel>(defaultOddImageLevel);
  const [oddImageTheme, setOddImageTheme] = useState<string>("shapes");
  const [memoryOrderLevel, setMemoryOrderLevel] = useState<MemoryOrderLevel>(defaultMemoryOrderLevel);
  const [memoryOrderTheme, setMemoryOrderTheme] = useState<string>("shapes");
  const [mahjongLevel, setMahjongLevel] = useState<MahjongLevel>(defaultMahjongLevel);
  const [quizLevel, setQuizLevel] = useState<QuizLevel>(defaultQuizLevel);
  const [rubiksPuzzle, setRubiksPuzzle] = useState<RubiksPuzzle>("3x3");

  React.useEffect(() => {
    if (imageThemesLoading) return;
    if (!imageThemeIds.includes(slidePuzzleThemeId ?? defaultImageThemeId)) setSlidePuzzleThemeId(defaultImageThemeId);
    if (!imageThemeIds.includes(oddImageTheme)) setOddImageTheme(defaultImageThemeId);
    if (!imageThemeIds.includes(memoryOrderTheme)) setMemoryOrderTheme(defaultImageThemeId);
  }, [imageThemesLoading, imageThemeIdsKey, defaultImageThemeId, slidePuzzleThemeId, oddImageTheme, memoryOrderTheme]);

  // Reset sizes/difficulty to valid options whenever gameMode or dialog open state changes
  React.useEffect(() => {
    const validSudoku = sudokuSizes.map(o => o.value);
    if (!validSudoku.includes(sudokuGridSize)) {
      setSudokuGridSize(sudokuSizes[0]?.value ?? 9);
    }
    const validMemory = memorySizes.map(o => o.value);
    if (!validMemory.includes(memoryGridSize)) {
      setMemoryGridSize(memorySizes[0]?.value ?? 4);
    }
    const validJigsaw = jigsawSizes.map(o => o.value);
    if (!validJigsaw.includes(jigsawGridSize)) {
      setJigsawGridSize(jigsawSizes[0]?.value ?? 2);
    }
  }, [gameMode, open]);

  React.useEffect(() => {
    if (open && initialData) {
      setDialogMode("player");
      setSelected(initialData.opponent ?? null);
      setGameType(initialData.gameType);
      if (initialData.difficulty) setDifficulty(initialData.difficulty);
      if (initialData.sudokuGridSize && sudokuSizes.some(o => o.value === initialData.sudokuGridSize)) {
        setSudokuGridSize(initialData.sudokuGridSize);
      }
      if (initialData.memoryGridSize && memorySizes.some(o => o.value === initialData.memoryGridSize)) {
        setMemoryGridSize(initialData.memoryGridSize);
      }
      if (initialData.jigsawGridSize && jigsawSizes.some(o => o.value === initialData.jigsawGridSize)) {
        setJigsawGridSize(initialData.jigsawGridSize);
      }
      if (initialData.jigsawImageKey) setJigsawImageKey(initialData.jigsawImageKey);
      if (initialData.wordSearchDifficulty && wordSearchLevels.includes(initialData.wordSearchDifficulty)) setWordSearchDifficulty(initialData.wordSearchDifficulty);
      if (initialData.wordSearchTheme) setWordSearchTheme(initialData.wordSearchTheme);
      if (initialData.minesweeperDifficulty && minesweeperLevels.includes(initialData.minesweeperDifficulty)) setMinesweeperDifficulty(initialData.minesweeperDifficulty);
      if (initialData.slidePuzzleDifficulty && slidePuzzleLevels.includes(initialData.slidePuzzleDifficulty)) setSlidePuzzleDifficulty(initialData.slidePuzzleDifficulty);
      if (initialData.slidePuzzleTileStyle) setSlidePuzzleTileStyle(initialData.slidePuzzleTileStyle);
      if (initialData.slidePuzzleThemeId !== undefined) setSlidePuzzleThemeId(initialData.slidePuzzleThemeId);
      if (initialData.game2048Difficulty && game2048Levels.includes(initialData.game2048Difficulty)) setGame2048Difficulty(initialData.game2048Difficulty);
      if (initialData.jumbleDifficulty && jumbleLevels.includes(initialData.jumbleDifficulty)) setJumbleDifficulty(initialData.jumbleDifficulty);
      if (initialData.snakeDifficulty && snakeLevels.includes(initialData.snakeDifficulty)) setSnakeDifficulty(initialData.snakeDifficulty);
      if (initialData.pipeConnectDifficulty && pipeConnectLevels.includes(initialData.pipeConnectDifficulty)) setPipeConnectDifficulty(initialData.pipeConnectDifficulty);
      if (initialData.ballRollDifficulty && ballRollLevels.includes(initialData.ballRollDifficulty)) setBallRollDifficulty(initialData.ballRollDifficulty);
      if (initialData.mazeDifficulty && mazeLevels.includes(initialData.mazeDifficulty)) setMazeDifficulty(initialData.mazeDifficulty);
      if (initialData.mathsOperatorDifficulty && mathsOperatorLevels.includes(initialData.mathsOperatorDifficulty)) setMathsOperatorDifficulty(initialData.mathsOperatorDifficulty);
      if (initialData.lightConnectDifficulty && lightConnectLevels.includes(initialData.lightConnectDifficulty)) setLightConnectDifficulty(initialData.lightConnectDifficulty);
      if (initialData.aptitudeDifficulty && aptitudeLevels.includes(initialData.aptitudeDifficulty)) setAptitudeDifficulty(initialData.aptitudeDifficulty);
      if (initialData.boxPushDifficulty && boxPushLevels.includes(initialData.boxPushDifficulty)) setBoxPushDifficulty(initialData.boxPushDifficulty);
      if (initialData.liquidTubeDifficulty && liquidTubeLevels.includes(initialData.liquidTubeDifficulty)) setLiquidTubeDifficulty(initialData.liquidTubeDifficulty);
      if (initialData.ballSortDifficulty && ballSortLevels.includes(initialData.ballSortDifficulty)) setBallSortDifficulty(initialData.ballSortDifficulty);
      if (initialData.numberSumsDifficulty && numberSumsLevels.includes(initialData.numberSumsDifficulty)) setNumberSumsDifficulty(initialData.numberSumsDifficulty);
      if (initialData.nonogramDifficulty && nonogramLevels.includes(initialData.nonogramDifficulty)) setNonogramDifficulty(initialData.nonogramDifficulty);
      if (initialData.findNumberDifficulty && findNumberLevels.includes(initialData.findNumberDifficulty)) setFindNumberDifficulty(initialData.findNumberDifficulty);
      if (initialData.solitaireDifficulty && solitaireLevels.includes(initialData.solitaireDifficulty)) setSolitaireDifficulty(initialData.solitaireDifficulty);
      if (initialData.spiderDifficulty && spiderLevels.includes(initialData.spiderDifficulty)) setSpiderDifficulty(initialData.spiderDifficulty);
      if (initialData.freecellDifficulty && freecellLevels.includes(initialData.freecellDifficulty)) setFreecellDifficulty(initialData.freecellDifficulty);
      if (initialData.pyramidDifficulty && pyramidLevels.includes(initialData.pyramidDifficulty)) setPyramidDifficulty(initialData.pyramidDifficulty);
      if (initialData.tripeaksDifficulty && tripeaksLevels.includes(initialData.tripeaksDifficulty)) setTripeaksDifficulty(initialData.tripeaksDifficulty);
      if (initialData.crescentDifficulty && crescentLevels.includes(initialData.crescentDifficulty)) setCrescentDifficulty(initialData.crescentDifficulty);
      if (initialData.colorLoopsDifficulty && colorLoopsLevels.includes(initialData.colorLoopsDifficulty)) setColorLoopsDifficulty(initialData.colorLoopsDifficulty);
      if (initialData.colorFillDifficulty && colorFillLevels.includes(initialData.colorFillDifficulty)) setColorFillDifficulty(initialData.colorFillDifficulty);
      if (initialData.colorBallsDifficulty && colorBallsLevels.includes(initialData.colorBallsDifficulty)) setColorBallsDifficulty(initialData.colorBallsDifficulty);
      if (initialData.tensDifficulty && tensLevels.includes(initialData.tensDifficulty)) setTensDifficulty(initialData.tensDifficulty);
      if (initialData.crosswordDifficulty && crosswordLevels.includes(initialData.crosswordDifficulty)) setCrosswordDifficulty(initialData.crosswordDifficulty);
      if (initialData.numberSearchDifficulty && numberSearchLevels.includes(initialData.numberSearchDifficulty)) setNumberSearchDifficulty(initialData.numberSearchDifficulty);
      if (initialData.numberPathDifficulty && numberPathLevels.includes(initialData.numberPathDifficulty)) setNumberPathDifficulty(initialData.numberPathDifficulty);
      if (initialData.colorConnectDifficulty && colorConnectLevels.includes(initialData.colorConnectDifficulty)) setColorConnectDifficulty(initialData.colorConnectDifficulty);
      if (initialData.mastermindDifficulty && mastermindLevels.includes(initialData.mastermindDifficulty)) setMastermindDifficulty(initialData.mastermindDifficulty);
      if (initialData.typingRushDifficulty && typingRushLevels.includes(initialData.typingRushDifficulty)) setTypingRushDifficulty(initialData.typingRushDifficulty);
      if (initialData.shikakuDifficulty && shikakuLevels.includes(initialData.shikakuDifficulty)) setShikakuDifficulty(initialData.shikakuDifficulty);
      if (initialData.boltSortDifficulty && boltSortLevels.includes(initialData.boltSortDifficulty)) setBoltSortDifficulty(initialData.boltSortDifficulty);
      if (initialData.trafficJamDifficulty && trafficJamLevels.includes(initialData.trafficJamDifficulty)) setTrafficJamDifficulty(initialData.trafficJamDifficulty);
      if (initialData.parkingLotDifficulty && parkingLotLevels.includes(initialData.parkingLotDifficulty)) setParkingLotDifficulty(initialData.parkingLotDifficulty);
      if (initialData.animalEscapeDifficulty && animalEscapeLevels.includes(initialData.animalEscapeDifficulty)) setAnimalEscapeDifficulty(initialData.animalEscapeDifficulty);
      if (initialData.ringSortDifficulty && ringSortLevels.includes(initialData.ringSortDifficulty)) setRingSortDifficulty(initialData.ringSortDifficulty);
      if (initialData.oddImageLevel && oddImageLevels.includes(initialData.oddImageLevel)) setOddImageLevel(initialData.oddImageLevel);
      if (initialData.oddImageTheme) setOddImageTheme(initialData.oddImageTheme);
      if (initialData.memoryOrderLevel && memoryOrderLevels.includes(initialData.memoryOrderLevel)) setMemoryOrderLevel(initialData.memoryOrderLevel);
      if (initialData.memoryOrderTheme) setMemoryOrderTheme(initialData.memoryOrderTheme);
      if (initialData.mahjongLevel && mahjongLevels.includes(initialData.mahjongLevel)) setMahjongLevel(initialData.mahjongLevel);
      if (initialData.quizSubject) setGameType(quizGameId(initialData.quizSubject));
      if (initialData.quizLevel) setQuizLevel(initialData.quizLevel);
      if (initialData.rubiksPuzzle && isRubiksPuzzle(initialData.rubiksPuzzle)) setRubiksPuzzle(initialData.rubiksPuzzle);
    }
    if (!open) {
      setSearch("");
      setSelected(null);
      setGameType(initialGameType ?? "sudoku");
    }
  }, [open, initialGameType]);

  const { data: results, isFetching } = useQuery<ProfileSummary[]>({
    queryKey: ["profile-search", search, myProfileId],
    queryFn: () =>
      customFetch<ProfileSummary[]>(
        `/api/profiles/search?q=${encodeURIComponent(search)}&exclude=${myProfileId}`,
      ),
    enabled: search.length >= 2,
    staleTime: 5000,
  });

  const createSudokuMutation = useMutation({
    mutationFn: (data: {
      challengerId: number;
      challengedId: number;
      difficulty: Difficulty;
      gridSize: SudokuGridSize;
    }) =>
      customFetch<ChallengeDetail>("/api/challenges", { method: "POST", data }),
    onSuccess: (challenge) => {
      queryClient.invalidateQueries({ queryKey: ["challenges"] });
      toast.success(`Sudoku challenge sent to ${selected?.username}!`, {
        description: "You can start playing now — they'll join once they accept.",
      });
      onClose();
      if (challenge.challengerGameId) {
        setLocation(`/game/${challenge.challengerGameId}`);
      }
    },
    onError: () => toast.error("Failed to send challenge"),
  });

  const createMemoryMutation = useMutation({
    mutationFn: (data: {
      challengerId: number;
      challengedId: number;
      gridSize: MemoryGridSize;
    }) =>
      customFetch<MemoryDuelDetail>("/api/memory-duels", { method: "POST", data }),
    onSuccess: (duel) => {
      queryClient.invalidateQueries({ queryKey: ["memory-duels"] });
      toast.success(`Memory Match challenge sent to ${selected?.username}!`, {
        description: "You can start playing now — they'll join once they accept.",
      });
      onClose();
      if (duel.challengerGameId) {
        setLocation(`/memory?duelGameId=${duel.challengerGameId}&gridSize=${duel.gridSize}`);
      }
    },
    onError: () => toast.error("Failed to send challenge"),
  });

  const createJigsawMutation = useMutation({
    mutationFn: (data: {
      challengerId: number;
      challengedId: number | null;
      gridSize: JigsawGridSize;
      level: JigsawLevel;
      imageKey: number;
    }) =>
      customFetch<JigsawChallengeDetail>("/api/jigsaw-challenges", { method: "POST", data }),
    onSuccess: (challenge) => {
      queryClient.invalidateQueries({ queryKey: ["jigsaw-challenges"] });
      if (selected) {
        toast.success(`Jigsaw challenge sent to ${selected?.username}!`, {
          description: "You can start playing now — they'll join once they accept.",
        });
      } else {
        toast.success("Jigsaw challenge link created!", {
          description: "Share the link to find an opponent.",
        });
      }
      onClose();
      if (challenge.challengerGameId) {
        setLocation(`/jigsaw?gridSize=${challenge.gridSize}&level=${challenge.level}&imageKey=${challenge.imageKey}&gameId=${challenge.challengerGameId}&challengeId=${challenge.id}&shareToken=${challenge.shareToken}`);
      }
    },
    onError: () => toast.error("Failed to send challenge"),
  });

  const createWordSearchMutation = useMutation({
    mutationFn: (data: { challengerId: number; challengedId: number; difficulty: WordSearchDifficulty; theme: WordSearchTheme }) =>
      customFetch<WordSearchChallengeDetail>("/api/word-search-challenges", { method: "POST", data }),
    onSuccess: (challenge) => {
      queryClient.invalidateQueries({ queryKey: ["word-search-challenges"] });
      toast.success(`Word Search challenge sent to ${selected?.username}!`, { description: "Play the shared puzzle while they decide." });
      onClose();
      if (challenge.challengerGameId) setLocation(`/word-search?start=1&gameId=${challenge.challengerGameId}&challengeId=${challenge.id}&difficulty=${challenge.difficulty}&theme=${encodeURIComponent(challenge.theme)}&seed=${challenge.seed}`);
    },
    onError: () => toast.error("Failed to send Word Search challenge"),
  });

  const createMinesweeperMutation = useMutation({
    mutationFn: (data: { challengerId: number; challengedId: number; difficulty: MinesweeperDifficulty }) =>
      customFetch<MinesweeperChallengeDetail>("/api/minesweeper-challenges", { method: "POST", data }),
    onSuccess: (challenge) => {
      queryClient.invalidateQueries({ queryKey: ["minesweeper-challenges"] });
      toast.success(`Minesweeper challenge sent to ${selected?.username}!`, { description: "Clear the shared minefield while they decide." });
      onClose();
      if (challenge.gameId) setLocation(`/minesweeper?start=1&gameId=${challenge.gameId}&challengeId=${challenge.id}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
    },
    onError: () => toast.error("Failed to send Minesweeper challenge"),
  });

  const createSlidePuzzleMutation = useMutation({
    mutationFn: (data: { challengerId: number; challengedId: number; difficulty: SlidePuzzleDifficulty; tileStyle: SlidePuzzleTileStyle; themeId?: string | null }) =>
      customFetch<SlidePuzzleChallengeDetail>("/api/slide-puzzle-challenges", { method: "POST", data }),
    onSuccess: (challenge) => {
      queryClient.invalidateQueries({ queryKey: ["slide-puzzle-challenges"] });
      toast.success(`Slide Puzzle challenge sent to ${selected?.username}!`, { description: "Solve the shared scramble while they decide." });
      onClose();
      if (challenge.gameId) {
        const theme = challenge.themeId ? `&theme=${encodeURIComponent(challenge.themeId)}` : "";
        setLocation(`/slide-puzzle?play=1&challengeId=${challenge.id}&gameId=${challenge.gameId}&difficulty=${challenge.difficulty}&style=${challenge.tileStyle}${theme}&seed=${challenge.seed}`);
      }
    },
    onError: () => toast.error("Failed to send Slide Puzzle challenge"),
  });

  const createGame2048Mutation = useMutation({
    mutationFn: (data: { challengerId: number; challengedId: number; difficulty: Game2048Difficulty }) =>
      customFetch<Game2048ChallengeDetail>("/api/game-2048-challenges", { method: "POST", data }),
    onSuccess: (challenge) => {
      queryClient.invalidateQueries({ queryKey: ["game-2048-challenges"] });
      toast.success(`2048 challenge sent to ${selected?.username}!`, { description: "Merge tiles on the shared board while they decide." });
      onClose();
      if (challenge.gameId) {
        setLocation(`/game-2048?play=1&challengeId=${challenge.id}&gameId=${challenge.gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
      }
    },
    onError: () => toast.error("Failed to send 2048 challenge"),
  });

  const createJumbleMutation = useMutation({
    mutationFn: (data: { challengerId: number; challengedId: number; difficulty: JumbleDifficulty }) =>
      customFetch<JumbleChallengeDetail>("/api/jumble-challenges", { method: "POST", data }),
    onSuccess: (challenge) => {
      queryClient.invalidateQueries({ queryKey: ["jumble-challenges"] });
      toast.success(`Jumble Words challenge sent to ${selected?.username}!`, { description: "Unscramble the shared words while they decide." });
      onClose();
      if (challenge.gameId) {
        setLocation(`/jumble?play=1&challengeId=${challenge.id}&gameId=${challenge.gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
      }
    },
    onError: () => toast.error("Failed to send Jumble Words challenge"),
  });

  const createSnakeMutation = useMutation({
    mutationFn: (data: { challengerId: number; challengedId: number; difficulty: SnakeDifficulty }) =>
      customFetch<SnakeChallengeDetail>("/api/snake-challenges", { method: "POST", data }),
    onSuccess: (challenge) => {
      queryClient.invalidateQueries({ queryKey: ["snake-challenges"] });
      toast.success(`Snake challenge sent to ${selected?.username}!`, { description: "Eat the same food while they decide." });
      onClose();
      if (challenge.gameId) {
        setLocation(`/snake?play=1&challengeId=${challenge.id}&gameId=${challenge.gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
      }
    },
    onError: () => toast.error("Failed to send Snake challenge"),
  });

  const createPipeConnectMutation = useMutation({
    mutationFn: (data: { challengerId: number; challengedId: number; difficulty: PipeConnectDifficulty }) =>
      customFetch<PipeConnectChallengeDetail>("/api/pipe-connect-challenges", { method: "POST", data }),
    onSuccess: (challenge) => {
      queryClient.invalidateQueries({ queryKey: ["pipe-connect-challenges"] });
      toast.success(`Pipe Connect challenge sent to ${selected?.username}!`, { description: "Solve the same pipeline while they decide." });
      onClose();
      if (challenge.gameId) {
        setLocation(`/pipe-connect?play=1&challengeId=${challenge.id}&gameId=${challenge.gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
      }
    },
    onError: () => toast.error("Failed to send Pipe Connect challenge"),
  });

  const createBallRollMutation = useMutation({
    mutationFn: (data: { challengerId: number; challengedId: number | null; difficulty: BallRollDifficulty }) =>
      customFetch<BallRollChallengeDetail>("/api/ball-roll-challenges", { method: "POST", data }),
    onSuccess: (challenge) => {
      queryClient.invalidateQueries({ queryKey: ["ball-roll-challenges"] });
      toast.success(`Ball Roll challenge sent${selected ? ` to ${selected.username}` : ""}!`, { description: "Solve the same pipe-rotation puzzle and compare scores." });
      onClose();
      if (challenge.gameId) {
        setLocation(`/ball-roll?play=1&challengeId=${challenge.id}&gameId=${challenge.gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
      }
    },
    onError: () => toast.error("Failed to send Ball Roll challenge"),
  });

  const createMazeMutation = useMutation({
    mutationFn: (data: { challengerId: number; challengedId: number | null; difficulty: MazeDifficulty }) =>
      customFetch<MazeChallengeDetail>("/api/maze-challenges", { method: "POST", data }),
    onSuccess: (challenge) => {
      queryClient.invalidateQueries({ queryKey: ["maze-challenges"] });
      toast.success(`Maze challenge sent${selected ? ` to ${selected.username}` : ""}!`, { description: "Solve the same maze and compare scores." });
      onClose();
      if (challenge.gameId) {
        setLocation(`/maze?play=1&challengeId=${challenge.id}&gameId=${challenge.gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
      }
    },
    onError: () => toast.error("Failed to send Maze challenge"),
  });

  const createLightConnectMutation = useMutation({
    mutationFn: (data: { challengerId: number; challengedId: number; difficulty: LightConnectDifficulty }) =>
      customFetch<LightConnectChallengeDetail>("/api/light-connect-challenges", { method: "POST", data }),
    onSuccess: (challenge) => {
      queryClient.invalidateQueries({ queryKey: ["light-connect-challenges"] });
      toast.success(`Light Connect challenge sent to ${selected?.username}!`, { description: "Light every bulb while they decide." });
      onClose();
      if (challenge.gameId) {
        setLocation(`/light-connect?play=1&challengeId=${challenge.id}&gameId=${challenge.gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
      }
    },
    onError: () => toast.error("Failed to send Light Connect challenge"),
  });

  const createMathsOperatorMutation = useMutation({
    mutationFn: (data: { challengerId: number; challengedId: number; difficulty: MathsOperatorDifficulty }) =>
      customFetch<MathsOperatorChallengeDetail>("/api/maths-operator-challenges", { method: "POST", data }),
    onSuccess: (challenge) => {
      queryClient.invalidateQueries({ queryKey: ["maths-operator-challenges"] });
      toast.success(`Maths Operator challenge sent to ${selected?.username}!`, { description: "Solve the same equations while they decide." });
      onClose();
      if (challenge.gameId) {
        setLocation(`/maths-operator?play=1&challengeId=${challenge.id}&gameId=${challenge.gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
      }
    },
    onError: () => toast.error("Failed to send Maths Operator challenge"),
  });

  const createAptitudeMutation = useMutation({
    mutationFn: (data: { challengerId: number; challengedId: number; difficulty: AptitudeDifficulty }) =>
      customFetch<AptitudeChallengeDetail>("/api/aptitude-challenges", { method: "POST", data }),
    onSuccess: (challenge) => {
      queryClient.invalidateQueries({ queryKey: ["aptitude-challenges"] });
      toast.success(`Aptitude challenge sent to ${selected?.username}!`, { description: "Solve the same questions while they decide." });
      onClose();
      if (challenge.gameId) {
        setLocation(`/aptitude?play=1&challengeId=${challenge.id}&gameId=${challenge.gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
      }
    },
    onError: () => toast.error("Failed to send Aptitude challenge"),
  });

  const createBoxPushMutation = useMutation({
    mutationFn: (data: { challengerId: number; challengedId: number; difficulty: BoxPushDifficulty }) =>
      customFetch<BoxPushChallengeDetail>("/api/box-push-challenges", { method: "POST", data }),
    onSuccess: (challenge) => {
      queryClient.invalidateQueries({ queryKey: ["box-push-challenges"] });
      toast.success(`Box Push challenge sent to ${selected?.username}!`, { description: "Solve the same puzzle while they decide." });
      onClose();
      if (challenge.gameId) {
        setLocation(`/box-push?play=1&challengeId=${challenge.id}&gameId=${challenge.gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
      }
    },
    onError: () => toast.error("Failed to send Box Push challenge"),
  });

  const createLiquidTubeMutation = useMutation({
    mutationFn: (data: { challengerId: number; challengedId: number; difficulty: LiquidTubeDifficulty }) =>
      customFetch<LiquidTubeChallengeDetail>("/api/liquid-tube-challenges", { method: "POST", data }),
    onSuccess: (challenge) => {
      queryClient.invalidateQueries({ queryKey: ["liquid-tube-challenges"] });
      toast.success(`Liquid Tube challenge sent to ${selected?.username}!`, { description: "Solve the same puzzle while they decide." });
      onClose();
      if (challenge.gameId) {
        setLocation(`/liquid-tube?play=1&challengeId=${challenge.id}&gameId=${challenge.gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
      }
    },
    onError: () => toast.error("Failed to send Liquid Tube challenge"),
  });

  const createBallSortMutation = useMutation({
    mutationFn: (data: { challengerId: number; challengedId: number; difficulty: BallSortDifficulty }) =>
      customFetch<BallSortChallengeDetail>("/api/ball-sort-challenges", { method: "POST", data }),
    onSuccess: (challenge) => {
      queryClient.invalidateQueries({ queryKey: ["ball-sort-challenges"] });
      toast.success(`Ball Sort challenge sent to ${selected?.username}!`, { description: "Solve the same puzzle while they decide." });
      onClose();
      if (challenge.gameId) {
        setLocation(`/ball-sort?play=1&challengeId=${challenge.id}&gameId=${challenge.gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
      }
    },
    onError: () => toast.error("Failed to send Ball Sort challenge"),
  });

  const createNumberSumsMutation = useMutation({
    mutationFn: (data: { challengerId: number; challengedId: number; difficulty: NumberSumsDifficulty }) =>
      customFetch<NumberSumsChallengeDetail>("/api/number-sums-challenges", { method: "POST", data }),
    onSuccess: (challenge) => {
      queryClient.invalidateQueries({ queryKey: ["number-sums-challenges"] });
      toast.success(`Number Sums challenge sent to ${selected?.username}!`, { description: "Solve the same puzzle while they decide." });
      onClose();
      if (challenge.gameId) {
        setLocation(`/number-sums?play=1&challengeId=${challenge.id}&gameId=${challenge.gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
      }
    },
    onError: () => toast.error("Failed to send Number Sums challenge"),
  });

  const createNonogramMutation = useMutation({
    mutationFn: (data: { challengerId: number; challengedId: number; difficulty: NonogramDifficulty }) =>
      customFetch<NonogramChallengeDetail>("/api/nonogram-challenges", { method: "POST", data }),
    onSuccess: (challenge) => {
      queryClient.invalidateQueries({ queryKey: ["nonogram-challenges"] });
      toast.success(`Nonogram challenge sent to ${selected?.username}!`, { description: "Solve the same puzzle while they decide." });
      onClose();
      if (challenge.gameId) {
        setLocation(`/nonogram?play=1&challengeId=${challenge.id}&gameId=${challenge.gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
      }
    },
    onError: () => toast.error("Failed to send Nonogram challenge"),
  });

  const createFindNumberMutation = useMutation({
    mutationFn: (data: { challengerId: number; challengedId: number; difficulty: FindNumberDifficulty }) =>
      customFetch<FindNumberChallengeDetail>("/api/find-number-challenges", { method: "POST", data }),
    onSuccess: (challenge) => {
      queryClient.invalidateQueries({ queryKey: ["find-number-challenges"] });
      toast.success(`Find the Number challenge sent to ${selected?.username}!`, { description: "Find the same numbers and compare points." });
      onClose();
      if (challenge.gameId) {
        setLocation(`/find-number?play=1&challengeId=${challenge.id}&gameId=${challenge.gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
      }
    },
    onError: () => toast.error("Failed to send Find the Number challenge"),
  });

  const createSolitaireMutation = useMutation({
    mutationFn: (data: { challengerId: number; challengedId: number; difficulty: SolitaireDifficulty }) =>
      customFetch<SolitaireChallengeDetail>("/api/solitaire-challenges", { method: "POST", data }),
    onSuccess: (challenge) => {
      queryClient.invalidateQueries({ queryKey: ["solitaire-challenges"] });
      toast.success(`Solitaire challenge sent to ${selected?.username}!`, { description: "Play the same deal while they decide." });
      onClose();
      if (challenge.gameId) {
        setLocation(`/solitaire?play=1&challengeId=${challenge.id}&gameId=${challenge.gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
      }
    },
    onError: () => toast.error("Failed to send Solitaire challenge"),
  });

  const createSpiderMutation = useMutation({
    mutationFn: (data: { challengerId: number; challengedId: number; difficulty: SpiderDifficulty }) =>
      customFetch<SpiderChallengeDetail>("/api/spider-challenges", { method: "POST", data }),
    onSuccess: (challenge) => {
      queryClient.invalidateQueries({ queryKey: ["spider-challenges"] });
      toast.success(`Spider challenge sent to ${selected?.username}!`, { description: "Play the same deal while they decide." });
      onClose();
      if (challenge.gameId) {
        setLocation(`/spider?play=1&challengeId=${challenge.id}&gameId=${challenge.gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
      }
    },
    onError: () => toast.error("Failed to send Spider challenge"),
  });

  const createFreecellMutation = useMutation({
    mutationFn: (data: { challengerId: number; challengedId: number; difficulty: FreecellDifficulty }) =>
      customFetch<FreecellChallengeDetail>("/api/freecell-challenges", { method: "POST", data }),
    onSuccess: (challenge) => {
      queryClient.invalidateQueries({ queryKey: ["freecell-challenges"] });
      toast.success(`FreeCell challenge sent to ${selected?.username}!`, { description: "Play the same deal while they decide." });
      onClose();
      if (challenge.gameId) {
        setLocation(`/freecell?play=1&challengeId=${challenge.id}&gameId=${challenge.gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
      }
    },
    onError: () => toast.error("Failed to send FreeCell challenge"),
  });

  const createPyramidMutation = useMutation({
    mutationFn: (data: { challengerId: number; challengedId: number; difficulty: PyramidDifficulty }) =>
      customFetch<PyramidChallengeDetail>("/api/pyramid-challenges", { method: "POST", data }),
    onSuccess: (challenge) => {
      queryClient.invalidateQueries({ queryKey: ["pyramid-challenges"] });
      toast.success(`Pyramid challenge sent to ${selected?.username}!`, { description: "Play the same deal while they decide." });
      onClose();
      if (challenge.gameId) {
        setLocation(`/pyramid?play=1&challengeId=${challenge.id}&gameId=${challenge.gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
      }
    },
    onError: () => toast.error("Failed to send Pyramid challenge"),
  });

  const createTripeaksMutation = useMutation({
    mutationFn: (data: { challengerId: number; challengedId: number; difficulty: TripeaksDifficulty }) =>
      customFetch<TripeaksChallengeDetail>("/api/tripeaks-challenges", { method: "POST", data }),
    onSuccess: (challenge) => {
      queryClient.invalidateQueries({ queryKey: ["tripeaks-challenges"] });
      toast.success(`Tripeaks challenge sent to ${selected?.username}!`, { description: "Play the same deal while they decide." });
      onClose();
      if (challenge.gameId) {
        setLocation(`/tripeaks?play=1&challengeId=${challenge.id}&gameId=${challenge.gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
      }
    },
    onError: () => toast.error("Failed to send Tripeaks challenge"),
  });

  const createCrescentMutation = useMutation({
    mutationFn: (data: { challengerId: number; challengedId: number; difficulty: CrescentDifficulty }) =>
      customFetch<CrescentChallengeDetail>("/api/crescent-challenges", { method: "POST", data }),
    onSuccess: (challenge) => {
      queryClient.invalidateQueries({ queryKey: ["crescent-challenges"] });
      toast.success(`Crescent challenge sent to ${selected?.username}!`, { description: "Play the same deal while they decide." });
      onClose();
      if (challenge.gameId) {
        setLocation(`/crescent?play=1&challengeId=${challenge.id}&gameId=${challenge.gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
      }
    },
    onError: () => toast.error("Failed to send Crescent challenge"),
  });

  const createColorLoopsMutation = useMutation({
    mutationFn: (data: { challengerId: number; challengedId: number; difficulty: ColorLoopsDifficulty }) =>
      customFetch<ColorLoopsChallengeDetail>("/api/color-loops-challenges", { method: "POST", data }),
    onSuccess: (challenge) => {
      queryClient.invalidateQueries({ queryKey: ["color-loops-challenges"] });
      toast.success(`Color Loops challenge sent to ${selected?.username}!`, { description: "Solve the same puzzle while they decide." });
      onClose();
      if (challenge.gameId) {
        setLocation(`/color-loops?play=1&challengeId=${challenge.id}&gameId=${challenge.gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
      }
    },
    onError: () => toast.error("Failed to send Color Loops challenge"),
  });

  const createColorFillMutation = useMutation({
    mutationFn: (data: { challengerId: number; challengedId: number; difficulty: ColorFillDifficulty }) =>
      customFetch<ColorFillChallengeDetail>("/api/color-fill-challenges", { method: "POST", data }),
    onSuccess: (challenge) => {
      queryClient.invalidateQueries({ queryKey: ["color-fill-challenges"] });
      toast.success(`Color Fill challenge sent to ${selected?.username}!`, { description: "Solve the same puzzle while they decide." });
      onClose();
      if (challenge.gameId) {
        setLocation(`/color-fill?play=1&challengeId=${challenge.id}&gameId=${challenge.gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
      }
    },
    onError: () => toast.error("Failed to send Color Fill challenge"),
  });

  const createColorBallsMutation = useMutation({
    mutationFn: (data: { challengerId: number; challengedId: number; difficulty: ColorBallsDifficulty }) =>
      customFetch<ColorBallsChallengeDetail>("/api/color-balls-challenges", { method: "POST", data }),
    onSuccess: (challenge) => {
      queryClient.invalidateQueries({ queryKey: ["color-balls-challenges"] });
      toast.success(`Color Balls challenge sent to ${selected?.username}!`, { description: "Clear the same board while they decide." });
      onClose();
      if (challenge.gameId) {
        setLocation(`/color-balls?play=1&challengeId=${challenge.id}&gameId=${challenge.gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
      }
    },
    onError: () => toast.error("Failed to send Color Balls challenge"),
  });

  const createTensMutation = useMutation({
    mutationFn: (data: { challengerId: number; challengedId: number; difficulty: TensDifficulty }) =>
      customFetch<TensChallengeDetail>("/api/tens-challenges", { method: "POST", data }),
    onSuccess: (challenge) => {
      queryClient.invalidateQueries({ queryKey: ["tens-challenges"] });
      toast.success(`Tens challenge sent to ${selected?.username}!`, { description: "Clear the same board while they decide." });
      onClose();
      if (challenge.gameId) {
        setLocation(`/tens?play=1&challengeId=${challenge.id}&gameId=${challenge.gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
      }
    },
    onError: () => toast.error("Failed to send Tens challenge"),
  });

  const createCrosswordMutation = useMutation({
    mutationFn: (data: { challengerId: number; challengedId: number; difficulty: CrosswordDifficulty }) =>
      customFetch<CrosswordChallengeDetail>("/api/crossword-challenges", { method: "POST", data }),
    onSuccess: (challenge) => {
      queryClient.invalidateQueries({ queryKey: ["crossword-challenges"] });
      toast.success(`Crossword challenge sent to ${selected?.username}!`, { description: "Solve the same puzzle while they decide." });
      onClose();
      if (challenge.gameId) {
        setLocation(`/crossword?play=1&challengeId=${challenge.id}&gameId=${challenge.gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
      }
    },
    onError: () => toast.error("Failed to send Crossword challenge"),
  });

  const createNumberSearchMutation = useMutation({
    mutationFn: (data: { challengerId: number; challengedId: number; difficulty: NumberSearchDifficulty }) =>
      customFetch<NumberSearchChallengeDetail>("/api/number-search-challenges", { method: "POST", data }),
    onSuccess: (challenge) => {
      queryClient.invalidateQueries({ queryKey: ["number-search-challenges"] });
      toast.success(`Number Search challenge sent to ${selected?.username}!`, { description: "Find the same number sequences while they decide." });
      onClose();
      if (challenge.gameId) {
        setLocation(`/number-search?play=1&challengeId=${challenge.id}&gameId=${challenge.gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
      }
    },
    onError: () => toast.error("Failed to send Number Search challenge"),
  });

  const createNumberPathMutation = useMutation({
    mutationFn: (data: { challengerId: number; challengedId: number; difficulty: NumberPathDifficulty }) =>
      customFetch<NumberPathChallengeDetail>("/api/number-path-challenges", { method: "POST", data }),
    onSuccess: (challenge) => {
      queryClient.invalidateQueries({ queryKey: ["number-path-challenges"] });
      toast.success(`Number Path challenge sent to ${selected?.username}!`, { description: "Connect 1 to the last number on the same grid while they decide." });
      onClose();
      if (challenge.gameId) {
        setLocation(`/number-path?play=1&challengeId=${challenge.id}&gameId=${challenge.gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
      }
    },
    onError: () => toast.error("Failed to send Number Path challenge"),
  });

  const createColorConnectMutation = useMutation({
    mutationFn: (data: { challengerId: number; challengedId: number; difficulty: ColorConnectDifficulty }) =>
      customFetch<ColorConnectChallengeDetail>("/api/color-connect-challenges", { method: "POST", data }),
    onSuccess: (challenge) => {
      queryClient.invalidateQueries({ queryKey: ["color-connect-challenges"] });
      toast.success(`Color Connect challenge sent to ${selected?.username}!`, { description: "Connect the same color pairs without crossing lines while they decide." });
      onClose();
      if (challenge.gameId) {
        setLocation(`/color-connect?play=1&challengeId=${challenge.id}&gameId=${challenge.gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
      }
    },
    onError: () => toast.error("Failed to send Color Connect challenge"),
  });

  const createMastermindMutation = useMutation({
    mutationFn: (data: { challengerId: number; challengedId: number; difficulty: MastermindDifficulty }) =>
      customFetch<MastermindChallengeDetail>("/api/mastermind-challenges", { method: "POST", data }),
    onSuccess: (challenge) => {
      queryClient.invalidateQueries({ queryKey: ["mastermind-challenges"] });
      toast.success(`Mastermind challenge sent to ${selected?.username}!`, { description: "Crack the same secret code while they decide." });
      onClose();
      if (challenge.gameId) {
        setLocation(`/mastermind?play=1&challengeId=${challenge.id}&gameId=${challenge.gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
      }
    },
    onError: () => toast.error("Failed to send Mastermind challenge"),
  });

  const createTypingRushMutation = useMutation({
    mutationFn: (data: { challengerId: number; challengedId: number; difficulty: TypingRushDifficulty }) =>
      customFetch<TypingRushChallengeDetail>("/api/typing-rush-challenges", { method: "POST", data }),
    onSuccess: (challenge) => {
      queryClient.invalidateQueries({ queryKey: ["typing-rush-challenges"] });
      toast.success(`Typing Rush challenge sent to ${selected?.username}!`, { description: "Type the same prompts against the clock while they decide." });
      onClose();
      if (challenge.gameId) {
        setLocation(`/typing-rush?play=1&challengeId=${challenge.id}&gameId=${challenge.gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
      }
    },
    onError: () => toast.error("Failed to send Typing Rush challenge"),
  });

  const createShikakuMutation = useMutation({
    mutationFn: (data: { challengerId: number; challengedId: number; difficulty: ShikakuDifficulty }) =>
      customFetch<ShikakuChallengeDetail>("/api/shikaku-challenges", { method: "POST", data }),
    onSuccess: (challenge) => {
      queryClient.invalidateQueries({ queryKey: ["shikaku-challenges"] });
      toast.success(`Shikaku challenge sent to ${selected?.username}!`, { description: "Partition the same puzzle while they decide." });
      onClose();
      if (challenge.gameId) {
        setLocation(`/shikaku?play=1&challengeId=${challenge.id}&gameId=${challenge.gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
      }
    },
    onError: () => toast.error("Failed to send Shikaku challenge"),
  });

  const createRingSortMutation = useMutation({
    mutationFn: (data: { challengerId: number; challengedId: number; difficulty: RingSortDifficulty }) =>
      customFetch<RingSortChallengeDetail>("/api/ring-sort-challenges", { method: "POST", data }),
    onSuccess: (challenge) => {
      queryClient.invalidateQueries({ queryKey: ["ring-sort-challenges"] });
      toast.success(`Ring Sort challenge sent to ${selected?.username}!`, { description: "Solve the same puzzle while they decide." });
      onClose();
      if (challenge.gameId) {
        setLocation(`/ring-sort?play=1&challengeId=${challenge.id}&gameId=${challenge.gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
      }
    },
    onError: () => toast.error("Failed to send Ring Sort challenge"),
  });

  const createBoltSortMutation = useMutation({
    mutationFn: (data: { challengerId: number; challengedId: number; difficulty: BoltSortDifficulty }) =>
      customFetch<BoltSortChallengeDetail>("/api/bolt-sort-challenges", { method: "POST", data }),
    onSuccess: (challenge) => {
      queryClient.invalidateQueries({ queryKey: ["bolt-sort-challenges"] });
      toast.success(`Bolt Sort challenge sent to ${selected?.username}!`, { description: "Solve the same puzzle while they decide." });
      onClose();
      if (challenge.gameId) {
        setLocation(`/bolt-sort?play=1&challengeId=${challenge.id}&gameId=${challenge.gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
      }
    },
    onError: () => toast.error("Failed to send Bolt Sort challenge"),
  });

  const createTrafficJamMutation = useMutation({
    mutationFn: (data: { challengerId: number; challengedId: number; difficulty: TrafficJamDifficulty }) =>
      customFetch<TrafficJamChallengeDetail>("/api/traffic-jam-challenges", { method: "POST", data }),
    onSuccess: (challenge) => {
      queryClient.invalidateQueries({ queryKey: ["traffic-jam-challenges"] });
      toast.success(`Traffic Jam challenge sent to ${selected?.username}!`, { description: "Solve the same puzzle while they decide." });
      onClose();
      if (challenge.gameId) {
        setLocation(`/traffic-jam?play=1&challengeId=${challenge.id}&gameId=${challenge.gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
      }
    },
    onError: () => toast.error("Failed to send Traffic Jam challenge"),
  });

  const createParkingLotMutation = useMutation({
    mutationFn: (data: { challengerId: number; challengedId: number; difficulty: ParkingLotDifficulty }) =>
      customFetch<ParkingLotChallengeDetail>("/api/parking-lot-challenges", { method: "POST", data }),
    onSuccess: (challenge) => {
      queryClient.invalidateQueries({ queryKey: ["parking-lot-challenges"] });
      toast.success(`Parking Lot challenge sent to ${selected?.username}!`, { description: "Solve the same puzzle while they decide." });
      onClose();
      if (challenge.gameId) {
        setLocation(`/parking-lot?play=1&challengeId=${challenge.id}&gameId=${challenge.gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
      }
    },
    onError: () => toast.error("Failed to send Parking Lot challenge"),
  });

  const createAnimalEscapeMutation = useMutation({
    mutationFn: (data: { challengerId: number; challengedId: number; difficulty: AnimalEscapeDifficulty }) =>
      customFetch<AnimalEscapeChallengeDetail>("/api/animal-escape-challenges", { method: "POST", data }),
    onSuccess: (challenge) => {
      queryClient.invalidateQueries({ queryKey: ["animal-escape-challenges"] });
      toast.success(`Animal Escape challenge sent to ${selected?.username}!`, { description: "Solve the same puzzle while they decide." });
      onClose();
      if (challenge.gameId) {
        setLocation(`/animal-escape?play=1&challengeId=${challenge.id}&gameId=${challenge.gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
      }
    },
    onError: () => toast.error("Failed to send Animal Escape challenge"),
  });

  const createMahjongMutation = useMutation({
    mutationFn: (data: { challengerId: number; challengedId: number; level: MahjongLevel }) =>
      customFetch<MahjongChallengeDetail>("/api/mahjong-challenges", { method: "POST", data }),
    onSuccess: (challenge) => {
      queryClient.invalidateQueries({ queryKey: ["mahjong-challenges"] });
      toast.success(`Mahjong challenge sent to ${selected?.username}!`, { description: "Clear the same tile layout while they decide." });
      onClose();
      if (challenge.gameId) {
        setLocation(`/mahjong?play=1&challengeId=${challenge.id}&gameId=${challenge.gameId}&level=${challenge.level}&seed=${challenge.seed}`);
      }
    },
    onError: () => toast.error("Failed to send Mahjong challenge"),
  });

  const createOddImageMutation = useMutation({
    mutationFn: (data: { challengerId: number; challengedId: number; level: OddImageLevel; theme: string }) =>
      customFetch<OddImageChallengeDetail>("/api/odd-image-challenges", { method: "POST", data }),
    onSuccess: (challenge) => {
      queryClient.invalidateQueries({ queryKey: ["odd-image-challenges"] });
      toast.success(`Odd Images challenge sent to ${selected?.username}!`, { description: "Find the shared odd images while they decide." });
      onClose();
      if (challenge.gameId) {
        setLocation(`/odd-images?play=1&challengeId=${challenge.id}&gameId=${challenge.gameId}&level=${challenge.level}&theme=${encodeURIComponent(challenge.theme)}&seed=${challenge.seed}`);
      }
    },
    onError: () => toast.error("Failed to send Odd Images challenge"),
  });

  const createMemoryOrderMutation = useMutation({
    mutationFn: (data: { challengerId: number; challengedId: number; level: MemoryOrderLevel; theme: string }) =>
      customFetch<MemoryOrderChallengeDetail>("/api/memory-order-challenges", { method: "POST", data }),
    onSuccess: (challenge) => {
      queryClient.invalidateQueries({ queryKey: ["memory-order-challenges"] });
      toast.success(`Memory Order challenge sent to ${selected?.username}!`, { description: "Recall the shared image sequence while they decide." });
      onClose();
      if (challenge.gameId) {
        setLocation(`/memory-order?play=1&challengeId=${challenge.id}&gameId=${challenge.gameId}&level=${challenge.level}&theme=${encodeURIComponent(challenge.theme)}&seed=${challenge.seed}`);
      }
    },
    onError: () => toast.error("Failed to send Memory Order challenge"),
  });

  const createRubiksMutation = useMutation({
    mutationFn: (data: { challengerId: number; challengedId: number; puzzle: RubiksPuzzle }) =>
      customFetch<RubiksChallengeDetail>("/api/rubiks-challenges", { method: "POST", data }),
    onSuccess: (challenge) => {
      queryClient.invalidateQueries({ queryKey: ["rubiks-challenges"] });
      toast.success(`Rubik's Cube challenge sent to ${selected?.username}!`, { description: "Solve the shared scramble while they decide." });
      onClose();
      setLocation(`/rubiks?challengeId=${challenge.id}`);
    },
    onError: () => toast.error("Failed to send Rubik's Cube challenge"),
  });

  const createQuizMutation = useMutation({
    mutationFn: (data: { challengerId: number; challengedId: number; subject: QuizSubject; level: QuizLevel }) =>
      customFetch<QuizChallengeDetail>("/api/quiz-challenges", { method: "POST", data }),
    onSuccess: (challenge) => {
      queryClient.invalidateQueries({ queryKey: ["quiz-challenges"] });
      toast.success(`${QUIZ_SUBJECTS[challenge.subject]?.name ?? "Quiz"} challenge sent to ${selected?.username}!`, { description: "Answer the shared quiz while they decide." });
      onClose();
      if (challenge.gameId) {
        setLocation(`/quiz/${challenge.subject}?play=1&challengeId=${challenge.id}&gameId=${challenge.gameId}&level=${challenge.level}&seed=${challenge.seed}`);
      }
    },
    onError: () => toast.error("Failed to send Quiz challenge"),
  });

  // Open (shareable) challenge mutation — no specific opponent. Every game's
  // challenge endpoint accepts an optional challengedId; omitting it creates
  // an open challenge with a shareToken.
  const openChallengeMutation = useMutation({
    mutationFn: (vars: { endpoint: string; data: Record<string, unknown>; queryKey: string; gameType: GameType }) =>
      customFetch<{ shareToken?: string | null; challengerGameId?: number | null; gameId?: number | null }>(vars.endpoint, { method: "POST", data: vars.data }),
    onSuccess: (challenge, vars) => {
      queryClient.invalidateQueries({ queryKey: [vars.queryKey] });
      onClose();
      const gameId = challenge.challengerGameId ?? challenge.gameId ?? null;
      if (challenge.shareToken && gameId != null) {
        onShareCreated?.({
          token: challenge.shareToken,
          gameId,
          gameType: vars.gameType,
        });
      }
    },
    onError: () => toast.error("Failed to create challenge link"),
  });

  const handleSend = () => {
    if (!selected) return;
    if (gameType === "sudoku") {
      const validSize = sudokuSizes.some(o => o.value === sudokuGridSize)
        ? sudokuGridSize
        : (sudokuSizes[0]?.value ?? 9);
      createSudokuMutation.mutate({
        challengerId: myProfileId,
        challengedId: selected.id,
        difficulty,
        gridSize: validSize,
      });
    } else if (gameType === "memory") {
      const validSize = memorySizes.some(o => o.value === memoryGridSize)
        ? memoryGridSize
        : (memorySizes[0]?.value ?? 4);
      createMemoryMutation.mutate({
        challengerId: myProfileId,
        challengedId: selected.id,
        gridSize: validSize,
      });
    } else if (gameType === "jigsaw") {
      const validSize = jigsawSizes.some(o => o.value === jigsawGridSize)
        ? jigsawGridSize
        : (jigsawSizes[0]?.value ?? 2);
      createJigsawMutation.mutate({
        challengerId: myProfileId,
        challengedId: selected.id,
        gridSize: validSize,
        level: 2,
        imageKey: jigsawImageKey,
      });
    } else if (gameType === "word-search") {
      createWordSearchMutation.mutate({ challengerId: myProfileId, challengedId: selected.id, difficulty: wordSearchDifficulty, theme: wordSearchTheme });
    } else if (gameType === "minesweeper") {
      createMinesweeperMutation.mutate({ challengerId: myProfileId, challengedId: selected.id, difficulty: minesweeperDifficulty });
    } else if (gameType === "slide-puzzle") {
      const validDifficulty = slidePuzzleLevels.includes(slidePuzzleDifficulty) ? slidePuzzleDifficulty : (slidePuzzleLevels[0] ?? "3x3");
      createSlidePuzzleMutation.mutate({ challengerId: myProfileId, challengedId: selected.id, difficulty: validDifficulty, tileStyle: slidePuzzleTileStyle, themeId: slidePuzzleTileStyle === "icons" ? (imageThemeIds.includes(slidePuzzleThemeId ?? "") ? slidePuzzleThemeId : defaultImageThemeId) : null });
    } else if (gameType === "game-2048") {
      const validDifficulty = game2048Levels.includes(game2048Difficulty) ? game2048Difficulty : (game2048Levels[0] ?? "4x4");
      createGame2048Mutation.mutate({ challengerId: myProfileId, challengedId: selected.id, difficulty: validDifficulty });
    } else if (gameType === "jumble") {
      const validDifficulty = jumbleLevels.includes(jumbleDifficulty) ? jumbleDifficulty : (jumbleLevels[0] ?? "medium");
      createJumbleMutation.mutate({ challengerId: myProfileId, challengedId: selected.id, difficulty: validDifficulty });
    } else if (gameType === "snake") {
      const validDifficulty = snakeLevels.includes(snakeDifficulty) ? snakeDifficulty : (snakeLevels[0] ?? "classic");
      createSnakeMutation.mutate({ challengerId: myProfileId, challengedId: selected.id, difficulty: validDifficulty });
    } else if (gameType === "pipe-connect") {
      const validDifficulty = pipeConnectLevels.includes(pipeConnectDifficulty) ? pipeConnectDifficulty : (pipeConnectLevels[0] ?? "easy");
      createPipeConnectMutation.mutate({ challengerId: myProfileId, challengedId: selected.id, difficulty: validDifficulty });
    } else if (gameType === "ball-roll") {
      const validDifficulty = ballRollLevels.includes(ballRollDifficulty) ? ballRollDifficulty : (ballRollLevels[0] ?? "easy");
      createBallRollMutation.mutate({ challengerId: myProfileId, challengedId: selected?.id ?? null, difficulty: validDifficulty });
    } else if (gameType === "maze") {
      const validDifficulty = mazeLevels.includes(mazeDifficulty) ? mazeDifficulty : (mazeLevels[0] ?? "easy");
      createMazeMutation.mutate({ challengerId: myProfileId, challengedId: selected?.id ?? null, difficulty: validDifficulty });
    } else if (gameType === "maths-operator") {
      const validDifficulty = mathsOperatorLevels.includes(mathsOperatorDifficulty) ? mathsOperatorDifficulty : (mathsOperatorLevels[0] ?? "easy");
      createMathsOperatorMutation.mutate({ challengerId: myProfileId, challengedId: selected.id, difficulty: validDifficulty });
    } else if (gameType === "light-connect") {
      const validDifficulty = lightConnectLevels.includes(lightConnectDifficulty) ? lightConnectDifficulty : (lightConnectLevels[0] ?? "easy");
      createLightConnectMutation.mutate({ challengerId: myProfileId, challengedId: selected.id, difficulty: validDifficulty });
    } else if (gameType === "aptitude") {
      const validDifficulty = aptitudeLevels.includes(aptitudeDifficulty) ? aptitudeDifficulty : (aptitudeLevels[0] ?? "easy");
      createAptitudeMutation.mutate({ challengerId: myProfileId, challengedId: selected.id, difficulty: validDifficulty });
    } else if (gameType === "box-push") {
      const validDifficulty = boxPushLevels.includes(boxPushDifficulty) ? boxPushDifficulty : (boxPushLevels[0] ?? "easy");
      createBoxPushMutation.mutate({ challengerId: myProfileId, challengedId: selected.id, difficulty: validDifficulty });
    } else if (gameType === "liquid-tube") {
      const validDifficulty = liquidTubeLevels.includes(liquidTubeDifficulty) ? liquidTubeDifficulty : (liquidTubeLevels[0] ?? "easy");
      createLiquidTubeMutation.mutate({ challengerId: myProfileId, challengedId: selected.id, difficulty: validDifficulty });
    } else if (gameType === "ball-sort") {
      const validDifficulty = ballSortLevels.includes(ballSortDifficulty) ? ballSortDifficulty : (ballSortLevels[0] ?? "easy");
      createBallSortMutation.mutate({ challengerId: myProfileId, challengedId: selected.id, difficulty: validDifficulty });
    } else if (gameType === "number-sums") {
      const validDifficulty = numberSumsLevels.includes(numberSumsDifficulty) ? numberSumsDifficulty : (numberSumsLevels[0] ?? "easy");
      createNumberSumsMutation.mutate({ challengerId: myProfileId, challengedId: selected.id, difficulty: validDifficulty });
    } else if (gameType === "nonogram") {
      const validDifficulty = nonogramLevels.includes(nonogramDifficulty) ? nonogramDifficulty : (nonogramLevels[0] ?? "easy");
      createNonogramMutation.mutate({ challengerId: myProfileId, challengedId: selected.id, difficulty: validDifficulty });
    } else if (gameType === "find-number") {
      const validDifficulty = findNumberLevels.includes(findNumberDifficulty) ? findNumberDifficulty : (findNumberLevels[0] ?? "easy");
      createFindNumberMutation.mutate({ challengerId: myProfileId, challengedId: selected.id, difficulty: validDifficulty });
    } else if (gameType === "solitaire") {
      const validDifficulty = solitaireLevels.includes(solitaireDifficulty) ? solitaireDifficulty : (solitaireLevels[0] ?? "easy");
      createSolitaireMutation.mutate({ challengerId: myProfileId, challengedId: selected.id, difficulty: validDifficulty });
    } else if (gameType === "spider") {
      const validDifficulty = spiderLevels.includes(spiderDifficulty) ? spiderDifficulty : (spiderLevels[0] ?? "easy");
      createSpiderMutation.mutate({ challengerId: myProfileId, challengedId: selected.id, difficulty: validDifficulty });
    } else if (gameType === "freecell") {
      const validDifficulty = freecellLevels.includes(freecellDifficulty) ? freecellDifficulty : (freecellLevels[0] ?? "easy");
      createFreecellMutation.mutate({ challengerId: myProfileId, challengedId: selected.id, difficulty: validDifficulty });
    } else if (gameType === "pyramid") {
      const validDifficulty = pyramidLevels.includes(pyramidDifficulty) ? pyramidDifficulty : (pyramidLevels[0] ?? "easy");
      createPyramidMutation.mutate({ challengerId: myProfileId, challengedId: selected.id, difficulty: validDifficulty });
    } else if (gameType === "tripeaks") {
      const validDifficulty = tripeaksLevels.includes(tripeaksDifficulty) ? tripeaksDifficulty : (tripeaksLevels[0] ?? "easy");
      createTripeaksMutation.mutate({ challengerId: myProfileId, challengedId: selected.id, difficulty: validDifficulty });
    } else if (gameType === "crescent") {
      const validDifficulty = crescentLevels.includes(crescentDifficulty) ? crescentDifficulty : (crescentLevels[0] ?? "easy");
      createCrescentMutation.mutate({ challengerId: myProfileId, challengedId: selected.id, difficulty: validDifficulty });
    } else if (gameType === "color-loops") {
      const validDifficulty = colorLoopsLevels.includes(colorLoopsDifficulty) ? colorLoopsDifficulty : (colorLoopsLevels[0] ?? "easy");
      createColorLoopsMutation.mutate({ challengerId: myProfileId, challengedId: selected.id, difficulty: validDifficulty });
    } else if (gameType === "color-fill") {
      const validDifficulty = colorFillLevels.includes(colorFillDifficulty) ? colorFillDifficulty : (colorFillLevels[0] ?? "easy");
      createColorFillMutation.mutate({ challengerId: myProfileId, challengedId: selected.id, difficulty: validDifficulty });
    } else if (gameType === "color-balls") {
      const validDifficulty = colorBallsLevels.includes(colorBallsDifficulty) ? colorBallsDifficulty : (colorBallsLevels[0] ?? "easy");
      createColorBallsMutation.mutate({ challengerId: myProfileId, challengedId: selected.id, difficulty: validDifficulty });
    } else if (gameType === "tens") {
      const validDifficulty = tensLevels.includes(tensDifficulty) ? tensDifficulty : (tensLevels[0] ?? "easy");
      createTensMutation.mutate({ challengerId: myProfileId, challengedId: selected.id, difficulty: validDifficulty });
    } else if (gameType === "crossword") {
      const validDifficulty = crosswordLevels.includes(crosswordDifficulty) ? crosswordDifficulty : (crosswordLevels[0] ?? "easy");
      createCrosswordMutation.mutate({ challengerId: myProfileId, challengedId: selected.id, difficulty: validDifficulty });
    } else if (gameType === "number-search") {
      const validDifficulty = numberSearchLevels.includes(numberSearchDifficulty) ? numberSearchDifficulty : (numberSearchLevels[0] ?? "easy");
      createNumberSearchMutation.mutate({ challengerId: myProfileId, challengedId: selected.id, difficulty: validDifficulty });
    } else if (gameType === "number-path") {
      const validDifficulty = numberPathLevels.includes(numberPathDifficulty) ? numberPathDifficulty : (numberPathLevels[0] ?? "easy");
      createNumberPathMutation.mutate({ challengerId: myProfileId, challengedId: selected.id, difficulty: validDifficulty });
    } else if (gameType === "typing-rush") {
      const validDifficulty = typingRushLevels.includes(typingRushDifficulty) ? typingRushDifficulty : (typingRushLevels[0] ?? "easy");
      createTypingRushMutation.mutate({ challengerId: myProfileId, challengedId: selected.id, difficulty: validDifficulty });
    } else if (gameType === "color-connect") {
      const validDifficulty = colorConnectLevels.includes(colorConnectDifficulty) ? colorConnectDifficulty : (colorConnectLevels[0] ?? "easy");
      createColorConnectMutation.mutate({ challengerId: myProfileId, challengedId: selected.id, difficulty: validDifficulty });
    } else if (gameType === "mastermind") {
      const validDifficulty = mastermindLevels.includes(mastermindDifficulty) ? mastermindDifficulty : (mastermindLevels[0] ?? "easy");
      createMastermindMutation.mutate({ challengerId: myProfileId, challengedId: selected.id, difficulty: validDifficulty });
    } else if (gameType === "shikaku") {
      const validDifficulty = shikakuLevels.includes(shikakuDifficulty) ? shikakuDifficulty : (shikakuLevels[0] ?? "easy");
      createShikakuMutation.mutate({ challengerId: myProfileId, challengedId: selected.id, difficulty: validDifficulty });
    } else if (gameType === "bolt-sort") {
      const validDifficulty = boltSortLevels.includes(boltSortDifficulty) ? boltSortDifficulty : (boltSortLevels[0] ?? "easy");
      createBoltSortMutation.mutate({ challengerId: myProfileId, challengedId: selected.id, difficulty: validDifficulty });
    } else if (gameType === "traffic-jam") {
      const validDifficulty = trafficJamLevels.includes(trafficJamDifficulty) ? trafficJamDifficulty : (trafficJamLevels[0] ?? "easy");
      createTrafficJamMutation.mutate({ challengerId: myProfileId, challengedId: selected.id, difficulty: validDifficulty });
    } else if (gameType === "parking-lot") {
      const validDifficulty = parkingLotLevels.includes(parkingLotDifficulty) ? parkingLotDifficulty : (parkingLotLevels[0] ?? "easy");
      createParkingLotMutation.mutate({ challengerId: myProfileId, challengedId: selected.id, difficulty: validDifficulty });
    } else if (gameType === "animal-escape") {
      const validDifficulty = animalEscapeLevels.includes(animalEscapeDifficulty) ? animalEscapeDifficulty : (animalEscapeLevels[0] ?? "easy");
      createAnimalEscapeMutation.mutate({ challengerId: myProfileId, challengedId: selected.id, difficulty: validDifficulty });
    } else if (gameType === "ring-sort") {
      const validDifficulty = ringSortLevels.includes(ringSortDifficulty) ? ringSortDifficulty : (ringSortLevels[0] ?? "easy");
      createRingSortMutation.mutate({ challengerId: myProfileId, challengedId: selected.id, difficulty: validDifficulty });
    } else if (gameType === "mahjong") {
      const validLevel = mahjongLevels.includes(mahjongLevel) ? mahjongLevel : (mahjongLevels[0] ?? "easy");
      createMahjongMutation.mutate({ challengerId: myProfileId, challengedId: selected.id, level: validLevel });
    } else if (gameType === "odd-images") {
      const validLevel = oddImageLevels.includes(oddImageLevel) ? oddImageLevel : (oddImageLevels[0] ?? "easy");
      createOddImageMutation.mutate({ challengerId: myProfileId, challengedId: selected.id, level: validLevel, theme: imageThemeIds.includes(oddImageTheme) ? oddImageTheme : defaultImageThemeId });
    } else if (gameType === "memory-order") {
      const validLevel = memoryOrderLevels.includes(memoryOrderLevel) ? memoryOrderLevel : (memoryOrderLevels[0] ?? "easy");
      createMemoryOrderMutation.mutate({ challengerId: myProfileId, challengedId: selected.id, level: validLevel, theme: imageThemeIds.includes(memoryOrderTheme) ? memoryOrderTheme : defaultImageThemeId });
    } else if (gameType === "rubiks") {
      createRubiksMutation.mutate({ challengerId: myProfileId, challengedId: selected.id, puzzle: rubiksPuzzle });
    } else if (quizGameSubject) {
      const validLevel = quizLevels.includes(quizLevel) ? quizLevel : (quizLevels[0] ?? "easy");
      createQuizMutation.mutate({ challengerId: myProfileId, challengedId: selected.id, subject: quizGameSubject, level: validLevel });
    }
  };

  const handleCreateLink = () => {
    const challengerId = myProfileId;
    let endpoint = "";
    let data: Record<string, unknown> = { challengerId };
    let queryKey = "";

    if (gameType === "sudoku") {
      const validSize = sudokuSizes.some(o => o.value === sudokuGridSize) ? sudokuGridSize : (sudokuSizes[0]?.value ?? 9);
      endpoint = "/api/challenges"; queryKey = "challenges";
      data = { ...data, difficulty, gridSize: validSize };
    } else if (gameType === "memory") {
      const validSize = memorySizes.some(o => o.value === memoryGridSize) ? memoryGridSize : (memorySizes[0]?.value ?? 4);
      endpoint = "/api/memory-duels"; queryKey = "memory-duels";
      data = { ...data, gridSize: validSize };
    } else if (gameType === "jigsaw") {
      const validSize = jigsawSizes.some(o => o.value === jigsawGridSize) ? jigsawGridSize : (jigsawSizes[0]?.value ?? 2);
      endpoint = "/api/jigsaw-challenges"; queryKey = "jigsaw-challenges";
      data = { ...data, gridSize: validSize, level: 2, imageKey: jigsawImageKey };
    } else if (gameType === "word-search") {
      endpoint = "/api/word-search-challenges"; queryKey = "word-search-challenges";
      data = { ...data, difficulty: wordSearchDifficulty, theme: wordSearchTheme };
    } else if (gameType === "minesweeper") {
      endpoint = "/api/minesweeper-challenges"; queryKey = "minesweeper-challenges";
      data = { ...data, difficulty: minesweeperDifficulty };
    } else if (gameType === "slide-puzzle") {
      const validDifficulty = slidePuzzleLevels.includes(slidePuzzleDifficulty) ? slidePuzzleDifficulty : (slidePuzzleLevels[0] ?? "3x3");
      endpoint = "/api/slide-puzzle-challenges"; queryKey = "slide-puzzle-challenges";
      data = { ...data, difficulty: validDifficulty, tileStyle: slidePuzzleTileStyle, themeId: slidePuzzleTileStyle === "icons" ? (imageThemeIds.includes(slidePuzzleThemeId ?? "") ? slidePuzzleThemeId : defaultImageThemeId) : null };
    } else if (gameType === "game-2048") {
      const validDifficulty = game2048Levels.includes(game2048Difficulty) ? game2048Difficulty : (game2048Levels[0] ?? "4x4");
      endpoint = "/api/game-2048-challenges"; queryKey = "game-2048-challenges";
      data = { ...data, difficulty: validDifficulty };
    } else if (gameType === "jumble") {
      const validDifficulty = jumbleLevels.includes(jumbleDifficulty) ? jumbleDifficulty : (jumbleLevels[0] ?? "medium");
      endpoint = "/api/jumble-challenges"; queryKey = "jumble-challenges";
      data = { ...data, difficulty: validDifficulty };
    } else if (gameType === "snake") {
      const validDifficulty = snakeLevels.includes(snakeDifficulty) ? snakeDifficulty : (snakeLevels[0] ?? "classic");
      endpoint = "/api/snake-challenges"; queryKey = "snake-challenges";
      data = { ...data, difficulty: validDifficulty };
    } else if (gameType === "pipe-connect") {
      const validDifficulty = pipeConnectLevels.includes(pipeConnectDifficulty) ? pipeConnectDifficulty : (pipeConnectLevels[0] ?? "easy");
      endpoint = "/api/pipe-connect-challenges"; queryKey = "pipe-connect-challenges";
      data = { ...data, difficulty: validDifficulty };
    } else if (gameType === "ball-roll") {
      const validDifficulty = ballRollLevels.includes(ballRollDifficulty) ? ballRollDifficulty : (ballRollLevels[0] ?? "easy");
      endpoint = "/api/ball-roll-challenges"; queryKey = "ball-roll-challenges";
      data = { ...data, difficulty: validDifficulty };
    } else if (gameType === "maze") {
      const validDifficulty = mazeLevels.includes(mazeDifficulty) ? mazeDifficulty : (mazeLevels[0] ?? "easy");
      endpoint = "/api/maze-challenges"; queryKey = "maze-challenges";
      data = { ...data, difficulty: validDifficulty };
    } else if (gameType === "maths-operator") {
      const validDifficulty = mathsOperatorLevels.includes(mathsOperatorDifficulty) ? mathsOperatorDifficulty : (mathsOperatorLevels[0] ?? "easy");
      endpoint = "/api/maths-operator-challenges"; queryKey = "maths-operator-challenges";
      data = { ...data, difficulty: validDifficulty };
    } else if (gameType === "light-connect") {
      const validDifficulty = lightConnectLevels.includes(lightConnectDifficulty) ? lightConnectDifficulty : (lightConnectLevels[0] ?? "easy");
      endpoint = "/api/light-connect-challenges"; queryKey = "light-connect-challenges";
      data = { ...data, difficulty: validDifficulty };
    } else if (gameType === "aptitude") {
      const validDifficulty = aptitudeLevels.includes(aptitudeDifficulty) ? aptitudeDifficulty : (aptitudeLevels[0] ?? "easy");
      endpoint = "/api/aptitude-challenges"; queryKey = "aptitude-challenges";
      data = { ...data, difficulty: validDifficulty };
    } else if (gameType === "box-push") {
      const validDifficulty = boxPushLevels.includes(boxPushDifficulty) ? boxPushDifficulty : (boxPushLevels[0] ?? "easy");
      endpoint = "/api/box-push-challenges"; queryKey = "box-push-challenges";
      data = { ...data, difficulty: validDifficulty };
    } else if (gameType === "liquid-tube") {
      const validDifficulty = liquidTubeLevels.includes(liquidTubeDifficulty) ? liquidTubeDifficulty : (liquidTubeLevels[0] ?? "easy");
      endpoint = "/api/liquid-tube-challenges"; queryKey = "liquid-tube-challenges";
      data = { ...data, difficulty: validDifficulty };
    } else if (gameType === "ball-sort") {
      const validDifficulty = ballSortLevels.includes(ballSortDifficulty) ? ballSortDifficulty : (ballSortLevels[0] ?? "easy");
      endpoint = "/api/ball-sort-challenges"; queryKey = "ball-sort-challenges";
      data = { ...data, difficulty: validDifficulty };
    } else if (gameType === "number-sums") {
      const validDifficulty = numberSumsLevels.includes(numberSumsDifficulty) ? numberSumsDifficulty : (numberSumsLevels[0] ?? "easy");
      endpoint = "/api/number-sums-challenges"; queryKey = "number-sums-challenges";
      data = { ...data, difficulty: validDifficulty };
    } else if (gameType === "nonogram") {
      const validDifficulty = nonogramLevels.includes(nonogramDifficulty) ? nonogramDifficulty : (nonogramLevels[0] ?? "easy");
      endpoint = "/api/nonogram-challenges"; queryKey = "nonogram-challenges";
      data = { ...data, difficulty: validDifficulty };
    } else if (gameType === "find-number") {
      const validDifficulty = findNumberLevels.includes(findNumberDifficulty) ? findNumberDifficulty : (findNumberLevels[0] ?? "easy");
      endpoint = "/api/find-number-challenges"; queryKey = "find-number-challenges";
      data = { ...data, difficulty: validDifficulty };
    } else if (gameType === "solitaire") {
      const validDifficulty = solitaireLevels.includes(solitaireDifficulty) ? solitaireDifficulty : (solitaireLevels[0] ?? "easy");
      endpoint = "/api/solitaire-challenges"; queryKey = "solitaire-challenges";
      data = { ...data, difficulty: validDifficulty };
    } else if (gameType === "spider") {
      const validDifficulty = spiderLevels.includes(spiderDifficulty) ? spiderDifficulty : (spiderLevels[0] ?? "easy");
      endpoint = "/api/spider-challenges"; queryKey = "spider-challenges";
      data = { ...data, difficulty: validDifficulty };
    } else if (gameType === "freecell") {
      const validDifficulty = freecellLevels.includes(freecellDifficulty) ? freecellDifficulty : (freecellLevels[0] ?? "easy");
      endpoint = "/api/freecell-challenges"; queryKey = "freecell-challenges";
      data = { ...data, difficulty: validDifficulty };
    } else if (gameType === "pyramid") {
      const validDifficulty = pyramidLevels.includes(pyramidDifficulty) ? pyramidDifficulty : (pyramidLevels[0] ?? "easy");
      endpoint = "/api/pyramid-challenges"; queryKey = "pyramid-challenges";
      data = { ...data, difficulty: validDifficulty };
    } else if (gameType === "tripeaks") {
      const validDifficulty = tripeaksLevels.includes(tripeaksDifficulty) ? tripeaksDifficulty : (tripeaksLevels[0] ?? "easy");
      endpoint = "/api/tripeaks-challenges"; queryKey = "tripeaks-challenges";
      data = { ...data, difficulty: validDifficulty };
    } else if (gameType === "crescent") {
      const validDifficulty = crescentLevels.includes(crescentDifficulty) ? crescentDifficulty : (crescentLevels[0] ?? "easy");
      endpoint = "/api/crescent-challenges"; queryKey = "crescent-challenges";
      data = { ...data, difficulty: validDifficulty };
    } else if (gameType === "color-loops") {
      const validDifficulty = colorLoopsLevels.includes(colorLoopsDifficulty) ? colorLoopsDifficulty : (colorLoopsLevels[0] ?? "easy");
      endpoint = "/api/color-loops-challenges"; queryKey = "color-loops-challenges";
      data = { ...data, difficulty: validDifficulty };
    } else if (gameType === "color-fill") {
      const validDifficulty = colorFillLevels.includes(colorFillDifficulty) ? colorFillDifficulty : (colorFillLevels[0] ?? "easy");
      endpoint = "/api/color-fill-challenges"; queryKey = "color-fill-challenges";
      data = { ...data, difficulty: validDifficulty };
    } else if (gameType === "color-balls") {
      const validDifficulty = colorBallsLevels.includes(colorBallsDifficulty) ? colorBallsDifficulty : (colorBallsLevels[0] ?? "easy");
      endpoint = "/api/color-balls-challenges"; queryKey = "color-balls-challenges";
      data = { ...data, difficulty: validDifficulty };
    } else if (gameType === "tens") {
      const validDifficulty = tensLevels.includes(tensDifficulty) ? tensDifficulty : (tensLevels[0] ?? "easy");
      endpoint = "/api/tens-challenges"; queryKey = "tens-challenges";
      data = { ...data, difficulty: validDifficulty };
    } else if (gameType === "crossword") {
      const validDifficulty = crosswordLevels.includes(crosswordDifficulty) ? crosswordDifficulty : (crosswordLevels[0] ?? "easy");
      endpoint = "/api/crossword-challenges"; queryKey = "crossword-challenges";
      data = { ...data, difficulty: validDifficulty };
    } else if (gameType === "number-search") {
      const validDifficulty = numberSearchLevels.includes(numberSearchDifficulty) ? numberSearchDifficulty : (numberSearchLevels[0] ?? "easy");
      endpoint = "/api/number-search-challenges"; queryKey = "number-search-challenges";
      data = { ...data, difficulty: validDifficulty };
    } else if (gameType === "number-path") {
      const validDifficulty = numberPathLevels.includes(numberPathDifficulty) ? numberPathDifficulty : (numberPathLevels[0] ?? "easy");
      endpoint = "/api/number-path-challenges"; queryKey = "number-path-challenges";
      data = { ...data, difficulty: validDifficulty };
    } else if (gameType === "typing-rush") {
      const validDifficulty = typingRushLevels.includes(typingRushDifficulty) ? typingRushDifficulty : (typingRushLevels[0] ?? "easy");
      endpoint = "/api/typing-rush-challenges"; queryKey = "typing-rush-challenges";
      data = { ...data, difficulty: validDifficulty };
    } else if (gameType === "color-connect") {
      const validDifficulty = colorConnectLevels.includes(colorConnectDifficulty) ? colorConnectDifficulty : (colorConnectLevels[0] ?? "easy");
      endpoint = "/api/color-connect-challenges"; queryKey = "color-connect-challenges";
      data = { ...data, difficulty: validDifficulty };
    } else if (gameType === "mastermind") {
      const validDifficulty = mastermindLevels.includes(mastermindDifficulty) ? mastermindDifficulty : (mastermindLevels[0] ?? "easy");
      endpoint = "/api/mastermind-challenges"; queryKey = "mastermind-challenges";
      data = { ...data, difficulty: validDifficulty };
    } else if (gameType === "shikaku") {
      const validDifficulty = shikakuLevels.includes(shikakuDifficulty) ? shikakuDifficulty : (shikakuLevels[0] ?? "easy");
      endpoint = "/api/shikaku-challenges"; queryKey = "shikaku-challenges";
      data = { ...data, difficulty: validDifficulty };
    } else if (gameType === "bolt-sort") {
      const validDifficulty = boltSortLevels.includes(boltSortDifficulty) ? boltSortDifficulty : (boltSortLevels[0] ?? "easy");
      endpoint = "/api/bolt-sort-challenges"; queryKey = "bolt-sort-challenges";
      data = { ...data, difficulty: validDifficulty };
    } else if (gameType === "traffic-jam") {
      const validDifficulty = trafficJamLevels.includes(trafficJamDifficulty) ? trafficJamDifficulty : (trafficJamLevels[0] ?? "easy");
      endpoint = "/api/traffic-jam-challenges"; queryKey = "traffic-jam-challenges";
      data = { ...data, difficulty: validDifficulty };
    } else if (gameType === "parking-lot") {
      const validDifficulty = parkingLotLevels.includes(parkingLotDifficulty) ? parkingLotDifficulty : (parkingLotLevels[0] ?? "easy");
      endpoint = "/api/parking-lot-challenges"; queryKey = "parking-lot-challenges";
      data = { ...data, difficulty: validDifficulty };
    } else if (gameType === "animal-escape") {
      const validDifficulty = animalEscapeLevels.includes(animalEscapeDifficulty) ? animalEscapeDifficulty : (animalEscapeLevels[0] ?? "easy");
      endpoint = "/api/animal-escape-challenges"; queryKey = "animal-escape-challenges";
      data = { ...data, difficulty: validDifficulty };
    } else if (gameType === "ring-sort") {
      const validDifficulty = ringSortLevels.includes(ringSortDifficulty) ? ringSortDifficulty : (ringSortLevels[0] ?? "easy");
      endpoint = "/api/ring-sort-challenges"; queryKey = "ring-sort-challenges";
      data = { ...data, difficulty: validDifficulty };
    } else if (gameType === "mahjong") {
      const validLevel = mahjongLevels.includes(mahjongLevel) ? mahjongLevel : (mahjongLevels[0] ?? "easy");
      endpoint = "/api/mahjong-challenges"; queryKey = "mahjong-challenges";
      data = { ...data, level: validLevel };
    } else if (gameType === "odd-images") {
      const validLevel = oddImageLevels.includes(oddImageLevel) ? oddImageLevel : (oddImageLevels[0] ?? "easy");
      endpoint = "/api/odd-image-challenges"; queryKey = "odd-image-challenges";
      data = { ...data, level: validLevel, theme: imageThemeIds.includes(oddImageTheme) ? oddImageTheme : defaultImageThemeId };
    } else if (gameType === "memory-order") {
      const validLevel = memoryOrderLevels.includes(memoryOrderLevel) ? memoryOrderLevel : (memoryOrderLevels[0] ?? "easy");
      endpoint = "/api/memory-order-challenges"; queryKey = "memory-order-challenges";
      data = { ...data, level: validLevel, theme: imageThemeIds.includes(memoryOrderTheme) ? memoryOrderTheme : defaultImageThemeId };
    } else if (gameType === "rubiks") {
      endpoint = "/api/rubiks-challenges"; queryKey = "rubiks-challenges";
      data = { ...data, puzzle: rubiksPuzzle };
    } else if (quizGameSubject) {
      const validLevel = quizLevels.includes(quizLevel) ? quizLevel : (quizLevels[0] ?? "easy");
      endpoint = "/api/quiz-challenges"; queryKey = "quiz-challenges";
      data = { ...data, subject: quizGameSubject, level: validLevel };
    }

    if (!endpoint) return;
    openChallengeMutation.mutate({ endpoint, data, queryKey, gameType });
  };

  const isPending =
    createSudokuMutation.isPending || createMemoryMutation.isPending || createJigsawMutation.isPending || createWordSearchMutation.isPending || createMinesweeperMutation.isPending || createSlidePuzzleMutation.isPending || createGame2048Mutation.isPending || createJumbleMutation.isPending || createSnakeMutation.isPending || createPipeConnectMutation.isPending || createBallRollMutation.isPending || createMazeMutation.isPending || createMathsOperatorMutation.isPending || createLightConnectMutation.isPending || createAptitudeMutation.isPending || createBoxPushMutation.isPending || createLiquidTubeMutation.isPending || createBallSortMutation.isPending || createNumberSumsMutation.isPending || createNonogramMutation.isPending || createFindNumberMutation.isPending || createSolitaireMutation.isPending || createSpiderMutation.isPending || createFreecellMutation.isPending || createPyramidMutation.isPending || createTripeaksMutation.isPending || createCrescentMutation.isPending || createColorLoopsMutation.isPending || createColorFillMutation.isPending || createColorBallsMutation.isPending || createTensMutation.isPending || createCrosswordMutation.isPending || createNumberSearchMutation.isPending || createNumberPathMutation.isPending || createColorConnectMutation.isPending || createMastermindMutation.isPending || createTypingRushMutation.isPending || createShikakuMutation.isPending || createRingSortMutation.isPending || createBoltSortMutation.isPending || createMahjongMutation.isPending || createOddImageMutation.isPending || createMemoryOrderMutation.isPending || createQuizMutation.isPending;
  const isLinkPending = openChallengeMutation.isPending;

  const handleClose = () => {
    setSearch("");
    setSelected(null);
    setGameType("sudoku");
    setDialogMode("player");
    onClose();
  };

  const gameOptions = [
                    ...([
                      ["sudoku", "Sudoku"],
                      ["game-2048", "2048"],
                      ["maths-operator", "Maths Operator"],
                      ["word-search", "Word Search"],
                      ["jumble", "Jumble Words"],
                      ["memory", "Memory Match"],
                      ["memory-order", "Memory Order"],
                      ["odd-images", "Odd Images"],
                      ["jigsaw", "Jigsaw"],
                      ["slide-puzzle", "Slide Puzzle"],
                      ["pipe-connect", "Pipe Connect"],
                      ["ball-roll", "Ball Roll"],
                      ["maze", "Maze"],
                      ["light-connect", "Light Connect"],
                      ["box-push", "Box Push"],
                      ["liquid-tube", "Liquid Tube"],
                      ["ball-sort", "Ball Sort"],
                      ["number-sums", "Number Sums"],
                      ["nonogram", "Nonogram"],
                      ["find-number", "Find the Number"],
                      ["solitaire", "Solitaire"],
                      ["spider", "Spider Solitaire"],
                      ["freecell", "FreeCell Solitaire"],
                      ["pyramid", "Pyramid Solitaire"],
                      ["tripeaks", "Tripeaks Solitaire"],
                      ["crescent", "Crescent Solitaire"],
                      ["color-loops", "Color Loops"],
                      ["color-fill", "Color Fill"],
                      ["color-balls", "Color Balls"],
                      ["tens", "Tens"],
                      ["crossword", "Crossword"],
                      ["number-search", "Number Search"],
                      ["number-path", "Number Path"],
                      ["color-connect", "Color Connect"],
                      ["mastermind", "Mastermind"],
                      ["typing-rush", "Typing Rush"],
                      ["shikaku", "Shikaku"],
                      ["ring-sort", "Ring Sort"],
                      ["bolt-sort", "Bolt Sort"],
                      ["traffic-jam", "Traffic Jam"],
                      ["parking-lot", "Parking Lot"],
                      ["animal-escape", "Animal Escape"],
                      ["mahjong", "Mahjong Solitaire"],
                      ["minesweeper", "Minesweeper"],
                      ["snake", "Snake"],
                      ["rubiks", "Rubik's Cube"],
                      ["aptitude", "Aptitude"],
                    ] as const).filter((entry) => (RUBIKS_VISIBLE || entry[0] !== "rubiks") && (BOLT_SORT_VISIBLE || entry[0] !== "bolt-sort")).sort((a, b) => categoryRank(a[0]) - categoryRank(b[0])).map(([id, label]) => {
                      const Icon = GAME_ICONS[id];
                      const category = gameCategoryFor(id);
                      return { value: id, label, group: category ? GAME_CATEGORY_LABELS[category] : undefined, icon: <Icon className={`h-4 w-4 shrink-0 ${gameIconColor(id)}`} /> };
                    }),
                    ...(Object.keys(QUIZ_SUBJECTS) as QuizSubject[]).map((id) => {
                      const gameId = quizGameId(id);
                      const Icon = GAME_ICONS[gameId];
                      const subject = QUIZ_SUBJECTS[id];
                      return { value: gameId, label: subject.name, group: GAME_CATEGORY_LABELS.quiz, icon: <Icon className={`h-4 w-4 shrink-0 ${gameIconColor(gameId)}`} /> };
                    }),
                  
  ];

  const gameSettings = (
    <>
              {/* Sudoku options */}
              {gameType === "sudoku" && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Difficulty</label>
                    <Select
                      value={difficulty}
                      onValueChange={(v) => setDifficulty(v as Difficulty)}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {diffs.map(o => (
                          <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Grid Size</label>
                    <Select
                      value={String(sudokuGridSize)}
                      onValueChange={(v) =>
                        setSudokuGridSize(Number(v) as SudokuGridSize)
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {sudokuSizes.map(o => (
                          <SelectItem key={o.value} value={String(o.value)}>{o.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              )}

              {/* Memory options */}
              {gameType === "memory" && (
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Grid Size</label>
                  <Select
                    value={String(memoryGridSize)}
                    onValueChange={(v) =>
                      setMemoryGridSize(Number(v) as MemoryGridSize)
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {memorySizes.map(o => (
                        <SelectItem key={o.value} value={String(o.value)}>{o.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {/* Jigsaw options */}
              {gameType === "jigsaw" && (
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Grid Size</label>
                  <Select
                    value={String(jigsawGridSize)}
                    onValueChange={(v) =>
                      setJigsawGridSize(Number(v) as JigsawGridSize)
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {jigsawSizes.map(o => (
                        <SelectItem key={o.value} value={String(o.value)}>{o.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {gameType === "word-search" && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5"><label className="text-sm font-medium">Difficulty</label><Select value={wordSearchDifficulty} onValueChange={(value) => setWordSearchDifficulty(value as WordSearchDifficulty)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{wordSearchLevels.map((level) => <SelectItem key={level} value={level}>{WORD_SEARCH_LEVELS[level].label}</SelectItem>)}</SelectContent></Select></div>
                  <div className="space-y-1.5"><label className="text-sm font-medium">Theme</label><Select value={wordSearchTheme} onValueChange={(value) => setWordSearchTheme(value as WordSearchTheme)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{WORD_SEARCH_THEMES.map((theme) => <SelectItem key={theme.id} value={theme.id}>{theme.emoji} {theme.label}</SelectItem>)}</SelectContent></Select></div>
                </div>
              )}

              {gameType === "minesweeper" && (
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Board</label>
                  <Select value={minesweeperDifficulty} onValueChange={(value) => setMinesweeperDifficulty(value as MinesweeperDifficulty)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{minesweeperLevels.map((level) => <SelectItem key={level} value={level}>{MINESWEEPER_LEVELS[level].label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}

              {gameType === "slide-puzzle" && (
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Board</label>
                    <Select value={slidePuzzleDifficulty} onValueChange={(value) => setSlidePuzzleDifficulty(value as SlidePuzzleDifficulty)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{slidePuzzleLevels.map((level) => <SelectItem key={level} value={level}>{SLIDE_PUZZLE_LEVELS[level].label}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5"><label className="text-sm font-medium">Tile style</label><Select value={slidePuzzleTileStyle} onValueChange={(value) => setSlidePuzzleTileStyle(value as SlidePuzzleTileStyle)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{SLIDE_PUZZLE_TILE_STYLES.map((style) => <SelectItem key={style.id} value={style.id}>{style.label}</SelectItem>)}</SelectContent></Select></div>
                    {slidePuzzleTileStyle === "icons" && <div className="space-y-1.5"><label className="text-sm font-medium">Picture set</label><Select value={imageThemeIds.includes(slidePuzzleThemeId ?? "") ? slidePuzzleThemeId! : defaultImageThemeId} onValueChange={(value) => setSlidePuzzleThemeId(value)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{imageThemes.map((theme) => <SelectItem key={theme.id} value={theme.id}>{theme.name}</SelectItem>)}</SelectContent></Select></div>}
                  </div>
                </div>
              )}

              {gameType === "game-2048" && (
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Board</label>
                  <Select value={game2048Difficulty} onValueChange={(value) => setGame2048Difficulty(value as Game2048Difficulty)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{game2048Levels.map((level) => <SelectItem key={level} value={level}>{GAME_2048_LEVELS[level].label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}

              {gameType === "jumble" && (
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Level</label>
                  <Select value={jumbleDifficulty} onValueChange={(value) => setJumbleDifficulty(value as JumbleDifficulty)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{jumbleLevels.map((level) => <SelectItem key={level} value={level}>{JUMBLE_LEVELS[level].label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}

              {gameType === "snake" && (
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Level</label>
                  <Select value={snakeDifficulty} onValueChange={(value) => setSnakeDifficulty(value as SnakeDifficulty)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{snakeLevels.map((level) => <SelectItem key={level} value={level}>{SNAKE_LEVELS[level].label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}

              {gameType === "pipe-connect" && (
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Level</label>
                  <Select value={pipeConnectDifficulty} onValueChange={(value) => setPipeConnectDifficulty(value as PipeConnectDifficulty)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{pipeConnectLevels.map((level) => <SelectItem key={level} value={level}>{PIPE_CONNECT_LEVELS[level].label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}

              {gameType === "ball-roll" && (
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Level</label>
                  <Select value={ballRollDifficulty} onValueChange={(value) => setBallRollDifficulty(value as BallRollDifficulty)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{ballRollLevels.map((level) => <SelectItem key={level} value={level}>{BALL_ROLL_LEVELS[level].label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}

              {gameType === "maze" && (
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Level</label>
                  <Select value={mazeDifficulty} onValueChange={(value) => setMazeDifficulty(value as MazeDifficulty)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{mazeLevels.map((level) => <SelectItem key={level} value={level}>{MAZE_LEVELS[level].label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}

              {gameType === "light-connect" && (
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Level</label>
                  <Select value={lightConnectDifficulty} onValueChange={(value) => setLightConnectDifficulty(value as LightConnectDifficulty)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{lightConnectLevels.map((level) => <SelectItem key={level} value={level}>{LIGHT_CONNECT_LEVELS[level].label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}

              {gameType === "maths-operator" && (
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Level</label>
                  <Select value={mathsOperatorDifficulty} onValueChange={(value) => setMathsOperatorDifficulty(value as MathsOperatorDifficulty)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{mathsOperatorLevels.map((level) => <SelectItem key={level} value={level}>{MATHS_OPERATOR_LEVELS[level].label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}

              {gameType === "aptitude" && (
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Level</label>
                  <Select value={aptitudeDifficulty} onValueChange={(value) => setAptitudeDifficulty(value as AptitudeDifficulty)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{aptitudeLevels.map((level) => <SelectItem key={level} value={level}>{APTITUDE_LEVELS[level].label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}

              {gameType === "box-push" && (
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Level</label>
                  <Select value={boxPushDifficulty} onValueChange={(value) => setBoxPushDifficulty(value as BoxPushDifficulty)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{boxPushLevels.map((level) => <SelectItem key={level} value={level}>{BOX_PUSH_LEVELS[level].label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}

              {gameType === "liquid-tube" && (
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Level</label>
                  <Select value={liquidTubeDifficulty} onValueChange={(value) => setLiquidTubeDifficulty(value as LiquidTubeDifficulty)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{liquidTubeLevels.map((level) => <SelectItem key={level} value={level}>{LIQUID_TUBE_LEVELS[level].label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}

              {gameType === "ball-sort" && (
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Level</label>
                  <Select value={ballSortDifficulty} onValueChange={(value) => setBallSortDifficulty(value as BallSortDifficulty)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{ballSortLevels.map((level) => <SelectItem key={level} value={level}>{BALL_SORT_LEVELS[level].label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}

              {gameType === "number-sums" && (
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Level</label>
                  <Select value={numberSumsDifficulty} onValueChange={(value) => setNumberSumsDifficulty(value as NumberSumsDifficulty)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{numberSumsLevels.map((level) => <SelectItem key={level} value={level}>{NUMBER_SUMS_LEVELS[level].label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}

              {gameType === "nonogram" && (
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Level</label>
                  <Select value={nonogramDifficulty} onValueChange={(value) => setNonogramDifficulty(value as NonogramDifficulty)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{nonogramLevels.map((level) => <SelectItem key={level} value={level}>{NONOGRAM_LEVELS[level].label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}

              {gameType === "find-number" && (
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Level</label>
                  <Select value={findNumberDifficulty} onValueChange={(value) => setFindNumberDifficulty(value as FindNumberDifficulty)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{findNumberLevels.map((level) => <SelectItem key={level} value={level}>{FIND_NUMBER_LEVELS[level].label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}

              {gameType === "solitaire" && (
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Level</label>
                  <Select value={solitaireDifficulty} onValueChange={(value) => setSolitaireDifficulty(value as SolitaireDifficulty)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{solitaireLevels.map((level) => <SelectItem key={level} value={level}>{SOLITAIRE_LEVELS[level].label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}

              {gameType === "spider" && (
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Level</label>
                  <Select value={spiderDifficulty} onValueChange={(value) => setSpiderDifficulty(value as SpiderDifficulty)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{spiderLevels.map((level) => <SelectItem key={level} value={level}>{SPIDER_LEVELS[level].label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}

                            {gameType === "freecell" && (
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Level</label>
                  <Select value={freecellDifficulty} onValueChange={(value) => setFreecellDifficulty(value as FreecellDifficulty)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{freecellLevels.map((level) => <SelectItem key={level} value={level}>{FREECELL_LEVELS[level].label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}

                            {gameType === "pyramid" && (
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Level</label>
                  <Select value={pyramidDifficulty} onValueChange={(value) => setPyramidDifficulty(value as PyramidDifficulty)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{pyramidLevels.map((level) => <SelectItem key={level} value={level}>{PYRAMID_LEVELS[level].label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}

                            {gameType === "tripeaks" && (
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Level</label>
                  <Select value={tripeaksDifficulty} onValueChange={(value) => setTripeaksDifficulty(value as TripeaksDifficulty)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{tripeaksLevels.map((level) => <SelectItem key={level} value={level}>{TRIPEAKS_LEVELS[level].label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}

              {gameType === "crescent" && (
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Level</label>
                  <Select value={crescentDifficulty} onValueChange={(value) => setCrescentDifficulty(value as CrescentDifficulty)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{crescentLevels.map((level) => <SelectItem key={level} value={level}>{CRESCENT_LEVELS[level].label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}

              {gameType === "color-loops" && (
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Level</label>
                  <Select value={colorLoopsDifficulty} onValueChange={(value) => setColorLoopsDifficulty(value as ColorLoopsDifficulty)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{colorLoopsLevels.map((level) => <SelectItem key={level} value={level}>{COLOR_LOOPS_LEVELS[level].label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}

              {gameType === "color-fill" && (
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Level</label>
                  <Select value={colorFillDifficulty} onValueChange={(value) => setColorFillDifficulty(value as ColorFillDifficulty)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{colorFillLevels.map((level) => <SelectItem key={level} value={level}>{COLOR_FILL_LEVELS[level].label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}

              {gameType === "color-balls" && (
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Level</label>
                  <Select value={colorBallsDifficulty} onValueChange={(value) => setColorBallsDifficulty(value as ColorBallsDifficulty)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{colorBallsLevels.map((level) => <SelectItem key={level} value={level}>{COLOR_BALLS_LEVELS[level].label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}

              {gameType === "tens" && (
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Level</label>
                  <Select value={tensDifficulty} onValueChange={(value) => setTensDifficulty(value as TensDifficulty)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{tensLevels.map((level) => <SelectItem key={level} value={level}>{TENS_LEVELS[level].label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}

              {gameType === "crossword" && (
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Level</label>
                  <Select value={crosswordDifficulty} onValueChange={(value) => setCrosswordDifficulty(value as CrosswordDifficulty)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{crosswordLevels.map((level) => <SelectItem key={level} value={level}>{CROSSWORD_LEVELS[level].label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}

              {gameType === "number-search" && (
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Level</label>
                  <Select value={numberSearchDifficulty} onValueChange={(value) => setNumberSearchDifficulty(value as NumberSearchDifficulty)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{numberSearchLevels.map((level) => <SelectItem key={level} value={level}>{NUMBER_SEARCH_LEVELS[level].label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}

              {gameType === "number-path" && (
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Level</label>
                  <Select value={numberPathDifficulty} onValueChange={(value) => setNumberPathDifficulty(value as NumberPathDifficulty)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{numberPathLevels.map((level) => <SelectItem key={level} value={level}>{NUMBER_PATH_LEVELS[level].label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}

              {gameType === "color-connect" && (
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Level</label>
                  <Select value={colorConnectDifficulty} onValueChange={(value) => setColorConnectDifficulty(value as ColorConnectDifficulty)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{colorConnectLevels.map((level) => <SelectItem key={level} value={level}>{COLOR_CONNECT_LEVELS[level].label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}

              {gameType === "mastermind" && (
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Level</label>
                  <Select value={mastermindDifficulty} onValueChange={(value) => setMastermindDifficulty(value as MastermindDifficulty)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{mastermindLevels.map((level) => <SelectItem key={level} value={level}>{MASTERMIND_LEVELS[level].label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}

              {gameType === "typing-rush" && (
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Level</label>
                  <Select value={typingRushDifficulty} onValueChange={(value) => setTypingRushDifficulty(value as TypingRushDifficulty)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{typingRushLevels.map((level) => <SelectItem key={level} value={level}>{TYPING_RUSH_LEVELS[level].label} — {TYPING_RUSH_LEVELS[level].description}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}

              {gameType === "shikaku" && (
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Level</label>
                  <Select value={shikakuDifficulty} onValueChange={(value) => setShikakuDifficulty(value as ShikakuDifficulty)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{shikakuLevels.map((level) => <SelectItem key={level} value={level}>{SHIKAKU_LEVELS[level].label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}

              {gameType === "bolt-sort" && (
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Level</label>
                  <Select value={boltSortDifficulty} onValueChange={(value) => setBoltSortDifficulty(value as BoltSortDifficulty)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{boltSortLevels.map((level) => <SelectItem key={level} value={level}>{BOLT_SORT_LEVELS[level].label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}

              {gameType === "traffic-jam" && (
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Level</label>
                  <Select value={trafficJamDifficulty} onValueChange={(value) => setTrafficJamDifficulty(value as TrafficJamDifficulty)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{trafficJamLevels.map((level) => <SelectItem key={level} value={level}>{TRAFFIC_JAM_LEVELS[level].label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}

              {gameType === "parking-lot" && (
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Level</label>
                  <Select value={parkingLotDifficulty} onValueChange={(value) => setParkingLotDifficulty(value as ParkingLotDifficulty)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{parkingLotLevels.map((level) => <SelectItem key={level} value={level}>{PARKING_LOT_LEVELS[level].label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}

              {gameType === "animal-escape" && (
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Level</label>
                  <Select value={animalEscapeDifficulty} onValueChange={(value) => setAnimalEscapeDifficulty(value as AnimalEscapeDifficulty)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{animalEscapeLevels.map((level) => <SelectItem key={level} value={level}>{ANIMAL_ESCAPE_LEVELS[level].label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}

              {gameType === "ring-sort" && (
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Level</label>
                  <Select value={ringSortDifficulty} onValueChange={(value) => setRingSortDifficulty(value as RingSortDifficulty)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{ringSortLevels.map((level) => <SelectItem key={level} value={level}>{RING_SORT_LEVELS[level].label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}

              {gameType === "mahjong" && (
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Level</label>
                  <Select value={mahjongLevel} onValueChange={(value) => setMahjongLevel(value as MahjongLevel)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{mahjongLevels.map((level) => <SelectItem key={level} value={level}>{MAHJONG_LEVELS[level].label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}

              {gameType === "odd-images" && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Level</label>
                    <Select value={oddImageLevel} onValueChange={(value) => setOddImageLevel(value as OddImageLevel)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{oddImageLevels.map((level) => <SelectItem key={level} value={level}>{ODD_IMAGE_LEVELS[level].label}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Image set</label>
                    <Select value={oddImageTheme} onValueChange={(value) => setOddImageTheme(value)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{imageThemes.map((theme) => <SelectItem key={theme.id} value={theme.id}>{theme.name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>
              )}

              {gameType === "memory-order" && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Level</label>
                    <Select value={memoryOrderLevel} onValueChange={(value) => setMemoryOrderLevel(value as MemoryOrderLevel)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{memoryOrderLevels.map((level) => <SelectItem key={level} value={level}>{MEMORY_ORDER_LEVELS[level].label}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Image set</label>
                    <Select value={memoryOrderTheme} onValueChange={(value) => setMemoryOrderTheme(value)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{imageThemes.map((theme) => <SelectItem key={theme.id} value={theme.id}>{theme.name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>
              )}

              {gameType === "rubiks" && (
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Puzzle</label>
                  <Select value={rubiksPuzzle} onValueChange={(value) => setRubiksPuzzle(value as RubiksPuzzle)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{RUBIKS_LEVELS.map((level) => <SelectItem key={level.puzzle} value={level.puzzle}>{level.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}

              {quizGameSubject && (
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Level · {QUIZ_SUBJECTS[quizGameSubject].emoji} {QUIZ_SUBJECTS[quizGameSubject].name}</label>
                  <Select value={quizLevel} onValueChange={(value) => setQuizLevel(value as QuizLevel)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{quizLevels.map((level) => <SelectItem key={level} value={level}>{QUIZ_SUBJECTS[quizGameSubject].levels[level].label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}
    </>
  );

  return (
    <Dialog open={open} onOpenChange={(o) => !o && handleClose()}>
      <DialogContent className="sm:max-w-md max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Swords className="w-5 h-5 text-primary" />
            {dialogMode === "open" ? "Create Challenge Link" : "Challenge a Player"}
          </DialogTitle>
        </DialogHeader>

        {/* Mode toggle — every game supports share-link challenges */}
        {allowShareLink && (
        <div className="grid grid-cols-2 gap-1 p-1 bg-muted/50 rounded-xl border text-sm font-medium">
          <button
            className={`flex items-center justify-center gap-1.5 py-2 rounded-lg transition-all ${dialogMode === "player" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"}`}
            onClick={() => { setDialogMode("player"); setSelected(null); setSearch(""); }}
          >
            <Search className="w-3.5 h-3.5" /> Find Player
          </button>
          <button
            className={`flex items-center justify-center gap-1.5 py-2 rounded-lg transition-all ${dialogMode === "open" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"}`}
            onClick={() => { setDialogMode("open"); setSelected(null); }}
          >
            <Share2 className="w-3.5 h-3.5" /> Share Link
          </button>
        </div>
        )}

        <div className="space-y-4 py-1">
          {dialogMode === "open" ? (
            /* Open challenge — game settings only */
            <div className="space-y-3">
              {/* Game type — same options as player mode */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Game</label>
                <GameCombobox
                  value={gameType}
                  onChange={(value) => setGameType(value as GameType)}
                  ariaLabel="Challenge link game"
                  options={gameOptions}
                  disabled={lockGameType}
                />
              </div>
              {gameSettings}

              <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2.5 text-xs text-amber-800 flex items-center gap-2">
                <Trophy className="w-3.5 h-3.5 shrink-0 text-amber-600" />
                <span>Winner gets <strong>10 gems</strong> — highest score wins!</span>
              </div>
              <p className="text-xs text-muted-foreground text-center leading-relaxed">
                Share the link — the first person to tap it becomes your opponent.
              </p>
            </div>
          ) : !selected ? (
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">
                Search by username
              </label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Type a username…"
                  className="pl-9"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  autoFocus
                />
                {isFetching && (
                  <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 animate-spin text-muted-foreground" />
                )}
              </div>
              {results && results.length > 0 && (
                <div className="border rounded-lg divide-y max-h-52 overflow-y-auto">
                  {results.map((p) => (
                    <button
                      key={p.id}
                      className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-muted/50 transition-colors text-left"
                      onClick={() => setSelected(p)}
                    >
                      <Avatar src={p.avatar} name={p.username} size={8} />
                      <div>
                        <p className="font-medium text-sm">{p.username}</p>
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <Gem className="w-3 h-3 text-cyan-500" />
                          {p.gems?.toLocaleString() ?? 0} gems
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
              {search.length >= 2 && !isFetching && results?.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-3">
                  No players found
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 border">
                <Avatar
                  src={selected.avatar}
                  name={selected.username}
                  size={10}
                />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold">{selected.username}</p>
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <Gem className="w-3 h-3 text-cyan-500" />
                    {selected.gems?.toLocaleString() ?? 0} gems
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-xs"
                  onClick={() => setSelected(null)}
                >
                  Change
                </Button>
              </div>

              {/* Game type selector */}
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Game</label>
                <GameCombobox
                  value={gameType}
                  onChange={(value) => setGameType(value as GameType)}
                  ariaLabel="Challenge game"
                  options={gameOptions}
                  disabled={lockGameType}
                />
              </div>

              {gameSettings}

              <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 flex items-start gap-2">
                <Trophy className="w-3.5 h-3.5 mt-0.5 shrink-0 text-amber-600" />
                <span>
                  Winner gets <strong>10 gems</strong> — whoever scores more
                  points wins!
                </span>
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          {dialogMode === "open" ? (
            <Button onClick={handleCreateLink} disabled={isLinkPending} className="gap-2">
              {isLinkPending ? (
                <><Loader2 className="w-4 h-4 animate-spin" />Creating…</>
              ) : (
                <><Share2 className="w-4 h-4" />Create Link</>
              )}
            </Button>
          ) : selected ? (
            <Button onClick={handleSend} disabled={isPending} className="gap-2">
              {isPending ? (
                <><Loader2 className="w-4 h-4 animate-spin" />Sending…</>
              ) : (
                <><Swords className="w-4 h-4" />Send Challenge</>
              )}
            </Button>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
