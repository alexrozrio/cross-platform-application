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
import { BALL_ROLL_LEVELS } from "@/lib/ball-roll";
import { MAZE_LEVELS } from "@/lib/maze";
import { MATHS_OPERATOR_LEVELS, type MathsOperatorDifficulty } from "@/lib/maths-operator";
import { LIGHT_CONNECT_LEVELS, type LightConnectDifficulty } from "@/lib/light-connect";
import { APTITUDE_LEVELS, type AptitudeDifficulty } from "@/lib/aptitude";
import { BOX_PUSH_LEVELS, type BoxPushDifficulty } from "@/lib/box-push";
import { LIQUID_TUBE_LEVELS, type LiquidTubeDifficulty } from "@/lib/liquid-tube";
import { BALL_SORT_LEVELS, type BallSortDifficulty } from "@/lib/ball-sort";
import { NUMBER_SUMS_LEVELS, type NumberSumsDifficulty } from "@/lib/number-sums";
import { NONOGRAM_LEVELS, type NonogramDifficulty } from "@/lib/nonogram";
import { FIND_NUMBER_LEVELS, type FindNumberDifficulty } from "@/lib/find-number";
import { SOLITAIRE_LEVELS } from "@/lib/solitaire";
import { SPIDER_LEVELS } from "@/lib/spider";
import { FREECELL_LEVELS } from "@/lib/freecell";
import { PYRAMID_LEVELS } from "@/lib/pyramid";
import { TRIPEAKS_LEVELS } from "@/lib/tripeaks";
import { CRESCENT_LEVELS } from "@/lib/crescent";
import { COLOR_LOOPS_LEVELS, type ColorLoopsDifficulty } from "@/lib/color-loops";
import { COLOR_FILL_LEVELS, type ColorFillDifficulty } from "@/lib/color-fill";
import { COLOR_BALLS_LEVELS, type ColorBallsDifficulty } from "@/lib/color-balls";
import { TENS_LEVELS } from "@/lib/tens";
import { CROSSWORD_LEVELS } from "@/lib/crossword";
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
import { IMAGE_THEMES } from "@/lib/themes";
import { GAME_ICONS, gameIconColor } from "@/lib/game-icons";
import { GAME_CATEGORY_LABELS, categoryRank, gameCategoryFor } from "@/lib/game-categories";

import { Avatar } from "@/components/user-avatar";
import { ChallengeShareSheet } from "@/components/challenge-share-sheet";
import { NewChallengeDialog } from "@/components/new-challenge-dialog";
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
  type ChallengeTab,
  type Difficulty,
  type SudokuGridSize,
  type MemoryGridSize,
  type JigsawGridSize,
  type JigsawLevel,
  type ChallengeStatus,
  challengeShareLabel,
} from "@/lib/challenge-shared";

// ─── Constants ────────────────────────────────────────────────────────────────

const DIFF_COLORS: Record<Difficulty, string> = {
  easy: "bg-green-100 text-green-700 border-green-200",
  medium: "bg-yellow-100 text-yellow-700 border-yellow-200",
  hard: "bg-orange-100 text-orange-700 border-orange-200",
  expert: "bg-red-100 text-red-700 border-red-200",
};

const SUDOKU_GRID_LABELS: Record<number, string> = {
  3: "3×3",
  4: "4×4",
  6: "6×6",
  9: "9×9",
  16: "16×16",
};

const MEMORY_GRID_LABELS: Record<number, string> = {
  2: "Easy · 2×4",
  4: "Medium · 4×4",
  6: "Hard · 8×4",
  8: "Expert · 8×8",
};

const JIGSAW_GRID_LABELS: Record<number, string> = {
  2: "Easy · 2×2",
  3: "Medium · 3×3",
  4: "Hard · 4×4",
  5: "Expert · 5×5",
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function StatusBadge({ status }: { status: ChallengeStatus }) {
  if (status === "pending")
    return (
      <Badge
        variant="outline"
        className="text-yellow-600 border-yellow-300 bg-yellow-50 text-xs"
      >
        Pending
      </Badge>
    );
  if (status === "accepted")
    return (
      <Badge
        variant="outline"
        className="text-blue-600 border-blue-300 bg-blue-50 text-xs"
      >
        In Progress
      </Badge>
    );
  if (status === "declined")
    return (
      <Badge
        variant="outline"
        className="text-slate-500 border-slate-300 bg-slate-50 text-xs"
      >
        Declined
      </Badge>
    );
  if (status === "expired")
    return (
      <Badge
        variant="outline"
        className="text-slate-500 border-slate-300 bg-slate-50 text-xs"
      >
        Expired
      </Badge>
    );
  return (
    <Badge
      variant="outline"
      className="text-green-600 border-green-300 bg-green-50 text-xs"
    >
      Completed
    </Badge>
  );
}

// ─── Sudoku ChallengeCard ─────────────────────────────────────────────────────

function ChallengeCard({
  challenge,
  myProfileId,
  onAccept,
  onDecline,
  onPlay,
  onRematch,
  onShare,
  isResponding,
}: {
  challenge: ChallengeDetail;
  myProfileId: number;
  onAccept: (id: number) => void;
  onDecline: (id: number) => void;
  onPlay: (gameId: number) => void;
  onRematch?: (c: ChallengeDetail) => void;
  onShare?: (token: string, label: string) => void;
  isResponding: boolean;
}) {
  const isChallenger = challenge.challengerId === myProfileId;
  const opponent = isChallenger
    ? challenge.challengedUsername
    : challenge.challengerUsername;
  const opponentAvatar = isChallenger
    ? challenge.challengedAvatar
    : challenge.challengerAvatar;
  const opponentXp = isChallenger
    ? (challenge.challengedXp ?? 0)
    : (challenge.challengerXp ?? 0);
  const myPoints = isChallenger
    ? challenge.challengerPoints
    : challenge.challengedPoints;
  const theirPoints = isChallenger
    ? challenge.challengedPoints
    : challenge.challengerPoints;
  const myGameId = isChallenger
    ? challenge.challengerGameId
    : challenge.challengedGameId;
  const isWinner = challenge.winnerId === myProfileId;
  const isTie = challenge.status === "completed" && challenge.winnerId === null;

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Avatar src={opponentAvatar} name={opponent} size={10} />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="font-semibold truncate">{opponent}</p>
                <LevelBadge xp={opponentXp} size="xs" />
                {challenge.status === "completed" && (
                  <span
                    className={`text-xs font-bold flex items-center gap-1 ${isWinner ? "text-yellow-600" : isTie ? "text-slate-500" : "text-red-500"}`}
                  >
                    {isWinner ? (
                      <>
                        <Crown className="w-3 h-3" /> Won +10 💎
                      </>
                    ) : isTie ? (
                      <>
                        <Minus className="w-3 h-3" /> Tie
                      </>
                    ) : (
                      <>
                        <XCircle className="w-3 h-3" /> Lost
                      </>
                    )}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-full border font-medium capitalize ${DIFF_COLORS[challenge.difficulty]}`}
                >
                  {challenge.difficulty}
                </span>
                <span className="text-xs text-muted-foreground">
                  {SUDOKU_GRID_LABELS[challenge.gridSize]}
                </span>
                <span className="text-xs text-muted-foreground">
                  {timeAgo(challenge.createdAt)}
                </span>
                {isChallenger ? (
                  <span className="text-[10px] text-muted-foreground italic">
                    You challenged
                  </span>
                ) : (
                  <span className="text-[10px] text-blue-600 font-medium">
                    Challenged you
                  </span>
                )}
              </div>

              {(challenge.status === "accepted" ||
                challenge.status === "completed" ||
                (challenge.status === "pending" && myPoints != null)) && (
                <div className="flex items-center gap-3 mt-2 text-xs">
                  <span className="text-muted-foreground">
                    You:{" "}
                    <span className="font-bold text-foreground">
                      {myPoints != null ? myPoints.toLocaleString() : "—"}
                    </span>
                  </span>
                  <span className="text-muted-foreground">
                    Them:{" "}
                    <span className="font-bold text-foreground">
                      {theirPoints != null ? theirPoints.toLocaleString() : "—"}
                    </span>
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col items-end gap-2 shrink-0">
            <StatusBadge status={challenge.status} />
            {challenge.status === "pending" && !isChallenger && (
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs text-red-600 border-red-200 hover:bg-red-50"
                  onClick={() => onDecline(challenge.id)}
                  disabled={isResponding}
                >
                  Decline
                </Button>
                <Button
                  size="sm"
                  className="h-7 text-xs"
                  onClick={() => onAccept(challenge.id)}
                  disabled={isResponding}
                >
                  Accept
                </Button>
              </div>
            )}
            {challenge.status === "accepted" && myGameId && (
              <Button
                size="sm"
                className="h-7 text-xs gap-1"
                onClick={() => onPlay(myGameId)}
              >
                {myPoints != null ? "View" : "Play"}{" "}
                <ChevronRight className="w-3 h-3" />
              </Button>
            )}
            {challenge.status === "pending" && isChallenger && myGameId && (
              myPoints != null ? (
                <div className="flex flex-col items-end gap-1">
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs gap-1"
                    onClick={() => onPlay(myGameId)}
                  >
                    View <ChevronRight className="w-3 h-3" />
                  </Button>
                  <span className="text-[10px] text-muted-foreground italic">Waiting for opponent</span>
                </div>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs gap-1"
                  onClick={() => onPlay(myGameId)}
                >
                  Play now <ChevronRight className="w-3 h-3" />
                </Button>
              )
            )}
            {challenge.status === "pending" && isChallenger && challenge.shareToken && onShare && (
              <Button
                size="sm"
                variant="ghost"
                className="h-7 text-xs gap-1 text-muted-foreground hover:text-primary"
                onClick={() => onShare(challenge.shareToken!, `I challenge you to a ${challenge.difficulty} Sudoku`)}
              >
                <Share2 className="w-3 h-3" /> Share
              </Button>
            )}
            {challenge.status === "completed" && onRematch && (
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-xs gap-1"
                onClick={() => onRematch(challenge)}
              >
                <RotateCcw className="w-3 h-3" /> Rematch
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Memory DuelCard ──────────────────────────────────────────────────────────

function MemoryDuelCard({
  duel,
  myProfileId,
  onAccept,
  onDecline,
  onPlay,
  onRematch,
  onShare,
  isResponding,
}: {
  duel: MemoryDuelDetail;
  myProfileId: number;
  onAccept: (id: number) => void;
  onDecline: (id: number) => void;
  onPlay: (duel: MemoryDuelDetail) => void;
  onRematch?: (d: MemoryDuelDetail) => void;
  onShare?: (token: string, label: string) => void;
  isResponding: boolean;
}) {
  const isChallenger = duel.challengerId === myProfileId;
  const opponent = isChallenger
    ? duel.challengedUsername
    : duel.challengerUsername;
  const opponentAvatar = isChallenger
    ? duel.challengedAvatar
    : duel.challengerAvatar;
  const opponentXp = isChallenger
    ? (duel.challengedXp ?? 0)
    : (duel.challengerXp ?? 0);
  const myPoints = isChallenger ? duel.challengerPoints : duel.challengedPoints;
  const theirPoints = isChallenger
    ? duel.challengedPoints
    : duel.challengerPoints;
  const myGameId = isChallenger ? duel.challengerGameId : duel.challengedGameId;
  const isWinner = duel.winnerId === myProfileId;
  const isTie = duel.status === "completed" && duel.winnerId === null;
  const hasPlayed = myPoints != null;

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Avatar src={opponentAvatar} name={opponent} size={10} />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="font-semibold truncate">{opponent}</p>
                <LevelBadge xp={opponentXp} size="xs" />
                {duel.status === "completed" && (
                  <span
                    className={`text-xs font-bold flex items-center gap-1 ${isWinner ? "text-yellow-600" : isTie ? "text-slate-500" : "text-red-500"}`}
                  >
                    {isWinner ? (
                      <>
                        <Crown className="w-3 h-3" /> Won +10 💎
                      </>
                    ) : isTie ? (
                      <>
                        <Minus className="w-3 h-3" /> Tie
                      </>
                    ) : (
                      <>
                        <XCircle className="w-3 h-3" /> Lost
                      </>
                    )}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                <span className="text-[10px] px-1.5 py-0.5 rounded-full border font-medium bg-violet-100 text-violet-700 border-violet-200">
                  Memory Match
                </span>
                <span className="text-xs text-muted-foreground">
                  {MEMORY_GRID_LABELS[duel.gridSize] ?? `${duel.gridSize}×grid`}
                </span>
                <span className="text-xs text-muted-foreground">
                  {timeAgo(duel.createdAt)}
                </span>
                {isChallenger ? (
                  <span className="text-[10px] text-muted-foreground italic">
                    You challenged
                  </span>
                ) : (
                  <span className="text-[10px] text-blue-600 font-medium">
                    Challenged you
                  </span>
                )}
              </div>

              {(duel.status === "accepted" ||
                duel.status === "completed" ||
                (duel.status === "pending" && myPoints != null)) && (
                <div className="flex items-center gap-3 mt-2 text-xs">
                  <span className="text-muted-foreground">
                    You:{" "}
                    <span className="font-bold text-foreground">
                      {myPoints != null ? myPoints.toLocaleString() : "—"}
                    </span>
                  </span>
                  <span className="text-muted-foreground">
                    Them:{" "}
                    <span className="font-bold text-foreground">
                      {theirPoints != null ? theirPoints.toLocaleString() : "—"}
                    </span>
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col items-end gap-2 shrink-0">
            <StatusBadge status={duel.status} />
            {duel.status === "pending" && !isChallenger && (
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs text-red-600 border-red-200 hover:bg-red-50"
                  onClick={() => onDecline(duel.id)}
                  disabled={isResponding}
                >
                  Decline
                </Button>
                <Button
                  size="sm"
                  className="h-7 text-xs"
                  onClick={() => onAccept(duel.id)}
                  disabled={isResponding}
                >
                  Accept
                </Button>
              </div>
            )}
            {duel.status === "accepted" && myGameId && (
              <Button
                size="sm"
                className="h-7 text-xs gap-1"
                onClick={() => onPlay(duel)}
              >
                {hasPlayed ? "Done ✓" : "Play"}{" "}
                <ChevronRight className="w-3 h-3" />
              </Button>
            )}
            {duel.status === "pending" && isChallenger && myGameId && (
              hasPlayed ? (
                <div className="flex flex-col items-end gap-1">
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs gap-1"
                    onClick={() => onPlay(duel)}
                  >
                    View <ChevronRight className="w-3 h-3" />
                  </Button>
                  <span className="text-[10px] text-muted-foreground italic">Waiting for opponent</span>
                </div>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs gap-1"
                  onClick={() => onPlay(duel)}
                >
                  Play now <ChevronRight className="w-3 h-3" />
                </Button>
              )
            )}
            {duel.status === "pending" && isChallenger && duel.shareToken && onShare && (
              <Button
                size="sm"
                variant="ghost"
                className="h-7 text-xs gap-1 text-muted-foreground hover:text-violet-600"
                onClick={() => onShare(duel.shareToken!, `I challenge you to a Memory Match (${MEMORY_GRID_LABELS[duel.gridSize] ?? ""})`)}
              >
                <Share2 className="w-3 h-3" /> Share
              </Button>
            )}
            {duel.status === "completed" && onRematch && (
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-xs gap-1"
                onClick={() => onRematch(duel)}
              >
                <RotateCcw className="w-3 h-3" /> Rematch
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Jigsaw ChallengeCard ───────────────────────────────────────────────────────

function JigsawChallengeCard({
  challenge,
  myProfileId,
  onAccept,
  onDecline,
  onPlay,
  onRematch,
  onShare,
  isResponding,
}: {
  challenge: JigsawChallengeDetail;
  myProfileId: number;
  onAccept: (id: number) => void;
  onDecline: (id: number) => void;
  onPlay: (challenge: JigsawChallengeDetail) => void;
  onRematch?: (c: JigsawChallengeDetail) => void;
  onShare?: (token: string, label: string) => void;
  isResponding: boolean;
}) {
  const isChallenger = challenge.challengerId === myProfileId;
  const opponent = isChallenger
    ? challenge.challengedUsername ?? "A friend"
    : challenge.challengerUsername;
  const opponentAvatar = isChallenger
    ? challenge.challengedAvatar
    : challenge.challengerAvatar;
  const opponentXp = isChallenger
    ? (challenge.challengedXp ?? 0)
    : (challenge.challengerXp ?? 0);
  const myPoints = isChallenger ? challenge.challengerPoints : challenge.challengedPoints;
  const theirPoints = isChallenger
    ? challenge.challengedPoints
    : challenge.challengerPoints;
  const myGameId = isChallenger ? challenge.challengerGameId : challenge.challengedGameId;
  const isWinner = challenge.winnerId === myProfileId;
  const isTie = challenge.status === "completed" && challenge.winnerId === null;
  const hasPlayed = myPoints != null;

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Avatar src={opponentAvatar} name={opponent} size={10} />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="font-semibold truncate">{opponent}</p>
                <LevelBadge xp={opponentXp} size="xs" />
                {challenge.status === "completed" && (
                  <span
                    className={`text-xs font-bold flex items-center gap-1 ${isWinner ? "text-yellow-600" : isTie ? "text-slate-500" : "text-red-500"}`}
                  >
                    {isWinner ? (
                      <>
                        <Crown className="w-3 h-3" /> Won +10 💎
                      </>
                    ) : isTie ? (
                      <>
                        <Minus className="w-3 h-3" /> Tie
                      </>
                    ) : (
                      <>
                        <XCircle className="w-3 h-3" /> Lost
                      </>
                    )}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                <span className="text-[10px] px-1.5 py-0.5 rounded-full border font-medium bg-amber-100 text-amber-700 border-amber-200">
                  Jigsaw
                </span>
                <span className="text-xs text-muted-foreground">
                  {JIGSAW_GRID_LABELS[challenge.gridSize] ?? `${challenge.gridSize}×${challenge.gridSize}`}
                </span>
                <span className="text-xs text-muted-foreground">
                  Picture #{challenge.imageKey}
                </span>
                <span className="text-xs text-muted-foreground">
                  {timeAgo(challenge.createdAt)}
                </span>
                {isChallenger ? (
                  <span className="text-[10px] text-muted-foreground italic">
                    You challenged
                  </span>
                ) : (
                  <span className="text-[10px] text-blue-600 font-medium">
                    Challenged you
                  </span>
                )}
              </div>

              {(challenge.status === "accepted" ||
                challenge.status === "completed" ||
                (challenge.status === "pending" && myPoints != null)) && (
                <div className="flex items-center gap-3 mt-2 text-xs">
                  <span className="text-muted-foreground">
                    You:{" "}
                    <span className="font-bold text-foreground">
                      {myPoints != null ? myPoints.toLocaleString() : "—"}
                    </span>
                  </span>
                  <span className="text-muted-foreground">
                    Them:{" "}
                    <span className="font-bold text-foreground">
                      {theirPoints != null ? theirPoints.toLocaleString() : "—"}
                    </span>
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col items-end gap-2 shrink-0">
            <StatusBadge status={challenge.status} />
            {challenge.status === "pending" && !isChallenger && (
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs text-red-600 border-red-200 hover:bg-red-50"
                  onClick={() => onDecline(challenge.id)}
                  disabled={isResponding}
                >
                  Decline
                </Button>
                <Button
                  size="sm"
                  className="h-7 text-xs"
                  onClick={() => onAccept(challenge.id)}
                  disabled={isResponding}
                >
                  Accept
                </Button>
              </div>
            )}
            {challenge.status === "accepted" && myGameId && (
              <Button
                size="sm"
                className="h-7 text-xs gap-1"
                onClick={() => onPlay(challenge)}
              >
                {hasPlayed ? "Done ✓" : "Play"}{" "}
                <ChevronRight className="w-3 h-3" />
              </Button>
            )}
            {challenge.status === "pending" && isChallenger && myGameId && (
              hasPlayed ? (
                <div className="flex flex-col items-end gap-1">
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs gap-1"
                    onClick={() => onPlay(challenge)}
                  >
                    View <ChevronRight className="w-3 h-3" />
                  </Button>
                  <span className="text-[10px] text-muted-foreground italic">Waiting for opponent</span>
                </div>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs gap-1"
                  onClick={() => onPlay(challenge)}
                >
                  Play now <ChevronRight className="w-3 h-3" />
                </Button>
              )
            )}
            {challenge.status === "pending" && isChallenger && challenge.shareToken && onShare && (
              <Button
                size="sm"
                variant="ghost"
                className="h-7 text-xs gap-1 text-muted-foreground hover:text-amber-600"
                onClick={() => onShare(challenge.shareToken!, `I challenge you to a Jigsaw puzzle (${JIGSAW_GRID_LABELS[challenge.gridSize] ?? ""})`)}
              >
                <Share2 className="w-3 h-3" /> Share
              </Button>
            )}
            {challenge.status === "completed" && onRematch && (
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-xs gap-1"
                onClick={() => onRematch(challenge)}
              >
                <RotateCcw className="w-3 h-3" /> Rematch
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── NewChallengeDialog ───────────────────────────────────────────────────────

function WordSearchChallengeCard({ challenge, myProfileId, onAccept, onDecline, onPlay, isResponding }: {
  challenge: WordSearchChallengeDetail; myProfileId: number; onAccept: (id: number) => void; onDecline: (id: number) => void;
  onPlay: (challenge: WordSearchChallengeDetail) => void; isResponding: boolean;
}) {
  const isChallenger = challenge.challengerId === myProfileId;
  const opponent = isChallenger ? challenge.challengedUsername : challenge.challengerUsername;
  const avatar = isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar;
  const xp = isChallenger ? challenge.challengedXp : challenge.challengerXp;
  const myPoints = isChallenger ? challenge.challengerPoints : challenge.challengedPoints;
  const otherPoints = isChallenger ? challenge.challengedPoints : challenge.challengerPoints;
  const myGameId = isChallenger ? challenge.challengerGameId : challenge.challengedGameId;
  const theme = WORD_SEARCH_THEMES.find((item) => item.id === challenge.theme);
  const isWinner = challenge.winnerId === myProfileId;
  const isTie = challenge.status === "completed" && challenge.winnerId === null;
  return <Card className="hover:shadow-md transition-shadow border-violet-200/70 dark:border-violet-800/40"><CardContent className="p-4"><div className="flex items-start justify-between gap-3">
    <div className="flex min-w-0 items-center gap-3"><Avatar src={avatar} name={opponent} size={10}/><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="truncate font-semibold">{opponent}</p><LevelBadge xp={xp} size="xs"/>{challenge.status === "completed" && <span className={`flex items-center gap-1 text-xs font-bold ${isWinner ? "text-yellow-600" : isTie ? "text-slate-500" : "text-red-500"}`}>{isWinner ? <><Crown className="h-3 w-3"/> Won +10 💎</> : isTie ? <><Minus className="h-3 w-3"/> Tie +2 💎</> : <><XCircle className="h-3 w-3"/> Lost</>}</span>}</div>
      <div className="mt-0.5 flex flex-wrap items-center gap-2"><Badge className="border-violet-200 bg-violet-100 text-violet-700">Word Search</Badge><span className="text-xs capitalize text-muted-foreground">{WORD_SEARCH_LEVELS[challenge.difficulty].label} · {theme?.emoji} {theme?.label}</span><span className="text-xs text-muted-foreground">{timeAgo(challenge.createdAt)}</span><span className="text-[10px] text-muted-foreground italic">{isChallenger ? "You challenged" : "Challenged you"}</span></div>
      {(challenge.status === "accepted" || challenge.status === "completed" || myPoints !== null) && <div className="mt-2 flex items-center gap-3 text-xs"><span className="text-muted-foreground">You: <b className="text-foreground">{myPoints?.toLocaleString() ?? "—"}</b></span><span className="text-muted-foreground">Them: <b className="text-foreground">{otherPoints?.toLocaleString() ?? "—"}</b></span></div>}
    </div></div>
    <div className="flex shrink-0 flex-col items-end gap-2"><StatusBadge status={challenge.status}/>{challenge.status === "pending" && !isChallenger && <div className="flex gap-2"><Button size="sm" variant="outline" className="h-7 border-red-200 text-xs text-red-600 hover:bg-red-50" onClick={() => onDecline(challenge.id)} disabled={isResponding}>Decline</Button><Button size="sm" className="h-7 text-xs" onClick={() => onAccept(challenge.id)} disabled={isResponding}>Accept</Button></div>}{myGameId && (challenge.status === "accepted" || (challenge.status === "pending" && isChallenger)) && <Button size="sm" variant={challenge.status === "pending" ? "outline" : "default"} className="h-7 gap-1 text-xs" onClick={() => onPlay(challenge)}>{myPoints !== null ? "View" : challenge.status === "pending" ? "Play now" : "Play"}<ChevronRight className="h-3 w-3"/></Button>}</div>
  </div></CardContent></Card>;
}

function MinesweeperChallengeCard({ challenge, myProfileId, onAccept, onDecline, onPlay, onRematch, isResponding }: {
  challenge: MinesweeperChallengeDetail; myProfileId: number; onAccept: (id: number) => void; onDecline: (id: number) => void;
  onPlay: (challenge: MinesweeperChallengeDetail) => void; onRematch?: (challenge: MinesweeperChallengeDetail) => void; isResponding: boolean;
}) {
  const isChallenger = challenge.challengerId === myProfileId;
  const opponent = isChallenger ? challenge.challengedUsername : challenge.challengerUsername;
  const avatar = isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar;
  const xp = isChallenger ? challenge.challengedXp : challenge.challengerXp;
  const myPoints = isChallenger ? challenge.challengerPoints : challenge.challengedPoints;
  const otherPoints = isChallenger ? challenge.challengedPoints : challenge.challengerPoints;
  const myGameId = isChallenger ? challenge.challengerGameId : challenge.challengedGameId;
  const isWinner = challenge.winnerId === myProfileId;
  const isTie = challenge.status === "completed" && challenge.winnerId === null;
  const level = MINESWEEPER_LEVELS[challenge.difficulty];
  return <Card className="hover:shadow-md transition-shadow border-emerald-200/70 dark:border-emerald-800/40"><CardContent className="p-4"><div className="flex items-start justify-between gap-3">
    <div className="flex min-w-0 items-center gap-3"><Avatar src={avatar} name={opponent} size={10}/><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="truncate font-semibold">{opponent}</p><LevelBadge xp={xp} size="xs"/>{challenge.status === "completed" && <span className={`flex items-center gap-1 text-xs font-bold ${isWinner ? "text-yellow-600" : isTie ? "text-slate-500" : "text-red-500"}`}>{isWinner ? <><Crown className="h-3 w-3"/> Won +10 💎</> : isTie ? <><Minus className="h-3 w-3"/> Tie +2 💎</> : <><XCircle className="h-3 w-3"/> Lost</>}</span>}</div>
      <div className="mt-0.5 flex flex-wrap items-center gap-2"><Badge className="border-emerald-200 bg-emerald-100 text-emerald-700">Minesweeper</Badge><span className="text-xs capitalize text-muted-foreground">{level.label} · {level.size}×{level.size} · {level.mines} mines</span><span className="text-xs text-muted-foreground">{timeAgo(challenge.createdAt)}</span><span className="text-[10px] text-muted-foreground italic">{isChallenger ? "You challenged" : "Challenged you"}</span></div>
      {(challenge.status === "accepted" || challenge.status === "completed" || myPoints !== null) && <div className="mt-2 flex items-center gap-3 text-xs"><span className="text-muted-foreground">You: <b className="text-foreground">{myPoints?.toLocaleString() ?? "—"}</b></span><span className="text-muted-foreground">Them: <b className="text-foreground">{otherPoints?.toLocaleString() ?? "—"}</b></span></div>}
    </div></div>
    <div className="flex shrink-0 flex-col items-end gap-2"><StatusBadge status={challenge.status}/>{challenge.status === "pending" && !isChallenger && <div className="flex gap-2"><Button size="sm" variant="outline" className="h-7 border-red-200 text-xs text-red-600 hover:bg-red-50" onClick={() => onDecline(challenge.id)} disabled={isResponding}>Decline</Button><Button size="sm" className="h-7 text-xs" onClick={() => onAccept(challenge.id)} disabled={isResponding}>Accept</Button></div>}{myGameId && (challenge.status === "accepted" || (challenge.status === "pending" && isChallenger)) && <Button size="sm" variant={challenge.status === "pending" ? "outline" : "default"} className="h-7 gap-1 text-xs" onClick={() => onPlay(challenge)}>{myPoints !== null ? "View" : challenge.status === "pending" ? "Play now" : "Play"}<ChevronRight className="h-3 w-3"/></Button>}{challenge.status === "completed" && onRematch && <Button size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => onRematch(challenge)}><RotateCcw className="h-3 w-3"/> Rematch</Button>}</div>
  </div></CardContent></Card>;
}

function SlidePuzzleChallengeCard({ challenge, myProfileId, onAccept, onDecline, onPlay, onRematch, isResponding }: {
  challenge: SlidePuzzleChallengeDetail; myProfileId: number; onAccept: (id: number) => void; onDecline: (id: number) => void;
  onPlay: (challenge: SlidePuzzleChallengeDetail) => void; onRematch?: (challenge: SlidePuzzleChallengeDetail) => void; isResponding: boolean;
}) {
  const isChallenger = challenge.challengerId === myProfileId;
  const opponent = isChallenger ? challenge.challengedUsername : challenge.challengerUsername;
  const avatar = isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar;
  const xp = isChallenger ? challenge.challengedXp : challenge.challengerXp;
  const myPoints = isChallenger ? challenge.challengerPoints : challenge.challengedPoints;
  const otherPoints = isChallenger ? challenge.challengedPoints : challenge.challengerPoints;
  const myGameId = isChallenger ? challenge.challengerGameId : challenge.challengedGameId;
  const isWinner = challenge.winnerId === myProfileId;
  const isTie = challenge.status === "completed" && challenge.winnerId === null;
  const level = SLIDE_PUZZLE_LEVELS[challenge.difficulty];
  const styleLabel = SLIDE_PUZZLE_TILE_STYLES.find((style) => style.id === challenge.tileStyle)?.label ?? challenge.tileStyle;
  return <Card className="hover:shadow-md transition-shadow border-sky-200/70 dark:border-sky-800/40"><CardContent className="p-4"><div className="flex items-start justify-between gap-3">
    <div className="flex min-w-0 items-center gap-3"><Avatar src={avatar} name={opponent} size={10}/><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="truncate font-semibold">{opponent}</p><LevelBadge xp={xp} size="xs"/>{challenge.status === "completed" && <span className={`flex items-center gap-1 text-xs font-bold ${isWinner ? "text-yellow-600" : isTie ? "text-slate-500" : "text-red-500"}`}>{isWinner ? <><Crown className="h-3 w-3"/> Won +10 💎</> : isTie ? <><Minus className="h-3 w-3"/> Tie +2 💎</> : <><XCircle className="h-3 w-3"/> Lost</>}</span>}</div>
      <div className="mt-0.5 flex flex-wrap items-center gap-2"><Badge className="border-sky-200 bg-sky-100 text-sky-700">Slide Puzzle</Badge><span className="text-xs capitalize text-muted-foreground">{level.label} · {level.size}×{level.size} · {styleLabel}</span><span className="text-xs text-muted-foreground">{timeAgo(challenge.createdAt)}</span><span className="text-[10px] text-muted-foreground italic">{isChallenger ? "You challenged" : "Challenged you"}</span></div>
      {(challenge.status === "accepted" || challenge.status === "completed" || myPoints !== null) && <div className="mt-2 flex items-center gap-3 text-xs"><span className="text-muted-foreground">You: <b className="text-foreground">{myPoints?.toLocaleString() ?? "—"}</b></span><span className="text-muted-foreground">Them: <b className="text-foreground">{otherPoints?.toLocaleString() ?? "—"}</b></span></div>}
    </div></div>
    <div className="flex shrink-0 flex-col items-end gap-2"><StatusBadge status={challenge.status}/>{challenge.status === "pending" && !isChallenger && <div className="flex gap-2"><Button size="sm" variant="outline" className="h-7 border-red-200 text-xs text-red-600 hover:bg-red-50" onClick={() => onDecline(challenge.id)} disabled={isResponding}>Decline</Button><Button size="sm" className="h-7 text-xs" onClick={() => onAccept(challenge.id)} disabled={isResponding}>Accept</Button></div>}{myGameId && (challenge.status === "accepted" || (challenge.status === "pending" && isChallenger)) && <Button size="sm" variant={challenge.status === "pending" ? "outline" : "default"} className="h-7 gap-1 text-xs" onClick={() => onPlay(challenge)}>{myPoints !== null ? "View" : challenge.status === "pending" ? "Play now" : "Play"}<ChevronRight className="h-3 w-3"/></Button>}{challenge.status === "completed" && onRematch && <Button size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => onRematch(challenge)}><RotateCcw className="h-3 w-3"/> Rematch</Button>}</div>
  </div></CardContent></Card>;
}

function Game2048ChallengeCard({ challenge, myProfileId, onAccept, onDecline, onPlay, onRematch, isResponding }: {
  challenge: Game2048ChallengeDetail; myProfileId: number; onAccept: (id: number) => void; onDecline: (id: number) => void;
  onPlay: (challenge: Game2048ChallengeDetail) => void; onRematch?: (challenge: Game2048ChallengeDetail) => void; isResponding: boolean;
}) {
  const isChallenger = challenge.challengerId === myProfileId;
  const opponent = isChallenger ? challenge.challengedUsername : challenge.challengerUsername;
  const avatar = isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar;
  const xp = isChallenger ? challenge.challengedXp : challenge.challengerXp;
  const myPoints = isChallenger ? challenge.challengerPoints : challenge.challengedPoints;
  const otherPoints = isChallenger ? challenge.challengedPoints : challenge.challengerPoints;
  const myMaxTile = isChallenger ? challenge.challengerMaxTile : challenge.challengedMaxTile;
  const otherMaxTile = isChallenger ? challenge.challengedMaxTile : challenge.challengerMaxTile;
  const myGameId = isChallenger ? challenge.challengerGameId : challenge.challengedGameId;
  const isWinner = challenge.winnerId === myProfileId;
  const isTie = challenge.status === "completed" && challenge.winnerId === null;
  const level = GAME_2048_LEVELS[challenge.difficulty];
  return <Card className="hover:shadow-md transition-shadow border-orange-200/70 dark:border-orange-800/40"><CardContent className="p-4"><div className="flex items-start justify-between gap-3">
    <div className="flex min-w-0 items-center gap-3"><Avatar src={avatar} name={opponent} size={10}/><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="truncate font-semibold">{opponent}</p><LevelBadge xp={xp} size="xs"/>{challenge.status === "completed" && <span className={`flex items-center gap-1 text-xs font-bold ${isWinner ? "text-yellow-600" : isTie ? "text-slate-500" : "text-red-500"}`}>{isWinner ? <><Crown className="h-3 w-3"/> Won +10 💎</> : isTie ? <><Minus className="h-3 w-3"/> Tie +2 💎</> : <><XCircle className="h-3 w-3"/> Lost</>}</span>}</div>
      <div className="mt-0.5 flex flex-wrap items-center gap-2"><Badge className="border-orange-200 bg-orange-100 text-orange-700">2048</Badge><span className="text-xs capitalize text-muted-foreground">{level.label} · {level.size}×{level.size} · target {level.targetTile}</span><span className="text-xs text-muted-foreground">{timeAgo(challenge.createdAt)}</span><span className="text-[10px] text-muted-foreground italic">{isChallenger ? "You challenged" : "Challenged you"}</span></div>
      {(challenge.status === "accepted" || challenge.status === "completed" || myPoints !== null) && <div className="mt-2 flex items-center gap-3 text-xs"><span className="text-muted-foreground">You: <b className="text-foreground">{myPoints?.toLocaleString() ?? "—"}{myMaxTile != null ? ` (tile ${myMaxTile})` : ""}</b></span><span className="text-muted-foreground">Them: <b className="text-foreground">{otherPoints?.toLocaleString() ?? "—"}{otherMaxTile != null ? ` (tile ${otherMaxTile})` : ""}</b></span></div>}
    </div></div>
    <div className="flex shrink-0 flex-col items-end gap-2"><StatusBadge status={challenge.status}/>{challenge.status === "pending" && !isChallenger && <div className="flex gap-2"><Button size="sm" variant="outline" className="h-7 border-red-200 text-xs text-red-600 hover:bg-red-50" onClick={() => onDecline(challenge.id)} disabled={isResponding}>Decline</Button><Button size="sm" className="h-7 text-xs" onClick={() => onAccept(challenge.id)} disabled={isResponding}>Accept</Button></div>}{myGameId && (challenge.status === "accepted" || (challenge.status === "pending" && isChallenger)) && <Button size="sm" variant={challenge.status === "pending" ? "outline" : "default"} className="h-7 gap-1 text-xs" onClick={() => onPlay(challenge)}>{myPoints !== null ? "View" : challenge.status === "pending" ? "Play now" : "Play"}<ChevronRight className="h-3 w-3"/></Button>}{challenge.status === "completed" && onRematch && <Button size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => onRematch(challenge)}><RotateCcw className="h-3 w-3"/> Rematch</Button>}</div>
  </div></CardContent></Card>;
}

function JumbleChallengeCard({ challenge, myProfileId, onAccept, onDecline, onPlay, onRematch, isResponding }: {
  challenge: JumbleChallengeDetail; myProfileId: number; onAccept: (id: number) => void; onDecline: (id: number) => void;
  onPlay: (challenge: JumbleChallengeDetail) => void; onRematch?: (challenge: JumbleChallengeDetail) => void; isResponding: boolean;
}) {
  const isChallenger = challenge.challengerId === myProfileId;
  const opponent = isChallenger ? challenge.challengedUsername : challenge.challengerUsername;
  const avatar = isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar;
  const xp = isChallenger ? challenge.challengedXp : challenge.challengerXp;
  const myPoints = isChallenger ? challenge.challengerPoints : challenge.challengedPoints;
  const otherPoints = isChallenger ? challenge.challengedPoints : challenge.challengerPoints;
  const myCorrect = isChallenger ? challenge.challengerCorrect : challenge.challengedCorrect;
  const otherCorrect = isChallenger ? challenge.challengedCorrect : challenge.challengerCorrect;
  const myGameId = isChallenger ? challenge.challengerGameId : challenge.challengedGameId;
  const isWinner = challenge.winnerId === myProfileId;
  const isTie = challenge.status === "completed" && challenge.winnerId === null;
  const level = JUMBLE_LEVELS[challenge.difficulty];
  return <Card className="hover:shadow-md transition-shadow border-cyan-200/70 dark:border-cyan-800/40"><CardContent className="p-4"><div className="flex items-start justify-between gap-3">
    <div className="flex min-w-0 items-center gap-3"><Avatar src={avatar} name={opponent} size={10}/><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="truncate font-semibold">{opponent}</p><LevelBadge xp={xp} size="xs"/>{challenge.status === "completed" && <span className={`flex items-center gap-1 text-xs font-bold ${isWinner ? "text-yellow-600" : isTie ? "text-slate-500" : "text-red-500"}`}>{isWinner ? <><Crown className="h-3 w-3"/> Won +10 💎</> : isTie ? <><Minus className="h-3 w-3"/> Tie +2 💎</> : <><XCircle className="h-3 w-3"/> Lost</>}</span>}</div>
      <div className="mt-0.5 flex flex-wrap items-center gap-2"><Badge className="border-cyan-200 bg-cyan-100 text-cyan-700">Jumble Words</Badge><span className="text-xs capitalize text-muted-foreground">{level.label} · {challenge.questions || level.questions} words</span><span className="text-xs text-muted-foreground">{timeAgo(challenge.createdAt)}</span><span className="text-[10px] text-muted-foreground italic">{isChallenger ? "You challenged" : "Challenged you"}</span></div>
      {(challenge.status === "accepted" || challenge.status === "completed" || myPoints !== null) && <div className="mt-2 flex items-center gap-3 text-xs"><span className="text-muted-foreground">You: <b className="text-foreground">{myPoints?.toLocaleString() ?? "—"}{myCorrect != null ? ` (${myCorrect}/${challenge.questions || level.questions})` : ""}</b></span><span className="text-muted-foreground">Them: <b className="text-foreground">{otherPoints?.toLocaleString() ?? "—"}{otherCorrect != null ? ` (${otherCorrect}/${challenge.questions || level.questions})` : ""}</b></span></div>}
    </div></div>
    <div className="flex shrink-0 flex-col items-end gap-2"><StatusBadge status={challenge.status}/>{challenge.status === "pending" && !isChallenger && <div className="flex gap-2"><Button size="sm" variant="outline" className="h-7 border-red-200 text-xs text-red-600 hover:bg-red-50" onClick={() => onDecline(challenge.id)} disabled={isResponding}>Decline</Button><Button size="sm" className="h-7 text-xs" onClick={() => onAccept(challenge.id)} disabled={isResponding}>Accept</Button></div>}{myGameId && (challenge.status === "accepted" || (challenge.status === "pending" && isChallenger)) && <Button size="sm" variant={challenge.status === "pending" ? "outline" : "default"} className="h-7 gap-1 text-xs" onClick={() => onPlay(challenge)}>{myPoints !== null ? "View" : challenge.status === "pending" ? "Play now" : "Play"}<ChevronRight className="h-3 w-3"/></Button>}{challenge.status === "completed" && onRematch && <Button size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => onRematch(challenge)}><RotateCcw className="h-3 w-3"/> Rematch</Button>}</div>
  </div></CardContent></Card>;
}

function SnakeChallengeCard({ challenge, myProfileId, onAccept, onDecline, onPlay, onRematch, isResponding }: {
  challenge: SnakeChallengeDetail; myProfileId: number; onAccept: (id: number) => void; onDecline: (id: number) => void;
  onPlay: (challenge: SnakeChallengeDetail) => void; onRematch?: (challenge: SnakeChallengeDetail) => void; isResponding: boolean;
}) {
  const isChallenger = challenge.challengerId === myProfileId;
  const opponent = isChallenger ? challenge.challengedUsername : challenge.challengerUsername;
  const avatar = isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar;
  const xp = isChallenger ? challenge.challengedXp : challenge.challengerXp;
  const myPoints = isChallenger ? challenge.challengerPoints : challenge.challengedPoints;
  const otherPoints = isChallenger ? challenge.challengedPoints : challenge.challengerPoints;
  const myFood = isChallenger ? challenge.challengerFoodEaten : challenge.challengedFoodEaten;
  const otherFood = isChallenger ? challenge.challengedFoodEaten : challenge.challengerFoodEaten;
  const myGameId = isChallenger ? challenge.challengerGameId : challenge.challengedGameId;
  const isWinner = challenge.winnerId === myProfileId;
  const isTie = challenge.status === "completed" && challenge.winnerId === null;
  const level = SNAKE_LEVELS[challenge.difficulty];
  return <Card className="hover:shadow-md transition-shadow border-green-200/70 dark:border-green-800/40"><CardContent className="p-4"><div className="flex items-start justify-between gap-3">
    <div className="flex min-w-0 items-center gap-3"><Avatar src={avatar} name={opponent} size={10}/><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="truncate font-semibold">{opponent}</p><LevelBadge xp={xp} size="xs"/>{challenge.status === "completed" && <span className={`flex items-center gap-1 text-xs font-bold ${isWinner ? "text-yellow-600" : isTie ? "text-slate-500" : "text-red-500"}`}>{isWinner ? <><Crown className="h-3 w-3"/> Won +10 💎</> : isTie ? <><Minus className="h-3 w-3"/> Tie +2 💎</> : <><XCircle className="h-3 w-3"/> Lost</>}</span>}</div>
      <div className="mt-0.5 flex flex-wrap items-center gap-2"><Badge className="border-green-200 bg-green-100 text-green-700">Snake</Badge><span className="text-xs capitalize text-muted-foreground">{level.label} · {level.gridSize}×{level.gridSize} · endless apples</span><span className="text-xs text-muted-foreground">{timeAgo(challenge.createdAt)}</span><span className="text-[10px] text-muted-foreground italic">{isChallenger ? "You challenged" : "Challenged you"}</span></div>
      {(challenge.status === "accepted" || challenge.status === "completed" || myPoints !== null) && <div className="mt-2 flex items-center gap-3 text-xs"><span className="text-muted-foreground">You: <b className="text-foreground">{myPoints?.toLocaleString() ?? "—"}{myFood != null ? ` (${myFood} food)` : ""}</b></span><span className="text-muted-foreground">Them: <b className="text-foreground">{otherPoints?.toLocaleString() ?? "—"}{otherFood != null ? ` (${otherFood} food)` : ""}</b></span></div>}
    </div></div>
    <div className="flex shrink-0 flex-col items-end gap-2"><StatusBadge status={challenge.status}/>{challenge.status === "pending" && !isChallenger && <div className="flex gap-2"><Button size="sm" variant="outline" className="h-7 border-red-200 text-xs text-red-600 hover:bg-red-50" onClick={() => onDecline(challenge.id)} disabled={isResponding}>Decline</Button><Button size="sm" className="h-7 text-xs" onClick={() => onAccept(challenge.id)} disabled={isResponding}>Accept</Button></div>}{myGameId && (challenge.status === "accepted" || (challenge.status === "pending" && isChallenger)) && <Button size="sm" variant={challenge.status === "pending" ? "outline" : "default"} className="h-7 gap-1 text-xs" onClick={() => onPlay(challenge)}>{myPoints !== null ? "View" : challenge.status === "pending" ? "Play now" : "Play"}<ChevronRight className="h-3 w-3"/></Button>}{challenge.status === "completed" && onRematch && <Button size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => onRematch(challenge)}><RotateCcw className="h-3 w-3"/> Rematch</Button>}</div>
  </div></CardContent></Card>;
}

function BallRollChallengeCard({ challenge, myProfileId, onAccept, onDecline, onPlay, onRematch, isResponding }: {
  challenge: BallRollChallengeDetail; myProfileId: number; onAccept: (id: number) => void; onDecline: (id: number) => void;
  onPlay: (challenge: BallRollChallengeDetail) => void; onRematch?: (challenge: BallRollChallengeDetail) => void; isResponding: boolean;
}) {
  const isChallenger = challenge.challengerId === myProfileId;
  const opponent = isChallenger ? challenge.challengedUsername : challenge.challengerUsername;
  const avatar = isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar;
  const xp = isChallenger ? challenge.challengedXp : challenge.challengerXp;
  const myPoints = isChallenger ? challenge.challengerPoints : challenge.challengedPoints;
  const otherPoints = isChallenger ? challenge.challengedPoints : challenge.challengerPoints;
  const myMoves = isChallenger ? challenge.challengerMoves : challenge.challengedMoves;
  const otherMoves = isChallenger ? challenge.challengedMoves : challenge.challengerMoves;
  const myGameId = isChallenger ? challenge.challengerGameId : challenge.challengedGameId;
  const level = BALL_ROLL_LEVELS[challenge.difficulty];
  const isWinner = challenge.winnerId === myProfileId;
  const isTie = challenge.status === "completed" && challenge.winnerId === null;
  return <Card className="border-emerald-200/70 transition-shadow hover:shadow-md dark:border-emerald-800/40"><CardContent className="p-4"><div className="flex items-start justify-between gap-3">
    <div className="flex min-w-0 items-center gap-3"><Avatar src={avatar} name={opponent} size={10}/><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="truncate font-semibold">{opponent}</p><LevelBadge xp={xp} size="xs"/>{challenge.status === "completed" && <span className={`flex items-center gap-1 text-xs font-bold ${isWinner ? "text-yellow-600" : isTie ? "text-slate-500" : "text-red-500"}`}>{isWinner ? <><Crown className="h-3 w-3"/> Won +10 💎</> : isTie ? <><Minus className="h-3 w-3"/> Tie +2 💎</> : <><XCircle className="h-3 w-3"/> Lost</>}</span>}</div>
      <div className="mt-0.5 flex flex-wrap items-center gap-2"><Badge className="border-emerald-200 bg-emerald-100 text-emerald-700">Ball Roll</Badge><span className="text-xs text-muted-foreground">{level.label} · {level.cols}×{level.rows} board · same puzzle</span><span className="text-xs text-muted-foreground">{timeAgo(challenge.createdAt)}</span><span className="text-[10px] italic text-muted-foreground">{isChallenger ? "You challenged" : "Challenged you"}</span></div>
      {(challenge.status === "accepted" || challenge.status === "completed" || myPoints !== null) && <div className="mt-2 flex items-center gap-3 text-xs"><span className="text-muted-foreground">You: <b className="text-foreground">{myPoints?.toLocaleString() ?? "—"}{myMoves != null ? ` (${myMoves} moves)` : ""}</b></span><span className="text-muted-foreground">Them: <b className="text-foreground">{otherPoints?.toLocaleString() ?? "—"}{otherMoves != null ? ` (${otherMoves} moves)` : ""}</b></span></div>}
    </div></div>
    <div className="flex shrink-0 flex-col items-end gap-2"><StatusBadge status={challenge.status}/>{challenge.status === "pending" && !isChallenger && <div className="flex gap-2"><Button size="sm" variant="outline" className="h-7 border-red-200 text-xs text-red-600 hover:bg-red-50" onClick={() => onDecline(challenge.id)} disabled={isResponding}>Decline</Button><Button size="sm" className="h-7 text-xs" onClick={() => onAccept(challenge.id)} disabled={isResponding}>Accept</Button></div>}{myGameId && (challenge.status === "accepted" || (challenge.status === "pending" && isChallenger)) && <Button size="sm" variant={challenge.status === "pending" ? "outline" : "default"} className="h-7 gap-1 text-xs" onClick={() => onPlay(challenge)}>{myPoints !== null ? "View" : challenge.status === "pending" ? "Play now" : "Play"}<ChevronRight className="h-3 w-3"/></Button>}{challenge.status === "completed" && onRematch && <Button size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => onRematch(challenge)}><RotateCcw className="h-3 w-3"/> Rematch</Button>}</div>
  </div></CardContent></Card>;
}

function MazeChallengeCard({ challenge, myProfileId, onAccept, onDecline, onPlay, onRematch, isResponding }: {
  challenge: MazeChallengeDetail; myProfileId: number; onAccept: (id: number) => void; onDecline: (id: number) => void;
  onPlay: (challenge: MazeChallengeDetail) => void; onRematch?: (challenge: MazeChallengeDetail) => void; isResponding: boolean;
}) {
  const isChallenger = challenge.challengerId === myProfileId;
  const opponent = isChallenger ? challenge.challengedUsername : challenge.challengerUsername;
  const avatar = isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar;
  const xp = isChallenger ? challenge.challengedXp : challenge.challengerXp;
  const myPoints = isChallenger ? challenge.challengerPoints : challenge.challengedPoints;
  const otherPoints = isChallenger ? challenge.challengedPoints : challenge.challengerPoints;
  const myMoves = isChallenger ? challenge.challengerMoves : challenge.challengedMoves;
  const otherMoves = isChallenger ? challenge.challengedMoves : challenge.challengerMoves;
  const myGameId = isChallenger ? challenge.challengerGameId : challenge.challengedGameId;
  const level = MAZE_LEVELS[challenge.difficulty];
  const isWinner = challenge.winnerId === myProfileId;
  const isTie = challenge.status === "completed" && challenge.winnerId === null;
  return <Card className="border-teal-200/70 transition-shadow hover:shadow-md dark:border-teal-800/40"><CardContent className="p-4"><div className="flex items-start justify-between gap-3">
    <div className="flex min-w-0 items-center gap-3"><Avatar src={avatar} name={opponent} size={10}/><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="truncate font-semibold">{opponent}</p><LevelBadge xp={xp} size="xs"/>{challenge.status === "completed" && <span className={`flex items-center gap-1 text-xs font-bold ${isWinner ? "text-yellow-600" : isTie ? "text-slate-500" : "text-red-500"}`}>{isWinner ? <><Crown className="h-3 w-3"/> Won +10 💎</> : isTie ? <><Minus className="h-3 w-3"/> Tie +2 💎</> : <><XCircle className="h-3 w-3"/> Lost</>}</span>}</div>
      <div className="mt-0.5 flex flex-wrap items-center gap-2"><Badge className="border-teal-200 bg-teal-100 text-teal-700">Maze</Badge><span className="text-xs text-muted-foreground">{level.label} · {level.size}×{level.size} maze · same puzzle</span><span className="text-xs text-muted-foreground">{timeAgo(challenge.createdAt)}</span><span className="text-[10px] italic text-muted-foreground">{isChallenger ? "You challenged" : "Challenged you"}</span></div>
      {(challenge.status === "accepted" || challenge.status === "completed" || myPoints !== null) && <div className="mt-2 flex items-center gap-3 text-xs"><span className="text-muted-foreground">You: <b className="text-foreground">{myPoints?.toLocaleString() ?? "—"}{myMoves != null ? ` (${myMoves} moves)` : ""}</b></span><span className="text-muted-foreground">Them: <b className="text-foreground">{otherPoints?.toLocaleString() ?? "—"}{otherMoves != null ? ` (${otherMoves} moves)` : ""}</b></span></div>}
    </div></div>
    <div className="flex shrink-0 flex-col items-end gap-2"><StatusBadge status={challenge.status}/>{challenge.status === "pending" && !isChallenger && <div className="flex gap-2"><Button size="sm" variant="outline" className="h-7 border-red-200 text-xs text-red-600 hover:bg-red-50" onClick={() => onDecline(challenge.id)} disabled={isResponding}>Decline</Button><Button size="sm" className="h-7 text-xs" onClick={() => onAccept(challenge.id)} disabled={isResponding}>Accept</Button></div>}{myGameId && (challenge.status === "accepted" || (challenge.status === "pending" && isChallenger)) && <Button size="sm" variant={challenge.status === "pending" ? "outline" : "default"} className="h-7 gap-1 text-xs" onClick={() => onPlay(challenge)}>{myPoints !== null ? "View" : challenge.status === "pending" ? "Play now" : "Play"}<ChevronRight className="h-3 w-3"/></Button>}{challenge.status === "completed" && onRematch && <Button size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => onRematch(challenge)}><RotateCcw className="h-3 w-3"/> Rematch</Button>}</div>
  </div></CardContent></Card>;
}

function PipeConnectChallengeCard({ challenge, myProfileId, onAccept, onDecline, onPlay, onRematch, isResponding }: {
  challenge: PipeConnectChallengeDetail; myProfileId: number; onAccept: (id: number) => void; onDecline: (id: number) => void;
  onPlay: (challenge: PipeConnectChallengeDetail) => void; onRematch?: (challenge: PipeConnectChallengeDetail) => void; isResponding: boolean;
}) {
  const isChallenger = challenge.challengerId === myProfileId;
  const opponent = isChallenger ? challenge.challengedUsername : challenge.challengerUsername;
  const avatar = isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar;
  const xp = isChallenger ? challenge.challengedXp : challenge.challengerXp;
  const myPoints = isChallenger ? challenge.challengerPoints : challenge.challengedPoints;
  const otherPoints = isChallenger ? challenge.challengedPoints : challenge.challengerPoints;
  const myMoves = isChallenger ? challenge.challengerMoves : challenge.challengedMoves;
  const otherMoves = isChallenger ? challenge.challengedMoves : challenge.challengerMoves;
  const myGameId = isChallenger ? challenge.challengerGameId : challenge.challengedGameId;
  const isWinner = challenge.winnerId === myProfileId;
  const isTie = challenge.status === "completed" && challenge.winnerId === null;
  const level = PIPE_CONNECT_LEVELS[challenge.difficulty];
  return <Card className="hover:shadow-md transition-shadow border-sky-200/70 dark:border-sky-800/40"><CardContent className="p-4"><div className="flex items-start justify-between gap-3">
    <div className="flex min-w-0 items-center gap-3"><Avatar src={avatar} name={opponent} size={10}/><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="truncate font-semibold">{opponent}</p><LevelBadge xp={xp} size="xs"/>{challenge.status === "completed" && <span className={`flex items-center gap-1 text-xs font-bold ${isWinner ? "text-yellow-600" : isTie ? "text-slate-500" : "text-red-500"}`}>{isWinner ? <><Crown className="h-3 w-3"/> Won +10 💎</> : isTie ? <><Minus className="h-3 w-3"/> Tie +2 💎</> : <><XCircle className="h-3 w-3"/> Lost</>}</span>}</div>
      <div className="mt-0.5 flex flex-wrap items-center gap-2"><Badge className="border-sky-200 bg-sky-100 text-sky-700">Pipe Connect</Badge><span className="text-xs capitalize text-muted-foreground">{level.label} · {level.size}×{level.size} · {level.pairs} flow{level.pairs > 1 ? "s" : ""} · same pipeline</span><span className="text-xs text-muted-foreground">{timeAgo(challenge.createdAt)}</span><span className="text-[10px] text-muted-foreground italic">{isChallenger ? "You challenged" : "Challenged you"}</span></div>
      {(challenge.status === "accepted" || challenge.status === "completed" || myPoints !== null) && <div className="mt-2 flex items-center gap-3 text-xs"><span className="text-muted-foreground">You: <b className="text-foreground">{myPoints?.toLocaleString() ?? "—"}{myMoves != null ? ` (${myMoves} moves)` : ""}</b></span><span className="text-muted-foreground">Them: <b className="text-foreground">{otherPoints?.toLocaleString() ?? "—"}{otherMoves != null ? ` (${otherMoves} moves)` : ""}</b></span></div>}
    </div></div>
    <div className="flex shrink-0 flex-col items-end gap-2"><StatusBadge status={challenge.status}/>{challenge.status === "pending" && !isChallenger && <div className="flex gap-2"><Button size="sm" variant="outline" className="h-7 border-red-200 text-xs text-red-600 hover:bg-red-50" onClick={() => onDecline(challenge.id)} disabled={isResponding}>Decline</Button><Button size="sm" className="h-7 text-xs" onClick={() => onAccept(challenge.id)} disabled={isResponding}>Accept</Button></div>}{myGameId && (challenge.status === "accepted" || (challenge.status === "pending" && isChallenger)) && <Button size="sm" variant={challenge.status === "pending" ? "outline" : "default"} className="h-7 gap-1 text-xs" onClick={() => onPlay(challenge)}>{myPoints !== null ? "View" : challenge.status === "pending" ? "Play now" : "Play"}<ChevronRight className="h-3 w-3"/></Button>}{challenge.status === "completed" && onRematch && <Button size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => onRematch(challenge)}><RotateCcw className="h-3 w-3"/> Rematch</Button>}</div>
  </div></CardContent></Card>;
}

function BoxPushChallengeCard({ challenge, myProfileId, onAccept, onDecline, onPlay, onRematch, isResponding }: {
  challenge: BoxPushChallengeDetail; myProfileId: number; onAccept: (id: number) => void; onDecline: (id: number) => void;
  onPlay: (challenge: BoxPushChallengeDetail) => void; onRematch?: (challenge: BoxPushChallengeDetail) => void; isResponding: boolean;
}) {
  const isChallenger = challenge.challengerId === myProfileId;
  const opponent = isChallenger ? challenge.challengedUsername : challenge.challengerUsername;
  const avatar = isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar;
  const xp = isChallenger ? challenge.challengedXp : challenge.challengerXp;
  const myPoints = isChallenger ? challenge.challengerPoints : challenge.challengedPoints;
  const otherPoints = isChallenger ? challenge.challengedPoints : challenge.challengerPoints;
  const myMoves = isChallenger ? challenge.challengerMoves : challenge.challengedMoves;
  const otherMoves = isChallenger ? challenge.challengedMoves : challenge.challengerMoves;
  const myGameId = isChallenger ? challenge.challengerGameId : challenge.challengedGameId;
  const isWinner = challenge.winnerId === myProfileId;
  const isTie = challenge.status === "completed" && challenge.winnerId === null;
  const level = BOX_PUSH_LEVELS[challenge.difficulty];
  return <Card className="hover:shadow-md transition-shadow border-lime-200/70 dark:border-lime-800/40"><CardContent className="p-4"><div className="flex items-start justify-between gap-3">
    <div className="flex min-w-0 items-center gap-3"><Avatar src={avatar} name={opponent} size={10}/><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="truncate font-semibold">{opponent}</p><LevelBadge xp={xp} size="xs"/>{challenge.status === "completed" && <span className={`flex items-center gap-1 text-xs font-bold ${isWinner ? "text-yellow-600" : isTie ? "text-slate-500" : "text-red-500"}`}>{isWinner ? <><Crown className="h-3 w-3"/> Won +10 💎</> : isTie ? <><Minus className="h-3 w-3"/> Tie +2 💎</> : <><XCircle className="h-3 w-3"/> Lost</>}</span>}</div>
      <div className="mt-0.5 flex flex-wrap items-center gap-2"><Badge className="border-lime-200 bg-lime-100 text-lime-700">Box Push</Badge><span className="text-xs capitalize text-muted-foreground">{level.label} · {level.width}×{level.height} · {level.boxes} boxes · same puzzle</span><span className="text-xs text-muted-foreground">{timeAgo(challenge.createdAt)}</span><span className="text-[10px] text-muted-foreground italic">{isChallenger ? "You challenged" : "Challenged you"}</span></div>
      {(challenge.status === "accepted" || challenge.status === "completed" || myPoints !== null) && <div className="mt-2 flex items-center gap-3 text-xs"><span className="text-muted-foreground">You: <b className="text-foreground">{myPoints?.toLocaleString() ?? "—"}{myMoves != null ? ` (${myMoves} moves)` : ""}</b></span><span className="text-muted-foreground">Them: <b className="text-foreground">{otherPoints?.toLocaleString() ?? "—"}{otherMoves != null ? ` (${otherMoves} moves)` : ""}</b></span></div>}
    </div></div>
    <div className="flex shrink-0 flex-col items-end gap-2"><StatusBadge status={challenge.status}/>{challenge.status === "pending" && !isChallenger && <div className="flex gap-2"><Button size="sm" variant="outline" className="h-7 border-red-200 text-xs text-red-600 hover:bg-red-50" onClick={() => onDecline(challenge.id)} disabled={isResponding}>Decline</Button><Button size="sm" className="h-7 text-xs" onClick={() => onAccept(challenge.id)} disabled={isResponding}>Accept</Button></div>}{myGameId && (challenge.status === "accepted" || (challenge.status === "pending" && isChallenger)) && <Button size="sm" variant={challenge.status === "pending" ? "outline" : "default"} className="h-7 gap-1 text-xs" onClick={() => onPlay(challenge)}>{myPoints !== null ? "View" : challenge.status === "pending" ? "Play now" : "Play"}<ChevronRight className="h-3 w-3"/></Button>}{challenge.status === "completed" && onRematch && <Button size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => onRematch(challenge)}><RotateCcw className="h-3 w-3"/> Rematch</Button>}</div>
  </div></CardContent></Card>;
}

function LiquidTubeChallengeCard({ challenge, myProfileId, onAccept, onDecline, onPlay, onRematch, isResponding }: {
  challenge: LiquidTubeChallengeDetail; myProfileId: number; onAccept: (id: number) => void; onDecline: (id: number) => void;
  onPlay: (challenge: LiquidTubeChallengeDetail) => void; onRematch?: (challenge: LiquidTubeChallengeDetail) => void; isResponding: boolean;
}) {
  const isChallenger = challenge.challengerId === myProfileId;
  const opponent = isChallenger ? challenge.challengedUsername : challenge.challengerUsername;
  const avatar = isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar;
  const xp = isChallenger ? challenge.challengedXp : challenge.challengerXp;
  const myPoints = isChallenger ? challenge.challengerPoints : challenge.challengedPoints;
  const otherPoints = isChallenger ? challenge.challengedPoints : challenge.challengerPoints;
  const myMoves = isChallenger ? challenge.challengerMoves : challenge.challengedMoves;
  const otherMoves = isChallenger ? challenge.challengedMoves : challenge.challengerMoves;
  const myGameId = isChallenger ? challenge.challengerGameId : challenge.challengedGameId;
  const isWinner = challenge.winnerId === myProfileId;
  const isTie = challenge.status === "completed" && challenge.winnerId === null;
  const level = LIQUID_TUBE_LEVELS[challenge.difficulty];
  return <Card className="hover:shadow-md transition-shadow border-cyan-200/70 dark:border-cyan-800/40"><CardContent className="p-4"><div className="flex items-start justify-between gap-3">
    <div className="flex min-w-0 items-center gap-3"><Avatar src={avatar} name={opponent} size={10}/><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="truncate font-semibold">{opponent}</p><LevelBadge xp={xp} size="xs"/>{challenge.status === "completed" && <span className={`flex items-center gap-1 text-xs font-bold ${isWinner ? "text-yellow-600" : isTie ? "text-slate-500" : "text-red-500"}`}>{isWinner ? <><Crown className="h-3 w-3"/> Won +10 💎</> : isTie ? <><Minus className="h-3 w-3"/> Tie +2 💎</> : <><XCircle className="h-3 w-3"/> Lost</>}</span>}</div>
      <div className="mt-0.5 flex flex-wrap items-center gap-2"><Badge className="border-cyan-200 bg-cyan-100 text-cyan-700">Liquid Tube</Badge><span className="text-xs capitalize text-muted-foreground">{level.label} · {level.colors} colors · {level.tubes} tubes · same puzzle</span><span className="text-xs text-muted-foreground">{timeAgo(challenge.createdAt)}</span><span className="text-[10px] text-muted-foreground italic">{isChallenger ? "You challenged" : "Challenged you"}</span></div>
      {(challenge.status === "accepted" || challenge.status === "completed" || myPoints !== null) && <div className="mt-2 flex items-center gap-3 text-xs"><span className="text-muted-foreground">You: <b className="text-foreground">{myPoints?.toLocaleString() ?? "—"}{myMoves != null ? ` (${myMoves} moves)` : ""}</b></span><span className="text-muted-foreground">Them: <b className="text-foreground">{otherPoints?.toLocaleString() ?? "—"}{otherMoves != null ? ` (${otherMoves} moves)` : ""}</b></span></div>}
    </div></div>
    <div className="flex shrink-0 flex-col items-end gap-2"><StatusBadge status={challenge.status}/>{challenge.status === "pending" && !isChallenger && <div className="flex gap-2"><Button size="sm" variant="outline" className="h-7 border-red-200 text-xs text-red-600 hover:bg-red-50" onClick={() => onDecline(challenge.id)} disabled={isResponding}>Decline</Button><Button size="sm" className="h-7 text-xs" onClick={() => onAccept(challenge.id)} disabled={isResponding}>Accept</Button></div>}{myGameId && (challenge.status === "accepted" || (challenge.status === "pending" && isChallenger)) && <Button size="sm" variant={challenge.status === "pending" ? "outline" : "default"} className="h-7 gap-1 text-xs" onClick={() => onPlay(challenge)}>{myPoints !== null ? "View" : challenge.status === "pending" ? "Play now" : "Play"}<ChevronRight className="h-3 w-3"/></Button>}{challenge.status === "completed" && onRematch && <Button size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => onRematch(challenge)}><RotateCcw className="h-3 w-3"/> Rematch</Button>}</div>
  </div></CardContent></Card>;
}


function BallSortChallengeCard({ challenge, myProfileId, onAccept, onDecline, onPlay, onRematch, isResponding }: {
  challenge: BallSortChallengeDetail; myProfileId: number; onAccept: (id: number) => void; onDecline: (id: number) => void;
  onPlay: (challenge: BallSortChallengeDetail) => void; onRematch?: (challenge: BallSortChallengeDetail) => void; isResponding: boolean;
}) {
  const isChallenger = challenge.challengerId === myProfileId;
  const opponent = isChallenger ? challenge.challengedUsername : challenge.challengerUsername;
  const avatar = isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar;
  const xp = isChallenger ? challenge.challengedXp : challenge.challengerXp;
  const myPoints = isChallenger ? challenge.challengerPoints : challenge.challengedPoints;
  const otherPoints = isChallenger ? challenge.challengedPoints : challenge.challengerPoints;
  const myMoves = isChallenger ? challenge.challengerMoves : challenge.challengedMoves;
  const otherMoves = isChallenger ? challenge.challengedMoves : challenge.challengerMoves;
  const myGameId = isChallenger ? challenge.challengerGameId : challenge.challengedGameId;
  const isWinner = challenge.winnerId === myProfileId;
  const isTie = challenge.status === "completed" && challenge.winnerId === null;
  const level = BALL_SORT_LEVELS[challenge.difficulty];
  return <Card className="hover:shadow-md transition-shadow border-pink-200/70 dark:border-pink-800/40"><CardContent className="p-4"><div className="flex items-start justify-between gap-3">
    <div className="flex min-w-0 items-center gap-3"><Avatar src={avatar} name={opponent} size={10}/><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="truncate font-semibold">{opponent}</p><LevelBadge xp={xp} size="xs"/>{challenge.status === "completed" && <span className={`flex items-center gap-1 text-xs font-bold ${isWinner ? "text-yellow-600" : isTie ? "text-slate-500" : "text-red-500"}`}>{isWinner ? <><Crown className="h-3 w-3"/> Won +10 💎</> : isTie ? <><Minus className="h-3 w-3"/> Tie +2 💎</> : <><XCircle className="h-3 w-3"/> Lost</>}</span>}</div>
      <div className="mt-0.5 flex flex-wrap items-center gap-2"><Badge className="border-pink-200 bg-pink-100 text-pink-700">Ball Sort</Badge><span className="text-xs capitalize text-muted-foreground">{level.label} · {level.colors} colors · {level.tubes} tubes · same puzzle</span><span className="text-xs text-muted-foreground">{timeAgo(challenge.createdAt)}</span><span className="text-[10px] text-muted-foreground italic">{isChallenger ? "You challenged" : "Challenged you"}</span></div>
      {(challenge.status === "accepted" || challenge.status === "completed" || myPoints !== null) && <div className="mt-2 flex items-center gap-3 text-xs"><span className="text-muted-foreground">You: <b className="text-foreground">{myPoints?.toLocaleString() ?? "—"}{myMoves != null ? ` (${myMoves} moves)` : ""}</b></span><span className="text-muted-foreground">Them: <b className="text-foreground">{otherPoints?.toLocaleString() ?? "—"}{otherMoves != null ? ` (${otherMoves} moves)` : ""}</b></span></div>}
    </div></div>
    <div className="flex shrink-0 flex-col items-end gap-2"><StatusBadge status={challenge.status}/>{challenge.status === "pending" && !isChallenger && <div className="flex gap-2"><Button size="sm" variant="outline" className="h-7 border-red-200 text-xs text-red-600 hover:bg-red-50" onClick={() => onDecline(challenge.id)} disabled={isResponding}>Decline</Button><Button size="sm" className="h-7 text-xs" onClick={() => onAccept(challenge.id)} disabled={isResponding}>Accept</Button></div>}{myGameId && (challenge.status === "accepted" || (challenge.status === "pending" && isChallenger)) && <Button size="sm" variant={challenge.status === "pending" ? "outline" : "default"} className="h-7 gap-1 text-xs" onClick={() => onPlay(challenge)}>{myPoints !== null ? "View" : challenge.status === "pending" ? "Play now" : "Play"}<ChevronRight className="h-3 w-3"/></Button>}{challenge.status === "completed" && onRematch && <Button size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => onRematch(challenge)}><RotateCcw className="h-3 w-3"/> Rematch</Button>}</div>
  </div></CardContent></Card>;
}

function NumberSumsChallengeCard({ challenge, myProfileId, onAccept, onDecline, onPlay, onRematch, isResponding }: {
  challenge: NumberSumsChallengeDetail; myProfileId: number; onAccept: (id: number) => void; onDecline: (id: number) => void;
  onPlay: (challenge: NumberSumsChallengeDetail) => void; onRematch?: (challenge: NumberSumsChallengeDetail) => void; isResponding: boolean;
}) {
  const isChallenger = challenge.challengerId === myProfileId;
  const opponent = isChallenger ? challenge.challengedUsername : challenge.challengerUsername;
  const avatar = isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar;
  const xp = isChallenger ? challenge.challengedXp : challenge.challengerXp;
  const myPoints = isChallenger ? challenge.challengerPoints : challenge.challengedPoints;
  const otherPoints = isChallenger ? challenge.challengedPoints : challenge.challengerPoints;
  const myMoves = isChallenger ? challenge.challengerMoves : challenge.challengedMoves;
  const otherMoves = isChallenger ? challenge.challengedMoves : challenge.challengerMoves;
  const myGameId = isChallenger ? challenge.challengerGameId : challenge.challengedGameId;
  const isWinner = challenge.winnerId === myProfileId;
  const isTie = challenge.status === "completed" && challenge.winnerId === null;
  const level = NUMBER_SUMS_LEVELS[challenge.difficulty];
  return <Card className="hover:shadow-md transition-shadow border-indigo-200/70 dark:border-indigo-800/40"><CardContent className="p-4"><div className="flex items-start justify-between gap-3">
    <div className="flex min-w-0 items-center gap-3"><Avatar src={avatar} name={opponent} size={10}/><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="truncate font-semibold">{opponent}</p><LevelBadge xp={xp} size="xs"/>{challenge.status === "completed" && <span className={`flex items-center gap-1 text-xs font-bold ${isWinner ? "text-yellow-600" : isTie ? "text-slate-500" : "text-red-500"}`}>{isWinner ? <><Crown className="h-3 w-3"/> Won +10 💎</> : isTie ? <><Minus className="h-3 w-3"/> Tie +2 💎</> : <><XCircle className="h-3 w-3"/> Lost</>}</span>}</div>
      <div className="mt-0.5 flex flex-wrap items-center gap-2"><Badge className="border-indigo-200 bg-indigo-100 text-indigo-700">Number Sums</Badge><span className="text-xs capitalize text-muted-foreground">{level.label} · {level.size}×{level.size} grid · same puzzle</span><span className="text-xs text-muted-foreground">{timeAgo(challenge.createdAt)}</span><span className="text-[10px] text-muted-foreground italic">{isChallenger ? "You challenged" : "Challenged you"}</span></div>
      {(challenge.status === "accepted" || challenge.status === "completed" || myPoints !== null) && <div className="mt-2 flex items-center gap-3 text-xs"><span className="text-muted-foreground">You: <b className="text-foreground">{myPoints?.toLocaleString() ?? "—"}{myMoves != null ? ` (${myMoves} moves)` : ""}</b></span><span className="text-muted-foreground">Them: <b className="text-foreground">{otherPoints?.toLocaleString() ?? "—"}{otherMoves != null ? ` (${otherMoves} moves)` : ""}</b></span></div>}
    </div></div>
    <div className="flex shrink-0 flex-col items-end gap-2"><StatusBadge status={challenge.status}/>{challenge.status === "pending" && !isChallenger && <div className="flex gap-2"><Button size="sm" variant="outline" className="h-7 border-red-200 text-xs text-red-600 hover:bg-red-50" onClick={() => onDecline(challenge.id)} disabled={isResponding}>Decline</Button><Button size="sm" className="h-7 text-xs" onClick={() => onAccept(challenge.id)} disabled={isResponding}>Accept</Button></div>}{myGameId && (challenge.status === "accepted" || (challenge.status === "pending" && isChallenger)) && <Button size="sm" variant={challenge.status === "pending" ? "outline" : "default"} className="h-7 gap-1 text-xs" onClick={() => onPlay(challenge)}>{myPoints !== null ? "View" : challenge.status === "pending" ? "Play now" : "Play"}<ChevronRight className="h-3 w-3"/></Button>}{challenge.status === "completed" && onRematch && <Button size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => onRematch(challenge)}><RotateCcw className="h-3 w-3"/> Rematch</Button>}</div>
  </div></CardContent></Card>;
}


function NonogramChallengeCard({ challenge, myProfileId, onAccept, onDecline, onPlay, onRematch, isResponding }: {
  challenge: NonogramChallengeDetail; myProfileId: number; onAccept: (id: number) => void; onDecline: (id: number) => void;
  onPlay: (challenge: NonogramChallengeDetail) => void; onRematch?: (challenge: NonogramChallengeDetail) => void; isResponding: boolean;
}) {
  const isChallenger = challenge.challengerId === myProfileId;
  const opponent = isChallenger ? challenge.challengedUsername : challenge.challengerUsername;
  const avatar = isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar;
  const xp = isChallenger ? challenge.challengedXp : challenge.challengerXp;
  const myPoints = isChallenger ? challenge.challengerPoints : challenge.challengedPoints;
  const otherPoints = isChallenger ? challenge.challengedPoints : challenge.challengerPoints;
  const myMoves = isChallenger ? challenge.challengerMoves : challenge.challengedMoves;
  const otherMoves = isChallenger ? challenge.challengedMoves : challenge.challengerMoves;
  const myGameId = isChallenger ? challenge.challengerGameId : challenge.challengedGameId;
  const isWinner = challenge.winnerId === myProfileId;
  const isTie = challenge.status === "completed" && challenge.winnerId === null;
  const level = NONOGRAM_LEVELS[challenge.difficulty];
  return <Card className="hover:shadow-md transition-shadow border-teal-200/70 dark:border-teal-800/40"><CardContent className="p-4"><div className="flex items-start justify-between gap-3">
    <div className="flex min-w-0 items-center gap-3"><Avatar src={avatar} name={opponent} size={10}/><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="truncate font-semibold">{opponent}</p><LevelBadge xp={xp} size="xs"/>{challenge.status === "completed" && <span className={`flex items-center gap-1 text-xs font-bold ${isWinner ? "text-yellow-600" : isTie ? "text-slate-500" : "text-red-500"}`}>{isWinner ? <><Crown className="h-3 w-3"/> Won +10 💎</> : isTie ? <><Minus className="h-3 w-3"/> Tie +2 💎</> : <><XCircle className="h-3 w-3"/> Lost</>}</span>}</div>
      <div className="mt-0.5 flex flex-wrap items-center gap-2"><Badge className="border-teal-200 bg-teal-100 text-teal-700">Nonogram</Badge><span className="text-xs capitalize text-muted-foreground">{level.label} · {level.size}×{level.size} grid · same puzzle</span><span className="text-xs text-muted-foreground">{timeAgo(challenge.createdAt)}</span><span className="text-[10px] text-muted-foreground italic">{isChallenger ? "You challenged" : "Challenged you"}</span></div>
      {(challenge.status === "accepted" || challenge.status === "completed" || myPoints !== null) && <div className="mt-2 flex items-center gap-3 text-xs"><span className="text-muted-foreground">You: <b className="text-foreground">{myPoints?.toLocaleString() ?? "—"}{myMoves != null ? ` (${myMoves} moves)` : ""}</b></span><span className="text-muted-foreground">Them: <b className="text-foreground">{otherPoints?.toLocaleString() ?? "—"}{otherMoves != null ? ` (${otherMoves} moves)` : ""}</b></span></div>}
    </div></div>
    <div className="flex shrink-0 flex-col items-end gap-2"><StatusBadge status={challenge.status}/>{challenge.status === "pending" && !isChallenger && <div className="flex gap-2"><Button size="sm" variant="outline" className="h-7 border-red-200 text-xs text-red-600 hover:bg-red-50" onClick={() => onDecline(challenge.id)} disabled={isResponding}>Decline</Button><Button size="sm" className="h-7 text-xs" onClick={() => onAccept(challenge.id)} disabled={isResponding}>Accept</Button></div>}{myGameId && (challenge.status === "accepted" || (challenge.status === "pending" && isChallenger)) && <Button size="sm" variant={challenge.status === "pending" ? "outline" : "default"} className="h-7 gap-1 text-xs" onClick={() => onPlay(challenge)}>{myPoints !== null ? "View" : challenge.status === "pending" ? "Play now" : "Play"}<ChevronRight className="h-3 w-3"/></Button>}{challenge.status === "completed" && onRematch && <Button size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => onRematch(challenge)}><RotateCcw className="h-3 w-3"/> Rematch</Button>}</div>
  </div></CardContent></Card>;
}


function FindNumberChallengeCard({ challenge, myProfileId, onAccept, onDecline, onPlay, onRematch, isResponding }: {
  challenge: FindNumberChallengeDetail; myProfileId: number; onAccept: (id: number) => void; onDecline: (id: number) => void;
  onPlay: (challenge: FindNumberChallengeDetail) => void; onRematch?: (challenge: FindNumberChallengeDetail) => void; isResponding: boolean;
}) {
  const isChallenger = challenge.challengerId === myProfileId;
  const opponent = isChallenger ? challenge.challengedUsername : challenge.challengerUsername;
  const avatar = isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar;
  const xp = isChallenger ? challenge.challengedXp : challenge.challengerXp;
  const myPoints = isChallenger ? challenge.challengerPoints : challenge.challengedPoints;
  const otherPoints = isChallenger ? challenge.challengedPoints : challenge.challengerPoints;
  const myMoves = isChallenger ? challenge.challengerMoves : challenge.challengedMoves;
  const otherMoves = isChallenger ? challenge.challengedMoves : challenge.challengerMoves;
  const myGameId = isChallenger ? challenge.challengerGameId : challenge.challengedGameId;
  const isWinner = challenge.winnerId === myProfileId;
  const isTie = challenge.status === "completed" && challenge.winnerId === null;
  const level = FIND_NUMBER_LEVELS[challenge.difficulty];
  return <Card className="hover:shadow-md transition-shadow border-purple-200/70 dark:border-purple-800/40"><CardContent className="p-4"><div className="flex items-start justify-between gap-3">
    <div className="flex min-w-0 items-center gap-3"><Avatar src={avatar} name={opponent} size={10}/><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="truncate font-semibold">{opponent}</p><LevelBadge xp={xp} size="xs"/>{challenge.status === "completed" && <span className={`flex items-center gap-1 text-xs font-bold ${isWinner ? "text-yellow-600" : isTie ? "text-slate-500" : "text-red-500"}`}>{isWinner ? <><Crown className="h-3 w-3"/> Won +10 💎</> : isTie ? <><Minus className="h-3 w-3"/> Tie +2 💎</> : <><XCircle className="h-3 w-3"/> Lost</>}</span>}</div>
      <div className="mt-0.5 flex flex-wrap items-center gap-2"><Badge className="border-purple-200 bg-purple-100 text-purple-700">Find the Number</Badge><span className="text-xs capitalize text-muted-foreground">{level.label} · {level.size}×{level.size} · {level.count} numbers · same board</span><span className="text-xs text-muted-foreground">{timeAgo(challenge.createdAt)}</span><span className="text-[10px] text-muted-foreground italic">{isChallenger ? "You challenged" : "Challenged you"}</span></div>
      {(challenge.status === "accepted" || challenge.status === "completed" || myPoints !== null) && <div className="mt-2 flex items-center gap-3 text-xs"><span className="text-muted-foreground">You: <b className="text-foreground">{myPoints?.toLocaleString() ?? "—"}{myMoves != null ? ` (${myMoves} moves)` : ""}</b></span><span className="text-muted-foreground">Them: <b className="text-foreground">{otherPoints?.toLocaleString() ?? "—"}{otherMoves != null ? ` (${otherMoves} moves)` : ""}</b></span></div>}
    </div></div>
    <div className="flex shrink-0 flex-col items-end gap-2"><StatusBadge status={challenge.status}/>{challenge.status === "pending" && !isChallenger && <div className="flex gap-2"><Button size="sm" variant="outline" className="h-7 border-red-200 text-xs text-red-600 hover:bg-red-50" onClick={() => onDecline(challenge.id)} disabled={isResponding}>Decline</Button><Button size="sm" className="h-7 text-xs" onClick={() => onAccept(challenge.id)} disabled={isResponding}>Accept</Button></div>}{myGameId && (challenge.status === "accepted" || (challenge.status === "pending" && isChallenger)) && <Button size="sm" variant={challenge.status === "pending" ? "outline" : "default"} className="h-7 gap-1 text-xs" onClick={() => onPlay(challenge)}>{myPoints !== null ? "View" : challenge.status === "pending" ? "Play now" : "Play"}<ChevronRight className="h-3 w-3"/></Button>}{challenge.status === "completed" && onRematch && <Button size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => onRematch(challenge)}><RotateCcw className="h-3 w-3"/> Rematch</Button>}</div>
  </div></CardContent></Card>;
}


function SolitaireChallengeCard({ challenge, myProfileId, onAccept, onDecline, onPlay, onRematch, isResponding }: {
  challenge: SolitaireChallengeDetail; myProfileId: number; onAccept: (id: number) => void; onDecline: (id: number) => void;
  onPlay: (challenge: SolitaireChallengeDetail) => void; onRematch?: (challenge: SolitaireChallengeDetail) => void; isResponding: boolean;
}) {
  const isChallenger = challenge.challengerId === myProfileId;
  const opponent = isChallenger ? challenge.challengedUsername : challenge.challengerUsername;
  const avatar = isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar;
  const xp = isChallenger ? challenge.challengedXp : challenge.challengerXp;
  const myPoints = isChallenger ? challenge.challengerPoints : challenge.challengedPoints;
  const otherPoints = isChallenger ? challenge.challengedPoints : challenge.challengerPoints;
  const myMoves = isChallenger ? challenge.challengerMoves : challenge.challengedMoves;
  const otherMoves = isChallenger ? challenge.challengedMoves : challenge.challengerMoves;
  const myGameId = isChallenger ? challenge.challengerGameId : challenge.challengedGameId;
  const isWinner = challenge.winnerId === myProfileId;
  const isTie = challenge.status === "completed" && challenge.winnerId === null;
  const level = SOLITAIRE_LEVELS[challenge.difficulty];
  return <Card className="hover:shadow-md transition-shadow border-rose-200/70 dark:border-rose-800/40"><CardContent className="p-4"><div className="flex items-start justify-between gap-3">
    <div className="flex min-w-0 items-center gap-3"><Avatar src={avatar} name={opponent} size={10}/><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="truncate font-semibold">{opponent}</p><LevelBadge xp={xp} size="xs"/>{challenge.status === "completed" && <span className={`flex items-center gap-1 text-xs font-bold ${isWinner ? "text-yellow-600" : isTie ? "text-slate-500" : "text-red-500"}`}>{isWinner ? <><Crown className="h-3 w-3"/> Won +10 💎</> : isTie ? <><Minus className="h-3 w-3"/> Tie +2 💎</> : <><XCircle className="h-3 w-3"/> Lost</>}</span>}</div>
      <div className="mt-0.5 flex flex-wrap items-center gap-2"><Badge className="border-rose-200 bg-rose-100 text-rose-700">Solitaire</Badge><span className="text-xs capitalize text-muted-foreground">{level.label} · Draw {level.drawCount} · {level.maxRedeals === -1 ? "Unlimited redeals" : `${level.maxRedeals} redeals`} · same deal</span><span className="text-xs text-muted-foreground">{timeAgo(challenge.createdAt)}</span><span className="text-[10px] text-muted-foreground italic">{isChallenger ? "You challenged" : "Challenged you"}</span></div>
      {(challenge.status === "accepted" || challenge.status === "completed" || myPoints !== null) && <div className="mt-2 flex items-center gap-3 text-xs"><span className="text-muted-foreground">You: <b className="text-foreground">{myPoints?.toLocaleString() ?? "—"}{myMoves != null ? ` (${myMoves} moves)` : ""}</b></span><span className="text-muted-foreground">Them: <b className="text-foreground">{otherPoints?.toLocaleString() ?? "—"}{otherMoves != null ? ` (${otherMoves} moves)` : ""}</b></span></div>}
    </div></div>
    <div className="flex shrink-0 flex-col items-end gap-2"><StatusBadge status={challenge.status}/>{challenge.status === "pending" && !isChallenger && <div className="flex gap-2"><Button size="sm" variant="outline" className="h-7 border-red-200 text-xs text-red-600 hover:bg-red-50" onClick={() => onDecline(challenge.id)} disabled={isResponding}>Decline</Button><Button size="sm" className="h-7 text-xs" onClick={() => onAccept(challenge.id)} disabled={isResponding}>Accept</Button></div>}{myGameId && (challenge.status === "accepted" || (challenge.status === "pending" && isChallenger)) && <Button size="sm" variant={challenge.status === "pending" ? "outline" : "default"} className="h-7 gap-1 text-xs" onClick={() => onPlay(challenge)}>{myPoints !== null ? "View" : challenge.status === "pending" ? "Play now" : "Play"}<ChevronRight className="h-3 w-3"/></Button>}{challenge.status === "completed" && onRematch && <Button size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => onRematch(challenge)}><RotateCcw className="h-3 w-3"/> Rematch</Button>}</div>
  </div></CardContent></Card>;
}


function SpiderChallengeCard({ challenge, myProfileId, onAccept, onDecline, onPlay, onRematch, isResponding }: {
  challenge: SpiderChallengeDetail; myProfileId: number; onAccept: (id: number) => void; onDecline: (id: number) => void;
  onPlay: (challenge: SpiderChallengeDetail) => void; onRematch?: (challenge: SpiderChallengeDetail) => void; isResponding: boolean;
}) {
  const isChallenger = challenge.challengerId === myProfileId;
  const opponent = isChallenger ? challenge.challengedUsername : challenge.challengerUsername;
  const avatar = isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar;
  const xp = isChallenger ? challenge.challengedXp : challenge.challengerXp;
  const myPoints = isChallenger ? challenge.challengerPoints : challenge.challengedPoints;
  const otherPoints = isChallenger ? challenge.challengedPoints : challenge.challengerPoints;
  const myMoves = isChallenger ? challenge.challengerMoves : challenge.challengedMoves;
  const otherMoves = isChallenger ? challenge.challengedMoves : challenge.challengerMoves;
  const myGameId = isChallenger ? challenge.challengerGameId : challenge.challengedGameId;
  const isWinner = challenge.winnerId === myProfileId;
  const isTie = challenge.status === "completed" && challenge.winnerId === null;
  const level = SPIDER_LEVELS[challenge.difficulty];
  return <Card className="hover:shadow-md transition-shadow border-violet-200/70 dark:border-violet-800/40"><CardContent className="p-4"><div className="flex items-start justify-between gap-3">
    <div className="flex min-w-0 items-center gap-3"><Avatar src={avatar} name={opponent} size={10}/><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="truncate font-semibold">{opponent}</p><LevelBadge xp={xp} size="xs"/>{challenge.status === "completed" && <span className={`flex items-center gap-1 text-xs font-bold ${isWinner ? "text-yellow-600" : isTie ? "text-slate-500" : "text-red-500"}`}>{isWinner ? <><Crown className="h-3 w-3"/> Won +10 💎</> : isTie ? <><Minus className="h-3 w-3"/> Tie +2 💎</> : <><XCircle className="h-3 w-3"/> Lost</>}</span>}</div>
      <div className="mt-0.5 flex flex-wrap items-center gap-2"><Badge className="border-violet-200 bg-violet-100 text-violet-700">Spider Solitaire</Badge><span className="text-xs capitalize text-muted-foreground">{level.label} · {level.suitCount} suit{level.suitCount === 1 ? "" : "s"} · {level.stockDeals} stock deals · same deal</span><span className="text-xs text-muted-foreground">{timeAgo(challenge.createdAt)}</span><span className="text-[10px] text-muted-foreground italic">{isChallenger ? "You challenged" : "Challenged you"}</span></div>
      {(challenge.status === "accepted" || challenge.status === "completed" || myPoints !== null) && <div className="mt-2 flex items-center gap-3 text-xs"><span className="text-muted-foreground">You: <b className="text-foreground">{myPoints?.toLocaleString() ?? "—"}{myMoves != null ? ` (${myMoves} moves)` : ""}</b></span><span className="text-muted-foreground">Them: <b className="text-foreground">{otherPoints?.toLocaleString() ?? "—"}{otherMoves != null ? ` (${otherMoves} moves)` : ""}</b></span></div>}
    </div></div>
    <div className="flex shrink-0 flex-col items-end gap-2"><StatusBadge status={challenge.status}/>{challenge.status === "pending" && !isChallenger && <div className="flex gap-2"><Button size="sm" variant="outline" className="h-7 border-red-200 text-xs text-red-600 hover:bg-red-50" onClick={() => onDecline(challenge.id)} disabled={isResponding}>Decline</Button><Button size="sm" className="h-7 text-xs" onClick={() => onAccept(challenge.id)} disabled={isResponding}>Accept</Button></div>}{myGameId && (challenge.status === "accepted" || (challenge.status === "pending" && isChallenger)) && <Button size="sm" variant={challenge.status === "pending" ? "outline" : "default"} className="h-7 gap-1 text-xs" onClick={() => onPlay(challenge)}>{myPoints !== null ? "View" : challenge.status === "pending" ? "Play now" : "Play"}<ChevronRight className="h-3 w-3"/></Button>}{challenge.status === "completed" && onRematch && <Button size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => onRematch(challenge)}><RotateCcw className="h-3 w-3"/> Rematch</Button>}</div>
  </div></CardContent></Card>;
}

function FreecellChallengeCard({ challenge, myProfileId, onAccept, onDecline, onPlay, onRematch, isResponding }: {
  challenge: FreecellChallengeDetail; myProfileId: number; onAccept: (id: number) => void; onDecline: (id: number) => void;
  onPlay: (challenge: FreecellChallengeDetail) => void; onRematch?: (challenge: FreecellChallengeDetail) => void; isResponding: boolean;
}) {
  const isChallenger = challenge.challengerId === myProfileId;
  const opponent = isChallenger ? challenge.challengedUsername : challenge.challengerUsername;
  const avatar = isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar;
  const xp = isChallenger ? challenge.challengedXp : challenge.challengerXp;
  const myPoints = isChallenger ? challenge.challengerPoints : challenge.challengedPoints;
  const otherPoints = isChallenger ? challenge.challengedPoints : challenge.challengerPoints;
  const myMoves = isChallenger ? challenge.challengerMoves : challenge.challengedMoves;
  const otherMoves = isChallenger ? challenge.challengedMoves : challenge.challengerMoves;
  const myGameId = isChallenger ? challenge.challengerGameId : challenge.challengedGameId;
  const isWinner = challenge.winnerId === myProfileId;
  const isTie = challenge.status === "completed" && challenge.winnerId === null;
  const level = FREECELL_LEVELS[challenge.difficulty];
  return <Card className="hover:shadow-md transition-shadow border-blue-200/70 dark:border-blue-800/40"><CardContent className="p-4"><div className="flex items-start justify-between gap-3">
    <div className="flex min-w-0 items-center gap-3"><Avatar src={avatar} name={opponent} size={10}/><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="truncate font-semibold">{opponent}</p><LevelBadge xp={xp} size="xs"/>{challenge.status === "completed" && <span className={`flex items-center gap-1 text-xs font-bold ${isWinner ? "text-yellow-600" : isTie ? "text-slate-500" : "text-red-500"}`}>{isWinner ? <><Crown className="h-3 w-3"/> Won +10 💎</> : isTie ? <><Minus className="h-3 w-3"/> Tie +2 💎</> : <><XCircle className="h-3 w-3"/> Lost</>}</span>}</div>
      <div className="mt-0.5 flex flex-wrap items-center gap-2"><Badge className="border-blue-200 bg-blue-100 text-blue-700">FreeCell Solitaire</Badge><span className="text-xs capitalize text-muted-foreground">{level.label} · {level.freeCells} free cells · same deal</span><span className="text-xs text-muted-foreground">{timeAgo(challenge.createdAt)}</span><span className="text-[10px] text-muted-foreground italic">{isChallenger ? "You challenged" : "Challenged you"}</span></div>
      {(challenge.status === "accepted" || challenge.status === "completed" || myPoints !== null) && <div className="mt-2 flex items-center gap-3 text-xs"><span className="text-muted-foreground">You: <b className="text-foreground">{myPoints?.toLocaleString() ?? "—"}{myMoves != null ? ` (${myMoves} moves)` : ""}</b></span><span className="text-muted-foreground">Them: <b className="text-foreground">{otherPoints?.toLocaleString() ?? "—"}{otherMoves != null ? ` (${otherMoves} moves)` : ""}</b></span></div>}
    </div></div>
    <div className="flex shrink-0 flex-col items-end gap-2"><StatusBadge status={challenge.status}/>{challenge.status === "pending" && !isChallenger && <div className="flex gap-2"><Button size="sm" variant="outline" className="h-7 border-red-200 text-xs text-red-600 hover:bg-red-50" onClick={() => onDecline(challenge.id)} disabled={isResponding}>Decline</Button><Button size="sm" className="h-7 text-xs" onClick={() => onAccept(challenge.id)} disabled={isResponding}>Accept</Button></div>}{myGameId && (challenge.status === "accepted" || (challenge.status === "pending" && isChallenger)) && <Button size="sm" variant={challenge.status === "pending" ? "outline" : "default"} className="h-7 gap-1 text-xs" onClick={() => onPlay(challenge)}>{myPoints !== null ? "View" : challenge.status === "pending" ? "Play now" : "Play"}<ChevronRight className="h-3 w-3"/></Button>}{challenge.status === "completed" && onRematch && <Button size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => onRematch(challenge)}><RotateCcw className="h-3 w-3"/> Rematch</Button>}</div>
  </div></CardContent></Card>;
}


function PyramidChallengeCard({ challenge, myProfileId, onAccept, onDecline, onPlay, onRematch, isResponding }: {
  challenge: PyramidChallengeDetail; myProfileId: number; onAccept: (id: number) => void; onDecline: (id: number) => void;
  onPlay: (challenge: PyramidChallengeDetail) => void; onRematch?: (challenge: PyramidChallengeDetail) => void; isResponding: boolean;
}) {
  const isChallenger = challenge.challengerId === myProfileId;
  const opponent = isChallenger ? challenge.challengedUsername : challenge.challengerUsername;
  const avatar = isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar;
  const xp = isChallenger ? challenge.challengedXp : challenge.challengerXp;
  const myPoints = isChallenger ? challenge.challengerPoints : challenge.challengedPoints;
  const otherPoints = isChallenger ? challenge.challengedPoints : challenge.challengerPoints;
  const myMoves = isChallenger ? challenge.challengerMoves : challenge.challengedMoves;
  const otherMoves = isChallenger ? challenge.challengedMoves : challenge.challengerMoves;
  const myGameId = isChallenger ? challenge.challengerGameId : challenge.challengedGameId;
  const isWinner = challenge.winnerId === myProfileId;
  const isTie = challenge.status === "completed" && challenge.winnerId === null;
  const level = PYRAMID_LEVELS[challenge.difficulty];
  return <Card className="hover:shadow-md transition-shadow border-amber-200/70 dark:border-amber-800/40"><CardContent className="p-4"><div className="flex items-start justify-between gap-3">
    <div className="flex min-w-0 items-center gap-3"><Avatar src={avatar} name={opponent} size={10}/><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="truncate font-semibold">{opponent}</p><LevelBadge xp={xp} size="xs"/>{challenge.status === "completed" && <span className={`flex items-center gap-1 text-xs font-bold ${isWinner ? "text-yellow-600" : isTie ? "text-slate-500" : "text-red-500"}`}>{isWinner ? <><Crown className="h-3 w-3"/> Won +10 💎</> : isTie ? <><Minus className="h-3 w-3"/> Tie +2 💎</> : <><XCircle className="h-3 w-3"/> Lost</>}</span>}</div>
      <div className="mt-0.5 flex flex-wrap items-center gap-2"><Badge className="border-amber-200 bg-amber-100 text-amber-700">Pyramid Solitaire</Badge><span className="text-xs capitalize text-muted-foreground">{level.label} · {level.maxPasses === -1 ? "Unlimited passes" : `${level.maxPasses} pass${level.maxPasses === 1 ? "" : "es"}`} · same deal</span><span className="text-xs text-muted-foreground">{timeAgo(challenge.createdAt)}</span><span className="text-[10px] text-muted-foreground italic">{isChallenger ? "You challenged" : "Challenged you"}</span></div>
      {(challenge.status === "accepted" || challenge.status === "completed" || myPoints !== null) && <div className="mt-2 flex items-center gap-3 text-xs"><span className="text-muted-foreground">You: <b className="text-foreground">{myPoints?.toLocaleString() ?? "—"}{myMoves != null ? ` (${myMoves} moves)` : ""}</b></span><span className="text-muted-foreground">Them: <b className="text-foreground">{otherPoints?.toLocaleString() ?? "—"}{otherMoves != null ? ` (${otherMoves} moves)` : ""}</b></span></div>}
    </div></div>
    <div className="flex shrink-0 flex-col items-end gap-2"><StatusBadge status={challenge.status}/>{challenge.status === "pending" && !isChallenger && <div className="flex gap-2"><Button size="sm" variant="outline" className="h-7 border-red-200 text-xs text-red-600 hover:bg-red-50" onClick={() => onDecline(challenge.id)} disabled={isResponding}>Decline</Button><Button size="sm" className="h-7 text-xs" onClick={() => onAccept(challenge.id)} disabled={isResponding}>Accept</Button></div>}{myGameId && (challenge.status === "accepted" || (challenge.status === "pending" && isChallenger)) && <Button size="sm" variant={challenge.status === "pending" ? "outline" : "default"} className="h-7 gap-1 text-xs" onClick={() => onPlay(challenge)}>{myPoints !== null ? "View" : challenge.status === "pending" ? "Play now" : "Play"}<ChevronRight className="h-3 w-3"/></Button>}{challenge.status === "completed" && onRematch && <Button size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => onRematch(challenge)}><RotateCcw className="h-3 w-3"/> Rematch</Button>}</div>
  </div></CardContent></Card>;
}


function TripeaksChallengeCard({ challenge, myProfileId, onAccept, onDecline, onPlay, onRematch, isResponding }: {
  challenge: TripeaksChallengeDetail; myProfileId: number; onAccept: (id: number) => void; onDecline: (id: number) => void;
  onPlay: (challenge: TripeaksChallengeDetail) => void; onRematch?: (challenge: TripeaksChallengeDetail) => void; isResponding: boolean;
}) {
  const isChallenger = challenge.challengerId === myProfileId;
  const opponent = isChallenger ? challenge.challengedUsername : challenge.challengerUsername;
  const avatar = isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar;
  const xp = isChallenger ? challenge.challengedXp : challenge.challengerXp;
  const myPoints = isChallenger ? challenge.challengerPoints : challenge.challengedPoints;
  const otherPoints = isChallenger ? challenge.challengedPoints : challenge.challengerPoints;
  const myMoves = isChallenger ? challenge.challengerMoves : challenge.challengedMoves;
  const otherMoves = isChallenger ? challenge.challengedMoves : challenge.challengerMoves;
  const myGameId = isChallenger ? challenge.challengerGameId : challenge.challengedGameId;
  const isWinner = challenge.winnerId === myProfileId;
  const isTie = challenge.status === "completed" && challenge.winnerId === null;
  const level = TRIPEAKS_LEVELS[challenge.difficulty];
  return <Card className="hover:shadow-md transition-shadow border-emerald-200/70 dark:border-emerald-800/40"><CardContent className="p-4"><div className="flex items-start justify-between gap-3">
    <div className="flex min-w-0 items-center gap-3"><Avatar src={avatar} name={opponent} size={10}/><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="truncate font-semibold">{opponent}</p><LevelBadge xp={xp} size="xs"/>{challenge.status === "completed" && <span className={`flex items-center gap-1 text-xs font-bold ${isWinner ? "text-yellow-600" : isTie ? "text-slate-500" : "text-red-500"}`}>{isWinner ? <><Crown className="h-3 w-3"/> Won +10 💎</> : isTie ? <><Minus className="h-3 w-3"/> Tie +2 💎</> : <><XCircle className="h-3 w-3"/> Lost</>}</span>}</div>
      <div className="mt-0.5 flex flex-wrap items-center gap-2"><Badge className="border-emerald-200 bg-emerald-100 text-emerald-700">Tripeaks Solitaire</Badge><span className="text-xs capitalize text-muted-foreground">{level.label} · {level.maxPasses === -1 ? "Unlimited passes" : `${level.maxPasses} pass${level.maxPasses === 1 ? "" : "es"}`} · same deal</span><span className="text-xs text-muted-foreground">{timeAgo(challenge.createdAt)}</span><span className="text-[10px] text-muted-foreground italic">{isChallenger ? "You challenged" : "Challenged you"}</span></div>
      {(challenge.status === "accepted" || challenge.status === "completed" || myPoints !== null) && <div className="mt-2 flex items-center gap-3 text-xs"><span className="text-muted-foreground">You: <b className="text-foreground">{myPoints?.toLocaleString() ?? "—"}{myMoves != null ? ` (${myMoves} moves)` : ""}</b></span><span className="text-muted-foreground">Them: <b className="text-foreground">{otherPoints?.toLocaleString() ?? "—"}{otherMoves != null ? ` (${otherMoves} moves)` : ""}</b></span></div>}
    </div></div>
    <div className="flex shrink-0 flex-col items-end gap-2"><StatusBadge status={challenge.status}/>{challenge.status === "pending" && !isChallenger && <div className="flex gap-2"><Button size="sm" variant="outline" className="h-7 border-red-200 text-xs text-red-600 hover:bg-red-50" onClick={() => onDecline(challenge.id)} disabled={isResponding}>Decline</Button><Button size="sm" className="h-7 text-xs" onClick={() => onAccept(challenge.id)} disabled={isResponding}>Accept</Button></div>}{myGameId && (challenge.status === "accepted" || (challenge.status === "pending" && isChallenger)) && <Button size="sm" variant={challenge.status === "pending" ? "outline" : "default"} className="h-7 gap-1 text-xs" onClick={() => onPlay(challenge)}>{myPoints !== null ? "View" : challenge.status === "pending" ? "Play now" : "Play"}<ChevronRight className="h-3 w-3"/></Button>}{challenge.status === "completed" && onRematch && <Button size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => onRematch(challenge)}><RotateCcw className="h-3 w-3"/> Rematch</Button>}</div>
  </div></CardContent></Card>;
}


function CrescentChallengeCard({ challenge, myProfileId, onAccept, onDecline, onPlay, onRematch, isResponding }: {
  challenge: CrescentChallengeDetail; myProfileId: number; onAccept: (id: number) => void; onDecline: (id: number) => void;
  onPlay: (challenge: CrescentChallengeDetail) => void; onRematch?: (challenge: CrescentChallengeDetail) => void; isResponding: boolean;
}) {
  const isChallenger = challenge.challengerId === myProfileId;
  const opponent = isChallenger ? challenge.challengedUsername : challenge.challengerUsername;
  const avatar = isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar;
  const xp = isChallenger ? challenge.challengedXp : challenge.challengerXp;
  const myPoints = isChallenger ? challenge.challengerPoints : challenge.challengedPoints;
  const otherPoints = isChallenger ? challenge.challengedPoints : challenge.challengerPoints;
  const myMoves = isChallenger ? challenge.challengerMoves : challenge.challengedMoves;
  const otherMoves = isChallenger ? challenge.challengedMoves : challenge.challengerMoves;
  const myGameId = isChallenger ? challenge.challengerGameId : challenge.challengedGameId;
  const isWinner = challenge.winnerId === myProfileId;
  const isTie = challenge.status === "completed" && challenge.winnerId === null;
  const level = CRESCENT_LEVELS[challenge.difficulty];
  return <Card className="hover:shadow-md transition-shadow border-sky-200/70 dark:border-sky-800/40"><CardContent className="p-4"><div className="flex items-start justify-between gap-3">
    <div className="flex min-w-0 items-center gap-3"><Avatar src={avatar} name={opponent} size={10}/><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="truncate font-semibold">{opponent}</p><LevelBadge xp={xp} size="xs"/>{challenge.status === "completed" && <span className={`flex items-center gap-1 text-xs font-bold ${isWinner ? "text-yellow-600" : isTie ? "text-slate-500" : "text-red-500"}`}>{isWinner ? <><Crown className="h-3 w-3"/> Won +10 💎</> : isTie ? <><Minus className="h-3 w-3"/> Tie +2 💎</> : <><XCircle className="h-3 w-3"/> Lost</>}</span>}</div>
      <div className="mt-0.5 flex flex-wrap items-center gap-2"><Badge className="border-sky-200 bg-sky-100 text-sky-700">Crescent Solitaire</Badge><span className="text-xs capitalize text-muted-foreground">{level.label} · {`${level.redeals} redeal${level.redeals === 1 ? "" : "s"}`} · same deal</span><span className="text-xs text-muted-foreground">{timeAgo(challenge.createdAt)}</span><span className="text-[10px] text-muted-foreground italic">{isChallenger ? "You challenged" : "Challenged you"}</span></div>
      {(challenge.status === "accepted" || challenge.status === "completed" || myPoints !== null) && <div className="mt-2 flex items-center gap-3 text-xs"><span className="text-muted-foreground">You: <b className="text-foreground">{myPoints?.toLocaleString() ?? "—"}{myMoves != null ? ` (${myMoves} moves)` : ""}</b></span><span className="text-muted-foreground">Them: <b className="text-foreground">{otherPoints?.toLocaleString() ?? "—"}{otherMoves != null ? ` (${otherMoves} moves)` : ""}</b></span></div>}
    </div></div>
    <div className="flex shrink-0 flex-col items-end gap-2"><StatusBadge status={challenge.status}/>{challenge.status === "pending" && !isChallenger && <div className="flex gap-2"><Button size="sm" variant="outline" className="h-7 border-red-200 text-xs text-red-600 hover:bg-red-50" onClick={() => onDecline(challenge.id)} disabled={isResponding}>Decline</Button><Button size="sm" className="h-7 text-xs" onClick={() => onAccept(challenge.id)} disabled={isResponding}>Accept</Button></div>}{myGameId && (challenge.status === "accepted" || (challenge.status === "pending" && isChallenger)) && <Button size="sm" variant={challenge.status === "pending" ? "outline" : "default"} className="h-7 gap-1 text-xs" onClick={() => onPlay(challenge)}>{myPoints !== null ? "View" : challenge.status === "pending" ? "Play now" : "Play"}<ChevronRight className="h-3 w-3"/></Button>}{challenge.status === "completed" && onRematch && <Button size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => onRematch(challenge)}><RotateCcw className="h-3 w-3"/> Rematch</Button>}</div>
  </div></CardContent></Card>;
}


function ColorLoopsChallengeCard({ challenge, myProfileId, onAccept, onDecline, onPlay, onRematch, isResponding }: {
  challenge: ColorLoopsChallengeDetail; myProfileId: number; onAccept: (id: number) => void; onDecline: (id: number) => void;
  onPlay: (challenge: ColorLoopsChallengeDetail) => void; onRematch?: (challenge: ColorLoopsChallengeDetail) => void; isResponding: boolean;
}) {
  const isChallenger = challenge.challengerId === myProfileId;
  const opponent = isChallenger ? challenge.challengedUsername : challenge.challengerUsername;
  const avatar = isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar;
  const xp = isChallenger ? challenge.challengedXp : challenge.challengerXp;
  const myPoints = isChallenger ? challenge.challengerPoints : challenge.challengedPoints;
  const otherPoints = isChallenger ? challenge.challengedPoints : challenge.challengerPoints;
  const myMoves = isChallenger ? challenge.challengerMoves : challenge.challengedMoves;
  const otherMoves = isChallenger ? challenge.challengedMoves : challenge.challengerMoves;
  const myGameId = isChallenger ? challenge.challengerGameId : challenge.challengedGameId;
  const isWinner = challenge.winnerId === myProfileId;
  const isTie = challenge.status === "completed" && challenge.winnerId === null;
  const level = COLOR_LOOPS_LEVELS[challenge.difficulty];
  return <Card className="hover:shadow-md transition-shadow border-rose-200/70 dark:border-rose-800/40"><CardContent className="p-4"><div className="flex items-start justify-between gap-3">
    <div className="flex min-w-0 items-center gap-3"><Avatar src={avatar} name={opponent} size={10}/><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="truncate font-semibold">{opponent}</p><LevelBadge xp={xp} size="xs"/>{challenge.status === "completed" && <span className={`flex items-center gap-1 text-xs font-bold ${isWinner ? "text-yellow-600" : isTie ? "text-slate-500" : "text-red-500"}`}>{isWinner ? <><Crown className="h-3 w-3"/> Won +10 💎</> : isTie ? <><Minus className="h-3 w-3"/> Tie +2 💎</> : <><XCircle className="h-3 w-3"/> Lost</>}</span>}</div>
      <div className="mt-0.5 flex flex-wrap items-center gap-2"><Badge className="border-rose-200 bg-rose-100 text-rose-700">Color Loops</Badge><span className="text-xs capitalize text-muted-foreground">{level.label} · {level.size}×{level.size} · {level.pairs} pairs · same puzzle</span><span className="text-xs text-muted-foreground">{timeAgo(challenge.createdAt)}</span><span className="text-[10px] text-muted-foreground italic">{isChallenger ? "You challenged" : "Challenged you"}</span></div>
      {(challenge.status === "accepted" || challenge.status === "completed" || myPoints !== null) && <div className="mt-2 flex items-center gap-3 text-xs"><span className="text-muted-foreground">You: <b className="text-foreground">{myPoints?.toLocaleString() ?? "—"}{myMoves != null ? ` (${myMoves} moves)` : ""}</b></span><span className="text-muted-foreground">Them: <b className="text-foreground">{otherPoints?.toLocaleString() ?? "—"}{otherMoves != null ? ` (${otherMoves} moves)` : ""}</b></span></div>}
    </div></div>
    <div className="flex shrink-0 flex-col items-end gap-2"><StatusBadge status={challenge.status}/>{challenge.status === "pending" && !isChallenger && <div className="flex gap-2"><Button size="sm" variant="outline" className="h-7 border-red-200 text-xs text-red-600 hover:bg-red-50" onClick={() => onDecline(challenge.id)} disabled={isResponding}>Decline</Button><Button size="sm" className="h-7 text-xs" onClick={() => onAccept(challenge.id)} disabled={isResponding}>Accept</Button></div>}{myGameId && (challenge.status === "accepted" || (challenge.status === "pending" && isChallenger)) && <Button size="sm" variant={challenge.status === "pending" ? "outline" : "default"} className="h-7 gap-1 text-xs" onClick={() => onPlay(challenge)}>{myPoints !== null ? "View" : challenge.status === "pending" ? "Play now" : "Play"}<ChevronRight className="h-3 w-3"/></Button>}{challenge.status === "completed" && onRematch && <Button size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => onRematch(challenge)}><RotateCcw className="h-3 w-3"/> Rematch</Button>}</div>
  </div></CardContent></Card>;
}

function ColorFillChallengeCard({ challenge, myProfileId, onAccept, onDecline, onPlay, onRematch, isResponding }: {
  challenge: ColorFillChallengeDetail; myProfileId: number; onAccept: (id: number) => void; onDecline: (id: number) => void;
  onPlay: (challenge: ColorFillChallengeDetail) => void; onRematch?: (challenge: ColorFillChallengeDetail) => void; isResponding: boolean;
}) {
  const isChallenger = challenge.challengerId === myProfileId;
  const opponent = isChallenger ? challenge.challengedUsername : challenge.challengerUsername;
  const avatar = isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar;
  const xp = isChallenger ? challenge.challengedXp : challenge.challengerXp;
  const myPoints = isChallenger ? challenge.challengerPoints : challenge.challengedPoints;
  const otherPoints = isChallenger ? challenge.challengedPoints : challenge.challengerPoints;
  const myMoves = isChallenger ? challenge.challengerMoves : challenge.challengedMoves;
  const otherMoves = isChallenger ? challenge.challengedMoves : challenge.challengerMoves;
  const myGameId = isChallenger ? challenge.challengerGameId : challenge.challengedGameId;
  const isWinner = challenge.winnerId === myProfileId;
  const isTie = challenge.status === "completed" && challenge.winnerId === null;
  const level = COLOR_FILL_LEVELS[challenge.difficulty];
  return <Card className="hover:shadow-md transition-shadow border-violet-200/70 dark:border-violet-800/40"><CardContent className="p-4"><div className="flex items-start justify-between gap-3">
    <div className="flex min-w-0 items-center gap-3"><Avatar src={avatar} name={opponent} size={10}/><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="truncate font-semibold">{opponent}</p><LevelBadge xp={xp} size="xs"/>{challenge.status === "completed" && <span className={`flex items-center gap-1 text-xs font-bold ${isWinner ? "text-yellow-600" : isTie ? "text-slate-500" : "text-red-500"}`}>{isWinner ? <><Crown className="h-3 w-3"/> Won +10 💎</> : isTie ? <><Minus className="h-3 w-3"/> Tie +2 💎</> : <><XCircle className="h-3 w-3"/> Lost</>}</span>}</div>
      <div className="mt-0.5 flex flex-wrap items-center gap-2"><Badge className="border-violet-200 bg-violet-100 text-violet-700">Color Fill</Badge><span className="text-xs capitalize text-muted-foreground">{level.label} · {level.size}×{level.size} · {level.colors} colors · same puzzle</span><span className="text-xs text-muted-foreground">{timeAgo(challenge.createdAt)}</span><span className="text-[10px] text-muted-foreground italic">{isChallenger ? "You challenged" : "Challenged you"}</span></div>
      {(challenge.status === "accepted" || challenge.status === "completed" || myPoints !== null) && <div className="mt-2 flex items-center gap-3 text-xs"><span className="text-muted-foreground">You: <b className="text-foreground">{myPoints?.toLocaleString() ?? "—"}{myMoves != null ? ` (${myMoves} moves)` : ""}</b></span><span className="text-muted-foreground">Them: <b className="text-foreground">{otherPoints?.toLocaleString() ?? "—"}{otherMoves != null ? ` (${otherMoves} moves)` : ""}</b></span></div>}
    </div></div>
    <div className="flex shrink-0 flex-col items-end gap-2"><StatusBadge status={challenge.status}/>{challenge.status === "pending" && !isChallenger && <div className="flex gap-2"><Button size="sm" variant="outline" className="h-7 border-red-200 text-xs text-red-600 hover:bg-red-50" onClick={() => onDecline(challenge.id)} disabled={isResponding}>Decline</Button><Button size="sm" className="h-7 text-xs" onClick={() => onAccept(challenge.id)} disabled={isResponding}>Accept</Button></div>}{myGameId && (challenge.status === "accepted" || (challenge.status === "pending" && isChallenger)) && <Button size="sm" variant={challenge.status === "pending" ? "outline" : "default"} className="h-7 gap-1 text-xs" onClick={() => onPlay(challenge)}>{myPoints !== null ? "View" : challenge.status === "pending" ? "Play now" : "Play"}<ChevronRight className="h-3 w-3"/></Button>}{challenge.status === "completed" && onRematch && <Button size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => onRematch(challenge)}><RotateCcw className="h-3 w-3"/> Rematch</Button>}</div>
  </div></CardContent></Card>;
}

function ColorBallsChallengeCard({ challenge, myProfileId, onAccept, onDecline, onPlay, onRematch, isResponding }: {
  challenge: ColorBallsChallengeDetail; myProfileId: number; onAccept: (id: number) => void; onDecline: (id: number) => void;
  onPlay: (challenge: ColorBallsChallengeDetail) => void; onRematch?: (challenge: ColorBallsChallengeDetail) => void; isResponding: boolean;
}) {
  const isChallenger = challenge.challengerId === myProfileId;
  const opponent = isChallenger ? challenge.challengedUsername : challenge.challengerUsername;
  const avatar = isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar;
  const xp = isChallenger ? challenge.challengedXp : challenge.challengerXp;
  const myPoints = isChallenger ? challenge.challengerPoints : challenge.challengedPoints;
  const otherPoints = isChallenger ? challenge.challengedPoints : challenge.challengerPoints;
  const myMoves = isChallenger ? challenge.challengerMoves : challenge.challengedMoves;
  const otherMoves = isChallenger ? challenge.challengedMoves : challenge.challengerMoves;
  const myGameId = isChallenger ? challenge.challengerGameId : challenge.challengedGameId;
  const isWinner = challenge.winnerId === myProfileId;
  const isTie = challenge.status === "completed" && challenge.winnerId === null;
  const level = COLOR_BALLS_LEVELS[challenge.difficulty];
  return <Card className="hover:shadow-md transition-shadow border-rose-200/70 dark:border-rose-800/40"><CardContent className="p-4"><div className="flex items-start justify-between gap-3">
    <div className="flex min-w-0 items-center gap-3"><Avatar src={avatar} name={opponent} size={10}/><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="truncate font-semibold">{opponent}</p><LevelBadge xp={xp} size="xs"/>{challenge.status === "completed" && <span className={`flex items-center gap-1 text-xs font-bold ${isWinner ? "text-yellow-600" : isTie ? "text-slate-500" : "text-red-500"}`}>{isWinner ? <><Crown className="h-3 w-3"/> Won +10 💎</> : isTie ? <><Minus className="h-3 w-3"/> Tie +2 💎</> : <><XCircle className="h-3 w-3"/> Lost</>}</span>}</div>
      <div className="mt-0.5 flex flex-wrap items-center gap-2"><Badge className="border-rose-200 bg-rose-100 text-rose-700">Color Balls</Badge><span className="text-xs capitalize text-muted-foreground">{level.label} · {level.cols}×{level.rows} · {level.colors} colors · same puzzle</span><span className="text-xs text-muted-foreground">{timeAgo(challenge.createdAt)}</span><span className="text-[10px] text-muted-foreground italic">{isChallenger ? "You challenged" : "Challenged you"}</span></div>
      {(challenge.status === "accepted" || challenge.status === "completed" || myPoints !== null) && <div className="mt-2 flex items-center gap-3 text-xs"><span className="text-muted-foreground">You: <b className="text-foreground">{myPoints?.toLocaleString() ?? "—"}{myMoves != null ? ` (${myMoves} moves)` : ""}</b></span><span className="text-muted-foreground">Them: <b className="text-foreground">{otherPoints?.toLocaleString() ?? "—"}{otherMoves != null ? ` (${otherMoves} moves)` : ""}</b></span></div>}
    </div></div>
    <div className="flex shrink-0 flex-col items-end gap-2"><StatusBadge status={challenge.status}/>{challenge.status === "pending" && !isChallenger && <div className="flex gap-2"><Button size="sm" variant="outline" className="h-7 border-red-200 text-xs text-red-600 hover:bg-red-50" onClick={() => onDecline(challenge.id)} disabled={isResponding}>Decline</Button><Button size="sm" className="h-7 text-xs" onClick={() => onAccept(challenge.id)} disabled={isResponding}>Accept</Button></div>}{myGameId && (challenge.status === "accepted" || (challenge.status === "pending" && isChallenger)) && <Button size="sm" variant={challenge.status === "pending" ? "outline" : "default"} className="h-7 gap-1 text-xs" onClick={() => onPlay(challenge)}>{myPoints !== null ? "View" : challenge.status === "pending" ? "Play now" : "Play"}<ChevronRight className="h-3 w-3"/></Button>}{challenge.status === "completed" && onRematch && <Button size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => onRematch(challenge)}><RotateCcw className="h-3 w-3"/> Rematch</Button>}</div>
  </div></CardContent></Card>;
}

function TensChallengeCard({ challenge, myProfileId, onAccept, onDecline, onPlay, onRematch, isResponding }: {
  challenge: TensChallengeDetail; myProfileId: number; onAccept: (id: number) => void; onDecline: (id: number) => void;
  onPlay: (challenge: TensChallengeDetail) => void; onRematch?: (challenge: TensChallengeDetail) => void; isResponding: boolean;
}) {
  const isChallenger = challenge.challengerId === myProfileId;
  const opponent = isChallenger ? challenge.challengedUsername : challenge.challengerUsername;
  const avatar = isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar;
  const xp = isChallenger ? challenge.challengedXp : challenge.challengerXp;
  const myPoints = isChallenger ? challenge.challengerPoints : challenge.challengedPoints;
  const otherPoints = isChallenger ? challenge.challengedPoints : challenge.challengerPoints;
  const myMoves = isChallenger ? challenge.challengerMoves : challenge.challengedMoves;
  const otherMoves = isChallenger ? challenge.challengedMoves : challenge.challengerMoves;
  const myGameId = isChallenger ? challenge.challengerGameId : challenge.challengedGameId;
  const isWinner = challenge.winnerId === myProfileId;
  const isTie = challenge.status === "completed" && challenge.winnerId === null;
  const level = TENS_LEVELS[challenge.difficulty];
  return <Card className="hover:shadow-md transition-shadow border-indigo-200/70 dark:border-indigo-800/40"><CardContent className="p-4"><div className="flex items-start justify-between gap-3">
    <div className="flex min-w-0 items-center gap-3"><Avatar src={avatar} name={opponent} size={10}/><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="truncate font-semibold">{opponent}</p><LevelBadge xp={xp} size="xs"/>{challenge.status === "completed" && <span className={`flex items-center gap-1 text-xs font-bold ${isWinner ? "text-yellow-600" : isTie ? "text-slate-500" : "text-red-500"}`}>{isWinner ? <><Crown className="h-3 w-3"/> Won +10 💎</> : isTie ? <><Minus className="h-3 w-3"/> Tie +2 💎</> : <><XCircle className="h-3 w-3"/> Lost</>}</span>}</div>
      <div className="mt-0.5 flex flex-wrap items-center gap-2"><Badge className="border-indigo-200 bg-indigo-100 text-indigo-700">Tens</Badge><span className="text-xs capitalize text-muted-foreground">{level.label} · {level.cols}×{level.rows} · numbers 1–9 · same puzzle</span><span className="text-xs text-muted-foreground">{timeAgo(challenge.createdAt)}</span><span className="text-[10px] text-muted-foreground italic">{isChallenger ? "You challenged" : "Challenged you"}</span></div>
      {(challenge.status === "accepted" || challenge.status === "completed" || myPoints !== null) && <div className="mt-2 flex items-center gap-3 text-xs"><span className="text-muted-foreground">You: <b className="text-foreground">{myPoints?.toLocaleString() ?? "—"}{myMoves != null ? ` (${myMoves} moves)` : ""}</b></span><span className="text-muted-foreground">Them: <b className="text-foreground">{otherPoints?.toLocaleString() ?? "—"}{otherMoves != null ? ` (${otherMoves} moves)` : ""}</b></span></div>}
    </div></div>
    <div className="flex shrink-0 flex-col items-end gap-2"><StatusBadge status={challenge.status}/>{challenge.status === "pending" && !isChallenger && <div className="flex gap-2"><Button size="sm" variant="outline" className="h-7 border-red-200 text-xs text-red-600 hover:bg-red-50" onClick={() => onDecline(challenge.id)} disabled={isResponding}>Decline</Button><Button size="sm" className="h-7 text-xs" onClick={() => onAccept(challenge.id)} disabled={isResponding}>Accept</Button></div>}{myGameId && (challenge.status === "accepted" || (challenge.status === "pending" && isChallenger)) && <Button size="sm" variant={challenge.status === "pending" ? "outline" : "default"} className="h-7 gap-1 text-xs" onClick={() => onPlay(challenge)}>{myPoints !== null ? "View" : challenge.status === "pending" ? "Play now" : "Play"}<ChevronRight className="h-3 w-3"/></Button>}{challenge.status === "completed" && onRematch && <Button size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => onRematch(challenge)}><RotateCcw className="h-3 w-3"/> Rematch</Button>}</div>
  </div></CardContent></Card>;
}

function CrosswordChallengeCard({ challenge, myProfileId, onAccept, onDecline, onPlay, onRematch, isResponding }: {
  challenge: CrosswordChallengeDetail; myProfileId: number; onAccept: (id: number) => void; onDecline: (id: number) => void;
  onPlay: (challenge: CrosswordChallengeDetail) => void; onRematch?: (challenge: CrosswordChallengeDetail) => void; isResponding: boolean;
}) {
  const isChallenger = challenge.challengerId === myProfileId;
  const opponent = isChallenger ? challenge.challengedUsername : challenge.challengerUsername;
  const avatar = isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar;
  const xp = isChallenger ? challenge.challengedXp : challenge.challengerXp;
  const myPoints = isChallenger ? challenge.challengerPoints : challenge.challengedPoints;
  const otherPoints = isChallenger ? challenge.challengedPoints : challenge.challengerPoints;
  const myMoves = isChallenger ? challenge.challengerMoves : challenge.challengedMoves;
  const otherMoves = isChallenger ? challenge.challengedMoves : challenge.challengerMoves;
  const myGameId = isChallenger ? challenge.challengerGameId : challenge.challengedGameId;
  const isWinner = challenge.winnerId === myProfileId;
  const isTie = challenge.status === "completed" && challenge.winnerId === null;
  const level = CROSSWORD_LEVELS[challenge.difficulty];
  return <Card className="hover:shadow-md transition-shadow border-amber-200/70 dark:border-amber-800/40"><CardContent className="p-4"><div className="flex items-start justify-between gap-3">
    <div className="flex min-w-0 items-center gap-3"><Avatar src={avatar} name={opponent} size={10}/><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="truncate font-semibold">{opponent}</p><LevelBadge xp={xp} size="xs"/>{challenge.status === "completed" && <span className={`flex items-center gap-1 text-xs font-bold ${isWinner ? "text-yellow-600" : isTie ? "text-slate-500" : "text-red-500"}`}>{isWinner ? <><Crown className="h-3 w-3"/> Won +10 💎</> : isTie ? <><Minus className="h-3 w-3"/> Tie +2 💎</> : <><XCircle className="h-3 w-3"/> Lost</>}</span>}</div>
      <div className="mt-0.5 flex flex-wrap items-center gap-2"><Badge className="border-amber-200 bg-amber-100 text-amber-800">Crossword</Badge><span className="text-xs capitalize text-muted-foreground">{level.label} · {level.size}×{level.size} · {level.targetWords} words{level.allowReverse ? " · includes ← ↑" : ""} · same puzzle</span><span className="text-xs text-muted-foreground">{timeAgo(challenge.createdAt)}</span><span className="text-[10px] text-muted-foreground italic">{isChallenger ? "You challenged" : "Challenged you"}</span></div>
      {(challenge.status === "accepted" || challenge.status === "completed" || myPoints !== null) && <div className="mt-2 flex items-center gap-3 text-xs"><span className="text-muted-foreground">You: <b className="text-foreground">{myPoints?.toLocaleString() ?? "—"}{myMoves != null ? ` (${myMoves} moves)` : ""}</b></span><span className="text-muted-foreground">Them: <b className="text-foreground">{otherPoints?.toLocaleString() ?? "—"}{otherMoves != null ? ` (${otherMoves} moves)` : ""}</b></span></div>}
    </div></div>
    <div className="flex shrink-0 flex-col items-end gap-2"><StatusBadge status={challenge.status}/>{challenge.status === "pending" && !isChallenger && <div className="flex gap-2"><Button size="sm" variant="outline" className="h-7 border-red-200 text-xs text-red-600 hover:bg-red-50" onClick={() => onDecline(challenge.id)} disabled={isResponding}>Decline</Button><Button size="sm" className="h-7 text-xs" onClick={() => onAccept(challenge.id)} disabled={isResponding}>Accept</Button></div>}{myGameId && (challenge.status === "accepted" || (challenge.status === "pending" && isChallenger)) && <Button size="sm" variant={challenge.status === "pending" ? "outline" : "default"} className="h-7 gap-1 text-xs" onClick={() => onPlay(challenge)}>{myPoints !== null ? "View" : challenge.status === "pending" ? "Play now" : "Play"}<ChevronRight className="h-3 w-3"/></Button>}{challenge.status === "completed" && onRematch && <Button size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => onRematch(challenge)}><RotateCcw className="h-3 w-3"/> Rematch</Button>}</div>
  </div></CardContent></Card>;
}

function NumberPathChallengeCard({ challenge, myProfileId, onAccept, onDecline, onPlay, onRematch, isResponding }: {
  challenge: NumberPathChallengeDetail; myProfileId: number; onAccept: (id: number) => void; onDecline: (id: number) => void;
  onPlay: (challenge: NumberPathChallengeDetail) => void; onRematch?: (challenge: NumberPathChallengeDetail) => void; isResponding: boolean;
}) {
  const isChallenger = challenge.challengerId === myProfileId;
  const opponent = isChallenger ? challenge.challengedUsername : challenge.challengerUsername;
  const avatar = isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar;
  const xp = isChallenger ? challenge.challengedXp : challenge.challengerXp;
  const myPoints = isChallenger ? challenge.challengerPoints : challenge.challengedPoints;
  const otherPoints = isChallenger ? challenge.challengedPoints : challenge.challengerPoints;
  const myElapsed = isChallenger ? challenge.challengerElapsedSeconds : challenge.challengedElapsedSeconds;
  const otherElapsed = isChallenger ? challenge.challengedElapsedSeconds : challenge.challengerElapsedSeconds;
  const myGameId = isChallenger ? challenge.challengerGameId : challenge.challengedGameId;
  const isWinner = challenge.winnerId === myProfileId;
  const isTie = challenge.status === "completed" && challenge.winnerId === null;
  const level = NUMBER_PATH_LEVELS[challenge.difficulty as NumberPathDifficulty];
  const fmt = (seconds: number | null) => seconds == null ? "" : ` · ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  return <Card className="hover:shadow-md transition-shadow border-indigo-200/70 dark:border-indigo-800/40"><CardContent className="p-4"><div className="flex items-start justify-between gap-3">
    <div className="flex min-w-0 items-center gap-3"><Avatar src={avatar} name={opponent} size={10}/><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="truncate font-semibold">{opponent}</p><LevelBadge xp={xp} size="xs"/>{challenge.status === "completed" && <span className={`flex items-center gap-1 text-xs font-bold ${isWinner ? "text-yellow-600" : isTie ? "text-slate-500" : "text-red-500"}`}>{isWinner ? <><Crown className="h-3 w-3"/> Won +10 💎</> : isTie ? <><Minus className="h-3 w-3"/> Tie +2 💎</> : <><XCircle className="h-3 w-3"/> Lost</>}</span>}</div>
      <div className="mt-0.5 flex flex-wrap items-center gap-2"><Badge className="border-indigo-200 bg-indigo-100 text-indigo-700">Number Path</Badge><span className="text-xs text-muted-foreground">{level.label} · {level.description} · same puzzle</span><span className="text-xs text-muted-foreground">{timeAgo(challenge.createdAt)}</span><span className="text-[10px] text-muted-foreground italic">{isChallenger ? "You challenged" : "Challenged you"}</span></div>
      {(challenge.status === "accepted" || challenge.status === "completed" || myPoints !== null) && <div className="mt-2 flex items-center gap-3 text-xs"><span className="text-muted-foreground">You: <b className="text-foreground">{myPoints?.toLocaleString() ?? "—"}{fmt(myElapsed)}</b></span><span className="text-muted-foreground">Them: <b className="text-foreground">{otherPoints?.toLocaleString() ?? "—"}{fmt(otherElapsed)}</b></span></div>}
    </div></div>
    <div className="flex shrink-0 flex-col items-end gap-2"><StatusBadge status={challenge.status}/>{challenge.status === "pending" && !isChallenger && <div className="flex gap-2"><Button size="sm" variant="outline" className="h-7 border-red-200 text-xs text-red-600 hover:bg-red-50" onClick={() => onDecline(challenge.id)} disabled={isResponding}>Decline</Button><Button size="sm" className="h-7 text-xs" onClick={() => onAccept(challenge.id)} disabled={isResponding}>Accept</Button></div>}{myGameId && (challenge.status === "accepted" || (challenge.status === "pending" && isChallenger)) && <Button size="sm" variant={challenge.status === "pending" ? "outline" : "default"} className="h-7 gap-1 text-xs" onClick={() => onPlay(challenge)}>{myPoints !== null ? "View" : challenge.status === "pending" ? "Play now" : "Play"}<ChevronRight className="h-3 w-3"/></Button>}{challenge.status === "completed" && onRematch && <Button size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => onRematch(challenge)}><RotateCcw className="h-3 w-3"/> Rematch</Button>}</div>
  </div></CardContent></Card>;
}

function ColorConnectChallengeCard({ challenge, myProfileId, onAccept, onDecline, onPlay, onRematch, isResponding }: {
  challenge: ColorConnectChallengeDetail; myProfileId: number; onAccept: (id: number) => void; onDecline: (id: number) => void;
  onPlay: (challenge: ColorConnectChallengeDetail) => void; onRematch?: (challenge: ColorConnectChallengeDetail) => void; isResponding: boolean;
}) {
  const isChallenger = challenge.challengerId === myProfileId;
  const opponent = isChallenger ? challenge.challengedUsername : challenge.challengerUsername;
  const avatar = isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar;
  const xp = isChallenger ? challenge.challengedXp : challenge.challengerXp;
  const myPoints = isChallenger ? challenge.challengerPoints : challenge.challengedPoints;
  const otherPoints = isChallenger ? challenge.challengedPoints : challenge.challengerPoints;
  const myElapsed = isChallenger ? challenge.challengerElapsedSeconds : challenge.challengedElapsedSeconds;
  const otherElapsed = isChallenger ? challenge.challengedElapsedSeconds : challenge.challengerElapsedSeconds;
  const myGameId = isChallenger ? challenge.challengerGameId : challenge.challengedGameId;
  const isWinner = challenge.winnerId === myProfileId;
  const isTie = challenge.status === "completed" && challenge.winnerId === null;
  const level = COLOR_CONNECT_LEVELS[challenge.difficulty as ColorConnectDifficulty];
  const fmt = (seconds: number | null) => seconds == null ? "" : ` · ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  return <Card className="hover:shadow-md transition-shadow border-purple-200/70 dark:border-purple-800/40"><CardContent className="p-4"><div className="flex items-start justify-between gap-3">
    <div className="flex min-w-0 items-center gap-3"><Avatar src={avatar} name={opponent} size={10}/><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="truncate font-semibold">{opponent}</p><LevelBadge xp={xp} size="xs"/>{challenge.status === "completed" && <span className={`flex items-center gap-1 text-xs font-bold ${isWinner ? "text-yellow-600" : isTie ? "text-slate-500" : "text-red-500"}`}>{isWinner ? <><Crown className="h-3 w-3"/> Won +10 💎</> : isTie ? <><Minus className="h-3 w-3"/> Tie +2 💎</> : <><XCircle className="h-3 w-3"/> Lost</>}</span>}</div>
      <div className="mt-0.5 flex flex-wrap items-center gap-2"><Badge className="border-purple-200 bg-purple-100 text-purple-700">Color Connect</Badge><span className="text-xs text-muted-foreground">{level.label} · {level.description} · same puzzle</span><span className="text-xs text-muted-foreground">{timeAgo(challenge.createdAt)}</span><span className="text-[10px] text-muted-foreground italic">{isChallenger ? "You challenged" : "Challenged you"}</span></div>
      {(challenge.status === "accepted" || challenge.status === "completed" || myPoints !== null) && <div className="mt-2 flex items-center gap-3 text-xs"><span className="text-muted-foreground">You: <b className="text-foreground">{myPoints?.toLocaleString() ?? "—"}{fmt(myElapsed)}</b></span><span className="text-muted-foreground">Them: <b className="text-foreground">{otherPoints?.toLocaleString() ?? "—"}{fmt(otherElapsed)}</b></span></div>}
    </div></div>
    <div className="flex shrink-0 flex-col items-end gap-2"><StatusBadge status={challenge.status}/>{challenge.status === "pending" && !isChallenger && <div className="flex gap-2"><Button size="sm" variant="outline" className="h-7 border-red-200 text-xs text-red-600 hover:bg-red-50" onClick={() => onDecline(challenge.id)} disabled={isResponding}>Decline</Button><Button size="sm" className="h-7 text-xs" onClick={() => onAccept(challenge.id)} disabled={isResponding}>Accept</Button></div>}{myGameId && (challenge.status === "accepted" || (challenge.status === "pending" && isChallenger)) && <Button size="sm" variant={challenge.status === "pending" ? "outline" : "default"} className="h-7 gap-1 text-xs" onClick={() => onPlay(challenge)}>{myPoints !== null ? "View" : challenge.status === "pending" ? "Play now" : "Play"}<ChevronRight className="h-3 w-3"/></Button>}{challenge.status === "completed" && onRematch && <Button size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => onRematch(challenge)}><RotateCcw className="h-3 w-3"/> Rematch</Button>}</div>
  </div></CardContent></Card>;
}

function NumberSearchChallengeCard({ challenge, myProfileId, onAccept, onDecline, onPlay, onRematch, isResponding }: {
  challenge: NumberSearchChallengeDetail; myProfileId: number; onAccept: (id: number) => void; onDecline: (id: number) => void;
  onPlay: (challenge: NumberSearchChallengeDetail) => void; onRematch?: (challenge: NumberSearchChallengeDetail) => void; isResponding: boolean;
}) {
  const isChallenger = challenge.challengerId === myProfileId;
  const opponent = isChallenger ? challenge.challengedUsername : challenge.challengerUsername;
  const avatar = isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar;
  const xp = isChallenger ? challenge.challengedXp : challenge.challengerXp;
  const myPoints = isChallenger ? challenge.challengerPoints : challenge.challengedPoints;
  const otherPoints = isChallenger ? challenge.challengedPoints : challenge.challengerPoints;
  const myMoves = isChallenger ? challenge.challengerMoves : challenge.challengedMoves;
  const otherMoves = isChallenger ? challenge.challengedMoves : challenge.challengerMoves;
  const myGameId = isChallenger ? challenge.challengerGameId : challenge.challengedGameId;
  const isWinner = challenge.winnerId === myProfileId;
  const isTie = challenge.status === "completed" && challenge.winnerId === null;
  const level = NUMBER_SEARCH_LEVELS[challenge.difficulty as NumberSearchDifficulty];
  return <Card className="hover:shadow-md transition-shadow border-emerald-200/70 dark:border-emerald-800/40"><CardContent className="p-4"><div className="flex items-start justify-between gap-3">
    <div className="flex min-w-0 items-center gap-3"><Avatar src={avatar} name={opponent} size={10}/><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="truncate font-semibold">{opponent}</p><LevelBadge xp={xp} size="xs"/>{challenge.status === "completed" && <span className={`flex items-center gap-1 text-xs font-bold ${isWinner ? "text-yellow-600" : isTie ? "text-slate-500" : "text-red-500"}`}>{isWinner ? <><Crown className="h-3 w-3"/> Won +10 💎</> : isTie ? <><Minus className="h-3 w-3"/> Tie +2 💎</> : <><XCircle className="h-3 w-3"/> Lost</>}</span>}</div>
      <div className="mt-0.5 flex flex-wrap items-center gap-2"><Badge className="border-emerald-200 bg-emerald-100 text-emerald-700">Number Search</Badge><span className="text-xs capitalize text-muted-foreground">{level.label} · {level.size}×{level.size} · {level.sequenceCount} sequences{level.mode === "adult" ? " · all directions" : ""} · same puzzle</span><span className="text-xs text-muted-foreground">{timeAgo(challenge.createdAt)}</span><span className="text-[10px] text-muted-foreground italic">{isChallenger ? "You challenged" : "Challenged you"}</span></div>
      {(challenge.status === "accepted" || challenge.status === "completed" || myPoints !== null) && <div className="mt-2 flex items-center gap-3 text-xs"><span className="text-muted-foreground">You: <b className="text-foreground">{myPoints?.toLocaleString() ?? "—"}{myMoves != null ? ` (${myMoves} moves)` : ""}</b></span><span className="text-muted-foreground">Them: <b className="text-foreground">{otherPoints?.toLocaleString() ?? "—"}{otherMoves != null ? ` (${otherMoves} moves)` : ""}</b></span></div>}
    </div></div>
    <div className="flex shrink-0 flex-col items-end gap-2"><StatusBadge status={challenge.status}/>{challenge.status === "pending" && !isChallenger && <div className="flex gap-2"><Button size="sm" variant="outline" className="h-7 border-red-200 text-xs text-red-600 hover:bg-red-50" onClick={() => onDecline(challenge.id)} disabled={isResponding}>Decline</Button><Button size="sm" className="h-7 text-xs" onClick={() => onAccept(challenge.id)} disabled={isResponding}>Accept</Button></div>}{myGameId && (challenge.status === "accepted" || (challenge.status === "pending" && isChallenger)) && <Button size="sm" variant={challenge.status === "pending" ? "outline" : "default"} className="h-7 gap-1 text-xs" onClick={() => onPlay(challenge)}>{myPoints !== null ? "View" : challenge.status === "pending" ? "Play now" : "Play"}<ChevronRight className="h-3 w-3"/></Button>}{challenge.status === "completed" && onRematch && <Button size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => onRematch(challenge)}><RotateCcw className="h-3 w-3"/> Rematch</Button>}</div>
  </div></CardContent></Card>;
}

function MastermindChallengeCard({ challenge, myProfileId, onAccept, onDecline, onPlay, onRematch, isResponding }: {
  challenge: MastermindChallengeDetail; myProfileId: number; onAccept: (id: number) => void; onDecline: (id: number) => void;
  onPlay: (challenge: MastermindChallengeDetail) => void; onRematch?: (challenge: MastermindChallengeDetail) => void; isResponding: boolean;
}) {
  const isChallenger = challenge.challengerId === myProfileId;
  const opponent = isChallenger ? challenge.challengedUsername : challenge.challengerUsername;
  const avatar = isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar;
  const xp = isChallenger ? challenge.challengedXp : challenge.challengerXp;
  const myPoints = isChallenger ? challenge.challengerPoints : challenge.challengedPoints;
  const otherPoints = isChallenger ? challenge.challengedPoints : challenge.challengerPoints;
  const myElapsed = isChallenger ? challenge.challengerElapsedSeconds : challenge.challengedElapsedSeconds;
  const otherElapsed = isChallenger ? challenge.challengedElapsedSeconds : challenge.challengerElapsedSeconds;
  const myTries = isChallenger ? challenge.challengerTries : challenge.challengedTries;
  const otherTries = isChallenger ? challenge.challengedTries : challenge.challengerTries;
  const myGameId = isChallenger ? challenge.challengerGameId : challenge.challengedGameId;
  const isWinner = challenge.winnerId === myProfileId;
  const isTie = challenge.status === "completed" && challenge.winnerId === null;
  const level = MASTERMIND_LEVELS[challenge.difficulty as MastermindDifficulty];
  const fmt = (seconds: number | null, tries?: number | null) => seconds == null ? "" : ` · ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}${tries != null ? ` · ${tries} tries` : ""}`;
  return <Card className="hover:shadow-md transition-shadow border-rose-200/70 dark:border-rose-800/40"><CardContent className="p-4"><div className="flex items-start justify-between gap-3">
    <div className="flex min-w-0 items-center gap-3"><Avatar src={avatar} name={opponent} size={10}/><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="truncate font-semibold">{opponent}</p><LevelBadge xp={xp} size="xs"/>{challenge.status === "completed" && <span className={`flex items-center gap-1 text-xs font-bold ${isWinner ? "text-yellow-600" : isTie ? "text-slate-500" : "text-red-500"}`}>{isWinner ? <><Crown className="h-3 w-3"/> Won +10 💎</> : isTie ? <><Minus className="h-3 w-3"/> Tie +2 💎</> : <><XCircle className="h-3 w-3"/> Lost</>}</span>}</div>
      <div className="mt-0.5 flex flex-wrap items-center gap-2"><Badge className="border-rose-200 bg-rose-100 text-rose-700">Mastermind</Badge><span className="text-xs text-muted-foreground">{level.label} · {level.description} · same code</span><span className="text-xs text-muted-foreground">{timeAgo(challenge.createdAt)}</span><span className="text-[10px] text-muted-foreground italic">{isChallenger ? "You challenged" : "Challenged you"}</span></div>
      {(challenge.status === "accepted" || challenge.status === "completed" || myPoints !== null) && <div className="mt-2 flex items-center gap-3 text-xs"><span className="text-muted-foreground">You: <b className="text-foreground">{myPoints?.toLocaleString() ?? "—"}{fmt(myElapsed, myTries)}</b></span><span className="text-muted-foreground">Them: <b className="text-foreground">{otherPoints?.toLocaleString() ?? "—"}{fmt(otherElapsed, otherTries)}</b></span></div>}
    </div></div>
    <div className="flex shrink-0 flex-col items-end gap-2"><StatusBadge status={challenge.status}/>{challenge.status === "pending" && !isChallenger && <div className="flex gap-2"><Button size="sm" variant="outline" className="h-7 border-red-200 text-xs text-red-600 hover:bg-red-50" onClick={() => onDecline(challenge.id)} disabled={isResponding}>Decline</Button><Button size="sm" className="h-7 text-xs" onClick={() => onAccept(challenge.id)} disabled={isResponding}>Accept</Button></div>}{myGameId && (challenge.status === "accepted" || (challenge.status === "pending" && isChallenger)) && <Button size="sm" variant={challenge.status === "pending" ? "outline" : "default"} className="h-7 gap-1 text-xs" onClick={() => onPlay(challenge)}>{myPoints !== null ? "View" : challenge.status === "pending" ? "Play now" : "Play"}<ChevronRight className="h-3 w-3"/></Button>}{challenge.status === "completed" && onRematch && <Button size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => onRematch(challenge)}><RotateCcw className="h-3 w-3"/> Rematch</Button>}</div>
  </div></CardContent></Card>;
}

function TypingRushChallengeCard({ challenge, myProfileId, onAccept, onDecline, onPlay, onRematch, isResponding }: {
  challenge: TypingRushChallengeDetail; myProfileId: number; onAccept: (id: number) => void; onDecline: (id: number) => void;
  onPlay: (challenge: TypingRushChallengeDetail) => void; onRematch?: (challenge: TypingRushChallengeDetail) => void; isResponding: boolean;
}) {
  const isChallenger = challenge.challengerId === myProfileId;
  const opponent = isChallenger ? challenge.challengedUsername : challenge.challengerUsername;
  const avatar = isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar;
  const xp = isChallenger ? challenge.challengedXp : challenge.challengerXp;
  const myPoints = isChallenger ? challenge.challengerPoints : challenge.challengedPoints;
  const otherPoints = isChallenger ? challenge.challengedPoints : challenge.challengerPoints;
  const myElapsed = isChallenger ? challenge.challengerElapsedSeconds : challenge.challengedElapsedSeconds;
  const otherElapsed = isChallenger ? challenge.challengedElapsedSeconds : challenge.challengerElapsedSeconds;
  const myPrompts = isChallenger ? challenge.challengerPromptsCompleted : challenge.challengedPromptsCompleted;
  const otherPrompts = isChallenger ? challenge.challengedPromptsCompleted : challenge.challengerPromptsCompleted;
  const myGameId = isChallenger ? challenge.challengerGameId : challenge.challengedGameId;
  const isWinner = challenge.winnerId === myProfileId;
  const isTie = challenge.status === "completed" && challenge.winnerId === null;
  const level = TYPING_RUSH_LEVELS[challenge.difficulty as TypingRushDifficulty];
  const fmt = (seconds: number | null, prompts?: number | null) => (seconds == null && prompts == null) ? "" : " · " + (prompts != null ? prompts + " prompts" : "") + (seconds != null ? " · " + Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0") : "");
  return <Card className="hover:shadow-md transition-shadow border-sky-200/70 dark:border-sky-800/40"><CardContent className="p-4"><div className="flex items-start justify-between gap-3">
    <div className="flex min-w-0 items-center gap-3"><Avatar src={avatar} name={opponent} size={10}/><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="truncate font-semibold">{opponent}</p><LevelBadge xp={xp} size="xs"/>{challenge.status === "completed" && <span className={`flex items-center gap-1 text-xs font-bold ${isWinner ? "text-yellow-600" : isTie ? "text-slate-500" : "text-red-500"}`}>{isWinner ? <><Crown className="h-3 w-3"/> Won +10 💎</> : isTie ? <><Minus className="h-3 w-3"/> Tie +2 💎</> : <><XCircle className="h-3 w-3"/> Lost</>}</span>}</div>
      <div className="mt-0.5 flex flex-wrap items-center gap-2"><Badge className="border-sky-200 bg-sky-100 text-sky-700">Typing Rush</Badge><span className="text-xs text-muted-foreground">{level.label} · {level.description} · same prompts</span><span className="text-xs text-muted-foreground">{timeAgo(challenge.createdAt)}</span><span className="text-[10px] text-muted-foreground italic">{isChallenger ? "You challenged" : "Challenged you"}</span></div>
      {(challenge.status === "accepted" || challenge.status === "completed" || myPoints !== null) && <div className="mt-2 flex items-center gap-3 text-xs"><span className="text-muted-foreground">You: <b className="text-foreground">{myPoints?.toLocaleString() ?? "—"}{fmt(myElapsed, myPrompts)}</b></span><span className="text-muted-foreground">Them: <b className="text-foreground">{otherPoints?.toLocaleString() ?? "—"}{fmt(otherElapsed, otherPrompts)}</b></span></div>}
    </div></div>
    <div className="flex shrink-0 flex-col items-end gap-2"><StatusBadge status={challenge.status}/>{challenge.status === "pending" && !isChallenger && <div className="flex gap-2"><Button size="sm" variant="outline" className="h-7 border-red-200 text-xs text-red-600 hover:bg-red-50" onClick={() => onDecline(challenge.id)} disabled={isResponding}>Decline</Button><Button size="sm" className="h-7 text-xs" onClick={() => onAccept(challenge.id)} disabled={isResponding}>Accept</Button></div>}{myGameId && (challenge.status === "accepted" || (challenge.status === "pending" && isChallenger)) && <Button size="sm" variant={challenge.status === "pending" ? "outline" : "default"} className="h-7 gap-1 text-xs" onClick={() => onPlay(challenge)}>{myPoints !== null ? "View" : challenge.status === "pending" ? "Play now" : "Play"}<ChevronRight className="h-3 w-3"/></Button>}{challenge.status === "completed" && onRematch && <Button size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => onRematch(challenge)}><RotateCcw className="h-3 w-3"/> Rematch</Button>}</div>
  </div></CardContent></Card>;
}
function ShikakuChallengeCard({ challenge, myProfileId, onAccept, onDecline, onPlay, onRematch, isResponding }: {
  challenge: ShikakuChallengeDetail; myProfileId: number; onAccept: (id: number) => void; onDecline: (id: number) => void;
  onPlay: (challenge: ShikakuChallengeDetail) => void; onRematch?: (challenge: ShikakuChallengeDetail) => void; isResponding: boolean;
}) {
  const isChallenger = challenge.challengerId === myProfileId;
  const opponent = isChallenger ? challenge.challengedUsername : challenge.challengerUsername;
  const avatar = isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar;
  const xp = isChallenger ? challenge.challengedXp : challenge.challengerXp;
  const myPoints = isChallenger ? challenge.challengerPoints : challenge.challengedPoints;
  const otherPoints = isChallenger ? challenge.challengedPoints : challenge.challengerPoints;
  const myMoves = isChallenger ? challenge.challengerMoves : challenge.challengedMoves;
  const otherMoves = isChallenger ? challenge.challengedMoves : challenge.challengerMoves;
  const myGameId = isChallenger ? challenge.challengerGameId : challenge.challengedGameId;
  const isWinner = challenge.winnerId === myProfileId;
  const isTie = challenge.status === "completed" && challenge.winnerId === null;
  const level = SHIKAKU_LEVELS[challenge.difficulty];
  return <Card className="hover:shadow-md transition-shadow border-sky-200/70 dark:border-sky-800/40"><CardContent className="p-4"><div className="flex items-start justify-between gap-3">
    <div className="flex min-w-0 items-center gap-3"><Avatar src={avatar} name={opponent} size={10}/><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="truncate font-semibold">{opponent}</p><LevelBadge xp={xp} size="xs"/>{challenge.status === "completed" && <span className={`flex items-center gap-1 text-xs font-bold ${isWinner ? "text-yellow-600" : isTie ? "text-slate-500" : "text-red-500"}`}>{isWinner ? <><Crown className="h-3 w-3"/> Won +10 💎</> : isTie ? <><Minus className="h-3 w-3"/> Tie +2 💎</> : <><XCircle className="h-3 w-3"/> Lost</>}</span>}</div>
      <div className="mt-0.5 flex flex-wrap items-center gap-2"><Badge className="border-sky-200 bg-sky-100 text-sky-700">Shikaku</Badge><span className="text-xs capitalize text-muted-foreground">{level.label} · {level.size}×{level.size} · {level.minRects}–{level.maxRects} rectangles · same puzzle</span><span className="text-xs text-muted-foreground">{timeAgo(challenge.createdAt)}</span><span className="text-[10px] text-muted-foreground italic">{isChallenger ? "You challenged" : "Challenged you"}</span></div>
      {(challenge.status === "accepted" || challenge.status === "completed" || myPoints !== null) && <div className="mt-2 flex items-center gap-3 text-xs"><span className="text-muted-foreground">You: <b className="text-foreground">{myPoints?.toLocaleString() ?? "—"}{myMoves != null ? ` (${myMoves} rects)` : ""}</b></span><span className="text-muted-foreground">Them: <b className="text-foreground">{otherPoints?.toLocaleString() ?? "—"}{otherMoves != null ? ` (${otherMoves} rects)` : ""}</b></span></div>}
    </div></div>
    <div className="flex shrink-0 flex-col items-end gap-2"><StatusBadge status={challenge.status}/>{challenge.status === "pending" && !isChallenger && <div className="flex gap-2"><Button size="sm" variant="outline" className="h-7 border-red-200 text-xs text-red-600 hover:bg-red-50" onClick={() => onDecline(challenge.id)} disabled={isResponding}>Decline</Button><Button size="sm" className="h-7 text-xs" onClick={() => onAccept(challenge.id)} disabled={isResponding}>Accept</Button></div>}{myGameId && (challenge.status === "accepted" || (challenge.status === "pending" && isChallenger)) && <Button size="sm" variant={challenge.status === "pending" ? "outline" : "default"} className="h-7 gap-1 text-xs" onClick={() => onPlay(challenge)}>{myPoints !== null ? "View" : challenge.status === "pending" ? "Play now" : "Play"}<ChevronRight className="h-3 w-3"/></Button>}{challenge.status === "completed" && onRematch && <Button size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => onRematch(challenge)}><RotateCcw className="h-3 w-3"/> Rematch</Button>}</div>
  </div></CardContent></Card>;
}

function RingSortChallengeCard({ challenge, myProfileId, onAccept, onDecline, onPlay, onRematch, isResponding }: {
  challenge: RingSortChallengeDetail; myProfileId: number; onAccept: (id: number) => void; onDecline: (id: number) => void;
  onPlay: (challenge: RingSortChallengeDetail) => void; onRematch?: (challenge: RingSortChallengeDetail) => void; isResponding: boolean;
}) {
  const isChallenger = challenge.challengerId === myProfileId;
  const opponent = isChallenger ? challenge.challengedUsername : challenge.challengerUsername;
  const avatar = isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar;
  const xp = isChallenger ? challenge.challengedXp : challenge.challengerXp;
  const myPoints = isChallenger ? challenge.challengerPoints : challenge.challengedPoints;
  const otherPoints = isChallenger ? challenge.challengedPoints : challenge.challengerPoints;
  const myMoves = isChallenger ? challenge.challengerMoves : challenge.challengedMoves;
  const otherMoves = isChallenger ? challenge.challengedMoves : challenge.challengerMoves;
  const myGameId = isChallenger ? challenge.challengerGameId : challenge.challengedGameId;
  const isWinner = challenge.winnerId === myProfileId;
  const isTie = challenge.status === "completed" && challenge.winnerId === null;
  const level = RING_SORT_LEVELS[challenge.difficulty];
  return <Card className="hover:shadow-md transition-shadow border-violet-200/70 dark:border-violet-800/40"><CardContent className="p-4"><div className="flex items-start justify-between gap-3">
    <div className="flex min-w-0 items-center gap-3"><Avatar src={avatar} name={opponent} size={10}/><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="truncate font-semibold">{opponent}</p><LevelBadge xp={xp} size="xs"/>{challenge.status === "completed" && <span className={`flex items-center gap-1 text-xs font-bold ${isWinner ? "text-yellow-600" : isTie ? "text-slate-500" : "text-red-500"}`}>{isWinner ? <><Crown className="h-3 w-3"/> Won +10 💎</> : isTie ? <><Minus className="h-3 w-3"/> Tie +2 💎</> : <><XCircle className="h-3 w-3"/> Lost</>}</span>}</div>
      <div className="mt-0.5 flex flex-wrap items-center gap-2"><Badge className="border-violet-200 bg-violet-100 text-violet-700">Ring Sort</Badge><span className="text-xs capitalize text-muted-foreground">{level.label} · {level.colors} colors · {level.pegs} pegs · same puzzle</span><span className="text-xs text-muted-foreground">{timeAgo(challenge.createdAt)}</span><span className="text-[10px] text-muted-foreground italic">{isChallenger ? "You challenged" : "Challenged you"}</span></div>
      {(challenge.status === "accepted" || challenge.status === "completed" || myPoints !== null) && <div className="mt-2 flex items-center gap-3 text-xs"><span className="text-muted-foreground">You: <b className="text-foreground">{myPoints?.toLocaleString() ?? "—"}{myMoves != null ? ` (${myMoves} moves)` : ""}</b></span><span className="text-muted-foreground">Them: <b className="text-foreground">{otherPoints?.toLocaleString() ?? "—"}{otherMoves != null ? ` (${otherMoves} moves)` : ""}</b></span></div>}
    </div></div>
    <div className="flex shrink-0 flex-col items-end gap-2"><StatusBadge status={challenge.status}/>{challenge.status === "pending" && !isChallenger && <div className="flex gap-2"><Button size="sm" variant="outline" className="h-7 border-red-200 text-xs text-red-600 hover:bg-red-50" onClick={() => onDecline(challenge.id)} disabled={isResponding}>Decline</Button><Button size="sm" className="h-7 text-xs" onClick={() => onAccept(challenge.id)} disabled={isResponding}>Accept</Button></div>}{myGameId && (challenge.status === "accepted" || (challenge.status === "pending" && isChallenger)) && <Button size="sm" variant={challenge.status === "pending" ? "outline" : "default"} className="h-7 gap-1 text-xs" onClick={() => onPlay(challenge)}>{myPoints !== null ? "View" : challenge.status === "pending" ? "Play now" : "Play"}<ChevronRight className="h-3 w-3"/></Button>}{challenge.status === "completed" && onRematch && <Button size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => onRematch(challenge)}><RotateCcw className="h-3 w-3"/> Rematch</Button>}</div>
  </div></CardContent></Card>;
}

function BoltSortChallengeCard({ challenge, myProfileId, onAccept, onDecline, onPlay, onRematch, isResponding }: {
  challenge: BoltSortChallengeDetail; myProfileId: number; onAccept: (id: number) => void; onDecline: (id: number) => void;
  onPlay: (challenge: BoltSortChallengeDetail) => void; onRematch?: (challenge: BoltSortChallengeDetail) => void; isResponding: boolean;
}) {
  const isChallenger = challenge.challengerId === myProfileId;
  const opponent = isChallenger ? challenge.challengedUsername : challenge.challengerUsername;
  const avatar = isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar;
  const xp = isChallenger ? challenge.challengedXp : challenge.challengerXp;
  const myPoints = isChallenger ? challenge.challengerPoints : challenge.challengedPoints;
  const otherPoints = isChallenger ? challenge.challengedPoints : challenge.challengerPoints;
  const myMoves = isChallenger ? challenge.challengerMoves : challenge.challengedMoves;
  const otherMoves = isChallenger ? challenge.challengedMoves : challenge.challengerMoves;
  const myGameId = isChallenger ? challenge.challengerGameId : challenge.challengedGameId;
  const isWinner = challenge.winnerId === myProfileId;
  const isTie = challenge.status === "completed" && challenge.winnerId === null;
  const level = BOLT_SORT_LEVELS[challenge.difficulty];
  return <Card className="hover:shadow-md transition-shadow border-orange-200/70 dark:border-orange-800/40"><CardContent className="p-4"><div className="flex items-start justify-between gap-3">
    <div className="flex min-w-0 items-center gap-3"><Avatar src={avatar} name={opponent} size={10}/><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="truncate font-semibold">{opponent}</p><LevelBadge xp={xp} size="xs"/>{challenge.status === "completed" && <span className={`flex items-center gap-1 text-xs font-bold ${isWinner ? "text-yellow-600" : isTie ? "text-slate-500" : "text-red-500"}`}>{isWinner ? <><Crown className="h-3 w-3"/> Won +10 💎</> : isTie ? <><Minus className="h-3 w-3"/> Tie +2 💎</> : <><XCircle className="h-3 w-3"/> Lost</>}</span>}</div>
      <div className="mt-0.5 flex flex-wrap items-center gap-2"><Badge className="border-orange-200 bg-orange-100 text-orange-700">Bolt Sort</Badge><span className="text-xs capitalize text-muted-foreground">{level.label} · {level.colors} colors · {level.pegs} pegs · same puzzle</span><span className="text-xs text-muted-foreground">{timeAgo(challenge.createdAt)}</span><span className="text-[10px] text-muted-foreground italic">{isChallenger ? "You challenged" : "Challenged you"}</span></div>
      {(challenge.status === "accepted" || challenge.status === "completed" || myPoints !== null) && <div className="mt-2 flex items-center gap-3 text-xs"><span className="text-muted-foreground">You: <b className="text-foreground">{myPoints?.toLocaleString() ?? "—"}{myMoves != null ? ` (${myMoves} moves)` : ""}</b></span><span className="text-muted-foreground">Them: <b className="text-foreground">{otherPoints?.toLocaleString() ?? "—"}{otherMoves != null ? ` (${otherMoves} moves)` : ""}</b></span></div>}
    </div></div>
    <div className="flex shrink-0 flex-col items-end gap-2"><StatusBadge status={challenge.status}/>{challenge.status === "pending" && !isChallenger && <div className="flex gap-2"><Button size="sm" variant="outline" className="h-7 border-red-200 text-xs text-red-600 hover:bg-red-50" onClick={() => onDecline(challenge.id)} disabled={isResponding}>Decline</Button><Button size="sm" className="h-7 text-xs" onClick={() => onAccept(challenge.id)} disabled={isResponding}>Accept</Button></div>}{myGameId && (challenge.status === "accepted" || (challenge.status === "pending" && isChallenger)) && <Button size="sm" variant={challenge.status === "pending" ? "outline" : "default"} className="h-7 gap-1 text-xs" onClick={() => onPlay(challenge)}>{myPoints !== null ? "View" : challenge.status === "pending" ? "Play now" : "Play"}<ChevronRight className="h-3 w-3"/></Button>}{challenge.status === "completed" && onRematch && <Button size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => onRematch(challenge)}><RotateCcw className="h-3 w-3"/> Rematch</Button>}</div>
  </div></CardContent></Card>;
}

function TrafficJamChallengeCard({ challenge, myProfileId, onAccept, onDecline, onPlay, onRematch, isResponding }: {
  challenge: TrafficJamChallengeDetail; myProfileId: number; onAccept: (id: number) => void; onDecline: (id: number) => void;
  onPlay: (challenge: TrafficJamChallengeDetail) => void; onRematch?: (challenge: TrafficJamChallengeDetail) => void; isResponding: boolean;
}) {
  const isChallenger = challenge.challengerId === myProfileId;
  const opponent = isChallenger ? challenge.challengedUsername : challenge.challengerUsername;
  const avatar = isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar;
  const xp = isChallenger ? challenge.challengedXp : challenge.challengerXp;
  const myPoints = isChallenger ? challenge.challengerPoints : challenge.challengedPoints;
  const otherPoints = isChallenger ? challenge.challengedPoints : challenge.challengerPoints;
  const myMoves = isChallenger ? challenge.challengerMoves : challenge.challengedMoves;
  const otherMoves = isChallenger ? challenge.challengedMoves : challenge.challengerMoves;
  const myGameId = isChallenger ? challenge.challengerGameId : challenge.challengedGameId;
  const isWinner = challenge.winnerId === myProfileId;
  const isTie = challenge.status === "completed" && challenge.winnerId === null;
  const level = TRAFFIC_JAM_LEVELS[challenge.difficulty];
  return <Card className="hover:shadow-md transition-shadow border-red-200/70 dark:border-red-800/40"><CardContent className="p-4"><div className="flex items-start justify-between gap-3">
    <div className="flex min-w-0 items-center gap-3"><Avatar src={avatar} name={opponent} size={10}/><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="truncate font-semibold">{opponent}</p><LevelBadge xp={xp} size="xs"/>{challenge.status === "completed" && <span className={`flex items-center gap-1 text-xs font-bold ${isWinner ? "text-yellow-600" : isTie ? "text-slate-500" : "text-red-500"}`}>{isWinner ? <><Crown className="h-3 w-3"/> Won +10 💎</> : isTie ? <><Minus className="h-3 w-3"/> Tie +2 💎</> : <><XCircle className="h-3 w-3"/> Lost</>}</span>}</div>
      <div className="mt-0.5 flex flex-wrap items-center gap-2"><Badge className="border-red-200 bg-red-100 text-red-700">Traffic Jam</Badge><span className="text-xs capitalize text-muted-foreground">{level.label} · {level.size}×{level.size} · {level.cars} cars · same puzzle</span><span className="text-xs text-muted-foreground">{timeAgo(challenge.createdAt)}</span><span className="text-[10px] text-muted-foreground italic">{isChallenger ? "You challenged" : "Challenged you"}</span></div>
      {(challenge.status === "accepted" || challenge.status === "completed" || myPoints !== null) && <div className="mt-2 flex items-center gap-3 text-xs"><span className="text-muted-foreground">You: <b className="text-foreground">{myPoints?.toLocaleString() ?? "—"}{myMoves != null ? ` (${myMoves} moves)` : ""}</b></span><span className="text-muted-foreground">Them: <b className="text-foreground">{otherPoints?.toLocaleString() ?? "—"}{otherMoves != null ? ` (${otherMoves} moves)` : ""}</b></span></div>}
    </div></div>
    <div className="flex shrink-0 flex-col items-end gap-2"><StatusBadge status={challenge.status}/>{challenge.status === "pending" && !isChallenger && <div className="flex gap-2"><Button size="sm" variant="outline" className="h-7 border-red-200 text-xs text-red-600 hover:bg-red-50" onClick={() => onDecline(challenge.id)} disabled={isResponding}>Decline</Button><Button size="sm" className="h-7 text-xs" onClick={() => onAccept(challenge.id)} disabled={isResponding}>Accept</Button></div>}{myGameId && (challenge.status === "accepted" || (challenge.status === "pending" && isChallenger)) && <Button size="sm" variant={challenge.status === "pending" ? "outline" : "default"} className="h-7 gap-1 text-xs" onClick={() => onPlay(challenge)}>{myPoints !== null ? "View" : challenge.status === "pending" ? "Play now" : "Play"}<ChevronRight className="h-3 w-3"/></Button>}{challenge.status === "completed" && onRematch && <Button size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => onRematch(challenge)}><RotateCcw className="h-3 w-3"/> Rematch</Button>}</div>
  </div></CardContent></Card>;
}

function ParkingLotChallengeCard({ challenge, myProfileId, onAccept, onDecline, onPlay, onRematch, isResponding }: {
  challenge: ParkingLotChallengeDetail; myProfileId: number; onAccept: (id: number) => void; onDecline: (id: number) => void;
  onPlay: (challenge: ParkingLotChallengeDetail) => void; onRematch?: (challenge: ParkingLotChallengeDetail) => void; isResponding: boolean;
}) {
  const isChallenger = challenge.challengerId === myProfileId;
  const opponent = isChallenger ? challenge.challengedUsername : challenge.challengerUsername;
  const avatar = isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar;
  const xp = isChallenger ? challenge.challengedXp : challenge.challengerXp;
  const myPoints = isChallenger ? challenge.challengerPoints : challenge.challengedPoints;
  const otherPoints = isChallenger ? challenge.challengedPoints : challenge.challengerPoints;
  const myMoves = isChallenger ? challenge.challengerMoves : challenge.challengedMoves;
  const otherMoves = isChallenger ? challenge.challengedMoves : challenge.challengerMoves;
  const myGameId = isChallenger ? challenge.challengerGameId : challenge.challengedGameId;
  const isWinner = challenge.winnerId === myProfileId;
  const isTie = challenge.status === "completed" && challenge.winnerId === null;
  const level = PARKING_LOT_LEVELS[challenge.difficulty];
  return <Card className="hover:shadow-md transition-shadow border-orange-200/70 dark:border-orange-800/40"><CardContent className="p-4"><div className="flex items-start justify-between gap-3">
    <div className="flex min-w-0 items-center gap-3"><Avatar src={avatar} name={opponent} size={10}/><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="truncate font-semibold">{opponent}</p><LevelBadge xp={xp} size="xs"/>{challenge.status === "completed" && <span className={`flex items-center gap-1 text-xs font-bold ${isWinner ? "text-yellow-600" : isTie ? "text-slate-500" : "text-red-500"}`}>{isWinner ? <><Crown className="h-3 w-3"/> Won +10 💎</> : isTie ? <><Minus className="h-3 w-3"/> Tie +2 💎</> : <><XCircle className="h-3 w-3"/> Lost</>}</span>}</div>
      <div className="mt-0.5 flex flex-wrap items-center gap-2"><Badge className="border-orange-200 bg-orange-100 text-orange-700">Parking Lot</Badge><span className="text-xs capitalize text-muted-foreground">{level.label} · {level.size}×{level.size} · {level.vehicles} vehicles · same puzzle</span><span className="text-xs text-muted-foreground">{timeAgo(challenge.createdAt)}</span><span className="text-[10px] text-muted-foreground italic">{isChallenger ? "You challenged" : "Challenged you"}</span></div>
      {(challenge.status === "accepted" || challenge.status === "completed" || myPoints !== null) && <div className="mt-2 flex items-center gap-3 text-xs"><span className="text-muted-foreground">You: <b className="text-foreground">{myPoints?.toLocaleString() ?? "—"}{myMoves != null ? ` (${myMoves} moves)` : ""}</b></span><span className="text-muted-foreground">Them: <b className="text-foreground">{otherPoints?.toLocaleString() ?? "—"}{otherMoves != null ? ` (${otherMoves} moves)` : ""}</b></span></div>}
    </div></div>
    <div className="flex shrink-0 flex-col items-end gap-2"><StatusBadge status={challenge.status}/>{challenge.status === "pending" && !isChallenger && <div className="flex gap-2"><Button size="sm" variant="outline" className="h-7 border-red-200 text-xs text-red-600 hover:bg-red-50" onClick={() => onDecline(challenge.id)} disabled={isResponding}>Decline</Button><Button size="sm" className="h-7 text-xs" onClick={() => onAccept(challenge.id)} disabled={isResponding}>Accept</Button></div>}{myGameId && (challenge.status === "accepted" || (challenge.status === "pending" && isChallenger)) && <Button size="sm" variant={challenge.status === "pending" ? "outline" : "default"} className="h-7 gap-1 text-xs" onClick={() => onPlay(challenge)}>{myPoints !== null ? "View" : challenge.status === "pending" ? "Play now" : "Play"}<ChevronRight className="h-3 w-3"/></Button>}{challenge.status === "completed" && onRematch && <Button size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => onRematch(challenge)}><RotateCcw className="h-3 w-3"/> Rematch</Button>}</div>
  </div></CardContent></Card>;
}

function AnimalEscapeChallengeCard({ challenge, myProfileId, onAccept, onDecline, onPlay, onRematch, isResponding }: {
  challenge: AnimalEscapeChallengeDetail; myProfileId: number; onAccept: (id: number) => void; onDecline: (id: number) => void;
  onPlay: (challenge: AnimalEscapeChallengeDetail) => void; onRematch?: (challenge: AnimalEscapeChallengeDetail) => void; isResponding: boolean;
}) {
  const isChallenger = challenge.challengerId === myProfileId;
  const opponent = isChallenger ? challenge.challengedUsername : challenge.challengerUsername;
  const avatar = isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar;
  const xp = isChallenger ? challenge.challengedXp : challenge.challengerXp;
  const myPoints = isChallenger ? challenge.challengerPoints : challenge.challengedPoints;
  const otherPoints = isChallenger ? challenge.challengedPoints : challenge.challengerPoints;
  const myMoves = isChallenger ? challenge.challengerMoves : challenge.challengedMoves;
  const otherMoves = isChallenger ? challenge.challengedMoves : challenge.challengerMoves;
  const myGameId = isChallenger ? challenge.challengerGameId : challenge.challengedGameId;
  const isWinner = challenge.winnerId === myProfileId;
  const isTie = challenge.status === "completed" && challenge.winnerId === null;
  const level = ANIMAL_ESCAPE_LEVELS[challenge.difficulty];
  return <Card className="hover:shadow-md transition-shadow border-amber-200/70 dark:border-amber-800/40"><CardContent className="p-4"><div className="flex items-start justify-between gap-3">
    <div className="flex min-w-0 items-center gap-3"><Avatar src={avatar} name={opponent} size={10}/><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="truncate font-semibold">{opponent}</p><LevelBadge xp={xp} size="xs"/>{challenge.status === "completed" && <span className={`flex items-center gap-1 text-xs font-bold ${isWinner ? "text-yellow-600" : isTie ? "text-slate-500" : "text-red-500"}`}>{isWinner ? <><Crown className="h-3 w-3"/> Won +10 💎</> : isTie ? <><Minus className="h-3 w-3"/> Tie +2 💎</> : <><XCircle className="h-3 w-3"/> Lost</>}</span>}</div>
      <div className="mt-0.5 flex flex-wrap items-center gap-2"><Badge className="border-amber-200 bg-amber-100 text-amber-700">Animal Escape</Badge><span className="text-xs capitalize text-muted-foreground">{level.label} · {level.size}×{level.size} · {level.animals} animals · same puzzle</span><span className="text-xs text-muted-foreground">{timeAgo(challenge.createdAt)}</span><span className="text-[10px] text-muted-foreground italic">{isChallenger ? "You challenged" : "Challenged you"}</span></div>
      {(challenge.status === "accepted" || challenge.status === "completed" || myPoints !== null) && <div className="mt-2 flex items-center gap-3 text-xs"><span className="text-muted-foreground">You: <b className="text-foreground">{myPoints?.toLocaleString() ?? "—"}{myMoves != null ? ` (${myMoves} moves)` : ""}</b></span><span className="text-muted-foreground">Them: <b className="text-foreground">{otherPoints?.toLocaleString() ?? "—"}{otherMoves != null ? ` (${otherMoves} moves)` : ""}</b></span></div>}
    </div></div>
    <div className="flex shrink-0 flex-col items-end gap-2"><StatusBadge status={challenge.status}/>{challenge.status === "pending" && !isChallenger && <div className="flex gap-2"><Button size="sm" variant="outline" className="h-7 border-red-200 text-xs text-red-600 hover:bg-red-50" onClick={() => onDecline(challenge.id)} disabled={isResponding}>Decline</Button><Button size="sm" className="h-7 text-xs" onClick={() => onAccept(challenge.id)} disabled={isResponding}>Accept</Button></div>}{myGameId && (challenge.status === "accepted" || (challenge.status === "pending" && isChallenger)) && <Button size="sm" variant={challenge.status === "pending" ? "outline" : "default"} className="h-7 gap-1 text-xs" onClick={() => onPlay(challenge)}>{myPoints !== null ? "View" : challenge.status === "pending" ? "Play now" : "Play"}<ChevronRight className="h-3 w-3"/></Button>}{challenge.status === "completed" && onRematch && <Button size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => onRematch(challenge)}><RotateCcw className="h-3 w-3"/> Rematch</Button>}</div>
  </div></CardContent></Card>;
}

function LightConnectChallengeCard({ challenge, myProfileId, onAccept, onDecline, onPlay, onRematch, isResponding }: {
  challenge: LightConnectChallengeDetail; myProfileId: number; onAccept: (id: number) => void; onDecline: (id: number) => void;
  onPlay: (challenge: LightConnectChallengeDetail) => void; onRematch?: (challenge: LightConnectChallengeDetail) => void; isResponding: boolean;
}) {
  const isChallenger = challenge.challengerId === myProfileId;
  const opponent = isChallenger ? challenge.challengedUsername : challenge.challengerUsername;
  const avatar = isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar;
  const xp = isChallenger ? challenge.challengedXp : challenge.challengerXp;
  const myPoints = isChallenger ? challenge.challengerPoints : challenge.challengedPoints;
  const otherPoints = isChallenger ? challenge.challengedPoints : challenge.challengerPoints;
  const myMoves = isChallenger ? challenge.challengerMoves : challenge.challengedMoves;
  const otherMoves = isChallenger ? challenge.challengedMoves : challenge.challengerMoves;
  const myGameId = isChallenger ? challenge.challengerGameId : challenge.challengedGameId;
  const isWinner = challenge.winnerId === myProfileId;
  const isTie = challenge.status === "completed" && challenge.winnerId === null;
  const level = LIGHT_CONNECT_LEVELS[challenge.difficulty];
  return <Card className="hover:shadow-md transition-shadow border-amber-200/70 dark:border-amber-800/40"><CardContent className="p-4"><div className="flex items-start justify-between gap-3">
    <div className="flex min-w-0 items-center gap-3"><Avatar src={avatar} name={opponent} size={10}/><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="truncate font-semibold">{opponent}</p><LevelBadge xp={xp} size="xs"/>{challenge.status === "completed" && <span className={`flex items-center gap-1 text-xs font-bold ${isWinner ? "text-yellow-600" : isTie ? "text-slate-500" : "text-red-500"}`}>{isWinner ? <><Crown className="h-3 w-3"/> Won +10 💎</> : isTie ? <><Minus className="h-3 w-3"/> Tie +2 💎</> : <><XCircle className="h-3 w-3"/> Lost</>}</span>}</div>
      <div className="mt-0.5 flex flex-wrap items-center gap-2"><Badge className="border-amber-200 bg-amber-100 text-amber-700">Light Connect</Badge><span className="text-xs capitalize text-muted-foreground">{level.label} · {level.size}×{level.size} · {level.lights} 💡 · same wiring</span><span className="text-xs text-muted-foreground">{timeAgo(challenge.createdAt)}</span><span className="text-[10px] text-muted-foreground italic">{isChallenger ? "You challenged" : "Challenged you"}</span></div>
      {(challenge.status === "accepted" || challenge.status === "completed" || myPoints !== null) && <div className="mt-2 flex items-center gap-3 text-xs"><span className="text-muted-foreground">You: <b className="text-foreground">{myPoints?.toLocaleString() ?? "—"}{myMoves != null ? ` (${myMoves} moves)` : ""}</b></span><span className="text-muted-foreground">Them: <b className="text-foreground">{otherPoints?.toLocaleString() ?? "—"}{otherMoves != null ? ` (${otherMoves} moves)` : ""}</b></span></div>}
    </div></div>
    <div className="flex shrink-0 flex-col items-end gap-2"><StatusBadge status={challenge.status}/>{challenge.status === "pending" && !isChallenger && <div className="flex gap-2"><Button size="sm" variant="outline" className="h-7 border-red-200 text-xs text-red-600 hover:bg-red-50" onClick={() => onDecline(challenge.id)} disabled={isResponding}>Decline</Button><Button size="sm" className="h-7 text-xs" onClick={() => onAccept(challenge.id)} disabled={isResponding}>Accept</Button></div>}{myGameId && (challenge.status === "accepted" || (challenge.status === "pending" && isChallenger)) && <Button size="sm" variant={challenge.status === "pending" ? "outline" : "default"} className="h-7 gap-1 text-xs" onClick={() => onPlay(challenge)}>{myPoints !== null ? "View" : challenge.status === "pending" ? "Play now" : "Play"}<ChevronRight className="h-3 w-3"/></Button>}{challenge.status === "completed" && onRematch && <Button size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => onRematch(challenge)}><RotateCcw className="h-3 w-3"/> Rematch</Button>}</div>
  </div></CardContent></Card>;
}

function MathsOperatorChallengeCard({ challenge, myProfileId, onAccept, onDecline, onPlay, onRematch, isResponding }: {
  challenge: MathsOperatorChallengeDetail; myProfileId: number; onAccept: (id: number) => void; onDecline: (id: number) => void;
  onPlay: (challenge: MathsOperatorChallengeDetail) => void; onRematch?: (challenge: MathsOperatorChallengeDetail) => void; isResponding: boolean;
}) {
  const isChallenger = challenge.challengerId === myProfileId;
  const opponent = isChallenger ? challenge.challengedUsername : challenge.challengerUsername;
  const avatar = isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar;
  const xp = isChallenger ? challenge.challengedXp : challenge.challengerXp;
  const myPoints = isChallenger ? challenge.challengerPoints : challenge.challengedPoints;
  const otherPoints = isChallenger ? challenge.challengedPoints : challenge.challengerPoints;
  const myCorrect = isChallenger ? challenge.challengerCorrect : challenge.challengedCorrect;
  const otherCorrect = isChallenger ? challenge.challengedCorrect : challenge.challengerCorrect;
  const myGameId = isChallenger ? challenge.challengerGameId : challenge.challengedGameId;
  const isWinner = challenge.winnerId === myProfileId;
  const isTie = challenge.status === "completed" && challenge.winnerId === null;
  const level = MATHS_OPERATOR_LEVELS[challenge.difficulty];
  const myQuestions = level.questions;
  const otherQuestions = level.questions;
  return <Card className="hover:shadow-md transition-shadow border-indigo-200/70 dark:border-indigo-800/40"><CardContent className="p-4"><div className="flex items-start justify-between gap-3">
    <div className="flex min-w-0 items-center gap-3"><Avatar src={avatar} name={opponent} size={10}/><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="truncate font-semibold">{opponent}</p><LevelBadge xp={xp} size="xs"/>{challenge.status === "completed" && <span className={`flex items-center gap-1 text-xs font-bold ${isWinner ? "text-yellow-600" : isTie ? "text-slate-500" : "text-red-500"}`}>{isWinner ? <><Crown className="h-3 w-3"/> Won +10 💎</> : isTie ? <><Minus className="h-3 w-3"/> Tie +2 💎</> : <><XCircle className="h-3 w-3"/> Lost</>}</span>}</div>
      <div className="mt-0.5 flex flex-wrap items-center gap-2"><Badge className="border-indigo-200 bg-indigo-100 text-indigo-700">Maths Operator</Badge><span className="text-xs capitalize text-muted-foreground">{level.label} · {level.questions} questions · same equations</span><span className="text-xs text-muted-foreground">{timeAgo(challenge.createdAt)}</span><span className="text-[10px] text-muted-foreground italic">{isChallenger ? "You challenged" : "Challenged you"}</span></div>
      {(challenge.status === "accepted" || challenge.status === "completed" || myPoints !== null) && <div className="mt-2 flex items-center gap-3 text-xs"><span className="text-muted-foreground">You: <b className="text-foreground">{myPoints?.toLocaleString() ?? "—"}{myCorrect != null && myQuestions ? ` (${myCorrect}/${myQuestions})` : ""}</b></span><span className="text-muted-foreground">Them: <b className="text-foreground">{otherPoints?.toLocaleString() ?? "—"}{otherCorrect != null && otherQuestions ? ` (${otherCorrect}/${otherQuestions})` : ""}</b></span></div>}
    </div></div>
    <div className="flex shrink-0 flex-col items-end gap-2"><StatusBadge status={challenge.status}/>{challenge.status === "pending" && !isChallenger && <div className="flex gap-2"><Button size="sm" variant="outline" className="h-7 border-red-200 text-xs text-red-600 hover:bg-red-50" onClick={() => onDecline(challenge.id)} disabled={isResponding}>Decline</Button><Button size="sm" className="h-7 text-xs" onClick={() => onAccept(challenge.id)} disabled={isResponding}>Accept</Button></div>}{myGameId && (challenge.status === "accepted" || (challenge.status === "pending" && isChallenger)) && <Button size="sm" variant={challenge.status === "pending" ? "outline" : "default"} className="h-7 gap-1 text-xs" onClick={() => onPlay(challenge)}>{myPoints !== null ? "View" : challenge.status === "pending" ? "Play now" : "Play"}<ChevronRight className="h-3 w-3"/></Button>}{challenge.status === "completed" && onRematch && <Button size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => onRematch(challenge)}><RotateCcw className="h-3 w-3"/> Rematch</Button>}</div>
  </div></CardContent></Card>;
}

function AptitudeChallengeCard({ challenge, myProfileId, onAccept, onDecline, onPlay, onRematch, isResponding }: {
  challenge: AptitudeChallengeDetail; myProfileId: number; onAccept: (id: number) => void; onDecline: (id: number) => void;
  onPlay: (challenge: AptitudeChallengeDetail) => void; onRematch?: (challenge: AptitudeChallengeDetail) => void; isResponding: boolean;
}) {
  const isChallenger = challenge.challengerId === myProfileId;
  const opponent = isChallenger ? challenge.challengedUsername : challenge.challengerUsername;
  const avatar = isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar;
  const xp = isChallenger ? challenge.challengedXp : challenge.challengerXp;
  const myPoints = isChallenger ? challenge.challengerPoints : challenge.challengedPoints;
  const otherPoints = isChallenger ? challenge.challengedPoints : challenge.challengerPoints;
  const myCorrect = isChallenger ? challenge.challengerCorrect : challenge.challengedCorrect;
  const otherCorrect = isChallenger ? challenge.challengedCorrect : challenge.challengerCorrect;
  const myGameId = isChallenger ? challenge.challengerGameId : challenge.challengedGameId;
  const isWinner = challenge.winnerId === myProfileId;
  const isTie = challenge.status === "completed" && challenge.winnerId === null;
  const level = APTITUDE_LEVELS[challenge.difficulty];
  const myQuestions = level.questions;
  const otherQuestions = level.questions;
  return <Card className="hover:shadow-md transition-shadow border-purple-200/70 dark:border-purple-800/40"><CardContent className="p-4"><div className="flex items-start justify-between gap-3">
    <div className="flex min-w-0 items-center gap-3"><Avatar src={avatar} name={opponent} size={10}/><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="truncate font-semibold">{opponent}</p><LevelBadge xp={xp} size="xs"/>{challenge.status === "completed" && <span className={`flex items-center gap-1 text-xs font-bold ${isWinner ? "text-yellow-600" : isTie ? "text-slate-500" : "text-red-500"}`}>{isWinner ? <><Crown className="h-3 w-3"/> Won +10 💎</> : isTie ? <><Minus className="h-3 w-3"/> Tie +2 💎</> : <><XCircle className="h-3 w-3"/> Lost</>}</span>}</div>
      <div className="mt-0.5 flex flex-wrap items-center gap-2"><Badge className="border-purple-200 bg-purple-100 text-purple-700">Aptitude</Badge><span className="text-xs capitalize text-muted-foreground">{level.label} · {level.questions} questions · same set</span><span className="text-xs text-muted-foreground">{timeAgo(challenge.createdAt)}</span><span className="text-[10px] text-muted-foreground italic">{isChallenger ? "You challenged" : "Challenged you"}</span></div>
      {(challenge.status === "accepted" || challenge.status === "completed" || myPoints !== null) && <div className="mt-2 flex items-center gap-3 text-xs"><span className="text-muted-foreground">You: <b className="text-foreground">{myPoints?.toLocaleString() ?? "—"}{myCorrect != null && myQuestions ? ` (${myCorrect}/${myQuestions})` : ""}</b></span><span className="text-muted-foreground">Them: <b className="text-foreground">{otherPoints?.toLocaleString() ?? "—"}{otherCorrect != null && otherQuestions ? ` (${otherCorrect}/${otherQuestions})` : ""}</b></span></div>}
    </div></div>
    <div className="flex shrink-0 flex-col items-end gap-2"><StatusBadge status={challenge.status}/>{challenge.status === "pending" && !isChallenger && <div className="flex gap-2"><Button size="sm" variant="outline" className="h-7 border-red-200 text-xs text-red-600 hover:bg-red-50" onClick={() => onDecline(challenge.id)} disabled={isResponding}>Decline</Button><Button size="sm" className="h-7 text-xs" onClick={() => onAccept(challenge.id)} disabled={isResponding}>Accept</Button></div>}{myGameId && (challenge.status === "accepted" || (challenge.status === "pending" && isChallenger)) && <Button size="sm" variant={challenge.status === "pending" ? "outline" : "default"} className="h-7 gap-1 text-xs" onClick={() => onPlay(challenge)}>{myPoints !== null ? "View" : challenge.status === "pending" ? "Play now" : "Play"}<ChevronRight className="h-3 w-3"/></Button>}{challenge.status === "completed" && onRematch && <Button size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => onRematch(challenge)}><RotateCcw className="h-3 w-3"/> Rematch</Button>}</div>
  </div></CardContent></Card>;
}

function MahjongChallengeCard({ challenge, myProfileId, onAccept, onDecline, onPlay, onRematch, isResponding }: {
  challenge: MahjongChallengeDetail; myProfileId: number; onAccept: (id: number) => void; onDecline: (id: number) => void;
  onPlay: (challenge: MahjongChallengeDetail) => void; onRematch?: (challenge: MahjongChallengeDetail) => void; isResponding: boolean;
}) {
  const isChallenger = challenge.challengerId === myProfileId;
  const opponent = isChallenger ? challenge.challengedUsername : challenge.challengerUsername;
  const avatar = isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar;
  const xp = isChallenger ? challenge.challengedXp : challenge.challengerXp;
  const myPoints = isChallenger ? challenge.challengerPoints : challenge.challengedPoints;
  const otherPoints = isChallenger ? challenge.challengedPoints : challenge.challengerPoints;
  const myPairs = isChallenger ? challenge.challengerPairs : challenge.challengedPairs;
  const otherPairs = isChallenger ? challenge.challengedPairs : challenge.challengerPairs;
  const myGameId = isChallenger ? challenge.challengerGameId : challenge.challengedGameId;
  const isWinner = challenge.winnerId === myProfileId;
  const isTie = challenge.status === "completed" && challenge.winnerId === null;
  const level = MAHJONG_LEVELS[challenge.level];
  return <Card className="hover:shadow-md transition-shadow border-emerald-200/70 dark:border-emerald-800/40"><CardContent className="p-4"><div className="flex items-start justify-between gap-3">
    <div className="flex min-w-0 items-center gap-3"><Avatar src={avatar} name={opponent} size={10}/><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="truncate font-semibold">{opponent}</p><LevelBadge xp={xp} size="xs"/>{challenge.status === "completed" && <span className={`flex items-center gap-1 text-xs font-bold ${isWinner ? "text-yellow-600" : isTie ? "text-slate-500" : "text-red-500"}`}>{isWinner ? <><Crown className="h-3 w-3"/> Won +10 💎</> : isTie ? <><Minus className="h-3 w-3"/> Tie +2 💎</> : <><XCircle className="h-3 w-3"/> Lost</>}</span>}</div>
      <div className="mt-0.5 flex flex-wrap items-center gap-2"><Badge className="border-emerald-200 bg-emerald-100 text-emerald-700">Mahjong</Badge><span className="text-xs capitalize text-muted-foreground">{level.label} · {level.detail} · {level.hints} hints</span><span className="text-xs text-muted-foreground">{timeAgo(challenge.createdAt)}</span><span className="text-[10px] text-muted-foreground italic">{isChallenger ? "You challenged" : "Challenged you"}</span></div>
      {(challenge.status === "accepted" || challenge.status === "completed" || myPoints !== null) && <div className="mt-2 flex items-center gap-3 text-xs"><span className="text-muted-foreground">You: <b className="text-foreground">{myPoints?.toLocaleString() ?? "—"}{myPairs != null ? ` (${myPairs} pairs)` : ""}</b></span><span className="text-muted-foreground">Them: <b className="text-foreground">{otherPoints?.toLocaleString() ?? "—"}{otherPairs != null ? ` (${otherPairs} pairs)` : ""}</b></span></div>}
    </div></div>
    <div className="flex shrink-0 flex-col items-end gap-2"><StatusBadge status={challenge.status}/>{challenge.status === "pending" && !isChallenger && <div className="flex gap-2"><Button size="sm" variant="outline" className="h-7 border-red-200 text-xs text-red-600 hover:bg-red-50" onClick={() => onDecline(challenge.id)} disabled={isResponding}>Decline</Button><Button size="sm" className="h-7 text-xs" onClick={() => onAccept(challenge.id)} disabled={isResponding}>Accept</Button></div>}{myGameId && (challenge.status === "accepted" || (challenge.status === "pending" && isChallenger)) && <Button size="sm" variant={challenge.status === "pending" ? "outline" : "default"} className="h-7 gap-1 text-xs" onClick={() => onPlay(challenge)}>{myPoints !== null ? "View" : challenge.status === "pending" ? "Play now" : "Play"}<ChevronRight className="h-3 w-3"/></Button>}{challenge.status === "completed" && onRematch && <Button size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => onRematch(challenge)}><RotateCcw className="h-3 w-3"/> Rematch</Button>}</div>
  </div></CardContent></Card>;
}

function OddImageChallengeCard({ challenge, myProfileId, onAccept, onDecline, onPlay, onRematch, isResponding }: {
  challenge: OddImageChallengeDetail; myProfileId: number; onAccept: (id: number) => void; onDecline: (id: number) => void;
  onPlay: (challenge: OddImageChallengeDetail) => void; onRematch?: (challenge: OddImageChallengeDetail) => void; isResponding: boolean;
}) {
  const isChallenger = challenge.challengerId === myProfileId;
  const opponent = isChallenger ? challenge.challengedUsername : challenge.challengerUsername;
  const avatar = isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar;
  const xp = isChallenger ? challenge.challengedXp : challenge.challengerXp;
  const myPoints = isChallenger ? challenge.challengerPoints : challenge.challengedPoints;
  const otherPoints = isChallenger ? challenge.challengedPoints : challenge.challengerPoints;
  const myCorrect = isChallenger ? challenge.challengerCorrect : challenge.challengedCorrect;
  const myQuestions = isChallenger ? challenge.challengerQuestions : challenge.challengedQuestions;
  const otherCorrect = isChallenger ? challenge.challengedCorrect : challenge.challengerCorrect;
  const otherQuestions = isChallenger ? challenge.challengedQuestions : challenge.challengerQuestions;
  const myGameId = isChallenger ? challenge.challengerGameId : challenge.challengedGameId;
  const isWinner = challenge.winnerId === myProfileId;
  const isTie = challenge.status === "completed" && challenge.winnerId === null;
  const level = ODD_IMAGE_LEVELS[challenge.level];
  const themeLabel = IMAGE_THEMES.find((theme) => theme.id === challenge.theme)?.name ?? challenge.theme;
  return <Card className="hover:shadow-md transition-shadow border-teal-200/70 dark:border-teal-800/40"><CardContent className="p-4"><div className="flex items-start justify-between gap-3">
    <div className="flex min-w-0 items-center gap-3"><Avatar src={avatar} name={opponent} size={10}/><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="truncate font-semibold">{opponent}</p><LevelBadge xp={xp} size="xs"/>{challenge.status === "completed" && <span className={`flex items-center gap-1 text-xs font-bold ${isWinner ? "text-yellow-600" : isTie ? "text-slate-500" : "text-red-500"}`}>{isWinner ? <><Crown className="h-3 w-3"/> Won +10 💎</> : isTie ? <><Minus className="h-3 w-3"/> Tie +2 💎</> : <><XCircle className="h-3 w-3"/> Lost</>}</span>}</div>
      <div className="mt-0.5 flex flex-wrap items-center gap-2"><Badge className="border-teal-200 bg-teal-100 text-teal-700">Odd Images</Badge><span className="text-xs capitalize text-muted-foreground">{level.label} · {level.gridSize}×{level.gridSize} · {level.questions} questions · {themeLabel}</span><span className="text-xs text-muted-foreground">{timeAgo(challenge.createdAt)}</span><span className="text-[10px] text-muted-foreground italic">{isChallenger ? "You challenged" : "Challenged you"}</span></div>
      {(challenge.status === "accepted" || challenge.status === "completed" || myPoints !== null) && <div className="mt-2 flex items-center gap-3 text-xs"><span className="text-muted-foreground">You: <b className="text-foreground">{myPoints?.toLocaleString() ?? "—"}{myCorrect != null && myQuestions ? ` (${myCorrect}/${myQuestions})` : ""}</b></span><span className="text-muted-foreground">Them: <b className="text-foreground">{otherPoints?.toLocaleString() ?? "—"}{otherCorrect != null && otherQuestions ? ` (${otherCorrect}/${otherQuestions})` : ""}</b></span></div>}
    </div></div>
    <div className="flex shrink-0 flex-col items-end gap-2"><StatusBadge status={challenge.status}/>{challenge.status === "pending" && !isChallenger && <div className="flex gap-2"><Button size="sm" variant="outline" className="h-7 border-red-200 text-xs text-red-600 hover:bg-red-50" onClick={() => onDecline(challenge.id)} disabled={isResponding}>Decline</Button><Button size="sm" className="h-7 text-xs" onClick={() => onAccept(challenge.id)} disabled={isResponding}>Accept</Button></div>}{myGameId && (challenge.status === "accepted" || (challenge.status === "pending" && isChallenger)) && <Button size="sm" variant={challenge.status === "pending" ? "outline" : "default"} className="h-7 gap-1 text-xs" onClick={() => onPlay(challenge)}>{myPoints !== null ? "View" : challenge.status === "pending" ? "Play now" : "Play"}<ChevronRight className="h-3 w-3"/></Button>}{challenge.status === "completed" && onRematch && <Button size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => onRematch(challenge)}><RotateCcw className="h-3 w-3"/> Rematch</Button>}</div>
  </div></CardContent></Card>;
}

function MemoryOrderChallengeCard({ challenge, myProfileId, onAccept, onDecline, onPlay, onRematch, isResponding }: {
  challenge: MemoryOrderChallengeDetail; myProfileId: number; onAccept: (id: number) => void; onDecline: (id: number) => void;
  onPlay: (challenge: MemoryOrderChallengeDetail) => void; onRematch?: (challenge: MemoryOrderChallengeDetail) => void; isResponding: boolean;
}) {
  const isChallenger = challenge.challengerId === myProfileId;
  const opponent = isChallenger ? challenge.challengedUsername : challenge.challengerUsername;
  const avatar = isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar;
  const xp = isChallenger ? challenge.challengedXp : challenge.challengerXp;
  const myPoints = isChallenger ? challenge.challengerPoints : challenge.challengedPoints;
  const otherPoints = isChallenger ? challenge.challengedPoints : challenge.challengerPoints;
  const myCorrect = isChallenger ? challenge.challengerCorrect : challenge.challengedCorrect;
  const myQuestions = isChallenger ? challenge.challengerQuestions : challenge.challengedQuestions;
  const otherCorrect = isChallenger ? challenge.challengedCorrect : challenge.challengerCorrect;
  const otherQuestions = isChallenger ? challenge.challengedQuestions : challenge.challengerQuestions;
  const myGameId = isChallenger ? challenge.challengerGameId : challenge.challengedGameId;
  const isWinner = challenge.winnerId === myProfileId;
  const isTie = challenge.status === "completed" && challenge.winnerId === null;
  const level = MEMORY_ORDER_LEVELS[challenge.level];
  const themeLabel = IMAGE_THEMES.find((theme) => theme.id === challenge.theme)?.name ?? challenge.theme;
  return <Card className="hover:shadow-md transition-shadow border-fuchsia-200/70 dark:border-fuchsia-800/40"><CardContent className="p-4"><div className="flex items-start justify-between gap-3">
    <div className="flex min-w-0 items-center gap-3"><Avatar src={avatar} name={opponent} size={10}/><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="truncate font-semibold">{opponent}</p><LevelBadge xp={xp} size="xs"/>{challenge.status === "completed" && <span className={`flex items-center gap-1 text-xs font-bold ${isWinner ? "text-yellow-600" : isTie ? "text-slate-500" : "text-red-500"}`}>{isWinner ? <><Crown className="h-3 w-3"/> Won +10 💎</> : isTie ? <><Minus className="h-3 w-3"/> Tie +2 💎</> : <><XCircle className="h-3 w-3"/> Lost</>}</span>}</div>
      <div className="mt-0.5 flex flex-wrap items-center gap-2"><Badge className="border-fuchsia-200 bg-fuchsia-100 text-fuchsia-700">Memory Order</Badge><span className="text-xs capitalize text-muted-foreground">{level.label} · {level.sequenceLength} images · {level.questions} rounds · {themeLabel}</span><span className="text-xs text-muted-foreground">{timeAgo(challenge.createdAt)}</span><span className="text-[10px] text-muted-foreground italic">{isChallenger ? "You challenged" : "Challenged you"}</span></div>
      {(challenge.status === "accepted" || challenge.status === "completed" || myPoints !== null) && <div className="mt-2 flex items-center gap-3 text-xs"><span className="text-muted-foreground">You: <b className="text-foreground">{myPoints?.toLocaleString() ?? "—"}{myCorrect != null && myQuestions ? ` (${myCorrect}/${myQuestions})` : ""}</b></span><span className="text-muted-foreground">Them: <b className="text-foreground">{otherPoints?.toLocaleString() ?? "—"}{otherCorrect != null && otherQuestions ? ` (${otherCorrect}/${otherQuestions})` : ""}</b></span></div>}
    </div></div>
    <div className="flex shrink-0 flex-col items-end gap-2"><StatusBadge status={challenge.status}/>{challenge.status === "pending" && !isChallenger && <div className="flex gap-2"><Button size="sm" variant="outline" className="h-7 border-red-200 text-xs text-red-600 hover:bg-red-50" onClick={() => onDecline(challenge.id)} disabled={isResponding}>Decline</Button><Button size="sm" className="h-7 text-xs" onClick={() => onAccept(challenge.id)} disabled={isResponding}>Accept</Button></div>}{myGameId && (challenge.status === "accepted" || (challenge.status === "pending" && isChallenger)) && <Button size="sm" variant={challenge.status === "pending" ? "outline" : "default"} className="h-7 gap-1 text-xs" onClick={() => onPlay(challenge)}>{myPoints !== null ? "View" : challenge.status === "pending" ? "Play now" : "Play"}<ChevronRight className="h-3 w-3"/></Button>}{challenge.status === "completed" && onRematch && <Button size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => onRematch(challenge)}><RotateCcw className="h-3 w-3"/> Rematch</Button>}</div>
  </div></CardContent></Card>;
}

function RubiksChallengeCard({ challenge, myProfileId, onAccept, onDecline, onPlay, onRematch, isResponding }: {
  challenge: RubiksChallengeDetail; myProfileId: number; onAccept: (id: number) => void; onDecline: (id: number) => void;
  onPlay: (challenge: RubiksChallengeDetail) => void; onRematch?: (challenge: RubiksChallengeDetail) => void; isResponding: boolean;
}) {
  const isChallenger = challenge.challengerId === myProfileId;
  const opponent = isChallenger ? challenge.challengedUsername : challenge.challengerUsername;
  const avatar = isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar;
  const xp = isChallenger ? challenge.challengedXp : challenge.challengerXp;
  const myPoints = isChallenger ? challenge.challengerPoints : challenge.challengedPoints;
  const otherPoints = isChallenger ? challenge.challengedPoints : challenge.challengerPoints;
  const myGameId = isChallenger ? challenge.challengerGameId : challenge.challengedGameId;
  const isWinner = challenge.winnerId === myProfileId;
  const isTie = challenge.status === "completed" && challenge.winnerId === null;
  const level = levelForPuzzle(challenge.puzzle);
  const puzzleLabel = RUBIKS_LEVELS.find((l) => l.puzzle === challenge.puzzle)?.name ?? challenge.puzzle;
  return <Card className="hover:shadow-md transition-shadow border-rose-200/70 dark:border-rose-800/40"><CardContent className="p-4"><div className="flex items-start justify-between gap-3">
    <div className="flex min-w-0 items-center gap-3"><Avatar src={avatar} name={opponent} size={10}/><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="truncate font-semibold">{opponent}</p><LevelBadge xp={xp} size="xs"/>{challenge.status === "completed" && <span className={`flex items-center gap-1 text-xs font-bold ${isWinner ? "text-yellow-600" : isTie ? "text-slate-500" : "text-red-500"}`}>{isWinner ? <><Crown className="h-3 w-3"/> Won +10 💎</> : isTie ? <><Minus className="h-3 w-3"/> Tie +2 💎</> : <><XCircle className="h-3 w-3"/> Lost</>}</span>}</div>
      <div className="mt-0.5 flex flex-wrap items-center gap-2"><Badge className="border-rose-200 bg-rose-100 text-rose-700">Rubik's Cube</Badge><span className="text-xs capitalize text-muted-foreground">{level} · {puzzleLabel}</span><span className="text-xs text-muted-foreground">{timeAgo(challenge.createdAt)}</span><span className="text-[10px] text-muted-foreground italic">{isChallenger ? "You challenged" : "Challenged you"}</span></div>
      {(challenge.status === "accepted" || challenge.status === "completed" || myPoints !== null) && <div className="mt-2 flex items-center gap-3 text-xs"><span className="text-muted-foreground">You: <b className="text-foreground">{myPoints?.toLocaleString() ?? "—"}</b></span><span className="text-muted-foreground">Them: <b className="text-foreground">{otherPoints?.toLocaleString() ?? "—"}</b></span></div>}
    </div></div>
    <div className="flex shrink-0 flex-col items-end gap-2"><StatusBadge status={challenge.status}/>{challenge.status === "pending" && !isChallenger && <div className="flex gap-2"><Button size="sm" variant="outline" className="h-7 border-red-200 text-xs text-red-600 hover:bg-red-50" onClick={() => onDecline(challenge.id)} disabled={isResponding}>Decline</Button><Button size="sm" className="h-7 text-xs" onClick={() => onAccept(challenge.id)} disabled={isResponding}>Accept</Button></div>}{myGameId && (challenge.status === "accepted" || (challenge.status === "pending" && isChallenger)) && <Button size="sm" variant={challenge.status === "pending" ? "outline" : "default"} className="h-7 gap-1 text-xs" onClick={() => onPlay(challenge)}>{myPoints !== null ? "View" : challenge.status === "pending" ? "Play now" : "Play"}<ChevronRight className="h-3 w-3"/></Button>}{challenge.status === "completed" && onRematch && <Button size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => onRematch(challenge)}><RotateCcw className="h-3 w-3"/> Rematch</Button>}</div>
  </div></CardContent></Card>;
}

function QuizChallengeCard({ challenge, myProfileId, onAccept, onDecline, onPlay, onRematch, isResponding }: {
  challenge: QuizChallengeDetail; myProfileId: number; onAccept: (id: number) => void; onDecline: (id: number) => void;
  onPlay: (challenge: QuizChallengeDetail) => void; onRematch?: (challenge: QuizChallengeDetail) => void; isResponding: boolean;
}) {
  const isChallenger = challenge.challengerId === myProfileId;
  const opponent = isChallenger ? challenge.challengedUsername : challenge.challengerUsername;
  const avatar = isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar;
  const xp = isChallenger ? challenge.challengedXp : challenge.challengerXp;
  const myPoints = isChallenger ? challenge.challengerPoints : challenge.challengedPoints;
  const otherPoints = isChallenger ? challenge.challengedPoints : challenge.challengerPoints;
  const myCorrect = isChallenger ? challenge.challengerCorrect : challenge.challengedCorrect;
  const myQuestions = isChallenger ? challenge.challengerQuestions : challenge.challengedQuestions;
  const otherCorrect = isChallenger ? challenge.challengedCorrect : challenge.challengerCorrect;
  const otherQuestions = isChallenger ? challenge.challengedQuestions : challenge.challengerQuestions;
  const myGameId = isChallenger ? challenge.challengerGameId : challenge.challengedGameId;
  const isWinner = challenge.winnerId === myProfileId;
  const isTie = challenge.status === "completed" && challenge.winnerId === null;
  const subject = QUIZ_SUBJECTS[challenge.subject] ?? QUIZ_SUBJECTS.science;
  const level = QUIZ_SUBJECTS[challenge.subject]?.levels[challenge.level] ?? QUIZ_SUBJECTS.science.levels[challenge.level];
  return <Card className="hover:shadow-md transition-shadow border-violet-200/70 dark:border-violet-800/40"><CardContent className="p-4"><div className="flex items-start justify-between gap-3">
    <div className="flex min-w-0 items-center gap-3"><Avatar src={avatar} name={opponent} size={10}/><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="truncate font-semibold">{opponent}</p><LevelBadge xp={xp} size="xs"/>{challenge.status === "completed" && <span className={`flex items-center gap-1 text-xs font-bold ${isWinner ? "text-yellow-600" : isTie ? "text-slate-500" : "text-red-500"}`}>{isWinner ? <><Crown className="h-3 w-3"/> Won +10 💎</> : isTie ? <><Minus className="h-3 w-3"/> Tie +2 💎</> : <><XCircle className="h-3 w-3"/> Lost</>}</span>}</div>
      <div className="mt-0.5 flex flex-wrap items-center gap-2"><Badge className="border-violet-200 bg-violet-100 text-violet-700">{subject.emoji} {subject.name}</Badge><span className="text-xs capitalize text-muted-foreground">{level.label} · {level.detail}</span><span className="text-xs text-muted-foreground">{timeAgo(challenge.createdAt)}</span><span className="text-[10px] text-muted-foreground italic">{isChallenger ? "You challenged" : "Challenged you"}</span></div>
      {(challenge.status === "accepted" || challenge.status === "completed" || myPoints !== null) && <div className="mt-2 flex items-center gap-3 text-xs"><span className="text-muted-foreground">You: <b className="text-foreground">{myPoints?.toLocaleString() ?? "—"}{myCorrect != null && myQuestions ? ` (${myCorrect}/${myQuestions})` : ""}</b></span><span className="text-muted-foreground">Them: <b className="text-foreground">{otherPoints?.toLocaleString() ?? "—"}{otherCorrect != null && otherQuestions ? ` (${otherCorrect}/${otherQuestions})` : ""}</b></span></div>}
    </div></div>
    <div className="flex shrink-0 flex-col items-end gap-2"><StatusBadge status={challenge.status}/>{challenge.status === "pending" && !isChallenger && <div className="flex gap-2"><Button size="sm" variant="outline" className="h-7 border-red-200 text-xs text-red-600 hover:bg-red-50" onClick={() => onDecline(challenge.id)} disabled={isResponding}>Decline</Button><Button size="sm" className="h-7 text-xs" onClick={() => onAccept(challenge.id)} disabled={isResponding}>Accept</Button></div>}{myGameId && (challenge.status === "accepted" || (challenge.status === "pending" && isChallenger)) && <Button size="sm" variant={challenge.status === "pending" ? "outline" : "default"} className="h-7 gap-1 text-xs" onClick={() => onPlay(challenge)}>{myPoints !== null ? "View" : challenge.status === "pending" ? "Play now" : "Play"}<ChevronRight className="h-3 w-3"/></Button>}{challenge.status === "completed" && onRematch && <Button size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => onRematch(challenge)}><RotateCcw className="h-3 w-3"/> Rematch</Button>}</div>
  </div></CardContent></Card>;
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function Challenges() {
  const { profileId } = useAuth();
  const [location, setLocation] = useLocation();
  const queryParams = new URLSearchParams(location.split("?")[1] ?? "");
  const rematchChallengeId = Number(queryParams.get("rematchChallengeId") ?? "");
  const rematchDuelId = Number(queryParams.get("rematchDuelId") ?? "");
  usePageMeta({
    title: "Game Challenges & Duels | Play Brain Games . Online",
    description:
      "Create and join challenges for any game — Sudoku, Memory Match, Jigsaw, Word Search, Minesweeper, Slide Puzzle, 2048, Jumble Words, Snake, Maze, Pipe Connect, Ball Roll, Maths Operator, Light Connect, Aptitude, Box Push, Liquid Tube, Ball Sort, Number Sums, Nonogram, Find the Number, Solitaire, Spider Solitaire, FreeCell Solitaire, Pyramid Solitaire, Tripeaks Solitaire, Crescent Solitaire, Color Loops, Color Fill, Color Balls, Tens, Crossword, Number Search, Number Path, Color Connect, Mastermind, Typing Rush, Shikaku, Ring Sort, Traffic Jam, Parking Lot, Animal Escape, Odd Images, Memory Order, Mahjong Solitaire, and Science, Maths & GK quizzes — compare scores, and compete with friends.",
    path: "/challenges",
  });
  const queryClient = useQueryClient();
  const searchParams = new URLSearchParams(useSearch());
  const [showNew, setShowNew] = useState(false);
  const [respondingId, setRespondingId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<ChallengeTab>(() => {
    const tab = searchParams.get("tab");
    if (tab === "quiz") {
      const subjectParam = searchParams.get("subject");
      const subject = isQuizSubject(subjectParam) ? subjectParam : "science";
      return quizGameId(subject);
    }
    const quizTabSubject = quizSubjectForGameId(tab);
    if (quizTabSubject) return quizGameId(quizTabSubject);
    return tab === "recent" || tab === "sudoku" || tab === "memory" || tab === "jigsaw" || tab === "word-search" || tab === "minesweeper" || tab === "slide-puzzle" || tab === "game-2048" || tab === "jumble" || tab === "snake" || tab === "pipe-connect" || tab === "ball-roll" || tab === "maze" || tab === "maths-operator" || tab === "light-connect" || tab === "aptitude" || tab === "box-push" || tab === "liquid-tube" || tab === "ball-sort" || tab === "number-sums" || tab === "nonogram" || tab === "find-number" || tab === "solitaire" || tab === "spider" || tab === "freecell" || tab === "pyramid" || tab === "tripeaks" || tab === "crescent" || tab === "color-loops" || tab === "color-fill" || tab === "color-balls" || tab === "tens" || tab === "crossword" || tab === "number-search" || tab === "number-path" || tab === "color-connect" || tab === "mastermind" || tab === "typing-rush" || tab === "shikaku" || tab === "ring-sort" || tab === "bolt-sort" || tab === "traffic-jam" || tab === "parking-lot" || tab === "animal-escape" || tab === "odd-images" || tab === "memory-order" || tab === "mahjong" || tab === "rubiks" ? tab : "recent";
  });
  const [shareSheetData, setShareSheetData] = useState<{ token: string; label: string } | null>(null);
  const [rematchData, setRematchData] = useState<RematchData | null>(null);

  const handleShare = useCallback((token: string, label: string) => {
    setShareSheetData({ token, label });
  }, []);

  const openNewChallenge = useCallback(() => {
    setRematchData(null);
    setShowNew(true);
  }, []);

  const closeNewChallenge = useCallback(() => {
    setShowNew(false);
    setRematchData(null);
  }, []);

  const { data: profile } = useGetProfile(profileId as number);
  const gameMode = (profile?.gameMode ?? '4all') as GameMode;

  // ── Sudoku challenges ────────────────────────────────────────────────────────
  const { data: challenges, isLoading: challengesLoading } = useQuery<
    ChallengeDetail[]
  >({
    queryKey: ["challenges", profileId],
    queryFn: () =>
      customFetch<ChallengeDetail[]>(`/api/challenges/for/${profileId}`),
    enabled: !!profileId,
    refetchInterval: 10000,
  });

  const respondMutation = useMutation({
    mutationFn: ({
      id,
      action,
    }: {
      id: number;
      action: "accept" | "decline";
    }) =>
      customFetch<ChallengeDetail>(`/api/challenges/${id}/respond`, {
        method: "PATCH",
        data: { action, profileId },
      }),
    onSuccess: (challenge, vars) => {
      queryClient.invalidateQueries({ queryKey: ["challenges"] });
      setRespondingId(null);
      if (vars.action === "accept") {
        if (challenge.challengedGameId)
          setLocation(`/game/${challenge.challengedGameId}`);
      } else {
        toast("Challenge declined.");
      }
    },
    onError: () => {
      setRespondingId(null);
      toast.error("Failed to respond to challenge");
    },
  });

  // ── Memory duels ─────────────────────────────────────────────────────────────
  const { data: duels, isLoading: duelsLoading } = useQuery<MemoryDuelDetail[]>(
    {
      queryKey: ["memory-duels", profileId],
      queryFn: () =>
        customFetch<MemoryDuelDetail[]>(`/api/memory-duels/for/${profileId}`),
      enabled: !!profileId,
      refetchInterval: 10000,
    },
  );

  // ── Jigsaw challenges ───────────────────────────────────────────────────────────
  const { data: jigsawChallenges, isLoading: jigsawLoading } = useQuery<JigsawChallengeDetail[]>(
    {
      queryKey: ["jigsaw-challenges", profileId],
      queryFn: () =>
        customFetch<JigsawChallengeDetail[]>(`/api/jigsaw-challenges/for/${profileId}`),
      enabled: !!profileId,
      refetchInterval: 10000,
    },
  );

  const { data: wordSearchChallenges, isLoading: wordSearchLoading } = useQuery<WordSearchChallengeDetail[]>({
    queryKey: ["word-search-challenges", profileId],
    queryFn: () => customFetch<WordSearchChallengeDetail[]>(`/api/word-search-challenges/for/${profileId}`),
    enabled: !!profileId,
    refetchInterval: 10000,
  });

  const { data: minesweeperChallenges, isLoading: minesweeperLoading } = useQuery<MinesweeperChallengeDetail[]>({
    queryKey: ["minesweeper-challenges", profileId],
    queryFn: () => customFetch<MinesweeperChallengeDetail[]>(`/api/minesweeper-challenges/for/${profileId}`),
    enabled: !!profileId,
    refetchInterval: 10000,
  });

  const { data: slidePuzzleChallenges, isLoading: slidePuzzleLoading } = useQuery<SlidePuzzleChallengeDetail[]>({
    queryKey: ["slide-puzzle-challenges", profileId],
    queryFn: () => customFetch<SlidePuzzleChallengeDetail[]>(`/api/slide-puzzle-challenges/for/${profileId}`),
    enabled: !!profileId,
    refetchInterval: 10000,
  });

  const { data: game2048Challenges, isLoading: game2048Loading } = useQuery<Game2048ChallengeDetail[]>({
    queryKey: ["game-2048-challenges", profileId],
    queryFn: () => customFetch<Game2048ChallengeDetail[]>(`/api/game-2048-challenges/for/${profileId}`),
    enabled: !!profileId,
    refetchInterval: 10000,
  });

  const { data: jumbleChallenges, isLoading: jumbleLoading } = useQuery<JumbleChallengeDetail[]>({
    queryKey: ["jumble-challenges", profileId],
    queryFn: () => customFetch<JumbleChallengeDetail[]>(`/api/jumble-challenges/for/${profileId}`),
    enabled: !!profileId,
    refetchInterval: 10000,
  });

  const { data: snakeChallenges, isLoading: snakeLoading } = useQuery<SnakeChallengeDetail[]>({
    queryKey: ["snake-challenges", profileId],
    queryFn: () => customFetch<SnakeChallengeDetail[]>(`/api/snake-challenges/for/${profileId}`),
    enabled: !!profileId,
    refetchInterval: 10000,
  });

  const { data: pipeConnectChallenges, isLoading: pipeConnectLoading } = useQuery<PipeConnectChallengeDetail[]>({
    queryKey: ["pipe-connect-challenges", profileId],
    queryFn: () => customFetch<PipeConnectChallengeDetail[]>(`/api/pipe-connect-challenges/for/${profileId}`),
    enabled: !!profileId,
    refetchInterval: 10000,
  });
  const { data: ballRollChallenges, isLoading: ballRollLoading } = useQuery<BallRollChallengeDetail[]>({
    queryKey: ["ball-roll-challenges", profileId],
    queryFn: () => customFetch<BallRollChallengeDetail[]>(`/api/ball-roll-challenges/for/${profileId}`),
    enabled: !!profileId,
    refetchInterval: 10000,
  });
  const { data: mazeChallenges, isLoading: mazeLoading } = useQuery<MazeChallengeDetail[]>({
    queryKey: ["maze-challenges", profileId],
    queryFn: () => customFetch<MazeChallengeDetail[]>(`/api/maze-challenges/for/${profileId}`),
    enabled: !!profileId,
    refetchInterval: 10000,
  });

  const { data: lightConnectChallenges, isLoading: lightConnectLoading } = useQuery<LightConnectChallengeDetail[]>({
    queryKey: ["light-connect-challenges", profileId],
    queryFn: () => customFetch<LightConnectChallengeDetail[]>(`/api/light-connect-challenges/for/${profileId}`),
    enabled: !!profileId,
    refetchInterval: 10000,
  });

  const { data: mathsOperatorChallenges, isLoading: mathsOperatorLoading } = useQuery<MathsOperatorChallengeDetail[]>({
    queryKey: ["maths-operator-challenges", profileId],
    queryFn: () => customFetch<MathsOperatorChallengeDetail[]>(`/api/maths-operator-challenges/for/${profileId}`),
    enabled: !!profileId,
    refetchInterval: 10000,
  });

  const { data: aptitudeChallenges, isLoading: aptitudeLoading } = useQuery<AptitudeChallengeDetail[]>({
    queryKey: ["aptitude-challenges", profileId],
    queryFn: () => customFetch<AptitudeChallengeDetail[]>(`/api/aptitude-challenges/for/${profileId}`),
    enabled: !!profileId,
    refetchInterval: 10000,
  });

  const { data: boxPushChallenges, isLoading: boxPushLoading } = useQuery<BoxPushChallengeDetail[]>({
    queryKey: ["box-push-challenges", profileId],
    queryFn: () => customFetch<BoxPushChallengeDetail[]>(`/api/box-push-challenges/for/${profileId}`),
    enabled: !!profileId,
    refetchInterval: 10000,
  });

  const { data: liquidTubeChallenges, isLoading: liquidTubeLoading } = useQuery<LiquidTubeChallengeDetail[]>({
    queryKey: ["liquid-tube-challenges", profileId],
    queryFn: () => customFetch<LiquidTubeChallengeDetail[]>(`/api/liquid-tube-challenges/for/${profileId}`),
    enabled: !!profileId,
    refetchInterval: 10000,
  });

  const { data: ballSortChallenges, isLoading: ballSortLoading } = useQuery<BallSortChallengeDetail[]>({
    queryKey: ["ball-sort-challenges", profileId],
    queryFn: () => customFetch<BallSortChallengeDetail[]>(`/api/ball-sort-challenges/for/${profileId}`),
    enabled: !!profileId,
    refetchInterval: 10000,
  });

  const { data: numberSumsChallenges, isLoading: numberSumsLoading } = useQuery<NumberSumsChallengeDetail[]>({
    queryKey: ["number-sums-challenges", profileId],
    queryFn: () => customFetch<NumberSumsChallengeDetail[]>(`/api/number-sums-challenges/for/${profileId}`),
    enabled: !!profileId,
    refetchInterval: 10000,
  });

  const { data: nonogramChallenges, isLoading: nonogramLoading } = useQuery<NonogramChallengeDetail[]>({
    queryKey: ["nonogram-challenges", profileId],
    queryFn: () => customFetch<NonogramChallengeDetail[]>(`/api/nonogram-challenges/for/${profileId}`),
    enabled: !!profileId,
    refetchInterval: 10000,
  });

  const { data: findNumberChallenges, isLoading: findNumberLoading } = useQuery<FindNumberChallengeDetail[]>({
    queryKey: ["find-number-challenges", profileId],
    queryFn: () => customFetch<FindNumberChallengeDetail[]>(`/api/find-number-challenges/for/${profileId}`),
    enabled: !!profileId,
    refetchInterval: 10000,
  });

  const { data: solitaireChallenges, isLoading: solitaireLoading } = useQuery<SolitaireChallengeDetail[]>({
    queryKey: ["solitaire-challenges", profileId],
    queryFn: () => customFetch<SolitaireChallengeDetail[]>(`/api/solitaire-challenges/for/${profileId}`),
    enabled: !!profileId,
    refetchInterval: 10000,
  });

  const { data: spiderChallenges, isLoading: spiderLoading } = useQuery<SpiderChallengeDetail[]>({
    queryKey: ["spider-challenges", profileId],
    queryFn: () => customFetch<SpiderChallengeDetail[]>(`/api/spider-challenges/for/${profileId}`),
    enabled: !!profileId,
    refetchInterval: 10000,
  });

  const { data: freecellChallenges, isLoading: freecellLoading } = useQuery<FreecellChallengeDetail[]>({
      queryKey: ["freecell-challenges", profileId],
      queryFn: () => customFetch<FreecellChallengeDetail[]>(`/api/freecell-challenges/for/${profileId}`),
      enabled: !!profileId,
      refetchInterval: 10000,
    });

  const { data: colorLoopsChallenges, isLoading: colorLoopsLoading } = useQuery<ColorLoopsChallengeDetail[]>({
    queryKey: ["color-loops-challenges", profileId],
    queryFn: () => customFetch<ColorLoopsChallengeDetail[]>(`/api/color-loops-challenges/for/${profileId}`),
  });

  const { data: colorFillChallenges, isLoading: colorFillLoading } = useQuery<ColorFillChallengeDetail[]>({
    queryKey: ["color-fill-challenges", profileId],
    queryFn: () => customFetch<ColorFillChallengeDetail[]>(`/api/color-fill-challenges/for/${profileId}`),
  });
  const { data: colorBallsChallenges, isLoading: colorBallsLoading } = useQuery<ColorBallsChallengeDetail[]>({
    queryKey: ["color-balls-challenges", profileId],
    queryFn: () => customFetch<ColorBallsChallengeDetail[]>(`/api/color-balls-challenges/for/${profileId}`),
  });
  const { data: tensChallenges, isLoading: tensLoading } = useQuery<TensChallengeDetail[]>({
    queryKey: ["tens-challenges", profileId],
    queryFn: () => customFetch<TensChallengeDetail[]>(`/api/tens-challenges/for/${profileId}`),
  });
  const { data: crosswordChallenges, isLoading: crosswordLoading } = useQuery<CrosswordChallengeDetail[]>({
    queryKey: ["crossword-challenges", profileId],
    queryFn: () => customFetch<CrosswordChallengeDetail[]>(`/api/crossword-challenges/for/${profileId}`),
    enabled: !!profileId,
    refetchInterval: 10000,
  });
  const { data: numberSearchChallenges, isLoading: numberSearchLoading } = useQuery<NumberSearchChallengeDetail[]>({
    queryKey: ["number-search-challenges", profileId],
    queryFn: () => customFetch<NumberSearchChallengeDetail[]>(`/api/number-search-challenges/for/${profileId}`),
    enabled: !!profileId,
    refetchInterval: 10000,
  });
  const { data: numberPathChallenges, isLoading: numberPathLoading } = useQuery<NumberPathChallengeDetail[]>({
    queryKey: ["number-path-challenges", profileId],
    queryFn: () => customFetch<NumberPathChallengeDetail[]>(`/api/number-path-challenges/for/${profileId}`),
    enabled: !!profileId,
    refetchInterval: 10000,
  });
  const { data: colorConnectChallenges, isLoading: colorConnectLoading } = useQuery<ColorConnectChallengeDetail[]>({
    queryKey: ["color-connect-challenges", profileId],
    queryFn: () => customFetch<ColorConnectChallengeDetail[]>(`/api/color-connect-challenges/for/${profileId}`),
    enabled: !!profileId,
    refetchInterval: 10000,
  });
  const { data: mastermindChallenges, isLoading: mastermindLoading } = useQuery<MastermindChallengeDetail[]>({
    queryKey: ["mastermind-challenges", profileId],
    queryFn: () => customFetch<MastermindChallengeDetail[]>(`/api/mastermind-challenges/for/${profileId}`),
    enabled: !!profileId,
    refetchInterval: 10000,
  });
  const { data: typingRushChallenges, isLoading: typingRushLoading } = useQuery<TypingRushChallengeDetail[]>({
    queryKey: ["typing-rush-challenges", profileId],
    queryFn: () => customFetch<TypingRushChallengeDetail[]>(`/api/typing-rush-challenges/for/${profileId}`),
    enabled: !!profileId,
    refetchInterval: 10000,
  });
  const { data: shikakuChallenges, isLoading: shikakuLoading } = useQuery<ShikakuChallengeDetail[]>({
    queryKey: ["shikaku-challenges", profileId],
    queryFn: () => customFetch<ShikakuChallengeDetail[]>(`/api/shikaku-challenges/for/${profileId}`),
    enabled: !!profileId,
    refetchInterval: 10000,
  });

  const { data: ringSortChallenges, isLoading: ringSortLoading } = useQuery<RingSortChallengeDetail[]>({
    queryKey: ["ring-sort-challenges", profileId],
    queryFn: () => customFetch<RingSortChallengeDetail[]>(`/api/ring-sort-challenges/for/${profileId}`),
    enabled: !!profileId,
    refetchInterval: 10000,
  });

  const { data: boltSortChallenges, isLoading: boltSortLoading } = useQuery<BoltSortChallengeDetail[]>({
    queryKey: ["bolt-sort-challenges", profileId],
    queryFn: () => customFetch<BoltSortChallengeDetail[]>(`/api/bolt-sort-challenges/for/${profileId}`),
    enabled: !!profileId,
    refetchInterval: 10000,
  });

  const { data: trafficJamChallenges, isLoading: trafficJamLoading } = useQuery<TrafficJamChallengeDetail[]>({
    queryKey: ["traffic-jam-challenges", profileId],
    queryFn: () => customFetch<TrafficJamChallengeDetail[]>(`/api/traffic-jam-challenges/for/${profileId}`),
    enabled: !!profileId,
    refetchInterval: 10000,
  });

  const { data: parkingLotChallenges, isLoading: parkingLotLoading } = useQuery<ParkingLotChallengeDetail[]>({
    queryKey: ["parking-lot-challenges", profileId],
    queryFn: () => customFetch<ParkingLotChallengeDetail[]>(`/api/parking-lot-challenges/for/${profileId}`),
    enabled: !!profileId,
    refetchInterval: 10000,
  });

  const { data: animalEscapeChallenges, isLoading: animalEscapeLoading } = useQuery<AnimalEscapeChallengeDetail[]>({
    queryKey: ["animal-escape-challenges", profileId],
    queryFn: () => customFetch<AnimalEscapeChallengeDetail[]>(`/api/animal-escape-challenges/for/${profileId}`),
    enabled: !!profileId,
    refetchInterval: 10000,
  });

  const { data: mahjongChallenges, isLoading: mahjongLoading } = useQuery<MahjongChallengeDetail[]>({
    queryKey: ["mahjong-challenges", profileId],
    queryFn: () => customFetch<MahjongChallengeDetail[]>(`/api/mahjong-challenges/for/${profileId}`),
    enabled: !!profileId,
    refetchInterval: 10000,
  });

  const { data: oddImageChallenges, isLoading: oddImageLoading } = useQuery<OddImageChallengeDetail[]>({
    queryKey: ["odd-image-challenges", profileId],
    queryFn: () => customFetch<OddImageChallengeDetail[]>(`/api/odd-image-challenges/for/${profileId}`),
    enabled: !!profileId,
    refetchInterval: 10000,
  });

  const { data: memoryOrderChallenges, isLoading: memoryOrderLoading } = useQuery<MemoryOrderChallengeDetail[]>({
    queryKey: ["memory-order-challenges", profileId],
    queryFn: () => customFetch<MemoryOrderChallengeDetail[]>(`/api/memory-order-challenges/for/${profileId}`),
    enabled: !!profileId,
    refetchInterval: 10000,
  });

  const { data: rubiksChallenges, isLoading: rubiksLoading } = useQuery<RubiksChallengeDetail[]>({
    queryKey: ["rubiks-challenges", profileId],
    queryFn: () => customFetch<RubiksChallengeDetail[]>(`/api/rubiks-challenges/for/${profileId}`),
    enabled: !!profileId,
    refetchInterval: 10000,
  });

  const { data: quizChallenges, isLoading: quizLoading } = useQuery<QuizChallengeDetail[]>({
    queryKey: ["quiz-challenges", profileId],
    queryFn: () => customFetch<QuizChallengeDetail[]>(`/api/quiz-challenges/for/${profileId}`),
    enabled: !!profileId,
    refetchInterval: 10000,
  });

  const respondDuelMutation = useMutation({
    mutationFn: ({
      id,
      action,
    }: {
      id: number;
      action: "accept" | "decline";
    }) =>
      customFetch<MemoryDuelDetail>(`/api/memory-duels/${id}/respond`, {
        method: "PATCH",
        data: { action },
      }),
    onSuccess: (duel, vars) => {
      queryClient.invalidateQueries({ queryKey: ["memory-duels"] });
      setRespondingId(null);
      if (vars.action === "accept") {
        if (duel.challengedGameId) {
          setLocation(
            `/memory?duelGameId=${duel.challengedGameId}&gridSize=${duel.gridSize}`,
          );
        }
      } else {
        toast("Duel declined.");
      }
    },
    onError: () => {
      setRespondingId(null);
      toast.error("Failed to respond to duel");
    },
  });

  const respondJigsawMutation = useMutation({
    mutationFn: ({
      id,
      action,
    }: {
      id: number;
      action: "accept" | "decline";
    }) =>
      customFetch<{ gameId?: number }>(`/api/jigsaw-challenges/${id}/respond`, {
        method: "POST",
        data: { profileId, action },
      }),
    onSuccess: (result, vars) => {
      queryClient.invalidateQueries({ queryKey: ["jigsaw-challenges"] });
      setRespondingId(null);
      if (vars.action === "accept" && result.gameId) {
        const challenge = jigsawChallenges?.find((item) => item.id === vars.id);
        if (challenge) {
          setLocation(`/jigsaw?gridSize=${challenge.gridSize}&level=${challenge.level}&imageKey=${challenge.imageKey}&gameId=${result.gameId}&challengeId=${challenge.id}&shareToken=${challenge.shareToken}`);
        }
      } else {
        toast("Challenge declined.");
      }
    },
    onError: () => {
      setRespondingId(null);
      toast.error("Failed to respond to challenge");
    },
  });

  const respondWordSearchMutation = useMutation({
    mutationFn: ({ id, action }: { id: number; action: "accept" | "decline" }) => customFetch<WordSearchChallengeDetail & { gameId?: number }>(`/api/word-search-challenges/${id}/respond`, { method: "PATCH", data: { profileId, action } }),
    onSuccess: (result, vars) => {
      queryClient.invalidateQueries({ queryKey: ["word-search-challenges"] });
      setRespondingId(null);
      if (vars.action === "accept" && result.gameId) {
        setLocation(`/word-search?start=1&gameId=${result.gameId}&challengeId=${result.id}&difficulty=${result.difficulty}&theme=${encodeURIComponent(result.theme)}&seed=${result.seed}`);
      } else if (vars.action === "decline") toast("Challenge declined.");
    },
    onError: (error: Error) => { setRespondingId(null); toast.error(error.message || "Failed to respond to challenge"); },
  });

  const respondMinesweeperMutation = useMutation({
    mutationFn: ({ id, action }: { id: number; action: "accept" | "decline" }) => customFetch<MinesweeperChallengeDetail & { gameId?: number }>(`/api/minesweeper-challenges/${id}/respond`, { method: "PATCH", data: { profileId, action } }),
    onSuccess: (result, vars) => {
      queryClient.invalidateQueries({ queryKey: ["minesweeper-challenges"] });
      setRespondingId(null);
      if (vars.action === "accept" && result.gameId) {
        setLocation(`/minesweeper?start=1&gameId=${result.gameId}&challengeId=${result.id}&difficulty=${result.difficulty}&seed=${result.seed}`);
      } else if (vars.action === "decline") toast("Challenge declined.");
    },
    onError: (error: Error) => { setRespondingId(null); toast.error(error.message || "Failed to respond to challenge"); },
  });

  const respondSlidePuzzleMutation = useMutation({
    mutationFn: ({ id, action }: { id: number; action: "accept" | "decline" }) => customFetch<SlidePuzzleChallengeDetail & { gameId?: number }>(`/api/slide-puzzle-challenges/${id}/respond`, { method: "PATCH", data: { profileId, action } }),
    onSuccess: (result, vars) => {
      queryClient.invalidateQueries({ queryKey: ["slide-puzzle-challenges"] });
      setRespondingId(null);
      if (vars.action === "accept" && result.gameId) {
        const theme = result.themeId ? `&theme=${encodeURIComponent(result.themeId)}` : "";
        setLocation(`/slide-puzzle?play=1&challengeId=${result.id}&gameId=${result.gameId}&difficulty=${result.difficulty}&style=${result.tileStyle}${theme}&seed=${result.seed}`);
      } else if (vars.action === "decline") toast("Challenge declined.");
    },
    onError: (error: Error) => { setRespondingId(null); toast.error(error.message || "Failed to respond to challenge"); },
  });

  const respondGame2048Mutation = useMutation({
    mutationFn: ({ id, action }: { id: number; action: "accept" | "decline" }) => customFetch<Game2048ChallengeDetail & { gameId?: number }>(`/api/game-2048-challenges/${id}/respond`, { method: "PATCH", data: { profileId, action } }),
    onSuccess: (result, vars) => {
      queryClient.invalidateQueries({ queryKey: ["game-2048-challenges"] });
      setRespondingId(null);
      if (vars.action === "accept" && result.gameId) {
        setLocation(`/game-2048?play=1&challengeId=${result.id}&gameId=${result.gameId}&difficulty=${result.difficulty}&seed=${result.seed}`);
      } else if (vars.action === "decline") toast("Challenge declined.");
    },
    onError: (error: Error) => { setRespondingId(null); toast.error(error.message || "Failed to respond to challenge"); },
  });

  const respondJumbleMutation = useMutation({
    mutationFn: ({ id, action }: { id: number; action: "accept" | "decline" }) => customFetch<JumbleChallengeDetail & { gameId?: number }>(`/api/jumble-challenges/${id}/respond`, { method: "PATCH", data: { profileId, action } }),
    onSuccess: (result, vars) => {
      queryClient.invalidateQueries({ queryKey: ["jumble-challenges"] });
      setRespondingId(null);
      if (vars.action === "accept" && result.gameId) {
        setLocation(`/jumble?play=1&challengeId=${result.id}&gameId=${result.gameId}&difficulty=${result.difficulty}&seed=${result.seed}`);
      } else if (vars.action === "decline") toast("Challenge declined.");
    },
    onError: (error: Error) => { setRespondingId(null); toast.error(error.message || "Failed to respond to challenge"); },
  });

  const respondSnakeMutation = useMutation({
    mutationFn: ({ id, action }: { id: number; action: "accept" | "decline" }) => customFetch<SnakeChallengeDetail & { gameId?: number }>(`/api/snake-challenges/${id}/respond`, { method: "PATCH", data: { profileId, action } }),
    onSuccess: (result, vars) => {
      queryClient.invalidateQueries({ queryKey: ["snake-challenges"] });
      setRespondingId(null);
      if (vars.action === "accept" && result.gameId) {
        setLocation(`/snake?play=1&challengeId=${result.id}&gameId=${result.gameId}&difficulty=${result.difficulty}&seed=${result.seed}`);
      } else if (vars.action === "decline") toast("Challenge declined.");
    },
    onError: (error: Error) => { setRespondingId(null); toast.error(error.message || "Failed to respond to challenge"); },
  });

  const respondPipeConnectMutation = useMutation({
    mutationFn: ({ id, action }: { id: number; action: "accept" | "decline" }) => customFetch<PipeConnectChallengeDetail & { gameId?: number }>(`/api/pipe-connect-challenges/${id}/respond`, { method: "PATCH", data: { profileId, action } }),
    onSuccess: (result, vars) => {
      queryClient.invalidateQueries({ queryKey: ["pipe-connect-challenges"] });
      setRespondingId(null);
      if (vars.action === "accept" && result.gameId) {
        setLocation(`/pipe-connect?play=1&challengeId=${result.id}&gameId=${result.gameId}&difficulty=${result.difficulty}&seed=${result.seed}`);
      } else if (vars.action === "decline") toast("Challenge declined.");
    },
    onError: (error: Error) => { setRespondingId(null); toast.error(error.message || "Failed to respond to challenge"); },
  });
  const respondBallRollMutation = useMutation({
    mutationFn: ({ id, action }: { id: number; action: "accept" | "decline" }) => customFetch<BallRollChallengeDetail & { gameId?: number }>(`/api/ball-roll-challenges/${id}/respond`, { method: "PATCH", data: { profileId, action } }),
    onSuccess: (result, vars) => {
      queryClient.invalidateQueries({ queryKey: ["ball-roll-challenges"] });
      setRespondingId(null);
      if (vars.action === "accept" && result.gameId) {
        setLocation(`/ball-roll?play=1&challengeId=${result.id}&gameId=${result.gameId}&difficulty=${result.difficulty}&seed=${result.seed}`);
      } else if (vars.action === "decline") toast("Challenge declined.");
    },
    onError: (error: Error) => { setRespondingId(null); toast.error(error.message || "Failed to respond to challenge"); },
  });
  const respondMazeMutation = useMutation({
    mutationFn: ({ id, action }: { id: number; action: "accept" | "decline" }) => customFetch<MazeChallengeDetail & { gameId?: number }>(`/api/maze-challenges/${id}/respond`, { method: "PATCH", data: { profileId, action } }),
    onSuccess: (result, vars) => {
      queryClient.invalidateQueries({ queryKey: ["maze-challenges"] });
      setRespondingId(null);
      if (vars.action === "accept" && result.gameId) {
        setLocation(`/maze?play=1&challengeId=${result.id}&gameId=${result.gameId}&difficulty=${result.difficulty}&seed=${result.seed}`);
      } else if (vars.action === "decline") toast("Challenge declined.");
    },
    onError: (error: Error) => { setRespondingId(null); toast.error(error.message || "Failed to respond to challenge"); },
  });

  const respondLightConnectMutation = useMutation({
    mutationFn: ({ id, action }: { id: number; action: "accept" | "decline" }) => customFetch<LightConnectChallengeDetail & { gameId?: number }>(`/api/light-connect-challenges/${id}/respond`, { method: "PATCH", data: { profileId, action } }),
    onSuccess: (result, vars) => {
      queryClient.invalidateQueries({ queryKey: ["light-connect-challenges"] });
      setRespondingId(null);
      if (vars.action === "accept" && result.gameId) {
        setLocation(`/light-connect?play=1&challengeId=${result.id}&gameId=${result.gameId}&difficulty=${result.difficulty}&seed=${result.seed}`);
      } else if (vars.action === "decline") toast("Challenge declined.");
    },
    onError: (error: Error) => { setRespondingId(null); toast.error(error.message || "Failed to respond to challenge"); },
  });

  const respondMathsOperatorMutation = useMutation({
    mutationFn: ({ id, action }: { id: number; action: "accept" | "decline" }) => customFetch<MathsOperatorChallengeDetail & { gameId?: number }>(`/api/maths-operator-challenges/${id}/respond`, { method: "PATCH", data: { profileId, action } }),
    onSuccess: (result, vars) => {
      queryClient.invalidateQueries({ queryKey: ["maths-operator-challenges"] });
      setRespondingId(null);
      if (vars.action === "accept" && result.gameId) {
        setLocation(`/maths-operator?play=1&challengeId=${result.id}&gameId=${result.gameId}&difficulty=${result.difficulty}&seed=${result.seed}`);
      } else if (vars.action === "decline") toast("Challenge declined.");
    },
    onError: (error: Error) => { setRespondingId(null); toast.error(error.message || "Failed to respond to challenge"); },
  });

  const respondAptitudeMutation = useMutation({
    mutationFn: ({ id, action }: { id: number; action: "accept" | "decline" }) => customFetch<AptitudeChallengeDetail & { gameId?: number }>(`/api/aptitude-challenges/${id}/respond`, { method: "PATCH", data: { profileId, action } }),
    onSuccess: (result, vars) => {
      queryClient.invalidateQueries({ queryKey: ["aptitude-challenges"] });
      setRespondingId(null);
      if (vars.action === "accept" && result.gameId) {
        setLocation(`/aptitude?play=1&challengeId=${result.id}&gameId=${result.gameId}&difficulty=${result.difficulty}&seed=${result.seed}`);
      } else if (vars.action === "decline") toast("Challenge declined.");
    },
    onError: (error: Error) => { setRespondingId(null); toast.error(error.message || "Failed to respond to challenge"); },
  });

  const respondBoxPushMutation = useMutation({
    mutationFn: ({ id, action }: { id: number; action: "accept" | "decline" }) => customFetch<BoxPushChallengeDetail & { gameId?: number }>(`/api/box-push-challenges/${id}/respond`, { method: "PATCH", data: { profileId, action } }),
    onSuccess: (result, vars) => {
      queryClient.invalidateQueries({ queryKey: ["box-push-challenges"] });
      setRespondingId(null);
      if (vars.action === "accept" && result.gameId) {
        setLocation(`/box-push?play=1&challengeId=${result.id}&gameId=${result.gameId}&difficulty=${result.difficulty}&seed=${result.seed}`);
      } else if (vars.action === "decline") toast("Challenge declined.");
    },
    onError: (error: Error) => { setRespondingId(null); toast.error(error.message || "Failed to respond to challenge"); },
  });

  const respondLiquidTubeMutation = useMutation({
    mutationFn: ({ id, action }: { id: number; action: "accept" | "decline" }) => customFetch<LiquidTubeChallengeDetail & { gameId?: number }>(`/api/liquid-tube-challenges/${id}/respond`, { method: "PATCH", data: { profileId, action } }),
    onSuccess: (result, vars) => {
      queryClient.invalidateQueries({ queryKey: ["liquid-tube-challenges"] });
      setRespondingId(null);
      if (vars.action === "accept" && result.gameId) {
        setLocation(`/liquid-tube?play=1&challengeId=${result.id}&gameId=${result.gameId}&difficulty=${result.difficulty}&seed=${result.seed}`);
      } else if (vars.action === "decline") toast("Challenge declined.");
    },
    onError: (error: Error) => { setRespondingId(null); toast.error(error.message || "Failed to respond to challenge"); },
  });

  const respondBallSortMutation = useMutation({
    mutationFn: ({ id, action }: { id: number; action: "accept" | "decline" }) => customFetch<BallSortChallengeDetail & { gameId?: number }>(`/api/ball-sort-challenges/${id}/respond`, { method: "PATCH", data: { profileId, action } }),
    onSuccess: (result, vars) => {
      queryClient.invalidateQueries({ queryKey: ["ball-sort-challenges"] });
      setRespondingId(null);
      if (vars.action === "accept" && result.gameId) {
        setLocation(`/ball-sort?play=1&challengeId=${result.id}&gameId=${result.gameId}&difficulty=${result.difficulty}&seed=${result.seed}`);
      } else if (vars.action === "decline") toast("Challenge declined.");
    },
    onError: (error: Error) => { setRespondingId(null); toast.error(error.message || "Failed to respond to challenge"); },
  });

  const respondNumberSumsMutation = useMutation({
    mutationFn: ({ id, action }: { id: number; action: "accept" | "decline" }) => customFetch<NumberSumsChallengeDetail & { gameId?: number }>(`/api/number-sums-challenges/${id}/respond`, { method: "PATCH", data: { profileId, action } }),
    onSuccess: (result, vars) => {
      queryClient.invalidateQueries({ queryKey: ["number-sums-challenges"] });
      setRespondingId(null);
      if (vars.action === "accept" && result.gameId) {
        setLocation(`/number-sums?play=1&challengeId=${result.id}&gameId=${result.gameId}&difficulty=${result.difficulty}&seed=${result.seed}`);
      } else if (vars.action === "decline") toast("Challenge declined.");
    },
    onError: (error: Error) => { setRespondingId(null); toast.error(error.message || "Failed to respond to challenge"); },
  });

  const respondNonogramMutation = useMutation({
    mutationFn: ({ id, action }: { id: number; action: "accept" | "decline" }) => customFetch<NonogramChallengeDetail & { gameId?: number }>(`/api/nonogram-challenges/${id}/respond`, { method: "PATCH", data: { profileId, action } }),
    onSuccess: (result, vars) => {
      queryClient.invalidateQueries({ queryKey: ["nonogram-challenges"] });
      setRespondingId(null);
      if (vars.action === "accept" && result.gameId) {
        setLocation(`/nonogram?play=1&challengeId=${result.id}&gameId=${result.gameId}&difficulty=${result.difficulty}&seed=${result.seed}`);
      } else if (vars.action === "decline") toast("Challenge declined.");
    },
    onError: (error: Error) => { setRespondingId(null); toast.error(error.message || "Failed to respond to challenge"); },
  });

  const respondFindNumberMutation = useMutation({
    mutationFn: ({ id, action }: { id: number; action: "accept" | "decline" }) => customFetch<FindNumberChallengeDetail & { gameId?: number }>(`/api/find-number-challenges/${id}/respond`, { method: "PATCH", data: { profileId, action } }),
    onSuccess: (result, vars) => {
      queryClient.invalidateQueries({ queryKey: ["find-number-challenges"] });
      setRespondingId(null);
      if (vars.action === "accept" && result.gameId) {
        setLocation(`/find-number?play=1&challengeId=${result.id}&gameId=${result.gameId}&difficulty=${result.difficulty}&seed=${result.seed}`);
      } else if (vars.action === "decline") toast("Challenge declined.");
    },
    onError: (error: Error) => { setRespondingId(null); toast.error(error.message || "Failed to respond to challenge"); },
  });

  const respondSolitaireMutation = useMutation({
    mutationFn: ({ id, action }: { id: number; action: "accept" | "decline" }) => customFetch<SolitaireChallengeDetail & { gameId?: number }>(`/api/solitaire-challenges/${id}/respond`, { method: "PATCH", data: { profileId, action } }),
    onSuccess: (result, vars) => {
      queryClient.invalidateQueries({ queryKey: ["solitaire-challenges"] });
      setRespondingId(null);
      if (vars.action === "accept" && result.gameId) {
        setLocation(`/solitaire?play=1&challengeId=${result.id}&gameId=${result.gameId}&difficulty=${result.difficulty}&seed=${result.seed}`);
      } else if (vars.action === "decline") toast("Challenge declined.");
    },
    onError: (error: Error) => { setRespondingId(null); toast.error(error.message || "Failed to respond to challenge"); },
  });

  const respondSpiderMutation = useMutation({
    mutationFn: ({ id, action }: { id: number; action: "accept" | "decline" }) => customFetch<SpiderChallengeDetail & { gameId?: number }>(`/api/spider-challenges/${id}/respond`, { method: "PATCH", data: { profileId, action } }),
    onSuccess: (result, vars) => {
      queryClient.invalidateQueries({ queryKey: ["spider-challenges"] });
      setRespondingId(null);
      if (vars.action === "accept" && result.gameId) {
        setLocation(`/spider?play=1&challengeId=${result.id}&gameId=${result.gameId}&difficulty=${result.difficulty}&seed=${result.seed}`);
      } else if (vars.action === "decline") toast("Challenge declined.");
    },
    onError: (error: Error) => { setRespondingId(null); toast.error(error.message || "Failed to respond to challenge"); },
  });

  const { data: pyramidChallenges, isLoading: pyramidLoading } = useQuery<PyramidChallengeDetail[]>({
      queryKey: ["pyramid-challenges", profileId],
      queryFn: () => customFetch<PyramidChallengeDetail[]>(`/api/pyramid-challenges/for/${profileId}`),
      enabled: Boolean(profileId),
      staleTime: 30_000,
    });

  const { data: tripeaksChallenges, isLoading: tripeaksLoading } = useQuery<TripeaksChallengeDetail[]>({
      queryKey: ["tripeaks-challenges", profileId],
      queryFn: () => customFetch<TripeaksChallengeDetail[]>(`/api/tripeaks-challenges/for/${profileId}`),
      enabled: Boolean(profileId),
      staleTime: 30_000,
    });

  const { data: crescentChallenges, isLoading: crescentLoading } = useQuery<CrescentChallengeDetail[]>({
      queryKey: ["crescent-challenges", profileId],
      queryFn: () => customFetch<CrescentChallengeDetail[]>(`/api/crescent-challenges/for/${profileId}`),
      enabled: Boolean(profileId),
      staleTime: 30_000,
    });

  const respondFreecellMutation = useMutation({
    mutationFn: ({ id, action }: { id: number; action: "accept" | "decline" }) => customFetch<FreecellChallengeDetail & { gameId?: number }>(`/api/freecell-challenges/${id}/respond`, { method: "PATCH", data: { profileId, action } }),
    onSuccess: (result, vars) => {
      queryClient.invalidateQueries({ queryKey: ["freecell-challenges"] });
      setRespondingId(null);
      if (vars.action === "accept" && result.gameId) {
        setLocation(`/freecell?play=1&challengeId=${result.id}&gameId=${result.gameId}&difficulty=${result.difficulty}&seed=${result.seed}`);
      } else if (vars.action === "decline") toast("Challenge declined.");
    },
    onError: (error: Error) => { setRespondingId(null); toast.error(error.message || "Failed to respond to challenge"); },
  });

  const respondPyramidMutation = useMutation({
    mutationFn: ({ id, action }: { id: number; action: "accept" | "decline" }) => customFetch<PyramidChallengeDetail & { gameId?: number }>(`/api/pyramid-challenges/${id}/respond`, { method: "PATCH", data: { profileId, action } }),
    onSuccess: (result, vars) => {
      queryClient.invalidateQueries({ queryKey: ["pyramid-challenges"] });
      setRespondingId(null);
      if (vars.action === "accept" && result.gameId) {
        setLocation(`/pyramid?play=1&challengeId=${result.id}&gameId=${result.gameId}&difficulty=${result.difficulty}&seed=${result.seed}`);
      } else if (vars.action === "decline") toast("Challenge declined.");
    },
    onError: (error: Error) => { setRespondingId(null); toast.error(error.message || "Failed to respond to challenge"); },
  });

  const respondTripeaksMutation = useMutation({
    mutationFn: ({ id, action }: { id: number; action: "accept" | "decline" }) => customFetch<TripeaksChallengeDetail & { gameId?: number }>(`/api/tripeaks-challenges/${id}/respond`, { method: "PATCH", data: { profileId, action } }),
    onSuccess: (result, vars) => {
      queryClient.invalidateQueries({ queryKey: ["tripeaks-challenges"] });
      setRespondingId(null);
      if (vars.action === "accept" && result.gameId) {
        setLocation(`/tripeaks?play=1&challengeId=${result.id}&gameId=${result.gameId}&difficulty=${result.difficulty}&seed=${result.seed}`);
      } else if (vars.action === "decline") toast("Challenge declined.");
    },
    onError: (error: Error) => { setRespondingId(null); toast.error(error.message || "Failed to respond to challenge"); },
  });

  const respondCrescentMutation = useMutation({
    mutationFn: ({ id, action }: { id: number; action: "accept" | "decline" }) => customFetch<CrescentChallengeDetail & { gameId?: number }>(`/api/crescent-challenges/${id}/respond`, { method: "PATCH", data: { profileId, action } }),
    onSuccess: (result, vars) => {
      queryClient.invalidateQueries({ queryKey: ["crescent-challenges"] });
      setRespondingId(null);
      if (vars.action === "accept" && result.gameId) {
        setLocation(`/crescent?play=1&challengeId=${result.id}&gameId=${result.gameId}&difficulty=${result.difficulty}&seed=${result.seed}`);
      } else if (vars.action === "decline") toast("Challenge declined.");
    },
    onError: (error: Error) => { setRespondingId(null); toast.error(error.message || "Failed to respond to challenge"); },
  });

  const respondColorLoopsMutation = useMutation({
    mutationFn: ({ id, action }: { id: number; action: "accept" | "decline" }) => customFetch<ColorLoopsChallengeDetail & { gameId?: number }>(`/api/color-loops-challenges/${id}/respond`, { method: "PATCH", data: { profileId, action } }),
    onSuccess: (result, vars) => {
      queryClient.invalidateQueries({ queryKey: ["color-loops-challenges"] });
      setRespondingId(null);
      if (vars.action === "accept" && result.gameId) {
        setLocation(`/color-loops?play=1&challengeId=${result.id}&gameId=${result.gameId}&difficulty=${result.difficulty}&seed=${result.seed}`);
      } else if (vars.action === "decline") toast("Challenge declined.");
    },
    onError: (error: Error) => { setRespondingId(null); toast.error(error.message || "Failed to respond to challenge"); },
  });

  const respondColorFillMutation = useMutation({
    mutationFn: ({ id, action }: { id: number; action: "accept" | "decline" }) => customFetch<ColorFillChallengeDetail & { gameId?: number }>(`/api/color-fill-challenges/${id}/respond`, { method: "PATCH", data: { profileId, action } }),
    onSuccess: (result, vars) => {
      queryClient.invalidateQueries({ queryKey: ["color-fill-challenges"] });
      setRespondingId(null);
      if (vars.action === "accept" && result.gameId) {
        setLocation(`/color-fill?play=1&challengeId=${result.id}&gameId=${result.gameId}&difficulty=${result.difficulty}&seed=${result.seed}`);
      } else if (vars.action === "decline") toast("Challenge declined.");
    },
    onError: (error: Error) => { setRespondingId(null); toast.error(error.message || "Failed to respond to challenge"); },
  });

  const respondColorBallsMutation = useMutation({
    mutationFn: ({ id, action }: { id: number; action: "accept" | "decline" }) => customFetch<ColorBallsChallengeDetail & { gameId?: number }>(`/api/color-balls-challenges/${id}/respond`, { method: "PATCH", data: { profileId, action } }),
    onSuccess: (result, vars) => {
      queryClient.invalidateQueries({ queryKey: ["color-balls-challenges"] });
      setRespondingId(null);
      if (vars.action === "accept" && result.gameId) {
        setLocation(`/color-balls?play=1&challengeId=${result.id}&gameId=${result.gameId}&difficulty=${result.difficulty}&seed=${result.seed}`);
      } else if (vars.action === "decline") toast("Challenge declined.");
    },
    onError: (error: Error) => { setRespondingId(null); toast.error(error.message || "Failed to respond to challenge"); },
  });

  const respondTensMutation = useMutation({
    mutationFn: ({ id, action }: { id: number; action: "accept" | "decline" }) => customFetch<TensChallengeDetail & { gameId?: number }>(`/api/tens-challenges/${id}/respond`, { method: "PATCH", data: { profileId, action } }),
    onSuccess: (result, vars) => {
      queryClient.invalidateQueries({ queryKey: ["tens-challenges"] });
      setRespondingId(null);
      if (vars.action === "accept" && result.gameId) {
        setLocation(`/tens?play=1&challengeId=${result.id}&gameId=${result.gameId}&difficulty=${result.difficulty}&seed=${result.seed}`);
      } else if (vars.action === "decline") toast("Challenge declined.");
    },
    onError: (error: Error) => { setRespondingId(null); toast.error(error.message || "Failed to respond to challenge"); },
  });

  const respondCrosswordMutation = useMutation({
    mutationFn: ({ id, action }: { id: number; action: "accept" | "decline" }) => customFetch<CrosswordChallengeDetail & { gameId?: number }>(`/api/crossword-challenges/${id}/respond`, { method: "PATCH", data: { profileId, action } }),
    onSuccess: (result, vars) => {
      queryClient.invalidateQueries({ queryKey: ["crossword-challenges"] });
      setRespondingId(null);
      if (vars.action === "accept" && result.gameId) {
        setLocation(`/crossword?play=1&challengeId=${result.id}&gameId=${result.gameId}&difficulty=${result.difficulty}&seed=${result.seed}`);
      } else if (vars.action === "decline") toast("Challenge declined.");
    },
    onError: (error: Error) => { setRespondingId(null); toast.error(error.message || "Failed to respond to challenge"); },
  });

  const respondNumberSearchMutation = useMutation({
    mutationFn: ({ id, action }: { id: number; action: "accept" | "decline" }) => customFetch<NumberSearchChallengeDetail & { gameId?: number }>(`/api/number-search-challenges/${id}/respond`, { method: "PATCH", data: { profileId, action } }),
    onSuccess: (result, vars) => {
      queryClient.invalidateQueries({ queryKey: ["number-search-challenges"] });
      setRespondingId(null);
      if (vars.action === "accept" && result.gameId) {
        setLocation(`/number-search?play=1&challengeId=${result.id}&gameId=${result.gameId}&difficulty=${result.difficulty}&seed=${result.seed}`);
      } else if (vars.action === "decline") toast("Challenge declined.");
    },
    onError: (error: Error) => { setRespondingId(null); toast.error(error.message || "Failed to respond to challenge"); },
  });

  const respondShikakuMutation = useMutation({
    mutationFn: ({ id, action }: { id: number; action: "accept" | "decline" }) => customFetch<ShikakuChallengeDetail & { gameId?: number }>(`/api/shikaku-challenges/${id}/respond`, { method: "PATCH", data: { profileId, action } }),
    onSuccess: (result, vars) => {
      queryClient.invalidateQueries({ queryKey: ["shikaku-challenges"] });
      setRespondingId(null);
      if (vars.action === "accept" && result.gameId) {
        setLocation(`/shikaku?play=1&challengeId=${result.id}&gameId=${result.gameId}&difficulty=${result.difficulty}&seed=${result.seed}`);
      } else if (vars.action === "decline") toast("Challenge declined.");
    },
    onError: (error: Error) => { setRespondingId(null); toast.error(error.message || "Failed to respond to challenge"); },
  });

  const respondRingSortMutation = useMutation({
    mutationFn: ({ id, action }: { id: number; action: "accept" | "decline" }) => customFetch<RingSortChallengeDetail & { gameId?: number }>(`/api/ring-sort-challenges/${id}/respond`, { method: "PATCH", data: { profileId, action } }),
    onSuccess: (result, vars) => {
      queryClient.invalidateQueries({ queryKey: ["ring-sort-challenges"] });
      setRespondingId(null);
      if (vars.action === "accept" && result.gameId) {
        setLocation(`/ring-sort?play=1&challengeId=${result.id}&gameId=${result.gameId}&difficulty=${result.difficulty}&seed=${result.seed}`);
      } else if (vars.action === "decline") toast("Challenge declined.");
    },
    onError: (error: Error) => { setRespondingId(null); toast.error(error.message || "Failed to respond to challenge"); },
  });

  const respondBoltSortMutation = useMutation({
    mutationFn: ({ id, action }: { id: number; action: "accept" | "decline" }) => customFetch<BoltSortChallengeDetail & { gameId?: number }>(`/api/bolt-sort-challenges/${id}/respond`, { method: "PATCH", data: { profileId, action } }),
    onSuccess: (result, vars) => {
      queryClient.invalidateQueries({ queryKey: ["bolt-sort-challenges"] });
      setRespondingId(null);
      if (vars.action === "accept" && result.gameId) {
        setLocation(`/bolt-sort?play=1&challengeId=${result.id}&gameId=${result.gameId}&difficulty=${result.difficulty}&seed=${result.seed}`);
      } else if (vars.action === "decline") toast("Challenge declined.");
    },
    onError: (error: Error) => { setRespondingId(null); toast.error(error.message || "Failed to respond to challenge"); },
  });

  const respondTrafficJamMutation = useMutation({
    mutationFn: ({ id, action }: { id: number; action: "accept" | "decline" }) => customFetch<TrafficJamChallengeDetail & { gameId?: number }>(`/api/traffic-jam-challenges/${id}/respond`, { method: "PATCH", data: { profileId, action } }),
    onSuccess: (result, vars) => {
      queryClient.invalidateQueries({ queryKey: ["traffic-jam-challenges"] });
      setRespondingId(null);
      if (vars.action === "accept" && result.gameId) {
        setLocation(`/traffic-jam?play=1&challengeId=${result.id}&gameId=${result.gameId}&difficulty=${result.difficulty}&seed=${result.seed}`);
      } else if (vars.action === "decline") toast("Challenge declined.");
    },
    onError: (error: Error) => { setRespondingId(null); toast.error(error.message || "Failed to respond to challenge"); },
  });

  const respondParkingLotMutation = useMutation({
    mutationFn: ({ id, action }: { id: number; action: "accept" | "decline" }) => customFetch<ParkingLotChallengeDetail & { gameId?: number }>(`/api/parking-lot-challenges/${id}/respond`, { method: "PATCH", data: { profileId, action } }),
    onSuccess: (result, vars) => {
      queryClient.invalidateQueries({ queryKey: ["parking-lot-challenges"] });
      setRespondingId(null);
      if (vars.action === "accept" && result.gameId) {
        setLocation(`/parking-lot?play=1&challengeId=${result.id}&gameId=${result.gameId}&difficulty=${result.difficulty}&seed=${result.seed}`);
      } else if (vars.action === "decline") toast("Challenge declined.");
    },
    onError: (error: Error) => { setRespondingId(null); toast.error(error.message || "Failed to respond to challenge"); },
  });

  const respondAnimalEscapeMutation = useMutation({
    mutationFn: ({ id, action }: { id: number; action: "accept" | "decline" }) => customFetch<AnimalEscapeChallengeDetail & { gameId?: number }>(`/api/animal-escape-challenges/${id}/respond`, { method: "PATCH", data: { profileId, action } }),
    onSuccess: (result, vars) => {
      queryClient.invalidateQueries({ queryKey: ["animal-escape-challenges"] });
      setRespondingId(null);
      if (vars.action === "accept" && result.gameId) {
        setLocation(`/animal-escape?play=1&challengeId=${result.id}&gameId=${result.gameId}&difficulty=${result.difficulty}&seed=${result.seed}`);
      } else if (vars.action === "decline") toast("Challenge declined.");
    },
    onError: (error: Error) => { setRespondingId(null); toast.error(error.message || "Failed to respond to challenge"); },
  });

  const respondMahjongMutation = useMutation({
    mutationFn: ({ id, action }: { id: number; action: "accept" | "decline" }) => customFetch<MahjongChallengeDetail & { gameId?: number }>(`/api/mahjong-challenges/${id}/respond`, { method: "PATCH", data: { profileId, action } }),
    onSuccess: (result, vars) => {
      queryClient.invalidateQueries({ queryKey: ["mahjong-challenges"] });
      setRespondingId(null);
      if (vars.action === "accept" && result.gameId) {
        setLocation(`/mahjong?play=1&challengeId=${result.id}&gameId=${result.gameId}&level=${result.level}&seed=${result.seed}`);
      } else if (vars.action === "decline") toast("Challenge declined.");
    },
    onError: (error: Error) => { setRespondingId(null); toast.error(error.message || "Failed to respond to challenge"); },
  });

  const respondOddImageMutation = useMutation({
    mutationFn: ({ id, action }: { id: number; action: "accept" | "decline" }) => customFetch<OddImageChallengeDetail & { gameId?: number }>(`/api/odd-image-challenges/${id}/respond`, { method: "PATCH", data: { profileId, action } }),
    onSuccess: (result, vars) => {
      queryClient.invalidateQueries({ queryKey: ["odd-image-challenges"] });
      setRespondingId(null);
      if (vars.action === "accept" && result.gameId) {
        setLocation(`/odd-images?play=1&challengeId=${result.id}&gameId=${result.gameId}&level=${result.level}&theme=${encodeURIComponent(result.theme)}&seed=${result.seed}`);
      } else if (vars.action === "decline") toast("Challenge declined.");
    },
    onError: (error: Error) => { setRespondingId(null); toast.error(error.message || "Failed to respond to challenge"); },
  });

  const respondMemoryOrderMutation = useMutation({
    mutationFn: ({ id, action }: { id: number; action: "accept" | "decline" }) => customFetch<MemoryOrderChallengeDetail & { gameId?: number }>(`/api/memory-order-challenges/${id}/respond`, { method: "PATCH", data: { profileId, action } }),
    onSuccess: (result, vars) => {
      queryClient.invalidateQueries({ queryKey: ["memory-order-challenges"] });
      setRespondingId(null);
      if (vars.action === "accept" && result.gameId) {
        setLocation(`/memory-order?play=1&challengeId=${result.id}&gameId=${result.gameId}&level=${result.level}&theme=${encodeURIComponent(result.theme)}&seed=${result.seed}`);
      } else if (vars.action === "decline") toast("Challenge declined.");
    },
    onError: (error: Error) => { setRespondingId(null); toast.error(error.message || "Failed to respond to challenge"); },
  });

  const respondRubiksMutation = useMutation({
    mutationFn: ({ id, action }: { id: number; action: "accept" | "decline" }) => customFetch<RubiksChallengeDetail & { gameId?: number }>(`/api/rubiks-challenges/${id}/respond`, { method: "PATCH", data: { profileId, action } }),
    onSuccess: (result, vars) => {
      queryClient.invalidateQueries({ queryKey: ["rubiks-challenges"] });
      setRespondingId(null);
      if (vars.action === "accept") {
        setLocation(`/rubiks?challengeId=${result.id}`);
      } else if (vars.action === "decline") toast("Challenge declined.");
    },
    onError: (error: Error) => { setRespondingId(null); toast.error(error.message || "Failed to respond to challenge"); },
  });

  const respondQuizMutation = useMutation({
    mutationFn: ({ id, action }: { id: number; action: "accept" | "decline" }) => customFetch<QuizChallengeDetail & { gameId?: number }>(`/api/quiz-challenges/${id}/respond`, { method: "PATCH", data: { profileId, action } }),
    onSuccess: (result, vars) => {
      queryClient.invalidateQueries({ queryKey: ["quiz-challenges"] });
      setRespondingId(null);
      if (vars.action === "accept" && result.gameId) {
        setLocation(`/quiz/${result.subject}?play=1&challengeId=${result.id}&gameId=${result.gameId}&level=${result.level}&seed=${result.seed}`);
      } else if (vars.action === "decline") toast("Challenge declined.");
    },
    onError: (error: Error) => { setRespondingId(null); toast.error(error.message || "Failed to respond to challenge"); },
  });

  // ── Handlers ──────────────────────────────────────────────────────────────────

  const handleAccept = useCallback(
    (id: number) => {
      setRespondingId(id);
      respondMutation.mutate({ id, action: "accept" });
    },
    [respondMutation],
  );

  const handleDecline = useCallback(
    (id: number) => {
      setRespondingId(id);
      respondMutation.mutate({ id, action: "decline" });
    },
    [respondMutation],
  );

  const handlePlay = useCallback(
    (gameId: number) => {
      setLocation(`/game/${gameId}`);
    },
    [setLocation],
  );

  const handleDuelAccept = useCallback(
    (id: number) => {
      setRespondingId(id);
      respondDuelMutation.mutate({ id, action: "accept" });
    },
    [respondDuelMutation],
  );

  const handleDuelDecline = useCallback(
    (id: number) => {
      setRespondingId(id);
      respondDuelMutation.mutate({ id, action: "decline" });
    },
    [respondDuelMutation],
  );

  const handleDuelPlay = useCallback(
    (duel: MemoryDuelDetail) => {
      const myGameId =
        duel.challengerId === profileId
          ? duel.challengerGameId
          : duel.challengedGameId;
      if (myGameId) {
        setLocation(`/memory?duelGameId=${myGameId}&gridSize=${duel.gridSize}`);
      }
    },
    [setLocation, profileId],
  );

  const handleJigsawAccept = useCallback(
    (id: number) => {
      setRespondingId(id);
      respondJigsawMutation.mutate({ id, action: "accept" });
    },
    [respondJigsawMutation],
  );

  const handleJigsawDecline = useCallback(
    (id: number) => {
      setRespondingId(id);
      respondJigsawMutation.mutate({ id, action: "decline" });
    },
    [respondJigsawMutation],
  );

  const handleJigsawPlay = useCallback(
    (challenge: JigsawChallengeDetail) => {
      const myGameId =
        challenge.challengerId === profileId
          ? challenge.challengerGameId
          : challenge.challengedGameId;
      if (myGameId) {
        setLocation(`/jigsaw?gridSize=${challenge.gridSize}&level=${challenge.level}&imageKey=${challenge.imageKey}&gameId=${myGameId}&challengeId=${challenge.id}&shareToken=${challenge.shareToken}`);
      }
    },
    [setLocation, profileId],
  );

  const handleWordSearchAccept = useCallback((id: number) => { setRespondingId(id); respondWordSearchMutation.mutate({ id, action: "accept" }); }, [respondWordSearchMutation]);
  const handleWordSearchDecline = useCallback((id: number) => { setRespondingId(id); respondWordSearchMutation.mutate({ id, action: "decline" }); }, [respondWordSearchMutation]);
  const handleWordSearchPlay = useCallback((challenge: WordSearchChallengeDetail) => {
    const gameId = challenge.challengerId === profileId ? challenge.challengerGameId : challenge.challengedGameId;
    if (gameId) setLocation(`/word-search?start=1&gameId=${gameId}&challengeId=${challenge.id}&difficulty=${challenge.difficulty}&theme=${encodeURIComponent(challenge.theme)}&seed=${challenge.seed}`);
  }, [profileId, setLocation]);

  const handleMinesweeperAccept = useCallback((id: number) => { setRespondingId(id); respondMinesweeperMutation.mutate({ id, action: "accept" }); }, [respondMinesweeperMutation]);
  const handleMinesweeperDecline = useCallback((id: number) => { setRespondingId(id); respondMinesweeperMutation.mutate({ id, action: "decline" }); }, [respondMinesweeperMutation]);
  const handleMinesweeperPlay = useCallback((challenge: MinesweeperChallengeDetail) => {
    const gameId = challenge.challengerId === profileId ? challenge.challengerGameId : challenge.challengedGameId;
    if (gameId) setLocation(`/minesweeper?start=1&gameId=${gameId}&challengeId=${challenge.id}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
  }, [profileId, setLocation]);

  const handleMinesweeperRematch = useCallback((challenge: MinesweeperChallengeDetail) => {
    const isChallenger = challenge.challengerId === profileId;
    const opponentId = isChallenger ? challenge.challengedId : challenge.challengerId;
    if (!opponentId) {
      toast.error("This challenge no longer has an opponent.");
      return;
    }
    setRematchData({
      opponent: {
        id: opponentId,
        username: isChallenger ? challenge.challengedUsername : challenge.challengerUsername,
        avatar: isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar,
        gems: 0,
      },
      gameType: "minesweeper",
      minesweeperDifficulty: challenge.difficulty,
    });
    setShowNew(true);
  }, [profileId]);

  const handleBallRollAccept = useCallback((id: number) => { setRespondingId(id); respondBallRollMutation.mutate({ id, action: "accept" }); }, [respondBallRollMutation]);
  const handleBallRollDecline = useCallback((id: number) => { setRespondingId(id); respondBallRollMutation.mutate({ id, action: "decline" }); }, [respondBallRollMutation]);
  const handleBallRollPlay = useCallback((challenge: BallRollChallengeDetail) => {
    const gameId = challenge.challengerId === profileId ? challenge.challengerGameId : challenge.challengedGameId;
    if (gameId) setLocation(`/ball-roll?play=1&challengeId=${challenge.id}&gameId=${gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
  }, [profileId, setLocation]);
  const handleBallRollRematch = useCallback((challenge: BallRollChallengeDetail) => {
    const isChallenger = challenge.challengerId === profileId;
    const opponentId = isChallenger ? challenge.challengedId : challenge.challengerId;
    if (!opponentId) {
      toast.error("This challenge no longer has an opponent.");
      return;
    }
    setRematchData({
      opponent: {
        id: opponentId,
        username: isChallenger ? challenge.challengedUsername : challenge.challengerUsername,
        avatar: isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar,
        gems: 0,
      },
      gameType: "ball-roll",
      ballRollDifficulty: challenge.difficulty,
    });
    setShowNew(true);
  }, [profileId]);

  const handleMazeAccept = useCallback((id: number) => { setRespondingId(id); respondMazeMutation.mutate({ id, action: "accept" }); }, [respondMazeMutation]);
  const handleMazeDecline = useCallback((id: number) => { setRespondingId(id); respondMazeMutation.mutate({ id, action: "decline" }); }, [respondMazeMutation]);
  const handleMazePlay = useCallback((challenge: MazeChallengeDetail) => {
    const gameId = challenge.challengerId === profileId ? challenge.challengerGameId : challenge.challengedGameId;
    if (gameId) setLocation(`/maze?play=1&challengeId=${challenge.id}&gameId=${gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
  }, [profileId, setLocation]);
  const handleMazeRematch = useCallback((challenge: MazeChallengeDetail) => {
    const isChallenger = challenge.challengerId === profileId;
    const opponentId = isChallenger ? challenge.challengedId : challenge.challengerId;
    if (!opponentId) {
      toast.error("This challenge no longer has an opponent.");
      return;
    }
    setRematchData({
      opponent: {
        id: opponentId,
        username: isChallenger ? challenge.challengedUsername : challenge.challengerUsername,
        avatar: isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar,
        gems: 0,
      },
      gameType: "maze",
      mazeDifficulty: challenge.difficulty,
    });
    setShowNew(true);
  }, [profileId]);

  const handleSlidePuzzleAccept = useCallback((id: number) => { setRespondingId(id); respondSlidePuzzleMutation.mutate({ id, action: "accept" }); }, [respondSlidePuzzleMutation]);
  const handleSlidePuzzleDecline = useCallback((id: number) => { setRespondingId(id); respondSlidePuzzleMutation.mutate({ id, action: "decline" }); }, [respondSlidePuzzleMutation]);
  const handleSlidePuzzlePlay = useCallback((challenge: SlidePuzzleChallengeDetail) => {
    const gameId = challenge.challengerId === profileId ? challenge.challengerGameId : challenge.challengedGameId;
    if (gameId) {
      const theme = challenge.themeId ? `&theme=${encodeURIComponent(challenge.themeId)}` : "";
      setLocation(`/slide-puzzle?play=1&challengeId=${challenge.id}&gameId=${gameId}&difficulty=${challenge.difficulty}&style=${challenge.tileStyle}${theme}&seed=${challenge.seed}`);
    }
  }, [profileId, setLocation]);

  const handleSlidePuzzleRematch = useCallback((challenge: SlidePuzzleChallengeDetail) => {
    const isChallenger = challenge.challengerId === profileId;
    const opponentId = isChallenger ? challenge.challengedId : challenge.challengerId;
    if (!opponentId) {
      toast.error("This challenge no longer has an opponent.");
      return;
    }
    setRematchData({
      opponent: {
        id: opponentId,
        username: isChallenger ? challenge.challengedUsername : challenge.challengerUsername,
        avatar: isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar,
        gems: 0,
      },
      gameType: "slide-puzzle",
      slidePuzzleDifficulty: challenge.difficulty,
      slidePuzzleTileStyle: challenge.tileStyle,
      slidePuzzleThemeId: challenge.themeId,
    });
    setShowNew(true);
  }, [profileId]);

  const handleGame2048Accept = useCallback((id: number) => { setRespondingId(id); respondGame2048Mutation.mutate({ id, action: "accept" }); }, [respondGame2048Mutation]);
  const handleGame2048Decline = useCallback((id: number) => { setRespondingId(id); respondGame2048Mutation.mutate({ id, action: "decline" }); }, [respondGame2048Mutation]);
  const handleGame2048Play = useCallback((challenge: Game2048ChallengeDetail) => {
    const gameId = challenge.challengerId === profileId ? challenge.challengerGameId : challenge.challengedGameId;
    if (gameId) setLocation(`/game-2048?play=1&challengeId=${challenge.id}&gameId=${gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
  }, [profileId, setLocation]);

  const handleGame2048Rematch = useCallback((challenge: Game2048ChallengeDetail) => {
    const isChallenger = challenge.challengerId === profileId;
    const opponentId = isChallenger ? challenge.challengedId : challenge.challengerId;
    if (!opponentId) {
      toast.error("This challenge no longer has an opponent.");
      return;
    }
    setRematchData({
      opponent: {
        id: opponentId,
        username: isChallenger ? challenge.challengedUsername : challenge.challengerUsername,
        avatar: isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar,
        gems: 0,
      },
      gameType: "game-2048",
      game2048Difficulty: challenge.difficulty,
    });
    setShowNew(true);
  }, [profileId]);

  const handleJumbleAccept = useCallback((id: number) => { setRespondingId(id); respondJumbleMutation.mutate({ id, action: "accept" }); }, [respondJumbleMutation]);
  const handleJumbleDecline = useCallback((id: number) => { setRespondingId(id); respondJumbleMutation.mutate({ id, action: "decline" }); }, [respondJumbleMutation]);
  const handleJumblePlay = useCallback((challenge: JumbleChallengeDetail) => {
    const gameId = challenge.challengerId === profileId ? challenge.challengerGameId : challenge.challengedGameId;
    if (gameId) setLocation(`/jumble?play=1&challengeId=${challenge.id}&gameId=${gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
  }, [profileId, setLocation]);

  const handleJumbleRematch = useCallback((challenge: JumbleChallengeDetail) => {
    const isChallenger = challenge.challengerId === profileId;
    const opponentId = isChallenger ? challenge.challengedId : challenge.challengerId;
    if (!opponentId) {
      toast.error("This challenge no longer has an opponent.");
      return;
    }
    setRematchData({
      opponent: {
        id: opponentId,
        username: isChallenger ? challenge.challengedUsername : challenge.challengerUsername,
        avatar: isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar,
        gems: 0,
      },
      gameType: "jumble",
      jumbleDifficulty: challenge.difficulty,
    });
    setShowNew(true);
  }, [profileId]);

  const handleSnakeAccept = useCallback((id: number) => { setRespondingId(id); respondSnakeMutation.mutate({ id, action: "accept" }); }, [respondSnakeMutation]);
  const handleSnakeDecline = useCallback((id: number) => { setRespondingId(id); respondSnakeMutation.mutate({ id, action: "decline" }); }, [respondSnakeMutation]);
  const handleSnakePlay = useCallback((challenge: SnakeChallengeDetail) => {
    const gameId = challenge.challengerId === profileId ? challenge.challengerGameId : challenge.challengedGameId;
    if (gameId) setLocation(`/snake?play=1&challengeId=${challenge.id}&gameId=${gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
  }, [profileId, setLocation]);

  const handleSnakeRematch = useCallback((challenge: SnakeChallengeDetail) => {
    const isChallenger = challenge.challengerId === profileId;
    const opponentId = isChallenger ? challenge.challengedId : challenge.challengerId;
    if (!opponentId) {
      toast.error("This challenge no longer has an opponent.");
      return;
    }
    setRematchData({
      opponent: {
        id: opponentId,
        username: isChallenger ? challenge.challengedUsername : challenge.challengerUsername,
        avatar: isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar,
        gems: 0,
      },
      gameType: "snake",
      snakeDifficulty: challenge.difficulty,
    });
    setShowNew(true);
  }, [profileId]);

  const handlePipeConnectAccept = useCallback((id: number) => { setRespondingId(id); respondPipeConnectMutation.mutate({ id, action: "accept" }); }, [respondPipeConnectMutation]);
  const handlePipeConnectDecline = useCallback((id: number) => { setRespondingId(id); respondPipeConnectMutation.mutate({ id, action: "decline" }); }, [respondPipeConnectMutation]);
  const handlePipeConnectPlay = useCallback((challenge: PipeConnectChallengeDetail) => {
    const gameId = challenge.challengerId === profileId ? challenge.challengerGameId : challenge.challengedGameId;
    if (gameId) setLocation(`/pipe-connect?play=1&challengeId=${challenge.id}&gameId=${gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
  }, [profileId, setLocation]);

  const handlePipeConnectRematch = useCallback((challenge: PipeConnectChallengeDetail) => {
    const isChallenger = challenge.challengerId === profileId;
    const opponentId = isChallenger ? challenge.challengedId : challenge.challengerId;
    if (!opponentId) {
      toast.error("This challenge no longer has an opponent.");
      return;
    }
    setRematchData({
      opponent: {
        id: opponentId,
        username: isChallenger ? challenge.challengedUsername : challenge.challengerUsername,
        avatar: isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar,
        gems: 0,
      },
      gameType: "pipe-connect",
      pipeConnectDifficulty: challenge.difficulty,
    });
    setShowNew(true);
  }, [profileId]);

  const handleLightConnectAccept = useCallback((id: number) => { setRespondingId(id); respondLightConnectMutation.mutate({ id, action: "accept" }); }, [respondLightConnectMutation]);
  const handleLightConnectDecline = useCallback((id: number) => { setRespondingId(id); respondLightConnectMutation.mutate({ id, action: "decline" }); }, [respondLightConnectMutation]);
  const handleLightConnectPlay = useCallback((challenge: LightConnectChallengeDetail) => {
    const gameId = challenge.challengerId === profileId ? challenge.challengerGameId : challenge.challengedGameId;
    if (gameId) setLocation(`/light-connect?play=1&challengeId=${challenge.id}&gameId=${gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
  }, [profileId, setLocation]);

  const handleLightConnectRematch = useCallback((challenge: LightConnectChallengeDetail) => {
    const isChallenger = challenge.challengerId === profileId;
    const opponentId = isChallenger ? challenge.challengedId : challenge.challengerId;
    if (!opponentId) {
      toast.error("This challenge no longer has an opponent.");
      return;
    }
    setRematchData({
      opponent: {
        id: opponentId,
        username: isChallenger ? challenge.challengedUsername : challenge.challengerUsername,
        avatar: isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar,
        gems: 0,
      },
      gameType: "light-connect",
      lightConnectDifficulty: challenge.difficulty,
    });
    setShowNew(true);
  }, [profileId]);

  const handleMathsOperatorAccept = useCallback((id: number) => { setRespondingId(id); respondMathsOperatorMutation.mutate({ id, action: "accept" }); }, [respondMathsOperatorMutation]);
  const handleMathsOperatorDecline = useCallback((id: number) => { setRespondingId(id); respondMathsOperatorMutation.mutate({ id, action: "decline" }); }, [respondMathsOperatorMutation]);
  const handleMathsOperatorPlay = useCallback((challenge: MathsOperatorChallengeDetail) => {
    const gameId = challenge.challengerId === profileId ? challenge.challengerGameId : challenge.challengedGameId;
    if (gameId) setLocation(`/maths-operator?play=1&challengeId=${challenge.id}&gameId=${gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
  }, [profileId, setLocation]);

  const handleMathsOperatorRematch = useCallback((challenge: MathsOperatorChallengeDetail) => {
    const isChallenger = challenge.challengerId === profileId;
    const opponentId = isChallenger ? challenge.challengedId : challenge.challengerId;
    if (!opponentId) {
      toast.error("This challenge no longer has an opponent.");
      return;
    }
    setRematchData({
      opponent: {
        id: opponentId,
        username: isChallenger ? challenge.challengedUsername : challenge.challengerUsername,
        avatar: isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar,
        gems: 0,
      },
      gameType: "maths-operator",
      mathsOperatorDifficulty: challenge.difficulty,
    });
    setShowNew(true);
  }, [profileId]);

  const handleAptitudeAccept = useCallback((id: number) => { setRespondingId(id); respondAptitudeMutation.mutate({ id, action: "accept" }); }, [respondAptitudeMutation]);
  const handleAptitudeDecline = useCallback((id: number) => { setRespondingId(id); respondAptitudeMutation.mutate({ id, action: "decline" }); }, [respondAptitudeMutation]);
  const handleAptitudePlay = useCallback((challenge: AptitudeChallengeDetail) => {
    const gameId = challenge.challengerId === profileId ? challenge.challengerGameId : challenge.challengedGameId;
    if (gameId) setLocation(`/aptitude?play=1&challengeId=${challenge.id}&gameId=${gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
  }, [profileId, setLocation]);

  const handleAptitudeRematch = useCallback((challenge: AptitudeChallengeDetail) => {
    const isChallenger = challenge.challengerId === profileId;
    const opponentId = isChallenger ? challenge.challengedId : challenge.challengerId;
    if (!opponentId) {
      toast.error("This challenge no longer has an opponent.");
      return;
    }
    setRematchData({
      opponent: {
        id: opponentId,
        username: isChallenger ? challenge.challengedUsername : challenge.challengerUsername,
        avatar: isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar,
        gems: 0,
      },
      gameType: "aptitude",
      aptitudeDifficulty: challenge.difficulty,
    });
    setShowNew(true);
  }, [profileId]);

  const handleBoxPushAccept = useCallback((id: number) => { setRespondingId(id); respondBoxPushMutation.mutate({ id, action: "accept" }); }, [respondBoxPushMutation]);
  const handleBoxPushDecline = useCallback((id: number) => { setRespondingId(id); respondBoxPushMutation.mutate({ id, action: "decline" }); }, [respondBoxPushMutation]);
  const handleBoxPushPlay = useCallback((challenge: BoxPushChallengeDetail) => {
    const gameId = challenge.challengerId === profileId ? challenge.challengerGameId : challenge.challengedGameId;
    if (gameId) setLocation(`/box-push?play=1&challengeId=${challenge.id}&gameId=${gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
  }, [profileId, setLocation]);

  const handleBoxPushRematch = useCallback((challenge: BoxPushChallengeDetail) => {
    const isChallenger = challenge.challengerId === profileId;
    const opponentId = isChallenger ? challenge.challengedId : challenge.challengerId;
    if (!opponentId) {
      toast.error("This challenge no longer has an opponent.");
      return;
    }
    setRematchData({
      opponent: {
        id: opponentId,
        username: isChallenger ? challenge.challengedUsername : challenge.challengerUsername,
        avatar: isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar,
        gems: 0,
      },
      gameType: "box-push",
      boxPushDifficulty: challenge.difficulty,
    });
    setShowNew(true);
  }, [profileId]);

  const handleLiquidTubeAccept = useCallback((id: number) => { setRespondingId(id); respondLiquidTubeMutation.mutate({ id, action: "accept" }); }, [respondLiquidTubeMutation]);
  const handleLiquidTubeDecline = useCallback((id: number) => { setRespondingId(id); respondLiquidTubeMutation.mutate({ id, action: "decline" }); }, [respondLiquidTubeMutation]);
  const handleLiquidTubePlay = useCallback((challenge: LiquidTubeChallengeDetail) => {
    const gameId = challenge.challengerId === profileId ? challenge.challengerGameId : challenge.challengedGameId;
    if (gameId) setLocation(`/liquid-tube?play=1&challengeId=${challenge.id}&gameId=${gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
  }, [profileId, setLocation]);

  const handleLiquidTubeRematch = useCallback((challenge: LiquidTubeChallengeDetail) => {
    const isChallenger = challenge.challengerId === profileId;
    const opponentId = isChallenger ? challenge.challengedId : challenge.challengerId;
    if (!opponentId) {
      toast.error("This challenge no longer has an opponent.");
      return;
    }
    setRematchData({
      opponent: {
        id: opponentId,
        username: isChallenger ? challenge.challengedUsername : challenge.challengerUsername,
        avatar: isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar,
        gems: 0,
      },
      gameType: "liquid-tube",
      liquidTubeDifficulty: challenge.difficulty,
    });
    setShowNew(true);
  }, [profileId]);

  const handleBallSortAccept = useCallback((id: number) => { setRespondingId(id); respondBallSortMutation.mutate({ id, action: "accept" }); }, [respondBallSortMutation]);
  const handleBallSortDecline = useCallback((id: number) => { setRespondingId(id); respondBallSortMutation.mutate({ id, action: "decline" }); }, [respondBallSortMutation]);
  const handleBallSortPlay = useCallback((challenge: BallSortChallengeDetail) => {
    const gameId = challenge.challengerId === profileId ? challenge.challengerGameId : challenge.challengedGameId;
    if (gameId) setLocation(`/ball-sort?play=1&challengeId=${challenge.id}&gameId=${gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
  }, [profileId, setLocation]);

  const handleBallSortRematch = useCallback((challenge: BallSortChallengeDetail) => {
    const isChallenger = challenge.challengerId === profileId;
    const opponentId = isChallenger ? challenge.challengedId : challenge.challengerId;
    if (!opponentId) {
      toast.error("This challenge no longer has an opponent.");
      return;
    }
    setRematchData({
      opponent: {
        id: opponentId,
        username: isChallenger ? challenge.challengedUsername : challenge.challengerUsername,
        avatar: isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar,
        gems: 0,
      },
      gameType: "ball-sort",
      ballSortDifficulty: challenge.difficulty,
    });
    setShowNew(true);
  }, [profileId]);

  const handleNumberSumsAccept = useCallback((id: number) => { setRespondingId(id); respondNumberSumsMutation.mutate({ id, action: "accept" }); }, [respondNumberSumsMutation]);
  const handleNumberSumsDecline = useCallback((id: number) => { setRespondingId(id); respondNumberSumsMutation.mutate({ id, action: "decline" }); }, [respondNumberSumsMutation]);
  const handleNumberSumsPlay = useCallback((challenge: NumberSumsChallengeDetail) => {
    const gameId = challenge.challengerId === profileId ? challenge.challengerGameId : challenge.challengedGameId;
    if (gameId) setLocation(`/number-sums?play=1&challengeId=${challenge.id}&gameId=${gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
  }, [profileId, setLocation]);

  const handleNumberSumsRematch = useCallback((challenge: NumberSumsChallengeDetail) => {
    const isChallenger = challenge.challengerId === profileId;
    const opponentId = isChallenger ? challenge.challengedId : challenge.challengerId;
    if (!opponentId) {
      toast.error("This challenge no longer has an opponent.");
      return;
    }
    setRematchData({
      opponent: {
        id: opponentId,
        username: isChallenger ? challenge.challengedUsername : challenge.challengerUsername,
        avatar: isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar,
        gems: 0,
      },
      gameType: "number-sums",
      numberSumsDifficulty: challenge.difficulty,
    });
    setShowNew(true);
  }, [profileId]);

  const handleNonogramAccept = useCallback((id: number) => { setRespondingId(id); respondNonogramMutation.mutate({ id, action: "accept" }); }, [respondNonogramMutation]);
  const handleNonogramDecline = useCallback((id: number) => { setRespondingId(id); respondNonogramMutation.mutate({ id, action: "decline" }); }, [respondNonogramMutation]);
  const handleNonogramPlay = useCallback((challenge: NonogramChallengeDetail) => {
    const gameId = challenge.challengerId === profileId ? challenge.challengerGameId : challenge.challengedGameId;
    if (gameId) setLocation(`/nonogram?play=1&challengeId=${challenge.id}&gameId=${gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
  }, [profileId, setLocation]);

  const handleNonogramRematch = useCallback((challenge: NonogramChallengeDetail) => {
    const isChallenger = challenge.challengerId === profileId;
    const opponentId = isChallenger ? challenge.challengedId : challenge.challengerId;
    if (!opponentId) {
      toast.error("This challenge no longer has an opponent.");
      return;
    }
    setRematchData({
      opponent: {
        id: opponentId,
        username: isChallenger ? challenge.challengedUsername : challenge.challengerUsername,
        avatar: isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar,
        gems: 0,
      },
      gameType: "nonogram",
      nonogramDifficulty: challenge.difficulty,
    });
    setShowNew(true);
  }, [profileId]);

  const handleFindNumberAccept = useCallback((id: number) => { setRespondingId(id); respondFindNumberMutation.mutate({ id, action: "accept" }); }, [respondFindNumberMutation]);
  const handleFindNumberDecline = useCallback((id: number) => { setRespondingId(id); respondFindNumberMutation.mutate({ id, action: "decline" }); }, [respondFindNumberMutation]);
  const handleFindNumberPlay = useCallback((challenge: FindNumberChallengeDetail) => {
    const gameId = challenge.challengerId === profileId ? challenge.challengerGameId : challenge.challengedGameId;
    if (gameId) setLocation(`/find-number?play=1&challengeId=${challenge.id}&gameId=${gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
  }, [profileId, setLocation]);

  const handleFindNumberRematch = useCallback((challenge: FindNumberChallengeDetail) => {
    const isChallenger = challenge.challengerId === profileId;
    const opponentId = isChallenger ? challenge.challengedId : challenge.challengerId;
    if (!opponentId) {
      toast.error("This challenge no longer has an opponent.");
      return;
    }
    setRematchData({
      opponent: {
        id: opponentId,
        username: isChallenger ? challenge.challengedUsername : challenge.challengerUsername,
        avatar: isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar,
        gems: 0,
      },
      gameType: "find-number",
      findNumberDifficulty: challenge.difficulty,
    });
    setShowNew(true);
  }, [profileId]);

  const handleSolitaireAccept = useCallback((id: number) => { setRespondingId(id); respondSolitaireMutation.mutate({ id, action: "accept" }); }, [respondSolitaireMutation]);
  const handleSolitaireDecline = useCallback((id: number) => { setRespondingId(id); respondSolitaireMutation.mutate({ id, action: "decline" }); }, [respondSolitaireMutation]);
  const handleSolitairePlay = useCallback((challenge: SolitaireChallengeDetail) => {
    const gameId = challenge.challengerId === profileId ? challenge.challengerGameId : challenge.challengedGameId;
    if (gameId) setLocation(`/solitaire?play=1&challengeId=${challenge.id}&gameId=${gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
  }, [profileId, setLocation]);

  const handleSolitaireRematch = useCallback((challenge: SolitaireChallengeDetail) => {
    const isChallenger = challenge.challengerId === profileId;
    const opponentId = isChallenger ? challenge.challengedId : challenge.challengerId;
    if (!opponentId) {
      toast.error("This challenge no longer has an opponent.");
      return;
    }
    setRematchData({
      opponent: {
        id: opponentId,
        username: isChallenger ? challenge.challengedUsername : challenge.challengerUsername,
        avatar: isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar,
        gems: 0,
      },
      gameType: "solitaire",
      solitaireDifficulty: challenge.difficulty,
    });
    setShowNew(true);
  }, [profileId]);

  const handleSpiderAccept = useCallback((id: number) => { setRespondingId(id); respondSpiderMutation.mutate({ id, action: "accept" }); }, [respondSpiderMutation]);
  const handleSpiderDecline = useCallback((id: number) => { setRespondingId(id); respondSpiderMutation.mutate({ id, action: "decline" }); }, [respondSpiderMutation]);
  const handleFreecellAccept = useCallback((id: number) => { setRespondingId(id); respondFreecellMutation.mutate({ id, action: "accept" }); }, [respondFreecellMutation]);
  const handleFreecellDecline = useCallback((id: number) => { setRespondingId(id); respondFreecellMutation.mutate({ id, action: "decline" }); }, [respondFreecellMutation]);
  const handleSpiderPlay = useCallback((challenge: SpiderChallengeDetail) => {
    const gameId = challenge.challengerId === profileId ? challenge.challengerGameId : challenge.challengedGameId;
    if (gameId) setLocation(`/spider?play=1&challengeId=${challenge.id}&gameId=${gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
  }, [profileId, setLocation]);
    const handleFreecellPlay = useCallback((challenge: FreecellChallengeDetail) => {
      const gameId = challenge.challengerId === profileId ? challenge.challengerGameId : challenge.challengedGameId;
      if (gameId) setLocation(`/freecell?play=1&challengeId=${challenge.id}&gameId=${gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
    }, [profileId, setLocation]);

  const handleSpiderRematch = useCallback((challenge: SpiderChallengeDetail) => {
    const isChallenger = challenge.challengerId === profileId;
    const opponentId = isChallenger ? challenge.challengedId : challenge.challengerId;
    if (!opponentId) {
      toast.error("This challenge no longer has an opponent.");
      return;
    }
    setRematchData({
      opponent: {
        id: opponentId,
        username: isChallenger ? challenge.challengedUsername : challenge.challengerUsername,
        avatar: isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar,
        gems: 0,
      },
      gameType: "spider",
      spiderDifficulty: challenge.difficulty,
    });
    setShowNew(true);
  }, [profileId]);
    const handleFreecellRematch = useCallback((challenge: FreecellChallengeDetail) => {
      const isChallenger = challenge.challengerId === profileId;
      const opponentId = isChallenger ? challenge.challengedId : challenge.challengerId;
      if (!opponentId) {
        toast.error("This challenge no longer has an opponent.");
        return;
      }
      setRematchData({
        opponent: {
          id: opponentId,
          username: isChallenger ? challenge.challengedUsername : challenge.challengerUsername,
          avatar: isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar,
          gems: 0,
        },
        gameType: "freecell",
        freecellDifficulty: challenge.difficulty,
      });
      setShowNew(true);
    }, [profileId]);

  const handlePyramidAccept = useCallback((id: number) => { setRespondingId(id); respondPyramidMutation.mutate({ id, action: "accept" }); }, [respondPyramidMutation]);
  const handlePyramidDecline = useCallback((id: number) => { setRespondingId(id); respondPyramidMutation.mutate({ id, action: "decline" }); }, [respondPyramidMutation]);
    const handlePyramidPlay = useCallback((challenge: PyramidChallengeDetail) => {
      const gameId = challenge.challengerId === profileId ? challenge.challengerGameId : challenge.challengedGameId;
      if (gameId) setLocation(`/pyramid?play=1&challengeId=${challenge.id}&gameId=${gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
    }, [profileId, setLocation]);

    const handlePyramidRematch = useCallback((challenge: PyramidChallengeDetail) => {
      const isChallenger = challenge.challengerId === profileId;
      const opponentId = isChallenger ? challenge.challengedId : challenge.challengerId;
      if (!opponentId) {
        toast.error("This challenge no longer has an opponent.");
        return;
      }
      setRematchData({
        opponent: {
          id: opponentId,
          username: isChallenger ? challenge.challengedUsername : challenge.challengerUsername,
          avatar: isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar,
          gems: 0,
        },
        gameType: "pyramid",
        pyramidDifficulty: challenge.difficulty,
      });
      setShowNew(true);
    }, [profileId]);

  const handleTripeaksAccept = useCallback((id: number) => { setRespondingId(id); respondTripeaksMutation.mutate({ id, action: "accept" }); }, [respondTripeaksMutation]);
  const handleTripeaksDecline = useCallback((id: number) => { setRespondingId(id); respondTripeaksMutation.mutate({ id, action: "decline" }); }, [respondTripeaksMutation]);
  const handleTripeaksPlay = useCallback((challenge: TripeaksChallengeDetail) => {
    const gameId = challenge.challengerId === profileId ? challenge.challengerGameId : challenge.challengedGameId;
    if (gameId) setLocation(`/tripeaks?play=1&challengeId=${challenge.id}&gameId=${gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
  }, [profileId, setLocation]);
  const handleTripeaksRematch = useCallback((challenge: TripeaksChallengeDetail) => {
    const isChallenger = challenge.challengerId === profileId;
    const opponentId = isChallenger ? challenge.challengedId : challenge.challengerId;
    if (!opponentId) {
      toast.error("This challenge no longer has an opponent.");
      return;
    }
    setRematchData({
      opponent: {
        id: opponentId,
        username: isChallenger ? challenge.challengedUsername : challenge.challengerUsername,
        avatar: isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar,
        gems: 0,
      },
      gameType: "tripeaks",
      tripeaksDifficulty: challenge.difficulty,
    });
    setShowNew(true);
  }, [profileId]);

  const handleCrescentAccept = useCallback((id: number) => { setRespondingId(id); respondCrescentMutation.mutate({ id, action: "accept" }); }, [respondCrescentMutation]);
  const handleCrescentDecline = useCallback((id: number) => { setRespondingId(id); respondCrescentMutation.mutate({ id, action: "decline" }); }, [respondCrescentMutation]);
  const handleCrescentPlay = useCallback((challenge: CrescentChallengeDetail) => {
    const gameId = challenge.challengerId === profileId ? challenge.challengerGameId : challenge.challengedGameId;
    if (gameId) setLocation(`/crescent?play=1&challengeId=${challenge.id}&gameId=${gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
  }, [profileId, setLocation]);
  const handleCrescentRematch = useCallback((challenge: CrescentChallengeDetail) => {
    const isChallenger = challenge.challengerId === profileId;
    const opponentId = isChallenger ? challenge.challengedId : challenge.challengerId;
    if (!opponentId) {
      toast.error("This challenge no longer has an opponent.");
      return;
    }
    setRematchData({
      opponent: {
        id: opponentId,
        username: isChallenger ? challenge.challengedUsername : challenge.challengerUsername,
        avatar: isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar,
        gems: 0,
      },
      gameType: "crescent",
      crescentDifficulty: challenge.difficulty,
    });
    setShowNew(true);
  }, [profileId]);

  const respondNumberPathMutation = useMutation({
    mutationFn: ({ id, action }: { id: number; action: "accept" | "decline" }) => customFetch<NumberPathChallengeDetail & { gameId?: number }>(`/api/number-path-challenges/${id}/respond`, { method: "PATCH", data: { profileId, action } }),
    onSuccess: (result, vars) => {
      queryClient.invalidateQueries({ queryKey: ["number-path-challenges"] });
      setRespondingId(null);
      if (vars.action === "accept" && result.gameId) {
        setLocation(`/number-path?play=1&challengeId=${result.id}&gameId=${result.gameId}&difficulty=${result.difficulty}&seed=${result.seed}`);
      } else if (vars.action === "decline") toast("Challenge declined.");
    },
    onError: (error: Error) => { setRespondingId(null); toast.error(error.message || "Failed to respond to challenge"); },
  });

  const handleNumberPathAccept = useCallback((id: number) => { setRespondingId(id); respondNumberPathMutation.mutate({ id, action: "accept" }); }, [respondNumberPathMutation]);
  const handleNumberPathDecline = useCallback((id: number) => { setRespondingId(id); respondNumberPathMutation.mutate({ id, action: "decline" }); }, [respondNumberPathMutation]);
  const handleNumberPathPlay = useCallback((challenge: NumberPathChallengeDetail) => {
    const gameId = challenge.challengerId === profileId ? challenge.challengerGameId : challenge.challengedGameId;
    if (gameId) setLocation(`/number-path?play=1&challengeId=${challenge.id}&gameId=${gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
  }, [profileId, setLocation]);
  const handleNumberPathRematch = useCallback((challenge: NumberPathChallengeDetail) => {
    const isChallenger = challenge.challengerId === profileId;
    const opponentId = isChallenger ? challenge.challengedId : challenge.challengerId;
    if (!opponentId) {
      toast.error("This challenge no longer has an opponent.");
      return;
    }
    setRematchData({
      opponent: {
        id: opponentId,
        username: isChallenger ? challenge.challengedUsername : challenge.challengerUsername,
        avatar: isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar,
        gems: 0,
      },
      gameType: "number-path",
      numberPathDifficulty: challenge.difficulty,
    });
    setShowNew(true);
  }, [profileId]);

  const respondColorConnectMutation = useMutation({
    mutationFn: ({ id, action }: { id: number; action: "accept" | "decline" }) => customFetch<ColorConnectChallengeDetail & { gameId?: number }>(`/api/color-connect-challenges/${id}/respond`, { method: "PATCH", data: { profileId, action } }),
    onSuccess: (result, vars) => {
      queryClient.invalidateQueries({ queryKey: ["color-connect-challenges"] });
      setRespondingId(null);
      if (vars.action === "accept" && result.gameId) {
        setLocation(`/color-connect?play=1&challengeId=${result.id}&gameId=${result.gameId}&difficulty=${result.difficulty}&seed=${result.seed}`);
      } else if (vars.action === "decline") toast("Challenge declined.");
    },
    onError: (error: Error) => { setRespondingId(null); toast.error(error.message || "Failed to respond to challenge"); },
  });

  const handleColorConnectAccept = useCallback((id: number) => { setRespondingId(id); respondColorConnectMutation.mutate({ id, action: "accept" }); }, [respondColorConnectMutation]);
  const handleColorConnectDecline = useCallback((id: number) => { setRespondingId(id); respondColorConnectMutation.mutate({ id, action: "decline" }); }, [respondColorConnectMutation]);
  const handleColorConnectPlay = useCallback((challenge: ColorConnectChallengeDetail) => {
    const gameId = challenge.challengerId === profileId ? challenge.challengerGameId : challenge.challengedGameId;
    if (gameId) setLocation(`/color-connect?play=1&challengeId=${challenge.id}&gameId=${gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
  }, [profileId, setLocation]);
  const handleColorConnectRematch = useCallback((challenge: ColorConnectChallengeDetail) => {
    const isChallenger = challenge.challengerId === profileId;
    const opponentId = isChallenger ? challenge.challengedId : challenge.challengerId;
    if (!opponentId) {
      toast.error("This challenge no longer has an opponent.");
      return;
    }
    setRematchData({
      opponent: {
        id: opponentId,
        username: isChallenger ? challenge.challengedUsername : challenge.challengerUsername,
        avatar: isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar,
        gems: 0,
      },
      gameType: "color-connect",
      colorConnectDifficulty: challenge.difficulty,
    });
    setShowNew(true);
  }, [profileId]);

  const respondMastermindMutation = useMutation({
    mutationFn: ({ id, action }: { id: number; action: "accept" | "decline" }) => customFetch<MastermindChallengeDetail & { gameId?: number }>(`/api/mastermind-challenges/${id}/respond`, { method: "PATCH", data: { profileId, action } }),
    onSuccess: (result, vars) => {
      queryClient.invalidateQueries({ queryKey: ["mastermind-challenges"] });
      setRespondingId(null);
      if (vars.action === "accept" && result.gameId) {
        setLocation(`/mastermind?play=1&challengeId=${result.id}&gameId=${result.gameId}&difficulty=${result.difficulty}&seed=${result.seed}`);
      } else if (vars.action === "decline") toast("Challenge declined.");
    },
    onError: (error: Error) => { setRespondingId(null); toast.error(error.message || "Failed to respond to challenge"); },
  });

  const handleMastermindAccept = useCallback((id: number) => { setRespondingId(id); respondMastermindMutation.mutate({ id, action: "accept" }); }, [respondMastermindMutation]);
  const handleMastermindDecline = useCallback((id: number) => { setRespondingId(id); respondMastermindMutation.mutate({ id, action: "decline" }); }, [respondMastermindMutation]);
  const handleMastermindPlay = useCallback((challenge: MastermindChallengeDetail) => {
    const gameId = challenge.challengerId === profileId ? challenge.challengerGameId : challenge.challengedGameId;
    if (gameId) setLocation(`/mastermind?play=1&challengeId=${challenge.id}&gameId=${gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
  }, [profileId, setLocation]);
  const handleMastermindRematch = useCallback((challenge: MastermindChallengeDetail) => {
    const isChallenger = challenge.challengerId === profileId;
    const opponentId = isChallenger ? challenge.challengedId : challenge.challengerId;
    if (!opponentId) {
      toast.error("This challenge no longer has an opponent.");
      return;
    }
    setRematchData({
      opponent: {
        id: opponentId,
        username: isChallenger ? challenge.challengedUsername : challenge.challengerUsername,
        avatar: isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar,
        gems: 0,
      },
      gameType: "mastermind",
      mastermindDifficulty: challenge.difficulty,
    });
    setShowNew(true);
  }, [profileId]);

  const respondTypingRushMutation = useMutation({
    mutationFn: ({ id, action }: { id: number; action: "accept" | "decline" }) => customFetch<TypingRushChallengeDetail & { gameId?: number }>(`/api/typing-rush-challenges/${id}/respond`, { method: "PATCH", data: { profileId, action } }),
    onSuccess: (result, vars) => {
      queryClient.invalidateQueries({ queryKey: ["typing-rush-challenges"] });
      setRespondingId(null);
      if (vars.action === "accept" && result.gameId) {
        setLocation(`/typing-rush?play=1&challengeId=${result.id}&gameId=${result.gameId}&difficulty=${result.difficulty}&seed=${result.seed}`);
      } else if (vars.action === "decline") toast("Challenge declined.");
    },
    onError: (error: Error) => { setRespondingId(null); toast.error(error.message || "Failed to respond to challenge"); },
  });

  const handleTypingRushAccept = useCallback((id: number) => { setRespondingId(id); respondTypingRushMutation.mutate({ id, action: "accept" }); }, [respondTypingRushMutation]);
  const handleTypingRushDecline = useCallback((id: number) => { setRespondingId(id); respondTypingRushMutation.mutate({ id, action: "decline" }); }, [respondTypingRushMutation]);
  const handleTypingRushPlay = useCallback((challenge: TypingRushChallengeDetail) => {
    const gameId = challenge.challengerId === profileId ? challenge.challengerGameId : challenge.challengedGameId;
    if (gameId) setLocation(`/typing-rush?play=1&challengeId=${challenge.id}&gameId=${gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
  }, [profileId, setLocation]);
  const handleTypingRushRematch = useCallback((challenge: TypingRushChallengeDetail) => {
    const isChallenger = challenge.challengerId === profileId;
    const opponentId = isChallenger ? challenge.challengedId : challenge.challengerId;
    if (!opponentId) {
      toast.error("This challenge no longer has an opponent.");
      return;
    }
    setRematchData({
      opponent: {
        id: opponentId,
        username: isChallenger ? challenge.challengedUsername : challenge.challengerUsername,
        avatar: isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar,
        gems: 0,
      },
      gameType: "typing-rush",
      typingRushDifficulty: challenge.difficulty,
    });
    setShowNew(true);
  }, [profileId]);


  const handleColorLoopsAccept = useCallback((id: number) => { setRespondingId(id); respondColorLoopsMutation.mutate({ id, action: "accept" }); }, [respondColorLoopsMutation]);
  const handleColorLoopsDecline = useCallback((id: number) => { setRespondingId(id); respondColorLoopsMutation.mutate({ id, action: "decline" }); }, [respondColorLoopsMutation]);
  const handleColorLoopsPlay = useCallback((challenge: ColorLoopsChallengeDetail) => {
    const gameId = challenge.challengerId === profileId ? challenge.challengerGameId : challenge.challengedGameId;
    if (gameId) setLocation(`/color-loops?play=1&challengeId=${challenge.id}&gameId=${gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
  }, [profileId, setLocation]);

  const handleColorLoopsRematch = useCallback((challenge: ColorLoopsChallengeDetail) => {
    const isChallenger = challenge.challengerId === profileId;
    const opponentId = isChallenger ? challenge.challengedId : challenge.challengerId;
    if (!opponentId) {
      toast.error("This challenge no longer has an opponent.");
      return;
    }
    setRematchData({
      opponent: {
        id: opponentId,
        username: isChallenger ? challenge.challengedUsername : challenge.challengerUsername,
        avatar: isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar,
        gems: 0,
      },
      gameType: "color-loops",
      colorLoopsDifficulty: challenge.difficulty,
    });
    setShowNew(true);
  }, [profileId]);

  const handleColorFillAccept = useCallback((id: number) => { setRespondingId(id); respondColorFillMutation.mutate({ id, action: "accept" }); }, [respondColorFillMutation]);
  const handleColorFillDecline = useCallback((id: number) => { setRespondingId(id); respondColorFillMutation.mutate({ id, action: "decline" }); }, [respondColorFillMutation]);
  const handleColorFillPlay = useCallback((challenge: ColorFillChallengeDetail) => {
    const gameId = challenge.challengerId === profileId ? challenge.challengerGameId : challenge.challengedGameId;
    if (gameId) setLocation(`/color-fill?play=1&challengeId=${challenge.id}&gameId=${gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
  }, [profileId, setLocation]);

  const handleColorFillRematch = useCallback((challenge: ColorFillChallengeDetail) => {
    const isChallenger = challenge.challengerId === profileId;
    const opponentId = isChallenger ? challenge.challengedId : challenge.challengerId;
    if (!opponentId) {
      toast.error("This challenge no longer has an opponent.");
      return;
    }
    setRematchData({
      opponent: {
        id: opponentId,
        username: isChallenger ? challenge.challengedUsername : challenge.challengerUsername,
        avatar: isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar,
        gems: 0,
      },
      gameType: "color-fill",
      colorFillDifficulty: challenge.difficulty,
    });
    setShowNew(true);
  }, [profileId]);

  const handleColorBallsAccept = useCallback((id: number) => { setRespondingId(id); respondColorBallsMutation.mutate({ id, action: "accept" }); }, [respondColorBallsMutation]);
  const handleColorBallsDecline = useCallback((id: number) => { setRespondingId(id); respondColorBallsMutation.mutate({ id, action: "decline" }); }, [respondColorBallsMutation]);
  const handleColorBallsPlay = useCallback((challenge: ColorBallsChallengeDetail) => {
    const gameId = challenge.challengerId === profileId ? challenge.challengerGameId : challenge.challengedGameId;
    if (gameId) setLocation(`/color-balls?play=1&challengeId=${challenge.id}&gameId=${gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
  }, [profileId, setLocation]);

  const handleColorBallsRematch = useCallback((challenge: ColorBallsChallengeDetail) => {
    const isChallenger = challenge.challengerId === profileId;
    const opponentId = isChallenger ? challenge.challengedId : challenge.challengerId;
    if (!opponentId) {
      toast.error("This challenge no longer has an opponent.");
      return;
    }
    setRematchData({
      opponent: {
        id: opponentId,
        username: isChallenger ? challenge.challengedUsername : challenge.challengerUsername,
        avatar: isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar,
        gems: 0,
      },
      gameType: "color-balls",
      colorBallsDifficulty: challenge.difficulty,
    });
    setShowNew(true);
  }, [profileId]);

  const handleTensAccept = useCallback((id: number) => { setRespondingId(id); respondTensMutation.mutate({ id, action: "accept" }); }, [respondTensMutation]);
  const handleTensDecline = useCallback((id: number) => { setRespondingId(id); respondTensMutation.mutate({ id, action: "decline" }); }, [respondTensMutation]);
  const handleTensPlay = useCallback((challenge: TensChallengeDetail) => {
    const gameId = challenge.challengerId === profileId ? challenge.challengerGameId : challenge.challengedGameId;
    if (gameId) setLocation(`/tens?play=1&challengeId=${challenge.id}&gameId=${gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
  }, [profileId, setLocation]);

  const handleTensRematch = useCallback((challenge: TensChallengeDetail) => {
    const isChallenger = challenge.challengerId === profileId;
    const opponentId = isChallenger ? challenge.challengedId : challenge.challengerId;
    if (!opponentId) {
      toast.error("This challenge no longer has an opponent.");
      return;
    }
    setRematchData({
      opponent: {
        id: opponentId,
        username: isChallenger ? challenge.challengedUsername : challenge.challengerUsername,
        avatar: isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar,
        gems: 0,
      },
      gameType: "tens",
      tensDifficulty: challenge.difficulty,
    });
    setShowNew(true);
  }, [profileId]);

  const handleCrosswordAccept = useCallback((id: number) => { setRespondingId(id); respondCrosswordMutation.mutate({ id, action: "accept" }); }, [respondCrosswordMutation]);
  const handleCrosswordDecline = useCallback((id: number) => { setRespondingId(id); respondCrosswordMutation.mutate({ id, action: "decline" }); }, [respondCrosswordMutation]);
  const handleCrosswordPlay = useCallback((challenge: CrosswordChallengeDetail) => {
    const gameId = challenge.challengerId === profileId ? challenge.challengerGameId : challenge.challengedGameId;
    if (gameId) setLocation(`/crossword?play=1&challengeId=${challenge.id}&gameId=${gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
  }, [profileId, setLocation]);

  const handleCrosswordRematch = useCallback((challenge: CrosswordChallengeDetail) => {
    const isChallenger = challenge.challengerId === profileId;
    const opponentId = isChallenger ? challenge.challengedId : challenge.challengerId;
    if (!opponentId) {
      toast.error("This challenge no longer has an opponent.");
      return;
    }
    setRematchData({
      opponent: {
        id: opponentId,
        username: isChallenger ? challenge.challengedUsername : challenge.challengerUsername,
        avatar: isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar,
        gems: 0,
      },
      gameType: "crossword",
      crosswordDifficulty: challenge.difficulty,
    });
    setShowNew(true);
  }, [profileId]);

  const handleNumberSearchAccept = useCallback((id: number) => { setRespondingId(id); respondNumberSearchMutation.mutate({ id, action: "accept" }); }, [respondNumberSearchMutation]);
  const handleNumberSearchDecline = useCallback((id: number) => { setRespondingId(id); respondNumberSearchMutation.mutate({ id, action: "decline" }); }, [respondNumberSearchMutation]);
  const handleNumberSearchPlay = useCallback((challenge: NumberSearchChallengeDetail) => {
    const gameId = challenge.challengerId === profileId ? challenge.challengerGameId : challenge.challengedGameId;
    if (gameId) setLocation(`/number-search?play=1&challengeId=${challenge.id}&gameId=${gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
  }, [profileId, setLocation]);
  const handleNumberSearchRematch = useCallback((challenge: NumberSearchChallengeDetail) => {
    const isChallenger = challenge.challengerId === profileId;
    const opponentId = isChallenger ? challenge.challengedId : challenge.challengerId;
    if (!opponentId) {
      toast.error("This challenge no longer has an opponent.");
      return;
    }
    setRematchData({
      opponent: {
        id: opponentId,
        username: isChallenger ? challenge.challengedUsername : challenge.challengerUsername,
        avatar: isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar,
        gems: 0,
      },
      gameType: "number-search",
      numberSearchDifficulty: challenge.difficulty,
    });
    setShowNew(true);
  }, [profileId]);

  const handleShikakuAccept = useCallback((id: number) => { setRespondingId(id); respondShikakuMutation.mutate({ id, action: "accept" }); }, [respondShikakuMutation]);
  const handleShikakuDecline = useCallback((id: number) => { setRespondingId(id); respondShikakuMutation.mutate({ id, action: "decline" }); }, [respondShikakuMutation]);
  const handleShikakuPlay = useCallback((challenge: ShikakuChallengeDetail) => {
    const gameId = challenge.challengerId === profileId ? challenge.challengerGameId : challenge.challengedGameId;
    if (gameId) setLocation(`/shikaku?play=1&challengeId=${challenge.id}&gameId=${gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
  }, [profileId]);
  const handleShikakuRematch = useCallback((challenge: ShikakuChallengeDetail) => {
    const isChallenger = challenge.challengerId === profileId;
    const opponentId = isChallenger ? challenge.challengedId : challenge.challengerId;
    if (!opponentId) {
      toast.error("This challenge no longer has an opponent.");
      return;
    }
    setRematchData({
      opponent: {
        id: opponentId,
        username: isChallenger ? challenge.challengedUsername : challenge.challengerUsername,
        avatar: isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar,
        gems: 0,
      },
      gameType: "shikaku",
      shikakuDifficulty: challenge.difficulty,
    });
    setShowNew(true);
  }, [profileId]);

  const handleRingSortAccept = useCallback((id: number) => { setRespondingId(id); respondRingSortMutation.mutate({ id, action: "accept" }); }, [respondRingSortMutation]);
  const handleRingSortDecline = useCallback((id: number) => { setRespondingId(id); respondRingSortMutation.mutate({ id, action: "decline" }); }, [respondRingSortMutation]);
  const handleRingSortPlay = useCallback((challenge: RingSortChallengeDetail) => {
    const gameId = challenge.challengerId === profileId ? challenge.challengerGameId : challenge.challengedGameId;
    if (gameId) setLocation(`/ring-sort?play=1&challengeId=${challenge.id}&gameId=${gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
  }, [profileId, setLocation]);

  const handleRingSortRematch = useCallback((challenge: RingSortChallengeDetail) => {
    const isChallenger = challenge.challengerId === profileId;
    const opponentId = isChallenger ? challenge.challengedId : challenge.challengerId;
    if (!opponentId) {
      toast.error("This challenge no longer has an opponent.");
      return;
    }
    setRematchData({
      opponent: {
        id: opponentId,
        username: isChallenger ? challenge.challengedUsername : challenge.challengerUsername,
        avatar: isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar,
        gems: 0,
      },
      gameType: "ring-sort",
      ringSortDifficulty: challenge.difficulty,
    });
    setShowNew(true);
  }, [profileId]);

  const handleBoltSortAccept = useCallback((id: number) => { setRespondingId(id); respondBoltSortMutation.mutate({ id, action: "accept" }); }, [respondBoltSortMutation]);
  const handleBoltSortDecline = useCallback((id: number) => { setRespondingId(id); respondBoltSortMutation.mutate({ id, action: "decline" }); }, [respondBoltSortMutation]);
  const handleBoltSortPlay = useCallback((challenge: BoltSortChallengeDetail) => {
    const gameId = challenge.challengerId === profileId ? challenge.challengerGameId : challenge.challengedGameId;
    if (gameId) setLocation(`/bolt-sort?play=1&challengeId=${challenge.id}&gameId=${gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
  }, [profileId, setLocation]);

  const handleBoltSortRematch = useCallback((challenge: BoltSortChallengeDetail) => {
    const isChallenger = challenge.challengerId === profileId;
    const opponentId = isChallenger ? challenge.challengedId : challenge.challengerId;
    if (!opponentId) {
      toast.error("This challenge no longer has an opponent.");
      return;
    }
    setRematchData({
      opponent: {
        id: opponentId,
        username: isChallenger ? challenge.challengedUsername : challenge.challengerUsername,
        avatar: isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar,
        gems: 0,
      },
      gameType: "bolt-sort",
      boltSortDifficulty: challenge.difficulty,
    });
    setShowNew(true);
  }, [profileId]);

  const handleTrafficJamAccept = useCallback((id: number) => { setRespondingId(id); respondTrafficJamMutation.mutate({ id, action: "accept" }); }, [respondTrafficJamMutation]);
  const handleTrafficJamDecline = useCallback((id: number) => { setRespondingId(id); respondTrafficJamMutation.mutate({ id, action: "decline" }); }, [respondTrafficJamMutation]);
  const handleTrafficJamPlay = useCallback((challenge: TrafficJamChallengeDetail) => {
    const gameId = challenge.challengerId === profileId ? challenge.challengerGameId : challenge.challengedGameId;
    if (gameId) setLocation(`/traffic-jam?play=1&challengeId=${challenge.id}&gameId=${gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
  }, [profileId, setLocation]);

  const handleTrafficJamRematch = useCallback((challenge: TrafficJamChallengeDetail) => {
    const isChallenger = challenge.challengerId === profileId;
    const opponentId = isChallenger ? challenge.challengedId : challenge.challengerId;
    if (!opponentId) {
      toast.error("This challenge no longer has an opponent.");
      return;
    }
    setRematchData({
      opponent: {
        id: opponentId,
        username: isChallenger ? challenge.challengedUsername : challenge.challengerUsername,
        avatar: isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar,
        gems: 0,
      },
      gameType: "traffic-jam",
      trafficJamDifficulty: challenge.difficulty,
    });
    setShowNew(true);
  }, [profileId]);

  const handleParkingLotAccept = useCallback((id: number) => { setRespondingId(id); respondParkingLotMutation.mutate({ id, action: "accept" }); }, [respondParkingLotMutation]);
  const handleParkingLotDecline = useCallback((id: number) => { setRespondingId(id); respondParkingLotMutation.mutate({ id, action: "decline" }); }, [respondParkingLotMutation]);
  const handleParkingLotPlay = useCallback((challenge: ParkingLotChallengeDetail) => {
    const gameId = challenge.challengerId === profileId ? challenge.challengerGameId : challenge.challengedGameId;
    if (gameId) setLocation(`/parking-lot?play=1&challengeId=${challenge.id}&gameId=${gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
  }, [profileId, setLocation]);

  const handleParkingLotRematch = useCallback((challenge: ParkingLotChallengeDetail) => {
    const isChallenger = challenge.challengerId === profileId;
    const opponentId = isChallenger ? challenge.challengedId : challenge.challengerId;
    if (!opponentId) {
      toast.error("This challenge no longer has an opponent.");
      return;
    }
    setRematchData({
      opponent: {
        id: opponentId,
        username: isChallenger ? challenge.challengedUsername : challenge.challengerUsername,
        avatar: isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar,
        gems: 0,
      },
      gameType: "parking-lot",
      parkingLotDifficulty: challenge.difficulty,
    });
    setShowNew(true);
  }, [profileId]);

  const handleAnimalEscapeAccept = useCallback((id: number) => { setRespondingId(id); respondAnimalEscapeMutation.mutate({ id, action: "accept" }); }, [respondAnimalEscapeMutation]);
  const handleAnimalEscapeDecline = useCallback((id: number) => { setRespondingId(id); respondAnimalEscapeMutation.mutate({ id, action: "decline" }); }, [respondAnimalEscapeMutation]);
  const handleAnimalEscapePlay = useCallback((challenge: AnimalEscapeChallengeDetail) => {
    const gameId = challenge.challengerId === profileId ? challenge.challengerGameId : challenge.challengedGameId;
    if (gameId) setLocation(`/animal-escape?play=1&challengeId=${challenge.id}&gameId=${gameId}&difficulty=${challenge.difficulty}&seed=${challenge.seed}`);
  }, [profileId, setLocation]);

  const handleAnimalEscapeRematch = useCallback((challenge: AnimalEscapeChallengeDetail) => {
    const isChallenger = challenge.challengerId === profileId;
    const opponentId = isChallenger ? challenge.challengedId : challenge.challengerId;
    if (!opponentId) {
      toast.error("This challenge no longer has an opponent.");
      return;
    }
    setRematchData({
      opponent: {
        id: opponentId,
        username: isChallenger ? challenge.challengedUsername : challenge.challengerUsername,
        avatar: isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar,
        gems: 0,
      },
      gameType: "animal-escape",
      animalEscapeDifficulty: challenge.difficulty,
    });
    setShowNew(true);
  }, [profileId]);

  const handleMahjongAccept = useCallback((id: number) => { setRespondingId(id); respondMahjongMutation.mutate({ id, action: "accept" }); }, [respondMahjongMutation]);
  const handleMahjongDecline = useCallback((id: number) => { setRespondingId(id); respondMahjongMutation.mutate({ id, action: "decline" }); }, [respondMahjongMutation]);
  const handleMahjongPlay = useCallback((challenge: MahjongChallengeDetail) => {
    const gameId = challenge.challengerId === profileId ? challenge.challengerGameId : challenge.challengedGameId;
    if (gameId) setLocation(`/mahjong?play=1&challengeId=${challenge.id}&gameId=${gameId}&level=${challenge.level}&seed=${challenge.seed}`);
  }, [profileId, setLocation]);

  const handleMahjongRematch = useCallback((challenge: MahjongChallengeDetail) => {
    const isChallenger = challenge.challengerId === profileId;
    const opponentId = isChallenger ? challenge.challengedId : challenge.challengerId;
    if (!opponentId) {
      toast.error("This challenge no longer has an opponent.");
      return;
    }
    setRematchData({
      opponent: {
        id: opponentId,
        username: isChallenger ? challenge.challengedUsername : challenge.challengerUsername,
        avatar: isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar,
        gems: 0,
      },
      gameType: "mahjong",
      mahjongLevel: challenge.level,
    });
    setShowNew(true);
  }, [profileId]);

  const handleOddImageAccept = useCallback((id: number) => { setRespondingId(id); respondOddImageMutation.mutate({ id, action: "accept" }); }, [respondOddImageMutation]);
  const handleOddImageDecline = useCallback((id: number) => { setRespondingId(id); respondOddImageMutation.mutate({ id, action: "decline" }); }, [respondOddImageMutation]);
  const handleOddImagePlay = useCallback((challenge: OddImageChallengeDetail) => {
    const gameId = challenge.challengerId === profileId ? challenge.challengerGameId : challenge.challengedGameId;
    if (gameId) setLocation(`/odd-images?play=1&challengeId=${challenge.id}&gameId=${gameId}&level=${challenge.level}&theme=${encodeURIComponent(challenge.theme)}&seed=${challenge.seed}`);
  }, [profileId, setLocation]);

  const handleOddImageRematch = useCallback((challenge: OddImageChallengeDetail) => {
    const isChallenger = challenge.challengerId === profileId;
    const opponentId = isChallenger ? challenge.challengedId : challenge.challengerId;
    if (!opponentId) {
      toast.error("This challenge no longer has an opponent.");
      return;
    }
    setRematchData({
      opponent: {
        id: opponentId,
        username: isChallenger ? challenge.challengedUsername : challenge.challengerUsername,
        avatar: isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar,
        gems: 0,
      },
      gameType: "odd-images",
      oddImageLevel: challenge.level,
      oddImageTheme: challenge.theme,
    });
    setShowNew(true);
  }, [profileId]);

  const handleMemoryOrderAccept = useCallback((id: number) => { setRespondingId(id); respondMemoryOrderMutation.mutate({ id, action: "accept" }); }, [respondMemoryOrderMutation]);
  const handleMemoryOrderDecline = useCallback((id: number) => { setRespondingId(id); respondMemoryOrderMutation.mutate({ id, action: "decline" }); }, [respondMemoryOrderMutation]);
  const handleMemoryOrderPlay = useCallback((challenge: MemoryOrderChallengeDetail) => {
    const gameId = challenge.challengerId === profileId ? challenge.challengerGameId : challenge.challengedGameId;
    if (gameId) setLocation(`/memory-order?play=1&challengeId=${challenge.id}&gameId=${gameId}&level=${challenge.level}&theme=${encodeURIComponent(challenge.theme)}&seed=${challenge.seed}`);
  }, [profileId, setLocation]);

  const handleMemoryOrderRematch = useCallback((challenge: MemoryOrderChallengeDetail) => {
    const isChallenger = challenge.challengerId === profileId;
    const opponentId = isChallenger ? challenge.challengedId : challenge.challengerId;
    if (!opponentId) {
      toast.error("This challenge no longer has an opponent.");
      return;
    }
    setRematchData({
      opponent: {
        id: opponentId,
        username: isChallenger ? challenge.challengedUsername : challenge.challengerUsername,
        avatar: isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar,
        gems: 0,
      },
      gameType: "memory-order",
      memoryOrderLevel: challenge.level,
      memoryOrderTheme: challenge.theme,
    });
    setShowNew(true);
  }, [profileId]);

  const handleRubiksAccept = useCallback((id: number) => { setRespondingId(id); respondRubiksMutation.mutate({ id, action: "accept" }); }, [respondRubiksMutation]);
  const handleRubiksDecline = useCallback((id: number) => { setRespondingId(id); respondRubiksMutation.mutate({ id, action: "decline" }); }, [respondRubiksMutation]);
  const handleRubiksPlay = useCallback((challenge: RubiksChallengeDetail) => {
    setLocation(`/rubiks?challengeId=${challenge.id}`);
  }, [setLocation]);

  const handleRubiksRematch = useCallback((challenge: RubiksChallengeDetail) => {
    const isChallenger = challenge.challengerId === profileId;
    const opponentId = isChallenger ? challenge.challengedId : challenge.challengerId;
    if (!opponentId) {
      toast.error("This challenge no longer has an opponent.");
      return;
    }
    setRematchData({
      opponent: {
        id: opponentId,
        username: isChallenger ? challenge.challengedUsername : challenge.challengerUsername,
        avatar: isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar,
        gems: 0,
      },
      gameType: "rubiks",
      rubiksPuzzle: challenge.puzzle,
    });
    setShowNew(true);
  }, [profileId]);

  const handleQuizAccept = useCallback((id: number) => { setRespondingId(id); respondQuizMutation.mutate({ id, action: "accept" }); }, [respondQuizMutation]);
  const handleQuizDecline = useCallback((id: number) => { setRespondingId(id); respondQuizMutation.mutate({ id, action: "decline" }); }, [respondQuizMutation]);
  const handleQuizPlay = useCallback((challenge: QuizChallengeDetail) => {
    const gameId = challenge.challengerId === profileId ? challenge.challengerGameId : challenge.challengedGameId;
    if (gameId) setLocation(`/quiz/${challenge.subject}?play=1&challengeId=${challenge.id}&gameId=${gameId}&level=${challenge.level}&seed=${challenge.seed}`);
  }, [profileId, setLocation]);

  const handleQuizRematch = useCallback((challenge: QuizChallengeDetail) => {
    const isChallenger = challenge.challengerId === profileId;
    const opponentId = isChallenger ? challenge.challengedId : challenge.challengerId;
    if (!opponentId) {
      toast.error("This challenge no longer has an opponent.");
      return;
    }
    setRematchData({
      opponent: {
        id: opponentId,
        username: isChallenger ? challenge.challengedUsername : challenge.challengerUsername,
        avatar: isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar,
        gems: 0,
      },
      gameType: quizGameId(challenge.subject),
      quizSubject: challenge.subject,
      quizLevel: challenge.level,
    });
    setShowNew(true);
  }, [profileId]);

  const handleSudokuRematch = useCallback(
    (challenge: ChallengeDetail) => {
      const isChallenger = challenge.challengerId === profileId;
      const opponentId = isChallenger ? challenge.challengedId : challenge.challengerId;
      if (!opponentId) {
        toast.error("This challenge no longer has an opponent.");
        return;
      }

      setRematchData({
        opponent: {
          id: opponentId,
          username: isChallenger ? challenge.challengedUsername : challenge.challengerUsername,
          avatar: isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar,
          gems: 0,
        },
        gameType: "sudoku",
        difficulty: challenge.difficulty,
        sudokuGridSize: challenge.gridSize as SudokuGridSize,
      });
      setShowNew(true);
    },
    [profileId],
  );

  const handleMemoryRematch = useCallback(
    (duel: MemoryDuelDetail) => {
      const isChallenger = duel.challengerId === profileId;
      const opponentId = isChallenger ? duel.challengedId : duel.challengerId;
      if (!opponentId) {
        toast.error("This duel no longer has an opponent.");
        return;
      }

      setRematchData({
        opponent: {
          id: opponentId,
          username: isChallenger ? duel.challengedUsername : duel.challengerUsername,
          avatar: isChallenger ? duel.challengedAvatar : duel.challengerAvatar,
          gems: 0,
        },
        gameType: "memory",
        memoryGridSize: duel.gridSize as MemoryGridSize,
      });
      setShowNew(true);
    },
    [profileId],
  );

  const handleJigsawRematch = useCallback(
    (challenge: JigsawChallengeDetail) => {
      const isChallenger = challenge.challengerId === profileId;
      const opponentId = isChallenger ? challenge.challengedId : challenge.challengerId;
      if (!opponentId) {
        toast.error("This challenge no longer has an opponent.");
        return;
      }

      setRematchData({
        opponent: {
          id: opponentId,
          username: isChallenger ? challenge.challengedUsername ?? "Player" : challenge.challengerUsername,
          avatar: isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar,
          gems: 0,
        },
        gameType: "jigsaw",
        jigsawGridSize: challenge.gridSize,
      });
      setShowNew(true);
    },
    [profileId],
  );

  // Ensure profileId is not null before rendering
  if (!profileId) {
    return (
      <div className="max-w-2xl md:max-w-3xl lg:max-w-6xl mx-auto w-full space-y-6 animate-in fade-in duration-500">
        <Card>
          <CardContent className="pt-10 pb-10 flex flex-col items-center gap-3 text-center">
            <p className="font-semibold text-lg">Please sign in to view challenges</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  useEffect(() => {
    if (showNew || !challenges || !Number.isFinite(rematchChallengeId) || rematchChallengeId <= 0) {
      return;
    }
    const challenge = challenges.find(
      (item) => item.id === rematchChallengeId && item.status === "completed",
    );
    if (!challenge) return;

    handleSudokuRematch(challenge);
    setLocation("/challenges", { replace: true });
  }, [
    challenges,
    handleSudokuRematch,
    rematchChallengeId,
    setLocation,
    showNew,
  ]);

  useEffect(() => {
    if (showNew || !duels || !Number.isFinite(rematchDuelId) || rematchDuelId <= 0) {
      return;
    }
    const duel = duels.find(
      (item) => item.id === rematchDuelId && item.status === "completed",
    );
    if (!duel) return;

    handleMemoryRematch(duel);
    setLocation("/challenges", { replace: true });
  }, [duels, handleMemoryRematch, rematchDuelId, setLocation, showNew]);

  // ── Derived lists ─────────────────────────────────────────────────────────────

  const pending =
    challenges?.filter(
      (c) => c.status === "pending" && c.challengedId === profileId,
    ) ?? [];
  const active = challenges?.filter((c) => c.status === "accepted") ?? [];
  const outgoing =
    challenges?.filter(
      (c) => c.status === "pending" && c.challengerId === profileId,
    ) ?? [];
  const finished =
    challenges?.filter(
      (c) => c.status === "completed" || c.status === "declined" || c.status === "expired",
    ) ?? [];

  const duelPending =
    duels?.filter(
      (d) => d.status === "pending" && d.challengedId === profileId,
    ) ?? [];
  const duelActive = duels?.filter((d) => d.status === "accepted") ?? [];
  const duelOutgoing =
    duels?.filter(
      (d) => d.status === "pending" && d.challengerId === profileId,
    ) ?? [];
  const duelFinished =
    duels?.filter((d) => d.status === "completed" || d.status === "declined" || d.status === "expired") ??
    [];

  const jigsawPending =
    jigsawChallenges?.filter(
      (c) => c.status === "pending" && c.challengedId === profileId,
    ) ?? [];
  const jigsawActive = jigsawChallenges?.filter((c) => c.status === "accepted") ?? [];
  const jigsawOutgoing =
    jigsawChallenges?.filter(
      (c) => c.status === "pending" && c.challengerId === profileId,
    ) ?? [];
  const jigsawFinished =
    jigsawChallenges?.filter(
      (c) => c.status === "completed" || c.status === "declined" || c.status === "expired",
    ) ?? [];
  const wordSearchPending = wordSearchChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengedId === profileId) ?? [];
  const wordSearchActive = wordSearchChallenges?.filter((challenge) => challenge.status === "accepted") ?? [];
  const wordSearchOutgoing = wordSearchChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengerId === profileId) ?? [];
  const wordSearchFinished = wordSearchChallenges?.filter((challenge) => challenge.status === "completed" || challenge.status === "declined" || challenge.status === "expired") ?? [];
  const minesweeperPending = minesweeperChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengedId === profileId) ?? [];
  const minesweeperActive = minesweeperChallenges?.filter((challenge) => challenge.status === "accepted") ?? [];
  const minesweeperOutgoing = minesweeperChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengerId === profileId) ?? [];
  const minesweeperFinished = minesweeperChallenges?.filter((challenge) => challenge.status === "completed" || challenge.status === "declined" || challenge.status === "expired") ?? [];
  const slidePuzzlePending = slidePuzzleChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengedId === profileId) ?? [];
  const slidePuzzleActive = slidePuzzleChallenges?.filter((challenge) => challenge.status === "accepted") ?? [];
  const slidePuzzleOutgoing = slidePuzzleChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengerId === profileId) ?? [];
  const slidePuzzleFinished = slidePuzzleChallenges?.filter((challenge) => challenge.status === "completed" || challenge.status === "declined" || challenge.status === "expired") ?? [];
  const game2048Pending = game2048Challenges?.filter((challenge) => challenge.status === "pending" && challenge.challengedId === profileId) ?? [];
  const game2048Active = game2048Challenges?.filter((challenge) => challenge.status === "accepted") ?? [];
  const game2048Outgoing = game2048Challenges?.filter((challenge) => challenge.status === "pending" && challenge.challengerId === profileId) ?? [];
  const game2048Finished = game2048Challenges?.filter((challenge) => challenge.status === "completed" || challenge.status === "declined" || challenge.status === "expired") ?? [];
  const jumblePending = jumbleChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengedId === profileId) ?? [];
  const jumbleActive = jumbleChallenges?.filter((challenge) => challenge.status === "accepted") ?? [];
  const jumbleOutgoing = jumbleChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengerId === profileId) ?? [];
  const jumbleFinished = jumbleChallenges?.filter((challenge) => challenge.status === "completed" || challenge.status === "declined" || challenge.status === "expired") ?? [];
  const snakePending = snakeChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengedId === profileId) ?? [];
  const snakeActive = snakeChallenges?.filter((challenge) => challenge.status === "accepted") ?? [];
  const snakeOutgoing = snakeChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengerId === profileId) ?? [];
  const snakeFinished = snakeChallenges?.filter((challenge) => challenge.status === "completed" || challenge.status === "declined" || challenge.status === "expired") ?? [];
  const pipeConnectPending = pipeConnectChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengedId === profileId) ?? [];
  const pipeConnectActive = pipeConnectChallenges?.filter((challenge) => challenge.status === "accepted") ?? [];
  const pipeConnectOutgoing = pipeConnectChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengerId === profileId) ?? [];
  const pipeConnectFinished = pipeConnectChallenges?.filter((challenge) => challenge.status === "completed" || challenge.status === "declined" || challenge.status === "expired") ?? [];
  const ballRollPending = ballRollChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengedId === profileId) ?? [];
  const ballRollActive = ballRollChallenges?.filter((challenge) => challenge.status === "accepted") ?? [];
  const ballRollOutgoing = ballRollChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengerId === profileId) ?? [];
  const ballRollFinished = ballRollChallenges?.filter((challenge) => challenge.status === "completed" || challenge.status === "declined" || challenge.status === "expired") ?? [];
  const mazePending = mazeChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengedId === profileId) ?? [];
  const mazeActive = mazeChallenges?.filter((challenge) => challenge.status === "accepted") ?? [];
  const mazeOutgoing = mazeChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengerId === profileId) ?? [];
  const mazeFinished = mazeChallenges?.filter((challenge) => challenge.status === "completed" || challenge.status === "declined" || challenge.status === "expired") ?? [];
  const lightConnectPending = lightConnectChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengedId === profileId) ?? [];
  const lightConnectActive = lightConnectChallenges?.filter((challenge) => challenge.status === "accepted") ?? [];
  const lightConnectOutgoing = lightConnectChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengerId === profileId) ?? [];
  const lightConnectFinished = lightConnectChallenges?.filter((challenge) => challenge.status === "completed" || challenge.status === "declined" || challenge.status === "expired") ?? [];
  const mathsOperatorPending = mathsOperatorChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengedId === profileId) ?? [];
  const mathsOperatorActive = mathsOperatorChallenges?.filter((challenge) => challenge.status === "accepted") ?? [];
  const mathsOperatorOutgoing = mathsOperatorChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengerId === profileId) ?? [];
  const mathsOperatorFinished = mathsOperatorChallenges?.filter((challenge) => challenge.status === "completed" || challenge.status === "declined" || challenge.status === "expired") ?? [];
  const aptitudePending = aptitudeChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengedId === profileId) ?? [];
  const aptitudeActive = aptitudeChallenges?.filter((challenge) => challenge.status === "accepted") ?? [];
  const aptitudeOutgoing = aptitudeChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengerId === profileId) ?? [];
  const aptitudeFinished = aptitudeChallenges?.filter((challenge) => challenge.status === "completed" || challenge.status === "declined" || challenge.status === "expired") ?? [];
  const boxPushPending = boxPushChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengedId === profileId) ?? [];
  const boxPushActive = boxPushChallenges?.filter((challenge) => challenge.status === "accepted") ?? [];
  const boxPushOutgoing = boxPushChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengerId === profileId) ?? [];
  const boxPushFinished = boxPushChallenges?.filter((challenge) => challenge.status === "completed" || challenge.status === "declined" || challenge.status === "expired") ?? [];
  const liquidTubePending = liquidTubeChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengedId === profileId) ?? [];
  const liquidTubeActive = liquidTubeChallenges?.filter((challenge) => challenge.status === "accepted") ?? [];
  const liquidTubeOutgoing = liquidTubeChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengerId === profileId) ?? [];
  const liquidTubeFinished = liquidTubeChallenges?.filter((challenge) => challenge.status === "completed" || challenge.status === "declined" || challenge.status === "expired") ?? [];
  const ballSortPending = ballSortChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengedId === profileId) ?? [];
  const ballSortActive = ballSortChallenges?.filter((challenge) => challenge.status === "accepted") ?? [];
  const ballSortOutgoing = ballSortChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengerId === profileId) ?? [];
  const ballSortFinished = ballSortChallenges?.filter((challenge) => challenge.status === "completed" || challenge.status === "declined" || challenge.status === "expired") ?? [];
  const numberSumsPending = numberSumsChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengedId === profileId) ?? [];
  const numberSumsActive = numberSumsChallenges?.filter((challenge) => challenge.status === "accepted") ?? [];
  const numberSumsOutgoing = numberSumsChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengerId === profileId) ?? [];
  const numberSumsFinished = numberSumsChallenges?.filter((challenge) => challenge.status === "completed" || challenge.status === "declined" || challenge.status === "expired") ?? [];
  const nonogramPending = nonogramChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengedId === profileId) ?? [];
  const nonogramActive = nonogramChallenges?.filter((challenge) => challenge.status === "accepted") ?? [];
  const nonogramOutgoing = nonogramChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengerId === profileId) ?? [];
  const nonogramFinished = nonogramChallenges?.filter((challenge) => challenge.status === "completed" || challenge.status === "declined" || challenge.status === "expired") ?? [];
  const findNumberPending = findNumberChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengedId === profileId) ?? [];
  const findNumberActive = findNumberChallenges?.filter((challenge) => challenge.status === "accepted") ?? [];
  const findNumberOutgoing = findNumberChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengerId === profileId) ?? [];
  const findNumberFinished = findNumberChallenges?.filter((challenge) => challenge.status === "completed" || challenge.status === "declined" || challenge.status === "expired") ?? [];
  const solitairePending = solitaireChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengedId === profileId) ?? [];
  const solitaireActive = solitaireChallenges?.filter((challenge) => challenge.status === "accepted") ?? [];
  const solitaireOutgoing = solitaireChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengerId === profileId) ?? [];
  const solitaireFinished = solitaireChallenges?.filter((challenge) => challenge.status === "completed" || challenge.status === "declined" || challenge.status === "expired") ?? [];
  const spiderPending = spiderChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengedId === profileId) ?? [];
  const spiderActive = spiderChallenges?.filter((challenge) => challenge.status === "accepted") ?? [];
  const spiderOutgoing = spiderChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengerId === profileId) ?? [];
  const spiderFinished = spiderChallenges?.filter((challenge) => challenge.status === "completed" || challenge.status === "declined" || challenge.status === "expired") ?? [];
  const freecellPending = freecellChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengedId === profileId) ?? [];
  const freecellActive = freecellChallenges?.filter((challenge) => challenge.status === "accepted") ?? [];
  const freecellOutgoing = freecellChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengerId === profileId) ?? [];
  const freecellFinished = freecellChallenges?.filter((challenge) => challenge.status === "completed" || challenge.status === "declined" || challenge.status === "expired") ?? [];
  const pyramidPending = pyramidChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengedId === profileId) ?? [];
  const pyramidActive = pyramidChallenges?.filter((challenge) => challenge.status === "accepted") ?? [];
  const pyramidOutgoing = pyramidChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengerId === profileId) ?? [];
  const pyramidFinished = pyramidChallenges?.filter((challenge) => challenge.status === "completed" || challenge.status === "declined" || challenge.status === "expired") ?? [];
  const tripeaksPending = tripeaksChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengedId === profileId) ?? [];
  const tripeaksActive = tripeaksChallenges?.filter((challenge) => challenge.status === "accepted") ?? [];
  const tripeaksOutgoing = tripeaksChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengerId === profileId) ?? [];
  const tripeaksFinished = tripeaksChallenges?.filter((challenge) => challenge.status === "completed" || challenge.status === "declined" || challenge.status === "expired") ?? [];
  const crescentPending = crescentChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengedId === profileId) ?? [];
  const crescentActive = crescentChallenges?.filter((challenge) => challenge.status === "accepted") ?? [];
  const crescentOutgoing = crescentChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengerId === profileId) ?? [];
  const crescentFinished = crescentChallenges?.filter((challenge) => challenge.status === "completed" || challenge.status === "declined" || challenge.status === "expired") ?? [];
  const colorLoopsPending = colorLoopsChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengedId === profileId) ?? [];
  const colorLoopsActive = colorLoopsChallenges?.filter((challenge) => challenge.status === "accepted") ?? [];
  const colorLoopsOutgoing = colorLoopsChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengerId === profileId) ?? [];
  const colorLoopsFinished = colorLoopsChallenges?.filter((challenge) => challenge.status === "completed" || challenge.status === "declined" || challenge.status === "expired") ?? [];
  const colorBallsPending = colorBallsChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengedId === profileId) ?? [];
  const colorBallsActive = colorBallsChallenges?.filter((challenge) => challenge.status === "accepted") ?? [];
  const colorBallsOutgoing = colorBallsChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengerId === profileId) ?? [];
  const colorBallsFinished = colorBallsChallenges?.filter((challenge) => challenge.status === "completed" || challenge.status === "declined" || challenge.status === "expired") ?? [];
  const tensPending = tensChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengedId === profileId) ?? [];
  const tensActive = tensChallenges?.filter((challenge) => challenge.status === "accepted") ?? [];
  const tensOutgoing = tensChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengerId === profileId) ?? [];
  const tensFinished = tensChallenges?.filter((challenge) => challenge.status === "completed" || challenge.status === "declined" || challenge.status === "expired") ?? [];
  const colorFillPending = colorFillChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengedId === profileId) ?? [];
  const colorFillActive = colorFillChallenges?.filter((challenge) => challenge.status === "accepted") ?? [];
  const colorFillOutgoing = colorFillChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengerId === profileId) ?? [];
  const colorFillFinished = colorFillChallenges?.filter((challenge) => challenge.status === "completed" || challenge.status === "declined" || challenge.status === "expired") ?? [];
  const crosswordPending = crosswordChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengedId === profileId) ?? [];
  const crosswordActive = crosswordChallenges?.filter((challenge) => challenge.status === "accepted") ?? [];
  const crosswordOutgoing = crosswordChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengerId === profileId) ?? [];
  const crosswordFinished = crosswordChallenges?.filter((challenge) => challenge.status === "completed" || challenge.status === "declined" || challenge.status === "expired") ?? [];
  const numberSearchPending = numberSearchChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengedId === profileId) ?? [];
  const numberSearchActive = numberSearchChallenges?.filter((challenge) => challenge.status === "accepted") ?? [];
  const numberSearchOutgoing = numberSearchChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengerId === profileId) ?? [];
  const numberSearchFinished = numberSearchChallenges?.filter((challenge) => challenge.status === "completed" || challenge.status === "declined" || challenge.status === "expired") ?? [];
  const numberPathPending = numberPathChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengedId === profileId) ?? [];
  const numberPathActive = numberPathChallenges?.filter((challenge) => challenge.status === "accepted") ?? [];
  const numberPathOutgoing = numberPathChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengerId === profileId) ?? [];
  const numberPathFinished = numberPathChallenges?.filter((challenge) => challenge.status === "completed" || challenge.status === "declined" || challenge.status === "expired") ?? [];
  const colorConnectPending = colorConnectChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengedId === profileId) ?? [];
  const colorConnectActive = colorConnectChallenges?.filter((challenge) => challenge.status === "accepted") ?? [];
  const colorConnectOutgoing = colorConnectChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengerId === profileId) ?? [];
  const colorConnectFinished = colorConnectChallenges?.filter((challenge) => challenge.status === "completed" || challenge.status === "declined" || challenge.status === "expired") ?? [];
  const mastermindPending = mastermindChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengedId === profileId) ?? [];
  const mastermindActive = mastermindChallenges?.filter((challenge) => challenge.status === "accepted") ?? [];
  const mastermindOutgoing = mastermindChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengerId === profileId) ?? [];
  const mastermindFinished = mastermindChallenges?.filter((challenge) => challenge.status === "completed" || challenge.status === "declined" || challenge.status === "expired") ?? [];
  const typingRushPending = typingRushChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengedId === profileId) ?? [];
  const typingRushActive = typingRushChallenges?.filter((challenge) => challenge.status === "accepted") ?? [];
  const typingRushOutgoing = typingRushChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengerId === profileId) ?? [];
  const typingRushFinished = typingRushChallenges?.filter((challenge) => challenge.status === "completed" || challenge.status === "declined" || challenge.status === "expired") ?? [];

  const shikakuPending = shikakuChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengedId === profileId) ?? [];
  const shikakuActive = shikakuChallenges?.filter((challenge) => challenge.status === "accepted") ?? [];
  const shikakuOutgoing = shikakuChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengerId === profileId) ?? [];
  const shikakuFinished = shikakuChallenges?.filter((challenge) => challenge.status === "completed" || challenge.status === "declined" || challenge.status === "expired") ?? [];
  const ringSortPending = ringSortChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengedId === profileId) ?? [];
  const ringSortActive = ringSortChallenges?.filter((challenge) => challenge.status === "accepted") ?? [];
  const ringSortOutgoing = ringSortChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengerId === profileId) ?? [];
  const ringSortFinished = ringSortChallenges?.filter((challenge) => challenge.status === "completed" || challenge.status === "declined" || challenge.status === "expired") ?? [];
  const boltSortPending = boltSortChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengedId === profileId) ?? [];
  const boltSortActive = boltSortChallenges?.filter((challenge) => challenge.status === "accepted") ?? [];
  const boltSortOutgoing = boltSortChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengerId === profileId) ?? [];
  const boltSortFinished = boltSortChallenges?.filter((challenge) => challenge.status === "completed" || challenge.status === "declined" || challenge.status === "expired") ?? [];
  const trafficJamPending = trafficJamChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengedId === profileId) ?? [];
  const trafficJamActive = trafficJamChallenges?.filter((challenge) => challenge.status === "accepted") ?? [];
  const trafficJamOutgoing = trafficJamChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengerId === profileId) ?? [];
  const trafficJamFinished = trafficJamChallenges?.filter((challenge) => challenge.status === "completed" || challenge.status === "declined" || challenge.status === "expired") ?? [];
  const parkingLotPending = parkingLotChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengedId === profileId) ?? [];
  const parkingLotActive = parkingLotChallenges?.filter((challenge) => challenge.status === "accepted") ?? [];
  const parkingLotOutgoing = parkingLotChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengerId === profileId) ?? [];
  const parkingLotFinished = parkingLotChallenges?.filter((challenge) => challenge.status === "completed" || challenge.status === "declined" || challenge.status === "expired") ?? [];
  const animalEscapePending = animalEscapeChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengedId === profileId) ?? [];
  const animalEscapeActive = animalEscapeChallenges?.filter((challenge) => challenge.status === "accepted") ?? [];
  const animalEscapeOutgoing = animalEscapeChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengerId === profileId) ?? [];
  const animalEscapeFinished = animalEscapeChallenges?.filter((challenge) => challenge.status === "completed" || challenge.status === "declined" || challenge.status === "expired") ?? [];
  const mahjongPending = mahjongChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengedId === profileId) ?? [];
  const mahjongActive = mahjongChallenges?.filter((challenge) => challenge.status === "accepted") ?? [];
  const mahjongOutgoing = mahjongChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengerId === profileId) ?? [];
  const mahjongFinished = mahjongChallenges?.filter((challenge) => challenge.status === "completed" || challenge.status === "declined" || challenge.status === "expired") ?? [];
  const oddImagePending = oddImageChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengedId === profileId) ?? [];
  const oddImageActive = oddImageChallenges?.filter((challenge) => challenge.status === "accepted") ?? [];
  const oddImageOutgoing = oddImageChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengerId === profileId) ?? [];
  const oddImageFinished = oddImageChallenges?.filter((challenge) => challenge.status === "completed" || challenge.status === "declined" || challenge.status === "expired") ?? [];
  const memoryOrderPending = memoryOrderChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengedId === profileId) ?? [];
  const memoryOrderActive = memoryOrderChallenges?.filter((challenge) => challenge.status === "accepted") ?? [];
  const memoryOrderOutgoing = memoryOrderChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengerId === profileId) ?? [];
  const memoryOrderFinished = memoryOrderChallenges?.filter((challenge) => challenge.status === "completed" || challenge.status === "declined" || challenge.status === "expired") ?? [];
  const rubiksPending = rubiksChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengedId === profileId) ?? [];
  const rubiksActive = rubiksChallenges?.filter((challenge) => challenge.status === "accepted") ?? [];
  const rubiksOutgoing = rubiksChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengerId === profileId) ?? [];
  const rubiksFinished = rubiksChallenges?.filter((challenge) => challenge.status === "completed" || challenge.status === "declined" || challenge.status === "expired") ?? [];
  const quizPending = quizChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengedId === profileId) ?? [];
  const quizActive = quizChallenges?.filter((challenge) => challenge.status === "accepted") ?? [];
  const quizOutgoing = quizChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengerId === profileId) ?? [];
  const quizFinished = quizChallenges?.filter((challenge) => challenge.status === "completed" || challenge.status === "declined" || challenge.status === "expired") ?? [];

  // Badge counts for tab labels
  const sudokuAlert =
    pending.length +
    active.filter((c) => {
      const myGameId =
        c.challengerId === profileId ? c.challengerGameId : c.challengedGameId;
      const myPoints =
        c.challengerId === profileId ? c.challengerPoints : c.challengedPoints;
      return myGameId && myPoints == null;
    }).length;
  const memoryAlert =
    duelPending.length +
    duelActive.filter((d) => {
      const myPoints =
        d.challengerId === profileId ? d.challengerPoints : d.challengedPoints;
      return myPoints == null;
    }).length;
  const jigsawAlert =
    jigsawPending.length +
    jigsawActive.filter((c) => {
      const myPoints =
        c.challengerId === profileId ? c.challengerPoints : c.challengedPoints;
      return myPoints == null;
    }).length;
  const wordSearchAlert = wordSearchPending.length + wordSearchActive.filter((challenge) => (challenge.challengerId === profileId ? challenge.challengerPoints : challenge.challengedPoints) == null).length;
  const minesweeperAlert = minesweeperPending.length + minesweeperActive.filter((challenge) => (challenge.challengerId === profileId ? challenge.challengerPoints : challenge.challengedPoints) == null).length;
  const slidePuzzleAlert = slidePuzzlePending.length + slidePuzzleActive.filter((challenge) => (challenge.challengerId === profileId ? challenge.challengerPoints : challenge.challengedPoints) == null).length;
  const game2048Alert = game2048Pending.length + game2048Active.filter((challenge) => (challenge.challengerId === profileId ? challenge.challengerPoints : challenge.challengedPoints) == null).length;
  const jumbleAlert = jumblePending.length + jumbleActive.filter((challenge) => (challenge.challengerId === profileId ? challenge.challengerPoints : challenge.challengedPoints) == null).length;
  const snakeAlert = snakePending.length + snakeActive.filter((challenge) => (challenge.challengerId === profileId ? challenge.challengerPoints : challenge.challengedPoints) == null).length;
  const pipeConnectAlert = pipeConnectPending.length + pipeConnectActive.filter((challenge) => (challenge.challengerId === profileId ? challenge.challengerPoints : challenge.challengedPoints) == null).length;
  const ballRollAlert = ballRollPending.length + ballRollActive.filter((challenge) => (challenge.challengerId === profileId ? challenge.challengerPoints : challenge.challengedPoints) == null).length;
  const mazeAlert = mazePending.length + mazeActive.filter((challenge) => (challenge.challengerId === profileId ? challenge.challengerPoints : challenge.challengedPoints) == null).length;
  const lightConnectAlert = lightConnectPending.length + lightConnectActive.filter((challenge) => (challenge.challengerId === profileId ? challenge.challengerPoints : challenge.challengedPoints) == null).length;
  const mathsOperatorAlert = mathsOperatorPending.length + mathsOperatorActive.filter((challenge) => (challenge.challengerId === profileId ? challenge.challengerPoints : challenge.challengedPoints) == null).length;
  const boxPushAlert = boxPushPending.length + boxPushActive.filter((challenge) => (challenge.challengerId === profileId ? challenge.challengerPoints : challenge.challengedPoints) == null).length;
  const liquidTubeAlert = liquidTubePending.length + liquidTubeActive.filter((challenge) => (challenge.challengerId === profileId ? challenge.challengerPoints : challenge.challengedPoints) == null).length;
  const ballSortAlert = ballSortPending.length + ballSortActive.filter((challenge) => (challenge.challengerId === profileId ? challenge.challengerPoints : challenge.challengedPoints) == null).length;
  const numberSumsAlert = numberSumsPending.length + numberSumsActive.filter((challenge) => (challenge.challengerId === profileId ? challenge.challengerPoints : challenge.challengedPoints) == null).length;
  const nonogramAlert = nonogramPending.length + nonogramActive.filter((challenge) => (challenge.challengerId === profileId ? challenge.challengerPoints : challenge.challengedPoints) == null).length;
  const findNumberAlert = findNumberPending.length + findNumberActive.filter((challenge) => (challenge.challengerId === profileId ? challenge.challengerPoints : challenge.challengedPoints) == null).length;
  const solitaireAlert = solitairePending.length + solitaireActive.filter((challenge) => (challenge.challengerId === profileId ? challenge.challengerPoints : challenge.challengedPoints) == null).length;
  const spiderAlert = spiderPending.length + spiderActive.filter((challenge) => (challenge.challengerId === profileId ? challenge.challengerPoints : challenge.challengedPoints) == null).length;
  const freecellAlert = freecellPending.length + freecellActive.filter((challenge) => (challenge.challengerId === profileId ? challenge.challengerPoints : challenge.challengedPoints) == null).length;
  const pyramidAlert = pyramidPending.length + pyramidActive.filter((challenge) => (challenge.challengerId === profileId ? challenge.challengerPoints : challenge.challengedPoints) == null).length;
  const tripeaksAlert = tripeaksPending.length + tripeaksActive.filter((challenge) => (challenge.challengerId === profileId ? challenge.challengerPoints : challenge.challengedPoints) == null).length;
  const crescentAlert = crescentPending.length + crescentActive.filter((challenge) => (challenge.challengerId === profileId ? challenge.challengerPoints : challenge.challengedPoints) == null).length;
  const colorLoopsAlert = colorLoopsPending.length + colorLoopsActive.filter((challenge) => (challenge.challengerId === profileId ? challenge.challengerPoints : challenge.challengedPoints) == null).length;
  const colorBallsAlert = colorBallsPending.length + colorBallsActive.filter((challenge) => (challenge.challengerId === profileId ? challenge.challengerPoints : challenge.challengedPoints) == null).length;
  const tensAlert = tensPending.length + tensActive.filter((challenge) => (challenge.challengerId === profileId ? challenge.challengerPoints : challenge.challengedPoints) == null).length;
  const colorFillAlert = colorFillPending.length + colorFillActive.filter((challenge) => (challenge.challengerId === profileId ? challenge.challengerPoints : challenge.challengedPoints) == null).length;
  const crosswordAlert = crosswordPending.length + crosswordActive.filter((challenge) => (challenge.challengerId === profileId ? challenge.challengerPoints : challenge.challengedPoints) == null).length;
  const numberSearchAlert = numberSearchPending.length + numberSearchActive.filter((challenge) => (challenge.challengerId === profileId ? challenge.challengerPoints : challenge.challengedPoints) == null).length;
  const numberPathAlert = numberPathPending.length + numberPathActive.filter((challenge) => (challenge.challengerId === profileId ? challenge.challengerPoints : challenge.challengedPoints) == null).length;
  const mastermindAlert = mastermindPending.length + mastermindActive.filter((challenge) => (challenge.challengerId === profileId ? challenge.challengerPoints : challenge.challengedPoints) == null).length;
  const typingRushAlert = typingRushPending.length + typingRushActive.filter((challenge) => (challenge.challengerId === profileId ? challenge.challengerPoints : challenge.challengedPoints) == null).length;

  const colorConnectAlert = colorConnectPending.length + colorConnectActive.filter((challenge) => (challenge.challengerId === profileId ? challenge.challengerPoints : challenge.challengedPoints) == null).length;
  const shikakuAlert = shikakuPending.length + shikakuActive.filter((challenge) => (challenge.challengerId === profileId ? challenge.challengerPoints : challenge.challengedPoints) == null).length;
  const boltSortAlert = BOLT_SORT_VISIBLE ? boltSortPending.length + boltSortActive.filter((challenge) => (challenge.challengerId === profileId ? challenge.challengerPoints : challenge.challengedPoints) == null).length : 0;
  const trafficJamAlert = trafficJamPending.length + trafficJamActive.filter((challenge) => (challenge.challengerId === profileId ? challenge.challengerPoints : challenge.challengedPoints) == null).length;
  const parkingLotAlert = parkingLotPending.length + parkingLotActive.filter((challenge) => (challenge.challengerId === profileId ? challenge.challengerPoints : challenge.challengedPoints) == null).length;
  const animalEscapeAlert = animalEscapePending.length + animalEscapeActive.filter((challenge) => (challenge.challengerId === profileId ? challenge.challengerPoints : challenge.challengedPoints) == null).length;
  const ringSortAlert = ringSortPending.length + ringSortActive.filter((challenge) => (challenge.challengerId === profileId ? challenge.challengerPoints : challenge.challengedPoints) == null).length;
  const aptitudeAlert = aptitudePending.length + aptitudeActive.filter((challenge) => (challenge.challengerId === profileId ? challenge.challengerPoints : challenge.challengedPoints) == null).length;
  const mahjongAlert = mahjongPending.length + mahjongActive.filter((challenge) => (challenge.challengerId === profileId ? challenge.challengerPoints : challenge.challengedPoints) == null).length;
  const oddImageAlert = oddImagePending.length + oddImageActive.filter((challenge) => (challenge.challengerId === profileId ? challenge.challengerPoints : challenge.challengedPoints) == null).length;
  const memoryOrderAlert = memoryOrderPending.length + memoryOrderActive.filter((challenge) => (challenge.challengerId === profileId ? challenge.challengerPoints : challenge.challengedPoints) == null).length;
  const rubiksAlert = RUBIKS_VISIBLE ? rubiksPending.length + rubiksActive.filter((challenge) => (challenge.challengerId === profileId ? challenge.challengerPoints : challenge.challengedPoints) == null).length : 0;
  const quizAlertFor = (subject: QuizSubject) =>
    quizPending.filter((c) => c.subject === subject).length +
    quizActive.filter((c) => c.subject === subject && (c.challengerId === profileId ? c.challengerPoints : c.challengedPoints) == null).length;
  const quizAlert = (Object.keys(QUIZ_SUBJECTS) as QuizSubject[]).reduce((sum, s) => sum + quizAlertFor(s), 0);
  const totalAlert = sudokuAlert + memoryAlert + jigsawAlert + wordSearchAlert + minesweeperAlert + slidePuzzleAlert + game2048Alert + jumbleAlert + snakeAlert + pipeConnectAlert + ballRollAlert + mazeAlert + mathsOperatorAlert + lightConnectAlert + aptitudeAlert + boxPushAlert + liquidTubeAlert + ballSortAlert + numberSumsAlert + nonogramAlert + findNumberAlert + solitaireAlert + spiderAlert + freecellAlert + pyramidAlert + tripeaksAlert + crescentAlert + colorLoopsAlert + colorFillAlert + colorBallsAlert + tensAlert + crosswordAlert + numberSearchAlert + numberPathAlert + colorConnectAlert + mastermindAlert + typingRushAlert + shikakuAlert + ringSortAlert + boltSortAlert + trafficJamAlert + parkingLotAlert + animalEscapeAlert + mahjongAlert + oddImageAlert + memoryOrderAlert + rubiksAlert + quizAlert;

  // Merged cross-game feed for the "Recent" view, newest first.
  const recentItems = [
    ...(challenges ?? []).map((challenge) => ({ game: "sudoku" as const, createdAt: challenge.createdAt, challenge })),
    ...(duels ?? []).map((duel) => ({ game: "memory" as const, createdAt: duel.createdAt, duel })),
    ...(jigsawChallenges ?? []).map((challenge) => ({ game: "jigsaw" as const, createdAt: challenge.createdAt, challenge })),
    ...(wordSearchChallenges ?? []).map((challenge) => ({ game: "word-search" as const, createdAt: challenge.createdAt, challenge })),
    ...(minesweeperChallenges ?? []).map((challenge) => ({ game: "minesweeper" as const, createdAt: challenge.createdAt, challenge })),
    ...(slidePuzzleChallenges ?? []).map((challenge) => ({ game: "slide-puzzle" as const, createdAt: challenge.createdAt, challenge })),
    ...(game2048Challenges ?? []).map((challenge) => ({ game: "game-2048" as const, createdAt: challenge.createdAt, challenge })),
    ...(jumbleChallenges ?? []).map((challenge) => ({ game: "jumble" as const, createdAt: challenge.createdAt, challenge })),
    ...(snakeChallenges ?? []).map((challenge) => ({ game: "snake" as const, createdAt: challenge.createdAt, challenge })),
    ...(pipeConnectChallenges ?? []).map((challenge) => ({ game: "pipe-connect" as const, createdAt: challenge.createdAt, challenge })),
    ...(ballRollChallenges ?? []).map((challenge) => ({ game: "ball-roll" as const, createdAt: challenge.createdAt, challenge })),
    ...(mazeChallenges ?? []).map((challenge) => ({ game: "maze" as const, createdAt: challenge.createdAt, challenge })),
    ...(lightConnectChallenges ?? []).map((challenge) => ({ game: "light-connect" as const, createdAt: challenge.createdAt, challenge })),
    ...(mathsOperatorChallenges ?? []).map((challenge) => ({ game: "maths-operator" as const, createdAt: challenge.createdAt, challenge })),
    ...(aptitudeChallenges ?? []).map((challenge) => ({ game: "aptitude" as const, createdAt: challenge.createdAt, challenge })),
    ...(boxPushChallenges ?? []).map((challenge) => ({ game: "box-push" as const, createdAt: challenge.createdAt, challenge })),
    ...(liquidTubeChallenges ?? []).map((challenge) => ({ game: "liquid-tube" as const, createdAt: challenge.createdAt, challenge })),
    ...(ballSortChallenges ?? []).map((challenge) => ({ game: "ball-sort" as const, createdAt: challenge.createdAt, challenge })),
    ...(numberSumsChallenges ?? []).map((challenge) => ({ game: "number-sums" as const, createdAt: challenge.createdAt, challenge })),
    ...(nonogramChallenges ?? []).map((challenge) => ({ game: "nonogram" as const, createdAt: challenge.createdAt, challenge })),
    ...(findNumberChallenges ?? []).map((challenge) => ({ game: "find-number" as const, createdAt: challenge.createdAt, challenge })),
    ...(solitaireChallenges ?? []).map((challenge) => ({ game: "solitaire" as const, createdAt: challenge.createdAt, challenge })),
    ...(spiderChallenges ?? []).map((challenge) => ({ game: "spider" as const, createdAt: challenge.createdAt, challenge })),
      ...(freecellChallenges ?? []).map((challenge) => ({ game: "freecell" as const, createdAt: challenge.createdAt, challenge })),
      ...(pyramidChallenges ?? []).map((challenge) => ({ game: "pyramid" as const, createdAt: challenge.createdAt, challenge })),
      ...(tripeaksChallenges ?? []).map((challenge) => ({ game: "tripeaks" as const, createdAt: challenge.createdAt, challenge })),
      ...(crescentChallenges ?? []).map((challenge) => ({ game: "crescent" as const, createdAt: challenge.createdAt, challenge })),
    ...(colorLoopsChallenges ?? []).map((challenge) => ({ game: "color-loops" as const, createdAt: challenge.createdAt, challenge })),
    ...(colorFillChallenges ?? []).map((challenge) => ({ game: "color-fill" as const, createdAt: challenge.createdAt, challenge })),
    ...(colorBallsChallenges ?? []).map((challenge) => ({ game: "color-balls" as const, createdAt: challenge.createdAt, challenge })),
    ...(tensChallenges ?? []).map((challenge) => ({ game: "tens" as const, createdAt: challenge.createdAt, challenge })),
    ...(crosswordChallenges ?? []).map((challenge) => ({ game: "crossword" as const, createdAt: challenge.createdAt, challenge })),
    ...(numberSearchChallenges ?? []).map((challenge) => ({ game: "number-search" as const, createdAt: challenge.createdAt, challenge })),
    ...(numberPathChallenges ?? []).map((challenge) => ({ game: "number-path" as const, createdAt: challenge.createdAt, challenge })),
    ...(colorConnectChallenges ?? []).map((challenge) => ({ game: "color-connect" as const, createdAt: challenge.createdAt, challenge })),
    ...(mastermindChallenges ?? []).map((challenge) => ({ game: "mastermind" as const, createdAt: challenge.createdAt, challenge })),
    ...(typingRushChallenges ?? []).map((challenge) => ({ game: "typing-rush" as const, createdAt: challenge.createdAt, challenge })),
    ...(shikakuChallenges ?? []).map((challenge) => ({ game: "shikaku" as const, createdAt: challenge.createdAt, challenge })),
    ...(ringSortChallenges ?? []).map((challenge) => ({ game: "ring-sort" as const, createdAt: challenge.createdAt, challenge })),
    ...(BOLT_SORT_VISIBLE ? boltSortChallenges ?? [] : []).map((challenge) => ({ game: "bolt-sort" as const, createdAt: challenge.createdAt, challenge })),
    ...(trafficJamChallenges ?? []).map((challenge) => ({ game: "traffic-jam" as const, createdAt: challenge.createdAt, challenge })),
    ...(parkingLotChallenges ?? []).map((challenge) => ({ game: "parking-lot" as const, createdAt: challenge.createdAt, challenge })),
    ...(animalEscapeChallenges ?? []).map((challenge) => ({ game: "animal-escape" as const, createdAt: challenge.createdAt, challenge })),
    ...(mahjongChallenges ?? []).map((challenge) => ({ game: "mahjong" as const, createdAt: challenge.createdAt, challenge })),
    ...(oddImageChallenges ?? []).map((challenge) => ({ game: "odd-images" as const, createdAt: challenge.createdAt, challenge })),
    ...(memoryOrderChallenges ?? []).map((challenge) => ({ game: "memory-order" as const, createdAt: challenge.createdAt, challenge })),
    ...(RUBIKS_VISIBLE ? rubiksChallenges ?? [] : []).map((challenge) => ({ game: "rubiks" as const, createdAt: challenge.createdAt, challenge })),
    ...(quizChallenges ?? []).map((challenge) => ({ game: quizGameId(challenge.subject), createdAt: challenge.createdAt, challenge })),
  ]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 50);

  const renderRecentCard = (item: (typeof recentItems)[number]) => {
    if (!profileId) return null;
    const responding = "challenge" in item ? respondingId === item.challenge.id : respondingId === item.duel.id;
    switch (item.game) {
      case "sudoku":
        return <ChallengeCard key={`sudoku-${item.challenge.id}`} challenge={item.challenge} myProfileId={profileId} onAccept={handleAccept} onDecline={handleDecline} onPlay={handlePlay} onRematch={handleSudokuRematch} onShare={handleShare} isResponding={responding} />;
      case "memory":
        return <MemoryDuelCard key={`memory-${item.duel.id}`} duel={item.duel} myProfileId={profileId} onAccept={handleDuelAccept} onDecline={handleDuelDecline} onPlay={handleDuelPlay} onRematch={handleMemoryRematch} onShare={handleShare} isResponding={responding} />;
      case "jigsaw":
        return <JigsawChallengeCard key={`jigsaw-${item.challenge.id}`} challenge={item.challenge} myProfileId={profileId} onAccept={handleJigsawAccept} onDecline={handleJigsawDecline} onPlay={handleJigsawPlay} onRematch={handleJigsawRematch} onShare={handleShare} isResponding={responding} />;
      case "word-search":
        return <WordSearchChallengeCard key={`word-search-${item.challenge.id}`} challenge={item.challenge} myProfileId={profileId} onAccept={handleWordSearchAccept} onDecline={handleWordSearchDecline} onPlay={handleWordSearchPlay} isResponding={responding} />;
      case "minesweeper":
        return <MinesweeperChallengeCard key={`minesweeper-${item.challenge.id}`} challenge={item.challenge} myProfileId={profileId} onAccept={handleMinesweeperAccept} onDecline={handleMinesweeperDecline} onPlay={handleMinesweeperPlay} onRematch={handleMinesweeperRematch} isResponding={responding} />;
      case "slide-puzzle":
        return <SlidePuzzleChallengeCard key={`slide-puzzle-${item.challenge.id}`} challenge={item.challenge} myProfileId={profileId} onAccept={handleSlidePuzzleAccept} onDecline={handleSlidePuzzleDecline} onPlay={handleSlidePuzzlePlay} onRematch={handleSlidePuzzleRematch} isResponding={responding} />;
      case "game-2048":
        return <Game2048ChallengeCard key={`game-2048-${item.challenge.id}`} challenge={item.challenge} myProfileId={profileId} onAccept={handleGame2048Accept} onDecline={handleGame2048Decline} onPlay={handleGame2048Play} onRematch={handleGame2048Rematch} isResponding={responding} />;
      case "jumble":
        return <JumbleChallengeCard key={`jumble-${item.challenge.id}`} challenge={item.challenge} myProfileId={profileId} onAccept={handleJumbleAccept} onDecline={handleJumbleDecline} onPlay={handleJumblePlay} onRematch={handleJumbleRematch} isResponding={responding} />;
      case "snake":
        return <SnakeChallengeCard key={`snake-${item.challenge.id}`} challenge={item.challenge} myProfileId={profileId} onAccept={handleSnakeAccept} onDecline={handleSnakeDecline} onPlay={handleSnakePlay} onRematch={handleSnakeRematch} isResponding={responding} />;
      case "pipe-connect":
        return <PipeConnectChallengeCard key={`pipe-connect-${item.challenge.id}`} challenge={item.challenge} myProfileId={profileId} onAccept={handlePipeConnectAccept} onDecline={handlePipeConnectDecline} onPlay={handlePipeConnectPlay} onRematch={handlePipeConnectRematch} isResponding={responding} />;
      case "ball-roll":
        return <BallRollChallengeCard key={`ball-roll-${item.challenge.id}`} challenge={item.challenge} myProfileId={profileId} onAccept={handleBallRollAccept} onDecline={handleBallRollDecline} onPlay={handleBallRollPlay} onRematch={handleBallRollRematch} isResponding={responding} />;
      case "maze":
        return <MazeChallengeCard key={`maze-${item.challenge.id}`} challenge={item.challenge} myProfileId={profileId} onAccept={handleMazeAccept} onDecline={handleMazeDecline} onPlay={handleMazePlay} onRematch={handleMazeRematch} isResponding={responding} />;
      case "light-connect":
        return <LightConnectChallengeCard key={`light-connect-${item.challenge.id}`} challenge={item.challenge} myProfileId={profileId} onAccept={handleLightConnectAccept} onDecline={handleLightConnectDecline} onPlay={handleLightConnectPlay} onRematch={handleLightConnectRematch} isResponding={responding} />;
      case "maths-operator":
        return <MathsOperatorChallengeCard key={`maths-operator-${item.challenge.id}`} challenge={item.challenge} myProfileId={profileId} onAccept={handleMathsOperatorAccept} onDecline={handleMathsOperatorDecline} onPlay={handleMathsOperatorPlay} onRematch={handleMathsOperatorRematch} isResponding={responding} />;
      case "aptitude":
        return <AptitudeChallengeCard key={`aptitude-${item.challenge.id}`} challenge={item.challenge} myProfileId={profileId} onAccept={handleAptitudeAccept} onDecline={handleAptitudeDecline} onPlay={handleAptitudePlay} onRematch={handleAptitudeRematch} isResponding={responding} />;
      case "box-push":
        return <BoxPushChallengeCard key={`box-push-${item.challenge.id}`} challenge={item.challenge} myProfileId={profileId} onAccept={handleBoxPushAccept} onDecline={handleBoxPushDecline} onPlay={handleBoxPushPlay} onRematch={handleBoxPushRematch} isResponding={responding} />;
      case "liquid-tube":
        return <LiquidTubeChallengeCard key={`liquid-tube-${item.challenge.id}`} challenge={item.challenge} myProfileId={profileId} onAccept={handleLiquidTubeAccept} onDecline={handleLiquidTubeDecline} onPlay={handleLiquidTubePlay} onRematch={handleLiquidTubeRematch} isResponding={responding} />;
      case "ball-sort":
        return <BallSortChallengeCard key={`ball-sort-${item.challenge.id}`} challenge={item.challenge} myProfileId={profileId} onAccept={handleBallSortAccept} onDecline={handleBallSortDecline} onPlay={handleBallSortPlay} onRematch={handleBallSortRematch} isResponding={responding} />;
      case "number-sums":
        return <NumberSumsChallengeCard key={`number-sums-${item.challenge.id}`} challenge={item.challenge} myProfileId={profileId} onAccept={handleNumberSumsAccept} onDecline={handleNumberSumsDecline} onPlay={handleNumberSumsPlay} onRematch={handleNumberSumsRematch} isResponding={responding} />;
      case "nonogram":
        return <NonogramChallengeCard key={`nonogram-${item.challenge.id}`} challenge={item.challenge} myProfileId={profileId} onAccept={handleNonogramAccept} onDecline={handleNonogramDecline} onPlay={handleNonogramPlay} onRematch={handleNonogramRematch} isResponding={responding} />;
      case "find-number":
        return <FindNumberChallengeCard key={`find-number-${item.challenge.id}`} challenge={item.challenge} myProfileId={profileId} onAccept={handleFindNumberAccept} onDecline={handleFindNumberDecline} onPlay={handleFindNumberPlay} onRematch={handleFindNumberRematch} isResponding={responding} />;
      case "solitaire":
        return <SolitaireChallengeCard key={`solitaire-${item.challenge.id}`} challenge={item.challenge} myProfileId={profileId} onAccept={handleSolitaireAccept} onDecline={handleSolitaireDecline} onPlay={handleSolitairePlay} onRematch={handleSolitaireRematch} isResponding={responding} />;
      case "spider":
        return <SpiderChallengeCard key={`spider-${item.challenge.id}`} challenge={item.challenge} myProfileId={profileId} onAccept={handleSpiderAccept} onDecline={handleSpiderDecline} onPlay={handleSpiderPlay} onRematch={handleSpiderRematch} isResponding={responding} />;
      case "freecell":
        return <FreecellChallengeCard key={`freecell-${item.challenge.id}`} challenge={item.challenge} myProfileId={profileId} onAccept={handleFreecellAccept} onDecline={handleFreecellDecline} onPlay={handleFreecellPlay} onRematch={handleFreecellRematch} isResponding={responding} />;
      case "pyramid":
        return <PyramidChallengeCard key={`pyramid-${item.challenge.id}`} challenge={item.challenge} myProfileId={profileId} onAccept={handlePyramidAccept} onDecline={handlePyramidDecline} onPlay={handlePyramidPlay} onRematch={handlePyramidRematch} isResponding={responding} />;
      case "tripeaks":
        return <TripeaksChallengeCard key={`tripeaks-${item.challenge.id}`} challenge={item.challenge} myProfileId={profileId} onAccept={handleTripeaksAccept} onDecline={handleTripeaksDecline} onPlay={handleTripeaksPlay} onRematch={handleTripeaksRematch} isResponding={responding} />;
      case "crescent":
        return <CrescentChallengeCard key={`crescent-${item.challenge.id}`} challenge={item.challenge} myProfileId={profileId} onAccept={handleCrescentAccept} onDecline={handleCrescentDecline} onPlay={handleCrescentPlay} onRematch={handleCrescentRematch} isResponding={responding} />;
      case "color-loops":
        return <ColorLoopsChallengeCard key={`color-loops-${item.challenge.id}`} challenge={item.challenge} myProfileId={profileId} onAccept={handleColorLoopsAccept} onDecline={handleColorLoopsDecline} onPlay={handleColorLoopsPlay} onRematch={handleColorLoopsRematch} isResponding={responding} />;
      case "color-fill":
        return <ColorFillChallengeCard key={`color-fill-${item.challenge.id}`} challenge={item.challenge} myProfileId={profileId} onAccept={handleColorFillAccept} onDecline={handleColorFillDecline} onPlay={handleColorFillPlay} onRematch={handleColorFillRematch} isResponding={responding} />;
      case "color-balls":
        return <ColorBallsChallengeCard key={`color-balls-${item.challenge.id}`} challenge={item.challenge} myProfileId={profileId} onAccept={handleColorBallsAccept} onDecline={handleColorBallsDecline} onPlay={handleColorBallsPlay} onRematch={handleColorBallsRematch} isResponding={responding} />;
      case "tens":
        return <TensChallengeCard key={`tens-${item.challenge.id}`} challenge={item.challenge} myProfileId={profileId} onAccept={handleTensAccept} onDecline={handleTensDecline} onPlay={handleTensPlay} onRematch={handleTensRematch} isResponding={responding} />;
      case "crossword":
        return <CrosswordChallengeCard key={`crossword-${item.challenge.id}`} challenge={item.challenge} myProfileId={profileId} onAccept={handleCrosswordAccept} onDecline={handleCrosswordDecline} onPlay={handleCrosswordPlay} onRematch={handleCrosswordRematch} isResponding={responding} />;
      case "number-search":
        return <NumberSearchChallengeCard key={`number-search-${item.challenge.id}`} challenge={item.challenge} myProfileId={profileId} onAccept={handleNumberSearchAccept} onDecline={handleNumberSearchDecline} onPlay={handleNumberSearchPlay} onRematch={handleNumberSearchRematch} isResponding={responding} />;
      case "number-path":
        return <NumberPathChallengeCard key={`number-path-${item.challenge.id}`} challenge={item.challenge} myProfileId={profileId} onAccept={handleNumberPathAccept} onDecline={handleNumberPathDecline} onPlay={handleNumberPathPlay} onRematch={handleNumberPathRematch} isResponding={responding} />;
      case "color-connect":
        return <ColorConnectChallengeCard key={`color-connect-${item.challenge.id}`} challenge={item.challenge} myProfileId={profileId} onAccept={handleColorConnectAccept} onDecline={handleColorConnectDecline} onPlay={handleColorConnectPlay} onRematch={handleColorConnectRematch} isResponding={responding} />;
      case "mastermind":
        return <MastermindChallengeCard key={`mastermind-${item.challenge.id}`} challenge={item.challenge} myProfileId={profileId} onAccept={handleMastermindAccept} onDecline={handleMastermindDecline} onPlay={handleMastermindPlay} onRematch={handleMastermindRematch} isResponding={responding} />;
      case "typing-rush":
        return <TypingRushChallengeCard key={`typing-rush-${item.challenge.id}`} challenge={item.challenge} myProfileId={profileId} onAccept={handleTypingRushAccept} onDecline={handleTypingRushDecline} onPlay={handleTypingRushPlay} onRematch={handleTypingRushRematch} isResponding={responding} />;
      case "shikaku":
        return <ShikakuChallengeCard key={`shikaku-${item.challenge.id}`} challenge={item.challenge} myProfileId={profileId} onAccept={handleShikakuAccept} onDecline={handleShikakuDecline} onPlay={handleShikakuPlay} onRematch={handleShikakuRematch} isResponding={responding} />;
      case "bolt-sort":
        return <BoltSortChallengeCard key={`bolt-sort-${item.challenge.id}`} challenge={item.challenge} myProfileId={profileId} onAccept={handleBoltSortAccept} onDecline={handleBoltSortDecline} onPlay={handleBoltSortPlay} onRematch={handleBoltSortRematch} isResponding={responding} />;
      case "traffic-jam":
        return <TrafficJamChallengeCard key={`traffic-jam-${item.challenge.id}`} challenge={item.challenge} myProfileId={profileId} onAccept={handleTrafficJamAccept} onDecline={handleTrafficJamDecline} onPlay={handleTrafficJamPlay} onRematch={handleTrafficJamRematch} isResponding={responding} />;
      case "parking-lot":
        return <ParkingLotChallengeCard key={`parking-lot-${item.challenge.id}`} challenge={item.challenge} myProfileId={profileId} onAccept={handleParkingLotAccept} onDecline={handleParkingLotDecline} onPlay={handleParkingLotPlay} onRematch={handleParkingLotRematch} isResponding={responding} />;
      case "animal-escape":
        return <AnimalEscapeChallengeCard key={`animal-escape-${item.challenge.id}`} challenge={item.challenge} myProfileId={profileId} onAccept={handleAnimalEscapeAccept} onDecline={handleAnimalEscapeDecline} onPlay={handleAnimalEscapePlay} onRematch={handleAnimalEscapeRematch} isResponding={responding} />;
      case "ring-sort":
        return <RingSortChallengeCard key={`ring-sort-${item.challenge.id}`} challenge={item.challenge} myProfileId={profileId} onAccept={handleRingSortAccept} onDecline={handleRingSortDecline} onPlay={handleRingSortPlay} onRematch={handleRingSortRematch} isResponding={responding} />;
      case "mahjong":
        return <MahjongChallengeCard key={`mahjong-${item.challenge.id}`} challenge={item.challenge} myProfileId={profileId} onAccept={handleMahjongAccept} onDecline={handleMahjongDecline} onPlay={handleMahjongPlay} onRematch={handleMahjongRematch} isResponding={responding} />;
      case "odd-images":
        return <OddImageChallengeCard key={`odd-images-${item.challenge.id}`} challenge={item.challenge} myProfileId={profileId} onAccept={handleOddImageAccept} onDecline={handleOddImageDecline} onPlay={handleOddImagePlay} onRematch={handleOddImageRematch} isResponding={responding} />;
      case "memory-order":
        return <MemoryOrderChallengeCard key={`memory-order-${item.challenge.id}`} challenge={item.challenge} myProfileId={profileId} onAccept={handleMemoryOrderAccept} onDecline={handleMemoryOrderDecline} onPlay={handleMemoryOrderPlay} onRematch={handleMemoryOrderRematch} isResponding={responding} />;
      case "rubiks":
        return <RubiksChallengeCard key={`rubiks-${item.challenge.id}`} challenge={item.challenge} myProfileId={profileId} onAccept={handleRubiksAccept} onDecline={handleRubiksDecline} onPlay={handleRubiksPlay} onRematch={handleRubiksRematch} isResponding={responding} />;
      case "science-quiz":
      case "maths-quiz":
      case "gk-quiz":
        return <QuizChallengeCard key={`quiz-${item.challenge.id}`} challenge={item.challenge} myProfileId={profileId} onAccept={handleQuizAccept} onDecline={handleQuizDecline} onPlay={handleQuizPlay} onRematch={handleQuizRematch} isResponding={responding} />;
    }
  };

  // For "Recent", only show the skeleton until at least one game feed has
  // returned data. A single failing/refetching endpoint must not blank the
  // whole merged list every poll cycle.
  const recentHasData =
    challenges != null || duels != null || jigsawChallenges != null || ballRollChallenges != null || mazeChallenges != null ||
    wordSearchChallenges != null || minesweeperChallenges != null ||
    slidePuzzleChallenges != null || game2048Challenges != null || jumbleChallenges != null || snakeChallenges != null || pipeConnectChallenges != null || lightConnectChallenges != null || mathsOperatorChallenges != null || aptitudeChallenges != null || boxPushChallenges != null || liquidTubeChallenges != null || ballSortChallenges != null || numberSumsChallenges != null || nonogramChallenges != null || findNumberChallenges != null || solitaireChallenges != null || spiderChallenges != null || freecellChallenges != null || pyramidChallenges != null || tripeaksChallenges != null || crescentChallenges != null || colorLoopsChallenges != null || colorFillChallenges != null || colorBallsChallenges != null || tensChallenges != null || crosswordChallenges != null || numberSearchChallenges != null || numberPathChallenges != null || colorConnectChallenges != null || mastermindChallenges != null || typingRushChallenges != null || shikakuChallenges != null || ringSortChallenges != null || boltSortChallenges != null || trafficJamChallenges != null || parkingLotChallenges != null || animalEscapeChallenges != null || mahjongChallenges != null || oddImageChallenges != null || memoryOrderChallenges != null || rubiksChallenges != null || quizChallenges != null;
  const isLoading = activeTab === "recent"
    ? !recentHasData && (challengesLoading || duelsLoading || jigsawLoading || wordSearchLoading || minesweeperLoading || slidePuzzleLoading || game2048Loading || jumbleLoading || snakeLoading || pipeConnectLoading || ballRollLoading || mazeLoading || lightConnectLoading || mathsOperatorLoading || aptitudeLoading || boxPushLoading || liquidTubeLoading || ballSortLoading || numberSumsLoading || nonogramLoading || findNumberLoading || solitaireLoading || spiderLoading || freecellLoading || pyramidLoading || tripeaksLoading || crescentLoading || colorLoopsLoading || colorFillLoading || colorBallsLoading || tensLoading || crosswordLoading || numberSearchLoading || numberPathLoading || colorConnectLoading || mastermindLoading || typingRushLoading || shikakuLoading || ringSortLoading || boltSortLoading || trafficJamLoading || parkingLotLoading || animalEscapeLoading || mahjongLoading || oddImageLoading || memoryOrderLoading || rubiksLoading || quizLoading)
    : activeTab === "sudoku" ? challengesLoading : activeTab === "memory" ? duelsLoading : activeTab === "jigsaw" ? jigsawLoading : activeTab === "word-search" ? wordSearchLoading : activeTab === "minesweeper" ? minesweeperLoading : activeTab === "slide-puzzle" ? slidePuzzleLoading : activeTab === "game-2048" ? game2048Loading : activeTab === "jumble" ? jumbleLoading : activeTab === "snake" ? snakeLoading : activeTab === "pipe-connect" ? pipeConnectLoading : activeTab === "ball-roll" ? ballRollLoading : activeTab === "maze" ? mazeLoading : activeTab === "maths-operator" ? mathsOperatorLoading : activeTab === "light-connect" ? lightConnectLoading : activeTab === "aptitude" ? aptitudeLoading : activeTab === "box-push" ? boxPushLoading : activeTab === "liquid-tube" ? liquidTubeLoading : activeTab === "ball-sort" ? ballSortLoading : activeTab === "number-sums" ? numberSumsLoading : activeTab === "nonogram" ? nonogramLoading : activeTab === "find-number" ? findNumberLoading : activeTab === "solitaire" ? solitaireLoading : activeTab === "spider" ? spiderLoading : activeTab === "freecell" ? freecellLoading : activeTab === "pyramid" ? pyramidLoading : activeTab === "tripeaks" ? tripeaksLoading : activeTab === "crescent" ? crescentLoading : activeTab === "color-loops" ? colorLoopsLoading : activeTab === "color-fill" ? colorFillLoading : activeTab === "color-balls" ? colorBallsLoading : activeTab === "tens" ? tensLoading : activeTab === "crossword" ? crosswordLoading : activeTab === "number-search" ? numberSearchLoading : activeTab === "number-path" ? numberPathLoading : activeTab === "color-connect" ? colorConnectLoading : activeTab === "mastermind" ? mastermindLoading : activeTab === "typing-rush" ? typingRushLoading : activeTab === "shikaku" ? shikakuLoading : activeTab === "ring-sort" ? ringSortLoading : activeTab === "bolt-sort" ? boltSortLoading : activeTab === "traffic-jam" ? trafficJamLoading : activeTab === "parking-lot" ? parkingLotLoading : activeTab === "animal-escape" ? animalEscapeLoading : activeTab === "mahjong" ? mahjongLoading : activeTab === "odd-images" ? oddImageLoading : activeTab === "memory-order" ? memoryOrderLoading : activeTab === "rubiks" ? rubiksLoading : quizLoading;

  const activeQuizSubject = quizSubjectForGameId(activeTab);
  const quizTabChallenges = activeQuizSubject ? (quizChallenges ?? []).filter((c) => c.subject === activeQuizSubject) : [];
  const quizTabPending = quizTabChallenges.filter((c) => c.status === "pending" && c.challengedId === profileId);
  const quizTabActive = quizTabChallenges.filter((c) => c.status === "accepted");
  const quizTabOutgoing = quizTabChallenges.filter((c) => c.status === "pending" && c.challengerId === profileId);
  const quizTabFinished = quizTabChallenges.filter((c) => c.status === "completed" || c.status === "declined" || c.status === "expired");
  const activeQuizSubjectConfig = activeQuizSubject ? QUIZ_SUBJECTS[activeQuizSubject] : null;

  return (
    <div className="max-w-2xl md:max-w-3xl lg:max-w-6xl mx-auto w-full space-y-6 animate-in fade-in duration-500">
      <div className="font-size-mobile-safe flex items-center justify-between gap-3 bg-card rounded-2xl px-5 py-4 border border-border">
        <div className="space-y-0.5 min-w-0 flex-1">
          <h1 className="text-2xl sm:text-3xl font-serif font-bold tracking-tight leading-tight">
            Challenges
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Beat your opponent&apos;s score to win 10 gems. Unaccepted challenges expire after 7 days and disappear 7 days later; accepted but unfinished challenges expire 14 days after being sent.
          </p>
        </div>
        <div className="font-size-mobile-actions flex items-center gap-1.5 shrink-0">
          <Button size="sm" className="gap-1.5" onClick={openNewChallenge}>
            <Swords className="w-4 h-4" />
            Challenge
          </Button>
        </div>
      </div>

      {/* Game selector */}
      <div className="flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2">
        <span className="flex shrink-0 items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          <Swords className="h-3.5 w-3.5" /> Challenges
        </span>
        <GameCombobox
          value={activeTab}
          onChange={(value) => setActiveTab(value as ChallengeTab)}
          ariaLabel="Challenge game"
          triggerClassName="h-9 flex-1 bg-background"
          options={[
            { value: "recent", label: "Recent", hint: totalAlert > 0 ? `(${totalAlert})` : undefined, icon: <Clock className="h-4 w-4 shrink-0 text-muted-foreground" /> },
            ...([
              ["sudoku", "Sudoku", sudokuAlert],
              ["game-2048", "2048", game2048Alert],
              ["maths-operator", "Maths Operator", mathsOperatorAlert],
              ["word-search", "Word Search", wordSearchAlert],
              ["jumble", "Jumble Words", jumbleAlert],
              ["memory", "Memory Match", memoryAlert],
              ["memory-order", "Memory Order", memoryOrderAlert],
              ["odd-images", "Odd Images", oddImageAlert],
              ["jigsaw", "Jigsaw", jigsawAlert],
              ["slide-puzzle", "Slide Puzzle", slidePuzzleAlert],
              ["pipe-connect", "Pipe Connect", pipeConnectAlert],
              ["ball-roll", "Ball Roll", ballRollAlert],
              ["maze", "Maze", mazeAlert],
              ["light-connect", "Light Connect", lightConnectAlert],
              ["box-push", "Box Push", boxPushAlert],
              ["liquid-tube", "Liquid Tube", liquidTubeAlert],
              ["ball-sort", "Ball Sort", ballSortAlert],
              ["number-sums", "Number Sums", numberSumsAlert],
              ["nonogram", "Nonogram", nonogramAlert],
              ["find-number", "Find the Number", findNumberAlert],
              ["solitaire", "Solitaire", solitaireAlert],
              ["spider", "Spider Solitaire", spiderAlert],
              ["freecell", "FreeCell Solitaire", freecellAlert],
      ["pyramid", "Pyramid Solitaire", pyramidAlert],
      ["tripeaks", "Tripeaks Solitaire", tripeaksAlert],
      ["crescent", "Crescent Solitaire", crescentAlert],
              ["color-loops", "Color Loops", colorLoopsAlert],
              ["color-fill", "Color Fill", colorFillAlert],
              ["color-balls", "Color Balls", colorBallsAlert],
              ["tens", "Tens", tensAlert],
              ["crossword", "Crossword", crosswordAlert],
              ["number-search", "Number Search", numberSearchAlert],
              ["number-path", "Number Path", numberPathAlert],
              ["color-connect", "Color Connect", colorConnectAlert],
              ["mastermind", "Mastermind", mastermindAlert],
              ["typing-rush", "Typing Rush", typingRushAlert],
              ["shikaku", "Shikaku", shikakuAlert],
              ["ring-sort", "Ring Sort", ringSortAlert],
              ["bolt-sort", "Bolt Sort", boltSortAlert],
              ["traffic-jam", "Traffic Jam", trafficJamAlert],
              ["parking-lot", "Parking Lot", parkingLotAlert],
              ["animal-escape", "Animal Escape", animalEscapeAlert],
              ["mahjong", "Mahjong Solitaire", mahjongAlert],
              ["minesweeper", "Minesweeper", minesweeperAlert],
              ["snake", "Snake", snakeAlert],
              ["rubiks", "Rubik's Cube", rubiksAlert],
              ["aptitude", "Aptitude", aptitudeAlert],
            ] as const).filter((entry) => (RUBIKS_VISIBLE || entry[0] !== "rubiks") && (BOLT_SORT_VISIBLE || entry[0] !== "bolt-sort")).sort((a, b) => categoryRank(a[0]) - categoryRank(b[0])).map(([id, label, alert]) => {
              const Icon = GAME_ICONS[id];
              const category = gameCategoryFor(id);
              return { value: id, label, hint: alert > 0 ? `(${alert})` : undefined, group: category ? GAME_CATEGORY_LABELS[category] : undefined, icon: <Icon className={`h-4 w-4 shrink-0 ${gameIconColor(id)}`} /> };
            }),
            ...(Object.keys(QUIZ_SUBJECTS) as QuizSubject[]).map((id) => {
              const gameId = quizGameId(id);
              const Icon = GAME_ICONS[gameId];
              const subject = QUIZ_SUBJECTS[id];
              const alert = quizAlertFor(id);
              return { value: gameId, label: subject.shortName, hint: alert > 0 ? `(${alert})` : undefined, group: GAME_CATEGORY_LABELS.quiz, icon: <Icon className={`h-4 w-4 shrink-0 ${gameIconColor(gameId)}`} /> };
            }),
          ]}
        />
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
      ) : activeTab === "recent" ? (
        <div className="space-y-3">
          {recentItems.length > 0 ? (
            <>
              <h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border border-border rounded-lg px-3 py-1.5 w-fit shadow-sm">
                <Clock className="h-3.5 w-3.5" /> Recent activity ({recentItems.length})
              </h2>
              {recentItems.map((item) => renderRecentCard(item))}
            </>
          ) : (
            <Card>
              <CardContent className="pt-10 pb-10 flex flex-col items-center gap-3 text-center">
                <Swords className="w-12 h-12 text-muted-foreground/30" />
                <p className="font-semibold text-lg">No challenges yet</p>
                <p className="text-sm text-muted-foreground max-w-xs">
                  Challenge another player in any game — Sudoku, Memory Match, Jigsaw, Word Search, Minesweeper, Slide Puzzle, 2048, Jumble Words, Snake, Maze, Pipe Connect, Ball Roll, Maths Operator, Light Connect, Aptitude, Box Push, Liquid Tube, Ball Sort, Number Sums, Nonogram, Find the Number, Solitaire, Spider Solitaire, FreeCell Solitaire, Pyramid Solitaire, Tripeaks Solitaire, Crescent Solitaire, Color Loops, Color Fill, Color Balls, Tens, Crossword, Number Search, Number Path, Color Connect, Mastermind, Typing Rush, Shikaku, Ring Sort, Traffic Jam, Parking Lot, Animal Escape, Odd Images, Memory Order, Mahjong Solitaire, or the quizzes. Winner takes 10 gems!
                </p>
                <Button className="mt-2 gap-2" onClick={openNewChallenge}>
                  <Swords className="w-4 h-4" /> Send your first challenge
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      ) : activeTab === "sudoku" ? (
        <div className="space-y-6">
          {pending.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border border-border rounded-lg px-3 py-1.5 w-fit shadow-sm">
                <div className="w-2 h-2 rounded-full bg-yellow-400 animate-pulse" />{" "}
                Waiting for you ({pending.length})
              </h2>
              {pending.map((c) => (
                <ChallengeCard
                  key={c.id}
                  challenge={c}
                  myProfileId={profileId}
                  onAccept={handleAccept}
                  onDecline={handleDecline}
                  onPlay={handlePlay}
                   onRematch={handleSudokuRematch}
                  onShare={handleShare}
                  isResponding={respondingId === c.id}
                />
              ))}
            </section>
          )}
          {active.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border border-border rounded-lg px-3 py-1.5 w-fit shadow-sm">
                <div className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />{" "}
                In Progress ({active.length})
              </h2>
              {active.map((c) => (
                <ChallengeCard
                  key={c.id}
                  challenge={c}
                  myProfileId={profileId}
                  onAccept={handleAccept}
                  onDecline={handleDecline}
                  onPlay={handlePlay}
                   onRematch={handleSudokuRematch}
                  onShare={handleShare}
                  isResponding={respondingId === c.id}
                />
              ))}
            </section>
          )}
          {outgoing.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border border-border rounded-lg px-3 py-1.5 w-fit shadow-sm">
                <Clock className="w-3.5 h-3.5" /> Waiting for them (
                {outgoing.length})
              </h2>
              {outgoing.map((c) => (
                <ChallengeCard
                  key={c.id}
                  challenge={c}
                  myProfileId={profileId}
                  onAccept={handleAccept}
                  onDecline={handleDecline}
                  onPlay={handlePlay}
                   onRematch={handleSudokuRematch}
                  onShare={handleShare}
                  isResponding={respondingId === c.id}
                />
              ))}
            </section>
          )}
          {finished.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border border-border rounded-lg px-3 py-1.5 w-fit shadow-sm">
                <CheckCircle2 className="w-3.5 h-3.5" /> Finished
              </h2>
              {finished.map((c) => (
                <ChallengeCard
                  key={c.id}
                  challenge={c}
                  myProfileId={profileId}
                  onAccept={handleAccept}
                  onDecline={handleDecline}
                  onPlay={handlePlay}
                   onRematch={handleSudokuRematch}
                  onShare={handleShare}
                  isResponding={false}
                />
              ))}
            </section>
          )}
          {(!challenges || challenges.length === 0) && (
            <Card>
              <CardContent className="pt-10 pb-10 flex flex-col items-center gap-3 text-center">
                <Swords className="w-12 h-12 text-muted-foreground/30" />
                <p className="font-semibold text-lg">
                  No Sudoku challenges yet
                </p>
                <p className="text-sm text-muted-foreground max-w-xs">
                  Challenge another player to a head-to-head Sudoku battle.
                  Winner takes 10 gems!
                </p>
                <Button className="mt-2 gap-2" onClick={openNewChallenge}>
                  <Swords className="w-4 h-4" /> Send your first challenge
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      ) : activeTab === "word-search" ? (
        <div className="space-y-6">
          {wordSearchPending.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-yellow-400 animate-pulse"/>Waiting for you ({wordSearchPending.length})</h2>{wordSearchPending.map((challenge) => <WordSearchChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleWordSearchAccept} onDecline={handleWordSearchDecline} onPlay={handleWordSearchPlay} isResponding={respondingId === challenge.id}/>)}</section>}
          {wordSearchActive.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-blue-400 animate-pulse"/>In Progress ({wordSearchActive.length})</h2>{wordSearchActive.map((challenge) => <WordSearchChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleWordSearchAccept} onDecline={handleWordSearchDecline} onPlay={handleWordSearchPlay} isResponding={respondingId === challenge.id}/>)}</section>}
          {wordSearchOutgoing.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><Clock className="h-3.5 w-3.5"/>Waiting for them ({wordSearchOutgoing.length})</h2>{wordSearchOutgoing.map((challenge) => <WordSearchChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleWordSearchAccept} onDecline={handleWordSearchDecline} onPlay={handleWordSearchPlay} isResponding={respondingId === challenge.id}/>)}</section>}
          {wordSearchFinished.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><CheckCircle2 className="h-3.5 w-3.5"/>Finished</h2>{wordSearchFinished.map((challenge) => <WordSearchChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleWordSearchAccept} onDecline={handleWordSearchDecline} onPlay={handleWordSearchPlay} isResponding={false}/>)}</section>}
          {(!wordSearchChallenges || wordSearchChallenges.length === 0) && <Card><CardContent className="flex flex-col items-center gap-3 pb-10 pt-10 text-center"><Search className="h-12 w-12 text-muted-foreground/30"/><p className="text-lg font-semibold">No Word Search challenges yet</p><p className="max-w-xs text-sm text-muted-foreground">Challenge a player to find words in the same puzzle and compare points.</p><Button className="mt-2 gap-2 bg-violet-600 hover:bg-violet-700" onClick={openNewChallenge}><Swords className="h-4 w-4"/>Send a Word Search challenge</Button></CardContent></Card>}
        </div>
      ) : activeTab === "minesweeper" ? (
        <div className="space-y-6">
          {minesweeperPending.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-yellow-400 animate-pulse"/>Waiting for you ({minesweeperPending.length})</h2>{minesweeperPending.map((challenge) => <MinesweeperChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleMinesweeperAccept} onDecline={handleMinesweeperDecline} onPlay={handleMinesweeperPlay} onRematch={handleMinesweeperRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {minesweeperActive.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-blue-400 animate-pulse"/>In Progress ({minesweeperActive.length})</h2>{minesweeperActive.map((challenge) => <MinesweeperChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleMinesweeperAccept} onDecline={handleMinesweeperDecline} onPlay={handleMinesweeperPlay} onRematch={handleMinesweeperRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {minesweeperOutgoing.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><Clock className="h-3.5 w-3.5"/>Waiting for them ({minesweeperOutgoing.length})</h2>{minesweeperOutgoing.map((challenge) => <MinesweeperChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleMinesweeperAccept} onDecline={handleMinesweeperDecline} onPlay={handleMinesweeperPlay} onRematch={handleMinesweeperRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {minesweeperFinished.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><CheckCircle2 className="h-3.5 w-3.5"/>Finished</h2>{minesweeperFinished.map((challenge) => <MinesweeperChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleMinesweeperAccept} onDecline={handleMinesweeperDecline} onPlay={handleMinesweeperPlay} onRematch={handleMinesweeperRematch} isResponding={false}/>)}</section>}
          {(!minesweeperChallenges || minesweeperChallenges.length === 0) && <Card><CardContent className="flex flex-col items-center gap-3 pb-10 pt-10 text-center"><Bomb className="h-12 w-12 text-muted-foreground/30"/><p className="text-lg font-semibold">No Minesweeper challenges yet</p><p className="max-w-xs text-sm text-muted-foreground">Challenge a player to clear the same minefield and compare points.</p><Button className="mt-2 gap-2 bg-emerald-600 hover:bg-emerald-700" onClick={openNewChallenge}><Swords className="h-4 w-4"/>Send a Minesweeper challenge</Button></CardContent></Card>}
        </div>
      ) : activeTab === "slide-puzzle" ? (
        <div className="space-y-6">
          {slidePuzzlePending.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-yellow-400 animate-pulse"/>Waiting for you ({slidePuzzlePending.length})</h2>{slidePuzzlePending.map((challenge) => <SlidePuzzleChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleSlidePuzzleAccept} onDecline={handleSlidePuzzleDecline} onPlay={handleSlidePuzzlePlay} onRematch={handleSlidePuzzleRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {slidePuzzleActive.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-blue-400 animate-pulse"/>In Progress ({slidePuzzleActive.length})</h2>{slidePuzzleActive.map((challenge) => <SlidePuzzleChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleSlidePuzzleAccept} onDecline={handleSlidePuzzleDecline} onPlay={handleSlidePuzzlePlay} onRematch={handleSlidePuzzleRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {slidePuzzleOutgoing.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><Clock className="h-3.5 w-3.5"/>Waiting for them ({slidePuzzleOutgoing.length})</h2>{slidePuzzleOutgoing.map((challenge) => <SlidePuzzleChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleSlidePuzzleAccept} onDecline={handleSlidePuzzleDecline} onPlay={handleSlidePuzzlePlay} onRematch={handleSlidePuzzleRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {slidePuzzleFinished.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><CheckCircle2 className="h-3.5 w-3.5"/>Finished</h2>{slidePuzzleFinished.map((challenge) => <SlidePuzzleChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleSlidePuzzleAccept} onDecline={handleSlidePuzzleDecline} onPlay={handleSlidePuzzlePlay} onRematch={handleSlidePuzzleRematch} isResponding={false}/>)}</section>}
          {(!slidePuzzleChallenges || slidePuzzleChallenges.length === 0) && <Card><CardContent className="flex flex-col items-center gap-3 pb-10 pt-10 text-center"><Grid3x3 className="h-12 w-12 text-muted-foreground/30"/><p className="text-lg font-semibold">No Slide Puzzle challenges yet</p><p className="max-w-xs text-sm text-muted-foreground">Challenge a player to solve the same scramble and compare points.</p><Button className="mt-2 gap-2 bg-sky-600 hover:bg-sky-700" onClick={openNewChallenge}><Swords className="h-4 w-4"/>Send a Slide Puzzle challenge</Button></CardContent></Card>}
        </div>
      ) : activeTab === "game-2048" ? (
        <div className="space-y-6">
          {game2048Pending.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-yellow-400 animate-pulse"/>Waiting for you ({game2048Pending.length})</h2>{game2048Pending.map((challenge) => <Game2048ChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleGame2048Accept} onDecline={handleGame2048Decline} onPlay={handleGame2048Play} onRematch={handleGame2048Rematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {game2048Active.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-blue-400 animate-pulse"/>In Progress ({game2048Active.length})</h2>{game2048Active.map((challenge) => <Game2048ChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleGame2048Accept} onDecline={handleGame2048Decline} onPlay={handleGame2048Play} onRematch={handleGame2048Rematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {game2048Outgoing.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><Clock className="h-3.5 w-3.5"/>Waiting for them ({game2048Outgoing.length})</h2>{game2048Outgoing.map((challenge) => <Game2048ChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleGame2048Accept} onDecline={handleGame2048Decline} onPlay={handleGame2048Play} onRematch={handleGame2048Rematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {game2048Finished.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><CheckCircle2 className="h-3.5 w-3.5"/>Finished</h2>{game2048Finished.map((challenge) => <Game2048ChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleGame2048Accept} onDecline={handleGame2048Decline} onPlay={handleGame2048Play} onRematch={handleGame2048Rematch} isResponding={false}/>)}</section>}
          {(!game2048Challenges || game2048Challenges.length === 0) && <Card><CardContent className="flex flex-col items-center gap-3 pb-10 pt-10 text-center"><Grid3x3 className="h-12 w-12 text-muted-foreground/30"/><p className="text-lg font-semibold">No 2048 challenges yet</p><p className="max-w-xs text-sm text-muted-foreground">Challenge a player to merge tiles on the same board and compare points.</p><Button className="mt-2 gap-2 bg-orange-600 hover:bg-orange-700" onClick={openNewChallenge}><Swords className="h-4 w-4"/>Send a 2048 challenge</Button></CardContent></Card>}
        </div>
      ) : activeTab === "jumble" ? (
        <div className="space-y-6">
          {jumblePending.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-yellow-400 animate-pulse"/>Waiting for you ({jumblePending.length})</h2>{jumblePending.map((challenge) => <JumbleChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleJumbleAccept} onDecline={handleJumbleDecline} onPlay={handleJumblePlay} onRematch={handleJumbleRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {jumbleActive.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-blue-400 animate-pulse"/>In Progress ({jumbleActive.length})</h2>{jumbleActive.map((challenge) => <JumbleChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleJumbleAccept} onDecline={handleJumbleDecline} onPlay={handleJumblePlay} onRematch={handleJumbleRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {jumbleOutgoing.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><Clock className="h-3.5 w-3.5"/>Waiting for them ({jumbleOutgoing.length})</h2>{jumbleOutgoing.map((challenge) => <JumbleChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleJumbleAccept} onDecline={handleJumbleDecline} onPlay={handleJumblePlay} onRematch={handleJumbleRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {jumbleFinished.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><CheckCircle2 className="h-3.5 w-3.5"/>Finished</h2>{jumbleFinished.map((challenge) => <JumbleChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleJumbleAccept} onDecline={handleJumbleDecline} onPlay={handleJumblePlay} onRematch={handleJumbleRematch} isResponding={false}/>)}</section>}
          {(!jumbleChallenges || jumbleChallenges.length === 0) && <Card><CardContent className="flex flex-col items-center gap-3 pb-10 pt-10 text-center"><LayoutGrid className="h-12 w-12 text-muted-foreground/30"/><p className="text-lg font-semibold">No Jumble Words challenges yet</p><p className="max-w-xs text-sm text-muted-foreground">Challenge a player to unscramble the same words and compare points.</p><Button className="mt-2 gap-2 bg-cyan-600 hover:bg-cyan-700" onClick={openNewChallenge}><Swords className="h-4 w-4"/>Send a Jumble Words challenge</Button></CardContent></Card>}
        </div>
      ) : activeTab === "snake" ? (
        <div className="space-y-6">
          {snakePending.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-yellow-400 animate-pulse"/>Waiting for you ({snakePending.length})</h2>{snakePending.map((challenge) => <SnakeChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleSnakeAccept} onDecline={handleSnakeDecline} onPlay={handleSnakePlay} onRematch={handleSnakeRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {snakeActive.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-blue-400 animate-pulse"/>In Progress ({snakeActive.length})</h2>{snakeActive.map((challenge) => <SnakeChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleSnakeAccept} onDecline={handleSnakeDecline} onPlay={handleSnakePlay} onRematch={handleSnakeRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {snakeOutgoing.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><Clock className="h-3.5 w-3.5"/>Waiting for them ({snakeOutgoing.length})</h2>{snakeOutgoing.map((challenge) => <SnakeChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleSnakeAccept} onDecline={handleSnakeDecline} onPlay={handleSnakePlay} onRematch={handleSnakeRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {snakeFinished.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><CheckCircle2 className="h-3.5 w-3.5"/>Finished</h2>{snakeFinished.map((challenge) => <SnakeChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleSnakeAccept} onDecline={handleSnakeDecline} onPlay={handleSnakePlay} onRematch={handleSnakeRematch} isResponding={false}/>)}</section>}
          {(!snakeChallenges || snakeChallenges.length === 0) && <Card><CardContent className="flex flex-col items-center gap-3 pb-10 pt-10 text-center"><LayoutGrid className="h-12 w-12 text-muted-foreground/30"/><p className="text-lg font-semibold">No Snake challenges yet</p><p className="max-w-xs text-sm text-muted-foreground">Challenge a player to eat the same food and compare points.</p><Button className="mt-2 gap-2 bg-green-600 hover:bg-green-700" onClick={openNewChallenge}><Swords className="h-4 w-4"/>Send a Snake challenge</Button></CardContent></Card>}
        </div>
      ) : activeTab === "pipe-connect" ? (
        <div className="space-y-6">
          {pipeConnectPending.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-yellow-400 animate-pulse"/>Waiting for you ({pipeConnectPending.length})</h2>{pipeConnectPending.map((challenge) => <PipeConnectChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handlePipeConnectAccept} onDecline={handlePipeConnectDecline} onPlay={handlePipeConnectPlay} onRematch={handlePipeConnectRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {pipeConnectActive.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-blue-400 animate-pulse"/>In Progress ({pipeConnectActive.length})</h2>{pipeConnectActive.map((challenge) => <PipeConnectChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handlePipeConnectAccept} onDecline={handlePipeConnectDecline} onPlay={handlePipeConnectPlay} onRematch={handlePipeConnectRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {pipeConnectOutgoing.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><Clock className="h-3.5 w-3.5"/>Waiting for them ({pipeConnectOutgoing.length})</h2>{pipeConnectOutgoing.map((challenge) => <PipeConnectChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handlePipeConnectAccept} onDecline={handlePipeConnectDecline} onPlay={handlePipeConnectPlay} onRematch={handlePipeConnectRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {pipeConnectFinished.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><CheckCircle2 className="h-3.5 w-3.5"/>Finished</h2>{pipeConnectFinished.map((challenge) => <PipeConnectChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handlePipeConnectAccept} onDecline={handlePipeConnectDecline} onPlay={handlePipeConnectPlay} onRematch={handlePipeConnectRematch} isResponding={false}/>)}</section>}
          {(!pipeConnectChallenges || pipeConnectChallenges.length === 0) && <Card><CardContent className="flex flex-col items-center gap-3 pb-10 pt-10 text-center"><LayoutGrid className="h-12 w-12 text-muted-foreground/30"/><p className="text-lg font-semibold">No Pipe Connect challenges yet</p><p className="max-w-xs text-sm text-muted-foreground">Challenge a player to solve the same pipeline and compare points.</p><Button className="mt-2 gap-2 bg-sky-600 hover:bg-sky-700" onClick={openNewChallenge}><Swords className="h-4 w-4"/>Send a Pipe Connect challenge</Button></CardContent></Card>}
        </div>
      ) : activeTab === "ball-roll" ? (
        <div className="space-y-6">
          {ballRollPending.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-yellow-400 animate-pulse"/>Waiting for you ({ballRollPending.length})</h2>{ballRollPending.map((challenge) => <BallRollChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleBallRollAccept} onDecline={handleBallRollDecline} onPlay={handleBallRollPlay} onRematch={handleBallRollRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {ballRollActive.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-blue-400 animate-pulse"/>In Progress ({ballRollActive.length})</h2>{ballRollActive.map((challenge) => <BallRollChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleBallRollAccept} onDecline={handleBallRollDecline} onPlay={handleBallRollPlay} onRematch={handleBallRollRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {ballRollOutgoing.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><Clock className="h-3.5 w-3.5"/>Waiting for them ({ballRollOutgoing.length})</h2>{ballRollOutgoing.map((challenge) => <BallRollChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleBallRollAccept} onDecline={handleBallRollDecline} onPlay={handleBallRollPlay} onRematch={handleBallRollRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {ballRollFinished.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><CheckCircle2 className="h-3.5 w-3.5"/>Finished</h2>{ballRollFinished.map((challenge) => <BallRollChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleBallRollAccept} onDecline={handleBallRollDecline} onPlay={handleBallRollPlay} onRematch={handleBallRollRematch} isResponding={false}/>)}</section>}
          {(!ballRollChallenges || ballRollChallenges.length === 0) && <Card><CardContent className="flex flex-col items-center gap-3 pb-10 pt-10 text-center"><LayoutGrid className="h-12 w-12 text-muted-foreground/30"/><p className="text-lg font-semibold">No Ball Roll challenges yet</p><p className="max-w-xs text-sm text-muted-foreground">Challenge a player to solve the same pipe-rotation puzzle and compare scores.</p><Button className="mt-2 gap-2 bg-emerald-600 hover:bg-emerald-700" onClick={openNewChallenge}><Swords className="h-4 w-4"/>Send a Ball Roll challenge</Button></CardContent></Card>}
        </div>
      ) : activeTab === "maze" ? (
        <div className="space-y-6">
          {mazePending.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-yellow-400 animate-pulse"/>Waiting for you ({mazePending.length})</h2>{mazePending.map((challenge) => <MazeChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleMazeAccept} onDecline={handleMazeDecline} onPlay={handleMazePlay} onRematch={handleMazeRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {mazeActive.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-blue-400 animate-pulse"/>In Progress ({mazeActive.length})</h2>{mazeActive.map((challenge) => <MazeChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleMazeAccept} onDecline={handleMazeDecline} onPlay={handleMazePlay} onRematch={handleMazeRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {mazeOutgoing.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><Clock className="h-3.5 w-3.5"/>Waiting for them ({mazeOutgoing.length})</h2>{mazeOutgoing.map((challenge) => <MazeChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleMazeAccept} onDecline={handleMazeDecline} onPlay={handleMazePlay} onRematch={handleMazeRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {mazeFinished.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><CheckCircle2 className="h-3.5 w-3.5"/>Finished</h2>{mazeFinished.map((challenge) => <MazeChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleMazeAccept} onDecline={handleMazeDecline} onPlay={handleMazePlay} onRematch={handleMazeRematch} isResponding={false}/>)}</section>}
          {(!mazeChallenges || mazeChallenges.length === 0) && <Card><CardContent className="flex flex-col items-center gap-3 pb-10 pt-10 text-center"><LayoutGrid className="h-12 w-12 text-muted-foreground/30"/><p className="text-lg font-semibold">No Maze challenges yet</p><p className="max-w-xs text-sm text-muted-foreground">Challenge a player to solve the same maze and compare scores.</p><Button className="mt-2 gap-2 bg-teal-600 hover:bg-teal-700" onClick={openNewChallenge}><Swords className="h-4 w-4"/>Send a Maze challenge</Button></CardContent></Card>}
        </div>
      ) : activeTab === "maths-operator" ? (
        <div className="space-y-6">
          {mathsOperatorPending.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-yellow-400 animate-pulse"/>Waiting for you ({mathsOperatorPending.length})</h2>{mathsOperatorPending.map((challenge) => <MathsOperatorChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleMathsOperatorAccept} onDecline={handleMathsOperatorDecline} onPlay={handleMathsOperatorPlay} onRematch={handleMathsOperatorRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {mathsOperatorActive.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-blue-400 animate-pulse"/>In Progress ({mathsOperatorActive.length})</h2>{mathsOperatorActive.map((challenge) => <MathsOperatorChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleMathsOperatorAccept} onDecline={handleMathsOperatorDecline} onPlay={handleMathsOperatorPlay} onRematch={handleMathsOperatorRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {mathsOperatorOutgoing.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><Clock className="h-3.5 w-3.5"/>Waiting for them ({mathsOperatorOutgoing.length})</h2>{mathsOperatorOutgoing.map((challenge) => <MathsOperatorChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleMathsOperatorAccept} onDecline={handleMathsOperatorDecline} onPlay={handleMathsOperatorPlay} onRematch={handleMathsOperatorRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {mathsOperatorFinished.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><CheckCircle2 className="h-3.5 w-3.5"/>Finished</h2>{mathsOperatorFinished.map((challenge) => <MathsOperatorChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleMathsOperatorAccept} onDecline={handleMathsOperatorDecline} onPlay={handleMathsOperatorPlay} onRematch={handleMathsOperatorRematch} isResponding={false}/>)}</section>}
          {(!mathsOperatorChallenges || mathsOperatorChallenges.length === 0) && <Card><CardContent className="flex flex-col items-center gap-3 pb-10 pt-10 text-center"><Calculator className="h-12 w-12 text-muted-foreground/30"/><p className="text-lg font-semibold">No Maths Operator challenges yet</p><p className="max-w-xs text-sm text-muted-foreground">Challenge a player to solve the same equations and compare points.</p><Button className="mt-2 gap-2 bg-indigo-600 hover:bg-indigo-700" onClick={openNewChallenge}><Swords className="h-4 w-4"/>Send a Maths Operator challenge</Button></CardContent></Card>}
        </div>
      ) : activeTab === "light-connect" ? (
        <div className="space-y-6">
          {lightConnectPending.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-yellow-400 animate-pulse"/>Waiting for you ({lightConnectPending.length})</h2>{lightConnectPending.map((challenge) => <LightConnectChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleLightConnectAccept} onDecline={handleLightConnectDecline} onPlay={handleLightConnectPlay} onRematch={handleLightConnectRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {lightConnectActive.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-blue-400 animate-pulse"/>In Progress ({lightConnectActive.length})</h2>{lightConnectActive.map((challenge) => <LightConnectChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleLightConnectAccept} onDecline={handleLightConnectDecline} onPlay={handleLightConnectPlay} onRematch={handleLightConnectRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {lightConnectOutgoing.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><Clock className="h-3.5 w-3.5"/>Waiting for them ({lightConnectOutgoing.length})</h2>{lightConnectOutgoing.map((challenge) => <LightConnectChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleLightConnectAccept} onDecline={handleLightConnectDecline} onPlay={handleLightConnectPlay} onRematch={handleLightConnectRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {lightConnectFinished.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><CheckCircle2 className="h-3.5 w-3.5"/>Finished</h2>{lightConnectFinished.map((challenge) => <LightConnectChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleLightConnectAccept} onDecline={handleLightConnectDecline} onPlay={handleLightConnectPlay} onRematch={handleLightConnectRematch} isResponding={false}/>)}</section>}
          {(!lightConnectChallenges || lightConnectChallenges.length === 0) && <Card><CardContent className="flex flex-col items-center gap-3 pb-10 pt-10 text-center"><LayoutGrid className="h-12 w-12 text-muted-foreground/30"/><p className="text-lg font-semibold">No Light Connect challenges yet</p><p className="max-w-xs text-sm text-muted-foreground">Challenge a player to light every bulb on the same wiring and compare points.</p><Button className="mt-2 gap-2 bg-amber-500 hover:bg-amber-600" onClick={openNewChallenge}><Swords className="h-4 w-4"/>Send a Light Connect challenge</Button></CardContent></Card>}
        </div>
      ) : activeTab === "aptitude" ? (
        <div className="space-y-6">
          {aptitudePending.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-yellow-400 animate-pulse"/>Waiting for you ({aptitudePending.length})</h2>{aptitudePending.map((challenge) => <AptitudeChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleAptitudeAccept} onDecline={handleAptitudeDecline} onPlay={handleAptitudePlay} onRematch={handleAptitudeRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {aptitudeActive.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-blue-400 animate-pulse"/>In Progress ({aptitudeActive.length})</h2>{aptitudeActive.map((challenge) => <AptitudeChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleAptitudeAccept} onDecline={handleAptitudeDecline} onPlay={handleAptitudePlay} onRematch={handleAptitudeRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {aptitudeOutgoing.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><Clock className="h-3.5 w-3.5"/>Waiting for them ({aptitudeOutgoing.length})</h2>{aptitudeOutgoing.map((challenge) => <AptitudeChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleAptitudeAccept} onDecline={handleAptitudeDecline} onPlay={handleAptitudePlay} onRematch={handleAptitudeRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {aptitudeFinished.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><CheckCircle2 className="h-3.5 w-3.5"/>Finished</h2>{aptitudeFinished.map((challenge) => <AptitudeChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleAptitudeAccept} onDecline={handleAptitudeDecline} onPlay={handleAptitudePlay} onRematch={handleAptitudeRematch} isResponding={false}/>)}</section>}
          {(!aptitudeChallenges || aptitudeChallenges.length === 0) && <Card><CardContent className="flex flex-col items-center gap-3 pb-10 pt-10 text-center"><Brain className="h-12 w-12 text-muted-foreground/30"/><p className="text-lg font-semibold">No Aptitude challenges yet</p><p className="max-w-xs text-sm text-muted-foreground">Challenge a player to solve the same questions and compare points.</p><Button className="mt-2 gap-2 bg-purple-600 hover:bg-purple-700" onClick={openNewChallenge}><Swords className="h-4 w-4"/>Send an Aptitude challenge</Button></CardContent></Card>}
        </div>
      ) : activeTab === "box-push" ? (
        <div className="space-y-6">
          {boxPushPending.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-yellow-400 animate-pulse"/>Waiting for you ({boxPushPending.length})</h2>{boxPushPending.map((challenge) => <BoxPushChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleBoxPushAccept} onDecline={handleBoxPushDecline} onPlay={handleBoxPushPlay} onRematch={handleBoxPushRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {boxPushActive.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-blue-400 animate-pulse"/>In Progress ({boxPushActive.length})</h2>{boxPushActive.map((challenge) => <BoxPushChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleBoxPushAccept} onDecline={handleBoxPushDecline} onPlay={handleBoxPushPlay} onRematch={handleBoxPushRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {boxPushOutgoing.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><Clock className="h-3.5 w-3.5"/>Waiting for them ({boxPushOutgoing.length})</h2>{boxPushOutgoing.map((challenge) => <BoxPushChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleBoxPushAccept} onDecline={handleBoxPushDecline} onPlay={handleBoxPushPlay} onRematch={handleBoxPushRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {boxPushFinished.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><CheckCircle2 className="h-3.5 w-3.5"/>Finished</h2>{boxPushFinished.map((challenge) => <BoxPushChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleBoxPushAccept} onDecline={handleBoxPushDecline} onPlay={handleBoxPushPlay} onRematch={handleBoxPushRematch} isResponding={false}/>)}</section>}
          {(!boxPushChallenges || boxPushChallenges.length === 0) && <Card><CardContent className="flex flex-col items-center gap-3 pb-10 pt-10 text-center"><LayoutGrid className="h-12 w-12 text-muted-foreground/30"/><p className="text-lg font-semibold">No Box Push challenges yet</p><p className="max-w-xs text-sm text-muted-foreground">Challenge a player to solve the same puzzle and compare points.</p><Button className="mt-2 gap-2 bg-lime-600 hover:bg-lime-700" onClick={openNewChallenge}><Swords className="h-4 w-4"/>Send a Box Push challenge</Button></CardContent></Card>}
        </div>
      ) : activeTab === "liquid-tube" ? (
        <div className="space-y-6">
          {liquidTubePending.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-yellow-400 animate-pulse"/>Waiting for you ({liquidTubePending.length})</h2>{liquidTubePending.map((challenge) => <LiquidTubeChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleLiquidTubeAccept} onDecline={handleLiquidTubeDecline} onPlay={handleLiquidTubePlay} onRematch={handleLiquidTubeRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {liquidTubeActive.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-blue-400 animate-pulse"/>In Progress ({liquidTubeActive.length})</h2>{liquidTubeActive.map((challenge) => <LiquidTubeChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleLiquidTubeAccept} onDecline={handleLiquidTubeDecline} onPlay={handleLiquidTubePlay} onRematch={handleLiquidTubeRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {liquidTubeOutgoing.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><Clock className="h-3.5 w-3.5"/>Waiting for them ({liquidTubeOutgoing.length})</h2>{liquidTubeOutgoing.map((challenge) => <LiquidTubeChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleLiquidTubeAccept} onDecline={handleLiquidTubeDecline} onPlay={handleLiquidTubePlay} onRematch={handleLiquidTubeRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {liquidTubeFinished.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><CheckCircle2 className="h-3.5 w-3.5"/>Finished</h2>{liquidTubeFinished.map((challenge) => <LiquidTubeChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleLiquidTubeAccept} onDecline={handleLiquidTubeDecline} onPlay={handleLiquidTubePlay} onRematch={handleLiquidTubeRematch} isResponding={false}/>)}</section>}
          {(!liquidTubeChallenges || liquidTubeChallenges.length === 0) && <Card><CardContent className="flex flex-col items-center gap-3 pb-10 pt-10 text-center"><LayoutGrid className="h-12 w-12 text-muted-foreground/30"/><p className="text-lg font-semibold">No Liquid Tube challenges yet</p><p className="max-w-xs text-sm text-muted-foreground">Challenge a player to sort the same tubes and compare points.</p><Button className="mt-2 gap-2 bg-cyan-600 hover:bg-cyan-700" onClick={openNewChallenge}><Swords className="h-4 w-4"/>Send a Liquid Tube challenge</Button></CardContent></Card>}
        </div>
      ) : activeTab === "ball-sort" ? (
        <div className="space-y-6">
          {ballSortPending.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-yellow-400 animate-pulse"/>Waiting for you ({ballSortPending.length})</h2>{ballSortPending.map((challenge) => <BallSortChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleBallSortAccept} onDecline={handleBallSortDecline} onPlay={handleBallSortPlay} onRematch={handleBallSortRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {ballSortActive.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-blue-400 animate-pulse"/>In Progress ({ballSortActive.length})</h2>{ballSortActive.map((challenge) => <BallSortChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleBallSortAccept} onDecline={handleBallSortDecline} onPlay={handleBallSortPlay} onRematch={handleBallSortRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {ballSortOutgoing.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><Clock className="h-3.5 w-3.5"/>Waiting for them ({ballSortOutgoing.length})</h2>{ballSortOutgoing.map((challenge) => <BallSortChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleBallSortAccept} onDecline={handleBallSortDecline} onPlay={handleBallSortPlay} onRematch={handleBallSortRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {ballSortFinished.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><CheckCircle2 className="h-3.5 w-3.5"/>Finished</h2>{ballSortFinished.map((challenge) => <BallSortChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleBallSortAccept} onDecline={handleBallSortDecline} onPlay={handleBallSortPlay} onRematch={handleBallSortRematch} isResponding={false}/>)}</section>}
          {(!ballSortChallenges || ballSortChallenges.length === 0) && <Card><CardContent className="flex flex-col items-center gap-3 pb-10 pt-10 text-center"><LayoutGrid className="h-12 w-12 text-muted-foreground/30"/><p className="text-lg font-semibold">No Ball Sort challenges yet</p><p className="max-w-xs text-sm text-muted-foreground">Challenge a player to sort the same tubes and compare points.</p><Button className="mt-2 gap-2 bg-pink-600 hover:bg-pink-700" onClick={openNewChallenge}><Swords className="h-4 w-4"/>Send a Ball Sort challenge</Button></CardContent></Card>}
        </div>
      ) : activeTab === "number-sums" ? (
        <div className="space-y-6">
          {numberSumsPending.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-yellow-400 animate-pulse"/>Waiting for you ({numberSumsPending.length})</h2>{numberSumsPending.map((challenge) => <NumberSumsChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleNumberSumsAccept} onDecline={handleNumberSumsDecline} onPlay={handleNumberSumsPlay} onRematch={handleNumberSumsRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {numberSumsActive.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-blue-400 animate-pulse"/>In Progress ({numberSumsActive.length})</h2>{numberSumsActive.map((challenge) => <NumberSumsChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleNumberSumsAccept} onDecline={handleNumberSumsDecline} onPlay={handleNumberSumsPlay} onRematch={handleNumberSumsRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {numberSumsOutgoing.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><Clock className="h-3.5 w-3.5"/>Waiting for them ({numberSumsOutgoing.length})</h2>{numberSumsOutgoing.map((challenge) => <NumberSumsChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleNumberSumsAccept} onDecline={handleNumberSumsDecline} onPlay={handleNumberSumsPlay} onRematch={handleNumberSumsRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {numberSumsFinished.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><CheckCircle2 className="h-3.5 w-3.5"/>Finished</h2>{numberSumsFinished.map((challenge) => <NumberSumsChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleNumberSumsAccept} onDecline={handleNumberSumsDecline} onPlay={handleNumberSumsPlay} onRematch={handleNumberSumsRematch} isResponding={false}/>)}</section>}
          {(!numberSumsChallenges || numberSumsChallenges.length === 0) && <Card><CardContent className="flex flex-col items-center gap-3 pb-10 pt-10 text-center"><LayoutGrid className="h-12 w-12 text-muted-foreground/30"/><p className="text-lg font-semibold">No Number Sums challenges yet</p><p className="max-w-xs text-sm text-muted-foreground">Challenge a player to solve the same grid and compare points.</p><Button className="mt-2 gap-2 bg-indigo-600 hover:bg-indigo-700" onClick={openNewChallenge}><Swords className="h-4 w-4"/>Send a Number Sums challenge</Button></CardContent></Card>}
        </div>
      ) : activeTab === "nonogram" ? (
        <div className="space-y-6">
          {nonogramPending.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-yellow-400 animate-pulse"/>Waiting for you ({nonogramPending.length})</h2>{nonogramPending.map((challenge) => <NonogramChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleNonogramAccept} onDecline={handleNonogramDecline} onPlay={handleNonogramPlay} onRematch={handleNonogramRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {nonogramActive.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-blue-400 animate-pulse"/>In Progress ({nonogramActive.length})</h2>{nonogramActive.map((challenge) => <NonogramChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleNonogramAccept} onDecline={handleNonogramDecline} onPlay={handleNonogramPlay} onRematch={handleNonogramRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {nonogramOutgoing.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><Clock className="h-3.5 w-3.5"/>Waiting for them ({nonogramOutgoing.length})</h2>{nonogramOutgoing.map((challenge) => <NonogramChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleNonogramAccept} onDecline={handleNonogramDecline} onPlay={handleNonogramPlay} onRematch={handleNonogramRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {nonogramFinished.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><CheckCircle2 className="h-3.5 w-3.5"/>Finished</h2>{nonogramFinished.map((challenge) => <NonogramChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleNonogramAccept} onDecline={handleNonogramDecline} onPlay={handleNonogramPlay} onRematch={handleNonogramRematch} isResponding={false}/>)}</section>}
          {(!nonogramChallenges || nonogramChallenges.length === 0) && <Card><CardContent className="flex flex-col items-center gap-3 pb-10 pt-10 text-center"><LayoutGrid className="h-12 w-12 text-muted-foreground/30"/><p className="text-lg font-semibold">No Nonogram challenges yet</p><p className="max-w-xs text-sm text-muted-foreground">Challenge a player to solve the same puzzle and compare points.</p><Button className="mt-2 gap-2 bg-teal-600 hover:bg-teal-700" onClick={openNewChallenge}><Swords className="h-4 w-4"/>Send a Nonogram challenge</Button></CardContent></Card>}
        </div>
      ) : activeTab === "find-number" ? (
        <div className="space-y-6">
          {findNumberPending.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-yellow-400 animate-pulse"/>Waiting for you ({findNumberPending.length})</h2>{findNumberPending.map((challenge) => <FindNumberChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleFindNumberAccept} onDecline={handleFindNumberDecline} onPlay={handleFindNumberPlay} onRematch={handleFindNumberRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {findNumberActive.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-blue-400 animate-pulse"/>In Progress ({findNumberActive.length})</h2>{findNumberActive.map((challenge) => <FindNumberChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleFindNumberAccept} onDecline={handleFindNumberDecline} onPlay={handleFindNumberPlay} onRematch={handleFindNumberRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {findNumberOutgoing.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><Clock className="h-3.5 w-3.5"/>Waiting for them ({findNumberOutgoing.length})</h2>{findNumberOutgoing.map((challenge) => <FindNumberChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleFindNumberAccept} onDecline={handleFindNumberDecline} onPlay={handleFindNumberPlay} onRematch={handleFindNumberRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {findNumberFinished.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><CheckCircle2 className="h-3.5 w-3.5"/>Finished</h2>{findNumberFinished.map((challenge) => <FindNumberChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleFindNumberAccept} onDecline={handleFindNumberDecline} onPlay={handleFindNumberPlay} onRematch={handleFindNumberRematch} isResponding={false}/>)}</section>}
          {(!findNumberChallenges || findNumberChallenges.length === 0) && <Card><CardContent className="flex flex-col items-center gap-3 pb-10 pt-10 text-center"><LayoutGrid className="h-12 w-12 text-muted-foreground/30"/><p className="text-lg font-semibold">No Find the Number challenges yet</p><p className="max-w-xs text-sm text-muted-foreground">Challenge a player to find the same numbers and compare points.</p><Button className="mt-2 gap-2 bg-purple-600 hover:bg-purple-700" onClick={openNewChallenge}><Swords className="h-4 w-4"/>Send a Find the Number challenge</Button></CardContent></Card>}
        </div>
      ) : activeTab === "solitaire" ? (
        <div className="space-y-6">
          {solitairePending.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-yellow-400 animate-pulse"/>Waiting for you ({solitairePending.length})</h2>{solitairePending.map((challenge) => <SolitaireChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleSolitaireAccept} onDecline={handleSolitaireDecline} onPlay={handleSolitairePlay} onRematch={handleSolitaireRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {solitaireActive.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-blue-400 animate-pulse"/>In Progress ({solitaireActive.length})</h2>{solitaireActive.map((challenge) => <SolitaireChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleSolitaireAccept} onDecline={handleSolitaireDecline} onPlay={handleSolitairePlay} onRematch={handleSolitaireRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {solitaireOutgoing.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><Clock className="h-3.5 w-3.5"/>Waiting for them ({solitaireOutgoing.length})</h2>{solitaireOutgoing.map((challenge) => <SolitaireChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleSolitaireAccept} onDecline={handleSolitaireDecline} onPlay={handleSolitairePlay} onRematch={handleSolitaireRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {solitaireFinished.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><CheckCircle2 className="h-3.5 w-3.5"/>Finished</h2>{solitaireFinished.map((challenge) => <SolitaireChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleSolitaireAccept} onDecline={handleSolitaireDecline} onPlay={handleSolitairePlay} onRematch={handleSolitaireRematch} isResponding={false}/>)}</section>}
          {(!solitaireChallenges || solitaireChallenges.length === 0) && <Card><CardContent className="flex flex-col items-center gap-3 pb-10 pt-10 text-center"><LayoutGrid className="h-12 w-12 text-muted-foreground/30"/><p className="text-lg font-semibold">No Solitaire challenges yet</p><p className="max-w-xs text-sm text-muted-foreground">Challenge a player to play the same deal and compare scores.</p><Button className="mt-2 gap-2 bg-rose-600 hover:bg-rose-700" onClick={openNewChallenge}><Swords className="h-4 w-4"/>Send a Solitaire challenge</Button></CardContent></Card>}
        </div>
      ) : activeTab === "spider" ? (
        <div className="space-y-6">
          {spiderPending.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-yellow-400 animate-pulse"/>Waiting for you ({spiderPending.length})</h2>{spiderPending.map((challenge) => <SpiderChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleSpiderAccept} onDecline={handleSpiderDecline} onPlay={handleSpiderPlay} onRematch={handleSpiderRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {spiderActive.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-blue-400 animate-pulse"/>In Progress ({spiderActive.length})</h2>{spiderActive.map((challenge) => <SpiderChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleSpiderAccept} onDecline={handleSpiderDecline} onPlay={handleSpiderPlay} onRematch={handleSpiderRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {spiderOutgoing.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><Clock className="h-3.5 w-3.5"/>Waiting for them ({spiderOutgoing.length})</h2>{spiderOutgoing.map((challenge) => <SpiderChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleSpiderAccept} onDecline={handleSpiderDecline} onPlay={handleSpiderPlay} onRematch={handleSpiderRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {spiderFinished.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><CheckCircle2 className="h-3.5 w-3.5"/>Finished</h2>{spiderFinished.map((challenge) => <SpiderChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleSpiderAccept} onDecline={handleSpiderDecline} onPlay={handleSpiderPlay} onRematch={handleSpiderRematch} isResponding={false}/>)}</section>}
          {(!spiderChallenges || spiderChallenges.length === 0) && <Card><CardContent className="flex flex-col items-center gap-3 pb-10 pt-10 text-center"><LayoutGrid className="h-12 w-12 text-muted-foreground/30"/><p className="text-lg font-semibold">No Spider challenges yet</p><p className="max-w-xs text-sm text-muted-foreground">Challenge a player to play the same deal and compare scores.</p><Button className="mt-2 gap-2 bg-violet-600 hover:bg-violet-700" onClick={openNewChallenge}><Swords className="h-4 w-4"/>Send a Spider challenge</Button></CardContent></Card>}
        </div>
      ) : activeTab === "freecell" ? (
        <div className="space-y-6">
          {freecellPending.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-yellow-400 animate-pulse"/>Waiting for you ({freecellPending.length})</h2>{freecellPending.map((challenge) => <FreecellChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleFreecellAccept} onDecline={handleFreecellDecline} onPlay={handleFreecellPlay} onRematch={handleFreecellRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {freecellActive.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-blue-400 animate-pulse"/>In Progress ({freecellActive.length})</h2>{freecellActive.map((challenge) => <FreecellChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleFreecellAccept} onDecline={handleFreecellDecline} onPlay={handleFreecellPlay} onRematch={handleFreecellRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {freecellOutgoing.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><Clock className="h-3.5 w-3.5"/>Waiting for them ({freecellOutgoing.length})</h2>{freecellOutgoing.map((challenge) => <FreecellChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleFreecellAccept} onDecline={handleFreecellDecline} onPlay={handleFreecellPlay} onRematch={handleFreecellRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {freecellFinished.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><CheckCircle2 className="h-3.5 w-3.5"/>Finished</h2>{freecellFinished.map((challenge) => <FreecellChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleFreecellAccept} onDecline={handleFreecellDecline} onPlay={handleFreecellPlay} onRematch={handleFreecellRematch} isResponding={false}/>)}</section>}
          {(!freecellChallenges || freecellChallenges.length === 0) && <Card><CardContent className="flex flex-col items-center gap-3 pb-10 pt-10 text-center"><LayoutGrid className="h-12 w-12 text-muted-foreground/30"/><p className="text-lg font-semibold">No FreeCell challenges yet</p><p className="max-w-xs text-sm text-muted-foreground">Challenge a player to play the same deal and compare scores.</p><Button className="mt-2 gap-2 bg-violet-600 hover:bg-violet-700" onClick={openNewChallenge}><Swords className="h-4 w-4"/>Send a FreeCell challenge</Button></CardContent></Card>}
        </div>
      ) : activeTab === "pyramid" ? (
        <div className="space-y-6">
          {pyramidPending.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-yellow-400 animate-pulse"/>Waiting for you ({pyramidPending.length})</h2>{pyramidPending.map((challenge) => <PyramidChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handlePyramidAccept} onDecline={handlePyramidDecline} onPlay={handlePyramidPlay} onRematch={handlePyramidRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {pyramidActive.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-blue-400 animate-pulse"/>In Progress ({pyramidActive.length})</h2>{pyramidActive.map((challenge) => <PyramidChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handlePyramidAccept} onDecline={handlePyramidDecline} onPlay={handlePyramidPlay} onRematch={handlePyramidRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {pyramidOutgoing.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><Clock className="h-3.5 w-3.5"/>Waiting for them ({pyramidOutgoing.length})</h2>{pyramidOutgoing.map((challenge) => <PyramidChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handlePyramidAccept} onDecline={handlePyramidDecline} onPlay={handlePyramidPlay} onRematch={handlePyramidRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {pyramidFinished.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><CheckCircle2 className="h-3.5 w-3.5"/>Finished</h2>{pyramidFinished.map((challenge) => <PyramidChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handlePyramidAccept} onDecline={handlePyramidDecline} onPlay={handlePyramidPlay} onRematch={handlePyramidRematch} isResponding={false}/>)}</section>}
          {(!pyramidChallenges || pyramidChallenges.length === 0) && <Card><CardContent className="flex flex-col items-center gap-3 pb-10 pt-10 text-center"><LayoutGrid className="h-12 w-12 text-muted-foreground/30"/><p className="text-lg font-semibold">No Pyramid challenges yet</p><p className="max-w-xs text-sm text-muted-foreground">Challenge a player to clear the same pyramid and compare scores.</p><Button className="mt-2 gap-2 bg-amber-600 hover:bg-amber-700" onClick={openNewChallenge}><Swords className="h-4 w-4"/>Send a Pyramid challenge</Button></CardContent></Card>}
        </div>
      ) : activeTab === "tripeaks" ? (
        <div className="space-y-6">
          {tripeaksPending.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-yellow-400 animate-pulse"/>Waiting for you ({tripeaksPending.length})</h2>{tripeaksPending.map((challenge) => <TripeaksChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleTripeaksAccept} onDecline={handleTripeaksDecline} onPlay={handleTripeaksPlay} onRematch={handleTripeaksRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {tripeaksActive.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-blue-400 animate-pulse"/>In Progress ({tripeaksActive.length})</h2>{tripeaksActive.map((challenge) => <TripeaksChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleTripeaksAccept} onDecline={handleTripeaksDecline} onPlay={handleTripeaksPlay} onRematch={handleTripeaksRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {tripeaksOutgoing.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><Clock className="h-3.5 w-3.5"/>Waiting for them ({tripeaksOutgoing.length})</h2>{tripeaksOutgoing.map((challenge) => <TripeaksChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleTripeaksAccept} onDecline={handleTripeaksDecline} onPlay={handleTripeaksPlay} onRematch={handleTripeaksRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {tripeaksFinished.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><CheckCircle2 className="h-3.5 w-3.5"/>Finished</h2>{tripeaksFinished.map((challenge) => <TripeaksChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleTripeaksAccept} onDecline={handleTripeaksDecline} onPlay={handleTripeaksPlay} onRematch={handleTripeaksRematch} isResponding={false}/>)}</section>}
          {(!tripeaksChallenges || tripeaksChallenges.length === 0) && <Card><CardContent className="flex flex-col items-center gap-3 pb-10 pt-10 text-center"><LayoutGrid className="h-12 w-12 text-muted-foreground/30"/><p className="text-lg font-semibold">No Tripeaks challenges yet</p><p className="max-w-xs text-sm text-muted-foreground">Challenge a player to clear the same tripeaks and compare scores.</p><Button className="mt-2 gap-2 bg-emerald-600 hover:bg-emerald-700" onClick={openNewChallenge}><Swords className="h-4 w-4"/>Send a Tripeaks challenge</Button></CardContent></Card>}
        </div>
      ) : activeTab === "crescent" ? (
        <div className="space-y-6">
          {crescentPending.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-yellow-400 animate-pulse"/>Waiting for you ({crescentPending.length})</h2>{crescentPending.map((challenge) => <CrescentChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleCrescentAccept} onDecline={handleCrescentDecline} onPlay={handleCrescentPlay} onRematch={handleCrescentRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {crescentActive.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-blue-400 animate-pulse"/>In Progress ({crescentActive.length})</h2>{crescentActive.map((challenge) => <CrescentChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleCrescentAccept} onDecline={handleCrescentDecline} onPlay={handleCrescentPlay} onRematch={handleCrescentRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {crescentOutgoing.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><Clock className="h-3.5 w-3.5"/>Waiting for them ({crescentOutgoing.length})</h2>{crescentOutgoing.map((challenge) => <CrescentChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleCrescentAccept} onDecline={handleCrescentDecline} onPlay={handleCrescentPlay} onRematch={handleCrescentRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {crescentFinished.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><CheckCircle2 className="h-3.5 w-3.5"/>Finished</h2>{crescentFinished.map((challenge) => <CrescentChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleCrescentAccept} onDecline={handleCrescentDecline} onPlay={handleCrescentPlay} onRematch={handleCrescentRematch} isResponding={false}/>)}</section>}
          {(!crescentChallenges || crescentChallenges.length === 0) && <Card><CardContent className="flex flex-col items-center gap-3 pb-10 pt-10 text-center"><LayoutGrid className="h-12 w-12 text-muted-foreground/30"/><p className="text-lg font-semibold">No Crescent challenges yet</p><p className="max-w-xs text-sm text-muted-foreground">Challenge a player to clear the same crescent and compare scores.</p><Button className="mt-2 gap-2 bg-sky-600 hover:bg-sky-700" onClick={openNewChallenge}><Swords className="h-4 w-4"/>Send a Crescent challenge</Button></CardContent></Card>}
        </div>
        ) : activeTab === "color-loops" ? (
        <div className="space-y-6">
          {colorLoopsPending.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-yellow-400 animate-pulse"/>Waiting for you ({colorLoopsPending.length})</h2>{colorLoopsPending.map((challenge) => <ColorLoopsChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleColorLoopsAccept} onDecline={handleColorLoopsDecline} onPlay={handleColorLoopsPlay} onRematch={handleColorLoopsRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {colorLoopsActive.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-blue-400 animate-pulse"/>In Progress ({colorLoopsActive.length})</h2>{colorLoopsActive.map((challenge) => <ColorLoopsChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleColorLoopsAccept} onDecline={handleColorLoopsDecline} onPlay={handleColorLoopsPlay} onRematch={handleColorLoopsRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {colorLoopsOutgoing.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><Clock className="h-3.5 w-3.5"/>Waiting for them ({colorLoopsOutgoing.length})</h2>{colorLoopsOutgoing.map((challenge) => <ColorLoopsChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleColorLoopsAccept} onDecline={handleColorLoopsDecline} onPlay={handleColorLoopsPlay} onRematch={handleColorLoopsRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {colorLoopsFinished.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><CheckCircle2 className="h-3.5 w-3.5"/>Finished</h2>{colorLoopsFinished.map((challenge) => <ColorLoopsChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleColorLoopsAccept} onDecline={handleColorLoopsDecline} onPlay={handleColorLoopsPlay} onRematch={handleColorLoopsRematch} isResponding={false}/>)}</section>}
          {(!colorLoopsChallenges || colorLoopsChallenges.length === 0) && <Card><CardContent className="flex flex-col items-center gap-3 pb-10 pt-10 text-center"><LayoutGrid className="h-12 w-12 text-muted-foreground/30"/><p className="text-lg font-semibold">No Color Loops challenges yet</p><p className="max-w-xs text-sm text-muted-foreground">Challenge a player to connect the same dots and compare points.</p><Button className="mt-2 gap-2 bg-rose-600 hover:bg-rose-700" onClick={openNewChallenge}><Swords className="h-4 w-4"/>Send a Color Loops challenge</Button></CardContent></Card>}
        </div>
      ) : activeTab === "color-fill" ? (
        <div className="space-y-6">
          {colorFillPending.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-yellow-400 animate-pulse"/>Waiting for you ({colorFillPending.length})</h2>{colorFillPending.map((challenge) => <ColorFillChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleColorFillAccept} onDecline={handleColorFillDecline} onPlay={handleColorFillPlay} onRematch={handleColorFillRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {colorFillActive.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-blue-400 animate-pulse"/>In Progress ({colorFillActive.length})</h2>{colorFillActive.map((challenge) => <ColorFillChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleColorFillAccept} onDecline={handleColorFillDecline} onPlay={handleColorFillPlay} onRematch={handleColorFillRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {colorFillOutgoing.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><Clock className="h-3.5 w-3.5"/>Waiting for them ({colorFillOutgoing.length})</h2>{colorFillOutgoing.map((challenge) => <ColorFillChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleColorFillAccept} onDecline={handleColorFillDecline} onPlay={handleColorFillPlay} onRematch={handleColorFillRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {colorFillFinished.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><CheckCircle2 className="h-3.5 w-3.5"/>Finished</h2>{colorFillFinished.map((challenge) => <ColorFillChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleColorFillAccept} onDecline={handleColorFillDecline} onPlay={handleColorFillPlay} onRematch={handleColorFillRematch} isResponding={false}/>)}</section>}
          {(!colorFillChallenges || colorFillChallenges.length === 0) && <Card><CardContent className="flex flex-col items-center gap-3 pb-10 pt-10 text-center"><LayoutGrid className="h-12 w-12 text-muted-foreground/30"/><p className="text-lg font-semibold">No Color Fill challenges yet</p><p className="max-w-xs text-sm text-muted-foreground">Challenge a player to flood the same grid and compare points.</p><Button className="mt-2 gap-2 bg-violet-600 hover:bg-violet-700" onClick={openNewChallenge}><Swords className="h-4 w-4"/>Send a Color Fill challenge</Button></CardContent></Card>}
        </div>
      ) : activeTab === "color-balls" ? (
        <div className="space-y-6">
          {colorBallsPending.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-yellow-400 animate-pulse"/>Waiting for you ({colorBallsPending.length})</h2>{colorBallsPending.map((challenge) => <ColorBallsChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleColorBallsAccept} onDecline={handleColorBallsDecline} onPlay={handleColorBallsPlay} onRematch={handleColorBallsRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {colorBallsActive.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-blue-400 animate-pulse"/>In Progress ({colorBallsActive.length})</h2>{colorBallsActive.map((challenge) => <ColorBallsChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleColorBallsAccept} onDecline={handleColorBallsDecline} onPlay={handleColorBallsPlay} onRematch={handleColorBallsRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {colorBallsOutgoing.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><Clock className="h-3.5 w-3.5"/>Waiting for them ({colorBallsOutgoing.length})</h2>{colorBallsOutgoing.map((challenge) => <ColorBallsChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleColorBallsAccept} onDecline={handleColorBallsDecline} onPlay={handleColorBallsPlay} onRematch={handleColorBallsRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {colorBallsFinished.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><CheckCircle2 className="h-3.5 w-3.5"/>Finished</h2>{colorBallsFinished.map((challenge) => <ColorBallsChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleColorBallsAccept} onDecline={handleColorBallsDecline} onPlay={handleColorBallsPlay} onRematch={handleColorBallsRematch} isResponding={false}/>)}</section>}
          {(!colorBallsChallenges || colorBallsChallenges.length === 0) && <Card><CardContent className="flex flex-col items-center gap-3 pb-10 pt-10 text-center"><LayoutGrid className="h-12 w-12 text-muted-foreground/30"/><p className="text-lg font-semibold">No Color Balls challenges yet</p><p className="max-w-xs text-sm text-muted-foreground">Challenge a player to pop matching color groups on the same grid and compare points.</p><Button className="mt-2 gap-2 bg-rose-600 hover:bg-rose-700" onClick={openNewChallenge}><Swords className="h-4 w-4"/>Send a Color Balls challenge</Button></CardContent></Card>}
        </div>
      ) : activeTab === "tens" ? (
        <div className="space-y-6">
          {tensPending.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-yellow-400 animate-pulse"/>Waiting for you ({tensPending.length})</h2>{tensPending.map((challenge) => <TensChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleTensAccept} onDecline={handleTensDecline} onPlay={handleTensPlay} onRematch={handleTensRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {tensActive.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-blue-400 animate-pulse"/>In Progress ({tensActive.length})</h2>{tensActive.map((challenge) => <TensChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleTensAccept} onDecline={handleTensDecline} onPlay={handleTensPlay} onRematch={handleTensRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {tensOutgoing.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><Clock className="h-3.5 w-3.5"/>Waiting for them ({tensOutgoing.length})</h2>{tensOutgoing.map((challenge) => <TensChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleTensAccept} onDecline={handleTensDecline} onPlay={handleTensPlay} onRematch={handleTensRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {tensFinished.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><CheckCircle2 className="h-3.5 w-3.5"/>Finished</h2>{tensFinished.map((challenge) => <TensChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleTensAccept} onDecline={handleTensDecline} onPlay={handleTensPlay} onRematch={handleTensRematch} isResponding={false}/>)}</section>}
          {(!tensChallenges || tensChallenges.length === 0) && <Card><CardContent className="flex flex-col items-center gap-3 pb-10 pt-10 text-center"><LayoutGrid className="h-12 w-12 text-muted-foreground/30"/><p className="text-lg font-semibold">No Tens challenges yet</p><p className="max-w-xs text-sm text-muted-foreground">Challenge a player to connect adjacent numbers that sum to 10 on the same grid and compare points.</p><Button className="mt-2 gap-2 bg-indigo-600 hover:bg-indigo-700" onClick={openNewChallenge}><Swords className="h-4 w-4"/>Send a Tens challenge</Button></CardContent></Card>}
        </div>
      ) : activeTab === "crossword" ? (
        <div className="space-y-6">
          {crosswordPending.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-yellow-400 animate-pulse"/>Waiting for you ({crosswordPending.length})</h2>{crosswordPending.map((challenge) => <CrosswordChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleCrosswordAccept} onDecline={handleCrosswordDecline} onPlay={handleCrosswordPlay} onRematch={handleCrosswordRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {crosswordActive.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-blue-400 animate-pulse"/>In Progress ({crosswordActive.length})</h2>{crosswordActive.map((challenge) => <CrosswordChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleCrosswordAccept} onDecline={handleCrosswordDecline} onPlay={handleCrosswordPlay} onRematch={handleCrosswordRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {crosswordOutgoing.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><Clock className="h-3.5 w-3.5"/>Waiting for them ({crosswordOutgoing.length})</h2>{crosswordOutgoing.map((challenge) => <CrosswordChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleCrosswordAccept} onDecline={handleCrosswordDecline} onPlay={handleCrosswordPlay} onRematch={handleCrosswordRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {crosswordFinished.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><CheckCircle2 className="h-3.5 w-3.5"/>Finished</h2>{crosswordFinished.map((challenge) => <CrosswordChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleCrosswordAccept} onDecline={handleCrosswordDecline} onPlay={handleCrosswordPlay} onRematch={handleCrosswordRematch} isResponding={false}/>)}</section>}
          {(!crosswordChallenges || crosswordChallenges.length === 0) && <Card><CardContent className="flex flex-col items-center gap-3 pb-10 pt-10 text-center"><LayoutGrid className="h-12 w-12 text-muted-foreground/30"/><p className="text-lg font-semibold">No Crossword challenges yet</p><p className="max-w-xs text-sm text-muted-foreground">Challenge a player to solve the same crossword clues and grid, then compare points.</p><Button className="mt-2 gap-2 bg-amber-600 hover:bg-amber-700" onClick={openNewChallenge}><Swords className="h-4 w-4"/>Send a Crossword challenge</Button></CardContent></Card>}
        </div>
      ) : activeTab === "number-search" ? (
        <div className="space-y-6">
          {numberSearchPending.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-yellow-400 animate-pulse"/>Waiting for you ({numberSearchPending.length})</h2>{numberSearchPending.map((challenge) => <NumberSearchChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleNumberSearchAccept} onDecline={handleNumberSearchDecline} onPlay={handleNumberSearchPlay} onRematch={handleNumberSearchRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {numberSearchActive.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-blue-400 animate-pulse"/>In Progress ({numberSearchActive.length})</h2>{numberSearchActive.map((challenge) => <NumberSearchChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleNumberSearchAccept} onDecline={handleNumberSearchDecline} onPlay={handleNumberSearchPlay} onRematch={handleNumberSearchRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {numberSearchOutgoing.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><Clock className="h-3.5 w-3.5"/>Waiting for them ({numberSearchOutgoing.length})</h2>{numberSearchOutgoing.map((challenge) => <NumberSearchChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleNumberSearchAccept} onDecline={handleNumberSearchDecline} onPlay={handleNumberSearchPlay} onRematch={handleNumberSearchRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {numberSearchFinished.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><CheckCircle2 className="h-3.5 w-3.5"/>Finished</h2>{numberSearchFinished.map((challenge) => <NumberSearchChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleNumberSearchAccept} onDecline={handleNumberSearchDecline} onPlay={handleNumberSearchPlay} onRematch={handleNumberSearchRematch} isResponding={false}/>)}</section>}
          {(!numberSearchChallenges || numberSearchChallenges.length === 0) && <Card><CardContent className="flex flex-col items-center gap-3 pb-10 pt-10 text-center"><LayoutGrid className="h-12 w-12 text-muted-foreground/30"/><p className="text-lg font-semibold">No Number Search challenges yet</p><p className="max-w-xs text-sm text-muted-foreground">Challenge a player to find the same hidden number sequences and compare points.</p><Button className="mt-2 gap-2 bg-emerald-600 hover:bg-emerald-700" onClick={openNewChallenge}><Swords className="h-4 w-4"/>Send a Number Search challenge</Button></CardContent></Card>}
        </div>
      ) : activeTab === "number-path" ? (
        <div className="space-y-6">
          {numberPathPending.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-yellow-400 animate-pulse"/>Waiting for you ({numberPathPending.length})</h2>{numberPathPending.map((challenge) => <NumberPathChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleNumberPathAccept} onDecline={handleNumberPathDecline} onPlay={handleNumberPathPlay} onRematch={handleNumberPathRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {numberPathActive.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-blue-400 animate-pulse"/>In Progress ({numberPathActive.length})</h2>{numberPathActive.map((challenge) => <NumberPathChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleNumberPathAccept} onDecline={handleNumberPathDecline} onPlay={handleNumberPathPlay} onRematch={handleNumberPathRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {numberPathOutgoing.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><Clock className="h-3.5 w-3.5"/>Waiting for them ({numberPathOutgoing.length})</h2>{numberPathOutgoing.map((challenge) => <NumberPathChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleNumberPathAccept} onDecline={handleNumberPathDecline} onPlay={handleNumberPathPlay} onRematch={handleNumberPathRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {numberPathFinished.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><CheckCircle2 className="h-3.5 w-3.5"/>Finished</h2>{numberPathFinished.map((challenge) => <NumberPathChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleNumberPathAccept} onDecline={handleNumberPathDecline} onPlay={handleNumberPathPlay} onRematch={handleNumberPathRematch} isResponding={false}/>)}</section>}
          {(!numberPathChallenges || numberPathChallenges.length === 0) && <Card><CardContent className="flex flex-col items-center gap-3 pb-10 pt-10 text-center"><LayoutGrid className="h-12 w-12 text-muted-foreground/30"/><p className="text-lg font-semibold">No Number Path challenges yet</p><p className="max-w-xs text-sm text-muted-foreground">Challenge a player to connect 1 to the last number on the same grid and compare points.</p><Button className="mt-2 gap-2 bg-indigo-600 hover:bg-indigo-700" onClick={openNewChallenge}><Swords className="h-4 w-4"/>Send a Number Path challenge</Button></CardContent></Card>}
        </div>
      ) : activeTab === "color-connect" ? (
        <div className="space-y-6">
          {colorConnectPending.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-yellow-400 animate-pulse"/>Waiting for you ({colorConnectPending.length})</h2>{colorConnectPending.map((challenge) => <ColorConnectChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleColorConnectAccept} onDecline={handleColorConnectDecline} onPlay={handleColorConnectPlay} onRematch={handleColorConnectRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {colorConnectActive.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-blue-400 animate-pulse"/>In Progress ({colorConnectActive.length})</h2>{colorConnectActive.map((challenge) => <ColorConnectChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleColorConnectAccept} onDecline={handleColorConnectDecline} onPlay={handleColorConnectPlay} onRematch={handleColorConnectRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {colorConnectOutgoing.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><Clock className="h-3.5 w-3.5"/>Waiting for them ({colorConnectOutgoing.length})</h2>{colorConnectOutgoing.map((challenge) => <ColorConnectChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleColorConnectAccept} onDecline={handleColorConnectDecline} onPlay={handleColorConnectPlay} onRematch={handleColorConnectRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {colorConnectFinished.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><CheckCircle2 className="h-3.5 w-3.5"/>Finished</h2>{colorConnectFinished.map((challenge) => <ColorConnectChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleColorConnectAccept} onDecline={handleColorConnectDecline} onPlay={handleColorConnectPlay} onRematch={handleColorConnectRematch} isResponding={false}/>)}</section>}
          {(!colorConnectChallenges || colorConnectChallenges.length === 0) && <Card><CardContent className="flex flex-col items-center gap-3 pb-10 pt-10 text-center"><LayoutGrid className="h-12 w-12 text-muted-foreground/30"/><p className="text-lg font-semibold">No Color Connect challenges yet</p><p className="max-w-xs text-sm text-muted-foreground">Challenge a player to connect the same color pairs without crossing lines and compare points.</p><Button className="mt-2 gap-2 bg-purple-600 hover:bg-purple-700" onClick={openNewChallenge}><Swords className="h-4 w-4"/>Send a Color Connect challenge</Button></CardContent></Card>}
        </div>
      ) : activeTab === "mastermind" ? (
        <div className="space-y-6">
          {mastermindPending.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-yellow-400 animate-pulse"/>Waiting for you ({mastermindPending.length})</h2>{mastermindPending.map((challenge) => <MastermindChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleMastermindAccept} onDecline={handleMastermindDecline} onPlay={handleMastermindPlay} onRematch={handleMastermindRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {mastermindActive.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-blue-400 animate-pulse"/>In Progress ({mastermindActive.length})</h2>{mastermindActive.map((challenge) => <MastermindChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleMastermindAccept} onDecline={handleMastermindDecline} onPlay={handleMastermindPlay} onRematch={handleMastermindRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {mastermindOutgoing.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><Clock className="h-3.5 w-3.5"/>Waiting for them ({mastermindOutgoing.length})</h2>{mastermindOutgoing.map((challenge) => <MastermindChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleMastermindAccept} onDecline={handleMastermindDecline} onPlay={handleMastermindPlay} onRematch={handleMastermindRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {mastermindFinished.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><CheckCircle2 className="h-3.5 w-3.5"/>Finished</h2>{mastermindFinished.map((challenge) => <MastermindChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleMastermindAccept} onDecline={handleMastermindDecline} onPlay={handleMastermindPlay} onRematch={handleMastermindRematch} isResponding={false}/>)}</section>}
          {(!mastermindChallenges || mastermindChallenges.length === 0) && <Card><CardContent className="flex flex-col items-center gap-3 pb-10 pt-10 text-center"><LayoutGrid className="h-12 w-12 text-muted-foreground/30"/><p className="text-lg font-semibold">No Mastermind challenges yet</p><p className="max-w-xs text-sm text-muted-foreground">Challenge a player to crack the same secret code and compare points.</p><Button className="mt-2 gap-2 bg-rose-600 hover:bg-rose-700" onClick={openNewChallenge}><Swords className="h-4 w-4"/>Send a Mastermind challenge</Button></CardContent></Card>}
        </div>
      ) : activeTab === "typing-rush" ? (
        <div className="space-y-6">
          {typingRushPending.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-yellow-400 animate-pulse"/>Waiting for you ({typingRushPending.length})</h2>{typingRushPending.map((challenge) => <TypingRushChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleTypingRushAccept} onDecline={handleTypingRushDecline} onPlay={handleTypingRushPlay} onRematch={handleTypingRushRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {typingRushActive.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-blue-400 animate-pulse"/>In Progress ({typingRushActive.length})</h2>{typingRushActive.map((challenge) => <TypingRushChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleTypingRushAccept} onDecline={handleTypingRushDecline} onPlay={handleTypingRushPlay} onRematch={handleTypingRushRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {typingRushOutgoing.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><Clock className="h-3.5 w-3.5"/>Waiting for them ({typingRushOutgoing.length})</h2>{typingRushOutgoing.map((challenge) => <TypingRushChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleTypingRushAccept} onDecline={handleTypingRushDecline} onPlay={handleTypingRushPlay} onRematch={handleTypingRushRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {typingRushFinished.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><CheckCircle2 className="h-3.5 w-3.5"/>Finished</h2>{typingRushFinished.map((challenge) => <TypingRushChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleTypingRushAccept} onDecline={handleTypingRushDecline} onPlay={handleTypingRushPlay} onRematch={handleTypingRushRematch} isResponding={false}/>)}</section>}
          {(!typingRushChallenges || typingRushChallenges.length === 0) && <Card><CardContent className="flex flex-col items-center gap-3 pb-10 pt-10 text-center"><LayoutGrid className="h-12 w-12 text-muted-foreground/30"/><p className="text-lg font-semibold">No Typing Rush challenges yet</p><p className="max-w-xs text-sm text-muted-foreground">Challenge a player to type the same prompts against the clock and compare points.</p><Button className="mt-2 gap-2 bg-sky-600 hover:bg-sky-700" onClick={openNewChallenge}><Swords className="h-4 w-4"/>Send a Typing Rush challenge</Button></CardContent></Card>}
        </div>
      ) : activeTab === "shikaku" ? (
        <div className="space-y-6">
          {shikakuPending.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-yellow-400 animate-pulse"/>Waiting for you ({shikakuPending.length})</h2>{shikakuPending.map((challenge) => <ShikakuChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleShikakuAccept} onDecline={handleShikakuDecline} onPlay={handleShikakuPlay} onRematch={handleShikakuRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {shikakuActive.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-blue-400 animate-pulse"/>In Progress ({shikakuActive.length})</h2>{shikakuActive.map((challenge) => <ShikakuChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleShikakuAccept} onDecline={handleShikakuDecline} onPlay={handleShikakuPlay} onRematch={handleShikakuRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {shikakuOutgoing.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><Clock className="h-3.5 w-3.5"/>Waiting for them ({shikakuOutgoing.length})</h2>{shikakuOutgoing.map((challenge) => <ShikakuChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleShikakuAccept} onDecline={handleShikakuDecline} onPlay={handleShikakuPlay} onRematch={handleShikakuRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {shikakuFinished.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><CheckCircle2 className="h-3.5 w-3.5"/>Finished</h2>{shikakuFinished.map((challenge) => <ShikakuChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleShikakuAccept} onDecline={handleShikakuDecline} onPlay={handleShikakuPlay} onRematch={handleShikakuRematch} isResponding={false}/>)}</section>}
          {(!shikakuChallenges || shikakuChallenges.length === 0) && <Card><CardContent className="flex flex-col items-center gap-3 pb-10 pt-10 text-center"><LayoutGrid className="h-12 w-12 text-muted-foreground/30"/><p className="text-lg font-semibold">No Shikaku challenges yet</p><p className="max-w-xs text-sm text-muted-foreground">Challenge a player to partition the same grid and compare points.</p><Button className="mt-2 gap-2 bg-sky-600 hover:bg-sky-700" onClick={openNewChallenge}><Swords className="h-4 w-4"/>Send a Shikaku challenge</Button></CardContent></Card>}
        </div>
            ) : activeTab === "bolt-sort" ? (
        <div className="space-y-6">
          {boltSortPending.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-yellow-400 animate-pulse"/>Waiting for you ({boltSortPending.length})</h2>{boltSortPending.map((challenge) => <BoltSortChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleBoltSortAccept} onDecline={handleBoltSortDecline} onPlay={handleBoltSortPlay} onRematch={handleBoltSortRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {boltSortActive.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-blue-400 animate-pulse"/>In Progress ({boltSortActive.length})</h2>{boltSortActive.map((challenge) => <BoltSortChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleBoltSortAccept} onDecline={handleBoltSortDecline} onPlay={handleBoltSortPlay} onRematch={handleBoltSortRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {boltSortOutgoing.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><Clock className="h-3.5 w-3.5"/>Waiting for them ({boltSortOutgoing.length})</h2>{boltSortOutgoing.map((challenge) => <BoltSortChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleBoltSortAccept} onDecline={handleBoltSortDecline} onPlay={handleBoltSortPlay} onRematch={handleBoltSortRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {boltSortFinished.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><CheckCircle2 className="h-3.5 w-3.5"/>Finished</h2>{boltSortFinished.map((challenge) => <BoltSortChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleBoltSortAccept} onDecline={handleBoltSortDecline} onPlay={handleBoltSortPlay} onRematch={handleBoltSortRematch} isResponding={false}/>)}</section>}
          {(!boltSortChallenges || boltSortChallenges.length === 0) && <Card><CardContent className="flex flex-col items-center gap-3 pb-10 pt-10 text-center"><LayoutGrid className="h-12 w-12 text-muted-foreground/30"/><p className="text-lg font-semibold">No Bolt Sort challenges yet</p><p className="max-w-xs text-sm text-muted-foreground">Challenge a player to sort the same bolts and compare points.</p><Button className="mt-2 gap-2 bg-orange-600 hover:bg-orange-700" onClick={openNewChallenge}><Swords className="h-4 w-4"/>Send a Bolt Sort challenge</Button></CardContent></Card>}
        </div>
      ) : activeTab === "traffic-jam" ? (
        <div className="space-y-6">
          {trafficJamPending.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-yellow-400 animate-pulse"/>Waiting for you ({trafficJamPending.length})</h2>{trafficJamPending.map((challenge) => <TrafficJamChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleTrafficJamAccept} onDecline={handleTrafficJamDecline} onPlay={handleTrafficJamPlay} onRematch={handleTrafficJamRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {trafficJamActive.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-blue-400 animate-pulse"/>In Progress ({trafficJamActive.length})</h2>{trafficJamActive.map((challenge) => <TrafficJamChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleTrafficJamAccept} onDecline={handleTrafficJamDecline} onPlay={handleTrafficJamPlay} onRematch={handleTrafficJamRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {trafficJamOutgoing.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><Clock className="h-3.5 w-3.5"/>Waiting for them ({trafficJamOutgoing.length})</h2>{trafficJamOutgoing.map((challenge) => <TrafficJamChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleTrafficJamAccept} onDecline={handleTrafficJamDecline} onPlay={handleTrafficJamPlay} onRematch={handleTrafficJamRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {trafficJamFinished.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><CheckCircle2 className="h-3.5 w-3.5"/>Finished</h2>{trafficJamFinished.map((challenge) => <TrafficJamChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleTrafficJamAccept} onDecline={handleTrafficJamDecline} onPlay={handleTrafficJamPlay} onRematch={handleTrafficJamRematch} isResponding={false}/>)}</section>}
          {(!trafficJamChallenges || trafficJamChallenges.length === 0) && <Card><CardContent className="flex flex-col items-center gap-3 pb-10 pt-10 text-center"><LayoutGrid className="h-12 w-12 text-muted-foreground/30"/><p className="text-lg font-semibold">No Traffic Jam challenges yet</p><p className="max-w-xs text-sm text-muted-foreground">Challenge a player to clear the same traffic and compare points.</p><Button className="mt-2 gap-2 bg-red-600 hover:bg-red-700" onClick={openNewChallenge}><Swords className="h-4 w-4"/>Send a Traffic Jam challenge</Button></CardContent></Card>}
        </div>
      ) : activeTab === "parking-lot" ? (
        <div className="space-y-6">
          {parkingLotPending.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-yellow-400 animate-pulse"/>Waiting for you ({parkingLotPending.length})</h2>{parkingLotPending.map((challenge) => <ParkingLotChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleParkingLotAccept} onDecline={handleParkingLotDecline} onPlay={handleParkingLotPlay} onRematch={handleParkingLotRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {parkingLotActive.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-blue-400 animate-pulse"/>In Progress ({parkingLotActive.length})</h2>{parkingLotActive.map((challenge) => <ParkingLotChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleParkingLotAccept} onDecline={handleParkingLotDecline} onPlay={handleParkingLotPlay} onRematch={handleParkingLotRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {parkingLotOutgoing.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><Clock className="h-3.5 w-3.5"/>Waiting for them ({parkingLotOutgoing.length})</h2>{parkingLotOutgoing.map((challenge) => <ParkingLotChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleParkingLotAccept} onDecline={handleParkingLotDecline} onPlay={handleParkingLotPlay} onRematch={handleParkingLotRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {parkingLotFinished.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><CheckCircle2 className="h-3.5 w-3.5"/>Finished</h2>{parkingLotFinished.map((challenge) => <ParkingLotChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleParkingLotAccept} onDecline={handleParkingLotDecline} onPlay={handleParkingLotPlay} onRematch={handleParkingLotRematch} isResponding={false}/>)}</section>}
          {(!parkingLotChallenges || parkingLotChallenges.length === 0) && <Card><CardContent className="flex flex-col items-center gap-3 pb-10 pt-10 text-center"><LayoutGrid className="h-12 w-12 text-muted-foreground/30"/><p className="text-lg font-semibold">No Parking Lot challenges yet</p><p className="max-w-xs text-sm text-muted-foreground">Challenge a player to free the same car and compare points.</p><Button className="mt-2 gap-2 bg-orange-600 hover:bg-orange-700" onClick={openNewChallenge}><Swords className="h-4 w-4"/>Send a Parking Lot challenge</Button></CardContent></Card>}
        </div>
      ) : activeTab === "animal-escape" ? (
        <div className="space-y-6">
          {animalEscapePending.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-yellow-400 animate-pulse"/>Waiting for you ({animalEscapePending.length})</h2>{animalEscapePending.map((challenge) => <AnimalEscapeChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleAnimalEscapeAccept} onDecline={handleAnimalEscapeDecline} onPlay={handleAnimalEscapePlay} onRematch={handleAnimalEscapeRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {animalEscapeActive.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-blue-400 animate-pulse"/>In Progress ({animalEscapeActive.length})</h2>{animalEscapeActive.map((challenge) => <AnimalEscapeChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleAnimalEscapeAccept} onDecline={handleAnimalEscapeDecline} onPlay={handleAnimalEscapePlay} onRematch={handleAnimalEscapeRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {animalEscapeOutgoing.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><Clock className="h-3.5 w-3.5"/>Waiting for them ({animalEscapeOutgoing.length})</h2>{animalEscapeOutgoing.map((challenge) => <AnimalEscapeChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleAnimalEscapeAccept} onDecline={handleAnimalEscapeDecline} onPlay={handleAnimalEscapePlay} onRematch={handleAnimalEscapeRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {animalEscapeFinished.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><CheckCircle2 className="h-3.5 w-3.5"/>Finished</h2>{animalEscapeFinished.map((challenge) => <AnimalEscapeChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleAnimalEscapeAccept} onDecline={handleAnimalEscapeDecline} onPlay={handleAnimalEscapePlay} onRematch={handleAnimalEscapeRematch} isResponding={false}/>)}</section>}
          {(!animalEscapeChallenges || animalEscapeChallenges.length === 0) && <Card><CardContent className="flex flex-col items-center gap-3 pb-10 pt-10 text-center"><LayoutGrid className="h-12 w-12 text-muted-foreground/30"/><p className="text-lg font-semibold">No Animal Escape challenges yet</p><p className="max-w-xs text-sm text-muted-foreground">Challenge a player to free the same animals and compare points.</p><Button className="mt-2 gap-2 bg-amber-600 hover:bg-amber-700" onClick={openNewChallenge}><Swords className="h-4 w-4"/>Send an Animal Escape challenge</Button></CardContent></Card>}
        </div>
      ) : activeTab === "ring-sort" ? (
        <div className="space-y-6">
          {ringSortPending.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-yellow-400 animate-pulse"/>Waiting for you ({ringSortPending.length})</h2>{ringSortPending.map((challenge) => <RingSortChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleRingSortAccept} onDecline={handleRingSortDecline} onPlay={handleRingSortPlay} onRematch={handleRingSortRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {ringSortActive.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-blue-400 animate-pulse"/>In Progress ({ringSortActive.length})</h2>{ringSortActive.map((challenge) => <RingSortChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleRingSortAccept} onDecline={handleRingSortDecline} onPlay={handleRingSortPlay} onRematch={handleRingSortRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {ringSortOutgoing.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><Clock className="h-3.5 w-3.5"/>Waiting for them ({ringSortOutgoing.length})</h2>{ringSortOutgoing.map((challenge) => <RingSortChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleRingSortAccept} onDecline={handleRingSortDecline} onPlay={handleRingSortPlay} onRematch={handleRingSortRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {ringSortFinished.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><CheckCircle2 className="h-3.5 w-3.5"/>Finished</h2>{ringSortFinished.map((challenge) => <RingSortChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleRingSortAccept} onDecline={handleRingSortDecline} onPlay={handleRingSortPlay} onRematch={handleRingSortRematch} isResponding={false}/>)}</section>}
          {(!ringSortChallenges || ringSortChallenges.length === 0) && <Card><CardContent className="flex flex-col items-center gap-3 pb-10 pt-10 text-center"><LayoutGrid className="h-12 w-12 text-muted-foreground/30"/><p className="text-lg font-semibold">No Ring Sort challenges yet</p><p className="max-w-xs text-sm text-muted-foreground">Challenge a player to sort the same rings and compare points.</p><Button className="mt-2 gap-2 bg-violet-600 hover:bg-violet-700" onClick={openNewChallenge}><Swords className="h-4 w-4"/>Send a Ring Sort challenge</Button></CardContent></Card>}
        </div>
      ) : activeTab === "mahjong" ? (
        <div className="space-y-6">
          {mahjongPending.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-yellow-400 animate-pulse"/>Waiting for you ({mahjongPending.length})</h2>{mahjongPending.map((challenge) => <MahjongChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleMahjongAccept} onDecline={handleMahjongDecline} onPlay={handleMahjongPlay} onRematch={handleMahjongRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {mahjongActive.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-blue-400 animate-pulse"/>In Progress ({mahjongActive.length})</h2>{mahjongActive.map((challenge) => <MahjongChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleMahjongAccept} onDecline={handleMahjongDecline} onPlay={handleMahjongPlay} onRematch={handleMahjongRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {mahjongOutgoing.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><Clock className="h-3.5 w-3.5"/>Waiting for them ({mahjongOutgoing.length})</h2>{mahjongOutgoing.map((challenge) => <MahjongChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleMahjongAccept} onDecline={handleMahjongDecline} onPlay={handleMahjongPlay} onRematch={handleMahjongRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {mahjongFinished.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><CheckCircle2 className="h-3.5 w-3.5"/>Finished</h2>{mahjongFinished.map((challenge) => <MahjongChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleMahjongAccept} onDecline={handleMahjongDecline} onPlay={handleMahjongPlay} onRematch={handleMahjongRematch} isResponding={false}/>)}</section>}
          {(!mahjongChallenges || mahjongChallenges.length === 0) && <Card><CardContent className="flex flex-col items-center gap-3 pb-10 pt-10 text-center"><Layers className="h-12 w-12 text-muted-foreground/30"/><p className="text-lg font-semibold">No Mahjong challenges yet</p><p className="max-w-xs text-sm text-muted-foreground">Challenge a player to clear the same tile layout and compare points.</p><Button className="mt-2 gap-2 bg-emerald-600 hover:bg-emerald-700" onClick={openNewChallenge}><Swords className="h-4 w-4"/>Send a Mahjong challenge</Button></CardContent></Card>}
        </div>
      ) : activeTab === "odd-images" ? (
        <div className="space-y-6">
          {oddImagePending.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-yellow-400 animate-pulse"/>Waiting for you ({oddImagePending.length})</h2>{oddImagePending.map((challenge) => <OddImageChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleOddImageAccept} onDecline={handleOddImageDecline} onPlay={handleOddImagePlay} onRematch={handleOddImageRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {oddImageActive.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-blue-400 animate-pulse"/>In Progress ({oddImageActive.length})</h2>{oddImageActive.map((challenge) => <OddImageChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleOddImageAccept} onDecline={handleOddImageDecline} onPlay={handleOddImagePlay} onRematch={handleOddImageRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {oddImageOutgoing.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><Clock className="h-3.5 w-3.5"/>Waiting for them ({oddImageOutgoing.length})</h2>{oddImageOutgoing.map((challenge) => <OddImageChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleOddImageAccept} onDecline={handleOddImageDecline} onPlay={handleOddImagePlay} onRematch={handleOddImageRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {oddImageFinished.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><CheckCircle2 className="h-3.5 w-3.5"/>Finished</h2>{oddImageFinished.map((challenge) => <OddImageChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleOddImageAccept} onDecline={handleOddImageDecline} onPlay={handleOddImagePlay} onRematch={handleOddImageRematch} isResponding={false}/>)}</section>}
          {(!oddImageChallenges || oddImageChallenges.length === 0) && <Card><CardContent className="flex flex-col items-center gap-3 pb-10 pt-10 text-center"><Images className="h-12 w-12 text-muted-foreground/30"/><p className="text-lg font-semibold">No Odd Images challenges yet</p><p className="max-w-xs text-sm text-muted-foreground">Challenge a player to find the same odd images and compare points.</p><Button className="mt-2 gap-2 bg-teal-600 hover:bg-teal-700" onClick={openNewChallenge}><Swords className="h-4 w-4"/>Send an Odd Images challenge</Button></CardContent></Card>}
        </div>
      ) : activeTab === "memory-order" ? (
        <div className="space-y-6">
          {memoryOrderPending.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-yellow-400 animate-pulse"/>Waiting for you ({memoryOrderPending.length})</h2>{memoryOrderPending.map((challenge) => <MemoryOrderChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleMemoryOrderAccept} onDecline={handleMemoryOrderDecline} onPlay={handleMemoryOrderPlay} onRematch={handleMemoryOrderRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {memoryOrderActive.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-blue-400 animate-pulse"/>In Progress ({memoryOrderActive.length})</h2>{memoryOrderActive.map((challenge) => <MemoryOrderChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleMemoryOrderAccept} onDecline={handleMemoryOrderDecline} onPlay={handleMemoryOrderPlay} onRematch={handleMemoryOrderRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {memoryOrderOutgoing.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><Clock className="h-3.5 w-3.5"/>Waiting for them ({memoryOrderOutgoing.length})</h2>{memoryOrderOutgoing.map((challenge) => <MemoryOrderChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleMemoryOrderAccept} onDecline={handleMemoryOrderDecline} onPlay={handleMemoryOrderPlay} onRematch={handleMemoryOrderRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {memoryOrderFinished.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><CheckCircle2 className="h-3.5 w-3.5"/>Finished</h2>{memoryOrderFinished.map((challenge) => <MemoryOrderChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleMemoryOrderAccept} onDecline={handleMemoryOrderDecline} onPlay={handleMemoryOrderPlay} onRematch={handleMemoryOrderRematch} isResponding={false}/>)}</section>}
          {(!memoryOrderChallenges || memoryOrderChallenges.length === 0) && <Card><CardContent className="flex flex-col items-center gap-3 pb-10 pt-10 text-center"><ListOrdered className="h-12 w-12 text-muted-foreground/30"/><p className="text-lg font-semibold">No Memory Order challenges yet</p><p className="max-w-xs text-sm text-muted-foreground">Challenge a player to recall the same image sequence and compare points.</p><Button className="mt-2 gap-2 bg-fuchsia-600 hover:bg-fuchsia-700" onClick={openNewChallenge}><Swords className="h-4 w-4"/>Send a Memory Order challenge</Button></CardContent></Card>}
        </div>
      ) : activeTab === "rubiks" ? (
        <div className="space-y-6">
          {rubiksPending.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-yellow-400 animate-pulse"/>Waiting for you ({rubiksPending.length})</h2>{rubiksPending.map((challenge) => <RubiksChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleRubiksAccept} onDecline={handleRubiksDecline} onPlay={handleRubiksPlay} onRematch={handleRubiksRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {rubiksActive.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-blue-400 animate-pulse"/>In Progress ({rubiksActive.length})</h2>{rubiksActive.map((challenge) => <RubiksChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleRubiksAccept} onDecline={handleRubiksDecline} onPlay={handleRubiksPlay} onRematch={handleRubiksRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {rubiksOutgoing.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><Clock className="h-3.5 w-3.5"/>Waiting for them ({rubiksOutgoing.length})</h2>{rubiksOutgoing.map((challenge) => <RubiksChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleRubiksAccept} onDecline={handleRubiksDecline} onPlay={handleRubiksPlay} onRematch={handleRubiksRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {rubiksFinished.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><CheckCircle2 className="h-3.5 w-3.5"/>Finished</h2>{rubiksFinished.map((challenge) => <RubiksChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleRubiksAccept} onDecline={handleRubiksDecline} onPlay={handleRubiksPlay} onRematch={handleRubiksRematch} isResponding={false}/>)}</section>}
          {(!rubiksChallenges || rubiksChallenges.length === 0) && <Card><CardContent className="flex flex-col items-center gap-3 pb-10 pt-10 text-center"><Box className="h-12 w-12 text-muted-foreground/30"/><p className="text-lg font-semibold">No Rubik's Cube challenges yet</p><p className="max-w-xs text-sm text-muted-foreground">Challenge a player to solve the same scramble and compare points.</p><Button className="mt-2 gap-2 bg-rose-600 hover:bg-rose-700" onClick={openNewChallenge}><Swords className="h-4 w-4"/>Send a Rubik's Cube challenge</Button></CardContent></Card>}
        </div>
      ) : activeQuizSubject && activeQuizSubjectConfig ? (
        <div className="space-y-6">
          {quizTabPending.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-yellow-400 animate-pulse"/>Waiting for you ({quizTabPending.length})</h2>{quizTabPending.map((challenge) => <QuizChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleQuizAccept} onDecline={handleQuizDecline} onPlay={handleQuizPlay} onRematch={handleQuizRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {quizTabActive.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-blue-400 animate-pulse"/>In Progress ({quizTabActive.length})</h2>{quizTabActive.map((challenge) => <QuizChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleQuizAccept} onDecline={handleQuizDecline} onPlay={handleQuizPlay} onRematch={handleQuizRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {quizTabOutgoing.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><Clock className="h-3.5 w-3.5"/>Waiting for them ({quizTabOutgoing.length})</h2>{quizTabOutgoing.map((challenge) => <QuizChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleQuizAccept} onDecline={handleQuizDecline} onPlay={handleQuizPlay} onRematch={handleQuizRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {quizTabFinished.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><CheckCircle2 className="h-3.5 w-3.5"/>Finished</h2>{quizTabFinished.map((challenge) => <QuizChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleQuizAccept} onDecline={handleQuizDecline} onPlay={handleQuizPlay} onRematch={handleQuizRematch} isResponding={false}/>)}</section>}
          {quizTabChallenges.length === 0 && <Card><CardContent className="flex flex-col items-center gap-3 pb-10 pt-10 text-center"><span className="text-4xl">{activeQuizSubjectConfig.emoji}</span><p className="text-lg font-semibold">No {activeQuizSubjectConfig.shortName} challenges yet</p><p className="max-w-xs text-sm text-muted-foreground">Challenge a player to answer the same {activeQuizSubjectConfig.shortName.toLowerCase()} quiz and compare points.</p><Button className={`mt-2 gap-2 ${activeQuizSubjectConfig.theme.btn}`} onClick={openNewChallenge}><Swords className="h-4 w-4"/>Send a {activeQuizSubjectConfig.shortName} challenge</Button></CardContent></Card>}
        </div>
      ) : activeTab === "jigsaw" ? (
        <div className="space-y-6">
          {jigsawPending.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border border-border rounded-lg px-3 py-1.5 w-fit shadow-sm">
                <div className="w-2 h-2 rounded-full bg-yellow-400 animate-pulse" />{" "}
                Waiting for you ({jigsawPending.length})
              </h2>
              {jigsawPending.map((c) => (
                <JigsawChallengeCard
                  key={c.id}
                  challenge={c}
                  myProfileId={profileId!}
                  onAccept={handleJigsawAccept}
                  onDecline={handleJigsawDecline}
                  onPlay={handleJigsawPlay}
                  onRematch={handleJigsawRematch}
                  onShare={handleShare}
                  isResponding={respondingId === c.id}
                />
              ))}
            </section>
          )}
          {jigsawActive.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border border-border rounded-lg px-3 py-1.5 w-fit shadow-sm">
                <div className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />{" "}
                In Progress ({jigsawActive.length})
              </h2>
              {jigsawActive.map((c) => (
                <JigsawChallengeCard
                  key={c.id}
                  challenge={c}
                  myProfileId={profileId!}
                  onAccept={handleJigsawAccept}
                  onDecline={handleJigsawDecline}
                  onPlay={handleJigsawPlay}
                  onRematch={handleJigsawRematch}
                  onShare={handleShare}
                  isResponding={respondingId === c.id}
                />
              ))}
            </section>
          )}
          {jigsawOutgoing.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border border-border rounded-lg px-3 py-1.5 w-fit shadow-sm">
                <Clock className="w-3.5 h-3.5" /> Waiting for them (
                {jigsawOutgoing.length})
              </h2>
              {jigsawOutgoing.map((c) => (
                <JigsawChallengeCard
                  key={c.id}
                  challenge={c}
                  myProfileId={profileId!}
                  onAccept={handleJigsawAccept}
                  onDecline={handleJigsawDecline}
                  onPlay={handleJigsawPlay}
                  onRematch={handleJigsawRematch}
                  onShare={handleShare}
                  isResponding={respondingId === c.id}
                />
              ))}
            </section>
          )}
          {jigsawFinished.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border border-border rounded-lg px-3 py-1.5 w-fit shadow-sm">
                <CheckCircle2 className="w-3.5 h-3.5" /> Finished
              </h2>
              {jigsawFinished.map((c) => (
                <JigsawChallengeCard
                  key={c.id}
                  challenge={c}
                  myProfileId={profileId!}
                  onAccept={handleJigsawAccept}
                  onDecline={handleJigsawDecline}
                  onPlay={handleJigsawPlay}
                  onRematch={handleJigsawRematch}
                  onShare={handleShare}
                  isResponding={false}
                />
              ))}
            </section>
          )}
          {(!jigsawChallenges || jigsawChallenges.length === 0) && (
            <Card>
              <CardContent className="pt-10 pb-10 flex flex-col items-center gap-3 text-center">
                <Puzzle className="w-12 h-12 text-muted-foreground/30" />
                <p className="font-semibold text-lg">
                  No Jigsaw challenges yet
                </p>
                <p className="text-sm text-muted-foreground max-w-xs">
                  Challenge a friend to solve the same picture puzzle. Compare
                  scores to win 10 gems!
                </p>
                <Button
                  className="mt-2 gap-2 bg-amber-600 hover:bg-amber-700"
                  onClick={openNewChallenge}
                >
                  <Puzzle className="w-4 h-4" /> Send a jigsaw challenge
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {duelPending.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border border-border rounded-lg px-3 py-1.5 w-fit shadow-sm">
                <div className="w-2 h-2 rounded-full bg-yellow-400 animate-pulse" />{" "}
                Waiting for you ({duelPending.length})
              </h2>
              {duelPending.map((d) => (
                <MemoryDuelCard
                  key={d.id}
                  duel={d}
                  myProfileId={profileId}
                  onAccept={handleDuelAccept}
                  onDecline={handleDuelDecline}
                  onPlay={handleDuelPlay}
                   onRematch={handleMemoryRematch}
                  onShare={handleShare}
                  isResponding={respondingId === d.id}
                />
              ))}
            </section>
          )}
          {duelActive.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border border-border rounded-lg px-3 py-1.5 w-fit shadow-sm">
                <div className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />{" "}
                In Progress ({duelActive.length})
              </h2>
              {duelActive.map((d) => (
                <MemoryDuelCard
                  key={d.id}
                  duel={d}
                  myProfileId={profileId}
                  onAccept={handleDuelAccept}
                  onDecline={handleDuelDecline}
                  onPlay={handleDuelPlay}
                   onRematch={handleMemoryRematch}
                  onShare={handleShare}
                  isResponding={respondingId === d.id}
                />
              ))}
            </section>
          )}
          {duelOutgoing.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border border-border rounded-lg px-3 py-1.5 w-fit shadow-sm">
                <Clock className="w-3.5 h-3.5" /> Waiting for them (
                {duelOutgoing.length})
              </h2>
              {duelOutgoing.map((d) => (
                <MemoryDuelCard
                  key={d.id}
                  duel={d}
                  myProfileId={profileId}
                  onAccept={handleDuelAccept}
                  onDecline={handleDuelDecline}
                  onPlay={handleDuelPlay}
                   onRematch={handleMemoryRematch}
                  onShare={handleShare}
                  isResponding={respondingId === d.id}
                />
              ))}
            </section>
          )}
          {duelFinished.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border border-border rounded-lg px-3 py-1.5 w-fit shadow-sm">
                <CheckCircle2 className="w-3.5 h-3.5" /> Finished
              </h2>
              {duelFinished.map((d) => (
                <MemoryDuelCard
                  key={d.id}
                  duel={d}
                  myProfileId={profileId}
                  onAccept={handleDuelAccept}
                  onDecline={handleDuelDecline}
                  onPlay={handleDuelPlay}
                   onRematch={handleMemoryRematch}
                  onShare={handleShare}
                  isResponding={false}
                />
              ))}
            </section>
          )}
          {(!duels || duels.length === 0) && (
            <Card>
              <CardContent className="pt-10 pb-10 flex flex-col items-center gap-3 text-center">
                <Brain className="w-12 h-12 text-muted-foreground/30" />
                <p className="font-semibold text-lg">
                  No Memory Match duels yet
                </p>
                <p className="text-sm text-muted-foreground max-w-xs">
                  Challenge a friend to a head-to-head Memory Match. Flip all
                  pairs the fastest to win 10 gems!
                </p>
                <Button
                  className="mt-2 gap-2 bg-violet-600 hover:bg-violet-700"
                  onClick={openNewChallenge}
                >
                  <Brain className="w-4 h-4" /> Send a memory duel
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      <MobileContentDisclosure
        id="challenge-guidance"
        title="More about challenges"
        className="rounded-2xl border border-border bg-card p-3 md:px-5 md:py-5"
      >
      <section
        aria-labelledby="challenge-help-heading"
        className="text-sm leading-relaxed text-muted-foreground"
      >
        <h2 id="challenge-help-heading" className="text-lg font-semibold text-foreground">
          How challenges work
        </h2>
        <p className="mt-2">
          No account is needed to start a challenge. Choose the Challenge button,
            select any game — Sudoku, Memory Match, Jigsaw, Word Search, Minesweeper, Slide Puzzle, 2048, Jumble Words, Snake, Maze, Pipe Connect, Ball Roll, Maths Operator, Light Connect, Aptitude, Box Push, Liquid Tube, Ball Sort, Number Sums, Nonogram, Find the Number, Solitaire, Spider Solitaire, FreeCell Solitaire, Pyramid Solitaire, Tripeaks Solitaire, Crescent Solitaire, Color Loops, Color Fill, Color Balls, Tens, Crossword, Number Search, Number Path, Color Connect, Mastermind, Typing Rush, Shikaku, Ring Sort, Traffic Jam, Parking Lot, Animal Escape, Odd Images, Memory Order, Mahjong Solitaire, or a quiz — to challenge another player on the same puzzle or questions.
        </p>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div>
            <h3 className="font-semibold text-foreground">What challenges are</h3>
            <p className="mt-1">
              Both players compete on the same puzzle or board, and the higher
              score wins.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-foreground">How invitations work</h3>
            <p className="mt-1">
              Share the invitation link. Your friend can accept as a guest,
              without signing in. Unaccepted invitations expire after 7 days and
              are removed from the list 7 days later. Accepted challenges that
              are still unfinished expire 14 days after being sent and disappear;
              completed challenges stay visible. If one expires, its link still
              lets players start a solo game or send a fresh challenge.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-foreground">How scoring works</h3>
            <p className="mt-1">
              Every ranked game uses one unified model: the level sets a base
              scaled by game effort and par time, then a 0.60×–1.20× performance
              curve where speed and move/guess efficiency each add at most 10%,
              before game-specific penalties for hints, mistakes, resets, or
              extra moves. Abandoned rounds earn 25% × progress or accuracy
              (0 with no progress), and any positive score has a 10-point floor.
              Card games also keep a separate classic table score. Winners earn
              gems and ties reward both players.
            </p>
          </div>
        </div>
      </section>
      </MobileContentDisclosure>

      <NewChallengeDialog
        open={showNew}
        onClose={closeNewChallenge}
        myProfileId={profileId}
        gameMode={gameMode}
        initialData={rematchData ?? undefined}
        onShareCreated={(data) => {
          setShareSheetData({
            token: data.token,
            label: challengeShareLabel(data.gameType),
          });
        }}
      />

      {shareSheetData && (
        <ChallengeShareSheet
          open={true}
          onClose={() => setShareSheetData(null)}
          shareToken={shareSheetData.token}
          label={shareSheetData.label}
        />
      )}
    </div>
  );
}

