import React, { useState, useEffect } from "react";
import { useLocation, useSearch, Link } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { usePageMeta } from "@/components/page-meta";
import { CachedAvatar } from "@/components/cached-avatar";
import { signOut, startGoogleSignIn } from "@/lib/native-auth";
import { syncAdFreeFlag } from "@/lib/ad-configuration";
import { appShareUrlForPath } from "@/lib/app-links";
import {
  useGetProfile,
  getGetProfileQueryKey,
  useUpdateProfile,
  useGetProfileBadges,
  getGetProfileBadgesQueryKey,
  useGetPlayerStats,
  getGetPlayerStatsQueryKey,
  customFetch,
} from "@workspace/api-client-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { GameCombobox } from "@/components/game-combobox";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { toast } from "sonner";
import {
  LogIn,
  LogOut,
  User,
  Smartphone,
  Share2,
  Trophy,
  Gem,
  Flame,
  Volume2,
  Baby,
  Dumbbell,
  Globe,
  Hash,
  Target,
  TrendingUp,
  Zap,
  Clock,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Brain,
  Box,
  Layers,
  Puzzle,
  BarChart2,
  ExternalLink,
  Info,
  Copy,
  Trash2,
  Search,
  Check,
  Bomb,
  Grid3x3,
  Images,
  LetterText,
  ListOrdered,
  List,
  LayoutGrid,
  LayoutDashboard,
  Type,
  Accessibility,
  Keyboard,
  Bell,
  ShieldCheck,
  Mail,
  Newspaper,
} from "lucide-react";
import { Snake } from "@/components/snake-icon";
import { PipeConnect } from "@/components/pipe-connect-icon";
import { BallRoll } from "@/components/ball-roll-icon";
import { MathsOperator } from "@/components/maths-operator-icon";
import { LightConnect } from "@/components/light-connect-icon";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { BADGE_META, formatPeriodLabel } from "@/lib/badge-utils";
import { BadgeShareSheet } from "@/components/badge-share-sheet";
import { LevelCard, RankGuide } from "@/components/level-badge";
import { ShareAchievementButton } from "@/components/share-achievement";
import { ACHIEVEMENT_META, type AchievementsData } from "@/lib/achievement-utils";
import { MergeGuestProgress } from "@/components/merge-guest-progress";
import { getWordSearchHistory, summarizeWordSearchStats, WORD_SEARCH_STATS_UPDATED } from "@/lib/word-search-stats";
import { getMinesweeperHistory, summarizeMinesweeperStats, MINESWEEPER_STATS_UPDATED } from "@/lib/minesweeper-stats";
import { getSlidePuzzleHistory, summarizeSlidePuzzleStats, SLIDE_PUZZLE_STATS_UPDATED } from "@/lib/slide-puzzle-stats";
import { SLIDE_PUZZLE_LEVELS } from "@/lib/slide-puzzle";
import { GAME_2048_LEVELS } from "@/lib/game-2048";
import { getGame2048History, summarizeGame2048Stats, GAME_2048_STATS_UPDATED } from "@/lib/game-2048-stats";
import { JUMBLE_LEVELS } from "@/lib/jumble-words";
import { getJumbleHistory, summarizeJumbleStats, JUMBLE_STATS_UPDATED } from "@/lib/jumble-stats";
import { SNAKE_LEVELS } from "@/lib/snake";
import { PIPE_CONNECT_LEVELS } from "@/lib/pipe-connect";
import { getSnakeHistory, summarizeSnakeStats, SNAKE_STATS_UPDATED } from "@/lib/snake-stats";
import { getPipeConnectHistory, summarizePipeConnectStats, PIPE_CONNECT_STATS_UPDATED } from "@/lib/pipe-connect-stats";
import { getBallRollHistory, summarizeBallRollStats, BALL_ROLL_STATS_UPDATED } from "@/lib/ball-roll-stats";
import { BALL_ROLL_LEVELS } from "@/lib/ball-roll";
import { getMazeHistory, summarizeMazeStats, MAZE_STATS_UPDATED } from "@/lib/maze-stats";
import { MAZE_LEVELS } from "@/lib/maze";
import { MATHS_OPERATOR_LEVELS } from "@/lib/maths-operator";
import { LIGHT_CONNECT_LEVELS } from "@/lib/light-connect";
import { APTITUDE_LEVELS } from "@/lib/aptitude";
import { BOX_PUSH_LEVELS } from "@/lib/box-push";
import { LIQUID_TUBE_LEVELS } from "@/lib/liquid-tube";
import { getLiquidTubeHistory, summarizeLiquidTubeStats, LIQUID_TUBE_STATS_UPDATED } from "@/lib/liquid-tube-stats";
import { LiquidTube } from "@/components/liquid-tube-icon";
import { BALL_SORT_LEVELS } from "@/lib/ball-sort";
import { getBallSortHistory, summarizeBallSortStats, BALL_SORT_STATS_UPDATED } from "@/lib/ball-sort-stats";
import { BallSort } from "@/components/ball-sort-icon";
import { NUMBER_SUMS_LEVELS } from "@/lib/number-sums";
import { getNumberSumsHistory, summarizeNumberSumsStats, NUMBER_SUMS_STATS_UPDATED } from "@/lib/number-sums-stats";
import { NumberSums } from "@/components/number-sums-icon";
import { NONOGRAM_LEVELS } from "@/lib/nonogram";
import { FIND_NUMBER_LEVELS } from "@/lib/find-number";
import { SOLITAIRE_LEVELS } from "@/lib/solitaire";
import { SPIDER_LEVELS } from "@/lib/spider";
import { FREECELL_LEVELS } from "@/lib/freecell";
import { PYRAMID_LEVELS } from "@/lib/pyramid";
import { TRIPEAKS_LEVELS } from "@/lib/tripeaks";
import { CRESCENT_LEVELS } from "@/lib/crescent";
import { getNonogramHistory, summarizeNonogramStats, NONOGRAM_STATS_UPDATED } from "@/lib/nonogram-stats";
import { getFindNumberHistory, summarizeFindNumberStats, FIND_NUMBER_STATS_UPDATED } from "@/lib/find-number-stats";
import { Nonogram } from "@/components/nonogram-icon";
import { FindNumber } from "@/components/find-number-icon";
import { getSolitaireHistory, summarizeSolitaireStats, SOLITAIRE_STATS_UPDATED } from "@/lib/solitaire-stats";
import { getSpiderHistory, summarizeSpiderStats, SPIDER_STATS_UPDATED } from "@/lib/spider-stats";
import { getFreecellHistory, summarizeFreecellStats, FREECELL_STATS_UPDATED } from "@/lib/freecell-stats";
import { getPyramidHistory, summarizePyramidStats, PYRAMID_STATS_UPDATED } from "@/lib/pyramid-stats";
import { getTripeaksHistory, summarizeTripeaksStats, TRIPEAKS_STATS_UPDATED } from "@/lib/tripeaks-stats";
import { getCrescentHistory, summarizeCrescentStats, CRESCENT_STATS_UPDATED } from "@/lib/crescent-stats";
import { Solitaire } from "@/components/solitaire-icon";
import { Spider } from "@/components/spider-icon";
import { Freecell } from "@/components/freecell-icon";
import { Pyramid } from "@/components/pyramid-icon";
import { Tripeaks } from "@/components/tripeaks-icon";
import { Crescent } from "@/components/crescent-icon";
import { COLOR_LOOPS_LEVELS } from "@/lib/color-loops";
import { getColorLoopsHistory, summarizeColorLoopsStats, COLOR_LOOPS_STATS_UPDATED } from "@/lib/color-loops-stats";
import { ColorLoops } from "@/components/color-loops-icon";
import { COLOR_FILL_LEVELS_BY_ID } from "@/lib/color-fill";
import { COLOR_BALLS_LEVELS_BY_ID } from "@/lib/color-balls";
import { TENS_LEVELS } from "@/lib/tens";
import { getColorFillHistory, summarizeColorFillStats, COLOR_FILL_STATS_UPDATED } from "@/lib/color-fill-stats";
import { getColorBallsHistory, summarizeColorBallsStats, COLOR_BALLS_STATS_UPDATED } from "@/lib/color-balls-stats";
import { getTensHistory, summarizeTensStats, TENS_STATS_UPDATED } from "@/lib/tens-stats";
import { CROSSWORD_LEVELS } from "@/lib/crossword";
import { getCrosswordHistory, summarizeCrosswordStats, CROSSWORD_STATS_UPDATED } from "@/lib/crossword-stats";
import { NUMBER_SEARCH_LEVELS } from "@/lib/number-search";
import { getNumberSearchHistory, summarizeNumberSearchStats, NUMBER_SEARCH_STATS_UPDATED } from "@/lib/number-search-stats";
import { NUMBER_PATH_LEVELS } from "@/lib/number-path";
import { getNumberPathHistory, summarizeNumberPathStats, NUMBER_PATH_STATS_UPDATED } from "@/lib/number-path-stats";
import { COLOR_CONNECT_LEVELS } from "@/lib/color-connect";
import { getColorConnectHistory, summarizeColorConnectStats, COLOR_CONNECT_STATS_UPDATED } from "@/lib/color-connect-stats";
import { MASTERMIND_LEVELS } from "@/lib/mastermind";
import { getMastermindHistory, summarizeMastermindStats, MASTERMIND_STATS_UPDATED } from "@/lib/mastermind-stats";
import { TYPING_RUSH_LEVELS } from "@/lib/typing-rush";
import { getTypingRushHistory, summarizeTypingRushStats, TYPING_RUSH_STATS_UPDATED } from "@/lib/typing-rush-stats";
import { SHIKAKU_LEVELS_BY_ID } from "@/lib/shikaku";
import { getShikakuHistory, summarizeShikakuStats, SHIKAKU_STATS_UPDATED } from "@/lib/shikaku-stats";
import { ColorFill } from "@/components/color-fill-icon";
import { ColorBalls } from "@/components/color-balls-icon";
import { Tens } from "@/components/tens-icon";
import { Crossword } from "@/components/crossword-icon";
import { NumberSearch } from "@/components/number-search-icon";
import { NumberPath } from "@/components/number-path-icon";
import { ColorConnect } from "@/components/color-connect-icon";
import { Mastermind } from "@/components/mastermind-icon";
import { Shikaku } from "@/components/shikaku-icon";
import { RING_SORT_LEVELS } from "@/lib/ring-sort";
import { BOLT_SORT_LEVELS, BOLT_SORT_VISIBLE } from "@/lib/bolt-sort";
import { TRAFFIC_JAM_LEVELS } from "@/lib/traffic-jam";
import { ANIMAL_ESCAPE_LEVELS } from "@/lib/animal-escape";
import { getRingSortHistory, summarizeRingSortStats, RING_SORT_STATS_UPDATED } from "@/lib/ring-sort-stats";
import { getBoltSortHistory, summarizeBoltSortStats, BOLT_SORT_STATS_UPDATED } from "@/lib/bolt-sort-stats";
import { getTrafficJamHistory, summarizeTrafficJamStats, TRAFFIC_JAM_STATS_UPDATED } from "@/lib/traffic-jam-stats";
import { getAnimalEscapeHistory, summarizeAnimalEscapeStats, ANIMAL_ESCAPE_STATS_UPDATED } from "@/lib/animal-escape-stats";
import { RingSort } from "@/components/ring-sort-icon";
import { BoltSort } from "@/components/bolt-sort-icon";
import { TrafficJam } from "@/components/traffic-jam-icon";
import { PARKING_LOT_LEVELS } from "@/lib/parking-lot";
import { getParkingLotHistory, summarizeParkingLotStats, PARKING_LOT_STATS_UPDATED } from "@/lib/parking-lot-stats";
import { ParkingLot } from "@/components/parking-lot-icon";
import { AnimalEscape } from "@/components/animal-escape-icon";
import { getAptitudeHistory, summarizeAptitudeStats, APTITUDE_STATS_UPDATED } from "@/lib/aptitude-stats";
import { getBoxPushHistory, summarizeBoxPushStats, BOX_PUSH_STATS_UPDATED } from "@/lib/box-push-stats";
import { Aptitude } from "@/components/aptitude-icon";
import { BoxPush } from "@/components/box-push-icon";

import { getLightConnectHistory, summarizeLightConnectStats, LIGHT_CONNECT_STATS_UPDATED } from "@/lib/light-connect-stats";
import { getMathsOperatorHistory, summarizeMathsOperatorStats, MATHS_OPERATOR_STATS_UPDATED } from "@/lib/maths-operator-stats";
import { ODD_IMAGE_LEVELS, ODD_IMAGE_LEVEL_ORDER } from "@/lib/odd-images";
import { getOddImageHistory, summarizeOddImageStats, ODD_IMAGES_STATS_UPDATED } from "@/lib/odd-image-stats";
import { MEMORY_ORDER_LEVELS, MEMORY_ORDER_LEVEL_ORDER } from "@/lib/memory-order";
import { MAHJONG_LEVELS, MAHJONG_LEVEL_ORDER } from "@/lib/mahjong";
import { getMemoryOrderHistory, summarizeMemoryOrderStats, MEMORY_ORDER_STATS_UPDATED } from "@/lib/memory-order-stats";
import { getMahjongHistory, summarizeMahjongStats, MAHJONG_STATS_UPDATED } from "@/lib/mahjong-stats";
import { RUBIKS_LEVELS, RUBIKS_VISIBLE } from "@/lib/rubiks";
import { getRubiksHistory, summarizeRubiksStats, RUBIKS_STATS_UPDATED } from "@/lib/rubiks-stats";
import { WORD_SEARCH_LEVELS } from "@/lib/word-search";
import { MINESWEEPER_LEVELS } from "@/lib/minesweeper";
import { JIGSAW_SIZE_NAMES } from "@/lib/jigsaw-session";
import { QUIZ_SUBJECTS, QUIZ_LEVELS, quizGameId, quizSubject, quizSubjectForGameId, type QuizGameId, type QuizSubject } from "@/lib/quiz";
import { GAME_ICONS, gameIconColor } from "@/lib/game-icons";
import { GAME_CATEGORY_LABELS, categoryRank, gameCategoryFor } from "@/lib/game-categories";
import { getQuizHistory, summarizeQuizStats, QUIZ_STATS_UPDATED } from "@/lib/quiz-stats";
import { FONT_SIZE_OPTIONS, useFontSize } from "@/hooks/use-font-size";
import { getPortalView, getReduceMotion, setPortalView, setReduceMotion, type PortalGameView, type AchievementDisplayMode } from "@/lib/device-preferences";
import { useAchievementDisplayMode } from "@/hooks/use-achievement-display";

// ─── Constants ────────────────────────────────────────────────────────────────

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

// ─── Sudoku Streak Calendar ───────────────────────────────────────────────────

function StreakCalendar({ profileId }: { profileId: number }) {
  const today = new Date();
  const [viewDate, setViewDate] = useState(
    new Date(today.getFullYear(), today.getMonth(), 1),
  );
  const month = `${viewDate.getFullYear()}-${String(viewDate.getMonth() + 1).padStart(2, "0")}`;

  const { data: streakInfo } = useQuery({
    queryKey: [`/api/sudoku-daily-challenge/streak/${profileId}`],
    queryFn: () =>
      customFetch<{ currentStreak: number; longestStreak: number; completedToday: boolean }>(
        `/api/sudoku-daily-challenge/streak/${profileId}`,
      ),
    enabled: !!profileId,
  });

  const { data: historyData } = useQuery({
    queryKey: [`/api/sudoku-daily-challenge/history/${profileId}`, month],
    queryFn: () =>
      customFetch<{ month: string; completedDates: string[] }>(
        `/api/sudoku-daily-challenge/history/${profileId}?month=${month}`,
      ),
    enabled: !!profileId,
  });

  const completedSet = new Set(historyData?.completedDates ?? []);
  const daysInMonth = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 0).getDate();
  const startWeekday = new Date(viewDate.getFullYear(), viewDate.getMonth(), 1).getDay();
  const todayStr = today.toISOString().slice(0, 10);
  const isPrevDisabled = viewDate <= new Date(today.getFullYear() - 1, today.getMonth(), 1);
  const isNextDisabled = viewDate >= new Date(today.getFullYear(), today.getMonth(), 1);

  return (
    <Card className="shadow-sm border-orange-200/60">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base">
            <Flame className="w-4 h-4 text-orange-500" /> Daily Sudoku Streak
          </CardTitle>
          <div className="flex items-center gap-3 text-sm">
            <div className="text-center">
              <p className="text-xl font-black text-orange-500">{streakInfo?.currentStreak ?? 0}</p>
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider">streak</p>
            </div>
            <div className="w-px h-8 bg-border" />
            <div className="text-center">
              <p className="text-xl font-black text-primary">{streakInfo?.longestStreak ?? 0}</p>
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider">best</p>
            </div>
            <Link
              href="/daily-challenge"
              className="text-xs text-orange-500 underline underline-offset-2 ml-1 text-right"
            >
              Play today →
            </Link>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center justify-between">
          <button
            onClick={() => setViewDate((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))}
            disabled={isPrevDisabled}
            className="p-1 rounded hover:bg-muted disabled:opacity-30 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <p className="text-sm font-semibold">{MONTH_NAMES[viewDate.getMonth()]} {viewDate.getFullYear()}</p>
          <button
            onClick={() => setViewDate((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))}
            disabled={isNextDisabled}
            className="p-1 rounded hover:bg-muted disabled:opacity-30 transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
        <div className="grid grid-cols-7 gap-1">
          {WEEKDAYS.map((d) => (
            <div key={d} className="text-center text-[10px] font-semibold text-muted-foreground py-1">{d}</div>
          ))}
          {Array.from({ length: startWeekday }, (_, i) => <div key={`e-${i}`} />)}
          {Array.from({ length: daysInMonth }, (_, i) => {
            const day = i + 1;
            const dateStr = `${month}-${String(day).padStart(2, "0")}`;
            const done = completedSet.has(dateStr);
            const isToday = dateStr === todayStr;
            const isFuture = dateStr > todayStr;
            return (
              <div
                key={day}
                title={done ? `Completed ${dateStr}` : undefined}
                className={[
                  "aspect-square flex items-center justify-center rounded-full text-xs font-semibold transition-colors",
                  done ? "bg-orange-500 text-white"
                    : isToday ? "ring-2 ring-orange-400 text-foreground"
                    : isFuture ? "text-muted-foreground/40"
                    : "text-muted-foreground",
                ].join(" ")}
              >
                {done ? "🔥" : day}
              </div>
            );
          })}
        </div>
        <p className="text-[11px] text-muted-foreground text-center">
          {completedSet.size} day{completedSet.size !== 1 ? "s" : ""} completed this month
        </p>
      </CardContent>
    </Card>
  );
}

// ─── Memory Streak Calendar ───────────────────────────────────────────────────

function MemoryStreakCalendar({ profileId }: { profileId: number }) {
  const now = new Date();
  const utcYear = now.getUTCFullYear();
  const utcMonth = now.getUTCMonth();
  const [viewYear, setViewYear] = useState(utcYear);
  const [viewMonth, setViewMonth] = useState(utcMonth);
  const month = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;

  const { data: streakInfo } = useQuery({
    queryKey: [`/api/memory-games/streak/${profileId}`],
    queryFn: () =>
      customFetch<{ currentStreak: number; longestStreak: number; completedToday: boolean }>(
        `/api/memory-games/streak/${profileId}`,
      ),
    enabled: !!profileId,
  });

  const { data: historyData } = useQuery({
    queryKey: [`/api/memory-challenges/history/${profileId}`, month],
    queryFn: () =>
      customFetch<{ month: string; completedDates: string[] }>(
        `/api/memory-challenges/history/${profileId}?month=${month}`,
      ),
    enabled: !!profileId,
  });

  const completedSet = new Set(historyData?.completedDates ?? []);
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
  const startWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
  const todayStr = now.toISOString().slice(0, 10);

  const goPrev = () => {
    if (viewMonth === 0) { setViewYear((y) => y - 1); setViewMonth(11); }
    else setViewMonth((m) => m - 1);
  };
  const goNext = () => {
    if (viewMonth === 11) { setViewYear((y) => y + 1); setViewMonth(0); }
    else setViewMonth((m) => m + 1);
  };
  const isPrevDisabled = viewYear < utcYear - 1 || (viewYear === utcYear - 1 && viewMonth <= utcMonth);
  const isNextDisabled = viewYear === utcYear && viewMonth >= utcMonth;

  return (
    <Card className="shadow-sm border-purple-200/60">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base">
            <Brain className="w-4 h-4 text-purple-500" /> Daily Memory Streak
          </CardTitle>
          <div className="flex items-center gap-3 text-sm">
            <div className="text-center">
              <p className="text-xl font-black text-purple-500">{streakInfo?.currentStreak ?? 0}</p>
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider">streak</p>
            </div>
            <div className="w-px h-8 bg-border" />
            <div className="text-center">
              <p className="text-xl font-black text-primary">{streakInfo?.longestStreak ?? 0}</p>
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider">best</p>
            </div>
            <Link
              href="/memory-challenge/"
              className="text-xs text-purple-500 underline underline-offset-2 ml-1 text-right"
            >
              Play today →
            </Link>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center justify-between">
          <button onClick={goPrev} disabled={isPrevDisabled} className="p-1 rounded hover:bg-muted disabled:opacity-30 transition-colors">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <p className="text-sm font-semibold">{MONTH_NAMES[viewMonth]} {viewYear}</p>
          <button onClick={goNext} disabled={isNextDisabled} className="p-1 rounded hover:bg-muted disabled:opacity-30 transition-colors">
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
        <div className="grid grid-cols-7 gap-1">
          {WEEKDAYS.map((d) => (
            <div key={d} className="text-center text-[10px] font-semibold text-muted-foreground py-1">{d}</div>
          ))}
          {Array.from({ length: startWeekday }, (_, i) => <div key={`e-${i}`} />)}
          {Array.from({ length: daysInMonth }, (_, i) => {
            const day = i + 1;
            const dateStr = `${month}-${String(day).padStart(2, "0")}`;
            const done = completedSet.has(dateStr);
            const isToday = dateStr === todayStr;
            const isFuture = dateStr > todayStr;
            return (
              <div
                key={day}
                title={done ? `Played on ${dateStr}` : undefined}
                className={[
                  "aspect-square flex items-center justify-center rounded-full text-xs font-semibold transition-colors",
                  done ? "bg-purple-500 text-white"
                    : isToday ? "ring-2 ring-purple-400 text-foreground"
                    : isFuture ? "text-muted-foreground/40"
                    : "text-muted-foreground",
                ].join(" ")}
              >
                {done ? "🃏" : day}
              </div>
            );
          })}
        </div>
        <p className="text-[11px] text-muted-foreground text-center">
          {completedSet.size} day{completedSet.size !== 1 ? "s" : ""} played this month
        </p>
      </CardContent>
    </Card>
  );
}

function JigsawDailyCalendar({ profileId }: { profileId: number }) {
  const now = new Date();
  const utcYear = now.getUTCFullYear();
  const utcMonth = now.getUTCMonth();
  const [viewYear, setViewYear] = useState(utcYear);
  const [viewMonth, setViewMonth] = useState(utcMonth);
  const month = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;

  const { data: historyData } = useQuery({
    queryKey: [`/api/jigsaw-daily-challenge/history/${profileId}`, month],
    queryFn: () =>
      customFetch<{ month: string; completedDates: string[] }>(
        `/api/jigsaw-daily-challenge/history/${profileId}?month=${month}`,
      ),
    enabled: !!profileId,
  });

  const completedSet = new Set(historyData?.completedDates ?? []);
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
  const startWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
  const todayStr = now.toISOString().slice(0, 10);

  const goPrev = () => {
    if (viewMonth === 0) { setViewYear((year) => year - 1); setViewMonth(11); }
    else setViewMonth((currentMonth) => currentMonth - 1);
  };
  const goNext = () => {
    if (viewMonth === 11) { setViewYear((year) => year + 1); setViewMonth(0); }
    else setViewMonth((currentMonth) => currentMonth + 1);
  };
  const isPrevDisabled = viewYear < utcYear - 1 || (viewYear === utcYear - 1 && viewMonth <= utcMonth);
  const isNextDisabled = viewYear === utcYear && viewMonth >= utcMonth;

  return (
    <Card className="shadow-sm border-amber-200/60 dark:border-amber-800/40">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base">
            <Puzzle className="w-4 h-4 text-amber-600" /> Daily Jigsaw Challenge
          </CardTitle>
          <Link
            href="/jigsaw-challenge"
            className="text-xs text-amber-700 dark:text-amber-300 underline underline-offset-2 text-right"
          >
            Play today →
          </Link>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center justify-between">
          <button onClick={goPrev} disabled={isPrevDisabled} className="p-1 rounded hover:bg-muted disabled:opacity-30 transition-colors">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <p className="text-sm font-semibold">{MONTH_NAMES[viewMonth]} {viewYear}</p>
          <button onClick={goNext} disabled={isNextDisabled} className="p-1 rounded hover:bg-muted disabled:opacity-30 transition-colors">
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
        <div className="grid grid-cols-7 gap-1">
          {WEEKDAYS.map((day) => (
            <div key={day} className="text-center text-[10px] font-semibold text-muted-foreground py-1">{day}</div>
          ))}
          {Array.from({ length: startWeekday }, (_, index) => <div key={`e-${index}`} />)}
          {Array.from({ length: daysInMonth }, (_, index) => {
            const day = index + 1;
            const dateStr = `${month}-${String(day).padStart(2, "0")}`;
            const done = completedSet.has(dateStr);
            const isToday = dateStr === todayStr;
            const isFuture = dateStr > todayStr;
            return (
              <div
                key={day}
                title={done ? `Completed ${dateStr}` : undefined}
                className={[
                  "aspect-square flex items-center justify-center rounded-full text-xs font-semibold transition-colors",
                  done ? "bg-amber-600 text-white"
                    : isToday ? "ring-2 ring-amber-500 text-foreground"
                    : isFuture ? "text-muted-foreground/40"
                    : "text-muted-foreground",
                ].join(" ")}
              >
                {done ? "🧩" : day}
              </div>
            );
          })}
        </div>
        <p className="text-[11px] text-muted-foreground text-center">
          {completedSet.size} day{completedSet.size !== 1 ? "s" : ""} completed this month
        </p>
      </CardContent>
    </Card>
  );
}

// ─── Achievements Card ────────────────────────────────────────────────────────

function AchievementsCard({ profileId, game }: { profileId: number; game: "sudoku" | "memory" | "jigsaw" | "word-search" | "minesweeper" | "slide-puzzle" | "game-2048" | "jumble" | "snake" | "pipe-connect" | "ball-roll" | "maze" | "maths-operator" | "light-connect" | "aptitude" | "box-push" | "liquid-tube" | "ball-sort" | "number-sums" | "nonogram" | "find-number" | "solitaire" | "spider" | "freecell" | "pyramid" | "tripeaks" | "crescent" | "color-loops" | "color-fill" | "color-balls" | "tens" | "crossword" | "number-search" | "number-path" | "color-connect" | "mastermind" | "typing-rush" | "shikaku" | "ring-sort" | "bolt-sort" | "traffic-jam" | "parking-lot" | "animal-escape" | "odd-images" | "memory-order" | "mahjong" | "science-quiz" | "maths-quiz" | "gk-quiz" }) {
  const { data } = useQuery({
    queryKey: [`/api/achievements/${profileId}`],
    queryFn: () => customFetch<AchievementsData>(`/api/achievements/${profileId}`),
    enabled: !!profileId,
  });

  const isMemory = game === "memory";
  const isJigsaw = game === "jigsaw";
  const isWordSearch = game === "word-search";
  const isMinesweeper = game === "minesweeper";
  const isSlidePuzzle = game === "slide-puzzle";
  const isGame2048 = game === "game-2048";
  const isJumble = game === "jumble";
  const isSnake = game === "snake";
  const isPipeConnect = game === "pipe-connect";
  const isMathsOperator = game === "maths-operator";
  const isLightConnect = game === "light-connect";
  const isAptitude = game === "aptitude";
  const isBoxPush = game === "box-push";
  const isLiquidTube = game === "liquid-tube";
  const isBallSort = game === "ball-sort";
  const isNumberSums = game === "number-sums";
  const isNonogram = game === "nonogram";
  const isFindNumber = game === "find-number";
  const isSolitaire = game === "solitaire";
  const isSpider = game === "spider";
  const isFreecell = game === "freecell";
  const isPyramid = game === "pyramid";
  const isTripeaks = game === "tripeaks";
  const isCrescent = game === "crescent";
  const isColorLoops = game === "color-loops";
  const isColorFill = game === "color-fill";
  const isColorBalls = game === "color-balls";
  const isTens = game === "tens";
  const isCrossword = game === "crossword";
  const isNumberSearch = game === "number-search";
  const isNumberPath = game === "number-path";
  const isColorConnect = game === "color-connect";
  const isMastermind = game === "mastermind";
  const isTypingRush = game === "typing-rush";
  const isShikaku = game === "shikaku";
  const isRingSort = game === "ring-sort";
  const isBoltSort = game === "bolt-sort";
  const isTrafficJam = game === "traffic-jam";
  const isParkingLot = game === "parking-lot";
  const isAnimalEscape = game === "animal-escape";
  const isOddImages = game === "odd-images";
  const isMemoryOrder = game === "memory-order";
  const isMahjong = game === "mahjong";
  const quizSubjectId = quizSubjectForGameId(game);
  const quizTheme = quizSubjectId ? QUIZ_SUBJECTS[quizSubjectId].theme : null;
  const gameMeta = ACHIEVEMENT_META.filter((a) => a.game === game);
  const gameGroups = Array.from(
    gameMeta.reduce((acc, a) => { acc.add(a.group); return acc; }, new Set<string>()),
  );
  const unlockedCount = data ? gameMeta.filter((a) => data[a.id]?.unlocked).length : 0;

  return (
    <Card
      id={`profile-achievements-${game}`}
      className={`scroll-mt-20 shadow-sm ${isMemory ? "border-purple-200/60 dark:border-purple-800/40" : isJigsaw ? "border-amber-200/70 dark:border-amber-800/40" : isWordSearch ? "border-violet-200/70 dark:border-violet-800/40" : isMinesweeper ? "border-emerald-200/70 dark:border-emerald-800/40" : isSlidePuzzle ? "border-sky-200/70 dark:border-sky-800/40" : isGame2048 ? "border-orange-200/60 dark:border-orange-800/40" : isJumble ? "border-cyan-200/60 dark:border-cyan-800/40" : isSnake ? "border-green-200/60 dark:border-green-800/40" : isPipeConnect ? "border-sky-200/60 dark:border-sky-800/40" : isMathsOperator ? "border-indigo-200/60 dark:border-indigo-800/40" : isLightConnect ? "border-amber-200/60 dark:border-amber-800/40" : isAptitude ? "border-purple-200/60 dark:border-purple-800/40" : isBoxPush ? "border-lime-200/60 dark:border-lime-800/40" : isLiquidTube ? "border-cyan-200/60 dark:border-cyan-800/40" : isBallSort ? "border-pink-200/60 dark:border-pink-800/40" : isNumberSums ? "border-indigo-200/60 dark:border-indigo-800/40" : isNonogram ? "border-teal-200/60 dark:border-teal-800/40" : isFindNumber ? "border-purple-200/60 dark:border-purple-800/40" : isSolitaire ? "border-rose-200/60 dark:border-rose-800/40" : isSpider ? "border-violet-200/60 dark:border-violet-800/40" : isFreecell ? "border-blue-200/60 dark:border-blue-800/40" : isPyramid ? "border-amber-200/60 dark:border-amber-800/40" : isTripeaks ? "border-emerald-200/60 dark:border-emerald-800/40" : isCrescent ? "border-sky-200/60 dark:border-sky-800/40" : isColorLoops ? "border-rose-200/60 dark:border-rose-800/40" : isColorFill ? "border-violet-200/60 dark:border-violet-800/40" : isColorBalls ? "border-rose-200/60 dark:border-rose-800/40" : isTens ? "border-indigo-200/60 dark:border-indigo-800/40" : isCrossword ? "border-amber-200/60 dark:border-amber-800/40" : isNumberSearch ? "border-emerald-200/60 dark:border-emerald-800/40" : isNumberPath ? "border-indigo-200/60 dark:border-indigo-800/40" : isColorConnect ? "border-purple-200/60 dark:border-purple-800/40" : isMastermind ? "border-rose-200/60 dark:border-rose-800/40" : isTypingRush ? "border-sky-200/60 dark:border-sky-800/40" : isShikaku ? "border-sky-200/60 dark:border-sky-800/40" : isRingSort ? "border-violet-200/60 dark:border-violet-800/40" : isBoltSort ? "border-orange-200/60 dark:border-orange-800/40" : isTrafficJam ? "border-red-200/60 dark:border-red-800/40" : isParkingLot ? "border-orange-200/60 dark:border-orange-800/40" : isAnimalEscape ? "border-amber-200/60 dark:border-amber-800/40" : isOddImages ? "border-teal-200/70 dark:border-teal-800/40" : isMemoryOrder ? "border-fuchsia-200/70 dark:border-fuchsia-800/40" : isMahjong ? "border-emerald-200/70 dark:border-emerald-800/40" : quizTheme ? quizTheme.border : "border-primary/10"}`}
    >
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base">
            <Trophy className={`w-4 h-4 ${isMemory ? "text-purple-500" : isJigsaw ? "text-amber-600" : isWordSearch ? "text-violet-600" : isMinesweeper ? "text-emerald-600" : isSlidePuzzle ? "text-sky-600" : isGame2048 ? "text-orange-600" : isJumble ? "text-cyan-600" : isSnake ? "text-green-600" : isPipeConnect ? "text-sky-600" : isMathsOperator ? "text-indigo-600" : isLightConnect ? "text-amber-500" : isAptitude ? "text-purple-600" : isBoxPush ? "text-lime-600" : isLiquidTube ? "text-cyan-600" : isBallSort ? "text-pink-600" : isNumberSums ? "text-indigo-600" : isNonogram ? "text-teal-600" : isFindNumber ? "text-purple-600" : isSolitaire ? "text-rose-600" : isSpider ? "text-violet-600" : isFreecell ? "text-blue-600" : isPyramid ? "text-amber-600" : isTripeaks ? "text-emerald-600" : isCrescent ? "text-sky-600" : isColorLoops ? "text-rose-600" : isColorBalls ? "text-rose-600" : isTens ? "text-indigo-600" : isCrossword ? "text-amber-700" : isNumberSearch ? "text-emerald-600" : isNumberPath ? "text-indigo-600" : isColorConnect ? "text-purple-600" : isMastermind ? "text-rose-600" : isTypingRush ? "text-sky-600" : isRingSort ? "text-violet-600" : isBoltSort ? "text-orange-600" : isTrafficJam ? "text-red-600" : isParkingLot ? "text-orange-600" : isAnimalEscape ? "text-amber-600" : isOddImages ? "text-teal-600" : isMemoryOrder ? "text-fuchsia-600" : isMahjong ? "text-emerald-600" : quizTheme ? quizTheme.text : "text-yellow-500"}`} />
            Achievements
          </CardTitle>
          <span className="text-sm text-muted-foreground font-semibold">
            {unlockedCount} / {gameMeta.length}
          </span>
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        {gameGroups.map((group) => {
          const items = gameMeta.filter((a) => a.group === group);
          return (
            <div key={group}>
              <p className={`text-xs font-bold uppercase tracking-widest mb-3 ${isMemory ? "text-purple-500" : isJigsaw ? "text-amber-700 dark:text-amber-300" : isWordSearch ? "text-violet-700 dark:text-violet-300" : isMinesweeper ? "text-emerald-700 dark:text-emerald-300" : isSlidePuzzle ? "text-sky-700 dark:text-sky-300" : isGame2048 ? "text-orange-700 dark:text-orange-300" : isJumble ? "text-cyan-700 dark:text-cyan-300" : isSnake ? "text-green-700 dark:text-green-300" : isPipeConnect ? "text-sky-700 dark:text-sky-300" : isBoxPush ? "text-lime-700 dark:text-lime-300" : isLiquidTube ? "text-cyan-700 dark:text-cyan-300" : isBallSort ? "text-pink-700 dark:text-pink-300" : isNumberSums ? "text-indigo-700 dark:text-indigo-300" : isNonogram ? "text-teal-700 dark:text-teal-300" : isFindNumber ? "text-purple-700 dark:text-purple-300" : isSolitaire ? "text-rose-700 dark:text-rose-300" : isSpider ? "text-violet-700 dark:text-violet-300" : isFreecell ? "text-blue-700 dark:text-blue-300" : isPyramid ? "text-amber-700 dark:text-amber-300" : isTripeaks ? "text-emerald-700 dark:text-emerald-300" : isCrescent ? "text-sky-700 dark:text-sky-300" : isColorLoops ? "text-rose-700 dark:text-rose-300" : isNumberSearch ? "text-emerald-700 dark:text-emerald-300" : isNumberPath ? "text-indigo-700 dark:text-indigo-300" : isColorConnect ? "text-purple-700 dark:text-purple-300" : isMastermind ? "text-rose-700 dark:text-rose-300" : isTypingRush ? "text-sky-700 dark:text-sky-300" : isRingSort ? "text-violet-700 dark:text-violet-300" : isBoltSort ? "text-orange-700 dark:text-orange-300" : isTrafficJam ? "text-red-700 dark:text-red-300" : isParkingLot ? "text-orange-700 dark:text-orange-300" : isAnimalEscape ? "text-amber-700 dark:text-amber-300" : isOddImages ? "text-teal-700 dark:text-teal-300" : isMemoryOrder ? "text-fuchsia-700 dark:text-fuchsia-300" : isMahjong ? "text-emerald-700 dark:text-emerald-300" : quizTheme ? quizTheme.strong : "text-muted-foreground"}`}>
                {group}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {items.map((a) => {
                  const status = data?.[a.id];
                  const unlocked = status?.unlocked ?? false;
                  const progress = status?.progress ?? 0;
                  const total = status?.total ?? 1;
                  const showBar = total > 1 && !unlocked;
                  return (
                    <div
                      key={a.id}
                      title={unlocked ? undefined : a.description}
                      className={[
                        "relative group rounded-xl p-3 flex flex-col gap-1.5 border transition-all",
                        unlocked
                          ? isMemory
                            ? "bg-purple-50 dark:bg-purple-950/20 border-purple-200/60 shadow-sm"
                          : isJigsaw
                            ? "bg-amber-50 dark:bg-amber-950/20 border-amber-200/60 shadow-sm"
                            : isWordSearch
                              ? "bg-violet-50 dark:bg-violet-950/20 border-violet-200/60 shadow-sm"
                            : isMinesweeper
                              ? "bg-emerald-50 dark:bg-emerald-950/20 border-emerald-200/60 shadow-sm"
                              : isSlidePuzzle
                                ? "bg-sky-50 dark:bg-sky-950/20 border-sky-200/60 shadow-sm"
                                : isGame2048
                                  ? "bg-orange-50 dark:bg-orange-950/20 border-orange-200/60 shadow-sm"
                                  : isJumble
                                    ? "bg-cyan-50 dark:bg-cyan-950/20 border-cyan-200/60 shadow-sm"
                                    : isSnake
                                      ? "bg-green-50 dark:bg-green-950/20 border-green-200/60 shadow-sm"
                                    : isPipeConnect
                                      ? "bg-sky-50 dark:bg-sky-950/20 border-sky-200/60 shadow-sm"
                                    : isLightConnect
                                      ? "bg-amber-50 dark:bg-amber-950/20 border-amber-200/60 shadow-sm"
                                    : isAptitude
                                      ? "bg-purple-50 dark:bg-purple-950/20 border-purple-200/60 shadow-sm"
                                    : isBoxPush
                                      ? "bg-lime-50 dark:bg-lime-950/20 border-lime-200/60 shadow-sm"
                                    : isLiquidTube
                                      ? "bg-cyan-50 dark:bg-cyan-950/20 border-cyan-200/60 shadow-sm"
                                    : isBallSort
                                      ? "bg-pink-50 dark:bg-pink-950/20 border-pink-200/60 shadow-sm"
                                    : isNumberSums
                                      ? "bg-indigo-50 dark:bg-indigo-950/20 border-indigo-200/60 shadow-sm"
                                    : isNonogram
                                      ? "bg-teal-50 dark:bg-teal-950/20 border-teal-200/60 shadow-sm"
                                    : isFindNumber
                                      ? "bg-purple-50 dark:bg-purple-950/20 border-purple-200/60 shadow-sm"
                                    : isSolitaire
                                      ? "bg-rose-50 dark:bg-rose-950/20 border-rose-200/60 shadow-sm"
                                    : isSpider
                                      ? "bg-violet-50 dark:bg-violet-950/20 border-violet-200/60 shadow-sm"
                                    : isFreecell
                                      ? "bg-blue-50 dark:bg-blue-950/20 border-blue-200/60 shadow-sm"
                                    : isPyramid
                                      ? "bg-amber-50 dark:bg-amber-950/20 border-amber-200/60 shadow-sm"
                                    : isTripeaks
                                      ? "bg-emerald-50 dark:bg-emerald-950/20 border-emerald-200/60 shadow-sm"
                                    : isCrescent
                                      ? "bg-sky-50 dark:bg-sky-950/20 border-sky-200/60 shadow-sm"
                                    : isColorLoops
                                      ? "bg-rose-50 dark:bg-rose-950/20 border-rose-200/60 shadow-sm"
                                    : isRingSort
                                      ? "bg-violet-50 dark:bg-violet-950/20 border-violet-200/60 shadow-sm"
                                    : isBoltSort
                                      ? "bg-orange-50 dark:bg-orange-950/20 border-orange-200/60 shadow-sm"
                                    : isTrafficJam
                                      ? "bg-red-50 dark:bg-red-950/20 border-red-200/60 shadow-sm"
                                    : isParkingLot
                                      ? "bg-orange-50 dark:bg-orange-950/20 border-orange-200/60 shadow-sm"
                                    : isAnimalEscape
                                      ? "bg-amber-50 dark:bg-amber-950/20 border-amber-200/60 shadow-sm"
                                    : isOddImages
                                  ? "bg-teal-50 dark:bg-teal-950/20 border-teal-200/60 shadow-sm"
                                  : quizTheme
                                    ? quizTheme.tint
                                    : "bg-primary/5 border-primary/20 shadow-sm"
                          : "bg-muted/30 border-transparent opacity-50",
                      ].join(" ")}
                    >
                      {unlocked && (
                        <ShareAchievementButton achievement={a} variant="icon" profileId={profileId} />
                      )}
                      <span className={`text-2xl ${unlocked ? "" : "grayscale"}`}>{a.emoji}</span>
                      <p className={`text-xs font-bold leading-tight ${unlocked ? "text-foreground" : "text-muted-foreground"}`}>
                        {a.title}
                      </p>
                      <p className="text-[10px] text-muted-foreground leading-snug">{a.description}</p>
                      {showBar && (
                        <div className="mt-1">
                          <div className="h-1 rounded-full bg-muted overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${isMemory ? "bg-purple-400/60" : isJigsaw ? "bg-amber-500/60" : isWordSearch ? "bg-violet-500/60" : isMinesweeper ? "bg-emerald-500/60" : isSlidePuzzle ? "bg-sky-500/60" : isGame2048 ? "bg-orange-500/60" : isJumble ? "bg-cyan-500/60" : isSnake ? "bg-green-500/60" : isPipeConnect ? "bg-sky-500/60" : isLightConnect ? "bg-amber-500/60" : isAptitude ? "bg-purple-500/60" : isBoxPush ? "bg-lime-500/60" : isLiquidTube ? "bg-cyan-500/60" : isBallSort ? "bg-pink-500/60" : isNumberSums ? "bg-indigo-500/60" : isNonogram ? "bg-teal-500/60" : isFindNumber ? "bg-purple-500/60" : isSolitaire ? "bg-rose-500/60" : isSpider ? "bg-violet-500/60" : isFreecell ? "bg-blue-500/60" : isPyramid ? "bg-amber-500/60" : isTripeaks ? "bg-emerald-500/60" : isCrescent ? "bg-sky-500/60" : isColorLoops ? "bg-rose-500/60" : isRingSort ? "bg-violet-500/60" : isBoltSort ? "bg-orange-500/60" : isTrafficJam ? "bg-red-500/60" : isParkingLot ? "bg-orange-500/60" : isAnimalEscape ? "bg-amber-500/60" : isOddImages ? "bg-teal-500/60" : quizTheme ? quizTheme.fillSoft : "bg-primary/50"}`}
                              style={{ width: `${Math.round((progress / total) * 100)}%` }}
                            />
                          </div>
                          <p className="text-[10px] text-muted-foreground mt-0.5">{progress} / {total}</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}

// ─── Best Times — Sudoku ─────────────────────────────────────────────────────

const SUDOKU_GRID_SIZES = [9, 4, 6, 16, 3] as const;
const SUDOKU_GRID_LABELS: Record<number, string> = { 3: "3×3", 4: "4×4", 6: "6×6", 9: "9×9", 16: "16×16" };
const SUDOKU_DIFFICULTIES = ["easy", "medium", "hard", "expert"] as const;

function BestTimesSudoku({
  stats,
  formatTime,
}: {
  stats: { bestTimes?: Record<string, number | null>; averageTime?: number | null };
  formatTime: (s: number | null | undefined) => string;
}) {
  const [open, setOpen] = useState(false);

  // Only show grid sizes that have at least one recorded best time
  const activeGridSizes = SUDOKU_GRID_SIZES.filter((size) =>
    SUDOKU_DIFFICULTIES.some((diff) => (stats.bestTimes?.[`${size}-${diff}`] ?? null) !== null)
  );

  return (
    <div className="rounded-xl border border-primary/10 overflow-hidden shadow-sm">
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-4 py-3.5 bg-card hover:bg-muted/40 transition-colors text-left"
      >
        <span className="flex items-center gap-2 text-sm font-semibold">
          <Clock className="w-4 h-4 text-primary" /> Best Times by Grid &amp; Difficulty
        </span>
        <div className="flex items-center gap-2">
          <Link
            href="/leaderboard/sudoku/"
            onClick={(e) => e.stopPropagation()}
            className="text-[11px] text-primary flex items-center gap-0.5 hover:underline"
          >
            Leaderboard <ExternalLink className="w-3 h-3" />
          </Link>
          {open ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
        </div>
      </button>
      {open && (
        <div className="border-t px-4 py-4 bg-muted/10 space-y-4">
          {activeGridSizes.length === 0 ? (
            <div className="bg-card border border-border rounded-xl px-4 py-5 text-center">
              <p className="text-sm font-medium text-muted-foreground">No completed games yet</p>
              <p className="text-xs text-muted-foreground mt-1">Finish a Sudoku game to see your best times here.</p>
            </div>
          ) : (
            activeGridSizes.map((size) => (
              <div key={size} className="space-y-1.5">
                <p className="inline-flex items-center rounded-md border border-border bg-card px-2.5 py-1 text-xs font-bold uppercase tracking-widest text-foreground shadow-sm">
                  {SUDOKU_GRID_LABELS[size]}
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {SUDOKU_DIFFICULTIES.map((diff) => (
                    <div key={diff} className="flex justify-between items-center px-3 py-2 rounded-lg bg-background border border-border">
                      <span className="capitalize text-xs font-medium text-muted-foreground">{diff}</span>
                      <span className="font-mono text-sm font-bold text-primary">
                        {formatTime(stats.bestTimes?.[`${size}-${diff}`])}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
          {stats.averageTime != null && (
            <div className="flex justify-between items-center p-3 rounded-lg bg-card border border-border">
              <span className="font-medium text-sm">Avg. Completion Time</span>
              <span className="font-mono text-base font-bold text-primary">{formatTime(stats.averageTime)}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Best Times — Memory ─────────────────────────────────────────────────────

function BestTimesMemory({
  mem,
  formatTime,
}: {
  mem: {
    bestTimes?: Record<string, number | null>;
    averageTime?: number | null;
    averageFlips?: number | null;
    totalWins?: number;
    winStreak?: number | null;
  };
  formatTime: (s: number | null | undefined) => string;
}) {
  const [open, setOpen] = useState(false);
  const SIZES = [
    { size: 2, label: "Easy",    board: "2×4", pairs: 4 },
    { size: 4, label: "Medium",  board: "4×4", pairs: 8 },
    { size: 6, label: "Hard",    board: "8×4", pairs: 16 },
    { size: 8, label: "Expert",  board: "8×8", pairs: 32 },
  ];
  return (
    <div className="rounded-xl border border-purple-200/60 overflow-hidden shadow-sm">
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-4 py-3.5 bg-card hover:bg-muted/40 transition-colors text-left"
      >
        <span className="flex items-center gap-2 text-sm font-semibold">
          <Clock className="w-4 h-4 text-purple-500" /> Best Times by Grid Size
        </span>
        <div className="flex items-center gap-2">
          <Link
            href="/leaderboard/memory/"
            onClick={(e) => e.stopPropagation()}
            className="text-[11px] text-purple-600 flex items-center gap-0.5 hover:underline"
          >
            Leaderboard <ExternalLink className="w-3 h-3" />
          </Link>
          {open ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
        </div>
      </button>
      {open && (
        <div className="border-t px-4 py-4 bg-muted/10 space-y-2">
          {SIZES.map(({ size, label, board, pairs }) => (
            <div key={size} className="flex justify-between items-center p-3 rounded-lg bg-background border border-border">
              <div>
                <span className="font-medium text-sm">{label}</span>
                <span className="text-xs text-muted-foreground ml-2">({board} · {pairs} pairs)</span>
              </div>
              <span className="font-mono text-base font-bold text-purple-600">{formatTime(mem.bestTimes?.[String(size)])}</span>
            </div>
          ))}
          <div className="grid grid-cols-2 gap-2 pt-1">
            {mem.averageTime != null && (
              <div className="flex justify-between items-center p-3 rounded-lg bg-purple-50 dark:bg-purple-950/20 border border-purple-100 dark:border-purple-900/30">
                <span className="font-medium text-sm">Avg. Time</span>
                <span className="font-mono text-base font-bold text-purple-600">{formatTime(mem.averageTime)}</span>
              </div>
            )}
            {mem.averageFlips != null && (
              <div className="flex justify-between items-center p-3 rounded-lg bg-purple-50 dark:bg-purple-950/20 border border-purple-100 dark:border-purple-900/30">
                <span className="font-medium text-sm">Avg. Flips</span>
                <span className="font-mono text-base font-bold text-purple-600">{mem.averageFlips}</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Types ────────────────────────────────────────────────────────────────────

interface TournamentStreakData {
  profileId: number;
  currentStreak: number;
  bestStreak: number;
  totalTop3Finishes: number;
}

type GameTab = "sudoku" | "memory" | "jigsaw" | "word-search" | "minesweeper" | "slide-puzzle" | "game-2048" | "jumble" | "snake" | "pipe-connect" | "ball-roll" | "maze" | "maths-operator" | "light-connect" | "aptitude" | "box-push" | "liquid-tube" | "ball-sort" | "number-sums" | "nonogram" | "find-number" | "solitaire" | "spider" | "freecell" | "pyramid" | "tripeaks" | "crescent" | "color-loops" | "color-fill" | "color-balls" | "tens" | "crossword" | "number-search" | "number-path" | "color-connect" | "mastermind" | "typing-rush" | "shikaku" | "ring-sort" | "bolt-sort" | "traffic-jam" | "parking-lot" | "animal-escape" | "odd-images" | "memory-order" | "mahjong" | "rubiks" | QuizGameId;

const profileSchema = z.object({
  username: z.string().min(2, "At least 2 characters").max(30),
  soundEnabled: z.boolean().default(true),
  showTimer: z.boolean().default(true),
  emailGameUpdates: z.boolean().default(true),
  emailAppUpdates: z.boolean().default(true),
  adFree: z.boolean().default(false),
  gameMode: z.enum(["children", "adult", "4all"]).default("4all"),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

function BestTimesJigsaw({
  stats,
  formatTime,
}: {
  stats: {
    bestTimes?: Record<string, number | null>;
    averageTime?: number | null;
    totalWins?: number;
    totalGames?: number;
    totalPoints?: number;
  };
  formatTime: (s: number | null | undefined) => string;
}) {
  const [open, setOpen] = useState(false);
  const sizes = [2, 3, 4, 5];
  const bestForSize = (size: number) => {
    const times = [1, 2, 3]
      .map((level) => stats.bestTimes?.[`${size}-${level}`])
      .filter((time): time is number => typeof time === "number");
    return times.length > 0 ? Math.min(...times) : null;
  };
  const activeSizes = sizes.filter((size) => bestForSize(size) != null);

  return (
    <div className="overflow-hidden rounded-xl border border-amber-200/70 shadow-sm dark:border-amber-800/40">
      <button onClick={() => setOpen((value) => !value)} className="flex w-full items-center justify-between bg-card px-4 py-3.5 text-left transition-colors hover:bg-muted/40">
        <span className="flex items-center gap-2 text-sm font-semibold"><Clock className="h-4 w-4 text-amber-600" /> Best times by board size</span>
        {open ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
      </button>
      {open && (
        <div className="space-y-4 border-t bg-muted/10 px-4 py-4">
          {activeSizes.length === 0 ? (
            <div className="rounded-xl border border-border bg-card px-4 py-5 text-center">
              <p className="text-sm font-semibold text-foreground">No completed games yet</p>
              <p className="mt-1 text-xs text-muted-foreground">Complete a Jigsaw puzzle to see your best times here.</p>
            </div>
          ) : activeSizes.map((size) => (
            <section key={size} className="space-y-2">
              <p className="inline-flex rounded-md border border-amber-200 bg-card px-2.5 py-1 text-xs font-bold uppercase tracking-widest text-foreground shadow-sm">{JIGSAW_SIZE_NAMES[size as keyof typeof JIGSAW_SIZE_NAMES]} · {size}×{size} board</p>
              <div className="rounded-lg border border-border bg-background px-3 py-2">
                <span className="text-xs font-medium text-muted-foreground">Best time</span>
                <span className="float-right font-mono text-sm font-bold text-amber-700 dark:text-amber-300">{formatTime(bestForSize(size))}</span>
              </div>
            </section>
          ))}
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-lg border bg-card p-3"><p className="text-xs text-muted-foreground">Average time</p><p className="mt-1 font-mono text-lg font-bold">{stats.averageTime == null ? "—" : formatTime(stats.averageTime)}</p></div>
            <div className="rounded-lg border bg-card p-3"><p className="text-xs text-muted-foreground">Jigsaw points</p><p className="mt-1 text-lg font-bold">{(stats.totalPoints ?? 0).toLocaleString()}</p></div>
          </div>
        </div>
      )}
    </div>
  );
}

function WordSearchStatsPanel({ profileId }: { profileId: number | null }) {
  const [history, setHistory] = useState(() => getWordSearchHistory(profileId));
  useEffect(() => {
    const refresh = (event?: Event) => {
      const changedProfileId = (event as CustomEvent<number | null> | undefined)?.detail;
      if (changedProfileId === undefined || changedProfileId === (profileId ?? null)) setHistory(getWordSearchHistory(profileId));
    };
    window.addEventListener(WORD_SEARCH_STATS_UPDATED, refresh);
    return () => window.removeEventListener(WORD_SEARCH_STATS_UPDATED, refresh);
  }, [profileId]);

  const stats = summarizeWordSearchStats(history);
  const fastest = Object.values(stats.bestTimes).length ? Math.min(...Object.values(stats.bestTimes) as number[]) : null;
  const format = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {profileId && <WordSearchDailyCalendar profileId={profileId} />}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Card className="border-violet-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-violet-100 p-2.5 text-violet-700"><Search className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Puzzles completed</p><p className="text-2xl font-bold">{stats.totalGames}</p></CardContent></Card>
        <Card className="border-violet-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-blue-100 p-2.5 text-blue-700"><Clock className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Average time</p><p className="text-2xl font-bold">{stats.totalGames ? format(stats.averageTime) : "—"}</p></CardContent></Card>
        <Card className="border-violet-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Trophy className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fastest time</p><p className="text-2xl font-bold">{fastest === null ? "—" : format(fastest)}</p></CardContent></Card>
        <Card className="border-violet-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-emerald-100 p-2.5 text-emerald-700"><TrendingUp className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Total time</p><p className="text-2xl font-bold">{stats.totalGames ? format(stats.totalTime) : "—"}</p></CardContent></Card>
        <Card className="border-violet-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-orange-100 p-2.5 text-orange-700"><Flame className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Current day streak</p><p className="text-2xl font-bold">{stats.currentStreak}</p></CardContent></Card>
        <Card className="border-violet-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Trophy className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Best day streak</p><p className="text-2xl font-bold">{stats.bestStreak}</p></CardContent></Card>
      </div>

      <Card className="overflow-hidden border-violet-200/60 dark:border-violet-800/40">
        <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><Clock className="h-4 w-4 text-violet-600" />Best times by level</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {(["beginner", "easy", "medium", "hard"] as const).map((difficulty) => <div key={difficulty} className="flex items-center justify-between rounded-lg border bg-background px-3 py-2.5"><span className="font-medium">{WORD_SEARCH_LEVELS[difficulty].label} · {WORD_SEARCH_LEVELS[difficulty].size}×{WORD_SEARCH_LEVELS[difficulty].size}</span><span className="font-mono font-bold text-violet-700 dark:text-violet-300">{stats.bestTimes[difficulty] === undefined ? "—" : format(stats.bestTimes[difficulty]!)}</span></div>)}
        </CardContent>
      </Card>

      {profileId && <AchievementsCard profileId={profileId} game="word-search" />}
    </div>
  );
}

function WordSearchDailyCalendar({ profileId }: { profileId: number }) {
  const now = new Date();
  const utcYear = now.getUTCFullYear();
  const utcMonth = now.getUTCMonth();
  const [viewYear, setViewYear] = useState(utcYear);
  const [viewMonth, setViewMonth] = useState(utcMonth);
  const month = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
  const { data } = useQuery({
    queryKey: [`/api/word-search-daily-challenge/history/${profileId}`, month],
    queryFn: () => customFetch<{ month: string; completedDates: string[] }>(`/api/word-search-daily-challenge/history/${profileId}?month=${month}`),
    enabled: Boolean(profileId),
  });
  const completed = new Set(data?.completedDates ?? []);
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
  const startWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
  const today = now.toISOString().slice(0, 10);
  const previous = () => viewMonth === 0 ? (setViewYear((year) => year - 1), setViewMonth(11)) : setViewMonth((monthIndex) => monthIndex - 1);
  const next = () => viewMonth === 11 ? (setViewYear((year) => year + 1), setViewMonth(0)) : setViewMonth((monthIndex) => monthIndex + 1);
  const prevDisabled = viewYear < utcYear - 1 || (viewYear === utcYear - 1 && viewMonth <= utcMonth);
  const nextDisabled = viewYear === utcYear && viewMonth >= utcMonth;
  return <Card className="border-violet-200/60 shadow-sm dark:border-violet-800/40">
    <CardHeader className="pb-2"><div className="flex items-center justify-between gap-2"><CardTitle className="flex items-center gap-2 text-base"><Search className="h-4 w-4 text-violet-500" /> Daily Word Search</CardTitle><Link href="/word-search-challenge" className="text-right text-xs text-violet-600 underline underline-offset-2">Play today →</Link></div></CardHeader>
    <CardContent className="space-y-3"><div className="flex items-center justify-between"><button onClick={previous} disabled={prevDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button><p className="text-sm font-semibold">{MONTH_NAMES[viewMonth]} {viewYear}</p><button onClick={next} disabled={nextDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button></div>
      <div className="grid grid-cols-7 gap-1">{WEEKDAYS.map((day) => <div key={day} className="py-1 text-center text-[10px] font-semibold text-muted-foreground">{day}</div>)}{Array.from({ length: startWeekday }, (_, index) => <div key={`empty-${index}`} />)}{Array.from({ length: daysInMonth }, (_, index) => { const day = index + 1; const date = `${month}-${String(day).padStart(2, "0")}`; const done = completed.has(date); const isToday = date === today; const future = date > today; return <div key={day} title={done ? `Completed ${date}` : undefined} className={`aspect-square flex items-center justify-center rounded-full text-xs font-semibold ${done ? "bg-violet-500 text-white" : isToday ? "ring-2 ring-violet-400" : future ? "text-muted-foreground/40" : "text-muted-foreground"}`}>{done ? "🔎" : day}</div>; })}</div>
      <p className="text-center text-[11px] text-muted-foreground">{completed.size} day{completed.size !== 1 ? "s" : ""} completed this month</p>
    </CardContent>
  </Card>;
}

function MinesweeperStatsPanel({ profileId }: { profileId: number | null }) {
  const [history, setHistory] = useState(() => getMinesweeperHistory(profileId));
  useEffect(() => {
    const refresh = (event?: Event) => {
      const changedProfileId = (event as CustomEvent<number | null> | undefined)?.detail;
      if (changedProfileId === undefined || changedProfileId === (profileId ?? null)) setHistory(getMinesweeperHistory(profileId));
    };
    window.addEventListener(MINESWEEPER_STATS_UPDATED, refresh);
    return () => window.removeEventListener(MINESWEEPER_STATS_UPDATED, refresh);
  }, [profileId]);

  const stats = summarizeMinesweeperStats(history);
  const fastest = Object.values(stats.bestTimes).length ? Math.min(...Object.values(stats.bestTimes) as number[]) : null;
  const format = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {profileId && <MinesweeperDailyCalendar profileId={profileId} />}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Card className="border-emerald-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-emerald-100 p-2.5 text-emerald-700"><Bomb className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fields cleared</p><p className="text-2xl font-bold">{stats.totalGames}</p></CardContent></Card>
        <Card className="border-emerald-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-blue-100 p-2.5 text-blue-700"><Clock className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Average time</p><p className="text-2xl font-bold">{stats.totalGames ? format(stats.averageTime) : "—"}</p></CardContent></Card>
        <Card className="border-emerald-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Trophy className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fastest time</p><p className="text-2xl font-bold">{fastest === null ? "—" : format(fastest)}</p></CardContent></Card>
        <Card className="border-emerald-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-emerald-100 p-2.5 text-emerald-700"><TrendingUp className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Total time</p><p className="text-2xl font-bold">{stats.totalGames ? format(stats.totalTime) : "—"}</p></CardContent></Card>
        <Card className="border-emerald-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-orange-100 p-2.5 text-orange-700"><Flame className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Current day streak</p><p className="text-2xl font-bold">{stats.currentStreak}</p></CardContent></Card>
        <Card className="border-emerald-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Trophy className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Best day streak</p><p className="text-2xl font-bold">{stats.bestStreak}</p></CardContent></Card>
      </div>

      <Card className="overflow-hidden border-emerald-200/60 dark:border-emerald-800/40">
        <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><Clock className="h-4 w-4 text-emerald-600" />Best times by board</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {(["beginner", "easy", "medium", "hard"] as const).map((difficulty) => <div key={difficulty} className="flex items-center justify-between rounded-lg border bg-background px-3 py-2.5"><span className="font-medium">{MINESWEEPER_LEVELS[difficulty].label} · {MINESWEEPER_LEVELS[difficulty].size}×{MINESWEEPER_LEVELS[difficulty].size} · {MINESWEEPER_LEVELS[difficulty].mines} mines</span><span className="font-mono font-bold text-emerald-700 dark:text-emerald-300">{stats.bestTimes[difficulty] === undefined ? "—" : format(stats.bestTimes[difficulty]!)}</span></div>)}
        </CardContent>
      </Card>

      {profileId && <AchievementsCard profileId={profileId} game="minesweeper" />}
    </div>
  );
}

function MinesweeperDailyCalendar({ profileId }: { profileId: number }) {
  const now = new Date();
  const utcYear = now.getUTCFullYear();
  const utcMonth = now.getUTCMonth();
  const [viewYear, setViewYear] = useState(utcYear);
  const [viewMonth, setViewMonth] = useState(utcMonth);
  const month = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
  const { data } = useQuery({
    queryKey: [`/api/minesweeper-daily-challenge/history/${profileId}`, month],
    queryFn: () => customFetch<{ month: string; completedDates: string[] }>(`/api/minesweeper-daily-challenge/history/${profileId}?month=${month}`),
    enabled: Boolean(profileId),
  });
  const completed = new Set(data?.completedDates ?? []);
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
  const startWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
  const today = now.toISOString().slice(0, 10);
  const previous = () => viewMonth === 0 ? (setViewYear((year) => year - 1), setViewMonth(11)) : setViewMonth((monthIndex) => monthIndex - 1);
  const next = () => viewMonth === 11 ? (setViewYear((year) => year + 1), setViewMonth(0)) : setViewMonth((monthIndex) => monthIndex + 1);
  const prevDisabled = viewYear < utcYear - 1 || (viewYear === utcYear - 1 && viewMonth <= utcMonth);
  const nextDisabled = viewYear === utcYear && viewMonth >= utcMonth;
  return <Card className="border-emerald-200/60 shadow-sm dark:border-emerald-800/40">
    <CardHeader className="pb-2"><div className="flex items-center justify-between gap-2"><CardTitle className="flex items-center gap-2 text-base"><Bomb className="h-4 w-4 text-emerald-600" /> Daily Minesweeper</CardTitle><Link href="/minesweeper-challenge" className="text-right text-xs text-emerald-600 underline underline-offset-2">Play today →</Link></div></CardHeader>
    <CardContent className="space-y-3"><div className="flex items-center justify-between"><button onClick={previous} disabled={prevDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button><p className="text-sm font-semibold">{MONTH_NAMES[viewMonth]} {viewYear}</p><button onClick={next} disabled={nextDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button></div>
      <div className="grid grid-cols-7 gap-1">{WEEKDAYS.map((day) => <div key={day} className="py-1 text-center text-[10px] font-semibold text-muted-foreground">{day}</div>)}{Array.from({ length: startWeekday }, (_, index) => <div key={`empty-${index}`} />)}{Array.from({ length: daysInMonth }, (_, index) => { const day = index + 1; const date = `${month}-${String(day).padStart(2, "0")}`; const done = completed.has(date); const isToday = date === today; const future = date > today; return <div key={day} title={done ? `Completed ${date}` : undefined} className={`aspect-square flex items-center justify-center rounded-full text-xs font-semibold ${done ? "bg-emerald-500 text-white" : isToday ? "ring-2 ring-emerald-400" : future ? "text-muted-foreground/40" : "text-muted-foreground"}`}>{done ? "💣" : day}</div>; })}</div>
      <p className="text-center text-[11px] text-muted-foreground">{completed.size} day{completed.size !== 1 ? "s" : ""} completed this month</p>
    </CardContent>
  </Card>;
}

function RubiksStatsPanel({ profileId }: { profileId: number | null }) {
  const [history, setHistory] = useState(() => getRubiksHistory(profileId));
  useEffect(() => {
    const refresh = (event?: Event) => {
      const changedProfileId = (event as CustomEvent<number | null> | undefined)?.detail;
      if (changedProfileId === undefined || changedProfileId === (profileId ?? null)) setHistory(getRubiksHistory(profileId));
    };
    window.addEventListener(RUBIKS_STATS_UPDATED, refresh);
    return () => window.removeEventListener(RUBIKS_STATS_UPDATED, refresh);
  }, [profileId]);

  const stats = summarizeRubiksStats(history);
  const times = Object.values(stats.bestTimes).filter((v): v is number => v !== undefined);
  const fastest = times.length ? Math.min(...times) : null;
  const totalTime = history.reduce((sum, g) => sum + g.elapsedSeconds, 0);
  const format = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Card className="border-rose-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-rose-100 p-2.5 text-rose-700"><Box className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Puzzles solved</p><p className="text-2xl font-bold">{stats.totalGames}</p></CardContent></Card>
        <Card className="border-rose-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-blue-100 p-2.5 text-blue-700"><Clock className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Average time</p><p className="text-2xl font-bold">{stats.totalGames ? format(Math.round(totalTime / stats.totalGames)) : "—"}</p></CardContent></Card>
        <Card className="border-rose-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Trophy className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fastest time</p><p className="text-2xl font-bold">{fastest === null ? "—" : format(fastest)}</p></CardContent></Card>
        <Card className="border-rose-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-rose-100 p-2.5 text-rose-700"><TrendingUp className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Total time</p><p className="text-2xl font-bold">{stats.totalGames ? format(totalTime) : "—"}</p></CardContent></Card>
        <Card className="border-rose-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-orange-100 p-2.5 text-orange-700"><Flame className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Current day streak</p><p className="text-2xl font-bold">{stats.currentStreak}</p></CardContent></Card>
        <Card className="border-rose-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Trophy className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Best day streak</p><p className="text-2xl font-bold">{stats.bestStreak}</p></CardContent></Card>
      </div>

      <Card className="overflow-hidden border-rose-200/60 dark:border-rose-800/40">
        <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><Clock className="h-4 w-4 text-rose-600" />Best times by puzzle</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {RUBIKS_LEVELS.map((level) => <div key={level.puzzle} className="flex items-center justify-between rounded-lg border bg-background px-3 py-2.5"><span className="font-medium">{level.name} · {level.puzzle === "pyraminx" ? "Pyramid" : level.puzzle}</span><span className="font-mono font-bold text-rose-700 dark:text-rose-300">{stats.bestTimes[level.puzzle] === undefined ? "—" : format(stats.bestTimes[level.puzzle]!)}</span></div>)}
        </CardContent>
      </Card>
    </div>
  );
}

function SlidePuzzleStatsPanel({ profileId }: { profileId: number | null }) {
  const [history, setHistory] = useState(() => getSlidePuzzleHistory(profileId));
  useEffect(() => {
    const refresh = (event?: Event) => {
      const changedProfileId = (event as CustomEvent<number | null> | undefined)?.detail;
      if (changedProfileId === undefined || changedProfileId === (profileId ?? null)) setHistory(getSlidePuzzleHistory(profileId));
    };
    window.addEventListener(SLIDE_PUZZLE_STATS_UPDATED, refresh);
    return () => window.removeEventListener(SLIDE_PUZZLE_STATS_UPDATED, refresh);
  }, [profileId]);

  const stats = summarizeSlidePuzzleStats(history);
  const fastest = Object.values(stats.bestTimes).length ? Math.min(...Object.values(stats.bestTimes) as number[]) : null;
  const format = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {profileId && <SlidePuzzleDailyCalendar profileId={profileId} />}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Card className="border-sky-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-sky-100 p-2.5 text-sky-700"><Grid3x3 className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Boards solved</p><p className="text-2xl font-bold">{stats.totalGames}</p></CardContent></Card>
        <Card className="border-sky-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-blue-100 p-2.5 text-blue-700"><Clock className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Average time</p><p className="text-2xl font-bold">{stats.totalGames ? format(stats.averageTime) : "—"}</p></CardContent></Card>
        <Card className="border-sky-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Trophy className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fastest time</p><p className="text-2xl font-bold">{fastest === null ? "—" : format(fastest)}</p></CardContent></Card>
        <Card className="border-sky-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-sky-100 p-2.5 text-sky-700"><TrendingUp className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Total time</p><p className="text-2xl font-bold">{stats.totalGames ? format(stats.totalTime) : "—"}</p></CardContent></Card>
        <Card className="border-sky-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-orange-100 p-2.5 text-orange-700"><Flame className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Current day streak</p><p className="text-2xl font-bold">{stats.currentStreak}</p></CardContent></Card>
        <Card className="border-sky-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Trophy className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Best day streak</p><p className="text-2xl font-bold">{stats.bestStreak}</p></CardContent></Card>
      </div>

      <Card className="overflow-hidden border-sky-200/60 dark:border-sky-800/40">
        <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><Clock className="h-4 w-4 text-sky-600" />Best times by board</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {(Object.keys(SLIDE_PUZZLE_LEVELS) as (keyof typeof SLIDE_PUZZLE_LEVELS)[]).map((difficulty) => <div key={difficulty} className="flex items-center justify-between rounded-lg border bg-background px-3 py-2.5"><span className="font-medium">{SLIDE_PUZZLE_LEVELS[difficulty].label} · {SLIDE_PUZZLE_LEVELS[difficulty].size}×{SLIDE_PUZZLE_LEVELS[difficulty].size}</span><span className="font-mono font-bold text-sky-700 dark:text-sky-300">{stats.bestTimes[difficulty] === undefined ? "—" : format(stats.bestTimes[difficulty]!)}</span></div>)}
        </CardContent>
      </Card>

      {profileId && <AchievementsCard profileId={profileId} game="slide-puzzle" />}
    </div>
  );
}

function Game2048StatsPanel({ profileId }: { profileId: number | null }) {
  const [history, setHistory] = useState(() => getGame2048History(profileId));
  useEffect(() => {
    const refresh = (event?: Event) => {
      const changedProfileId = (event as CustomEvent<number | null> | undefined)?.detail;
      if (changedProfileId === undefined || changedProfileId === (profileId ?? null)) setHistory(getGame2048History(profileId));
    };
    window.addEventListener(GAME_2048_STATS_UPDATED, refresh);
    return () => window.removeEventListener(GAME_2048_STATS_UPDATED, refresh);
  }, [profileId]);

  const stats = summarizeGame2048Stats(history);
  const format = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {profileId && <Game2048DailyCalendar profileId={profileId} />}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Card className="border-orange-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-orange-100 p-2.5 text-orange-700"><Grid3x3 className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Runs finished</p><p className="text-2xl font-bold">{stats.totalGames}</p></CardContent></Card>
        <Card className="border-orange-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Trophy className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Targets reached</p><p className="text-2xl font-bold">{stats.wins}</p></CardContent></Card>
        <Card className="border-orange-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-orange-100 p-2.5 text-orange-700"><TrendingUp className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Best score</p><p className="text-2xl font-bold">{stats.bestScore.toLocaleString()}</p></CardContent></Card>
        <Card className="border-orange-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-blue-100 p-2.5 text-blue-700"><Clock className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Average time</p><p className="text-2xl font-bold">{stats.totalGames ? format(stats.history.reduce((sum, g) => sum + g.elapsedSeconds, 0) / stats.totalGames) : "—"}</p></CardContent></Card>
        <Card className="border-orange-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-orange-100 p-2.5 text-orange-700"><Flame className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Current day streak</p><p className="text-2xl font-bold">{stats.currentStreak}</p></CardContent></Card>
        <Card className="border-orange-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Trophy className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Best day streak</p><p className="text-2xl font-bold">{stats.bestStreak}</p></CardContent></Card>
      </div>

      <Card className="overflow-hidden border-orange-200/60 dark:border-orange-800/40">
        <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><Trophy className="h-4 w-4 text-orange-600" />Best tile by board</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {(Object.keys(GAME_2048_LEVELS) as (keyof typeof GAME_2048_LEVELS)[]).map((difficulty) => <div key={difficulty} className="flex items-center justify-between rounded-lg border bg-background px-3 py-2.5"><span className="font-medium">{GAME_2048_LEVELS[difficulty].label} · {GAME_2048_LEVELS[difficulty].size}×{GAME_2048_LEVELS[difficulty].size} · {GAME_2048_LEVELS[difficulty].mode === "baby" ? "Starter" : "Game Master"}</span><span className="font-mono font-bold text-orange-700 dark:text-orange-300">{stats.bestTiles[difficulty] ?? "—"}</span></div>)}
        </CardContent>
      </Card>

      {profileId && <AchievementsCard profileId={profileId} game="game-2048" />}
    </div>
  );
}

function Game2048DailyCalendar({ profileId }: { profileId: number }) {
  const now = new Date();
  const utcYear = now.getUTCFullYear();
  const utcMonth = now.getUTCMonth();
  const [viewYear, setViewYear] = useState(utcYear);
  const [viewMonth, setViewMonth] = useState(utcMonth);
  const month = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
  const { data } = useQuery({
    queryKey: [`/api/game-2048-daily-challenge/history/${profileId}`, month],
    queryFn: () => customFetch<{ month: string; completedDates: string[] }>(`/api/game-2048-daily-challenge/history/${profileId}?month=${month}`),
    enabled: Boolean(profileId),
  });
  const completed = new Set(data?.completedDates ?? []);
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
  const startWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
  const today = now.toISOString().slice(0, 10);
  const previous = () => viewMonth === 0 ? (setViewYear((year) => year - 1), setViewMonth(11)) : setViewMonth((monthIndex) => monthIndex - 1);
  const next = () => viewMonth === 11 ? (setViewYear((year) => year + 1), setViewMonth(0)) : setViewMonth((monthIndex) => monthIndex + 1);
  const prevDisabled = viewYear < utcYear - 1 || (viewYear === utcYear - 1 && viewMonth <= utcMonth);
  const nextDisabled = viewYear === utcYear && viewMonth >= utcMonth;
  return <Card className="border-orange-200/60 shadow-sm dark:border-orange-800/40">
    <CardHeader className="pb-2"><div className="flex items-center justify-between gap-2"><CardTitle className="flex items-center gap-2 text-base"><Grid3x3 className="h-4 w-4 text-orange-600" /> Daily 2048</CardTitle><Link href="/game-2048-challenge" className="text-right text-xs text-orange-600 underline underline-offset-2">Play today →</Link></div></CardHeader>
    <CardContent className="space-y-3"><div className="flex items-center justify-between"><button onClick={previous} disabled={prevDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button><p className="text-sm font-semibold">{MONTH_NAMES[viewMonth]} {viewYear}</p><button onClick={next} disabled={nextDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button></div>
      <div className="grid grid-cols-7 gap-1">{WEEKDAYS.map((day) => <div key={day} className="py-1 text-center text-[10px] font-semibold text-muted-foreground">{day}</div>)}{Array.from({ length: startWeekday }, (_, index) => <div key={`empty-${index}`} />)}{Array.from({ length: daysInMonth }, (_, index) => { const day = index + 1; const date = `${month}-${String(day).padStart(2, "0")}`; const done = completed.has(date); const isToday = date === today; const future = date > today; return <div key={day} title={done ? `Completed ${date}` : undefined} className={`aspect-square flex items-center justify-center rounded-full text-xs font-semibold ${done ? "bg-orange-500 text-white" : isToday ? "ring-2 ring-orange-400" : future ? "text-muted-foreground/40" : "text-muted-foreground"}`}>{done ? "🔢" : day}</div>; })}</div>
      <p className="text-center text-[11px] text-muted-foreground">{completed.size} day{completed.size !== 1 ? "s" : ""} completed this month</p>
    </CardContent>
  </Card>;
}

function JumbleStatsPanel({ profileId }: { profileId: number | null }) {
  const [history, setHistory] = useState(() => getJumbleHistory(profileId));
  useEffect(() => {
    const refresh = (event?: Event) => {
      const changedProfileId = (event as CustomEvent<number | null> | undefined)?.detail;
      if (changedProfileId === undefined || changedProfileId === (profileId ?? null)) setHistory(getJumbleHistory(profileId));
    };
    window.addEventListener(JUMBLE_STATS_UPDATED, refresh);
    return () => window.removeEventListener(JUMBLE_STATS_UPDATED, refresh);
  }, [profileId]);

  const stats = summarizeJumbleStats(history);
  const format = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const avgAccuracy = stats.totalGames ? Math.round(history.reduce((sum, g) => sum + (g.questions > 0 ? g.correct / g.questions : 0), 0) / stats.totalGames * 100) : 0;
  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {profileId && <JumbleDailyCalendar profileId={profileId} />}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Card className="border-cyan-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-cyan-100 p-2.5 text-cyan-700"><LetterText className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Rounds finished</p><p className="text-2xl font-bold">{stats.totalGames}</p></CardContent></Card>
        <Card className="border-cyan-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Trophy className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Rounds won</p><p className="text-2xl font-bold">{stats.wins}</p></CardContent></Card>
        <Card className="border-cyan-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-cyan-100 p-2.5 text-cyan-700"><TrendingUp className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Best score</p><p className="text-2xl font-bold">{stats.bestScore.toLocaleString()}</p></CardContent></Card>
        <Card className="border-cyan-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-cyan-100 p-2.5 text-cyan-700"><Check className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Avg accuracy</p><p className="text-2xl font-bold">{stats.totalGames ? `${avgAccuracy}%` : "—"}</p></CardContent></Card>
        <Card className="border-cyan-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-cyan-100 p-2.5 text-cyan-700"><Clock className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Average time</p><p className="text-2xl font-bold">{stats.totalGames ? format(stats.history.reduce((sum, g) => sum + g.elapsedSeconds, 0) / stats.totalGames) : "—"}</p></CardContent></Card>
        <Card className="border-cyan-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Flame className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Day streak</p><p className="text-2xl font-bold">{stats.currentStreak}/{stats.bestStreak}</p></CardContent></Card>
      </div>

      <Card className="overflow-hidden border-cyan-200/60 dark:border-cyan-800/40">
        <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><Trophy className="h-4 w-4 text-cyan-600" />Best by level</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {(Object.keys(JUMBLE_LEVELS) as (keyof typeof JUMBLE_LEVELS)[]).map((difficulty) => {
            const bestTime = stats.bestTimes[difficulty];
            const bestAcc = stats.bestAccuracy[difficulty];
            return <div key={difficulty} className="flex items-center justify-between rounded-lg border bg-background px-3 py-2.5"><span className="font-medium">{JUMBLE_LEVELS[difficulty].label} · {JUMBLE_LEVELS[difficulty].questions} words · {JUMBLE_LEVELS[difficulty].mode === "baby" ? "Starter" : "Game Master"}</span><span className="font-mono text-sm font-bold text-cyan-700 dark:text-cyan-300">{bestTime != null ? format(bestTime) : "—"}{bestAcc != null ? <span className="ml-2 text-xs font-semibold text-muted-foreground">{Math.round(bestAcc * 100)}%</span> : null}</span></div>;
          })}
        </CardContent>
      </Card>

      {profileId && <AchievementsCard profileId={profileId} game="jumble" />}
    </div>
  );
}

function JumbleDailyCalendar({ profileId }: { profileId: number }) {
  const now = new Date();
  const utcYear = now.getUTCFullYear();
  const utcMonth = now.getUTCMonth();
  const [viewYear, setViewYear] = useState(utcYear);
  const [viewMonth, setViewMonth] = useState(utcMonth);
  const month = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
  const { data } = useQuery({
    queryKey: [`/api/jumble-daily-challenge/history/${profileId}`, month],
    queryFn: () => customFetch<{ month: string; completedDates: string[] }>(`/api/jumble-daily-challenge/history/${profileId}?month=${month}`),
    enabled: Boolean(profileId),
  });
  const completed = new Set(data?.completedDates ?? []);
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
  const startWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
  const today = now.toISOString().slice(0, 10);
  const previous = () => viewMonth === 0 ? (setViewYear((year) => year - 1), setViewMonth(11)) : setViewMonth((monthIndex) => monthIndex - 1);
  const next = () => viewMonth === 11 ? (setViewYear((year) => year + 1), setViewMonth(0)) : setViewMonth((monthIndex) => monthIndex + 1);
  const prevDisabled = viewYear < utcYear - 1 || (viewYear === utcYear - 1 && viewMonth <= utcMonth);
  const nextDisabled = viewYear === utcYear && viewMonth >= utcMonth;
  return <Card className="border-cyan-200/60 shadow-sm dark:border-cyan-800/40">
    <CardHeader className="pb-2"><div className="flex items-center justify-between gap-2"><CardTitle className="flex items-center gap-2 text-base"><LetterText className="h-4 w-4 text-cyan-600" /> Daily Jumble Words</CardTitle><Link href="/jumble-challenge" className="text-right text-xs text-cyan-600 underline underline-offset-2">Play today →</Link></div></CardHeader>
    <CardContent className="space-y-3"><div className="flex items-center justify-between"><button onClick={previous} disabled={prevDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button><p className="text-sm font-semibold">{MONTH_NAMES[viewMonth]} {viewYear}</p><button onClick={next} disabled={nextDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button></div>
      <div className="grid grid-cols-7 gap-1">{WEEKDAYS.map((day) => <div key={day} className="py-1 text-center text-[10px] font-semibold text-muted-foreground">{day}</div>)}{Array.from({ length: startWeekday }, (_, index) => <div key={`empty-${index}`} />)}{Array.from({ length: daysInMonth }, (_, index) => { const day = index + 1; const date = `${month}-${String(day).padStart(2, "0")}`; const done = completed.has(date); const isToday = date === today; const future = date > today; return <div key={day} title={done ? `Completed ${date}` : undefined} className={`aspect-square flex items-center justify-center rounded-full text-xs font-semibold ${done ? "bg-cyan-500 text-white" : isToday ? "ring-2 ring-cyan-400" : future ? "text-muted-foreground/40" : "text-muted-foreground"}`}>{done ? "🔤" : day}</div>; })}</div>
      <p className="text-center text-[11px] text-muted-foreground">{completed.size} day{completed.size !== 1 ? "s" : ""} completed this month</p>
    </CardContent>
  </Card>;
}

function SnakeStatsPanel({ profileId }: { profileId: number | null }) {
  const [history, setHistory] = useState(() => getSnakeHistory(profileId));
  useEffect(() => {
    const refresh = (event?: Event) => {
      const changedProfileId = (event as CustomEvent<number | null> | undefined)?.detail;
      if (changedProfileId === undefined || changedProfileId === (profileId ?? null)) setHistory(getSnakeHistory(profileId));
    };
    window.addEventListener(SNAKE_STATS_UPDATED, refresh);
    return () => window.removeEventListener(SNAKE_STATS_UPDATED, refresh);
  }, [profileId]);

  const stats = summarizeSnakeStats(history);
  const format = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {profileId && <SnakeDailyCalendar profileId={profileId} />}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Card className="border-green-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-green-100 p-2.5 text-green-700"><Snake className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Rounds finished</p><p className="text-2xl font-bold">{stats.totalGames}</p></CardContent></Card>
        <Card className="border-green-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Trophy className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Rounds won</p><p className="text-2xl font-bold">{stats.wins}</p></CardContent></Card>
        <Card className="border-green-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-green-100 p-2.5 text-green-700"><TrendingUp className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Best score</p><p className="text-2xl font-bold">{stats.bestScore.toLocaleString()}</p></CardContent></Card>
        <Card className="border-green-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-green-100 p-2.5 text-green-700"><Check className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Best food</p><p className="text-2xl font-bold">{stats.totalGames ? Math.max(...Object.values(stats.bestFoods).filter((v): v is number => v != null)) || "—" : "—"}</p></CardContent></Card>
        <Card className="border-green-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-green-100 p-2.5 text-green-700"><Clock className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fastest win</p><p className="text-2xl font-bold">{Object.keys(stats.bestTimes).length ? format(Math.min(...Object.values(stats.bestTimes).filter((v): v is number => v != null))) : "—"}</p></CardContent></Card>
        <Card className="border-green-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Flame className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Day streak</p><p className="text-2xl font-bold">{stats.currentStreak}/{stats.bestStreak}</p></CardContent></Card>
      </div>

      <Card className="overflow-hidden border-green-200/60 dark:border-green-800/40">
        <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><Trophy className="h-4 w-4 text-green-600" />Best by level</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {(Object.keys(SNAKE_LEVELS) as (keyof typeof SNAKE_LEVELS)[]).map((difficulty) => {
            const bestTime = stats.bestTimes[difficulty];
            const bestFood = stats.bestFoods[difficulty];
            return <div key={difficulty} className="flex items-center justify-between rounded-lg border bg-background px-3 py-2.5"><span className="font-medium">{SNAKE_LEVELS[difficulty].label} · {SNAKE_LEVELS[difficulty].gridSize}×{SNAKE_LEVELS[difficulty].gridSize} · endless apples · {SNAKE_LEVELS[difficulty].mode === "baby" ? "Starter" : "Game Master"}</span><span className="font-mono text-sm font-bold text-green-700 dark:text-green-300">{bestTime != null ? format(bestTime) : "—"}{bestFood != null ? <span className="ml-2 text-xs font-semibold text-muted-foreground">{bestFood} apples</span> : null}</span></div>;
          })}
        </CardContent>
      </Card>

      {profileId && <AchievementsCard profileId={profileId} game="snake" />}
    </div>
  );
}

function SnakeDailyCalendar({ profileId }: { profileId: number }) {
  const now = new Date();
  const utcYear = now.getUTCFullYear();
  const utcMonth = now.getUTCMonth();
  const [viewYear, setViewYear] = useState(utcYear);
  const [viewMonth, setViewMonth] = useState(utcMonth);
  const month = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
  const { data } = useQuery({
    queryKey: [`/api/snake-daily-challenge/history/${profileId}`, month],
    queryFn: () => customFetch<{ month: string; completedDates: string[] }>(`/api/snake-daily-challenge/history/${profileId}?month=${month}`),
    enabled: Boolean(profileId),
  });
  const completed = new Set(data?.completedDates ?? []);
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
  const startWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
  const today = now.toISOString().slice(0, 10);
  const previous = () => viewMonth === 0 ? (setViewYear((year) => year - 1), setViewMonth(11)) : setViewMonth((monthIndex) => monthIndex - 1);
  const next = () => viewMonth === 11 ? (setViewYear((year) => year + 1), setViewMonth(0)) : setViewMonth((monthIndex) => monthIndex + 1);
  const prevDisabled = viewYear < utcYear - 1 || (viewYear === utcYear - 1 && viewMonth <= utcMonth);
  const nextDisabled = viewYear === utcYear && viewMonth >= utcMonth;
  return <Card className="border-green-200/60 shadow-sm dark:border-green-800/40">
    <CardHeader className="pb-2"><div className="flex items-center justify-between gap-2"><CardTitle className="flex items-center gap-2 text-base"><Snake className="h-4 w-4 text-green-600" /> Daily Snake</CardTitle><Link href="/snake-challenge" className="text-right text-xs text-green-600 underline underline-offset-2">Play today →</Link></div></CardHeader>
    <CardContent className="space-y-3"><div className="flex items-center justify-between"><button onClick={previous} disabled={prevDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button><p className="text-sm font-semibold">{MONTH_NAMES[viewMonth]} {viewYear}</p><button onClick={next} disabled={nextDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button></div>
      <div className="grid grid-cols-7 gap-1">{WEEKDAYS.map((day) => <div key={day} className="py-1 text-center text-[10px] font-semibold text-muted-foreground">{day}</div>)}{Array.from({ length: startWeekday }, (_, index) => <div key={`empty-${index}`} />)}{Array.from({ length: daysInMonth }, (_, index) => { const day = index + 1; const date = `${month}-${String(day).padStart(2, "0")}`; const done = completed.has(date); const isToday = date === today; const future = date > today; return <div key={day} title={done ? `Completed ${date}` : undefined} className={`aspect-square flex items-center justify-center rounded-full text-xs font-semibold ${done ? "bg-green-500 text-white" : isToday ? "ring-2 ring-green-400" : future ? "text-muted-foreground/40" : "text-muted-foreground"}`}>{done ? "🐍" : day}</div>; })}</div>
      <p className="text-center text-[11px] text-muted-foreground">{completed.size} day{completed.size !== 1 ? "s" : ""} completed this month</p>
    </CardContent>
  </Card>;
}

function PipeConnectStatsPanel({ profileId }: { profileId: number | null }) {
  const [history, setHistory] = useState(() => getPipeConnectHistory(profileId));
  useEffect(() => {
    const refresh = (event?: Event) => {
      const changedProfileId = (event as CustomEvent<number | null> | undefined)?.detail;
      if (changedProfileId === undefined || changedProfileId === (profileId ?? null)) setHistory(getPipeConnectHistory(profileId));
    };
    window.addEventListener(PIPE_CONNECT_STATS_UPDATED, refresh);
    return () => window.removeEventListener(PIPE_CONNECT_STATS_UPDATED, refresh);
  }, [profileId]);

  const stats = summarizePipeConnectStats(history);
  const format = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const bestMoves = Object.values(stats.bestMoves).filter((v): v is number => v != null);
  const bestTimes = Object.values(stats.bestTimes).filter((v): v is number => v != null);
  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {profileId && <PipeConnectDailyCalendar profileId={profileId} />}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Card className="border-sky-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-sky-100 p-2.5 text-sky-700"><PipeConnect className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Boards solved</p><p className="text-2xl font-bold">{stats.totalGames}</p></CardContent></Card>
        <Card className="border-sky-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Trophy className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Boards won</p><p className="text-2xl font-bold">{stats.wins}</p></CardContent></Card>
        <Card className="border-sky-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-sky-100 p-2.5 text-sky-700"><TrendingUp className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Best score</p><p className="text-2xl font-bold">{stats.bestScore.toLocaleString()}</p></CardContent></Card>
        <Card className="border-sky-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-sky-100 p-2.5 text-sky-700"><Check className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fewest moves</p><p className="text-2xl font-bold">{bestMoves.length ? Math.min(...bestMoves) : "—"}</p></CardContent></Card>
        <Card className="border-sky-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-sky-100 p-2.5 text-sky-700"><Clock className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fastest win</p><p className="text-2xl font-bold">{bestTimes.length ? format(Math.min(...bestTimes)) : "—"}</p></CardContent></Card>
        <Card className="border-sky-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Flame className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Day streak</p><p className="text-2xl font-bold">{stats.currentStreak}/{stats.bestStreak}</p></CardContent></Card>
      </div>

      <Card className="overflow-hidden border-sky-200/60 dark:border-sky-800/40">
        <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><Trophy className="h-4 w-4 text-sky-600" />Best by level</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {(Object.keys(PIPE_CONNECT_LEVELS) as (keyof typeof PIPE_CONNECT_LEVELS)[]).map((difficulty) => {
            const bestTime = stats.bestTimes[difficulty];
            const bestMove = stats.bestMoves[difficulty];
            return <div key={difficulty} className="flex items-center justify-between rounded-lg border bg-background px-3 py-2.5"><span className="font-medium">{PIPE_CONNECT_LEVELS[difficulty].label} · {PIPE_CONNECT_LEVELS[difficulty].size}×{PIPE_CONNECT_LEVELS[difficulty].size} · {PIPE_CONNECT_LEVELS[difficulty].pairs} flow{PIPE_CONNECT_LEVELS[difficulty].pairs > 1 ? "s" : ""} · {PIPE_CONNECT_LEVELS[difficulty].mode === "baby" ? "Starter" : "Game Master"}</span><span className="font-mono text-sm font-bold text-sky-700 dark:text-sky-300">{bestTime != null ? format(bestTime) : "—"}{bestMove != null ? <span className="ml-2 text-xs font-semibold text-muted-foreground">{bestMove} moves</span> : null}</span></div>;
          })}
        </CardContent>
      </Card>

      {profileId && <AchievementsCard profileId={profileId} game="pipe-connect" />}
    </div>
  );
}

function PipeConnectDailyCalendar({ profileId }: { profileId: number }) {
  const now = new Date();
  const utcYear = now.getUTCFullYear();
  const utcMonth = now.getUTCMonth();
  const [viewYear, setViewYear] = useState(utcYear);
  const [viewMonth, setViewMonth] = useState(utcMonth);
  const month = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
  const { data } = useQuery({
    queryKey: [`/api/pipe-connect-daily-challenge/history/${profileId}`, month],
    queryFn: () => customFetch<{ month: string; completedDates: string[] }>(`/api/pipe-connect-daily-challenge/history/${profileId}?month=${month}`),
    enabled: Boolean(profileId),
  });
  const completed = new Set(data?.completedDates ?? []);
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
  const startWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
  const today = now.toISOString().slice(0, 10);
  const previous = () => viewMonth === 0 ? (setViewYear((year) => year - 1), setViewMonth(11)) : setViewMonth((monthIndex) => monthIndex - 1);
  const next = () => viewMonth === 11 ? (setViewYear((year) => year + 1), setViewMonth(0)) : setViewMonth((monthIndex) => monthIndex + 1);
  const prevDisabled = viewYear < utcYear - 1 || (viewYear === utcYear - 1 && viewMonth <= utcMonth);
  const nextDisabled = viewYear === utcYear && viewMonth >= utcMonth;
  return <Card className="border-sky-200/60 shadow-sm dark:border-sky-800/40">
    <CardHeader className="pb-2"><div className="flex items-center justify-between gap-2"><CardTitle className="flex items-center gap-2 text-base"><PipeConnect className="h-4 w-4 text-sky-600" /> Daily Pipe Connect</CardTitle><Link href="/pipe-connect-challenge" className="text-right text-xs text-sky-600 underline underline-offset-2">Play today →</Link></div></CardHeader>
    <CardContent className="space-y-3"><div className="flex items-center justify-between"><button onClick={previous} disabled={prevDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button><p className="text-sm font-semibold">{MONTH_NAMES[viewMonth]} {viewYear}</p><button onClick={next} disabled={nextDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button></div>
      <div className="grid grid-cols-7 gap-1">{WEEKDAYS.map((day) => <div key={day} className="py-1 text-center text-[10px] font-semibold text-muted-foreground">{day}</div>)}{Array.from({ length: startWeekday }, (_, index) => <div key={`empty-${index}`} />)}{Array.from({ length: daysInMonth }, (_, index) => { const day = index + 1; const date = `${month}-${String(day).padStart(2, "0")}`; const done = completed.has(date); const isToday = date === today; const future = date > today; return <div key={day} title={done ? `Completed ${date}` : undefined} className={`aspect-square flex items-center justify-center rounded-full text-xs font-semibold ${done ? "bg-sky-500 text-white" : isToday ? "ring-2 ring-sky-400" : future ? "text-muted-foreground/40" : "text-muted-foreground"}`}>{done ? "🔧" : day}</div>; })}</div>
      <p className="text-center text-[11px] text-muted-foreground">{completed.size} day{completed.size !== 1 ? "s" : ""} completed this month</p>
    </CardContent>
  </Card>;
}

function BallRollStatsPanel({ profileId }: { profileId: number | null }) {
  const [history, setHistory] = useState(() => getBallRollHistory(profileId));
  useEffect(() => {
    const refresh = (event?: Event) => {
      const changedProfileId = (event as CustomEvent<number | null> | undefined)?.detail;
      if (changedProfileId === undefined || changedProfileId === (profileId ?? null)) setHistory(getBallRollHistory(profileId));
    };
    window.addEventListener(BALL_ROLL_STATS_UPDATED, refresh);
    return () => window.removeEventListener(BALL_ROLL_STATS_UPDATED, refresh);
  }, [profileId]);
  const stats = summarizeBallRollStats(history);
  const format = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const bestMoves = Object.values(stats.bestMoves).filter((value): value is number => value != null);
  const bestTimes = Object.values(stats.bestTimes).filter((value): value is number => value != null);
  return <div className="space-y-4 animate-in fade-in duration-300">
    {profileId && <BallRollDailyCalendar profileId={profileId} />}
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      <Card className="border-emerald-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-emerald-100 p-2.5 text-emerald-700"><BallRoll className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Mazes played</p><p className="text-2xl font-bold">{stats.totalGames}</p></CardContent></Card>
      <Card className="border-emerald-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Trophy className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Mazes completed</p><p className="text-2xl font-bold">{stats.wins}</p></CardContent></Card>
      <Card className="border-emerald-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-emerald-100 p-2.5 text-emerald-700"><TrendingUp className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Best score</p><p className="text-2xl font-bold">{stats.bestScore.toLocaleString()}</p></CardContent></Card>
      <Card className="border-emerald-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-emerald-100 p-2.5 text-emerald-700"><Check className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fewest moves</p><p className="text-2xl font-bold">{bestMoves.length ? Math.min(...bestMoves) : "—"}</p></CardContent></Card>
      <Card className="border-emerald-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-emerald-100 p-2.5 text-emerald-700"><Clock className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fastest completion</p><p className="text-2xl font-bold">{bestTimes.length ? format(Math.min(...bestTimes)) : "—"}</p></CardContent></Card>
      <Card className="border-emerald-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Flame className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Day streak</p><p className="text-2xl font-bold">{stats.currentStreak}/{stats.bestStreak}</p></CardContent></Card>
    </div>
    <Card className="overflow-hidden border-emerald-200/60 dark:border-emerald-800/40">
      <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><Trophy className="h-4 w-4 text-emerald-600" />Best by level</CardTitle></CardHeader>
      <CardContent className="space-y-2">{(Object.keys(BALL_ROLL_LEVELS) as (keyof typeof BALL_ROLL_LEVELS)[]).map((difficulty) => {
        const bestTime = stats.bestTimes[difficulty];
        const bestMove = stats.bestMoves[difficulty];
        const level = BALL_ROLL_LEVELS[difficulty];
        return <div key={difficulty} className="flex items-center justify-between rounded-lg border bg-background px-3 py-2.5"><span className="font-medium">{level.label} · {level.cols}×{level.rows} maze · {level.mode === "baby" ? "Starter" : "Game Master"}</span><span className="font-mono text-sm font-bold text-emerald-700 dark:text-emerald-300">{bestTime != null ? format(bestTime) : "—"}{bestMove != null ? <span className="ml-2 text-xs font-semibold text-muted-foreground">{bestMove} moves</span> : null}</span></div>;
      })}</CardContent>
    </Card>
    {profileId && <AchievementsCard profileId={profileId} game="ball-roll" />}
  </div>;
}

function BallRollDailyCalendar({ profileId }: { profileId: number }) {
  const now = new Date();
  const utcYear = now.getUTCFullYear();
  const utcMonth = now.getUTCMonth();
  const [viewYear, setViewYear] = useState(utcYear);
  const [viewMonth, setViewMonth] = useState(utcMonth);
  const month = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
  const { data } = useQuery({
    queryKey: [`/api/ball-roll-daily-challenge/history/${profileId}`, month],
    queryFn: () => customFetch<{ month: string; completedDates: string[] }>(`/api/ball-roll-daily-challenge/history/${profileId}?month=${month}`),
    enabled: Boolean(profileId),
  });
  const completed = new Set(data?.completedDates ?? []);
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
  const startWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
  const today = now.toISOString().slice(0, 10);
  const previous = () => viewMonth === 0 ? (setViewYear((year) => year - 1), setViewMonth(11)) : setViewMonth((monthIndex) => monthIndex - 1);
  const next = () => viewMonth === 11 ? (setViewYear((year) => year + 1), setViewMonth(0)) : setViewMonth((monthIndex) => monthIndex + 1);
  const prevDisabled = viewYear < utcYear - 1 || (viewYear === utcYear - 1 && viewMonth <= utcMonth);
  const nextDisabled = viewYear === utcYear && viewMonth >= utcMonth;
  return <Card className="border-emerald-200/60 shadow-sm dark:border-emerald-800/40">
    <CardHeader className="pb-2"><div className="flex items-center justify-between gap-2"><CardTitle className="flex items-center gap-2 text-base"><BallRoll className="h-4 w-4 text-emerald-600" />Daily Ball Roll</CardTitle><Link href="/ball-roll-challenge" className="text-right text-xs text-emerald-600 underline underline-offset-2">Play today →</Link></div></CardHeader>
    <CardContent className="space-y-3"><div className="flex items-center justify-between"><button onClick={previous} disabled={prevDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button><p className="text-sm font-semibold">{MONTH_NAMES[viewMonth]} {viewYear}</p><button onClick={next} disabled={nextDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button></div>
      <div className="grid grid-cols-7 gap-1">{WEEKDAYS.map((day) => <div key={day} className="py-1 text-center text-[10px] font-semibold text-muted-foreground">{day}</div>)}{Array.from({ length: startWeekday }, (_, index) => <div key={`empty-${index}`} />)}{Array.from({ length: daysInMonth }, (_, index) => { const day = index + 1; const date = `${month}-${String(day).padStart(2, "0")}`; const done = completed.has(date); const isToday = date === today; const future = date > today; return <div key={day} title={done ? `Completed ${date}` : undefined} className={`aspect-square flex items-center justify-center rounded-full text-xs font-semibold ${done ? "bg-emerald-500 text-white" : isToday ? "ring-2 ring-emerald-400" : future ? "text-muted-foreground/40" : "text-muted-foreground"}`}>{done ? "⚽" : day}</div>; })}</div>
      <p className="text-center text-[11px] text-muted-foreground">{completed.size} day{completed.size !== 1 ? "s" : ""} completed this month</p>
    </CardContent>
  </Card>;
}

const MazeIcon = GAME_ICONS.maze;

function MazeStatsPanel({ profileId }: { profileId: number | null }) {
  const [history, setHistory] = useState(() => getMazeHistory(profileId));
  useEffect(() => {
    const refresh = (event?: Event) => {
      const changedProfileId = (event as CustomEvent<number | null> | undefined)?.detail;
      if (changedProfileId === undefined || changedProfileId === (profileId ?? null)) setHistory(getMazeHistory(profileId));
    };
    window.addEventListener(MAZE_STATS_UPDATED, refresh);
    return () => window.removeEventListener(MAZE_STATS_UPDATED, refresh);
  }, [profileId]);
  const stats = summarizeMazeStats(history);
  const format = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const bestMoves = Object.values(stats.bestMoves).filter((value): value is number => value != null);
  const bestTimes = Object.values(stats.bestTimes).filter((value): value is number => value != null);
  return <div className="space-y-4 animate-in fade-in duration-300">
    {profileId && <MazeDailyCalendar profileId={profileId} />}
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      <Card className="border-teal-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-teal-100 p-2.5 text-teal-700"><MazeIcon className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Mazes played</p><p className="text-2xl font-bold">{stats.totalGames}</p></CardContent></Card>
      <Card className="border-teal-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Trophy className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Mazes completed</p><p className="text-2xl font-bold">{stats.wins}</p></CardContent></Card>
      <Card className="border-teal-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-teal-100 p-2.5 text-teal-700"><TrendingUp className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Best score</p><p className="text-2xl font-bold">{stats.bestScore.toLocaleString()}</p></CardContent></Card>
      <Card className="border-teal-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-teal-100 p-2.5 text-teal-700"><Check className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fewest moves</p><p className="text-2xl font-bold">{bestMoves.length ? Math.min(...bestMoves) : "—"}</p></CardContent></Card>
      <Card className="border-teal-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-teal-100 p-2.5 text-teal-700"><Clock className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fastest completion</p><p className="text-2xl font-bold">{bestTimes.length ? format(Math.min(...bestTimes)) : "—"}</p></CardContent></Card>
      <Card className="border-teal-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Flame className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Day streak</p><p className="text-2xl font-bold">{stats.currentStreak}/{stats.bestStreak}</p></CardContent></Card>
    </div>
    <Card className="overflow-hidden border-teal-200/60 dark:border-teal-800/40">
      <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><Trophy className="h-4 w-4 text-teal-600" />Best by level</CardTitle></CardHeader>
      <CardContent className="space-y-2">{(Object.keys(MAZE_LEVELS) as (keyof typeof MAZE_LEVELS)[]).map((difficulty) => {
        const bestTime = stats.bestTimes[difficulty];
        const bestMove = stats.bestMoves[difficulty];
        const level = MAZE_LEVELS[difficulty];
        return <div key={difficulty} className="flex items-center justify-between rounded-lg border bg-background px-3 py-2.5"><span className="font-medium">{level.label} · {level.size}×{level.size} maze · {level.mode === "baby" ? "Starter" : "Game Master"}</span><span className="font-mono text-sm font-bold text-teal-700 dark:text-teal-300">{bestTime != null ? format(bestTime) : "—"}{bestMove != null ? <span className="ml-2 text-xs font-semibold text-muted-foreground">{bestMove} moves</span> : null}</span></div>;
      })}</CardContent>
    </Card>
    {profileId && <AchievementsCard profileId={profileId} game="maze" />}
  </div>;
}

function MazeDailyCalendar({ profileId }: { profileId: number }) {
  const now = new Date();
  const utcYear = now.getUTCFullYear();
  const utcMonth = now.getUTCMonth();
  const [viewYear, setViewYear] = useState(utcYear);
  const [viewMonth, setViewMonth] = useState(utcMonth);
  const month = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
  const { data } = useQuery({
    queryKey: [`/api/maze-daily-challenge/history/${profileId}`, month],
    queryFn: () => customFetch<{ month: string; completedDates: string[] }>(`/api/maze-daily-challenge/history/${profileId}?month=${month}`),
    enabled: Boolean(profileId),
  });
  const completed = new Set(data?.completedDates ?? []);
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
  const startWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
  const today = now.toISOString().slice(0, 10);
  const previous = () => viewMonth === 0 ? (setViewYear((year) => year - 1), setViewMonth(11)) : setViewMonth((monthIndex) => monthIndex - 1);
  const next = () => viewMonth === 11 ? (setViewYear((year) => year + 1), setViewMonth(0)) : setViewMonth((monthIndex) => monthIndex + 1);
  const prevDisabled = viewYear < utcYear - 1 || (viewYear === utcYear - 1 && viewMonth <= utcMonth);
  const nextDisabled = viewYear === utcYear && viewMonth >= utcMonth;
  return <Card className="border-teal-200/60 shadow-sm dark:border-teal-800/40">
    <CardHeader className="pb-2"><div className="flex items-center justify-between gap-2"><CardTitle className="flex items-center gap-2 text-base"><MazeIcon className="h-4 w-4 text-teal-600" />Daily Maze</CardTitle><Link href="/maze-challenge" className="text-right text-xs text-teal-600 underline underline-offset-2">Play today →</Link></div></CardHeader>
    <CardContent className="space-y-3"><div className="flex items-center justify-between"><button onClick={previous} disabled={prevDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button><p className="text-sm font-semibold">{MONTH_NAMES[viewMonth]} {viewYear}</p><button onClick={next} disabled={nextDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button></div>
      <div className="grid grid-cols-7 gap-1">{WEEKDAYS.map((day) => <div key={day} className="py-1 text-center text-[10px] font-semibold text-muted-foreground">{day}</div>)}{Array.from({ length: startWeekday }, (_, index) => <div key={`empty-${index}`} />)}{Array.from({ length: daysInMonth }, (_, index) => { const day = index + 1; const date = `${month}-${String(day).padStart(2, "0")}`; const done = completed.has(date); const isToday = date === today; const future = date > today; return <div key={day} title={done ? `Completed ${date}` : undefined} className={`aspect-square flex items-center justify-center rounded-full text-xs font-semibold ${done ? "bg-teal-500 text-white" : isToday ? "ring-2 ring-teal-400" : future ? "text-muted-foreground/40" : "text-muted-foreground"}`}>{done ? "🧭" : day}</div>; })}</div>
      <p className="text-center text-[11px] text-muted-foreground">{completed.size} day{completed.size !== 1 ? "s" : ""} completed this month</p>
    </CardContent>
  </Card>;
}

function BoxPushStatsPanel({ profileId }: { profileId: number | null }) {
  const [history, setHistory] = useState(() => getBoxPushHistory(profileId));
  useEffect(() => {
    const refresh = (event?: Event) => {
      const changedProfileId = (event as CustomEvent<number | null> | undefined)?.detail;
      if (changedProfileId === undefined || changedProfileId === (profileId ?? null)) setHistory(getBoxPushHistory(profileId));
    };
    window.addEventListener(BOX_PUSH_STATS_UPDATED, refresh);
    return () => window.removeEventListener(BOX_PUSH_STATS_UPDATED, refresh);
  }, [profileId]);

  const stats = summarizeBoxPushStats(history);
  const format = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const bestMoves = Object.values(stats.bestMoves).filter((v): v is number => v != null);
  const bestTimes = Object.values(stats.bestTimes).filter((v): v is number => v != null);
  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {profileId && <BoxPushDailyCalendar profileId={profileId} />}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Card className="border-lime-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-lime-100 p-2.5 text-lime-700"><BoxPush className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Puzzles solved</p><p className="text-2xl font-bold">{stats.totalGames}</p></CardContent></Card>
        <Card className="border-lime-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Trophy className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Puzzles won</p><p className="text-2xl font-bold">{stats.wins}</p></CardContent></Card>
        <Card className="border-lime-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-lime-100 p-2.5 text-lime-700"><TrendingUp className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Best score</p><p className="text-2xl font-bold">{stats.bestScore.toLocaleString()}</p></CardContent></Card>
        <Card className="border-lime-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-lime-100 p-2.5 text-lime-700"><Check className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fewest moves</p><p className="text-2xl font-bold">{bestMoves.length ? Math.min(...bestMoves) : "—"}</p></CardContent></Card>
        <Card className="border-lime-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-lime-100 p-2.5 text-lime-700"><Clock className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fastest win</p><p className="text-2xl font-bold">{bestTimes.length ? format(Math.min(...bestTimes)) : "—"}</p></CardContent></Card>
        <Card className="border-lime-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Flame className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Day streak</p><p className="text-2xl font-bold">{stats.currentStreak}/{stats.bestStreak}</p></CardContent></Card>
      </div>

      <Card className="overflow-hidden border-lime-200/60 dark:border-lime-800/40">
        <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><Trophy className="h-4 w-4 text-lime-600" />Best by level</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {(Object.keys(BOX_PUSH_LEVELS) as (keyof typeof BOX_PUSH_LEVELS)[]).map((difficulty) => {
            const bestTime = stats.bestTimes[difficulty];
            const bestMove = stats.bestMoves[difficulty];
            return <div key={difficulty} className="flex items-center justify-between rounded-lg border bg-background px-3 py-2.5"><span className="font-medium">{BOX_PUSH_LEVELS[difficulty].label} · {BOX_PUSH_LEVELS[difficulty].width}×{BOX_PUSH_LEVELS[difficulty].height} · {BOX_PUSH_LEVELS[difficulty].boxes} boxes · same puzzle · {BOX_PUSH_LEVELS[difficulty].mode === "baby" ? "Starter" : "Game Master"}</span><span className="font-mono text-sm font-bold text-lime-700 dark:text-lime-300">{bestTime != null ? format(bestTime) : "—"}{bestMove != null ? <span className="ml-2 text-xs font-semibold text-muted-foreground">{bestMove} moves</span> : null}</span></div>;
          })}
        </CardContent>
      </Card>

      {profileId && <AchievementsCard profileId={profileId} game="box-push" />}
    </div>
  );
}

function BoxPushDailyCalendar({ profileId }: { profileId: number }) {
  const now = new Date();
  const utcYear = now.getUTCFullYear();
  const utcMonth = now.getUTCMonth();
  const [viewYear, setViewYear] = useState(utcYear);
  const [viewMonth, setViewMonth] = useState(utcMonth);
  const month = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
  const { data } = useQuery({
    queryKey: [`/api/box-push-daily-challenge/history/${profileId}`, month],
    queryFn: () => customFetch<{ month: string; completedDates: string[] }>(`/api/box-push-daily-challenge/history/${profileId}?month=${month}`),
    enabled: Boolean(profileId),
  });
  const completed = new Set(data?.completedDates ?? []);
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
  const startWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
  const today = now.toISOString().slice(0, 10);
  const previous = () => viewMonth === 0 ? (setViewYear((year) => year - 1), setViewMonth(11)) : setViewMonth((monthIndex) => monthIndex - 1);
  const next = () => viewMonth === 11 ? (setViewYear((year) => year + 1), setViewMonth(0)) : setViewMonth((monthIndex) => monthIndex + 1);
  const prevDisabled = viewYear < utcYear - 1 || (viewYear === utcYear - 1 && viewMonth <= utcMonth);
  const nextDisabled = viewYear === utcYear && viewMonth >= utcMonth;
  return <Card className="border-lime-200/60 shadow-sm dark:border-lime-800/40">
    <CardHeader className="pb-2"><div className="flex items-center justify-between gap-2"><CardTitle className="flex items-center gap-2 text-base"><BoxPush className="h-4 w-4 text-lime-600" /> Daily Box Push</CardTitle><Link href="/box-push-challenge" className="text-right text-xs text-lime-600 underline underline-offset-2">Play today →</Link></div></CardHeader>
    <CardContent className="space-y-3"><div className="flex items-center justify-between"><button onClick={previous} disabled={prevDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button><p className="text-sm font-semibold">{MONTH_NAMES[viewMonth]} {viewYear}</p><button onClick={next} disabled={nextDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button></div>
      <div className="grid grid-cols-7 gap-1">{WEEKDAYS.map((day) => <div key={day} className="py-1 text-center text-[10px] font-semibold text-muted-foreground">{day}</div>)}{Array.from({ length: startWeekday }, (_, index) => <div key={`empty-${index}`} />)}{Array.from({ length: daysInMonth }, (_, index) => { const day = index + 1; const date = `${month}-${String(day).padStart(2, "0")}`; const done = completed.has(date); const isToday = date === today; const future = date > today; return <div key={day} title={done ? `Completed ${date}` : undefined} className={`aspect-square flex items-center justify-center rounded-full text-xs font-semibold ${done ? "bg-lime-500 text-white" : isToday ? "ring-2 ring-lime-400" : future ? "text-muted-foreground/40" : "text-muted-foreground"}`}>{done ? "📦" : day}</div>; })}</div>
      <p className="text-center text-[11px] text-muted-foreground">{completed.size} day{completed.size !== 1 ? "s" : ""} completed this month</p>
    </CardContent>
  </Card>;
}

function LiquidTubeStatsPanel({ profileId }: { profileId: number | null }) {
  const [history, setHistory] = useState(() => getLiquidTubeHistory(profileId));
  useEffect(() => {
    const refresh = (event?: Event) => {
      const changedProfileId = (event as CustomEvent<number | null> | undefined)?.detail;
      if (changedProfileId === undefined || changedProfileId === (profileId ?? null)) setHistory(getLiquidTubeHistory(profileId));
    };
    window.addEventListener(LIQUID_TUBE_STATS_UPDATED, refresh);
    return () => window.removeEventListener(LIQUID_TUBE_STATS_UPDATED, refresh);
  }, [profileId]);

  const stats = summarizeLiquidTubeStats(history);
  const format = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const bestMoves = Object.values(stats.bestMoves).filter((v): v is number => v != null);
  const bestTimes = Object.values(stats.bestTimes).filter((v): v is number => v != null);
  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {profileId && <LiquidTubeDailyCalendar profileId={profileId} />}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Card className="border-cyan-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-cyan-100 p-2.5 text-cyan-700"><LiquidTube className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Puzzles solved</p><p className="text-2xl font-bold">{stats.totalGames}</p></CardContent></Card>
        <Card className="border-cyan-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Trophy className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Puzzles won</p><p className="text-2xl font-bold">{stats.wins}</p></CardContent></Card>
        <Card className="border-cyan-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-cyan-100 p-2.5 text-cyan-700"><TrendingUp className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Best score</p><p className="text-2xl font-bold">{stats.bestScore.toLocaleString()}</p></CardContent></Card>
        <Card className="border-cyan-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-cyan-100 p-2.5 text-cyan-700"><Check className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fewest pours</p><p className="text-2xl font-bold">{bestMoves.length ? Math.min(...bestMoves) : "—"}</p></CardContent></Card>
        <Card className="border-cyan-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-cyan-100 p-2.5 text-cyan-700"><Clock className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fastest win</p><p className="text-2xl font-bold">{bestTimes.length ? format(Math.min(...bestTimes)) : "—"}</p></CardContent></Card>
        <Card className="border-cyan-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Flame className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Day streak</p><p className="text-2xl font-bold">{stats.currentStreak}/{stats.bestStreak}</p></CardContent></Card>
      </div>

      <Card className="overflow-hidden border-cyan-200/60 dark:border-cyan-800/40">
        <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><Trophy className="h-4 w-4 text-cyan-600" />Best by level</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {(Object.keys(LIQUID_TUBE_LEVELS) as (keyof typeof LIQUID_TUBE_LEVELS)[]).map((difficulty) => {
            const bestTime = stats.bestTimes[difficulty];
            const bestMove = stats.bestMoves[difficulty];
            return <div key={difficulty} className="flex items-center justify-between rounded-lg border bg-background px-3 py-2.5"><span className="font-medium">{LIQUID_TUBE_LEVELS[difficulty].label} · {LIQUID_TUBE_LEVELS[difficulty].tubes} tubes · {LIQUID_TUBE_LEVELS[difficulty].colors} colors · same puzzle · {LIQUID_TUBE_LEVELS[difficulty].mode === "baby" ? "Starter" : "Game Master"}</span><span className="font-mono text-sm font-bold text-cyan-700 dark:text-cyan-300">{bestTime != null ? format(bestTime) : "—"}{bestMove != null ? <span className="ml-2 text-xs font-semibold text-muted-foreground">{bestMove} pours</span> : null}</span></div>;
          })}
        </CardContent>
      </Card>

      {profileId && <AchievementsCard profileId={profileId} game="liquid-tube" />}
    </div>
  );
}

function LiquidTubeDailyCalendar({ profileId }: { profileId: number }) {
  const now = new Date();
  const utcYear = now.getUTCFullYear();
  const utcMonth = now.getUTCMonth();
  const [viewYear, setViewYear] = useState(utcYear);
  const [viewMonth, setViewMonth] = useState(utcMonth);
  const month = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
  const { data } = useQuery({
    queryKey: [`/api/liquid-tube-daily-challenge/history/${profileId}`, month],
    queryFn: () => customFetch<{ month: string; completedDates: string[] }>(`/api/liquid-tube-daily-challenge/history/${profileId}?month=${month}`),
    enabled: Boolean(profileId),
  });
  const completed = new Set(data?.completedDates ?? []);
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
  const startWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
  const today = now.toISOString().slice(0, 10);
  const previous = () => viewMonth === 0 ? (setViewYear((year) => year - 1), setViewMonth(11)) : setViewMonth((monthIndex) => monthIndex - 1);
  const next = () => viewMonth === 11 ? (setViewYear((year) => year + 1), setViewMonth(0)) : setViewMonth((monthIndex) => monthIndex + 1);
  const prevDisabled = viewYear < utcYear - 1 || (viewYear === utcYear - 1 && viewMonth <= utcMonth);
  const nextDisabled = viewYear === utcYear && viewMonth >= utcMonth;
  return <Card className="border-cyan-200/60 shadow-sm dark:border-cyan-800/40">
    <CardHeader className="pb-2"><div className="flex items-center justify-between gap-2"><CardTitle className="flex items-center gap-2 text-base"><LiquidTube className="h-4 w-4 text-cyan-600" /> Daily Liquid Tube</CardTitle><Link href="/liquid-tube-challenge" className="text-right text-xs text-cyan-600 underline underline-offset-2">Play today →</Link></div></CardHeader>
    <CardContent className="space-y-3"><div className="flex items-center justify-between"><button onClick={previous} disabled={prevDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button><p className="text-sm font-semibold">{MONTH_NAMES[viewMonth]} {viewYear}</p><button onClick={next} disabled={nextDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button></div>
      <div className="grid grid-cols-7 gap-1">{WEEKDAYS.map((day) => <div key={day} className="py-1 text-center text-[10px] font-semibold text-muted-foreground">{day}</div>)}{Array.from({ length: startWeekday }, (_, index) => <div key={`empty-${index}`} />)}{Array.from({ length: daysInMonth }, (_, index) => { const day = index + 1; const date = `${month}-${String(day).padStart(2, "0")}`; const done = completed.has(date); const isToday = date === today; const future = date > today; return <div key={day} title={done ? `Completed ${date}` : undefined} className={`aspect-square flex items-center justify-center rounded-full text-xs font-semibold ${done ? "bg-cyan-500 text-white" : isToday ? "ring-2 ring-cyan-400" : future ? "text-muted-foreground/40" : "text-muted-foreground"}`}>{done ? "🧪" : day}</div>; })}</div>
      <p className="text-center text-[11px] text-muted-foreground">{completed.size} day{completed.size !== 1 ? "s" : ""} completed this month</p>
    </CardContent>
  </Card>;
}

function BallSortStatsPanel({ profileId }: { profileId: number | null }) {
  const [history, setHistory] = useState(() => getBallSortHistory(profileId));
  useEffect(() => {
    const refresh = (event?: Event) => {
      const changedProfileId = (event as CustomEvent<number | null> | undefined)?.detail;
      if (changedProfileId === undefined || changedProfileId === (profileId ?? null)) setHistory(getBallSortHistory(profileId));
    };
    window.addEventListener(BALL_SORT_STATS_UPDATED, refresh);
    return () => window.removeEventListener(BALL_SORT_STATS_UPDATED, refresh);
  }, [profileId]);

  const stats = summarizeBallSortStats(history);
  const format = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const bestMoves = Object.values(stats.bestMoves).filter((v): v is number => v != null);
  const bestTimes = Object.values(stats.bestTimes).filter((v): v is number => v != null);
  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {profileId && <BallSortDailyCalendar profileId={profileId} />}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Card className="border-pink-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-pink-100 p-2.5 text-pink-700"><BallSort className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Puzzles solved</p><p className="text-2xl font-bold">{stats.totalGames}</p></CardContent></Card>
        <Card className="border-pink-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Trophy className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Puzzles won</p><p className="text-2xl font-bold">{stats.wins}</p></CardContent></Card>
        <Card className="border-pink-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-pink-100 p-2.5 text-pink-700"><TrendingUp className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Best score</p><p className="text-2xl font-bold">{stats.bestScore.toLocaleString()}</p></CardContent></Card>
        <Card className="border-pink-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-pink-100 p-2.5 text-pink-700"><Check className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fewestmoves</p><p className="text-2xl font-bold">{bestMoves.length ? Math.min(...bestMoves) : "—"}</p></CardContent></Card>
        <Card className="border-pink-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-pink-100 p-2.5 text-pink-700"><Clock className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fastest win</p><p className="text-2xl font-bold">{bestTimes.length ? format(Math.min(...bestTimes)) : "—"}</p></CardContent></Card>
        <Card className="border-pink-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Flame className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Day streak</p><p className="text-2xl font-bold">{stats.currentStreak}/{stats.bestStreak}</p></CardContent></Card>
      </div>

      <Card className="overflow-hidden border-pink-200/60 dark:border-pink-800/40">
        <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><Trophy className="h-4 w-4 text-pink-600" />Best by level</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {(Object.keys(BALL_SORT_LEVELS) as (keyof typeof BALL_SORT_LEVELS)[]).map((difficulty) => {
            const bestTime = stats.bestTimes[difficulty];
            const bestMove = stats.bestMoves[difficulty];
            return <div key={difficulty} className="flex items-center justify-between rounded-lg border bg-background px-3 py-2.5"><span className="font-medium">{BALL_SORT_LEVELS[difficulty].label} · {BALL_SORT_LEVELS[difficulty].tubes} tubes · {BALL_SORT_LEVELS[difficulty].colors} colors · same puzzle · {BALL_SORT_LEVELS[difficulty].mode === "baby" ? "Starter" : "Game Master"}</span><span className="font-mono text-sm font-bold text-pink-700 dark:text-pink-300">{bestTime != null ? format(bestTime) : "—"}{bestMove != null ? <span className="ml-2 text-xs font-semibold text-muted-foreground">{bestMove} moves</span> : null}</span></div>;
          })}
        </CardContent>
      </Card>

      {profileId && <AchievementsCard profileId={profileId} game="ball-sort" />}
    </div>
  );
}

function BallSortDailyCalendar({ profileId }: { profileId: number }) {
  const now = new Date();
  const utcYear = now.getUTCFullYear();
  const utcMonth = now.getUTCMonth();
  const [viewYear, setViewYear] = useState(utcYear);
  const [viewMonth, setViewMonth] = useState(utcMonth);
  const month = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
  const { data } = useQuery({
    queryKey: [`/api/ball-sort-daily-challenge/history/${profileId}`, month],
    queryFn: () => customFetch<{ month: string; completedDates: string[] }>(`/api/ball-sort-daily-challenge/history/${profileId}?month=${month}`),
    enabled: Boolean(profileId),
  });
  const completed = new Set(data?.completedDates ?? []);
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
  const startWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
  const today = now.toISOString().slice(0, 10);
  const previous = () => viewMonth === 0 ? (setViewYear((year) => year - 1), setViewMonth(11)) : setViewMonth((monthIndex) => monthIndex - 1);
  const next = () => viewMonth === 11 ? (setViewYear((year) => year + 1), setViewMonth(0)) : setViewMonth((monthIndex) => monthIndex + 1);
  const prevDisabled = viewYear < utcYear - 1 || (viewYear === utcYear - 1 && viewMonth <= utcMonth);
  const nextDisabled = viewYear === utcYear && viewMonth >= utcMonth;
  return <Card className="border-pink-200/60 shadow-sm dark:border-pink-800/40">
    <CardHeader className="pb-2"><div className="flex items-center justify-between gap-2"><CardTitle className="flex items-center gap-2 text-base"><BallSort className="h-4 w-4 text-pink-600" /> Daily Ball Sort</CardTitle><Link href="/ball-sort-challenge" className="text-right text-xs text-pink-600 underline underline-offset-2">Play today →</Link></div></CardHeader>
    <CardContent className="space-y-3"><div className="flex items-center justify-between"><button onClick={previous} disabled={prevDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button><p className="text-sm font-semibold">{MONTH_NAMES[viewMonth]} {viewYear}</p><button onClick={next} disabled={nextDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button></div>
      <div className="grid grid-cols-7 gap-1">{WEEKDAYS.map((day) => <div key={day} className="py-1 text-center text-[10px] font-semibold text-muted-foreground">{day}</div>)}{Array.from({ length: startWeekday }, (_, index) => <div key={`empty-${index}`} />)}{Array.from({ length: daysInMonth }, (_, index) => { const day = index + 1; const date = `${month}-${String(day).padStart(2, "0")}`; const done = completed.has(date); const isToday = date === today; const future = date > today; return <div key={day} title={done ? `Completed ${date}` : undefined} className={`aspect-square flex items-center justify-center rounded-full text-xs font-semibold ${done ? "bg-pink-500 text-white" : isToday ? "ring-2 ring-pink-400" : future ? "text-muted-foreground/40" : "text-muted-foreground"}`}>{done ? "⚽" : day}</div>; })}</div>
      <p className="text-center text-[11px] text-muted-foreground">{completed.size} day{completed.size !== 1 ? "s" : ""} completed this month</p>
    </CardContent>
  </Card>;
}

function NumberSumsStatsPanel({ profileId }: { profileId: number | null }) {
  const [history, setHistory] = useState(() => getNumberSumsHistory(profileId));
  useEffect(() => {
    const refresh = (event?: Event) => {
      const changedProfileId = (event as CustomEvent<number | null> | undefined)?.detail;
      if (changedProfileId === undefined || changedProfileId === (profileId ?? null)) setHistory(getNumberSumsHistory(profileId));
    };
    window.addEventListener(NUMBER_SUMS_STATS_UPDATED, refresh);
    return () => window.removeEventListener(NUMBER_SUMS_STATS_UPDATED, refresh);
  }, [profileId]);

  const stats = summarizeNumberSumsStats(history);
  const format = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const bestMoves = Object.values(stats.bestMoves).filter((v): v is number => v != null);
  const bestTimes = Object.values(stats.bestTimes).filter((v): v is number => v != null);
  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {profileId && <NumberSumsDailyCalendar profileId={profileId} />}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Card className="border-indigo-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-indigo-100 p-2.5 text-indigo-700"><NumberSums className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Puzzles solved</p><p className="text-2xl font-bold">{stats.totalGames}</p></CardContent></Card>
        <Card className="border-indigo-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Trophy className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Puzzles won</p><p className="text-2xl font-bold">{stats.wins}</p></CardContent></Card>
        <Card className="border-indigo-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-indigo-100 p-2.5 text-indigo-700"><TrendingUp className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Best score</p><p className="text-2xl font-bold">{stats.bestScore.toLocaleString()}</p></CardContent></Card>
        <Card className="border-indigo-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-indigo-100 p-2.5 text-indigo-700"><Check className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fewest taps</p><p className="text-2xl font-bold">{bestMoves.length ? Math.min(...bestMoves) : "—"}</p></CardContent></Card>
        <Card className="border-indigo-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-indigo-100 p-2.5 text-indigo-700"><Clock className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fastest win</p><p className="text-2xl font-bold">{bestTimes.length ? format(Math.min(...bestTimes)) : "—"}</p></CardContent></Card>
        <Card className="border-indigo-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Flame className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Day streak</p><p className="text-2xl font-bold">{stats.currentStreak}/{stats.bestStreak}</p></CardContent></Card>
      </div>

      <Card className="overflow-hidden border-indigo-200/60 dark:border-indigo-800/40">
        <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><Trophy className="h-4 w-4 text-indigo-600" />Best by level</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {(Object.keys(NUMBER_SUMS_LEVELS) as (keyof typeof NUMBER_SUMS_LEVELS)[]).map((difficulty) => {
            const bestTime = stats.bestTimes[difficulty];
            const bestMove = stats.bestMoves[difficulty];
            return <div key={difficulty} className="flex items-center justify-between rounded-lg border bg-background px-3 py-2.5"><span className="font-medium">{NUMBER_SUMS_LEVELS[difficulty].label} · {NUMBER_SUMS_LEVELS[difficulty].size}×{NUMBER_SUMS_LEVELS[difficulty].size} grid</span><span className="font-mono text-sm font-bold text-indigo-700 dark:text-indigo-300">{bestTime != null ? format(bestTime) : "—"}{bestMove != null ? <span className="ml-2 text-xs font-semibold text-muted-foreground">{bestMove} moves</span> : null}</span></div>;
          })}
        </CardContent>
      </Card>

      {profileId && <AchievementsCard profileId={profileId} game="number-sums" />}
    </div>
  );
}

function NumberSumsDailyCalendar({ profileId }: { profileId: number }) {
  const now = new Date();
  const utcYear = now.getUTCFullYear();
  const utcMonth = now.getUTCMonth();
  const [viewYear, setViewYear] = useState(utcYear);
  const [viewMonth, setViewMonth] = useState(utcMonth);
  const month = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
  const { data } = useQuery({
    queryKey: [`/api/number-sums-daily-challenge/history/${profileId}`, month],
    queryFn: () => customFetch<{ month: string; completedDates: string[] }>(`/api/number-sums-daily-challenge/history/${profileId}?month=${month}`),
    enabled: Boolean(profileId),
  });
  const completed = new Set(data?.completedDates ?? []);
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
  const startWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
  const today = now.toISOString().slice(0, 10);
  const previous = () => viewMonth === 0 ? (setViewYear((year) => year - 1), setViewMonth(11)) : setViewMonth((monthIndex) => monthIndex - 1);
  const next = () => viewMonth === 11 ? (setViewYear((year) => year + 1), setViewMonth(0)) : setViewMonth((monthIndex) => monthIndex + 1);
  const prevDisabled = viewYear < utcYear - 1 || (viewYear === utcYear - 1 && viewMonth <= utcMonth);
  const nextDisabled = viewYear === utcYear && viewMonth >= utcMonth;
  return <Card className="border-indigo-200/60 shadow-sm dark:border-indigo-800/40">
    <CardHeader className="pb-2"><div className="flex items-center justify-between gap-2"><CardTitle className="flex items-center gap-2 text-base"><NumberSums className="h-4 w-4 text-indigo-600" /> Daily Number Sums</CardTitle><Link href="/number-sums-challenge" className="text-right text-xs text-indigo-600 underline underline-offset-2">Play today →</Link></div></CardHeader>
    <CardContent className="space-y-3"><div className="flex items-center justify-between"><button onClick={previous} disabled={prevDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button><p className="text-sm font-semibold">{MONTH_NAMES[viewMonth]} {viewYear}</p><button onClick={next} disabled={nextDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button></div>
      <div className="grid grid-cols-7 gap-1">{WEEKDAYS.map((day) => <div key={day} className="py-1 text-center text-[10px] font-semibold text-muted-foreground">{day}</div>)}{Array.from({ length: startWeekday }, (_, index) => <div key={`empty-${index}`} />)}{Array.from({ length: daysInMonth }, (_, index) => { const day = index + 1; const date = `${month}-${String(day).padStart(2, "0")}`; const done = completed.has(date); const isToday = date === today; const future = date > today; return <div key={day} title={done ? `Completed ${date}` : undefined} className={`aspect-square flex items-center justify-center rounded-full text-xs font-semibold ${done ? "bg-indigo-500 text-white" : isToday ? "ring-2 ring-indigo-400" : future ? "text-muted-foreground/40" : "text-muted-foreground"}`}>{done ? "🔢" : day}</div>; })}</div>
      <p className="text-center text-[11px] text-muted-foreground">{completed.size} day{completed.size !== 1 ? "s" : ""} completed this month</p>
    </CardContent>
  </Card>;
}



function NonogramStatsPanel({ profileId }: { profileId: number | null }) {
  const [history, setHistory] = useState(() => getNonogramHistory(profileId));
  useEffect(() => {
    const refresh = (event?: Event) => {
      const changedProfileId = (event as CustomEvent<number | null> | undefined)?.detail;
      if (changedProfileId === undefined || changedProfileId === (profileId ?? null)) setHistory(getNonogramHistory(profileId));
    };
    window.addEventListener(NONOGRAM_STATS_UPDATED, refresh);
    return () => window.removeEventListener(NONOGRAM_STATS_UPDATED, refresh);
  }, [profileId]);

  const stats = summarizeNonogramStats(history);
  const format = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const bestMoves = Object.values(stats.bestMoves).filter((v): v is number => v != null);
  const bestTimes = Object.values(stats.bestTimes).filter((v): v is number => v != null);
  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {profileId && <NonogramDailyCalendar profileId={profileId} />}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Card className="border-teal-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-teal-100 p-2.5 text-teal-700"><Nonogram className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Puzzles solved</p><p className="text-2xl font-bold">{stats.totalGames}</p></CardContent></Card>
        <Card className="border-teal-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Trophy className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Puzzles won</p><p className="text-2xl font-bold">{stats.wins}</p></CardContent></Card>
        <Card className="border-teal-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-teal-100 p-2.5 text-teal-700"><TrendingUp className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Best score</p><p className="text-2xl font-bold">{stats.bestScore.toLocaleString()}</p></CardContent></Card>
        <Card className="border-teal-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-teal-100 p-2.5 text-teal-700"><Check className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fewest taps</p><p className="text-2xl font-bold">{bestMoves.length ? Math.min(...bestMoves) : "—"}</p></CardContent></Card>
        <Card className="border-teal-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-teal-100 p-2.5 text-teal-700"><Clock className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fastest win</p><p className="text-2xl font-bold">{bestTimes.length ? format(Math.min(...bestTimes)) : "—"}</p></CardContent></Card>
        <Card className="border-teal-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Flame className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Day streak</p><p className="text-2xl font-bold">{stats.currentStreak}/{stats.bestStreak}</p></CardContent></Card>
      </div>

      <Card className="overflow-hidden border-teal-200/60 dark:border-teal-800/40">
        <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><Trophy className="h-4 w-4 text-teal-600" />Best by level</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {(Object.keys(NONOGRAM_LEVELS) as (keyof typeof NONOGRAM_LEVELS)[]).map((difficulty) => {
            const bestTime = stats.bestTimes[difficulty];
            const bestMove = stats.bestMoves[difficulty];
            return <div key={difficulty} className="flex items-center justify-between rounded-lg border bg-background px-3 py-2.5"><span className="font-medium">{NONOGRAM_LEVELS[difficulty].label} · {NONOGRAM_LEVELS[difficulty].size}×{NONOGRAM_LEVELS[difficulty].size} grid</span><span className="font-mono text-sm font-bold text-teal-700 dark:text-teal-300">{bestTime != null ? format(bestTime) : "—"}{bestMove != null ? <span className="ml-2 text-xs font-semibold text-muted-foreground">{bestMove} moves</span> : null}</span></div>;
          })}
        </CardContent>
      </Card>

      {profileId && <AchievementsCard profileId={profileId} game="nonogram" />}
    </div>
  );
}

function FindNumberStatsPanel({ profileId }: { profileId: number | null }) {
  const [history, setHistory] = useState(() => getFindNumberHistory(profileId));
  useEffect(() => {
    const refresh = (event?: Event) => {
      const changedProfileId = (event as CustomEvent<number | null> | undefined)?.detail;
      if (changedProfileId === undefined || changedProfileId === (profileId ?? null)) setHistory(getFindNumberHistory(profileId));
    };
    window.addEventListener(FIND_NUMBER_STATS_UPDATED, refresh);
    return () => window.removeEventListener(FIND_NUMBER_STATS_UPDATED, refresh);
  }, [profileId]);

  const stats = summarizeFindNumberStats(history);
  const format = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const bestMoves = Object.values(stats.bestMoves).filter((v): v is number => v != null);
  const bestTimes = Object.values(stats.bestTimes).filter((v): v is number => v != null);
  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {profileId && <FindNumberDailyCalendar profileId={profileId} />}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Card className="border-purple-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-purple-100 p-2.5 text-purple-700"><FindNumber className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Boards cleared</p><p className="text-2xl font-bold">{stats.totalGames}</p></CardContent></Card>
        <Card className="border-purple-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Trophy className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Boards won</p><p className="text-2xl font-bold">{stats.wins}</p></CardContent></Card>
        <Card className="border-purple-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-purple-100 p-2.5 text-purple-700"><TrendingUp className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Best score</p><p className="text-2xl font-bold">{stats.bestScore.toLocaleString()}</p></CardContent></Card>
        <Card className="border-purple-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-purple-100 p-2.5 text-purple-700"><Check className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fewest taps</p><p className="text-2xl font-bold">{bestMoves.length ? Math.min(...bestMoves) : "—"}</p></CardContent></Card>
        <Card className="border-purple-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-purple-100 p-2.5 text-purple-700"><Clock className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fastest win</p><p className="text-2xl font-bold">{bestTimes.length ? format(Math.min(...bestTimes)) : "—"}</p></CardContent></Card>
        <Card className="border-purple-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Flame className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Day streak</p><p className="text-2xl font-bold">{stats.currentStreak}/{stats.bestStreak}</p></CardContent></Card>
      </div>

      <Card className="overflow-hidden border-purple-200/60 dark:border-purple-800/40">
        <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><Trophy className="h-4 w-4 text-purple-600" />Best by level</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {(Object.keys(FIND_NUMBER_LEVELS) as (keyof typeof FIND_NUMBER_LEVELS)[]).map((difficulty) => {
            const bestTime = stats.bestTimes[difficulty];
            const bestMove = stats.bestMoves[difficulty];
            return <div key={difficulty} className="flex items-center justify-between rounded-lg border bg-background px-3 py-2.5"><span className="font-medium">{FIND_NUMBER_LEVELS[difficulty].label} · {FIND_NUMBER_LEVELS[difficulty].size}×{FIND_NUMBER_LEVELS[difficulty].size} grid</span><span className="font-mono text-sm font-bold text-purple-700 dark:text-purple-300">{bestTime != null ? format(bestTime) : "—"}{bestMove != null ? <span className="ml-2 text-xs font-semibold text-muted-foreground">{bestMove} moves</span> : null}</span></div>;
          })}
        </CardContent>
      </Card>

      {profileId && <AchievementsCard profileId={profileId} game="nonogram" />}
    </div>
  );
}

function NonogramDailyCalendar({ profileId }: { profileId: number }) {
  const now = new Date();
  const utcYear = now.getUTCFullYear();
  const utcMonth = now.getUTCMonth();
  const [viewYear, setViewYear] = useState(utcYear);
  const [viewMonth, setViewMonth] = useState(utcMonth);
  const month = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
  const { data } = useQuery({
    queryKey: [`/api/nonogram-daily-challenge/history/${profileId}`, month],
    queryFn: () => customFetch<{ month: string; completedDates: string[] }>(`/api/nonogram-daily-challenge/history/${profileId}?month=${month}`),
    enabled: Boolean(profileId),
  });
  const completed = new Set(data?.completedDates ?? []);
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
  const startWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
  const today = now.toISOString().slice(0, 10);
  const previous = () => viewMonth === 0 ? (setViewYear((year) => year - 1), setViewMonth(11)) : setViewMonth((monthIndex) => monthIndex - 1);
  const next = () => viewMonth === 11 ? (setViewYear((year) => year + 1), setViewMonth(0)) : setViewMonth((monthIndex) => monthIndex + 1);
  const prevDisabled = viewYear < utcYear - 1 || (viewYear === utcYear - 1 && viewMonth <= utcMonth);
  const nextDisabled = viewYear === utcYear && viewMonth >= utcMonth;
  return <Card className="border-teal-200/60 shadow-sm dark:border-teal-800/40">
    <CardHeader className="pb-2"><div className="flex items-center justify-between gap-2"><CardTitle className="flex items-center gap-2 text-base"><Nonogram className="h-4 w-4 text-teal-600" /> Daily Nonogram</CardTitle><Link href="/nonogram-challenge" className="text-right text-xs text-teal-600 underline underline-offset-2">Play today →</Link></div></CardHeader>
    <CardContent className="space-y-3"><div className="flex items-center justify-between"><button onClick={previous} disabled={prevDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button><p className="text-sm font-semibold">{MONTH_NAMES[viewMonth]} {viewYear}</p><button onClick={next} disabled={nextDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button></div>
      <div className="grid grid-cols-7 gap-1">{WEEKDAYS.map((day) => <div key={day} className="py-1 text-center text-[10px] font-semibold text-muted-foreground">{day}</div>)}{Array.from({ length: startWeekday }, (_, index) => <div key={`empty-${index}`} />)}{Array.from({ length: daysInMonth }, (_, index) => { const day = index + 1; const date = `${month}-${String(day).padStart(2, "0")}`; const done = completed.has(date); const isToday = date === today; const future = date > today; return <div key={day} title={done ? `Completed ${date}` : undefined} className={`aspect-square flex items-center justify-center rounded-full text-xs font-semibold ${done ? "bg-teal-500 text-white" : isToday ? "ring-2 ring-teal-400" : future ? "text-muted-foreground/40" : "text-muted-foreground"}`}>{done ? "🧩" : day}</div>; })}</div>
      <p className="text-center text-[11px] text-muted-foreground">{completed.size} day{completed.size !== 1 ? "s" : ""} completed this month</p>
    </CardContent>
  </Card>;
}
function FindNumberDailyCalendar({ profileId }: { profileId: number }) {
  const now = new Date();
  const utcYear = now.getUTCFullYear();
  const utcMonth = now.getUTCMonth();
  const [viewYear, setViewYear] = useState(utcYear);
  const [viewMonth, setViewMonth] = useState(utcMonth);
  const month = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
  const { data } = useQuery({
    queryKey: [`/api/find-number-daily-challenge/history/${profileId}`, month],
    queryFn: () => customFetch<{ month: string; completedDates: string[] }>(`/api/find-number-daily-challenge/history/${profileId}?month=${month}`),
    enabled: Boolean(profileId),
  });
  const completed = new Set(data?.completedDates ?? []);
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
  const startWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
  const today = now.toISOString().slice(0, 10);
  const previous = () => viewMonth === 0 ? (setViewYear((year) => year - 1), setViewMonth(11)) : setViewMonth((monthIndex) => monthIndex - 1);
  const next = () => viewMonth === 11 ? (setViewYear((year) => year + 1), setViewMonth(0)) : setViewMonth((monthIndex) => monthIndex + 1);
  const prevDisabled = viewYear < utcYear - 1 || (viewYear === utcYear - 1 && viewMonth <= utcMonth);
  const nextDisabled = viewYear === utcYear && viewMonth >= utcMonth;
  return <Card className="border-purple-200/60 shadow-sm dark:border-purple-800/40">
    <CardHeader className="pb-2"><div className="flex items-center justify-between gap-2"><CardTitle className="flex items-center gap-2 text-base"><FindNumber className="h-4 w-4 text-purple-600" /> Daily Find the Number</CardTitle><Link href="/find-number-challenge" className="text-right text-xs text-purple-600 underline underline-offset-2">Play today →</Link></div></CardHeader>
    <CardContent className="space-y-3"><div className="flex items-center justify-between"><button onClick={previous} disabled={prevDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button><p className="text-sm font-semibold">{MONTH_NAMES[viewMonth]} {viewYear}</p><button onClick={next} disabled={nextDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button></div>
      <div className="grid grid-cols-7 gap-1">{WEEKDAYS.map((day) => <div key={day} className="py-1 text-center text-[10px] font-semibold text-muted-foreground">{day}</div>)}{Array.from({ length: startWeekday }, (_, index) => <div key={`empty-${index}`} />)}{Array.from({ length: daysInMonth }, (_, index) => { const day = index + 1; const date = `${month}-${String(day).padStart(2, "0")}`; const done = completed.has(date); const isToday = date === today; const future = date > today; return <div key={day} title={done ? `Completed ${date}` : undefined} className={`aspect-square flex items-center justify-center rounded-full text-xs font-semibold ${done ? "bg-purple-500 text-white" : isToday ? "ring-2 ring-purple-400" : future ? "text-muted-foreground/40" : "text-muted-foreground"}`}>{done ? "🔢" : day}</div>; })}</div>
      <p className="text-center text-[11px] text-muted-foreground">{completed.size} day{completed.size !== 1 ? "s" : ""} completed this month</p>
    </CardContent>
  </Card>;
}



function SolitaireStatsPanel({ profileId }: { profileId: number | null }) {
  const [history, setHistory] = useState(() => getSolitaireHistory(profileId));
  useEffect(() => {
    const refresh = (event?: Event) => {
      const changedProfileId = (event as CustomEvent<number | null> | undefined)?.detail;
      if (changedProfileId === undefined || changedProfileId === (profileId ?? null)) setHistory(getSolitaireHistory(profileId));
    };
    window.addEventListener(SOLITAIRE_STATS_UPDATED, refresh);
    return () => window.removeEventListener(SOLITAIRE_STATS_UPDATED, refresh);
  }, [profileId]);

  const stats = summarizeSolitaireStats(history);
  const format = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const bestMoves = Object.values(stats.bestMoves).filter((v): v is number => v != null);
  const bestTimes = Object.values(stats.bestTimes).filter((v): v is number => v != null);
  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {profileId && <SolitaireDailyCalendar profileId={profileId} />}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Card className="border-rose-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-rose-100 p-2.5 text-rose-700"><Solitaire className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Games played</p><p className="text-2xl font-bold">{stats.totalGames}</p></CardContent></Card>
        <Card className="border-rose-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Trophy className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Games won</p><p className="text-2xl font-bold">{stats.wins}</p></CardContent></Card>
        <Card className="border-rose-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-rose-100 p-2.5 text-rose-700"><TrendingUp className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Best score</p><p className="text-2xl font-bold">{stats.bestScore.toLocaleString()}</p></CardContent></Card>
        <Card className="border-rose-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-rose-100 p-2.5 text-rose-700"><Check className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fewest moves</p><p className="text-2xl font-bold">{bestMoves.length ? Math.min(...bestMoves) : "—"}</p></CardContent></Card>
        <Card className="border-rose-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-rose-100 p-2.5 text-rose-700"><Clock className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fastest win</p><p className="text-2xl font-bold">{bestTimes.length ? format(Math.min(...bestTimes)) : "—"}</p></CardContent></Card>
        <Card className="border-rose-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Flame className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Day streak</p><p className="text-2xl font-bold">{stats.currentStreak}/{stats.bestStreak}</p></CardContent></Card>
      </div>

      <Card className="overflow-hidden border-rose-200/60 dark:border-rose-800/40">
        <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><Trophy className="h-4 w-4 text-rose-600" />Best by level</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {(Object.keys(SOLITAIRE_LEVELS) as (keyof typeof SOLITAIRE_LEVELS)[]).map((difficulty) => {
            const bestTime = stats.bestTimes[difficulty];
            const bestMove = stats.bestMoves[difficulty];
            return <div key={difficulty} className="flex items-center justify-between rounded-lg border bg-background px-3 py-2.5"><span className="font-medium">{SOLITAIRE_LEVELS[difficulty].label} · Draw {SOLITAIRE_LEVELS[difficulty].drawCount}{SOLITAIRE_LEVELS[difficulty].maxRedeals === -1 ? " · Unlimited redeals" : ` · ${SOLITAIRE_LEVELS[difficulty].maxRedeals} redeals`}</span><span className="font-mono text-sm font-bold text-rose-700 dark:text-rose-300">{bestTime != null ? format(bestTime) : "—"}{bestMove != null ? <span className="ml-2 text-xs font-semibold text-muted-foreground">{bestMove} moves</span> : null}</span></div>;
          })}
        </CardContent>
      </Card>

      {profileId && <AchievementsCard profileId={profileId} game="solitaire" />}
    </div>
  );
}

function SolitaireDailyCalendar({ profileId }: { profileId: number }) {
  const now = new Date();
  const utcYear = now.getUTCFullYear();
  const utcMonth = now.getUTCMonth();
  const [viewYear, setViewYear] = useState(utcYear);
  const [viewMonth, setViewMonth] = useState(utcMonth);
  const month = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
  const { data } = useQuery({
    queryKey: [`/api/solitaire-daily-challenge/history/${profileId}`, month],
    queryFn: () => customFetch<{ month: string; completedDates: string[] }>(`/api/solitaire-daily-challenge/history/${profileId}?month=${month}`),
    enabled: Boolean(profileId),
  });
  const completed = new Set(data?.completedDates ?? []);
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
  const startWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
  const today = now.toISOString().slice(0, 10);
  const previous = () => viewMonth === 0 ? (setViewYear((year) => year - 1), setViewMonth(11)) : setViewMonth((monthIndex) => monthIndex - 1);
  const next = () => viewMonth === 11 ? (setViewYear((year) => year + 1), setViewMonth(0)) : setViewMonth((monthIndex) => monthIndex + 1);
  const prevDisabled = viewYear < utcYear - 1 || (viewYear === utcYear - 1 && viewMonth <= utcMonth);
  const nextDisabled = viewYear === utcYear && viewMonth >= utcMonth;
  return <Card className="border-rose-200/60 shadow-sm dark:border-rose-800/40">
    <CardHeader className="pb-2"><div className="flex items-center justify-between gap-2"><CardTitle className="flex items-center gap-2 text-base"><Solitaire className="h-4 w-4 text-rose-600" /> Daily Solitaire</CardTitle><Link href="/solitaire-challenge" className="text-right text-xs text-rose-600 underline underline-offset-2">Play today →</Link></div></CardHeader>
    <CardContent className="space-y-3"><div className="flex items-center justify-between"><button onClick={previous} disabled={prevDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button><p className="text-sm font-semibold">{MONTH_NAMES[viewMonth]} {viewYear}</p><button onClick={next} disabled={nextDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button></div>
      <div className="grid grid-cols-7 gap-1">{WEEKDAYS.map((day) => <div key={day} className="py-1 text-center text-[10px] font-semibold text-muted-foreground">{day}</div>)}{Array.from({ length: startWeekday }, (_, index) => <div key={`empty-${index}`} />)}{Array.from({ length: daysInMonth }, (_, index) => { const day = index + 1; const date = `${month}-${String(day).padStart(2, "0")}`; const done = completed.has(date); const isToday = date === today; const future = date > today; return <div key={day} title={done ? `Completed ${date}` : undefined} className={`aspect-square flex items-center justify-center rounded-full text-xs font-semibold ${done ? "bg-rose-500 text-white" : isToday ? "ring-2 ring-rose-400" : future ? "text-muted-foreground/40" : "text-muted-foreground"}`}>{done ? "🃏" : day}</div>; })}</div>
      <p className="text-center text-[11px] text-muted-foreground">{completed.size} day{completed.size !== 1 ? "s" : ""} completed this month</p>
    </CardContent>
  </Card>;
}

function SpiderStatsPanel({ profileId }: { profileId: number | null }) {
  const [history, setHistory] = useState(() => getSpiderHistory(profileId));
  useEffect(() => {
    const refresh = (event?: Event) => {
      const changedProfileId = (event as CustomEvent<number | null> | undefined)?.detail;
      if (changedProfileId === undefined || changedProfileId === (profileId ?? null)) setHistory(getSpiderHistory(profileId));
    };
    window.addEventListener(SPIDER_STATS_UPDATED, refresh);
    return () => window.removeEventListener(SPIDER_STATS_UPDATED, refresh);
  }, [profileId]);

  const stats = summarizeSpiderStats(history);
  const format = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const bestMoves = Object.values(stats.bestMoves).filter((v): v is number => v != null);
  const bestTimes = Object.values(stats.bestTimes).filter((v): v is number => v != null);
  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {profileId && <SpiderDailyCalendar profileId={profileId} />}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Card className="border-violet-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-violet-100 p-2.5 text-violet-700"><Spider className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Games played</p><p className="text-2xl font-bold">{stats.totalGames}</p></CardContent></Card>
        <Card className="border-violet-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Trophy className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Games won</p><p className="text-2xl font-bold">{stats.wins}</p></CardContent></Card>
        <Card className="border-violet-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-violet-100 p-2.5 text-violet-700"><TrendingUp className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Best score</p><p className="text-2xl font-bold">{stats.bestScore.toLocaleString()}</p></CardContent></Card>
        <Card className="border-violet-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-violet-100 p-2.5 text-violet-700"><Check className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fewest moves</p><p className="text-2xl font-bold">{bestMoves.length ? Math.min(...bestMoves) : "—"}</p></CardContent></Card>
        <Card className="border-violet-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-violet-100 p-2.5 text-violet-700"><Clock className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fastest win</p><p className="text-2xl font-bold">{bestTimes.length ? format(Math.min(...bestTimes)) : "—"}</p></CardContent></Card>
        <Card className="border-violet-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Flame className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Day streak</p><p className="text-2xl font-bold">{stats.currentStreak}/{stats.bestStreak}</p></CardContent></Card>
      </div>

      <Card className="overflow-hidden border-violet-200/60 dark:border-violet-800/40">
        <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><Trophy className="h-4 w-4 text-violet-600" />Best by level</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {(Object.keys(SPIDER_LEVELS) as (keyof typeof SPIDER_LEVELS)[]).map((difficulty) => {
            const bestTime = stats.bestTimes[difficulty];
            const bestMove = stats.bestMoves[difficulty];
            return <div key={difficulty} className="flex items-center justify-between rounded-lg border bg-background px-3 py-2.5"><span className="font-medium">{SPIDER_LEVELS[difficulty].label} · {SPIDER_LEVELS[difficulty].suitCount} suit{SPIDER_LEVELS[difficulty].suitCount === 1 ? "" : "s"} · {SPIDER_LEVELS[difficulty].stockDeals} stock deals</span><span className="font-mono text-sm font-bold text-violet-700 dark:text-violet-300">{bestTime != null ? format(bestTime) : "—"}{bestMove != null ? <span className="ml-2 text-xs font-semibold text-muted-foreground">{bestMove} moves</span> : null}</span></div>;
          })}
        </CardContent>
      </Card>

      {profileId && <AchievementsCard profileId={profileId} game="spider" />}
    </div>
  );
}

function SpiderDailyCalendar({ profileId }: { profileId: number }) {
  const now = new Date();
  const utcYear = now.getUTCFullYear();
  const utcMonth = now.getUTCMonth();
  const [viewYear, setViewYear] = useState(utcYear);
  const [viewMonth, setViewMonth] = useState(utcMonth);
  const month = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
  const { data } = useQuery({
    queryKey: [`/api/spider-daily-challenge/history/${profileId}`, month],
    queryFn: () => customFetch<{ month: string; completedDates: string[] }>(`/api/spider-daily-challenge/history/${profileId}?month=${month}`),
    enabled: Boolean(profileId),
  });
  const completed = new Set(data?.completedDates ?? []);
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
  const startWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
  const today = now.toISOString().slice(0, 10);
  const previous = () => viewMonth === 0 ? (setViewYear((year) => year - 1), setViewMonth(11)) : setViewMonth((monthIndex) => monthIndex - 1);
  const next = () => viewMonth === 11 ? (setViewYear((year) => year + 1), setViewMonth(0)) : setViewMonth((monthIndex) => monthIndex + 1);
  const prevDisabled = viewYear < utcYear - 1 || (viewYear === utcYear - 1 && viewMonth <= utcMonth);
  const nextDisabled = viewYear === utcYear && viewMonth >= utcMonth;
  return <Card className="border-violet-200/60 shadow-sm dark:border-violet-800/40">
    <CardHeader className="pb-2"><div className="flex items-center justify-between gap-2"><CardTitle className="flex items-center gap-2 text-base"><Spider className="h-4 w-4 text-violet-600" /> Daily Spider Solitaire</CardTitle><Link href="/spider-challenge" className="text-right text-xs text-violet-600 underline underline-offset-2">Play today →</Link></div></CardHeader>
    <CardContent className="space-y-3"><div className="flex items-center justify-between"><button onClick={previous} disabled={prevDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button><p className="text-sm font-semibold">{MONTH_NAMES[viewMonth]} {viewYear}</p><button onClick={next} disabled={nextDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button></div>
      <div className="grid grid-cols-7 gap-1">{WEEKDAYS.map((day) => <div key={day} className="py-1 text-center text-[10px] font-semibold text-muted-foreground">{day}</div>)}{Array.from({ length: startWeekday }, (_, index) => <div key={`empty-${index}`} />)}{Array.from({ length: daysInMonth }, (_, index) => { const day = index + 1; const date = `${month}-${String(day).padStart(2, "0")}`; const done = completed.has(date); const isToday = date === today; const future = date > today; return <div key={day} title={done ? `Completed ${date}` : undefined} className={`aspect-square flex items-center justify-center rounded-full text-xs font-semibold ${done ? "bg-violet-500 text-white" : isToday ? "ring-2 ring-violet-400" : future ? "text-muted-foreground/40" : "text-muted-foreground"}`}>{done ? "🕷️" : day}</div>; })}</div>
      <p className="text-center text-[11px] text-muted-foreground">{completed.size} day{completed.size !== 1 ? "s" : ""} completed this month</p>
    </CardContent>
  </Card>;
}

function FreecellStatsPanel({ profileId }: { profileId: number | null }) {
  const [history, setHistory] = useState(() => getFreecellHistory(profileId));
  useEffect(() => {
    const refresh = (event?: Event) => {
      const changedProfileId = (event as CustomEvent<number | null> | undefined)?.detail;
      if (changedProfileId === undefined || changedProfileId === (profileId ?? null)) setHistory(getFreecellHistory(profileId));
    };
    window.addEventListener(FREECELL_STATS_UPDATED, refresh);
    return () => window.removeEventListener(FREECELL_STATS_UPDATED, refresh);
  }, [profileId]);

  const stats = summarizeFreecellStats(history);
  const format = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const bestMoves = Object.values(stats.bestMoves).filter((v): v is number => v != null);
  const bestTimes = Object.values(stats.bestTimes).filter((v): v is number => v != null);
  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {profileId && <FreecellDailyCalendar profileId={profileId} />}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Card className="border-blue-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-blue-100 p-2.5 text-blue-700"><Freecell className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Games played</p><p className="text-2xl font-bold">{stats.totalGames}</p></CardContent></Card>
        <Card className="border-blue-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Trophy className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Games won</p><p className="text-2xl font-bold">{stats.wins}</p></CardContent></Card>
        <Card className="border-blue-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-blue-100 p-2.5 text-blue-700"><TrendingUp className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Best score</p><p className="text-2xl font-bold">{stats.bestScore.toLocaleString()}</p></CardContent></Card>
        <Card className="border-blue-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-blue-100 p-2.5 text-blue-700"><Check className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fewest moves</p><p className="text-2xl font-bold">{bestMoves.length ? Math.min(...bestMoves) : "—"}</p></CardContent></Card>
        <Card className="border-blue-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-blue-100 p-2.5 text-blue-700"><Clock className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fastest win</p><p className="text-2xl font-bold">{bestTimes.length ? format(Math.min(...bestTimes)) : "—"}</p></CardContent></Card>
        <Card className="border-blue-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Flame className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Day streak</p><p className="text-2xl font-bold">{stats.currentStreak}/{stats.bestStreak}</p></CardContent></Card>
      </div>

      <Card className="overflow-hidden border-blue-200/60 dark:border-blue-800/40">
        <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><Trophy className="h-4 w-4 text-blue-600" />Best by level</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {(Object.keys(FREECELL_LEVELS) as (keyof typeof FREECELL_LEVELS)[]).map((difficulty) => {
            const bestTime = stats.bestTimes[difficulty];
            const bestMove = stats.bestMoves[difficulty];
            return <div key={difficulty} className="flex items-center justify-between rounded-lg border bg-background px-3 py-2.5"><span className="font-medium">{FREECELL_LEVELS[difficulty].label} · {FREECELL_LEVELS[difficulty].freeCells} free cells</span><span className="font-mono text-sm font-bold text-blue-700 dark:text-violet-300">{bestTime != null ? format(bestTime) : "—"}{bestMove != null ? <span className="ml-2 text-xs font-semibold text-muted-foreground">{bestMove} moves</span> : null}</span></div>;
          })}
        </CardContent>
      </Card>

      {profileId && <AchievementsCard profileId={profileId} game="freecell" />}
    </div>
  );
}

function FreecellDailyCalendar({ profileId }: { profileId: number }) {
  const now = new Date();
  const utcYear = now.getUTCFullYear();
  const utcMonth = now.getUTCMonth();
  const [viewYear, setViewYear] = useState(utcYear);
  const [viewMonth, setViewMonth] = useState(utcMonth);
  const month = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
  const { data } = useQuery({
    queryKey: [`/api/freecell-daily-challenge/history/${profileId}`, month],
    queryFn: () => customFetch<{ month: string; completedDates: string[] }>(`/api/freecell-daily-challenge/history/${profileId}?month=${month}`),
    enabled: Boolean(profileId),
  });
  const completed = new Set(data?.completedDates ?? []);
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
  const startWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
  const today = now.toISOString().slice(0, 10);
  const previous = () => viewMonth === 0 ? (setViewYear((year) => year - 1), setViewMonth(11)) : setViewMonth((monthIndex) => monthIndex - 1);
  const next = () => viewMonth === 11 ? (setViewYear((year) => year + 1), setViewMonth(0)) : setViewMonth((monthIndex) => monthIndex + 1);
  const prevDisabled = viewYear < utcYear - 1 || (viewYear === utcYear - 1 && viewMonth <= utcMonth);
  const nextDisabled = viewYear === utcYear && viewMonth >= utcMonth;
  return <Card className="border-violet-200/60 shadow-sm dark:border-violet-800/40">
    <CardHeader className="pb-2"><div className="flex items-center justify-between gap-2"><CardTitle className="flex items-center gap-2 text-base"><Freecell className="h-4 w-4 text-blue-600" /> Daily FreeCell Solitaire</CardTitle><Link href="/freecell-challenge" className="text-right text-xs text-blue-600 underline underline-offset-2">Play today →</Link></div></CardHeader>
    <CardContent className="space-y-3"><div className="flex items-center justify-between"><button onClick={previous} disabled={prevDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button><p className="text-sm font-semibold">{MONTH_NAMES[viewMonth]} {viewYear}</p><button onClick={next} disabled={nextDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button></div>
      <div className="grid grid-cols-7 gap-1">{WEEKDAYS.map((day) => <div key={day} className="py-1 text-center text-[10px] font-semibold text-muted-foreground">{day}</div>)}{Array.from({ length: startWeekday }, (_, index) => <div key={`empty-${index}`} />)}{Array.from({ length: daysInMonth }, (_, index) => { const day = index + 1; const date = `${month}-${String(day).padStart(2, "0")}`; const done = completed.has(date); const isToday = date === today; const future = date > today; return <div key={day} title={done ? `Completed ${date}` : undefined} className={`aspect-square flex items-center justify-center rounded-full text-xs font-semibold ${done ? "bg-blue-500 text-white" : isToday ? "ring-2 ring-blue-400" : future ? "text-muted-foreground/40" : "text-muted-foreground"}`}>{done ? "🃏" : day}</div>; })}</div>
      <p className="text-center text-[11px] text-muted-foreground">{completed.size} day{completed.size !== 1 ? "s" : ""} completed this month</p>
    </CardContent>
  </Card>;
}

function PyramidStatsPanel({ profileId }: { profileId: number | null }) {
  const [history, setHistory] = useState(() => getPyramidHistory(profileId));
  useEffect(() => {
    const refresh = (event?: Event) => {
      const changedProfileId = (event as CustomEvent<number | null> | undefined)?.detail;
      if (changedProfileId === undefined || changedProfileId === (profileId ?? null)) setHistory(getPyramidHistory(profileId));
    };
    window.addEventListener(PYRAMID_STATS_UPDATED, refresh);
    return () => window.removeEventListener(PYRAMID_STATS_UPDATED, refresh);
  }, [profileId]);

  const stats = summarizePyramidStats(history);
  const format = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const bestMoves = Object.values(stats.bestMoves).filter((v): v is number => v != null);
  const bestTimes = Object.values(stats.bestTimes).filter((v): v is number => v != null);
  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {profileId && <PyramidDailyCalendar profileId={profileId} />}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Card className="border-amber-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Pyramid className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Games played</p><p className="text-2xl font-bold">{stats.totalGames}</p></CardContent></Card>
        <Card className="border-amber-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Trophy className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Games won</p><p className="text-2xl font-bold">{stats.wins}</p></CardContent></Card>
        <Card className="border-amber-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><TrendingUp className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Best score</p><p className="text-2xl font-bold">{stats.bestScore.toLocaleString()}</p></CardContent></Card>
        <Card className="border-amber-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Check className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fewest moves</p><p className="text-2xl font-bold">{bestMoves.length ? Math.min(...bestMoves) : "—"}</p></CardContent></Card>
        <Card className="border-amber-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Clock className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fastest win</p><p className="text-2xl font-bold">{bestTimes.length ? format(Math.min(...bestTimes)) : "—"}</p></CardContent></Card>
        <Card className="border-amber-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Flame className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Day streak</p><p className="text-2xl font-bold">{stats.currentStreak}/{stats.bestStreak}</p></CardContent></Card>
      </div>

      <Card className="overflow-hidden border-amber-200/60 dark:border-amber-800/40">
        <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><Trophy className="h-4 w-4 text-amber-600" />Best by level</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {(Object.keys(PYRAMID_LEVELS) as (keyof typeof PYRAMID_LEVELS)[]).map((difficulty) => {
            const bestTime = stats.bestTimes[difficulty];
            const bestMove = stats.bestMoves[difficulty];
            return <div key={difficulty} className="flex items-center justify-between rounded-lg border bg-background px-3 py-2.5"><span className="font-medium">{PYRAMID_LEVELS[difficulty].label} · {PYRAMID_LEVELS[difficulty].maxPasses === -1 ? "Unlimited passes" : `${PYRAMID_LEVELS[difficulty].maxPasses} pass${PYRAMID_LEVELS[difficulty].maxPasses === 1 ? "" : "es"}`}</span><span className="font-mono text-sm font-bold text-amber-700 dark:text-amber-300">{bestTime != null ? format(bestTime) : "—"}{bestMove != null ? <span className="ml-2 text-xs font-semibold text-muted-foreground">{bestMove} moves</span> : null}</span></div>;
          })}
        </CardContent>
      </Card>

      {profileId && <AchievementsCard profileId={profileId} game="pyramid" />}
    </div>
  );
}

function PyramidDailyCalendar({ profileId }: { profileId: number }) {
  const now = new Date();
  const utcYear = now.getUTCFullYear();
  const utcMonth = now.getUTCMonth();
  const [viewYear, setViewYear] = useState(utcYear);
  const [viewMonth, setViewMonth] = useState(utcMonth);
  const month = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
  const { data } = useQuery({
    queryKey: [`/api/pyramid-daily-challenge/history/${profileId}`, month],
    queryFn: () => customFetch<{ month: string; completedDates: string[] }>(`/api/pyramid-daily-challenge/history/${profileId}?month=${month}`),
    enabled: Boolean(profileId),
  });
  const completed = new Set(data?.completedDates ?? []);
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
  const startWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
  const today = now.toISOString().slice(0, 10);
  const previous = () => viewMonth === 0 ? (setViewYear((year) => year - 1), setViewMonth(11)) : setViewMonth((monthIndex) => monthIndex - 1);
  const next = () => viewMonth === 11 ? (setViewYear((year) => year + 1), setViewMonth(0)) : setViewMonth((monthIndex) => monthIndex + 1);
  const prevDisabled = viewYear < utcYear - 1 || (viewYear === utcYear - 1 && viewMonth <= utcMonth);
  const nextDisabled = viewYear === utcYear && viewMonth >= utcMonth;
  return <Card className="border-amber-200/60 shadow-sm dark:border-amber-800/40">
    <CardHeader className="pb-2"><div className="flex items-center justify-between gap-2"><CardTitle className="flex items-center gap-2 text-base"><Pyramid className="h-4 w-4 text-amber-600" /> Daily FreeCell Solitaire</CardTitle><Link href="/pyramid-challenge" className="text-right text-xs text-amber-600 underline underline-offset-2">Play today →</Link></div></CardHeader>
    <CardContent className="space-y-3"><div className="flex items-center justify-between"><button onClick={previous} disabled={prevDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button><p className="text-sm font-semibold">{MONTH_NAMES[viewMonth]} {viewYear}</p><button onClick={next} disabled={nextDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button></div>
      <div className="grid grid-cols-7 gap-1">{WEEKDAYS.map((day) => <div key={day} className="py-1 text-center text-[10px] font-semibold text-muted-foreground">{day}</div>)}{Array.from({ length: startWeekday }, (_, index) => <div key={`empty-${index}`} />)}{Array.from({ length: daysInMonth }, (_, index) => { const day = index + 1; const date = `${month}-${String(day).padStart(2, "0")}`; const done = completed.has(date); const isToday = date === today; const future = date > today; return <div key={day} title={done ? `Completed ${date}` : undefined} className={`aspect-square flex items-center justify-center rounded-full text-xs font-semibold ${done ? "bg-amber-500 text-white" : isToday ? "ring-2 ring-amber-400" : future ? "text-muted-foreground/40" : "text-muted-foreground"}`}>{done ? "🔺" : day}</div>; })}</div>
      <p className="text-center text-[11px] text-muted-foreground">{completed.size} day{completed.size !== 1 ? "s" : ""} completed this month</p>
    </CardContent>
  </Card>;
}

function TripeaksStatsPanel({ profileId }: { profileId: number | null }) {
  const [history, setHistory] = useState(() => getTripeaksHistory(profileId));
  useEffect(() => {
    const refresh = (event?: Event) => {
      const changedProfileId = (event as CustomEvent<number | null> | undefined)?.detail;
      if (changedProfileId === undefined || changedProfileId === (profileId ?? null)) setHistory(getTripeaksHistory(profileId));
    };
    window.addEventListener(TRIPEAKS_STATS_UPDATED, refresh);
    return () => window.removeEventListener(TRIPEAKS_STATS_UPDATED, refresh);
  }, [profileId]);

  const stats = summarizeTripeaksStats(history);
  const format = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const bestMoves = Object.values(stats.bestMoves).filter((v): v is number => v != null);
  const bestTimes = Object.values(stats.bestTimes).filter((v): v is number => v != null);
  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {profileId && <TripeaksDailyCalendar profileId={profileId} />}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Card className="border-emerald-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-emerald-100 p-2.5 text-emerald-700"><Tripeaks className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Games played</p><p className="text-2xl font-bold">{stats.totalGames}</p></CardContent></Card>
        <Card className="border-emerald-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-emerald-100 p-2.5 text-emerald-700"><Trophy className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Games won</p><p className="text-2xl font-bold">{stats.wins}</p></CardContent></Card>
        <Card className="border-emerald-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-emerald-100 p-2.5 text-emerald-700"><TrendingUp className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Best score</p><p className="text-2xl font-bold">{stats.bestScore.toLocaleString()}</p></CardContent></Card>
        <Card className="border-emerald-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-emerald-100 p-2.5 text-emerald-700"><Check className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fewest moves</p><p className="text-2xl font-bold">{bestMoves.length ? Math.min(...bestMoves) : "—"}</p></CardContent></Card>
        <Card className="border-emerald-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-emerald-100 p-2.5 text-emerald-700"><Clock className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fastest win</p><p className="text-2xl font-bold">{bestTimes.length ? format(Math.min(...bestTimes)) : "—"}</p></CardContent></Card>
        <Card className="border-emerald-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-emerald-100 p-2.5 text-emerald-700"><Flame className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Day streak</p><p className="text-2xl font-bold">{stats.currentStreak}/{stats.bestStreak}</p></CardContent></Card>
      </div>

      <Card className="overflow-hidden border-emerald-200/60 dark:border-emerald-800/40">
        <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><Trophy className="h-4 w-4 text-emerald-600" />Best by level</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {(Object.keys(TRIPEAKS_LEVELS) as (keyof typeof TRIPEAKS_LEVELS)[]).map((difficulty) => {
            const bestTime = stats.bestTimes[difficulty];
            const bestMove = stats.bestMoves[difficulty];
            return <div key={difficulty} className="flex items-center justify-between rounded-lg border bg-background px-3 py-2.5"><span className="font-medium">{TRIPEAKS_LEVELS[difficulty].label} · {TRIPEAKS_LEVELS[difficulty].maxPasses === -1 ? "Unlimited passes" : `${TRIPEAKS_LEVELS[difficulty].maxPasses} pass${TRIPEAKS_LEVELS[difficulty].maxPasses === 1 ? "" : "es"}`}</span><span className="font-mono text-sm font-bold text-emerald-700 dark:text-emerald-300">{bestTime != null ? format(bestTime) : "—"}{bestMove != null ? <span className="ml-2 text-xs font-semibold text-muted-foreground">{bestMove} moves</span> : null}</span></div>;
          })}
        </CardContent>
      </Card>

      {profileId && <AchievementsCard profileId={profileId} game="tripeaks" />}
    </div>
  );
}

function TripeaksDailyCalendar({ profileId }: { profileId: number }) {
  const now = new Date();
  const utcYear = now.getUTCFullYear();
  const utcMonth = now.getUTCMonth();
  const [viewYear, setViewYear] = useState(utcYear);
  const [viewMonth, setViewMonth] = useState(utcMonth);
  const month = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
  const { data } = useQuery({
    queryKey: [`/api/tripeaks-daily-challenge/history/${profileId}`, month],
    queryFn: () => customFetch<{ month: string; completedDates: string[] }>(`/api/tripeaks-daily-challenge/history/${profileId}?month=${month}`),
    enabled: Boolean(profileId),
  });
  const completed = new Set(data?.completedDates ?? []);
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
  const startWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
  const today = now.toISOString().slice(0, 10);
  const previous = () => viewMonth === 0 ? (setViewYear((year) => year - 1), setViewMonth(11)) : setViewMonth((monthIndex) => monthIndex - 1);
  const next = () => viewMonth === 11 ? (setViewYear((year) => year + 1), setViewMonth(0)) : setViewMonth((monthIndex) => monthIndex + 1);
  const prevDisabled = viewYear < utcYear - 1 || (viewYear === utcYear - 1 && viewMonth <= utcMonth);
  const nextDisabled = viewYear === utcYear && viewMonth >= utcMonth;
  return <Card className="border-emerald-200/60 shadow-sm dark:border-emerald-800/40">
    <CardHeader className="pb-2"><div className="flex items-center justify-between gap-2"><CardTitle className="flex items-center gap-2 text-base"><Tripeaks className="h-4 w-4 text-emerald-600" /> Daily Tripeaks Solitaire</CardTitle><Link href="/tripeaks-challenge" className="text-right text-xs text-emerald-600 underline underline-offset-2">Play today →</Link></div></CardHeader>
    <CardContent className="space-y-3"><div className="flex items-center justify-between"><button onClick={previous} disabled={prevDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button><p className="text-sm font-semibold">{MONTH_NAMES[viewMonth]} {viewYear}</p><button onClick={next} disabled={nextDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button></div>
      <div className="grid grid-cols-7 gap-1">{WEEKDAYS.map((day) => <div key={day} className="py-1 text-center text-[10px] font-semibold text-muted-foreground">{day}</div>)}{Array.from({ length: startWeekday }, (_, index) => <div key={`empty-${index}`} />)}{Array.from({ length: daysInMonth }, (_, index) => { const day = index + 1; const date = `${month}-${String(day).padStart(2, "0")}`; const done = completed.has(date); const isToday = date === today; const future = date > today; return <div key={day} title={done ? `Completed ${date}` : undefined} className={`aspect-square flex items-center justify-center rounded-full text-xs font-semibold ${done ? "bg-emerald-500 text-white" : isToday ? "ring-2 ring-emerald-400" : future ? "text-muted-foreground/40" : "text-muted-foreground"}`}>{done ? "🔺" : day}</div>; })}</div>
      <p className="text-center text-[11px] text-muted-foreground">{completed.size} day{completed.size !== 1 ? "s" : ""} completed this month</p>
    </CardContent>
  </Card>;
}

function CrescentStatsPanel({ profileId }: { profileId: number | null }) {
  const [history, setHistory] = useState(() => getCrescentHistory(profileId));
  useEffect(() => {
    const refresh = (event?: Event) => {
      const changedProfileId = (event as CustomEvent<number | null> | undefined)?.detail;
      if (changedProfileId === undefined || changedProfileId === (profileId ?? null)) setHistory(getCrescentHistory(profileId));
    };
    window.addEventListener(CRESCENT_STATS_UPDATED, refresh);
    return () => window.removeEventListener(CRESCENT_STATS_UPDATED, refresh);
  }, [profileId]);

  const stats = summarizeCrescentStats(history);
  const format = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const bestMoves = Object.values(stats.bestMoves).filter((v): v is number => v != null);
  const bestTimes = Object.values(stats.bestTimes).filter((v): v is number => v != null);
  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {profileId && <CrescentDailyCalendar profileId={profileId} />}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Card className="border-sky-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-sky-100 p-2.5 text-sky-700"><Crescent className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Games played</p><p className="text-2xl font-bold">{stats.totalGames}</p></CardContent></Card>
        <Card className="border-sky-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-sky-100 p-2.5 text-sky-700"><Trophy className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Games won</p><p className="text-2xl font-bold">{stats.wins}</p></CardContent></Card>
        <Card className="border-sky-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-sky-100 p-2.5 text-sky-700"><TrendingUp className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Best score</p><p className="text-2xl font-bold">{stats.bestScore.toLocaleString()}</p></CardContent></Card>
        <Card className="border-sky-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-sky-100 p-2.5 text-sky-700"><Check className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fewest moves</p><p className="text-2xl font-bold">{bestMoves.length ? Math.min(...bestMoves) : "—"}</p></CardContent></Card>
        <Card className="border-sky-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-sky-100 p-2.5 text-sky-700"><Clock className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fastest win</p><p className="text-2xl font-bold">{bestTimes.length ? format(Math.min(...bestTimes)) : "—"}</p></CardContent></Card>
        <Card className="border-sky-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-sky-100 p-2.5 text-sky-700"><Flame className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Day streak</p><p className="text-2xl font-bold">{stats.currentStreak}/{stats.bestStreak}</p></CardContent></Card>
      </div>

      <Card className="overflow-hidden border-sky-200/60 dark:border-sky-800/40">
        <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><Trophy className="h-4 w-4 text-sky-600" />Best by level</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {(Object.keys(CRESCENT_LEVELS) as (keyof typeof CRESCENT_LEVELS)[]).map((difficulty) => {
            const bestTime = stats.bestTimes[difficulty];
            const bestMove = stats.bestMoves[difficulty];
            return <div key={difficulty} className="flex items-center justify-between rounded-lg border bg-background px-3 py-2.5"><span className="font-medium">{CRESCENT_LEVELS[difficulty].label} · {`${CRESCENT_LEVELS[difficulty].redeals} redeal${CRESCENT_LEVELS[difficulty].redeals === 1 ? "" : "s"}`}</span><span className="font-mono text-sm font-bold text-sky-700 dark:text-sky-300">{bestTime != null ? format(bestTime) : "—"}{bestMove != null ? <span className="ml-2 text-xs font-semibold text-muted-foreground">{bestMove} moves</span> : null}</span></div>;
          })}
        </CardContent>
      </Card>

      {profileId && <AchievementsCard profileId={profileId} game="crescent" />}
    </div>
  );
}

function CrescentDailyCalendar({ profileId }: { profileId: number }) {
  const now = new Date();
  const utcYear = now.getUTCFullYear();
  const utcMonth = now.getUTCMonth();
  const [viewYear, setViewYear] = useState(utcYear);
  const [viewMonth, setViewMonth] = useState(utcMonth);
  const month = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
  const { data } = useQuery({
    queryKey: [`/api/crescent-daily-challenge/history/${profileId}`, month],
    queryFn: () => customFetch<{ month: string; completedDates: string[] }>(`/api/crescent-daily-challenge/history/${profileId}?month=${month}`),
    enabled: Boolean(profileId),
  });
  const completed = new Set(data?.completedDates ?? []);
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
  const startWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
  const today = now.toISOString().slice(0, 10);
  const previous = () => viewMonth === 0 ? (setViewYear((year) => year - 1), setViewMonth(11)) : setViewMonth((monthIndex) => monthIndex - 1);
  const next = () => viewMonth === 11 ? (setViewYear((year) => year + 1), setViewMonth(0)) : setViewMonth((monthIndex) => monthIndex + 1);
  const prevDisabled = viewYear < utcYear - 1 || (viewYear === utcYear - 1 && viewMonth <= utcMonth);
  const nextDisabled = viewYear === utcYear && viewMonth >= utcMonth;
  return <Card className="border-sky-200/60 shadow-sm dark:border-sky-800/40">
    <CardHeader className="pb-2"><div className="flex items-center justify-between gap-2"><CardTitle className="flex items-center gap-2 text-base"><Crescent className="h-4 w-4 text-sky-600" /> Daily Crescent Solitaire</CardTitle><Link href="/crescent-challenge" className="text-right text-xs text-sky-600 underline underline-offset-2">Play today →</Link></div></CardHeader>
    <CardContent className="space-y-3"><div className="flex items-center justify-between"><button onClick={previous} disabled={prevDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button><p className="text-sm font-semibold">{MONTH_NAMES[viewMonth]} {viewYear}</p><button onClick={next} disabled={nextDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button></div>
      <div className="grid grid-cols-7 gap-1">{WEEKDAYS.map((day) => <div key={day} className="py-1 text-center text-[10px] font-semibold text-muted-foreground">{day}</div>)}{Array.from({ length: startWeekday }, (_, index) => <div key={`empty-${index}`} />)}{Array.from({ length: daysInMonth }, (_, index) => { const day = index + 1; const date = `${month}-${String(day).padStart(2, "0")}`; const done = completed.has(date); const isToday = date === today; const future = date > today; return <div key={day} title={done ? `Completed ${date}` : undefined} className={`aspect-square flex items-center justify-center rounded-full text-xs font-semibold ${done ? "bg-sky-500 text-white" : isToday ? "ring-2 ring-sky-400" : future ? "text-muted-foreground/40" : "text-muted-foreground"}`}>{done ? "🌙" : day}</div>; })}</div>
      <p className="text-center text-[11px] text-muted-foreground">{completed.size} day{completed.size !== 1 ? "s" : ""} completed this month</p>
    </CardContent>
  </Card>;
}

function ColorLoopsStatsPanel({ profileId }: { profileId: number | null }) {
  const [history, setHistory] = useState(() => getColorLoopsHistory(profileId));
  useEffect(() => {
    const refresh = (event?: Event) => {
      const changedProfileId = (event as CustomEvent<number | null> | undefined)?.detail;
      if (changedProfileId === undefined || changedProfileId === (profileId ?? null)) setHistory(getColorLoopsHistory(profileId));
    };
    window.addEventListener(COLOR_LOOPS_STATS_UPDATED, refresh);
    return () => window.removeEventListener(COLOR_LOOPS_STATS_UPDATED, refresh);
  }, [profileId]);

  const stats = summarizeColorLoopsStats(history);
  const format = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const bestMoves = Object.values(stats.bestMoves).filter((v): v is number => v != null);
  const bestTimes = Object.values(stats.bestTimes).filter((v): v is number => v != null);
  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {profileId && <ColorLoopsDailyCalendar profileId={profileId} />}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Card className="border-rose-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-rose-100 p-2.5 text-rose-700"><ColorLoops className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Puzzles solved</p><p className="text-2xl font-bold">{stats.totalGames}</p></CardContent></Card>
        <Card className="border-rose-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Trophy className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Puzzles won</p><p className="text-2xl font-bold">{stats.wins}</p></CardContent></Card>
        <Card className="border-rose-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-rose-100 p-2.5 text-rose-700"><TrendingUp className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Best score</p><p className="text-2xl font-bold">{stats.bestScore.toLocaleString()}</p></CardContent></Card>
        <Card className="border-rose-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-rose-100 p-2.5 text-rose-700"><Check className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fewest strokes</p><p className="text-2xl font-bold">{bestMoves.length ? Math.min(...bestMoves) : "—"}</p></CardContent></Card>
        <Card className="border-rose-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-rose-100 p-2.5 text-rose-700"><Clock className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fastest win</p><p className="text-2xl font-bold">{bestTimes.length ? format(Math.min(...bestTimes)) : "—"}</p></CardContent></Card>
        <Card className="border-rose-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Flame className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Day streak</p><p className="text-2xl font-bold">{stats.currentStreak}/{stats.bestStreak}</p></CardContent></Card>
      </div>

      <Card className="overflow-hidden border-rose-200/60 dark:border-rose-800/40">
        <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><Trophy className="h-4 w-4 text-rose-600" />Best by level</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {(Object.keys(COLOR_LOOPS_LEVELS) as (keyof typeof COLOR_LOOPS_LEVELS)[]).map((difficulty) => {
            const bestTime = stats.bestTimes[difficulty];
            const bestMove = stats.bestMoves[difficulty];
            return <div key={difficulty} className="flex items-center justify-between rounded-lg border bg-background px-3 py-2.5"><span className="font-medium">{COLOR_LOOPS_LEVELS[difficulty].label} · {COLOR_LOOPS_LEVELS[difficulty].size}×{COLOR_LOOPS_LEVELS[difficulty].size} · {COLOR_LOOPS_LEVELS[difficulty].pairs} pairs · same board · {COLOR_LOOPS_LEVELS[difficulty].mode === "baby" ? "Starter" : "Game Master"}</span><span className="font-mono text-sm font-bold text-rose-700 dark:text-rose-300">{bestTime != null ? format(bestTime) : "—"}{bestMove != null ? <span className="ml-2 text-xs font-semibold text-muted-foreground">{bestMove} strokes</span> : null}</span></div>;
          })}
        </CardContent>
      </Card>

      {profileId && <AchievementsCard profileId={profileId} game="color-loops" />}
    </div>
  );
}

function ColorLoopsDailyCalendar({ profileId }: { profileId: number }) {
  const now = new Date();
  const utcYear = now.getUTCFullYear();
  const utcMonth = now.getUTCMonth();
  const [viewYear, setViewYear] = useState(utcYear);
  const [viewMonth, setViewMonth] = useState(utcMonth);
  const month = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
  const { data } = useQuery({
    queryKey: [`/api/color-loops-daily-challenge/history/${profileId}`, month],
    queryFn: () => customFetch<{ month: string; completedDates: string[] }>(`/api/color-loops-daily-challenge/history/${profileId}?month=${month}`),
    enabled: Boolean(profileId),
  });
  const completed = new Set(data?.completedDates ?? []);
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
  const startWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
  const today = now.toISOString().slice(0, 10);
  const previous = () => viewMonth === 0 ? (setViewYear((year) => year - 1), setViewMonth(11)) : setViewMonth((monthIndex) => monthIndex - 1);
  const next = () => viewMonth === 11 ? (setViewYear((year) => year + 1), setViewMonth(0)) : setViewMonth((monthIndex) => monthIndex + 1);
  const prevDisabled = viewYear < utcYear - 1 || (viewYear === utcYear - 1 && viewMonth <= utcMonth);
  const nextDisabled = viewYear === utcYear && viewMonth >= utcMonth;
  return <Card className="border-rose-200/60 shadow-sm dark:border-rose-800/40">
    <CardHeader className="pb-2"><div className="flex items-center justify-between gap-2"><CardTitle className="flex items-center gap-2 text-base"><ColorLoops className="h-4 w-4 text-rose-600" /> Daily Color Loops</CardTitle><Link href="/color-loops-challenge" className="text-right text-xs text-rose-600 underline underline-offset-2">Play today →</Link></div></CardHeader>
    <CardContent className="space-y-3"><div className="flex items-center justify-between"><button onClick={previous} disabled={prevDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button><p className="text-sm font-semibold">{MONTH_NAMES[viewMonth]} {viewYear}</p><button onClick={next} disabled={nextDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button></div>
      <div className="grid grid-cols-7 gap-1">{WEEKDAYS.map((day) => <div key={day} className="py-1 text-center text-[10px] font-semibold text-muted-foreground">{day}</div>)}{Array.from({ length: startWeekday }, (_, index) => <div key={`empty-${index}`} />)}{Array.from({ length: daysInMonth }, (_, index) => { const day = index + 1; const date = `${month}-${String(day).padStart(2, "0")}`; const done = completed.has(date); const isToday = date === today; const future = date > today; return <div key={day} title={done ? `Completed ${date}` : undefined} className={`aspect-square flex items-center justify-center rounded-full text-xs font-semibold ${done ? "bg-rose-500 text-white" : isToday ? "ring-2 ring-rose-400" : future ? "text-muted-foreground/40" : "text-muted-foreground"}`}>{done ? "🎨" : day}</div>; })}</div>
      <p className="text-center text-[11px] text-muted-foreground">{completed.size} day{completed.size !== 1 ? "s" : ""} completed this month</p>
    </CardContent>
  </Card>;
}

function ColorFillStatsPanel({ profileId }: { profileId: number | null }) {
  const [history, setHistory] = useState(() => getColorFillHistory(profileId));
  useEffect(() => {
    const refresh = (event?: Event) => {
      const changedProfileId = (event as CustomEvent<number | null> | undefined)?.detail;
      if (changedProfileId === undefined || changedProfileId === (profileId ?? null)) setHistory(getColorFillHistory(profileId));
    };
    window.addEventListener(COLOR_FILL_STATS_UPDATED, refresh);
    return () => window.removeEventListener(COLOR_FILL_STATS_UPDATED, refresh);
  }, [profileId]);

  const stats = summarizeColorFillStats(history);
  const format = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const bestMoves = Object.values(stats.bestMoves).filter((v): v is number => v != null);
  const bestTimes = Object.values(stats.bestTimes).filter((v): v is number => v != null);
  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {profileId && <ColorFillDailyCalendar profileId={profileId} />}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Card className="border-violet-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-violet-100 p-2.5 text-violet-700"><ColorFill className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Boards filled</p><p className="text-2xl font-bold">{stats.totalGames}</p></CardContent></Card>
        <Card className="border-violet-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Trophy className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Boards won</p><p className="text-2xl font-bold">{stats.wins}</p></CardContent></Card>
        <Card className="border-violet-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-violet-100 p-2.5 text-violet-700"><TrendingUp className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Best score</p><p className="text-2xl font-bold">{stats.bestScore.toLocaleString()}</p></CardContent></Card>
        <Card className="border-violet-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-violet-100 p-2.5 text-violet-700"><Check className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fewest moves</p><p className="text-2xl font-bold">{bestMoves.length ? Math.min(...bestMoves) : "—"}</p></CardContent></Card>
        <Card className="border-violet-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-violet-100 p-2.5 text-violet-700"><Clock className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fastest win</p><p className="text-2xl font-bold">{bestTimes.length ? format(Math.min(...bestTimes)) : "—"}</p></CardContent></Card>
        <Card className="border-violet-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Flame className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Day streak</p><p className="text-2xl font-bold">{stats.currentStreak}/{stats.bestStreak}</p></CardContent></Card>
      </div>

      <Card className="overflow-hidden border-violet-200/60 dark:border-violet-800/40">
        <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><Trophy className="h-4 w-4 text-violet-600" />Best by level</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {(Object.keys(COLOR_FILL_LEVELS_BY_ID) as (keyof typeof COLOR_FILL_LEVELS_BY_ID)[]).map((id) => {
            const level = COLOR_FILL_LEVELS_BY_ID[id];
            const bestTime = stats.bestTimes[id];
            const bestMove = stats.bestMoves[id];
            return <div key={id} className="flex items-center justify-between rounded-lg border bg-background px-3 py-2.5"><span className="font-medium">{level.label} · {level.size}×{level.size} · {level.colors} colors</span><span className="font-mono text-sm font-bold text-violet-700 dark:text-violet-300">{bestTime != null ? format(bestTime) : "—"}{bestMove != null ? <span className="ml-2 text-xs font-semibold text-muted-foreground">{bestMove} moves</span> : null}</span></div>;
          })}
        </CardContent>
      </Card>

      {profileId && <AchievementsCard profileId={profileId} game="color-fill" />}
    </div>
  );
}

function ColorFillDailyCalendar({ profileId }: { profileId: number }) {
  const now = new Date();
  const utcYear = now.getUTCFullYear();
  const utcMonth = now.getUTCMonth();
  const [viewYear, setViewYear] = useState(utcYear);
  const [viewMonth, setViewMonth] = useState(utcMonth);
  const month = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
  const { data } = useQuery({
    queryKey: [`/api/color-fill-daily-challenge/history/${profileId}`, month],
    queryFn: () => customFetch<{ month: string; completedDates: string[] }>(`/api/color-fill-daily-challenge/history/${profileId}?month=${month}`),
    enabled: Boolean(profileId),
  });
  const completed = new Set(data?.completedDates ?? []);
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
  const startWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
  const today = now.toISOString().slice(0, 10);
  const previous = () => viewMonth === 0 ? (setViewYear((year) => year - 1), setViewMonth(11)) : setViewMonth((monthIndex) => monthIndex - 1);
  const next = () => viewMonth === 11 ? (setViewYear((year) => year + 1), setViewMonth(0)) : setViewMonth((monthIndex) => monthIndex + 1);
  const prevDisabled = viewYear < utcYear - 1 || (viewYear === utcYear - 1 && viewMonth <= utcMonth);
  const nextDisabled = viewYear === utcYear && viewMonth >= utcMonth;
  return <Card className="border-violet-200/60 shadow-sm dark:border-violet-800/40">
    <CardHeader className="pb-2"><div className="flex items-center justify-between gap-2"><CardTitle className="flex items-center gap-2 text-base"><ColorFill className="h-4 w-4 text-violet-600" /> Daily Color Fill</CardTitle><Link href="/color-fill-challenge" className="text-right text-xs text-violet-600 underline underline-offset-2">Play today →</Link></div></CardHeader>
    <CardContent className="space-y-3"><div className="flex items-center justify-between"><button onClick={previous} disabled={prevDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button><p className="text-sm font-semibold">{MONTH_NAMES[viewMonth]} {viewYear}</p><button onClick={next} disabled={nextDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button></div>
      <div className="grid grid-cols-7 gap-1">{WEEKDAYS.map((day) => <div key={day} className="py-1 text-center text-[10px] font-semibold text-muted-foreground">{day}</div>)}{Array.from({ length: startWeekday }, (_, index) => <div key={`empty-${index}`} />)}{Array.from({ length: daysInMonth }, (_, index) => { const day = index + 1; const date = `${month}-${String(day).padStart(2, "0")}`; const done = completed.has(date); const isToday = date === today; const future = date > today; return <div key={day} title={done ? `Completed ${date}` : undefined} className={`aspect-square flex items-center justify-center rounded-full text-xs font-semibold ${done ? "bg-violet-500 text-white" : isToday ? "ring-2 ring-violet-400" : future ? "text-muted-foreground/40" : "text-muted-foreground"}`}>{done ? "🎨" : day}</div>; })}</div>
      <p className="text-center text-[11px] text-muted-foreground">{completed.size} day{completed.size !== 1 ? "s" : ""} completed this month</p>
    </CardContent>
  </Card>;
}

function ColorBallsStatsPanel({ profileId }: { profileId: number | null }) {
  const [history, setHistory] = useState(() => getColorBallsHistory(profileId));
  useEffect(() => {
    const refresh = (event?: Event) => {
      const changedProfileId = (event as CustomEvent<number | null> | undefined)?.detail;
      if (changedProfileId === undefined || changedProfileId === (profileId ?? null)) setHistory(getColorBallsHistory(profileId));
    };
    window.addEventListener(COLOR_BALLS_STATS_UPDATED, refresh);
    return () => window.removeEventListener(COLOR_BALLS_STATS_UPDATED, refresh);
  }, [profileId]);

  const stats = summarizeColorBallsStats(history);
  const format = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const bestMoves = Object.values(stats.bestMoves).filter((v): v is number => v != null);
  const bestTimes = Object.values(stats.bestTimes).filter((v): v is number => v != null);
  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {profileId && <ColorBallsDailyCalendar profileId={profileId} />}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Card className="border-rose-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-rose-100 p-2.5 text-rose-700"><ColorBalls className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Boards played</p><p className="text-2xl font-bold">{stats.totalGames}</p></CardContent></Card>
        <Card className="border-rose-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Trophy className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Boards cleared</p><p className="text-2xl font-bold">{stats.wins}</p></CardContent></Card>
        <Card className="border-rose-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-rose-100 p-2.5 text-rose-700"><TrendingUp className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Best score</p><p className="text-2xl font-bold">{stats.bestScore.toLocaleString()}</p></CardContent></Card>
        <Card className="border-rose-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-rose-100 p-2.5 text-rose-700"><Check className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fewest moves</p><p className="text-2xl font-bold">{bestMoves.length ? Math.min(...bestMoves) : "—"}</p></CardContent></Card>
        <Card className="border-rose-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-rose-100 p-2.5 text-rose-700"><Clock className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fastest win</p><p className="text-2xl font-bold">{bestTimes.length ? format(Math.min(...bestTimes)) : "—"}</p></CardContent></Card>
        <Card className="border-rose-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Flame className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Day streak</p><p className="text-2xl font-bold">{stats.currentStreak}/{stats.bestStreak}</p></CardContent></Card>
      </div>

      <Card className="overflow-hidden border-rose-200/60 dark:border-rose-800/40">
        <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><Trophy className="h-4 w-4 text-rose-600" />Best by level</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {(Object.keys(COLOR_BALLS_LEVELS_BY_ID) as (keyof typeof COLOR_BALLS_LEVELS_BY_ID)[]).map((id) => {
            const level = COLOR_BALLS_LEVELS_BY_ID[id];
            const bestTime = stats.bestTimes[id];
            const bestMove = stats.bestMoves[id];
            return <div key={id} className="flex items-center justify-between rounded-lg border bg-background px-3 py-2.5"><span className="font-medium">{level.label} · {level.cols}×{level.rows} · {level.colors} colors</span><span className="font-mono text-sm font-bold text-rose-700 dark:text-rose-300">{bestTime != null ? format(bestTime) : "—"}{bestMove != null ? <span className="ml-2 text-xs font-semibold text-muted-foreground">{bestMove} moves</span> : null}</span></div>;
          })}
        </CardContent>
      </Card>

      {profileId && <AchievementsCard profileId={profileId} game="color-balls" />}
    </div>
  );
}

function ColorBallsDailyCalendar({ profileId }: { profileId: number }) {
  const now = new Date();
  const utcYear = now.getUTCFullYear();
  const utcMonth = now.getUTCMonth();
  const [viewYear, setViewYear] = useState(utcYear);
  const [viewMonth, setViewMonth] = useState(utcMonth);
  const month = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
  const { data } = useQuery({
    queryKey: [`/api/color-balls-daily-challenge/history/${profileId}`, month],
    queryFn: () => customFetch<{ month: string; completedDates: string[] }>(`/api/color-balls-daily-challenge/history/${profileId}?month=${month}`),
    enabled: Boolean(profileId),
  });
  const completed = new Set(data?.completedDates ?? []);
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
  const startWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
  const today = now.toISOString().slice(0, 10);
  const previous = () => viewMonth === 0 ? (setViewYear((year) => year - 1), setViewMonth(11)) : setViewMonth((monthIndex) => monthIndex - 1);
  const next = () => viewMonth === 11 ? (setViewYear((year) => year + 1), setViewMonth(0)) : setViewMonth((monthIndex) => monthIndex + 1);
  const prevDisabled = viewYear < utcYear - 1 || (viewYear === utcYear - 1 && viewMonth <= utcMonth);
  const nextDisabled = viewYear === utcYear && viewMonth >= utcMonth;
  return <Card className="border-rose-200/60 shadow-sm dark:border-rose-800/40">
    <CardHeader className="pb-2"><div className="flex items-center justify-between gap-2"><CardTitle className="flex items-center gap-2 text-base"><ColorBalls className="h-4 w-4 text-rose-600" /> Daily Color Balls</CardTitle><Link href="/color-balls-challenge" className="text-right text-xs text-rose-600 underline underline-offset-2">Play today →</Link></div></CardHeader>
    <CardContent className="space-y-3"><div className="flex items-center justify-between"><button onClick={previous} disabled={prevDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button><p className="text-sm font-semibold">{MONTH_NAMES[viewMonth]} {viewYear}</p><button onClick={next} disabled={nextDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button></div>
      <div className="grid grid-cols-7 gap-1">{WEEKDAYS.map((day) => <div key={day} className="py-1 text-center text-[10px] font-semibold text-muted-foreground">{day}</div>)}{Array.from({ length: startWeekday }, (_, index) => <div key={`empty-${index}`} />)}{Array.from({ length: daysInMonth }, (_, index) => { const day = index + 1; const date = `${month}-${String(day).padStart(2, "0")}`; const done = completed.has(date); const isToday = date === today; const future = date > today; return <div key={day} title={done ? `Completed ${date}` : undefined} className={`aspect-square flex items-center justify-center rounded-full text-xs font-semibold ${done ? "bg-rose-500 text-white" : isToday ? "ring-2 ring-rose-400" : future ? "text-muted-foreground/40" : "text-muted-foreground"}`}>{done ? "🔴" : day}</div>; })}</div>
      <p className="text-center text-[11px] text-muted-foreground">{completed.size} day{completed.size !== 1 ? "s" : ""} completed this month</p>
    </CardContent>
  </Card>;
}

function TensStatsPanel({ profileId }: { profileId: number | null }) {
  const [history, setHistory] = useState(() => getTensHistory(profileId));
  useEffect(() => {
    const refresh = (event?: Event) => {
      const changedProfileId = (event as CustomEvent<number | null> | undefined)?.detail;
      if (changedProfileId === undefined || changedProfileId === (profileId ?? null)) setHistory(getTensHistory(profileId));
    };
    window.addEventListener(TENS_STATS_UPDATED, refresh);
    return () => window.removeEventListener(TENS_STATS_UPDATED, refresh);
  }, [profileId]);

  const stats = summarizeTensStats(history);
  const format = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const bestMoves = Object.values(stats.bestMoves).filter((v): v is number => v != null);
  const bestTimes = Object.values(stats.bestTimes).filter((v): v is number => v != null);
  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {profileId && <TensDailyCalendar profileId={profileId} />}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Card className="border-indigo-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-indigo-100 p-2.5 text-indigo-700"><Tens className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Games played</p><p className="text-2xl font-bold">{stats.totalGames}</p></CardContent></Card>
        <Card className="border-indigo-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-violet-100 p-2.5 text-violet-700"><Trophy className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Boards cleared</p><p className="text-2xl font-bold">{stats.wins}</p></CardContent></Card>
        <Card className="border-indigo-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-indigo-100 p-2.5 text-indigo-700"><TrendingUp className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Best score</p><p className="text-2xl font-bold">{stats.bestScore.toLocaleString()}</p></CardContent></Card>
        <Card className="border-indigo-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-indigo-100 p-2.5 text-indigo-700"><Check className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fewest moves</p><p className="text-2xl font-bold">{bestMoves.length ? Math.min(...bestMoves) : "—"}</p></CardContent></Card>
        <Card className="border-indigo-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-indigo-100 p-2.5 text-indigo-700"><Clock className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fastest win</p><p className="text-2xl font-bold">{bestTimes.length ? format(Math.min(...bestTimes)) : "—"}</p></CardContent></Card>
        <Card className="border-indigo-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-violet-100 p-2.5 text-violet-700"><Flame className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Day streak</p><p className="text-2xl font-bold">{stats.currentStreak}/{stats.bestStreak}</p></CardContent></Card>
      </div>

      <Card className="overflow-hidden border-indigo-200/60 dark:border-indigo-800/40">
        <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><Trophy className="h-4 w-4 text-indigo-600" />Best by level</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {(Object.keys(TENS_LEVELS) as (keyof typeof TENS_LEVELS)[]).map((id) => {
            const level = TENS_LEVELS[id];
            const bestTime = stats.bestTimes[id];
            const bestMove = stats.bestMoves[id];
            return <div key={id} className="flex items-center justify-between rounded-lg border bg-background px-3 py-2.5"><span className="font-medium">{level.label} · {level.cols}×{level.rows} · numbers 1–9</span><span className="font-mono text-sm font-bold text-indigo-700 dark:text-indigo-300">{bestTime != null ? format(bestTime) : "—"}{bestMove != null ? <span className="ml-2 text-xs font-semibold text-muted-foreground">{bestMove} moves</span> : null}</span></div>;
          })}
        </CardContent>
      </Card>

      {profileId && <AchievementsCard profileId={profileId} game="tens" />}
    </div>
  );
}

function TensDailyCalendar({ profileId }: { profileId: number }) {
  const now = new Date();
  const utcYear = now.getUTCFullYear();
  const utcMonth = now.getUTCMonth();
  const [viewYear, setViewYear] = useState(utcYear);
  const [viewMonth, setViewMonth] = useState(utcMonth);
  const month = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
  const { data } = useQuery({
    queryKey: [`/api/tens-daily-challenge/history/${profileId}`, month],
    queryFn: () => customFetch<{ month: string; completedDates: string[] }>(`/api/tens-daily-challenge/history/${profileId}?month=${month}`),
    enabled: Boolean(profileId),
  });
  const completed = new Set(data?.completedDates ?? []);
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
  const startWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
  const today = now.toISOString().slice(0, 10);
  const previous = () => viewMonth === 0 ? (setViewYear((year) => year - 1), setViewMonth(11)) : setViewMonth((monthIndex) => monthIndex - 1);
  const next = () => viewMonth === 11 ? (setViewYear((year) => year + 1), setViewMonth(0)) : setViewMonth((monthIndex) => monthIndex + 1);
  const prevDisabled = viewYear < utcYear - 1 || (viewYear === utcYear - 1 && viewMonth <= utcMonth);
  const nextDisabled = viewYear === utcYear && viewMonth >= utcMonth;
  return <Card className="border-indigo-200/60 shadow-sm dark:border-indigo-800/40">
    <CardHeader className="pb-2"><div className="flex items-center justify-between gap-2"><CardTitle className="flex items-center gap-2 text-base"><Tens className="h-4 w-4 text-indigo-600" /> Daily Tens</CardTitle><Link href="/tens-challenge" className="text-right text-xs text-indigo-600 underline underline-offset-2">Play today →</Link></div></CardHeader>
    <CardContent className="space-y-3"><div className="flex items-center justify-between"><button onClick={previous} disabled={prevDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button><p className="text-sm font-semibold">{MONTH_NAMES[viewMonth]} {viewYear}</p><button onClick={next} disabled={nextDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button></div>
      <div className="grid grid-cols-7 gap-1">{WEEKDAYS.map((day) => <div key={day} className="py-1 text-center text-[10px] font-semibold text-muted-foreground">{day}</div>)}{Array.from({ length: startWeekday }, (_, index) => <div key={`empty-${index}`} />)}{Array.from({ length: daysInMonth }, (_, index) => { const day = index + 1; const date = `${month}-${String(day).padStart(2, "0")}`; const done = completed.has(date); const isToday = date === today; const future = date > today; return <div key={day} title={done ? `Completed ${date}` : undefined} className={`aspect-square flex items-center justify-center rounded-full text-xs font-semibold ${done ? "bg-indigo-500 text-white" : isToday ? "ring-2 ring-indigo-400" : future ? "text-muted-foreground/40" : "text-muted-foreground"}`}>{done ? "🔢" : day}</div>; })}</div>
      <p className="text-center text-[11px] text-muted-foreground">{completed.size} day{completed.size !== 1 ? "s" : ""} completed this month</p>
    </CardContent>
  </Card>;
}

function CrosswordStatsPanel({ profileId }: { profileId: number | null }) {
  const [history, setHistory] = useState(() => getCrosswordHistory(profileId));
  useEffect(() => {
    const refresh = (event?: Event) => {
      const changedProfileId = (event as CustomEvent<number | null> | undefined)?.detail;
      if (changedProfileId === undefined || changedProfileId === (profileId ?? null)) setHistory(getCrosswordHistory(profileId));
    };
    window.addEventListener(CROSSWORD_STATS_UPDATED, refresh);
    return () => window.removeEventListener(CROSSWORD_STATS_UPDATED, refresh);
  }, [profileId]);

  const stats = summarizeCrosswordStats(history);
  const format = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const bestMoves = Object.values(stats.bestMoves).filter((v): v is number => v != null);
  const bestTimes = Object.values(stats.bestTimes).filter((v): v is number => v != null);
  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {profileId && <CrosswordDailyCalendar profileId={profileId} />}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Card className="border-amber-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Crossword className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Games played</p><p className="text-2xl font-bold">{stats.totalGames}</p></CardContent></Card>
        <Card className="border-amber-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-orange-100 p-2.5 text-orange-700"><Trophy className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Puzzles solved</p><p className="text-2xl font-bold">{stats.wins}</p></CardContent></Card>
        <Card className="border-amber-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><TrendingUp className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Best score</p><p className="text-2xl font-bold">{stats.bestScore.toLocaleString()}</p></CardContent></Card>
        <Card className="border-amber-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Check className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fewest moves</p><p className="text-2xl font-bold">{bestMoves.length ? Math.min(...bestMoves) : "—"}</p></CardContent></Card>
        <Card className="border-amber-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Clock className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fastest solve</p><p className="text-2xl font-bold">{bestTimes.length ? format(Math.min(...bestTimes)) : "—"}</p></CardContent></Card>
        <Card className="border-amber-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-orange-100 p-2.5 text-orange-700"><Flame className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Day streak</p><p className="text-2xl font-bold">{stats.currentStreak}/{stats.bestStreak}</p></CardContent></Card>
      </div>

      <Card className="overflow-hidden border-amber-200/60 dark:border-amber-800/40">
        <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><Trophy className="h-4 w-4 text-amber-600" />Best by level</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {(Object.keys(CROSSWORD_LEVELS) as (keyof typeof CROSSWORD_LEVELS)[]).map((id) => {
            const level = CROSSWORD_LEVELS[id];
            const bestTime = stats.bestTimes[id];
            const bestMove = stats.bestMoves[id];
            return <div key={id} className="flex items-center justify-between rounded-lg border bg-background px-3 py-2.5"><span className="font-medium">{level.label} · {level.size}×{level.size} · {level.targetWords} words{level.allowReverse ? " · reverse entries" : ""}</span><span className="font-mono text-sm font-bold text-amber-700 dark:text-amber-300">{bestTime != null ? format(bestTime) : "—"}{bestMove != null ? <span className="ml-2 text-xs font-semibold text-muted-foreground">{bestMove} moves</span> : null}</span></div>;
          })}
        </CardContent>
      </Card>

      {profileId && <AchievementsCard profileId={profileId} game="crossword" />}
    </div>
  );
}

function CrosswordDailyCalendar({ profileId }: { profileId: number }) {
  const now = new Date();
  const utcYear = now.getUTCFullYear();
  const utcMonth = now.getUTCMonth();
  const [viewYear, setViewYear] = useState(utcYear);
  const [viewMonth, setViewMonth] = useState(utcMonth);
  const month = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
  const { data } = useQuery({
    queryKey: [`/api/crossword-daily-challenge/history/${profileId}`, month],
    queryFn: () => customFetch<{ month: string; completedDates: string[] }>(`/api/crossword-daily-challenge/history/${profileId}?month=${month}`),
    enabled: Boolean(profileId),
  });
  const completed = new Set(data?.completedDates ?? []);
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
  const startWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
  const today = now.toISOString().slice(0, 10);
  const previous = () => viewMonth === 0 ? (setViewYear((year) => year - 1), setViewMonth(11)) : setViewMonth((monthIndex) => monthIndex - 1);
  const next = () => viewMonth === 11 ? (setViewYear((year) => year + 1), setViewMonth(0)) : setViewMonth((monthIndex) => monthIndex + 1);
  const prevDisabled = viewYear < utcYear - 1 || (viewYear === utcYear - 1 && viewMonth <= utcMonth);
  const nextDisabled = viewYear === utcYear && viewMonth >= utcMonth;
  return <Card className="border-amber-200/60 shadow-sm dark:border-amber-800/40">
    <CardHeader className="pb-2"><div className="flex items-center justify-between gap-2"><CardTitle className="flex items-center gap-2 text-base"><Crossword className="h-4 w-4 text-amber-700" /> Daily Crossword</CardTitle><Link href="/crossword-challenge" className="text-right text-xs text-amber-700 underline underline-offset-2">Play today →</Link></div></CardHeader>
    <CardContent className="space-y-3"><div className="flex items-center justify-between"><button onClick={previous} disabled={prevDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button><p className="text-sm font-semibold">{MONTH_NAMES[viewMonth]} {viewYear}</p><button onClick={next} disabled={nextDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button></div>
      <div className="grid grid-cols-7 gap-1">{WEEKDAYS.map((day) => <div key={day} className="py-1 text-center text-[10px] font-semibold text-muted-foreground">{day}</div>)}{Array.from({ length: startWeekday }, (_, index) => <div key={`empty-${index}`} />)}{Array.from({ length: daysInMonth }, (_, index) => { const day = index + 1; const date = `${month}-${String(day).padStart(2, "0")}`; const done = completed.has(date); const isToday = date === today; const future = date > today; return <div key={day} title={done ? `Completed ${date}` : undefined} className={`aspect-square flex items-center justify-center rounded-full text-xs font-semibold ${done ? "bg-amber-500 text-white" : isToday ? "ring-2 ring-amber-400" : future ? "text-muted-foreground/40" : "text-muted-foreground"}`}>{done ? "✏️" : day}</div>; })}</div>
      <p className="text-center text-[11px] text-muted-foreground">{completed.size} day{completed.size !== 1 ? "s" : ""} completed this month</p>
    </CardContent>
  </Card>;
}

function NumberSearchStatsPanel({ profileId }: { profileId: number | null }) {
  const [history, setHistory] = useState(() => getNumberSearchHistory(profileId));
  useEffect(() => {
    const refresh = (event?: Event) => {
      const changedProfileId = (event as CustomEvent<number | null> | undefined)?.detail;
      if (changedProfileId === undefined || changedProfileId === (profileId ?? null)) setHistory(getNumberSearchHistory(profileId));
    };
    window.addEventListener(NUMBER_SEARCH_STATS_UPDATED, refresh);
    return () => window.removeEventListener(NUMBER_SEARCH_STATS_UPDATED, refresh);
  }, [profileId]);

  const stats = summarizeNumberSearchStats(history);
  const format = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const bestTimes = Object.values(stats.bestTimes).filter((v): v is number => v != null);
  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {profileId && <NumberSearchDailyCalendar profileId={profileId} />}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card className="border-emerald-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-emerald-100 p-2.5 text-emerald-700"><NumberSearch className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Puzzles solved</p><p className="text-2xl font-bold">{stats.totalGames}</p></CardContent></Card>
        <Card className="border-emerald-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-emerald-100 p-2.5 text-emerald-700"><Clock className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fastest solve</p><p className="text-2xl font-bold">{bestTimes.length ? format(Math.min(...bestTimes)) : "—"}</p></CardContent></Card>
        <Card className="border-emerald-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-emerald-100 p-2.5 text-emerald-700"><TrendingUp className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Average time</p><p className="text-2xl font-bold">{stats.totalGames ? format(stats.averageTime) : "—"}</p></CardContent></Card>
        <Card className="border-emerald-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-emerald-100 p-2.5 text-emerald-700"><Flame className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Day streak</p><p className="text-2xl font-bold">{stats.currentStreak}/{stats.bestStreak}</p></CardContent></Card>
      </div>

      <Card className="overflow-hidden border-emerald-200/60 dark:border-emerald-800/40">
        <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><Trophy className="h-4 w-4 text-emerald-600" />Best by level</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {(Object.keys(NUMBER_SEARCH_LEVELS) as (keyof typeof NUMBER_SEARCH_LEVELS)[]).map((id) => {
            const level = NUMBER_SEARCH_LEVELS[id];
            const bestTime = stats.bestTimes[id];
            return <div key={id} className="flex items-center justify-between rounded-lg border bg-background px-3 py-2.5"><span className="font-medium">{level.label} · {level.size}×{level.size} · {level.sequenceCount} sequences{level.mode === "adult" ? " · all directions" : ""}</span><span className="font-mono text-sm font-bold text-emerald-700 dark:text-emerald-300">{bestTime != null ? format(bestTime) : "—"}</span></div>;
          })}
        </CardContent>
      </Card>

      {profileId && <AchievementsCard profileId={profileId} game="number-search" />}
    </div>
  );
}

function NumberSearchDailyCalendar({ profileId }: { profileId: number }) {
  const now = new Date();
  const utcYear = now.getUTCFullYear();
  const utcMonth = now.getUTCMonth();
  const [viewYear, setViewYear] = useState(utcYear);
  const [viewMonth, setViewMonth] = useState(utcMonth);
  const month = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
  const { data } = useQuery({
    queryKey: [`/api/number-search-daily-challenge/history/${profileId}`, month],
    queryFn: () => customFetch<{ month: string; completedDates: string[] }>(`/api/number-search-daily-challenge/history/${profileId}?month=${month}`),
    enabled: Boolean(profileId),
  });
  const completed = new Set(data?.completedDates ?? []);
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
  const startWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
  const today = now.toISOString().slice(0, 10);
  const previous = () => viewMonth === 0 ? (setViewYear((year) => year - 1), setViewMonth(11)) : setViewMonth((monthIndex) => monthIndex - 1);
  const next = () => viewMonth === 11 ? (setViewYear((year) => year + 1), setViewMonth(0)) : setViewMonth((monthIndex) => monthIndex + 1);
  const prevDisabled = viewYear < utcYear - 1 || (viewYear === utcYear - 1 && viewMonth <= utcMonth);
  const nextDisabled = viewYear === utcYear && viewMonth >= utcMonth;
  return <Card className="border-emerald-200/60 shadow-sm dark:border-emerald-800/40">
    <CardHeader className="pb-2"><div className="flex items-center justify-between gap-2"><CardTitle className="flex items-center gap-2 text-base"><NumberSearch className="h-4 w-4 text-emerald-600" /> Daily Number Search</CardTitle><Link href="/number-search-challenge" className="text-right text-xs text-emerald-600 underline underline-offset-2">Play today →</Link></div></CardHeader>
    <CardContent className="space-y-3"><div className="flex items-center justify-between"><button onClick={previous} disabled={prevDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button><p className="text-sm font-semibold">{MONTH_NAMES[viewMonth]} {viewYear}</p><button onClick={next} disabled={nextDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button></div>
      <div className="grid grid-cols-7 gap-1">{WEEKDAYS.map((day) => <div key={day} className="py-1 text-center text-[10px] font-semibold text-muted-foreground">{day}</div>)}{Array.from({ length: startWeekday }, (_, index) => <div key={`empty-${index}`} />)}{Array.from({ length: daysInMonth }, (_, index) => { const day = index + 1; const date = `${month}-${String(day).padStart(2, "0")}`; const done = completed.has(date); const isToday = date === today; const future = date > today; return <div key={day} title={done ? `Completed ${date}` : undefined} className={`aspect-square flex items-center justify-center rounded-full text-xs font-semibold ${done ? "bg-emerald-500 text-white" : isToday ? "ring-2 ring-emerald-400" : future ? "text-muted-foreground/40" : "text-muted-foreground"}`}>{done ? "🔢" : day}</div>; })}</div>
      <p className="text-center text-[11px] text-muted-foreground">{completed.size} day{completed.size !== 1 ? "s" : ""} completed this month</p>
    </CardContent>
  </Card>;
}

function NumberPathStatsPanel({ profileId }: { profileId: number | null }) {
  const [history, setHistory] = useState(() => getNumberPathHistory(profileId));
  useEffect(() => {
    const refresh = (event?: Event) => {
      const changedProfileId = (event as CustomEvent<number | null> | undefined)?.detail;
      if (changedProfileId === undefined || changedProfileId === (profileId ?? null)) setHistory(getNumberPathHistory(profileId));
    };
    window.addEventListener(NUMBER_PATH_STATS_UPDATED, refresh);
    return () => window.removeEventListener(NUMBER_PATH_STATS_UPDATED, refresh);
  }, [profileId]);

  const stats = summarizeNumberPathStats(history);
  const format = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const bestTimes = Object.values(stats.bestTimes).filter((v): v is number => v != null);
  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {profileId && <NumberPathDailyCalendar profileId={profileId} />}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card className="border-indigo-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-indigo-100 p-2.5 text-indigo-700"><NumberPath className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Puzzles solved</p><p className="text-2xl font-bold">{stats.totalGames}</p></CardContent></Card>
        <Card className="border-indigo-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-indigo-100 p-2.5 text-indigo-700"><Clock className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fastest solve</p><p className="text-2xl font-bold">{bestTimes.length ? format(Math.min(...bestTimes)) : "—"}</p></CardContent></Card>
        <Card className="border-indigo-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-indigo-100 p-2.5 text-indigo-700"><TrendingUp className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Average time</p><p className="text-2xl font-bold">{stats.totalGames ? format(stats.averageTime) : "—"}</p></CardContent></Card>
        <Card className="border-indigo-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-indigo-100 p-2.5 text-indigo-700"><Flame className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Day streak</p><p className="text-2xl font-bold">{stats.currentStreak}/{stats.bestStreak}</p></CardContent></Card>
      </div>

      <Card className="overflow-hidden border-indigo-200/60 dark:border-indigo-800/40">
        <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><Trophy className="h-4 w-4 text-indigo-600" />Best by level</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {(Object.keys(NUMBER_PATH_LEVELS) as (keyof typeof NUMBER_PATH_LEVELS)[]).map((id) => {
            const level = NUMBER_PATH_LEVELS[id];
            const bestTime = stats.bestTimes[id];
            return <div key={id} className="flex items-center justify-between rounded-lg border bg-background px-3 py-2.5"><span className="font-medium">{level.label} · {level.description}</span><span className="font-mono text-sm font-bold text-indigo-700 dark:text-indigo-300">{bestTime != null ? format(bestTime) : "—"}</span></div>;
          })}
        </CardContent>
      </Card>

      {profileId && <AchievementsCard profileId={profileId} game="number-path" />}
    </div>
  );
}

function NumberPathDailyCalendar({ profileId }: { profileId: number }) {
  const now = new Date();
  const utcYear = now.getUTCFullYear();
  const utcMonth = now.getUTCMonth();
  const [viewYear, setViewYear] = useState(utcYear);
  const [viewMonth, setViewMonth] = useState(utcMonth);
  const month = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
  const { data } = useQuery({
    queryKey: [`/api/number-path-daily-challenge/history/${profileId}`, month],
    queryFn: () => customFetch<{ month: string; completedDates: string[] }>(`/api/number-path-daily-challenge/history/${profileId}?month=${month}`),
    enabled: Boolean(profileId),
  });
  const completed = new Set(data?.completedDates ?? []);
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
  const startWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
  const today = now.toISOString().slice(0, 10);
  const previous = () => viewMonth === 0 ? (setViewYear((year) => year - 1), setViewMonth(11)) : setViewMonth((monthIndex) => monthIndex - 1);
  const next = () => viewMonth === 11 ? (setViewYear((year) => year + 1), setViewMonth(0)) : setViewMonth((monthIndex) => monthIndex + 1);
  const prevDisabled = viewYear < utcYear - 1 || (viewYear === utcYear - 1 && viewMonth <= utcMonth);
  const nextDisabled = viewYear === utcYear && viewMonth >= utcMonth;
  return <Card className="border-indigo-200/60 shadow-sm dark:border-indigo-800/40">
    <CardHeader className="pb-2"><div className="flex items-center justify-between gap-2"><CardTitle className="flex items-center gap-2 text-base"><NumberPath className="h-4 w-4 text-indigo-600" /> Daily Number Path</CardTitle><Link href="/number-path-challenge" className="text-right text-xs text-indigo-600 underline underline-offset-2">Play today →</Link></div></CardHeader>
    <CardContent className="space-y-3"><div className="flex items-center justify-between"><button onClick={previous} disabled={prevDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button><p className="text-sm font-semibold">{MONTH_NAMES[viewMonth]} {viewYear}</p><button onClick={next} disabled={nextDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button></div>
      <div className="grid grid-cols-7 gap-1">{WEEKDAYS.map((day) => <div key={day} className="py-1 text-center text-[10px] font-semibold text-muted-foreground">{day}</div>)}{Array.from({ length: startWeekday }, (_, index) => <div key={`empty-${index}`} />)}{Array.from({ length: daysInMonth }, (_, index) => { const day = index + 1; const date = `${month}-${String(day).padStart(2, "0")}`; const done = completed.has(date); const isToday = date === today; const future = date > today; return <div key={day} title={done ? `Completed ${date}` : undefined} className={`aspect-square flex items-center justify-center rounded-full text-xs font-semibold ${done ? "bg-indigo-500 text-white" : isToday ? "ring-2 ring-indigo-400" : future ? "text-muted-foreground/40" : "text-muted-foreground"}`}>{done ? "🔢" : day}</div>; })}</div>
      <p className="text-center text-[11px] text-muted-foreground">{completed.size} day{completed.size !== 1 ? "s" : ""} completed this month</p>
    </CardContent>
  </Card>;
}

function ColorConnectStatsPanel({ profileId }: { profileId: number | null }) {
  const [history, setHistory] = useState(() => getColorConnectHistory(profileId));
  useEffect(() => {
    const refresh = (event?: Event) => {
      const changedProfileId = (event as CustomEvent<number | null> | undefined)?.detail;
      if (changedProfileId === undefined || changedProfileId === (profileId ?? null)) setHistory(getColorConnectHistory(profileId));
    };
    window.addEventListener(COLOR_CONNECT_STATS_UPDATED, refresh);
    return () => window.removeEventListener(COLOR_CONNECT_STATS_UPDATED, refresh);
  }, [profileId]);

  const stats = summarizeColorConnectStats(history);
  const format = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const bestTimes = Object.values(stats.bestTimes).filter((v): v is number => v != null);
  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {profileId && <ColorConnectDailyCalendar profileId={profileId} />}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card className="border-purple-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-purple-100 p-2.5 text-purple-700"><ColorConnect className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Puzzles solved</p><p className="text-2xl font-bold">{stats.totalGames}</p></CardContent></Card>
        <Card className="border-purple-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-purple-100 p-2.5 text-purple-700"><Clock className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fastest solve</p><p className="text-2xl font-bold">{bestTimes.length ? format(Math.min(...bestTimes)) : "—"}</p></CardContent></Card>
        <Card className="border-purple-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-purple-100 p-2.5 text-purple-700"><TrendingUp className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Average time</p><p className="text-2xl font-bold">{stats.totalGames ? format(stats.averageTime) : "—"}</p></CardContent></Card>
        <Card className="border-purple-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-purple-100 p-2.5 text-purple-700"><Flame className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Day streak</p><p className="text-2xl font-bold">{stats.currentStreak}/{stats.bestStreak}</p></CardContent></Card>
      </div>

      <Card className="overflow-hidden border-purple-200/60 dark:border-purple-800/40">
        <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><Trophy className="h-4 w-4 text-purple-600" />Best by level</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {(Object.keys(COLOR_CONNECT_LEVELS) as (keyof typeof COLOR_CONNECT_LEVELS)[]).map((id) => {
            const level = COLOR_CONNECT_LEVELS[id];
            const bestTime = stats.bestTimes[id];
            return <div key={id} className="flex items-center justify-between rounded-lg border bg-background px-3 py-2.5"><span className="font-medium">{level.label} · {level.description}</span><span className="font-mono text-sm font-bold text-purple-700 dark:text-purple-300">{bestTime != null ? format(bestTime) : "—"}</span></div>;
          })}
        </CardContent>
      </Card>

      {profileId && <AchievementsCard profileId={profileId} game="color-connect" />}
    </div>
  );
}

function ColorConnectDailyCalendar({ profileId }: { profileId: number }) {
  const now = new Date();
  const utcYear = now.getUTCFullYear();
  const utcMonth = now.getUTCMonth();
  const [viewYear, setViewYear] = useState(utcYear);
  const [viewMonth, setViewMonth] = useState(utcMonth);
  const month = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
  const { data } = useQuery({
    queryKey: [`/api/color-connect-daily-challenge/history/${profileId}`, month],
    queryFn: () => customFetch<{ month: string; completedDates: string[] }>(`/api/color-connect-daily-challenge/history/${profileId}?month=${month}`),
    enabled: Boolean(profileId),
  });
  const completed = new Set(data?.completedDates ?? []);
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
  const startWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
  const today = now.toISOString().slice(0, 10);
  const previous = () => viewMonth === 0 ? (setViewYear((year) => year - 1), setViewMonth(11)) : setViewMonth((monthIndex) => monthIndex - 1);
  const next = () => viewMonth === 11 ? (setViewYear((year) => year + 1), setViewMonth(0)) : setViewMonth((monthIndex) => monthIndex + 1);
  const prevDisabled = viewYear < utcYear - 1 || (viewYear === utcYear - 1 && viewMonth <= utcMonth);
  const nextDisabled = viewYear === utcYear && viewMonth >= utcMonth;
  return <Card className="border-purple-200/60 shadow-sm dark:border-purple-800/40">
    <CardHeader className="pb-2"><div className="flex items-center justify-between gap-2"><CardTitle className="flex items-center gap-2 text-base"><ColorConnect className="h-4 w-4 text-purple-600" /> Daily Color Connect</CardTitle><Link href="/color-connect-challenge" className="text-right text-xs text-purple-600 underline underline-offset-2">Play today →</Link></div></CardHeader>
    <CardContent className="space-y-3"><div className="flex items-center justify-between"><button onClick={previous} disabled={prevDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button><p className="text-sm font-semibold">{MONTH_NAMES[viewMonth]} {viewYear}</p><button onClick={next} disabled={nextDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button></div>
      <div className="grid grid-cols-7 gap-1">{WEEKDAYS.map((day) => <div key={day} className="py-1 text-center text-[10px] font-semibold text-muted-foreground">{day}</div>)}{Array.from({ length: startWeekday }, (_, index) => <div key={`empty-${index}`} />)}{Array.from({ length: daysInMonth }, (_, index) => { const day = index + 1; const date = `${month}-${String(day).padStart(2, "0")}`; const done = completed.has(date); const isToday = date === today; const future = date > today; return <div key={day} title={done ? `Completed ${date}` : undefined} className={`aspect-square flex items-center justify-center rounded-full text-xs font-semibold ${done ? "bg-purple-500 text-white" : isToday ? "ring-2 ring-purple-400" : future ? "text-muted-foreground/40" : "text-muted-foreground"}`}>{done ? "🎨" : day}</div>; })}</div>
      <p className="text-center text-[11px] text-muted-foreground">{completed.size} day{completed.size !== 1 ? "s" : ""} completed this month</p>
    </CardContent>
  </Card>;
}

function MastermindStatsPanel({ profileId }: { profileId: number | null }) {
  const [history, setHistory] = useState(() => getMastermindHistory(profileId));
  useEffect(() => {
    const refresh = (event?: Event) => {
      const changedProfileId = (event as CustomEvent<number | null> | undefined)?.detail;
      if (changedProfileId === undefined || changedProfileId === (profileId ?? null)) setHistory(getMastermindHistory(profileId));
    };
    window.addEventListener(MASTERMIND_STATS_UPDATED, refresh);
    return () => window.removeEventListener(MASTERMIND_STATS_UPDATED, refresh);
  }, [profileId]);

  const stats = summarizeMastermindStats(history);
  const format = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const bestTimes = Object.values(stats.bestTimes).filter((v): v is number => v != null);
  const bestGuesses = Object.values(stats.bestGuesses).filter((v): v is number => v != null);
  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {profileId && <MastermindDailyCalendar profileId={profileId} />}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card className="border-rose-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-rose-100 p-2.5 text-rose-700"><Mastermind className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Codes cracked</p><p className="text-2xl font-bold">{stats.totalGames}</p></CardContent></Card>
        <Card className="border-rose-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-rose-100 p-2.5 text-rose-700"><Clock className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fastest solve</p><p className="text-2xl font-bold">{bestTimes.length ? format(Math.min(...bestTimes)) : "—"}</p></CardContent></Card>
        <Card className="border-rose-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-rose-100 p-2.5 text-rose-700"><TrendingUp className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fewest tries</p><p className="text-2xl font-bold">{bestGuesses.length ? Math.min(...bestGuesses) : "—"}</p></CardContent></Card>
        <Card className="border-rose-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-rose-100 p-2.5 text-rose-700"><Flame className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Day streak</p><p className="text-2xl font-bold">{stats.currentStreak}/{stats.bestStreak}</p></CardContent></Card>
      </div>

      <Card className="overflow-hidden border-rose-200/60 dark:border-rose-800/40">
        <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><Trophy className="h-4 w-4 text-rose-600" />Best by level</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {(Object.keys(MASTERMIND_LEVELS) as (keyof typeof MASTERMIND_LEVELS)[]).map((id) => {
            const level = MASTERMIND_LEVELS[id];
            const bestTime = stats.bestTimes[id];
            const bestTries = stats.bestGuesses[id];
            return <div key={id} className="flex items-center justify-between rounded-lg border bg-background px-3 py-2.5"><span className="font-medium">{level.label} · {level.description}</span><span className="font-mono text-sm font-bold text-rose-700 dark:text-rose-300">{bestTime != null ? format(bestTime) : "—"}{bestTries != null ? <span className="ml-2 text-xs font-semibold text-muted-foreground">{bestTries} tries</span> : null}</span></div>;
          })}
        </CardContent>
      </Card>

      {profileId && <AchievementsCard profileId={profileId} game="mastermind" />}
    </div>
  );
}

function MastermindDailyCalendar({ profileId }: { profileId: number }) {
  const now = new Date();
  const utcYear = now.getUTCFullYear();
  const utcMonth = now.getUTCMonth();
  const [viewYear, setViewYear] = useState(utcYear);
  const [viewMonth, setViewMonth] = useState(utcMonth);
  const month = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
  const { data } = useQuery({
    queryKey: [`/api/mastermind-daily-challenge/history/${profileId}`, month],
    queryFn: () => customFetch<{ month: string; completedDates: string[] }>(`/api/mastermind-daily-challenge/history/${profileId}?month=${month}`),
    enabled: Boolean(profileId),
  });
  const completed = new Set(data?.completedDates ?? []);
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
  const startWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
  const today = now.toISOString().slice(0, 10);
  const previous = () => viewMonth === 0 ? (setViewYear((year) => year - 1), setViewMonth(11)) : setViewMonth((monthIndex) => monthIndex - 1);
  const next = () => viewMonth === 11 ? (setViewYear((year) => year + 1), setViewMonth(0)) : setViewMonth((monthIndex) => monthIndex + 1);
  const prevDisabled = viewYear < utcYear - 1 || (viewYear === utcYear - 1 && viewMonth <= utcMonth);
  const nextDisabled = viewYear === utcYear && viewMonth >= utcMonth;
  return <Card className="border-rose-200/60 shadow-sm dark:border-rose-800/40">
    <CardHeader className="pb-2"><div className="flex items-center justify-between gap-2"><CardTitle className="flex items-center gap-2 text-base"><Mastermind className="h-4 w-4 text-rose-600" /> Daily Mastermind</CardTitle><Link href="/mastermind-challenge" className="text-right text-xs text-rose-600 underline underline-offset-2">Play today →</Link></div></CardHeader>
    <CardContent className="space-y-3"><div className="flex items-center justify-between"><button onClick={previous} disabled={prevDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button><p className="text-sm font-semibold">{MONTH_NAMES[viewMonth]} {viewYear}</p><button onClick={next} disabled={nextDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button></div>
      <div className="grid grid-cols-7 gap-1">{WEEKDAYS.map((day) => <div key={day} className="py-1 text-center text-[10px] font-semibold text-muted-foreground">{day}</div>)}{Array.from({ length: startWeekday }, (_, index) => <div key={`empty-${index}`} />)}{Array.from({ length: daysInMonth }, (_, index) => { const day = index + 1; const date = `${month}-${String(day).padStart(2, "0")}`; const done = completed.has(date); const isToday = date === today; const future = date > today; return <div key={day} title={done ? `Completed ${date}` : undefined} className={`aspect-square flex items-center justify-center rounded-full text-xs font-semibold ${done ? "bg-rose-500 text-white" : isToday ? "ring-2 ring-rose-400" : future ? "text-muted-foreground/40" : "text-muted-foreground"}`}>{done ? "🔐" : day}</div>; })}</div>
      <p className="text-center text-[11px] text-muted-foreground">{completed.size} day{completed.size !== 1 ? "s" : ""} completed this month</p>
    </CardContent>
  </Card>;
}

function TypingRushStatsPanel({ profileId }: { profileId: number | null }) {
  const [history, setHistory] = useState(() => getTypingRushHistory(profileId));
  useEffect(() => {
    const refresh = (event?: Event) => {
      const changedProfileId = (event as CustomEvent<number | null> | undefined)?.detail;
      if (changedProfileId === undefined || changedProfileId === (profileId ?? null)) setHistory(getTypingRushHistory(profileId));
    };
    window.addEventListener(TYPING_RUSH_STATS_UPDATED, refresh);
    return () => window.removeEventListener(TYPING_RUSH_STATS_UPDATED, refresh);
  }, [profileId]);

  const stats = summarizeTypingRushStats(history);
  const format = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {profileId && <TypingRushDailyCalendar profileId={profileId} />}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Card className="border-sky-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-sky-100 p-2.5 text-sky-700"><Keyboard className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Rounds played</p><p className="text-2xl font-bold">{stats.totalGames}</p></CardContent></Card>
        <Card className="border-sky-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-sky-100 p-2.5 text-sky-700"><TrendingUp className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Total points</p><p className="text-2xl font-bold">{stats.totalPoints.toLocaleString()}</p></CardContent></Card>
        <Card className="border-sky-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-sky-100 p-2.5 text-sky-700"><Zap className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Best WPM</p><p className="text-2xl font-bold">{stats.bestWpm || "—"}</p></CardContent></Card>
        <Card className="border-sky-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-sky-100 p-2.5 text-sky-700"><Target className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Avg accuracy</p><p className="text-2xl font-bold">{stats.totalGames ? stats.averageAccuracy + "%" : "—"}</p></CardContent></Card>
        <Card className="border-sky-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-sky-100 p-2.5 text-sky-700"><Check className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Prompts typed</p><p className="text-2xl font-bold">{stats.totalPrompts}</p></CardContent></Card>
        <Card className="border-sky-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Flame className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Day streak</p><p className="text-2xl font-bold">{stats.currentStreak}/{stats.bestStreak}</p></CardContent></Card>
      </div>

      <Card className="overflow-hidden border-sky-200/60 dark:border-sky-800/40">
        <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><Trophy className="h-4 w-4 text-sky-600" />Best by level</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {(Object.keys(TYPING_RUSH_LEVELS) as (keyof typeof TYPING_RUSH_LEVELS)[]).map((id) => {
            const level = TYPING_RUSH_LEVELS[id];
            const bestScore = stats.bestPoints[id];
            const bestTime = stats.history.filter((game) => game.difficulty === id && game.won).reduce<number | null>((best, game) => best == null || game.elapsedSeconds < best ? game.elapsedSeconds : best, null);
            return <div key={id} className="flex items-center justify-between rounded-lg border bg-background px-3 py-2.5"><span className="font-medium">{level.label} · {level.description}</span><span className="font-mono text-sm font-bold text-sky-700 dark:text-sky-300">{bestScore != null ? bestScore.toLocaleString() + " pts" : "—"}{bestTime != null ? <span className="ml-2 text-xs font-semibold text-muted-foreground">{format(bestTime)}</span> : null}</span></div>;
          })}
        </CardContent>
      </Card>

      {profileId && <AchievementsCard profileId={profileId} game="typing-rush" />}
    </div>
  );
}

function TypingRushDailyCalendar({ profileId }: { profileId: number }) {
  const now = new Date();
  const utcYear = now.getUTCFullYear();
  const utcMonth = now.getUTCMonth();
  const [viewYear, setViewYear] = useState(utcYear);
  const [viewMonth, setViewMonth] = useState(utcMonth);
  const month = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
  const { data } = useQuery({
    queryKey: [`/api/typing-rush-daily-challenge/history/${profileId}`, month],
    queryFn: () => customFetch<{ month: string; completedDates: string[] }>(`/api/typing-rush-daily-challenge/history/${profileId}?month=${month}`),
    enabled: Boolean(profileId),
  });
  const completed = new Set(data?.completedDates ?? []);
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
  const startWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
  const today = now.toISOString().slice(0, 10);
  const previous = () => viewMonth === 0 ? (setViewYear((year) => year - 1), setViewMonth(11)) : setViewMonth((monthIndex) => monthIndex - 1);
  const next = () => viewMonth === 11 ? (setViewYear((year) => year + 1), setViewMonth(0)) : setViewMonth((monthIndex) => monthIndex + 1);
  const prevDisabled = viewYear < utcYear - 1 || (viewYear === utcYear - 1 && viewMonth <= utcMonth);
  const nextDisabled = viewYear === utcYear && viewMonth >= utcMonth;
  return <Card className="border-sky-200/60 shadow-sm dark:border-sky-800/40">
    <CardHeader className="pb-2"><div className="flex items-center justify-between gap-2"><CardTitle className="flex items-center gap-2 text-base"><Keyboard className="h-4 w-4 text-sky-600" /> Daily Typing Rush</CardTitle><Link href="/typing-rush-challenge" className="text-right text-xs text-sky-600 underline underline-offset-2">Play today →</Link></div></CardHeader>
    <CardContent className="space-y-3"><div className="flex items-center justify-between"><button onClick={previous} disabled={prevDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button><p className="text-sm font-semibold">{MONTH_NAMES[viewMonth]} {viewYear}</p><button onClick={next} disabled={nextDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button></div>
      <div className="grid grid-cols-7 gap-1">{WEEKDAYS.map((day) => <div key={day} className="py-1 text-center text-[10px] font-semibold text-muted-foreground">{day}</div>)}{Array.from({ length: startWeekday }, (_, index) => <div key={`empty-${index}`} />)}{Array.from({ length: daysInMonth }, (_, index) => { const day = index + 1; const date = `${month}-${String(day).padStart(2, "0")}`; const done = completed.has(date); const isToday = date === today; const future = date > today; return <div key={day} title={done ? `Completed ${date}` : undefined} className={`aspect-square flex items-center justify-center rounded-full text-xs font-semibold ${done ? "bg-sky-500 text-white" : isToday ? "ring-2 ring-sky-400" : future ? "text-muted-foreground/40" : "text-muted-foreground"}`}>{done ? "⌨️" : day}</div>; })}</div>
      <p className="text-center text-[11px] text-muted-foreground">{completed.size} day{completed.size !== 1 ? "s" : ""} completed this month</p>
    </CardContent>
  </Card>;
}

function ShikakuStatsPanel({ profileId }: { profileId: number | null }) {
  const [history, setHistory] = useState(() => getShikakuHistory(profileId));
  useEffect(() => {
    const refresh = (event?: Event) => {
      const changedProfileId = (event as CustomEvent<number | null> | undefined)?.detail;
      if (changedProfileId === undefined || changedProfileId === (profileId ?? null)) setHistory(getShikakuHistory(profileId));
    };
    window.addEventListener(SHIKAKU_STATS_UPDATED, refresh);
    return () => window.removeEventListener(SHIKAKU_STATS_UPDATED, refresh);
  }, [profileId]);

  const stats = summarizeShikakuStats(history);
  const format = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const bestMoves = Object.values(stats.bestMoves).filter((v): v is number => v != null);
  const bestTimes = Object.values(stats.bestTimes).filter((v): v is number => v != null);
  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {profileId && <ShikakuDailyCalendar profileId={profileId} />}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Card className="border-sky-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-sky-100 p-2.5 text-sky-700"><Shikaku className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Puzzles solved</p><p className="text-2xl font-bold">{stats.totalGames}</p></CardContent></Card>
        <Card className="border-sky-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Trophy className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Puzzles won</p><p className="text-2xl font-bold">{stats.wins}</p></CardContent></Card>
        <Card className="border-sky-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-sky-100 p-2.5 text-sky-700"><TrendingUp className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Best score</p><p className="text-2xl font-bold">{stats.bestScore.toLocaleString()}</p></CardContent></Card>
        <Card className="border-sky-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-sky-100 p-2.5 text-sky-700"><Check className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fewest rects</p><p className="text-2xl font-bold">{bestMoves.length ? Math.min(...bestMoves) : "—"}</p></CardContent></Card>
        <Card className="border-sky-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-sky-100 p-2.5 text-sky-700"><Clock className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fastest win</p><p className="text-2xl font-bold">{bestTimes.length ? format(Math.min(...bestTimes)) : "—"}</p></CardContent></Card>
        <Card className="border-sky-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Flame className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Day streak</p><p className="text-2xl font-bold">{stats.currentStreak}/{stats.bestStreak}</p></CardContent></Card>
      </div>

      <Card className="overflow-hidden border-sky-200/60 dark:border-sky-800/40">
        <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><Trophy className="h-4 w-4 text-sky-600" />Best by level</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {(Object.keys(SHIKAKU_LEVELS_BY_ID) as (keyof typeof SHIKAKU_LEVELS_BY_ID)[]).map((id) => {
            const level = SHIKAKU_LEVELS_BY_ID[id];
            const bestTime = stats.bestTimes[id];
            const bestMove = stats.bestMoves[id];
            return <div key={id} className="flex items-center justify-between rounded-lg border bg-background px-3 py-2.5"><span className="font-medium">{level.label} · {level.size}×{level.size} · {level.minRects}–{level.maxRects} rectangles · same board · {level.mode === "baby" ? "Starter" : "Game Master"}</span><span className="font-mono text-sm font-bold text-sky-700 dark:text-sky-300">{bestTime != null ? format(bestTime) : "—"}{bestMove != null ? <span className="ml-2 text-xs font-semibold text-muted-foreground">{bestMove} rects</span> : null}</span></div>;
          })}
        </CardContent>
      </Card>

      {profileId && <AchievementsCard profileId={profileId} game="shikaku" />}
    </div>
  );
}

function ShikakuDailyCalendar({ profileId }: { profileId: number }) {
  const now = new Date();
  const utcYear = now.getUTCFullYear();
  const utcMonth = now.getUTCMonth();
  const [viewYear, setViewYear] = useState(utcYear);
  const [viewMonth, setViewMonth] = useState(utcMonth);
  const month = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
  const { data } = useQuery({
    queryKey: [`/api/shikaku-daily-challenge/history/${profileId}`, month],
    queryFn: () => customFetch<{ month: string; completedDates: string[] }>(`/api/shikaku-daily-challenge/history/${profileId}?month=${month}`),
    enabled: Boolean(profileId),
  });
  const completed = new Set(data?.completedDates ?? []);
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
  const startWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
  const today = now.toISOString().slice(0, 10);
  const previous = () => viewMonth === 0 ? (setViewYear((year) => year - 1), setViewMonth(11)) : setViewMonth((monthIndex) => monthIndex - 1);
  const next = () => viewMonth === 11 ? (setViewYear((year) => year + 1), setViewMonth(0)) : setViewMonth((monthIndex) => monthIndex + 1);
  const prevDisabled = viewYear < utcYear - 1 || (viewYear === utcYear - 1 && viewMonth <= utcMonth);
  const nextDisabled = viewYear === utcYear && viewMonth >= utcMonth;
  return <Card className="border-sky-200/60 shadow-sm dark:border-sky-800/40">
    <CardHeader className="pb-2"><div className="flex items-center justify-between gap-2"><CardTitle className="flex items-center gap-2 text-base"><Shikaku className="h-4 w-4 text-sky-600" /> Daily Shikaku</CardTitle><Link href="/shikaku-challenge" className="text-right text-xs text-sky-600 underline underline-offset-2">Play today →</Link></div></CardHeader>
    <CardContent className="space-y-3"><div className="flex items-center justify-between"><button onClick={previous} disabled={prevDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button><p className="text-sm font-semibold">{MONTH_NAMES[viewMonth]} {viewYear}</p><button onClick={next} disabled={nextDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button></div>
      <div className="grid grid-cols-7 gap-1">{WEEKDAYS.map((day) => <div key={day} className="py-1 text-center text-[10px] font-semibold text-muted-foreground">{day}</div>)}{Array.from({ length: startWeekday }, (_, index) => <div key={`empty-${index}`} />)}{Array.from({ length: daysInMonth }, (_, index) => { const day = index + 1; const date = `${month}-${String(day).padStart(2, "0")}`; const done = completed.has(date); const isToday = date === today; const future = date > today; return <div key={day} title={done ? `Completed ${date}` : undefined} className={`aspect-square flex items-center justify-center rounded-full text-xs font-semibold ${done ? "bg-sky-500 text-white" : isToday ? "ring-2 ring-sky-400" : future ? "text-muted-foreground/40" : "text-muted-foreground"}`}>{done ? "🧩" : day}</div>; })}</div>
      <p className="text-center text-[11px] text-muted-foreground">{completed.size} day{completed.size !== 1 ? "s" : ""} completed this month</p>
    </CardContent>
  </Card>;
}

function RingSortStatsPanel({ profileId }: { profileId: number | null }) {
  const [history, setHistory] = useState(() => getRingSortHistory(profileId));
  useEffect(() => {
    const refresh = (event?: Event) => {
      const changedProfileId = (event as CustomEvent<number | null> | undefined)?.detail;
      if (changedProfileId === undefined || changedProfileId === (profileId ?? null)) setHistory(getRingSortHistory(profileId));
    };
    window.addEventListener(RING_SORT_STATS_UPDATED, refresh);
    return () => window.removeEventListener(RING_SORT_STATS_UPDATED, refresh);
  }, [profileId]);

  const stats = summarizeRingSortStats(history);
  const format = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const bestMoves = Object.values(stats.bestMoves).filter((v): v is number => v != null);
  const bestTimes = Object.values(stats.bestTimes).filter((v): v is number => v != null);
  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {profileId && <RingSortDailyCalendar profileId={profileId} />}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Card className="border-violet-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-violet-100 p-2.5 text-violet-700"><RingSort className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Puzzles solved</p><p className="text-2xl font-bold">{stats.totalGames}</p></CardContent></Card>
        <Card className="border-violet-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Trophy className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Puzzles won</p><p className="text-2xl font-bold">{stats.wins}</p></CardContent></Card>
        <Card className="border-violet-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-violet-100 p-2.5 text-violet-700"><TrendingUp className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Best score</p><p className="text-2xl font-bold">{stats.bestScore.toLocaleString()}</p></CardContent></Card>
        <Card className="border-violet-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-violet-100 p-2.5 text-violet-700"><Check className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fewest moves</p><p className="text-2xl font-bold">{bestMoves.length ? Math.min(...bestMoves) : "—"}</p></CardContent></Card>
        <Card className="border-violet-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-violet-100 p-2.5 text-violet-700"><Clock className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fastest win</p><p className="text-2xl font-bold">{bestTimes.length ? format(Math.min(...bestTimes)) : "—"}</p></CardContent></Card>
        <Card className="border-violet-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Flame className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Day streak</p><p className="text-2xl font-bold">{stats.currentStreak}/{stats.bestStreak}</p></CardContent></Card>
      </div>

      <Card className="overflow-hidden border-violet-200/60 dark:border-violet-800/40">
        <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><Trophy className="h-4 w-4 text-violet-600" />Best by level</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {(Object.keys(RING_SORT_LEVELS) as (keyof typeof RING_SORT_LEVELS)[]).map((difficulty) => {
            const bestTime = stats.bestTimes[difficulty];
            const bestMove = stats.bestMoves[difficulty];
            return <div key={difficulty} className="flex items-center justify-between rounded-lg border bg-background px-3 py-2.5"><span className="font-medium">{RING_SORT_LEVELS[difficulty].label} · {RING_SORT_LEVELS[difficulty].colors} colors · {RING_SORT_LEVELS[difficulty].pegs} pegs · same board · {RING_SORT_LEVELS[difficulty].mode === "baby" ? "Starter" : "Game Master"}</span><span className="font-mono text-sm font-bold text-violet-700 dark:text-violet-300">{bestTime != null ? format(bestTime) : "—"}{bestMove != null ? <span className="ml-2 text-xs font-semibold text-muted-foreground">{bestMove} moves</span> : null}</span></div>;
          })}
        </CardContent>
      </Card>

      {profileId && <AchievementsCard profileId={profileId} game="ring-sort" />}
    </div>
  );
}

function RingSortDailyCalendar({ profileId }: { profileId: number }) {
  const now = new Date();
  const utcYear = now.getUTCFullYear();
  const utcMonth = now.getUTCMonth();
  const [viewYear, setViewYear] = useState(utcYear);
  const [viewMonth, setViewMonth] = useState(utcMonth);
  const month = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
  const { data } = useQuery({
    queryKey: [`/api/ring-sort-daily-challenge/history/${profileId}`, month],
    queryFn: () => customFetch<{ month: string; completedDates: string[] }>(`/api/ring-sort-daily-challenge/history/${profileId}?month=${month}`),
    enabled: Boolean(profileId),
  });
  const completed = new Set(data?.completedDates ?? []);
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
  const startWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
  const today = now.toISOString().slice(0, 10);
  const previous = () => viewMonth === 0 ? (setViewYear((year) => year - 1), setViewMonth(11)) : setViewMonth((monthIndex) => monthIndex - 1);
  const next = () => viewMonth === 11 ? (setViewYear((year) => year + 1), setViewMonth(0)) : setViewMonth((monthIndex) => monthIndex + 1);
  const prevDisabled = viewYear < utcYear - 1 || (viewYear === utcYear - 1 && viewMonth <= utcMonth);
  const nextDisabled = viewYear === utcYear && viewMonth >= utcMonth;
  return <Card className="border-violet-200/60 shadow-sm dark:border-violet-800/40">
    <CardHeader className="pb-2"><div className="flex items-center justify-between gap-2"><CardTitle className="flex items-center gap-2 text-base"><RingSort className="h-4 w-4 text-violet-600" /> Daily Ring Sort</CardTitle><Link href="/ring-sort-challenge" className="text-right text-xs text-violet-600 underline underline-offset-2">Play today →</Link></div></CardHeader>
    <CardContent className="space-y-3"><div className="flex items-center justify-between"><button onClick={previous} disabled={prevDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button><p className="text-sm font-semibold">{MONTH_NAMES[viewMonth]} {viewYear}</p><button onClick={next} disabled={nextDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button></div>
      <div className="grid grid-cols-7 gap-1">{WEEKDAYS.map((day) => <div key={day} className="py-1 text-center text-[10px] font-semibold text-muted-foreground">{day}</div>)}{Array.from({ length: startWeekday }, (_, index) => <div key={`empty-${index}`} />)}{Array.from({ length: daysInMonth }, (_, index) => { const day = index + 1; const date = `${month}-${String(day).padStart(2, "0")}`; const done = completed.has(date); const isToday = date === today; const future = date > today; return <div key={day} title={done ? `Completed ${date}` : undefined} className={`aspect-square flex items-center justify-center rounded-full text-xs font-semibold ${done ? "bg-violet-500 text-white" : isToday ? "ring-2 ring-violet-400" : future ? "text-muted-foreground/40" : "text-muted-foreground"}`}>{done ? "💍" : day}</div>; })}</div>
      <p className="text-center text-[11px] text-muted-foreground">{completed.size} day{completed.size !== 1 ? "s" : ""} completed this month</p>
    </CardContent>
  </Card>;
}

function BoltSortStatsPanel({ profileId }: { profileId: number | null }) {
  const [history, setHistory] = useState(() => getBoltSortHistory(profileId));
  useEffect(() => {
    const refresh = (event?: Event) => {
      const changedProfileId = (event as CustomEvent<number | null> | undefined)?.detail;
      if (changedProfileId === undefined || changedProfileId === (profileId ?? null)) setHistory(getBoltSortHistory(profileId));
    };
    window.addEventListener(BOLT_SORT_STATS_UPDATED, refresh);
    return () => window.removeEventListener(BOLT_SORT_STATS_UPDATED, refresh);
  }, [profileId]);

  const stats = summarizeBoltSortStats(history);
  const format = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const bestMoves = Object.values(stats.bestMoves).filter((v): v is number => v != null);
  const bestTimes = Object.values(stats.bestTimes).filter((v): v is number => v != null);
  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {profileId && <BoltSortDailyCalendar profileId={profileId} />}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Card className="border-orange-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-orange-100 p-2.5 text-orange-700"><BoltSort className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Puzzles solved</p><p className="text-2xl font-bold">{stats.totalGames}</p></CardContent></Card>
        <Card className="border-orange-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Trophy className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Puzzles won</p><p className="text-2xl font-bold">{stats.wins}</p></CardContent></Card>
        <Card className="border-orange-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-orange-100 p-2.5 text-orange-700"><TrendingUp className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Best score</p><p className="text-2xl font-bold">{stats.bestScore.toLocaleString()}</p></CardContent></Card>
        <Card className="border-orange-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-orange-100 p-2.5 text-orange-700"><Check className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fewest moves</p><p className="text-2xl font-bold">{bestMoves.length ? Math.min(...bestMoves) : "—"}</p></CardContent></Card>
        <Card className="border-orange-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-orange-100 p-2.5 text-orange-700"><Clock className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fastest win</p><p className="text-2xl font-bold">{bestTimes.length ? format(Math.min(...bestTimes)) : "—"}</p></CardContent></Card>
        <Card className="border-orange-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Flame className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Day streak</p><p className="text-2xl font-bold">{stats.currentStreak}/{stats.bestStreak}</p></CardContent></Card>
      </div>

      <Card className="overflow-hidden border-orange-200/60 dark:border-orange-800/40">
        <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><Trophy className="h-4 w-4 text-orange-600" />Best by level</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {(Object.keys(BOLT_SORT_LEVELS) as (keyof typeof BOLT_SORT_LEVELS)[]).map((difficulty) => {
            const bestTime = stats.bestTimes[difficulty];
            const bestMove = stats.bestMoves[difficulty];
            return <div key={difficulty} className="flex items-center justify-between rounded-lg border bg-background px-3 py-2.5"><span className="font-medium">{BOLT_SORT_LEVELS[difficulty].label} · {BOLT_SORT_LEVELS[difficulty].colors} colors · {BOLT_SORT_LEVELS[difficulty].pegs} pegs · same board · {BOLT_SORT_LEVELS[difficulty].mode === "baby" ? "Starter" : "Game Master"}</span><span className="font-mono text-sm font-bold text-orange-700 dark:text-orange-300">{bestTime != null ? format(bestTime) : "—"}{bestMove != null ? <span className="ml-2 text-xs font-semibold text-muted-foreground">{bestMove} moves</span> : null}</span></div>;
          })}
        </CardContent>
      </Card>

      {profileId && <AchievementsCard profileId={profileId} game="bolt-sort" />}
    </div>
  );
}

function BoltSortDailyCalendar({ profileId }: { profileId: number }) {
  const now = new Date();
  const utcYear = now.getUTCFullYear();
  const utcMonth = now.getUTCMonth();
  const [viewYear, setViewYear] = useState(utcYear);
  const [viewMonth, setViewMonth] = useState(utcMonth);
  const month = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
  const { data } = useQuery({
    queryKey: [`/api/bolt-sort-daily-challenge/history/${profileId}`, month],
    queryFn: () => customFetch<{ month: string; completedDates: string[] }>(`/api/bolt-sort-daily-challenge/history/${profileId}?month=${month}`),
    enabled: Boolean(profileId),
  });
  const completed = new Set(data?.completedDates ?? []);
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
  const startWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
  const today = now.toISOString().slice(0, 10);
  const previous = () => viewMonth === 0 ? (setViewYear((year) => year - 1), setViewMonth(11)) : setViewMonth((monthIndex) => monthIndex - 1);
  const next = () => viewMonth === 11 ? (setViewYear((year) => year + 1), setViewMonth(0)) : setViewMonth((monthIndex) => monthIndex + 1);
  const prevDisabled = viewYear < utcYear - 1 || (viewYear === utcYear - 1 && viewMonth <= utcMonth);
  const nextDisabled = viewYear === utcYear && viewMonth >= utcMonth;
  return <Card className="border-orange-200/60 shadow-sm dark:border-orange-800/40">
    <CardHeader className="pb-2"><div className="flex items-center justify-between gap-2"><CardTitle className="flex items-center gap-2 text-base"><BoltSort className="h-4 w-4 text-orange-600" /> Daily Bolt Sort</CardTitle><Link href="/bolt-sort-challenge" className="text-right text-xs text-orange-600 underline underline-offset-2">Play today →</Link></div></CardHeader>
    <CardContent className="space-y-3"><div className="flex items-center justify-between"><button onClick={previous} disabled={prevDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button><p className="text-sm font-semibold">{MONTH_NAMES[viewMonth]} {viewYear}</p><button onClick={next} disabled={nextDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button></div>
      <div className="grid grid-cols-7 gap-1">{WEEKDAYS.map((day) => <div key={day} className="py-1 text-center text-[10px] font-semibold text-muted-foreground">{day}</div>)}{Array.from({ length: startWeekday }, (_, index) => <div key={`empty-${index}`} />)}{Array.from({ length: daysInMonth }, (_, index) => { const day = index + 1; const date = `${month}-${String(day).padStart(2, "0")}`; const done = completed.has(date); const isToday = date === today; const future = date > today; return <div key={day} title={done ? `Completed ${date}` : undefined} className={`aspect-square flex items-center justify-center rounded-full text-xs font-semibold ${done ? "bg-orange-500 text-white" : isToday ? "ring-2 ring-orange-400" : future ? "text-muted-foreground/40" : "text-muted-foreground"}`}>{done ? "🔩" : day}</div>; })}</div>
      <p className="text-center text-[11px] text-muted-foreground">{completed.size} day{completed.size !== 1 ? "s" : ""} completed this month</p>
    </CardContent>
  </Card>;
}

function ParkingLotStatsPanel({ profileId }: { profileId: number | null }) {
  const [history, setHistory] = useState(() => getParkingLotHistory(profileId));
  useEffect(() => {
    const refresh = (event?: Event) => {
      const changedProfileId = (event as CustomEvent<number | null> | undefined)?.detail;
      if (changedProfileId === undefined || changedProfileId === (profileId ?? null)) setHistory(getParkingLotHistory(profileId));
    };
    window.addEventListener(PARKING_LOT_STATS_UPDATED, refresh);
    return () => window.removeEventListener(PARKING_LOT_STATS_UPDATED, refresh);
  }, [profileId]);

  const stats = summarizeParkingLotStats(history);
  const format = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const bestMoves = Object.values(stats.bestMoves).filter((v): v is number => v != null);
  const bestTimes = Object.values(stats.bestTimes).filter((v): v is number => v != null);
  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {profileId && <ParkingLotDailyCalendar profileId={profileId} />}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Card className="border-orange-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-orange-100 p-2.5 text-orange-700"><ParkingLot className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Puzzles solved</p><p className="text-2xl font-bold">{stats.totalGames}</p></CardContent></Card>
        <Card className="border-orange-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Trophy className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Puzzles won</p><p className="text-2xl font-bold">{stats.wins}</p></CardContent></Card>
        <Card className="border-orange-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-orange-100 p-2.5 text-orange-700"><TrendingUp className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Best score</p><p className="text-2xl font-bold">{stats.bestScore.toLocaleString()}</p></CardContent></Card>
        <Card className="border-orange-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-orange-100 p-2.5 text-orange-700"><Check className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fewest moves</p><p className="text-2xl font-bold">{bestMoves.length ? Math.min(...bestMoves) : "—"}</p></CardContent></Card>
        <Card className="border-orange-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-orange-100 p-2.5 text-orange-700"><Clock className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fastest win</p><p className="text-2xl font-bold">{bestTimes.length ? format(Math.min(...bestTimes)) : "—"}</p></CardContent></Card>
        <Card className="border-orange-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Flame className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Day streak</p><p className="text-2xl font-bold">{stats.currentStreak}/{stats.bestStreak}</p></CardContent></Card>
      </div>

      <Card className="overflow-hidden border-orange-200/60 dark:border-orange-800/40">
        <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><Trophy className="h-4 w-4 text-orange-600" />Best by level</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {(Object.keys(PARKING_LOT_LEVELS) as (keyof typeof PARKING_LOT_LEVELS)[]).map((difficulty) => {
            const bestTime = stats.bestTimes[difficulty];
            const bestMove = stats.bestMoves[difficulty];
            return <div key={difficulty} className="flex items-center justify-between rounded-lg border bg-background px-3 py-2.5"><span className="font-medium">{PARKING_LOT_LEVELS[difficulty].label} · {PARKING_LOT_LEVELS[difficulty].size}×{PARKING_LOT_LEVELS[difficulty].size} · {PARKING_LOT_LEVELS[difficulty].vehicles} vehicles · same board · {PARKING_LOT_LEVELS[difficulty].mode === "baby" ? "Starter" : "Game Master"}</span><span className="font-mono text-sm font-bold text-orange-700 dark:text-orange-300">{bestTime != null ? format(bestTime) : "—"}{bestMove != null ? <span className="ml-2 text-xs font-semibold text-muted-foreground">{bestMove} moves</span> : null}</span></div>;
          })}
        </CardContent>
      </Card>

      {profileId && <AchievementsCard profileId={profileId} game="parking-lot" />}
    </div>
  );
}

function ParkingLotDailyCalendar({ profileId }: { profileId: number }) {
  const now = new Date();
  const utcYear = now.getUTCFullYear();
  const utcMonth = now.getUTCMonth();
  const [viewYear, setViewYear] = useState(utcYear);
  const [viewMonth, setViewMonth] = useState(utcMonth);
  const month = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
  const { data } = useQuery({
    queryKey: [`/api/parking-lot-daily-challenge/history/${profileId}`, month],
    queryFn: () => customFetch<{ month: string; completedDates: string[] }>(`/api/parking-lot-daily-challenge/history/${profileId}?month=${month}`),
    enabled: Boolean(profileId),
  });
  const completed = new Set(data?.completedDates ?? []);
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
  const startWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
  const today = now.toISOString().slice(0, 10);
  const previous = () => viewMonth === 0 ? (setViewYear((year) => year - 1), setViewMonth(11)) : setViewMonth((monthIndex) => monthIndex - 1);
  const next = () => viewMonth === 11 ? (setViewYear((year) => year + 1), setViewMonth(0)) : setViewMonth((monthIndex) => monthIndex + 1);
  const prevDisabled = viewYear < utcYear - 1 || (viewYear === utcYear - 1 && viewMonth <= utcMonth);
  const nextDisabled = viewYear === utcYear && viewMonth >= utcMonth;
  return <Card className="border-orange-200/60 shadow-sm dark:border-orange-800/40">
    <CardHeader className="pb-2"><div className="flex items-center justify-between gap-2"><CardTitle className="flex items-center gap-2 text-base"><ParkingLot className="h-4 w-4 text-orange-600" /> Daily Parking Lot</CardTitle><Link href="/parking-lot-challenge" className="text-right text-xs text-orange-600 underline underline-offset-2">Play today →</Link></div></CardHeader>
    <CardContent className="space-y-3"><div className="flex items-center justify-between"><button onClick={previous} disabled={prevDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button><p className="text-sm font-semibold">{MONTH_NAMES[viewMonth]} {viewYear}</p><button onClick={next} disabled={nextDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button></div>
      <div className="grid grid-cols-7 gap-1">{WEEKDAYS.map((day) => <div key={day} className="py-1 text-center text-[10px] font-semibold text-muted-foreground">{day}</div>)}{Array.from({ length: startWeekday }, (_, index) => <div key={`empty-${index}`} />)}{Array.from({ length: daysInMonth }, (_, index) => { const day = index + 1; const date = `${month}-${String(day).padStart(2, "0")}`; const done = completed.has(date); const isToday = date === today; const future = date > today; return <div key={day} title={done ? `Completed ${date}` : undefined} className={`aspect-square flex items-center justify-center rounded-full text-xs font-semibold ${done ? "bg-orange-500 text-white" : isToday ? "ring-2 ring-orange-400" : future ? "text-muted-foreground/40" : "text-muted-foreground"}`}>{done ? "🚗" : day}</div>; })}</div>
      <p className="text-center text-[11px] text-muted-foreground">{completed.size} day{completed.size !== 1 ? "s" : ""} completed this month</p>
    </CardContent>
  </Card>;
}


function TrafficJamStatsPanel({ profileId }: { profileId: number | null }) {
  const [history, setHistory] = useState(() => getTrafficJamHistory(profileId));
  useEffect(() => {
    const refresh = (event?: Event) => {
      const changedProfileId = (event as CustomEvent<number | null> | undefined)?.detail;
      if (changedProfileId === undefined || changedProfileId === (profileId ?? null)) setHistory(getTrafficJamHistory(profileId));
    };
    window.addEventListener(TRAFFIC_JAM_STATS_UPDATED, refresh);
    return () => window.removeEventListener(TRAFFIC_JAM_STATS_UPDATED, refresh);
  }, [profileId]);

  const stats = summarizeTrafficJamStats(history);
  const format = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const bestMoves = Object.values(stats.bestMoves).filter((v): v is number => v != null);
  const bestTimes = Object.values(stats.bestTimes).filter((v): v is number => v != null);
  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {profileId && <TrafficJamDailyCalendar profileId={profileId} />}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Card className="border-red-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-red-100 p-2.5 text-red-700"><TrafficJam className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Puzzles solved</p><p className="text-2xl font-bold">{stats.totalGames}</p></CardContent></Card>
        <Card className="border-red-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Trophy className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Puzzles won</p><p className="text-2xl font-bold">{stats.wins}</p></CardContent></Card>
        <Card className="border-red-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-red-100 p-2.5 text-red-700"><TrendingUp className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Best score</p><p className="text-2xl font-bold">{stats.bestScore.toLocaleString()}</p></CardContent></Card>
        <Card className="border-red-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-red-100 p-2.5 text-red-700"><Check className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fewest moves</p><p className="text-2xl font-bold">{bestMoves.length ? Math.min(...bestMoves) : "—"}</p></CardContent></Card>
        <Card className="border-red-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-red-100 p-2.5 text-red-700"><Clock className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fastest win</p><p className="text-2xl font-bold">{bestTimes.length ? format(Math.min(...bestTimes)) : "—"}</p></CardContent></Card>
        <Card className="border-red-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Flame className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Day streak</p><p className="text-2xl font-bold">{stats.currentStreak}/{stats.bestStreak}</p></CardContent></Card>
      </div>

      <Card className="overflow-hidden border-red-200/60 dark:border-red-800/40">
        <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><Trophy className="h-4 w-4 text-red-600" />Best by level</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {(Object.keys(TRAFFIC_JAM_LEVELS) as (keyof typeof TRAFFIC_JAM_LEVELS)[]).map((difficulty) => {
            const bestTime = stats.bestTimes[difficulty];
            const bestMove = stats.bestMoves[difficulty];
            return <div key={difficulty} className="flex items-center justify-between rounded-lg border bg-background px-3 py-2.5"><span className="font-medium">{TRAFFIC_JAM_LEVELS[difficulty].label} · {TRAFFIC_JAM_LEVELS[difficulty].size}×{TRAFFIC_JAM_LEVELS[difficulty].size} · {TRAFFIC_JAM_LEVELS[difficulty].cars} cars · same board · {TRAFFIC_JAM_LEVELS[difficulty].mode === "baby" ? "Starter" : "Game Master"}</span><span className="font-mono text-sm font-bold text-red-700 dark:text-red-300">{bestTime != null ? format(bestTime) : "—"}{bestMove != null ? <span className="ml-2 text-xs font-semibold text-muted-foreground">{bestMove} moves</span> : null}</span></div>;
          })}
        </CardContent>
      </Card>

      {profileId && <AchievementsCard profileId={profileId} game="traffic-jam" />}
    </div>
  );
}

function TrafficJamDailyCalendar({ profileId }: { profileId: number }) {
  const now = new Date();
  const utcYear = now.getUTCFullYear();
  const utcMonth = now.getUTCMonth();
  const [viewYear, setViewYear] = useState(utcYear);
  const [viewMonth, setViewMonth] = useState(utcMonth);
  const month = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
  const { data } = useQuery({
    queryKey: [`/api/traffic-jam-daily-challenge/history/${profileId}`, month],
    queryFn: () => customFetch<{ month: string; completedDates: string[] }>(`/api/traffic-jam-daily-challenge/history/${profileId}?month=${month}`),
    enabled: Boolean(profileId),
  });
  const completed = new Set(data?.completedDates ?? []);
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
  const startWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
  const today = now.toISOString().slice(0, 10);
  const previous = () => viewMonth === 0 ? (setViewYear((year) => year - 1), setViewMonth(11)) : setViewMonth((monthIndex) => monthIndex - 1);
  const next = () => viewMonth === 11 ? (setViewYear((year) => year + 1), setViewMonth(0)) : setViewMonth((monthIndex) => monthIndex + 1);
  const prevDisabled = viewYear < utcYear - 1 || (viewYear === utcYear - 1 && viewMonth <= utcMonth);
  const nextDisabled = viewYear === utcYear && viewMonth >= utcMonth;
  return <Card className="border-red-200/60 shadow-sm dark:border-red-800/40">
    <CardHeader className="pb-2"><div className="flex items-center justify-between gap-2"><CardTitle className="flex items-center gap-2 text-base"><TrafficJam className="h-4 w-4 text-red-600" /> Daily Traffic Jam</CardTitle><Link href="/traffic-jam-challenge" className="text-right text-xs text-red-600 underline underline-offset-2">Play today →</Link></div></CardHeader>
    <CardContent className="space-y-3"><div className="flex items-center justify-between"><button onClick={previous} disabled={prevDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button><p className="text-sm font-semibold">{MONTH_NAMES[viewMonth]} {viewYear}</p><button onClick={next} disabled={nextDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button></div>
      <div className="grid grid-cols-7 gap-1">{WEEKDAYS.map((day) => <div key={day} className="py-1 text-center text-[10px] font-semibold text-muted-foreground">{day}</div>)}{Array.from({ length: startWeekday }, (_, index) => <div key={`empty-${index}`} />)}{Array.from({ length: daysInMonth }, (_, index) => { const day = index + 1; const date = `${month}-${String(day).padStart(2, "0")}`; const done = completed.has(date); const isToday = date === today; const future = date > today; return <div key={day} title={done ? `Completed ${date}` : undefined} className={`aspect-square flex items-center justify-center rounded-full text-xs font-semibold ${done ? "bg-red-500 text-white" : isToday ? "ring-2 ring-red-400" : future ? "text-muted-foreground/40" : "text-muted-foreground"}`}>{done ? "🔩" : day}</div>; })}</div>
      <p className="text-center text-[11px] text-muted-foreground">{completed.size} day{completed.size !== 1 ? "s" : ""} completed this month</p>
    </CardContent>
  </Card>;
}


function AnimalEscapeStatsPanel({ profileId }: { profileId: number | null }) {
  const [history, setHistory] = useState(() => getAnimalEscapeHistory(profileId));
  useEffect(() => {
    const refresh = (event?: Event) => {
      const changedProfileId = (event as CustomEvent<number | null> | undefined)?.detail;
      if (changedProfileId === undefined || changedProfileId === (profileId ?? null)) setHistory(getAnimalEscapeHistory(profileId));
    };
    window.addEventListener(ANIMAL_ESCAPE_STATS_UPDATED, refresh);
    return () => window.removeEventListener(ANIMAL_ESCAPE_STATS_UPDATED, refresh);
  }, [profileId]);

  const stats = summarizeAnimalEscapeStats(history);
  const format = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const bestMoves = Object.values(stats.bestMoves).filter((v): v is number => v != null);
  const bestTimes = Object.values(stats.bestTimes).filter((v): v is number => v != null);
  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {profileId && <AnimalEscapeDailyCalendar profileId={profileId} />}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Card className="border-amber-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><AnimalEscape className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Puzzles solved</p><p className="text-2xl font-bold">{stats.totalGames}</p></CardContent></Card>
        <Card className="border-amber-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Trophy className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Puzzles won</p><p className="text-2xl font-bold">{stats.wins}</p></CardContent></Card>
        <Card className="border-amber-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><TrendingUp className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Best score</p><p className="text-2xl font-bold">{stats.bestScore.toLocaleString()}</p></CardContent></Card>
        <Card className="border-amber-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Check className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fewest moves</p><p className="text-2xl font-bold">{bestMoves.length ? Math.min(...bestMoves) : "—"}</p></CardContent></Card>
        <Card className="border-amber-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Clock className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fastest win</p><p className="text-2xl font-bold">{bestTimes.length ? format(Math.min(...bestTimes)) : "—"}</p></CardContent></Card>
        <Card className="border-amber-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Flame className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Day streak</p><p className="text-2xl font-bold">{stats.currentStreak}/{stats.bestStreak}</p></CardContent></Card>
      </div>

      <Card className="overflow-hidden border-amber-200/60 dark:border-amber-800/40">
        <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><Trophy className="h-4 w-4 text-amber-600" />Best by level</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {(Object.keys(ANIMAL_ESCAPE_LEVELS) as (keyof typeof ANIMAL_ESCAPE_LEVELS)[]).map((difficulty) => {
            const bestTime = stats.bestTimes[difficulty];
            const bestMove = stats.bestMoves[difficulty];
            return <div key={difficulty} className="flex items-center justify-between rounded-lg border bg-background px-3 py-2.5"><span className="font-medium">{ANIMAL_ESCAPE_LEVELS[difficulty].label} · {ANIMAL_ESCAPE_LEVELS[difficulty].size}×{ANIMAL_ESCAPE_LEVELS[difficulty].size} · {ANIMAL_ESCAPE_LEVELS[difficulty].animals} animals · same board · {ANIMAL_ESCAPE_LEVELS[difficulty].mode === "baby" ? "Starter" : "Game Master"}</span><span className="font-mono text-sm font-bold text-amber-700 dark:text-amber-300">{bestTime != null ? format(bestTime) : "—"}{bestMove != null ? <span className="ml-2 text-xs font-semibold text-muted-foreground">{bestMove} moves</span> : null}</span></div>;
          })}
        </CardContent>
      </Card>

      {profileId && <AchievementsCard profileId={profileId} game="animal-escape" />}
    </div>
  );
}

function AnimalEscapeDailyCalendar({ profileId }: { profileId: number }) {
  const now = new Date();
  const utcYear = now.getUTCFullYear();
  const utcMonth = now.getUTCMonth();
  const [viewYear, setViewYear] = useState(utcYear);
  const [viewMonth, setViewMonth] = useState(utcMonth);
  const month = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
  const { data } = useQuery({
    queryKey: [`/api/animal-escape-daily-challenge/history/${profileId}`, month],
    queryFn: () => customFetch<{ month: string; completedDates: string[] }>(`/api/animal-escape-daily-challenge/history/${profileId}?month=${month}`),
    enabled: Boolean(profileId),
  });
  const completed = new Set(data?.completedDates ?? []);
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
  const startWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
  const today = now.toISOString().slice(0, 10);
  const previous = () => viewMonth === 0 ? (setViewYear((year) => year - 1), setViewMonth(11)) : setViewMonth((monthIndex) => monthIndex - 1);
  const next = () => viewMonth === 11 ? (setViewYear((year) => year + 1), setViewMonth(0)) : setViewMonth((monthIndex) => monthIndex + 1);
  const prevDisabled = viewYear < utcYear - 1 || (viewYear === utcYear - 1 && viewMonth <= utcMonth);
  const nextDisabled = viewYear === utcYear && viewMonth >= utcMonth;
  return <Card className="border-amber-200/60 shadow-sm dark:border-amber-800/40">
    <CardHeader className="pb-2"><div className="flex items-center justify-between gap-2"><CardTitle className="flex items-center gap-2 text-base"><AnimalEscape className="h-4 w-4 text-amber-600" /> Daily Animal Escape</CardTitle><Link href="/animal-escape-challenge" className="text-right text-xs text-amber-600 underline underline-offset-2">Play today →</Link></div></CardHeader>
    <CardContent className="space-y-3"><div className="flex items-center justify-between"><button onClick={previous} disabled={prevDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button><p className="text-sm font-semibold">{MONTH_NAMES[viewMonth]} {viewYear}</p><button onClick={next} disabled={nextDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button></div>
      <div className="grid grid-cols-7 gap-1">{WEEKDAYS.map((day) => <div key={day} className="py-1 text-center text-[10px] font-semibold text-muted-foreground">{day}</div>)}{Array.from({ length: startWeekday }, (_, index) => <div key={`empty-${index}`} />)}{Array.from({ length: daysInMonth }, (_, index) => { const day = index + 1; const date = `${month}-${String(day).padStart(2, "0")}`; const done = completed.has(date); const isToday = date === today; const future = date > today; return <div key={day} title={done ? `Completed ${date}` : undefined} className={`aspect-square flex items-center justify-center rounded-full text-xs font-semibold ${done ? "bg-amber-500 text-white" : isToday ? "ring-2 ring-amber-400" : future ? "text-muted-foreground/40" : "text-muted-foreground"}`}>{done ? "🐾" : day}</div>; })}</div>
      <p className="text-center text-[11px] text-muted-foreground">{completed.size} day{completed.size !== 1 ? "s" : ""} completed this month</p>
    </CardContent>
  </Card>;
}

function LightConnectStatsPanel({ profileId }: { profileId: number | null }) {
  const [history, setHistory] = useState(() => getLightConnectHistory(profileId));
  useEffect(() => {
    const refresh = (event?: Event) => {
      const changedProfileId = (event as CustomEvent<number | null> | undefined)?.detail;
      if (changedProfileId === undefined || changedProfileId === (profileId ?? null)) setHistory(getLightConnectHistory(profileId));
    };
    window.addEventListener(LIGHT_CONNECT_STATS_UPDATED, refresh);
    return () => window.removeEventListener(LIGHT_CONNECT_STATS_UPDATED, refresh);
  }, [profileId]);

  const stats = summarizeLightConnectStats(history);
  const format = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const bestMoves = Object.values(stats.bestMoves).filter((v): v is number => v != null);
  const bestTimes = Object.values(stats.bestTimes).filter((v): v is number => v != null);
  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {profileId && <LightConnectDailyCalendar profileId={profileId} />}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Card className="border-amber-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><LightConnect className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Boards solved</p><p className="text-2xl font-bold">{stats.totalGames}</p></CardContent></Card>
        <Card className="border-amber-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Trophy className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Boards won</p><p className="text-2xl font-bold">{stats.wins}</p></CardContent></Card>
        <Card className="border-amber-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><TrendingUp className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Best score</p><p className="text-2xl font-bold">{stats.bestScore.toLocaleString()}</p></CardContent></Card>
        <Card className="border-amber-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Check className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fewest moves</p><p className="text-2xl font-bold">{bestMoves.length ? Math.min(...bestMoves) : "—"}</p></CardContent></Card>
        <Card className="border-amber-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Clock className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fastest win</p><p className="text-2xl font-bold">{bestTimes.length ? format(Math.min(...bestTimes)) : "—"}</p></CardContent></Card>
        <Card className="border-amber-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Flame className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Day streak</p><p className="text-2xl font-bold">{stats.currentStreak}/{stats.bestStreak}</p></CardContent></Card>
      </div>

      <Card className="overflow-hidden border-amber-200/60 dark:border-amber-800/40">
        <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><Trophy className="h-4 w-4 text-amber-600" />Best by level</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {(Object.keys(LIGHT_CONNECT_LEVELS) as (keyof typeof LIGHT_CONNECT_LEVELS)[]).map((difficulty) => {
            const bestTime = stats.bestTimes[difficulty];
            const bestMove = stats.bestMoves[difficulty];
            return <div key={difficulty} className="flex items-center justify-between rounded-lg border bg-background px-3 py-2.5"><span className="font-medium">{LIGHT_CONNECT_LEVELS[difficulty].label} · {LIGHT_CONNECT_LEVELS[difficulty].size}×{LIGHT_CONNECT_LEVELS[difficulty].size} · {LIGHT_CONNECT_LEVELS[difficulty].lights} 💡 · {LIGHT_CONNECT_LEVELS[difficulty].mode === "baby" ? "Starter" : "Game Master"}</span><span className="font-mono text-sm font-bold text-amber-700 dark:text-amber-300">{bestTime != null ? format(bestTime) : "—"}{bestMove != null ? <span className="ml-2 text-xs font-semibold text-muted-foreground">{bestMove} moves</span> : null}</span></div>;
          })}
        </CardContent>
      </Card>

      {profileId && <AchievementsCard profileId={profileId} game="light-connect" />}
    </div>
  );
}

function LightConnectDailyCalendar({ profileId }: { profileId: number }) {
  const now = new Date();
  const utcYear = now.getUTCFullYear();
  const utcMonth = now.getUTCMonth();
  const [viewYear, setViewYear] = useState(utcYear);
  const [viewMonth, setViewMonth] = useState(utcMonth);
  const month = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
  const { data } = useQuery({
    queryKey: [`/api/light-connect-daily-challenge/history/${profileId}`, month],
    queryFn: () => customFetch<{ month: string; completedDates: string[] }>(`/api/light-connect-daily-challenge/history/${profileId}?month=${month}`),
    enabled: Boolean(profileId),
  });
  const completed = new Set(data?.completedDates ?? []);
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
  const startWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
  const today = now.toISOString().slice(0, 10);
  const previous = () => viewMonth === 0 ? (setViewYear((year) => year - 1), setViewMonth(11)) : setViewMonth((monthIndex) => monthIndex - 1);
  const next = () => viewMonth === 11 ? (setViewYear((year) => year + 1), setViewMonth(0)) : setViewMonth((monthIndex) => monthIndex + 1);
  const prevDisabled = viewYear < utcYear - 1 || (viewYear === utcYear - 1 && viewMonth <= utcMonth);
  const nextDisabled = viewYear === utcYear && viewMonth >= utcMonth;
  return <Card className="border-amber-200/60 shadow-sm dark:border-amber-800/40">
    <CardHeader className="pb-2"><div className="flex items-center justify-between gap-2"><CardTitle className="flex items-center gap-2 text-base"><LightConnect className="h-4 w-4 text-amber-500" /> Daily Light Connect</CardTitle><Link href="/light-connect-challenge" className="text-right text-xs text-amber-600 underline underline-offset-2">Play today →</Link></div></CardHeader>
    <CardContent className="space-y-3"><div className="flex items-center justify-between"><button onClick={previous} disabled={prevDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button><p className="text-sm font-semibold">{MONTH_NAMES[viewMonth]} {viewYear}</p><button onClick={next} disabled={nextDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button></div>
      <div className="grid grid-cols-7 gap-1">{WEEKDAYS.map((day) => <div key={day} className="py-1 text-center text-[10px] font-semibold text-muted-foreground">{day}</div>)}{Array.from({ length: startWeekday }, (_, index) => <div key={`empty-${index}`} />)}{Array.from({ length: daysInMonth }, (_, index) => { const day = index + 1; const date = `${month}-${String(day).padStart(2, "0")}`; const done = completed.has(date); const isToday = date === today; const future = date > today; return <div key={day} title={done ? `Completed ${date}` : undefined} className={`aspect-square flex items-center justify-center rounded-full text-xs font-semibold ${done ? "bg-amber-500 text-white" : isToday ? "ring-2 ring-amber-400" : future ? "text-muted-foreground/40" : "text-muted-foreground"}`}>{done ? "💡" : day}</div>; })}</div>
      <p className="text-center text-[11px] text-muted-foreground">{completed.size} day{completed.size !== 1 ? "s" : ""} completed this month</p>
    </CardContent>
  </Card>;
}

function MathsOperatorStatsPanel({ profileId }: { profileId: number | null }) {
  const [history, setHistory] = useState(() => getMathsOperatorHistory(profileId));
  useEffect(() => {
    const refresh = (event?: Event) => {
      const changedProfileId = (event as CustomEvent<number | null> | undefined)?.detail;
      if (changedProfileId === undefined || changedProfileId === (profileId ?? null)) setHistory(getMathsOperatorHistory(profileId));
    };
    window.addEventListener(MATHS_OPERATOR_STATS_UPDATED, refresh);
    return () => window.removeEventListener(MATHS_OPERATOR_STATS_UPDATED, refresh);
  }, [profileId]);

  const stats = summarizeMathsOperatorStats(history);
  const format = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const bestAccuracies = Object.values(stats.bestAccuracy).filter((v): v is number => v != null);
  const bestTimes = Object.values(stats.bestTimes).filter((v): v is number => v != null);
  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {profileId && <MathsOperatorDailyCalendar profileId={profileId} />}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Card className="border-indigo-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-indigo-100 p-2.5 text-indigo-700"><MathsOperator className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Rounds played</p><p className="text-2xl font-bold">{stats.totalGames}</p></CardContent></Card>
        <Card className="border-indigo-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Trophy className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Rounds won</p><p className="text-2xl font-bold">{stats.wins}</p></CardContent></Card>
        <Card className="border-indigo-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-indigo-100 p-2.5 text-indigo-700"><TrendingUp className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Best score</p><p className="text-2xl font-bold">{stats.bestScore.toLocaleString()}</p></CardContent></Card>
        <Card className="border-indigo-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-indigo-100 p-2.5 text-indigo-700"><Target className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Best accuracy</p><p className="text-2xl font-bold">{bestAccuracies.length ? `${Math.round(Math.max(...bestAccuracies) * 100)}%` : "—"}</p></CardContent></Card>
        <Card className="border-indigo-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-indigo-100 p-2.5 text-indigo-700"><Clock className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fastest win</p><p className="text-2xl font-bold">{bestTimes.length ? format(Math.min(...bestTimes)) : "—"}</p></CardContent></Card>
        <Card className="border-indigo-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Flame className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Day streak</p><p className="text-2xl font-bold">{stats.currentStreak}/{stats.bestStreak}</p></CardContent></Card>
      </div>

      <Card className="overflow-hidden border-indigo-200/60 dark:border-indigo-800/40">
        <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><Trophy className="h-4 w-4 text-indigo-600" />Best by level</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {(Object.keys(MATHS_OPERATOR_LEVELS) as (keyof typeof MATHS_OPERATOR_LEVELS)[]).map((difficulty) => {
            const bestScore = history.filter((game) => game.difficulty === difficulty && game.won).reduce((best, game) => Math.max(best, game.score), 0);
            const bestAccuracy = stats.bestAccuracy[difficulty];
            return <div key={difficulty} className="flex items-center justify-between rounded-lg border bg-background px-3 py-2.5"><span className="font-medium">{MATHS_OPERATOR_LEVELS[difficulty].label} · {MATHS_OPERATOR_LEVELS[difficulty].questions} questions · {MATHS_OPERATOR_LEVELS[difficulty].mode === "baby" ? "Starter" : "Game Master"}</span><span className="font-mono text-sm font-bold text-indigo-700 dark:text-indigo-300">{bestScore > 0 ? bestScore.toLocaleString() : "—"}{bestAccuracy != null ? <span className="ml-2 text-xs font-semibold text-muted-foreground">{Math.round(bestAccuracy * 100)}% acc</span> : null}</span></div>;
          })}
        </CardContent>
      </Card>

      {profileId && <AchievementsCard profileId={profileId} game="maths-operator" />}
    </div>
  );
}

function MathsOperatorDailyCalendar({ profileId }: { profileId: number }) {
  const now = new Date();
  const utcYear = now.getUTCFullYear();
  const utcMonth = now.getUTCMonth();
  const [viewYear, setViewYear] = useState(utcYear);
  const [viewMonth, setViewMonth] = useState(utcMonth);
  const month = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
  const { data } = useQuery({
    queryKey: [`/api/maths-operator-daily-challenge/history/${profileId}`, month],
    queryFn: () => customFetch<{ month: string; completedDates: string[] }>(`/api/maths-operator-daily-challenge/history/${profileId}?month=${month}`),
    enabled: Boolean(profileId),
  });
  const completed = new Set(data?.completedDates ?? []);
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
  const startWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
  const today = now.toISOString().slice(0, 10);
  const previous = () => viewMonth === 0 ? (setViewYear((year) => year - 1), setViewMonth(11)) : setViewMonth((monthIndex) => monthIndex - 1);
  const next = () => viewMonth === 11 ? (setViewYear((year) => year + 1), setViewMonth(0)) : setViewMonth((monthIndex) => monthIndex + 1);
  const prevDisabled = viewYear < utcYear - 1 || (viewYear === utcYear - 1 && viewMonth <= utcMonth);
  const nextDisabled = viewYear === utcYear && viewMonth >= utcMonth;
  return <Card className="border-indigo-200/60 shadow-sm dark:border-indigo-800/40">
    <CardHeader className="pb-2"><div className="flex items-center justify-between gap-2"><CardTitle className="flex items-center gap-2 text-base"><MathsOperator className="h-4 w-4 text-indigo-600" /> Daily Maths Operator</CardTitle><Link href="/maths-operator-challenge" className="text-right text-xs text-indigo-600 underline underline-offset-2">Play today →</Link></div></CardHeader>
    <CardContent className="space-y-3"><div className="flex items-center justify-between"><button onClick={previous} disabled={prevDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button><p className="text-sm font-semibold">{MONTH_NAMES[viewMonth]} {viewYear}</p><button onClick={next} disabled={nextDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button></div>
      <div className="grid grid-cols-7 gap-1">{WEEKDAYS.map((day) => <div key={day} className="py-1 text-center text-[10px] font-semibold text-muted-foreground">{day}</div>)}{Array.from({ length: startWeekday }, (_, index) => <div key={`empty-${index}`} />)}{Array.from({ length: daysInMonth }, (_, index) => { const day = index + 1; const date = `${month}-${String(day).padStart(2, "0")}`; const done = completed.has(date); const isToday = date === today; const future = date > today; return <div key={day} title={done ? `Completed ${date}` : undefined} className={`aspect-square flex items-center justify-center rounded-full text-xs font-semibold ${done ? "bg-indigo-500 text-white" : isToday ? "ring-2 ring-indigo-400" : future ? "text-muted-foreground/40" : "text-muted-foreground"}`}>{done ? "➗" : day}</div>; })}</div>
      <p className="text-center text-[11px] text-muted-foreground">{completed.size} day{completed.size !== 1 ? "s" : ""} completed this month</p>
    </CardContent>
  </Card>;
}

function AptitudeStatsPanel({ profileId }: { profileId: number | null }) {
  const [history, setHistory] = useState(() => getAptitudeHistory(profileId));
  useEffect(() => {
    const refresh = (event?: Event) => {
      const changedProfileId = (event as CustomEvent<number | null> | undefined)?.detail;
      if (changedProfileId === undefined || changedProfileId === (profileId ?? null)) setHistory(getAptitudeHistory(profileId));
    };
    window.addEventListener(APTITUDE_STATS_UPDATED, refresh);
    return () => window.removeEventListener(APTITUDE_STATS_UPDATED, refresh);
  }, [profileId]);

  const stats = summarizeAptitudeStats(history);
  const format = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const bestAccuracies = Object.values(stats.bestAccuracy).filter((v): v is number => v != null);
  const bestTimes = Object.values(stats.bestTimes).filter((v): v is number => v != null);
  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {profileId && <AptitudeDailyCalendar profileId={profileId} />}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Card className="border-purple-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-purple-100 p-2.5 text-purple-700"><Aptitude className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Rounds played</p><p className="text-2xl font-bold">{stats.totalGames}</p></CardContent></Card>
        <Card className="border-purple-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Trophy className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Rounds won</p><p className="text-2xl font-bold">{stats.wins}</p></CardContent></Card>
        <Card className="border-purple-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-purple-100 p-2.5 text-purple-700"><TrendingUp className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Best score</p><p className="text-2xl font-bold">{stats.bestScore.toLocaleString()}</p></CardContent></Card>
        <Card className="border-purple-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-purple-100 p-2.5 text-purple-700"><Target className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Best accuracy</p><p className="text-2xl font-bold">{bestAccuracies.length ? `${Math.round(Math.max(...bestAccuracies) * 100)}%` : "—"}</p></CardContent></Card>
        <Card className="border-purple-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-purple-100 p-2.5 text-purple-700"><Clock className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fastest win</p><p className="text-2xl font-bold">{bestTimes.length ? format(Math.min(...bestTimes)) : "—"}</p></CardContent></Card>
        <Card className="border-purple-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Flame className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Day streak</p><p className="text-2xl font-bold">{stats.currentStreak}/{stats.bestStreak}</p></CardContent></Card>
      </div>

      <Card className="overflow-hidden border-purple-200/60 dark:border-purple-800/40">
        <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><Trophy className="h-4 w-4 text-purple-600" />Best by level</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {(Object.keys(APTITUDE_LEVELS) as (keyof typeof APTITUDE_LEVELS)[]).map((difficulty) => {
            const bestScore = history.filter((game) => game.difficulty === difficulty && game.won).reduce((best, game) => Math.max(best, game.score), 0);
            const bestAccuracy = stats.bestAccuracy[difficulty];
            return <div key={difficulty} className="flex items-center justify-between rounded-lg border bg-background px-3 py-2.5"><span className="font-medium">{APTITUDE_LEVELS[difficulty].label} · {APTITUDE_LEVELS[difficulty].questions} questions · {APTITUDE_LEVELS[difficulty].mode === "baby" ? "Starter" : "Game Master"}</span><span className="font-mono text-sm font-bold text-purple-700 dark:text-purple-300">{bestScore > 0 ? bestScore.toLocaleString() : "—"}{bestAccuracy != null ? <span className="ml-2 text-xs font-semibold text-muted-foreground">{Math.round(bestAccuracy * 100)}% acc</span> : null}</span></div>;
          })}
        </CardContent>
      </Card>

      {profileId && <AchievementsCard profileId={profileId} game="aptitude" />}
    </div>
  );
}

function AptitudeDailyCalendar({ profileId }: { profileId: number }) {
  const now = new Date();
  const utcYear = now.getUTCFullYear();
  const utcMonth = now.getUTCMonth();
  const [viewYear, setViewYear] = useState(utcYear);
  const [viewMonth, setViewMonth] = useState(utcMonth);
  const month = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
  const { data } = useQuery({
    queryKey: [`/api/aptitude-daily-challenge/history/${profileId}`, month],
    queryFn: () => customFetch<{ month: string; completedDates: string[] }>(`/api/aptitude-daily-challenge/history/${profileId}?month=${month}`),
    enabled: Boolean(profileId),
  });
  const completed = new Set(data?.completedDates ?? []);
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
  const startWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
  const today = now.toISOString().slice(0, 10);
  const previous = () => viewMonth === 0 ? (setViewYear((year) => year - 1), setViewMonth(11)) : setViewMonth((monthIndex) => monthIndex - 1);
  const next = () => viewMonth === 11 ? (setViewYear((year) => year + 1), setViewMonth(0)) : setViewMonth((monthIndex) => monthIndex + 1);
  const prevDisabled = viewYear < utcYear - 1 || (viewYear === utcYear - 1 && viewMonth <= utcMonth);
  const nextDisabled = viewYear === utcYear && viewMonth >= utcMonth;
  return <Card className="border-purple-200/60 shadow-sm dark:border-purple-800/40">
    <CardHeader className="pb-2"><div className="flex items-center justify-between gap-2"><CardTitle className="flex items-center gap-2 text-base"><Aptitude className="h-4 w-4 text-purple-600" /> Daily Aptitude</CardTitle><Link href="/aptitude-challenge" className="text-right text-xs text-purple-600 underline underline-offset-2">Play today →</Link></div></CardHeader>
    <CardContent className="space-y-3"><div className="flex items-center justify-between"><button onClick={previous} disabled={prevDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button><p className="text-sm font-semibold">{MONTH_NAMES[viewMonth]} {viewYear}</p><button onClick={next} disabled={nextDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button></div>
      <div className="grid grid-cols-7 gap-1">{WEEKDAYS.map((day) => <div key={day} className="py-1 text-center text-[10px] font-semibold text-muted-foreground">{day}</div>)}{Array.from({ length: startWeekday }, (_, index) => <div key={`empty-${index}`} />)}{Array.from({ length: daysInMonth }, (_, index) => { const day = index + 1; const date = `${month}-${String(day).padStart(2, "0")}`; const done = completed.has(date); const isToday = date === today; const future = date > today; return <div key={day} title={done ? `Completed ${date}` : undefined} className={`aspect-square flex items-center justify-center rounded-full text-xs font-semibold ${done ? "bg-purple-500 text-white" : isToday ? "ring-2 ring-purple-400" : future ? "text-muted-foreground/40" : "text-muted-foreground"}`}>{done ? "🧠" : day}</div>; })}</div>
      <p className="text-center text-[11px] text-muted-foreground">{completed.size} day{completed.size !== 1 ? "s" : ""} completed this month</p>
    </CardContent>
  </Card>;
}

function SlidePuzzleDailyCalendar({ profileId }: { profileId: number }) {
  const now = new Date();
  const utcYear = now.getUTCFullYear();
  const utcMonth = now.getUTCMonth();
  const [viewYear, setViewYear] = useState(utcYear);
  const [viewMonth, setViewMonth] = useState(utcMonth);
  const month = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
  const { data } = useQuery({
    queryKey: [`/api/slide-puzzle-daily-challenge/history/${profileId}`, month],
    queryFn: () => customFetch<{ month: string; completedDates: string[] }>(`/api/slide-puzzle-daily-challenge/history/${profileId}?month=${month}`),
    enabled: Boolean(profileId),
  });
  const completed = new Set(data?.completedDates ?? []);
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
  const startWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
  const today = now.toISOString().slice(0, 10);
  const previous = () => viewMonth === 0 ? (setViewYear((year) => year - 1), setViewMonth(11)) : setViewMonth((monthIndex) => monthIndex - 1);
  const next = () => viewMonth === 11 ? (setViewYear((year) => year + 1), setViewMonth(0)) : setViewMonth((monthIndex) => monthIndex + 1);
  const prevDisabled = viewYear < utcYear - 1 || (viewYear === utcYear - 1 && viewMonth <= utcMonth);
  const nextDisabled = viewYear === utcYear && viewMonth >= utcMonth;
  return <Card className="border-sky-200/60 shadow-sm dark:border-sky-800/40">
    <CardHeader className="pb-2"><div className="flex items-center justify-between gap-2"><CardTitle className="flex items-center gap-2 text-base"><Grid3x3 className="h-4 w-4 text-sky-600" /> Daily Slide Puzzle</CardTitle><Link href="/slide-puzzle-challenge" className="text-right text-xs text-sky-600 underline underline-offset-2">Play today →</Link></div></CardHeader>
    <CardContent className="space-y-3"><div className="flex items-center justify-between"><button onClick={previous} disabled={prevDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button><p className="text-sm font-semibold">{MONTH_NAMES[viewMonth]} {viewYear}</p><button onClick={next} disabled={nextDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button></div>
      <div className="grid grid-cols-7 gap-1">{WEEKDAYS.map((day) => <div key={day} className="py-1 text-center text-[10px] font-semibold text-muted-foreground">{day}</div>)}{Array.from({ length: startWeekday }, (_, index) => <div key={`empty-${index}`} />)}{Array.from({ length: daysInMonth }, (_, index) => { const day = index + 1; const date = `${month}-${String(day).padStart(2, "0")}`; const done = completed.has(date); const isToday = date === today; const future = date > today; return <div key={day} title={done ? `Completed ${date}` : undefined} className={`aspect-square flex items-center justify-center rounded-full text-xs font-semibold ${done ? "bg-sky-500 text-white" : isToday ? "ring-2 ring-sky-400" : future ? "text-muted-foreground/40" : "text-muted-foreground"}`}>{done ? "🧩" : day}</div>; })}</div>
      <p className="text-center text-[11px] text-muted-foreground">{completed.size} day{completed.size !== 1 ? "s" : ""} completed this month</p>
    </CardContent>
  </Card>;
}

function OddImagesDailyCalendar({ profileId }: { profileId: number }) {
  const now = new Date();
  const utcYear = now.getUTCFullYear();
  const utcMonth = now.getUTCMonth();
  const [viewYear, setViewYear] = useState(utcYear);
  const [viewMonth, setViewMonth] = useState(utcMonth);
  const month = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
  const { data } = useQuery({
    queryKey: [`/api/odd-image-games/daily-challenge/history/${profileId}`, month],
    queryFn: () => customFetch<{ month: string; completedDates: string[] }>(`/api/odd-image-games/daily-challenge/history/${profileId}?month=${month}`),
    enabled: Boolean(profileId),
  });
  const completed = new Set(data?.completedDates ?? []);
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
  const startWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
  const today = now.toISOString().slice(0, 10);
  const previous = () => viewMonth === 0 ? (setViewYear((year) => year - 1), setViewMonth(11)) : setViewMonth((monthIndex) => monthIndex - 1);
  const next = () => viewMonth === 11 ? (setViewYear((year) => year + 1), setViewMonth(0)) : setViewMonth((monthIndex) => monthIndex + 1);
  const prevDisabled = viewYear < utcYear - 1 || (viewYear === utcYear - 1 && viewMonth <= utcMonth);
  const nextDisabled = viewYear === utcYear && viewMonth >= utcMonth;
  return <Card className="border-teal-200/60 shadow-sm dark:border-teal-800/40">
    <CardHeader className="pb-2"><div className="flex items-center justify-between gap-2"><CardTitle className="flex items-center gap-2 text-base"><Images className="h-4 w-4 text-teal-600" /> Daily Odd Images</CardTitle><Link href="/odd-images-challenge" className="text-right text-xs text-teal-600 underline underline-offset-2">Play today →</Link></div></CardHeader>
    <CardContent className="space-y-3"><div className="flex items-center justify-between"><button onClick={previous} disabled={prevDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button><p className="text-sm font-semibold">{MONTH_NAMES[viewMonth]} {viewYear}</p><button onClick={next} disabled={nextDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button></div>
      <div className="grid grid-cols-7 gap-1">{WEEKDAYS.map((day) => <div key={day} className="py-1 text-center text-[10px] font-semibold text-muted-foreground">{day}</div>)}{Array.from({ length: startWeekday }, (_, index) => <div key={`empty-${index}`} />)}{Array.from({ length: daysInMonth }, (_, index) => { const day = index + 1; const date = `${month}-${String(day).padStart(2, "0")}`; const done = completed.has(date); const isToday = date === today; const future = date > today; return <div key={day} title={done ? `Completed ${date}` : undefined} className={`aspect-square flex items-center justify-center rounded-full text-xs font-semibold ${done ? "bg-teal-500 text-white" : isToday ? "ring-2 ring-teal-400" : future ? "text-muted-foreground/40" : "text-muted-foreground"}`}>{done ? "🖼️" : day}</div>; })}</div>
      <p className="text-center text-[11px] text-muted-foreground">{completed.size} day{completed.size !== 1 ? "s" : ""} completed this month</p>
    </CardContent>
  </Card>;
}

function OddImagesStatsPanel({ profileId }: { profileId: number | null }) {
  const [history, setHistory] = useState(() => getOddImageHistory(profileId));
  useEffect(() => {
    const refresh = (event?: Event) => {
      const changedProfileId = (event as CustomEvent<number | null> | undefined)?.detail;
      if (changedProfileId === undefined || changedProfileId === (profileId ?? null)) setHistory(getOddImageHistory(profileId));
    };
    window.addEventListener(ODD_IMAGES_STATS_UPDATED, refresh);
    return () => window.removeEventListener(ODD_IMAGES_STATS_UPDATED, refresh);
  }, [profileId]);

  const stats = summarizeOddImageStats(history);
  const fastest = Object.values(stats.bestTimes).length ? Math.min(...Object.values(stats.bestTimes) as number[]) : null;
  const format = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {profileId && <OddImagesDailyCalendar profileId={profileId} />}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Card className="border-teal-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-teal-100 p-2.5 text-teal-700"><Images className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Puzzles completed</p><p className="text-2xl font-bold">{stats.totalGames}</p></CardContent></Card>
        <Card className="border-teal-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-blue-100 p-2.5 text-blue-700"><Target className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Accuracy</p><p className="text-2xl font-bold">{stats.accuracy}%</p></CardContent></Card>
        <Card className="border-teal-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-blue-100 p-2.5 text-blue-700"><Clock className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Average time</p><p className="text-2xl font-bold">{stats.totalGames ? format(stats.averageTime) : "—"}</p></CardContent></Card>
        <Card className="border-teal-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Trophy className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fastest time</p><p className="text-2xl font-bold">{fastest === null ? "—" : format(fastest)}</p></CardContent></Card>
        <Card className="border-teal-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-orange-100 p-2.5 text-orange-700"><Flame className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Current day streak</p><p className="text-2xl font-bold">{stats.currentStreak}</p></CardContent></Card>
        <Card className="border-teal-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Trophy className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Best day streak</p><p className="text-2xl font-bold">{stats.bestStreak}</p></CardContent></Card>
      </div>

      <Card className="overflow-hidden border-teal-200/60 dark:border-teal-800/40">
        <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><Clock className="h-4 w-4 text-teal-600" />Best times by level</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {ODD_IMAGE_LEVEL_ORDER.map((level) => <div key={level} className="flex items-center justify-between gap-3 rounded-lg border bg-background px-3 py-2.5"><span className="font-medium">{ODD_IMAGE_LEVELS[level].label} · {ODD_IMAGE_LEVELS[level].gridSize}×{ODD_IMAGE_LEVELS[level].gridSize} · {ODD_IMAGE_LEVELS[level].questions} questions</span><span className="shrink-0 font-mono font-bold text-teal-700 dark:text-teal-300">{stats.bestTimes[level] === undefined ? "—" : format(stats.bestTimes[level]!)}</span></div>)}
        </CardContent>
      </Card>

      <Card className="overflow-hidden border-teal-200/60 dark:border-teal-800/40">
        <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><Target className="h-4 w-4 text-teal-600" />Best scores by level</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {ODD_IMAGE_LEVEL_ORDER.map((level) => <div key={level} className="flex items-center justify-between gap-3 rounded-lg border bg-background px-3 py-2.5"><span className="font-medium">{ODD_IMAGE_LEVELS[level].label}</span><span className="shrink-0 font-mono font-bold text-teal-700 dark:text-teal-300">{stats.bestScores[level] === undefined ? "—" : `${stats.bestScores[level]}/${ODD_IMAGE_LEVELS[level].questions}`}</span></div>)}
        </CardContent>
      </Card>

      {profileId && <AchievementsCard profileId={profileId} game="odd-images" />}
    </div>
  );
}

function MemoryOrderDailyCalendar({ profileId }: { profileId: number }) {
  const now = new Date();
  const utcYear = now.getUTCFullYear();
  const utcMonth = now.getUTCMonth();
  const [viewYear, setViewYear] = useState(utcYear);
  const [viewMonth, setViewMonth] = useState(utcMonth);
  const month = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
  const { data } = useQuery({
    queryKey: [`/api/memory-order-games/daily-challenge/history/${profileId}`, month],
    queryFn: () => customFetch<{ month: string; completedDates: string[] }>(`/api/memory-order-games/daily-challenge/history/${profileId}?month=${month}`),
    enabled: Boolean(profileId),
  });
  const completed = new Set(data?.completedDates ?? []);
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
  const startWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
  const today = now.toISOString().slice(0, 10);
  const previous = () => viewMonth === 0 ? (setViewYear((year) => year - 1), setViewMonth(11)) : setViewMonth((monthIndex) => monthIndex - 1);
  const next = () => viewMonth === 11 ? (setViewYear((year) => year + 1), setViewMonth(0)) : setViewMonth((monthIndex) => monthIndex + 1);
  const prevDisabled = viewYear < utcYear - 1 || (viewYear === utcYear - 1 && viewMonth <= utcMonth);
  const nextDisabled = viewYear === utcYear && viewMonth >= utcMonth;
  return <Card className="border-fuchsia-200/60 shadow-sm dark:border-fuchsia-800/40">
    <CardHeader className="pb-2"><div className="flex items-center justify-between gap-2"><CardTitle className="flex items-center gap-2 text-base"><ListOrdered className="h-4 w-4 text-fuchsia-600" /> Daily Memory Order</CardTitle><Link href="/memory-order-challenge" className="text-right text-xs text-fuchsia-600 underline underline-offset-2">Play today →</Link></div></CardHeader>
    <CardContent className="space-y-3"><div className="flex items-center justify-between"><button onClick={previous} disabled={prevDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button><p className="text-sm font-semibold">{MONTH_NAMES[viewMonth]} {viewYear}</p><button onClick={next} disabled={nextDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button></div>
      <div className="grid grid-cols-7 gap-1">{WEEKDAYS.map((day) => <div key={day} className="py-1 text-center text-[10px] font-semibold text-muted-foreground">{day}</div>)}{Array.from({ length: startWeekday }, (_, index) => <div key={`empty-${index}`} />)}{Array.from({ length: daysInMonth }, (_, index) => { const day = index + 1; const date = `${month}-${String(day).padStart(2, "0")}`; const done = completed.has(date); const isToday = date === today; const future = date > today; return <div key={day} title={done ? `Completed ${date}` : undefined} className={`aspect-square flex items-center justify-center rounded-full text-xs font-semibold ${done ? "bg-fuchsia-500 text-white" : isToday ? "ring-2 ring-fuchsia-400" : future ? "text-muted-foreground/40" : "text-muted-foreground"}`}>{done ? "🧠" : day}</div>; })}</div>
      <p className="text-center text-[11px] text-muted-foreground">{completed.size} day{completed.size !== 1 ? "s" : ""} completed this month</p>
    </CardContent>
  </Card>;
}

function MemoryOrderStatsPanel({ profileId }: { profileId: number | null }) {
  const [history, setHistory] = useState(() => getMemoryOrderHistory(profileId));
  useEffect(() => {
    const refresh = (event?: Event) => {
      const changedProfileId = (event as CustomEvent<number | null> | undefined)?.detail;
      if (changedProfileId === undefined || changedProfileId === (profileId ?? null)) setHistory(getMemoryOrderHistory(profileId));
    };
    window.addEventListener(MEMORY_ORDER_STATS_UPDATED, refresh);
    return () => window.removeEventListener(MEMORY_ORDER_STATS_UPDATED, refresh);
  }, [profileId]);

  const stats = summarizeMemoryOrderStats(history);
  const fastest = Object.values(stats.bestTimes).length ? Math.min(...Object.values(stats.bestTimes) as number[]) : null;
  const format = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {profileId && <MemoryOrderDailyCalendar profileId={profileId} />}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Card className="border-fuchsia-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-fuchsia-100 p-2.5 text-fuchsia-700"><ListOrdered className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Puzzles completed</p><p className="text-2xl font-bold">{stats.totalGames}</p></CardContent></Card>
        <Card className="border-fuchsia-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-blue-100 p-2.5 text-blue-700"><Target className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Accuracy</p><p className="text-2xl font-bold">{stats.accuracy}%</p></CardContent></Card>
        <Card className="border-fuchsia-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-blue-100 p-2.5 text-blue-700"><Clock className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Average time</p><p className="text-2xl font-bold">{stats.totalGames ? format(stats.averageTime) : "—"}</p></CardContent></Card>
        <Card className="border-fuchsia-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Trophy className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fastest time</p><p className="text-2xl font-bold">{fastest === null ? "—" : format(fastest)}</p></CardContent></Card>
        <Card className="border-fuchsia-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-orange-100 p-2.5 text-orange-700"><Flame className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Current day streak</p><p className="text-2xl font-bold">{stats.currentStreak}</p></CardContent></Card>
        <Card className="border-fuchsia-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Trophy className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Best day streak</p><p className="text-2xl font-bold">{stats.bestStreak}</p></CardContent></Card>
      </div>

      <Card className="overflow-hidden border-fuchsia-200/60 dark:border-fuchsia-800/40">
        <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><Clock className="h-4 w-4 text-fuchsia-600" />Best times by level</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {MEMORY_ORDER_LEVEL_ORDER.map((level) => <div key={level} className="flex items-center justify-between gap-3 rounded-lg border bg-background px-3 py-2.5"><span className="font-medium">{MEMORY_ORDER_LEVELS[level].label} · {MEMORY_ORDER_LEVELS[level].sequenceLength} images · {MEMORY_ORDER_LEVELS[level].questions} rounds</span><span className="shrink-0 font-mono font-bold text-fuchsia-700 dark:text-fuchsia-300">{stats.bestTimes[level] === undefined ? "—" : format(stats.bestTimes[level]!)}</span></div>)}
        </CardContent>
      </Card>

      <Card className="overflow-hidden border-fuchsia-200/60 dark:border-fuchsia-800/40">
        <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><Target className="h-4 w-4 text-fuchsia-600" />Best scores by level</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {MEMORY_ORDER_LEVEL_ORDER.map((level) => <div key={level} className="flex items-center justify-between gap-3 rounded-lg border bg-background px-3 py-2.5"><span className="font-medium">{MEMORY_ORDER_LEVELS[level].label}</span><span className="shrink-0 font-mono font-bold text-fuchsia-700 dark:text-fuchsia-300">{stats.bestScores[level] === undefined ? "—" : `${stats.bestScores[level]}/${MEMORY_ORDER_LEVELS[level].questions}`}</span></div>)}
        </CardContent>
      </Card>

      {profileId && <AchievementsCard profileId={profileId} game="memory-order" />}
    </div>
  );
}

function MahjongDailyCalendar({ profileId }: { profileId: number }) {
  const now = new Date();
  const utcYear = now.getUTCFullYear();
  const utcMonth = now.getUTCMonth();
  const [viewYear, setViewYear] = useState(utcYear);
  const [viewMonth, setViewMonth] = useState(utcMonth);
  const month = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
  const { data } = useQuery({
    queryKey: [`/api/mahjong-games/daily-challenge/history/${profileId}`, month],
    queryFn: () => customFetch<{ month: string; completedDates: string[] }>(`/api/mahjong-games/daily-challenge/history/${profileId}?month=${month}`),
    enabled: Boolean(profileId),
  });
  const completed = new Set(data?.completedDates ?? []);
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
  const startWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
  const today = now.toISOString().slice(0, 10);
  const previous = () => viewMonth === 0 ? (setViewYear((year) => year - 1), setViewMonth(11)) : setViewMonth((monthIndex) => monthIndex - 1);
  const next = () => viewMonth === 11 ? (setViewYear((year) => year + 1), setViewMonth(0)) : setViewMonth((monthIndex) => monthIndex + 1);
  const prevDisabled = viewYear < utcYear - 1 || (viewYear === utcYear - 1 && viewMonth <= utcMonth);
  const nextDisabled = viewYear === utcYear && viewMonth >= utcMonth;
  return <Card className="border-emerald-200/60 shadow-sm dark:border-emerald-800/40">
    <CardHeader className="pb-2"><div className="flex items-center justify-between gap-2"><CardTitle className="flex items-center gap-2 text-base"><Layers className="h-4 w-4 text-emerald-600" /> Daily Mahjong</CardTitle><Link href="/mahjong-challenge" className="text-right text-xs text-emerald-600 underline underline-offset-2">Play today →</Link></div></CardHeader>
    <CardContent className="space-y-3"><div className="flex items-center justify-between"><button onClick={previous} disabled={prevDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button><p className="text-sm font-semibold">{MONTH_NAMES[viewMonth]} {viewYear}</p><button onClick={next} disabled={nextDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button></div>
      <div className="grid grid-cols-7 gap-1">{WEEKDAYS.map((day) => <div key={day} className="py-1 text-center text-[10px] font-semibold text-muted-foreground">{day}</div>)}{Array.from({ length: startWeekday }, (_, index) => <div key={`empty-${index}`} />)}{Array.from({ length: daysInMonth }, (_, index) => { const day = index + 1; const date = `${month}-${String(day).padStart(2, "0")}`; const done = completed.has(date); const isToday = date === today; const future = date > today; return <div key={day} title={done ? `Completed ${date}` : undefined} className={`aspect-square flex items-center justify-center rounded-full text-xs font-semibold ${done ? "bg-emerald-500 text-white" : isToday ? "ring-2 ring-emerald-400" : future ? "text-muted-foreground/40" : "text-muted-foreground"}`}>{done ? "🀄" : day}</div>; })}</div>
      <p className="text-center text-[11px] text-muted-foreground">{completed.size} day{completed.size !== 1 ? "s" : ""} completed this month</p>
    </CardContent>
  </Card>;
}

function MahjongStatsPanel({ profileId }: { profileId: number | null }) {
  const [history, setHistory] = useState(() => getMahjongHistory(profileId));
  useEffect(() => {
    const refresh = (event?: Event) => {
      const changedProfileId = (event as CustomEvent<number | null> | undefined)?.detail;
      if (changedProfileId === undefined || changedProfileId === (profileId ?? null)) setHistory(getMahjongHistory(profileId));
    };
    window.addEventListener(MAHJONG_STATS_UPDATED, refresh);
    return () => window.removeEventListener(MAHJONG_STATS_UPDATED, refresh);
  }, [profileId]);

  const stats = summarizeMahjongStats(history);
  const fastest = Object.values(stats.bestTimes).length ? Math.min(...Object.values(stats.bestTimes) as number[]) : null;
  const format = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {profileId && <MahjongDailyCalendar profileId={profileId} />}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Card className="border-emerald-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-emerald-100 p-2.5 text-emerald-700"><Layers className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Boards cleared</p><p className="text-2xl font-bold">{stats.totalGames}</p></CardContent></Card>
        <Card className="border-emerald-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-blue-100 p-2.5 text-blue-700"><Target className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Pairs matched</p><p className="text-2xl font-bold">{stats.totalPairs}</p></CardContent></Card>
        <Card className="border-emerald-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-blue-100 p-2.5 text-blue-700"><Clock className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Average time</p><p className="text-2xl font-bold">{stats.totalGames ? format(stats.averageTime) : "—"}</p></CardContent></Card>
        <Card className="border-emerald-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Trophy className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fastest clear</p><p className="text-2xl font-bold">{fastest === null ? "—" : format(fastest)}</p></CardContent></Card>
        <Card className="border-emerald-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-orange-100 p-2.5 text-orange-700"><Flame className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Current day streak</p><p className="text-2xl font-bold">{stats.currentStreak}</p></CardContent></Card>
        <Card className="border-emerald-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Trophy className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Best day streak</p><p className="text-2xl font-bold">{stats.bestStreak}</p></CardContent></Card>
      </div>

      <Card className="overflow-hidden border-emerald-200/60 dark:border-emerald-800/40">
        <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><Clock className="h-4 w-4 text-emerald-600" />Best times by level</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {MAHJONG_LEVEL_ORDER.map((level) => <div key={level} className="flex items-center justify-between gap-3 rounded-lg border bg-background px-3 py-2.5"><span className="font-medium">{MAHJONG_LEVELS[level].label} · {MAHJONG_LEVELS[level].detail}</span><span className="shrink-0 font-mono font-bold text-emerald-700 dark:text-emerald-300">{stats.bestTimes[level] === undefined ? "—" : format(stats.bestTimes[level]!)}</span></div>)}
        </CardContent>
      </Card>

      <Card className="overflow-hidden border-emerald-200/60 dark:border-emerald-800/40">
        <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><Target className="h-4 w-4 text-emerald-600" />Best pairs by level</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {MAHJONG_LEVEL_ORDER.map((level) => <div key={level} className="flex items-center justify-between gap-3 rounded-lg border bg-background px-3 py-2.5"><span className="font-medium">{MAHJONG_LEVELS[level].label}</span><span className="shrink-0 font-mono font-bold text-emerald-700 dark:text-emerald-300">{stats.bestPairs[level] === undefined ? "—" : `${stats.bestPairs[level]}/${MAHJONG_LEVELS[level].pairCount}`}</span></div>)}
        </CardContent>
      </Card>

      {profileId && <AchievementsCard profileId={profileId} game="mahjong" />}
    </div>
  );
}

function QuizStatsPanel({ profileId, subjectId }: { profileId: number | null; subjectId: QuizSubject }) {
  const subject = quizSubject(subjectId);
  const theme = subject.theme;
  const [history, setHistory] = useState(() => getQuizHistory(profileId, subjectId));
  useEffect(() => {
    const refresh = (event?: Event) => {
      const changedProfileId = (event as CustomEvent<number | null> | undefined)?.detail;
      if (changedProfileId === undefined || changedProfileId === (profileId ?? null)) setHistory(getQuizHistory(profileId, subjectId));
    };
    window.addEventListener(QUIZ_STATS_UPDATED, refresh);
    return () => window.removeEventListener(QUIZ_STATS_UPDATED, refresh);
  }, [profileId, subjectId]);
  useEffect(() => { setHistory(getQuizHistory(profileId, subjectId)); }, [profileId, subjectId]);

  const stats = summarizeQuizStats(history);
  const format = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {profileId && <QuizDailyCalendar profileId={profileId} subject={subjectId} />}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Card className={theme.border}><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className={`rounded-full p-2.5 ${theme.soft}`}><Trophy className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Quizzes played</p><p className="text-2xl font-bold">{stats.totalGames}</p></CardContent></Card>
        <Card className={theme.border}><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-blue-100 p-2.5 text-blue-700"><Target className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Best accuracy</p><p className="text-2xl font-bold">{stats.totalQuestions ? `${stats.bestAccuracy}%` : "—"}</p></CardContent></Card>
        <Card className={theme.border}><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Trophy className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Best points</p><p className="text-2xl font-bold">{stats.bestPoints ? stats.bestPoints.toLocaleString() : "—"}</p></CardContent></Card>
        <Card className={theme.border}><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className={`rounded-full p-2.5 ${theme.soft}`}><TrendingUp className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Questions right</p><p className="text-2xl font-bold">{stats.totalCorrect}</p></CardContent></Card>
        <Card className={theme.border}><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-orange-100 p-2.5 text-orange-700"><Flame className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Current day streak</p><p className="text-2xl font-bold">{stats.currentStreak}</p></CardContent></Card>
        <Card className={theme.border}><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Trophy className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Best day streak</p><p className="text-2xl font-bold">{stats.bestStreak}</p></CardContent></Card>
      </div>

      <Card className={`overflow-hidden ${theme.border}`}>
        <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><Clock className={`h-4 w-4 ${theme.text}`} />Best scores by level</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {QUIZ_LEVELS.map((level) => {
            const levelHistory = history.filter((game) => game.level === level);
            const best = levelHistory.reduce((max, game) => Math.max(max, game.points), 0);
            const bestAccuracy = levelHistory.length ? Math.round((levelHistory.reduce((sum, game) => sum + game.correct, 0) / levelHistory.reduce((sum, game) => sum + game.questions, 0)) * 100) : 0;
            return <div key={level} className="flex items-center justify-between rounded-lg border bg-background px-3 py-2.5"><span className="font-medium">{subject.levels[level].label} · {subject.levels[level].detail}</span><span className={`font-mono font-bold ${theme.strong}`}>{best ? `${best.toLocaleString()} pts · ${bestAccuracy}%` : "—"}</span></div>;
          })}
        </CardContent>
      </Card>

      {profileId && <AchievementsCard profileId={profileId} game={quizGameId(subjectId)} />}
    </div>
  );
}

function QuizDailyCalendar({ profileId, subject }: { profileId: number; subject: QuizSubject }) {
  const now = new Date();
  const utcYear = now.getUTCFullYear();
  const utcMonth = now.getUTCMonth();
  const [viewYear, setViewYear] = useState(utcYear);
  const [viewMonth, setViewMonth] = useState(utcMonth);
  const month = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
  const { data } = useQuery({
    queryKey: [`/api/quiz-daily-challenge/history/${profileId}`, month, subject],
    queryFn: () => customFetch<{ month: string; completedDates: string[] }>(`/api/quiz-daily-challenge/history/${profileId}?month=${month}&subject=${subject}`),
    enabled: Boolean(profileId),
  });
  const completed = new Set(data?.completedDates ?? []);
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
  const startWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
  const today = now.toISOString().slice(0, 10);
  const previous = () => viewMonth === 0 ? (setViewYear((year) => year - 1), setViewMonth(11)) : setViewMonth((monthIndex) => monthIndex - 1);
  const next = () => viewMonth === 11 ? (setViewYear((year) => year + 1), setViewMonth(0)) : setViewMonth((monthIndex) => monthIndex + 1);
  const prevDisabled = viewYear < utcYear - 1 || (viewYear === utcYear - 1 && viewMonth <= utcMonth);
  const nextDisabled = viewYear === utcYear && viewMonth >= utcMonth;
  const subjectCfg = quizSubject(subject);
  return <Card className="border-violet-200/60 shadow-sm dark:border-violet-800/40">
    <CardHeader className="pb-2"><div className="flex items-center justify-between gap-2"><CardTitle className="flex items-center gap-2 text-base"><Trophy className="h-4 w-4 text-violet-600" /> Daily {subjectCfg.name}</CardTitle><Link href={`/quiz-challenge/${subject}`} className="text-right text-xs text-violet-600 underline underline-offset-2">Play today →</Link></div></CardHeader>
    <CardContent className="space-y-3"><div className="flex items-center justify-between"><button onClick={previous} disabled={prevDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button><p className="text-sm font-semibold">{MONTH_NAMES[viewMonth]} {viewYear}</p><button onClick={next} disabled={nextDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button></div>
      <div className="grid grid-cols-7 gap-1">{WEEKDAYS.map((day) => <div key={day} className="py-1 text-center text-[10px] font-semibold text-muted-foreground">{day}</div>)}{Array.from({ length: startWeekday }, (_, index) => <div key={`empty-${index}`} />)}{Array.from({ length: daysInMonth }, (_, index) => { const day = index + 1; const date = `${month}-${String(day).padStart(2, "0")}`; const done = completed.has(date); const isToday = date === today; const future = date > today; return <div key={day} title={done ? `Completed ${date}` : undefined} className={`aspect-square flex items-center justify-center rounded-full text-xs font-semibold ${done ? "bg-violet-500 text-white" : isToday ? "ring-2 ring-violet-400" : future ? "text-muted-foreground/40" : "text-muted-foreground"}`}>{done ? subjectCfg.emoji : day}</div>; })}</div>
      <p className="text-center text-[11px] text-muted-foreground">{completed.size} day{completed.size !== 1 ? "s" : ""} completed this month</p>
    </CardContent>
  </Card>;
}

// ─── Main Profile Page ────────────────────────────────────────────────────────

export default function Profile() {
  const [, setLocation] = useLocation();
  usePageMeta({
    title: "Your Game Profile & Stats | Play Brain Games . Online",
    description:
      "Review your progress, personal bests, achievements, and game preferences across every game — Sudoku, Memory Match, Jigsaw, Word Search, Minesweeper, Slide Puzzle, 2048, Jumble Words, Snake, Maze, Pipe Connect, Ball Roll, Maths Operator, Light Connect, Aptitude, Box Push, Liquid Tube, Ball Sort, Number Sums, Nonogram, Find the Number, Solitaire, Spider Solitaire, FreeCell Solitaire, Pyramid Solitaire, Tripeaks Solitaire, Crescent Solitaire, Color Loops, Color Fill, Color Balls, Tens, Crossword, Number Search, Number Path, Color Connect, Mastermind, Typing Rush, Shikaku, Ring Sort, Traffic Jam, Parking Lot, Animal Escape, Odd Images, Memory Order, Mahjong Solitaire, and Science, Maths & GK quizzes.",
    path: "/profile",
  });
  const search = useSearch();
  const params = new URLSearchParams(search);
  const tabParam = params.get("tab");
  const sectionParam = params.get("section");

  const { profileId, isSignedIn, replitUser, restoreGuestProfile } = useAuth();
  const { data: profile, isLoading } = useGetProfile(profileId as number, {
    query: { queryKey: getGetProfileQueryKey(profileId as number), refetchOnMount: "always", staleTime: 0 },
  });
  const updateProfile = useUpdateProfile();

  // Stats tab
  const tabGameId: GameTab | null =
    tabParam === "memory" || tabParam === "jigsaw" || tabParam === "word-search" || tabParam === "minesweeper" || tabParam === "slide-puzzle" || tabParam === "game-2048" || tabParam === "jumble" || tabParam === "snake" || tabParam === "pipe-connect" || tabParam === "ball-roll" || tabParam === "maze" || tabParam === "maths-operator" || tabParam === "light-connect" || tabParam === "aptitude" || tabParam === "box-push" || tabParam === "liquid-tube" || tabParam === "ball-sort" || tabParam === "number-sums" || tabParam === "nonogram" || tabParam === "find-number" || tabParam === "solitaire" || tabParam === "spider" || tabParam === "freecell" || tabParam === "pyramid" || tabParam === "tripeaks" || tabParam === "crescent" || tabParam === "color-loops" || tabParam === "color-fill" || tabParam === "color-balls" || tabParam === "tens" || tabParam === "crossword" || tabParam === "number-search" || tabParam === "number-path" || tabParam === "color-connect" || tabParam === "mastermind" || tabParam === "typing-rush" || tabParam === "shikaku" || tabParam === "ring-sort" || tabParam === "bolt-sort" || tabParam === "traffic-jam" || tabParam === "parking-lot" || tabParam === "animal-escape" || tabParam === "odd-images" || tabParam === "memory-order" || tabParam === "mahjong" || tabParam === "rubiks" || tabParam === "sudoku" || tabParam === "science-quiz" || tabParam === "maths-quiz" || tabParam === "gk-quiz"
      ? tabParam as GameTab
      : null;
  const [gameTab, setGameTab] = useState<GameTab>(tabGameId ?? "sudoku");
  const [transferCode, setTransferCode] = useState("");
  const [restoreCode, setRestoreCode] = useState("");
  const [isGeneratingTransferCode, setIsGeneratingTransferCode] = useState(false);
  const [isRestoringGuest, setIsRestoringGuest] = useState(false);
  const [restoreConfirmationOpen, setRestoreConfirmationOpen] = useState(false);
  useEffect(() => {
    if (tabParam === "memory") setGameTab("memory");
    else if (tabParam === "jigsaw") setGameTab("jigsaw");
    else if (tabParam === "word-search") setGameTab("word-search");
    else if (tabParam === "minesweeper") setGameTab("minesweeper");
    else if (tabParam === "slide-puzzle") setGameTab("slide-puzzle");
    else if (tabParam === "game-2048") setGameTab("game-2048");
    else if (tabParam === "jumble") setGameTab("jumble");
    else if (tabParam === "snake") setGameTab("snake");
    else if (tabParam === "pipe-connect") setGameTab("pipe-connect");
    else if (tabParam === "ball-roll") setGameTab("ball-roll");
    else if (tabParam === "maze") setGameTab("maze");
    else if (tabParam === "maths-operator") setGameTab("maths-operator");
    else if (tabParam === "light-connect") setGameTab("light-connect");
    else if (tabParam === "aptitude") setGameTab("aptitude");
    else if (tabParam === "box-push") setGameTab("box-push");
    else if (tabParam === "liquid-tube") setGameTab("liquid-tube");
    else if (tabParam === "ball-sort") setGameTab("ball-sort");
    else if (tabParam === "number-sums") setGameTab("number-sums");
    else if (tabParam === "nonogram") setGameTab("nonogram");
    else if (tabParam === "find-number") setGameTab("find-number");
    else if (tabParam === "solitaire") setGameTab("solitaire");
    else if (tabParam === "spider") setGameTab("spider");
    else if (tabParam === "freecell") setGameTab("freecell");
    else if (tabParam === "pyramid") setGameTab("pyramid");
    else if (tabParam === "tripeaks") setGameTab("tripeaks");
    else if (tabParam === "crescent") setGameTab("crescent");
    else if (tabParam === "color-loops") setGameTab("color-loops");
    else if (tabParam === "color-fill") setGameTab("color-fill");
    else if (tabParam === "color-balls") setGameTab("color-balls");
    else if (tabParam === "tens") setGameTab("tens");
    else if (tabParam === "crossword") setGameTab("crossword");
    else if (tabParam === "number-search") setGameTab("number-search");
    else if (tabParam === "number-path") setGameTab("number-path");
    else if (tabParam === "color-connect") setGameTab("color-connect");
    else if (tabParam === "mastermind") setGameTab("mastermind");
    else if (tabParam === "typing-rush") setGameTab("typing-rush");
    else if (tabParam === "shikaku") setGameTab("shikaku");
    else if (tabParam === "ring-sort") setGameTab("ring-sort");
    else if (tabParam === "bolt-sort" && BOLT_SORT_VISIBLE) setGameTab("bolt-sort");
    else if (tabParam === "traffic-jam") setGameTab("traffic-jam");
    else if (tabParam === "parking-lot") setGameTab("parking-lot");
    else if (tabParam === "animal-escape") setGameTab("animal-escape");
    else if (tabParam === "odd-images") setGameTab("odd-images");
    else if (tabParam === "memory-order") setGameTab("memory-order");
    else if (tabParam === "mahjong") setGameTab("mahjong");
    else if (tabParam === "rubiks" && RUBIKS_VISIBLE) setGameTab("rubiks");
    else if (tabParam === "sudoku") setGameTab("sudoku");
    else if (quizSubjectForGameId(tabParam)) setGameTab(tabParam as GameTab);
  }, [tabParam]);

  const { data: stats, isLoading: statsLoading } = useGetPlayerStats(profileId as number, {
    query: { queryKey: getGetPlayerStatsQueryKey(profileId as number), enabled: !!profileId },
  });

  const statsSectionRef = React.useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!isLoading && !statsLoading && tabGameId) {
      const frame = window.requestAnimationFrame(() => {
        const target = sectionParam === "achievements"
          ? document.getElementById(`profile-achievements-${tabParam}`)
          : document.getElementById("profile-game-stats") ?? statsSectionRef.current;
        target?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
      return () => window.cancelAnimationFrame(frame);
    }
    return undefined;
  }, [isLoading, statsLoading, tabParam, sectionParam, tabGameId]);

  const { data: tournamentStreak } = useQuery<TournamentStreakData>({
    queryKey: ["tournament-streak", profileId],
    queryFn: () => customFetch<TournamentStreakData>(`/api/tournaments/streak/${profileId}`),
    enabled: !!profileId,
  });

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { username: "", soundEnabled: true, showTimer: true, emailGameUpdates: true, emailAppUpdates: true, adFree: false, gameMode: "4all" },
    values: profile
      ? {
          username: profile.username,
          soundEnabled: profile.soundEnabled ?? true,
          showTimer: profile.showTimer ?? true,
          emailGameUpdates: profile.emailGameUpdates ?? true,
          emailAppUpdates: profile.emailAppUpdates ?? true,
          adFree: profile.adFree ?? false,
          gameMode: (profile.gameMode ?? "4all") as "children" | "adult" | "4all",
        }
      : undefined,
  });

  const { fontSizeId, setFontSize } = useFontSize();
  const [deviceView, setDeviceView] = useState<PortalGameView>(() => getPortalView(profileId));
  const [reduceMotion, setReduceMotionState] = useState<boolean>(() => getReduceMotion());
  const [achievementDisplay, setAchievementDisplay] = useAchievementDisplayMode(profileId);

  useEffect(() => {
    setDeviceView(getPortalView(profileId));
  }, [profileId]);

  const onSubmit = async (data: ProfileFormValues) => {
    if (!profileId) return;
    try {
      await updateProfile.mutateAsync({ id: profileId, data });
      syncAdFreeFlag(data.adFree);
      toast.success("Settings saved");
    } catch {
      toast.error("Failed to save settings");
    }
  };

  const createGuestTransferCode = async () => {
    if (!profileId) return;
    const deviceId = localStorage.getItem("sudoku-device-id");
    if (!deviceId) {
      toast.error("This device's guest identity is not available. Reload and try again.");
      return;
    }
    setIsGeneratingTransferCode(true);
    try {
      const result = await customFetch<{ code: string; expiresAt: string }>(
        `/api/profiles/${profileId}/transfer-code`,
        { method: "POST", data: { deviceId } },
      );
      setTransferCode(result.code);
      toast.success("Transfer code created. It can be used once for the next 10 minutes.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not create a transfer code.");
    } finally {
      setIsGeneratingTransferCode(false);
    }
  };

  const copyGuestTransferCode = async () => {
    if (!transferCode) return;
    try {
      await navigator.clipboard.writeText(transferCode);
      toast.success("Transfer code copied.");
    } catch {
      toast.error("Copy is unavailable here. Select and copy the code instead.");
    }
  };

  const submitGuestRestore = async () => {
    setIsRestoringGuest(true);
    try {
      await restoreGuestProfile(restoreCode.replace(/-/g, ""));
      setTransferCode("");
      setRestoreCode("");
      setRestoreConfirmationOpen(false);
      toast.success("Guest profile restored.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not restore this guest profile.");
    } finally {
      setIsRestoringGuest(false);
    }
  };

  const { data: badges } = useGetProfileBadges(profileId as number, {
    query: { queryKey: getGetProfileBadgesQueryKey(profileId as number), enabled: !!profileId },
  });

  const [shareSheetToken, setShareSheetToken] = React.useState<string | null>(null);
  const shareSheetBadge = badges?.find((b) => b.shareToken === shareSheetToken);
  const shareSheetMeta = shareSheetBadge ? (BADGE_META[shareSheetBadge.badgeType] ?? BADGE_META["weekly_1st"]) : null;
  const shareSheetUrl = shareSheetToken
    ? appShareUrlForPath(`${import.meta.env.BASE_URL.replace(/\/$/, "")}/badges/${encodeURIComponent(shareSheetToken)}`)
    : "";

  const formatTime = (seconds: number | null | undefined) => {
    if (seconds == null) return "--:--";
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  if (isLoading) {
    return <div className="p-8 text-center text-muted-foreground">Loading…</div>;
  }

  const mem = stats?.memory;
  const jigsawStats = stats?.jigsaw;

  return (
    <div className="max-w-2xl md:max-w-3xl lg:max-w-6xl mx-auto w-full space-y-8">
      <div className="space-y-1 bg-card rounded-2xl px-5 py-4 border border-border">
        <div className="flex items-center justify-between gap-3">
          <div className="space-y-1">
            <h1 className="text-3xl font-serif font-bold tracking-tight">Account</h1>
            <p className="text-muted-foreground">Your profile, stats, and game preferences.</p>
          </div>
          {profileId != null && (
            <Button asChild variant="outline" size="sm" className="max-w-[8.5rem] shrink-0 profile-public-link">
              <Link href={`/player/${profileId}`}>
                <ExternalLink className="w-4 h-4 shrink-0" />
                <span className="profile-public-link-label inline-flex flex-wrap items-baseline justify-center gap-x-1 leading-tight">
                  <span>Public</span>
                  <span>profile</span>
                </span>
              </Link>
            </Button>
          )}
        </div>
      </div>

      {/* ── Level / XP ───────────────────────────────────────────────────── */}
      {profileId && profile && (
        <>
          <LevelCard xp={profile.xp ?? 0} />
          <RankGuide currentXp={profile.xp ?? 0} />
        </>
      )}

      {/* ── Gems ─────────────────────────────────────────────────────────── */}
      {profileId && profile && (
        <Card className="bg-gradient-to-br from-cyan-50 to-sky-50 dark:from-cyan-950/40 dark:to-sky-950/40 border-cyan-200 dark:border-cyan-800">
          <CardContent className="pt-5 pb-5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-cyan-100 dark:bg-cyan-900 flex items-center justify-center">
                <Gem className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <p className="text-sm font-semibold text-cyan-800 dark:text-cyan-200">Gem Balance</p>
                  <Popover>
                    <PopoverTrigger asChild>
                      <button className="text-cyan-500 hover:text-cyan-700 dark:hover:text-cyan-300 transition-colors">
                        <Info className="w-3.5 h-3.5" />
                      </button>
                    </PopoverTrigger>
                    <PopoverContent className="w-72 text-sm" side="bottom" align="start">
                      <p className="font-semibold mb-2 flex items-center gap-1.5">
                        <Gem className="w-4 h-4 text-cyan-500" /> How to earn gems
                      </p>
                      <ul className="space-y-2 text-muted-foreground">
                        <li className="flex items-start gap-2">
                          <span className="text-base leading-none mt-0.5">🧩</span>
                          <span><span className="font-medium text-foreground">Complete a Sudoku</span> — earn gems based on difficulty. <span className="font-medium text-foreground">Complete Memory Match</span> — earn gems based on board size. <span className="font-medium text-foreground">Complete a Jigsaw</span> — earn points based on board size, time, moves, and assists, plus XP and gems based on board size.</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-base leading-none mt-0.5">🔥</span>
                          <span><span className="font-medium text-foreground">Daily login streak</span> — log in every day to increase your tier and earn more gems.</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-base leading-none mt-0.5">⚔️</span>
                          <span><span className="font-medium text-foreground">Win a challenge or duel</span> — beat your opponent's score to earn 10💎.</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-base leading-none mt-0.5">📅</span>
                          <span><span className="font-medium text-foreground">Memory challenges</span> — earn 1💎 for the daily challenge and 3💎 for the weekly challenge.</span>
                        </li>
                      </ul>
                    </PopoverContent>
                  </Popover>
                </div>
                <p className="text-xs text-cyan-600 dark:text-cyan-400 mt-0.5">
                  Tap <Info className="w-3 h-3 inline" /> to see all the ways to earn gems
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-3xl font-black text-cyan-700 dark:text-cyan-300 tabular-nums">
                {(profile.gems ?? 0).toLocaleString()}
              </p>
              <p className="text-xs text-cyan-500 dark:text-cyan-500 mt-0.5">💎 gems</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── Game Preferences ─────────────────────────────────────────────── */}
      {profileId && (
        <Card>
          <CardHeader>
            <CardTitle>Game Preferences</CardTitle>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                  control={form.control}
                  name="username"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Display Name</FormLabel>
                      <FormControl><Input placeholder="Enter display name" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="soundEnabled"
                  render={({ field }) => (
                    <FormItem className="flex items-center justify-between rounded-lg border p-4">
                      <div className="flex items-center gap-3">
                        <Volume2 className="w-4 h-4 text-muted-foreground" />
                        <div>
                          <FormLabel className="text-base">Sound Effects</FormLabel>
                          <FormDescription>Play sounds during gameplay.</FormDescription>
                        </div>
                      </div>
                      <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="showTimer"
                  render={({ field }) => (
                    <FormItem className="flex items-center justify-between rounded-lg border p-4">
                      <div className="flex items-center gap-3">
                        <Clock className="w-4 h-4 text-muted-foreground" />
                        <div>
                        <FormLabel className="text-base">Show Timer</FormLabel>
                        <FormDescription>Display elapsed time during gameplay.</FormDescription>
                        </div>
                      </div>
                      <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="emailGameUpdates"
                  render={({ field }) => (
                    <FormItem className="flex items-center justify-between rounded-lg border p-4">
                      <div className="flex items-center gap-3">
                        <Mail className="w-4 h-4 text-muted-foreground" />
                        <div>
                          <FormLabel className="text-base">Game Emails</FormLabel>
                          <FormDescription>Challenge invites and game-related emails.</FormDescription>
                        </div>
                      </div>
                      <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="emailAppUpdates"
                  render={({ field }) => (
                    <FormItem className="flex items-center justify-between rounded-lg border p-4">
                      <div className="flex items-center gap-3">
                        <Newspaper className="w-4 h-4 text-muted-foreground" />
                        <div>
                          <FormLabel className="text-base">App Emails</FormLabel>
                          <FormDescription>News, announcements and other app updates.</FormDescription>
                        </div>
                      </div>
                      <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                    </FormItem>
                  )}
                />
                {/* Ad-Free toggle hidden until payments are integrated — the
                    adFree value still round-trips through the form so saving
                    other preferences never resets a granted flag. */}
                <FormField
                  control={form.control}
                  name="gameMode"
                  render={({ field }) => (
                    <FormItem className="rounded-lg border p-4 space-y-3">
                      <div>
                        <FormLabel className="text-base">Game Mode</FormLabel>
                        <FormDescription>Controls which grid sizes are offered in Play Brain Games.</FormDescription>
                      </div>
                      <FormControl>
                        <ToggleGroup
                          type="single"
                          value={field.value}
                          onValueChange={v => v && field.onChange(v)}
                          className="grid grid-cols-3 gap-2"
                        >
                          <ToggleGroupItem value="children" className="flex-col h-16 gap-1 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">
                            <Baby className="w-4 h-4" />
                            <span className="text-xs font-semibold">Starter</span>
                            <span className="text-[10px] opacity-70 leading-none">Easy + Medium</span>
                          </ToggleGroupItem>
                          <ToggleGroupItem value="4all" className="flex-col h-16 gap-1 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">
                            <Globe className="w-4 h-4" />
                            <span className="text-xs font-semibold">4 All</span>
                            <span className="text-[10px] opacity-70 leading-none">All levels</span>
                          </ToggleGroupItem>
                          <ToggleGroupItem value="adult" className="flex-col h-16 gap-1 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">
                            <Dumbbell className="w-4 h-4" />
                            <span className="text-xs font-semibold">Game Master</span>
                            <span className="text-[10px] opacity-70 leading-none">Hard + Expert</span>
                          </ToggleGroupItem>
                        </ToggleGroup>
                      </FormControl>
                    </FormItem>
                  )}
                />
                <Button type="submit" className="w-full" disabled={updateProfile.isPending}>
                  {updateProfile.isPending ? "Saving…" : "Save Preferences"}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      )}

      {/* ── This device ──────────────────────────────────────────────────── */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Smartphone className="w-4 h-4" /> This device
          </CardTitle>
          <CardDescription className="text-xs">
            Display preferences saved on this device only — they apply immediately.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-lg border p-4 space-y-3">
            <div>
              <p className="text-base font-medium">Games view</p>
              <p className="text-sm text-muted-foreground">How games are shown on the home screen.</p>
            </div>
            <ToggleGroup
              type="single"
              value={deviceView}
              onValueChange={(v) => {
                if (!v) return;
                const view = v as PortalGameView;
                setDeviceView(view);
                setPortalView(profileId, view);
              }}
              className="grid grid-cols-3 gap-2"
            >
              <ToggleGroupItem value="box" className="flex-col h-16 gap-1 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">
                <LayoutDashboard className="w-4 h-4" />
                <span className="text-xs font-semibold">Cards</span>
              </ToggleGroupItem>
              <ToggleGroupItem value="grid" className="flex-col h-16 gap-1 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">
                <LayoutGrid className="w-4 h-4" />
                <span className="text-xs font-semibold">Grid</span>
              </ToggleGroupItem>
              <ToggleGroupItem value="list" className="flex-col h-16 gap-1 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">
                <List className="w-4 h-4" />
                <span className="text-xs font-semibold">List</span>
              </ToggleGroupItem>
            </ToggleGroup>
          </div>

          <div className="rounded-lg border p-4 space-y-3">
            <div>
              <p className="text-base font-medium">Achievements</p>
              <p className="text-sm text-muted-foreground">How newly unlocked achievements are shown after a game.</p>
            </div>
            <ToggleGroup
              type="single"
              value={achievementDisplay}
              onValueChange={(v) => {
                if (!v) return;
                setAchievementDisplay(v as AchievementDisplayMode);
              }}
              className="grid grid-cols-2 gap-2"
            >
              <ToggleGroupItem value="modal" className="flex-col h-16 gap-1 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">
                <Bell className="w-4 h-4" />
                <span className="text-xs font-semibold">Popup</span>
                <span className="text-[10px] opacity-70 leading-none">Modal dialog</span>
              </ToggleGroupItem>
              <ToggleGroupItem value="inline" className="flex-col h-16 gap-1 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">
                <List className="w-4 h-4" />
                <span className="text-xs font-semibold">Inline</span>
                <span className="text-[10px] opacity-70 leading-none">On result screen</span>
              </ToggleGroupItem>
            </ToggleGroup>
          </div>

          <div className="rounded-lg border p-4 space-y-3">
            <div className="flex items-center gap-3">
              <Type className="w-4 h-4 text-muted-foreground" />
              <div>
                <p className="text-base font-medium">Text size</p>
                <p className="text-sm text-muted-foreground">Scales text across the whole app.</p>
              </div>
            </div>
            <Select value={fontSizeId} onValueChange={(v) => setFontSize(v as typeof fontSizeId)}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FONT_SIZE_OPTIONS.map((option) => (
                  <SelectItem key={option.id} value={option.id} data-font-size-option={option.id}>
                    {option.label} — {option.description}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center justify-between rounded-lg border p-4">
            <div className="flex items-center gap-3">
              <Accessibility className="w-4 h-4 text-muted-foreground" />
              <div>
                <p className="text-base font-medium">Reduce motion</p>
                <p className="text-sm text-muted-foreground">Minimize animations and transitions.</p>
              </div>
            </div>
            <Switch
              checked={reduceMotion}
              onCheckedChange={(on) => {
                setReduceMotionState(on);
                setReduceMotion(on);
              }}
            />
          </div>
        </CardContent>
      </Card>

      {/* ── Identity ─────────────────────────────────────────────────────── */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            {isSignedIn ? <User className="w-4 h-4" /> : <Smartphone className="w-4 h-4" />}
            {isSignedIn ? "Signed-in Account" : "Anonymous (Device)"}
          </CardTitle>
          {!isSignedIn && (
            <CardDescription className="text-xs">
              Sign in to sync your progress across devices.
            </CardDescription>
          )}
        </CardHeader>
        <CardContent className="space-y-4">
          {isSignedIn && replitUser ? (
            <div className="flex items-center gap-4">
              <CachedAvatar
                src={replitUser.profileImageUrl}
                className="w-14 h-14 rounded-full object-cover border-2 border-border"
              />
              <div className="min-w-0">
                <p className="font-semibold truncate">
                  {profile?.username ?? (
                    replitUser.firstName && replitUser.lastName
                      ? `${replitUser.firstName} ${replitUser.lastName}`
                      : replitUser.firstName ?? replitUser.email ?? "User"
                  )}
                </p>
                {replitUser.email && <p className="text-sm text-muted-foreground truncate">{replitUser.email}</p>}
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-secondary flex items-center justify-center text-xl">🎮</div>
              <div>
                <p className="font-semibold">{profile?.username}</p>
                <p className="text-xs text-muted-foreground">Playing on this device only</p>
              </div>
            </div>
          )}
          {isSignedIn ? (
            <Button
              variant="outline"
              className="w-full gap-2 text-destructive hover:text-destructive"
              onClick={() => { void signOut().catch((error: unknown) => toast.error(error instanceof Error ? error.message : "Could not sign out.")); }}
            >
              <LogOut className="w-4 h-4" /> Sign out
            </Button>
          ) : (
            <Button
              className="w-full gap-2"
              onClick={() => { void startGoogleSignIn().catch((error: unknown) => toast.error(error instanceof Error ? error.message : "Could not start Google sign-in.")); }}
            >
              <LogIn className="w-4 h-4" /> Sign in
            </Button>
          )}
          {isSignedIn && profile?.isAdmin === true && (
            <Button asChild variant="outline" className="w-full gap-2">
              <Link href="/admin">
                <ShieldCheck className="w-4 h-4" /> Admin panel
              </Link>
            </Button>
          )}
          {isSignedIn && (
            <Button
              asChild
              variant="outline"
              className="w-full gap-2 text-destructive hover:text-destructive"
            >
              <Link href="/account-deletion">
                <Trash2 className="w-4 h-4" /> Delete account and data
              </Link>
            </Button>
          )}
          {!isSignedIn && (
            <div className="space-y-4 border-t border-border pt-4">
              <div className="space-y-1">
                <p className="text-sm font-semibold">Use this guest profile on another device</p>
                <p className="text-xs text-muted-foreground">
                  Create a one-use code here, then enter it in the other browser or installed app. Both devices will use this guest profile. The code expires after 10 minutes.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={createGuestTransferCode}
                disabled={!profileId || isGeneratingTransferCode}
              >
                {isGeneratingTransferCode ? "Creating code…" : transferCode ? "Create a new transfer code" : "Create transfer code"}
              </Button>
              {transferCode && (
                <div className="flex gap-2">
                  <Input aria-label="Guest profile transfer code" value={transferCode} readOnly className="font-mono text-center tracking-wider" />
                  <Button type="button" variant="outline" size="icon" onClick={copyGuestTransferCode} aria-label="Copy transfer code">
                    <Copy className="w-4 h-4" />
                  </Button>
                </div>
              )}
              <div className="space-y-2">
                <label htmlFor="guest-restore-code" className="text-sm font-medium">Restore a guest profile</label>
                <div className="flex gap-2">
                  <Input
                    id="guest-restore-code"
                    value={restoreCode}
                    onChange={(event) => {
                      const raw = event.target.value.toUpperCase().replace(/[^A-F0-9]/g, "").slice(0, 16);
                      setRestoreCode(raw.match(/.{1,4}/g)?.join("-") ?? raw);
                    }}
                    placeholder="ABCD-1234-5678-9ABC"
                    autoCapitalize="characters"
                    autoComplete="off"
                    className="font-mono tracking-wider"
                  />
                  <Button
                    type="button"
                    onClick={() => setRestoreConfirmationOpen(true)}
                    disabled={restoreCode.replace(/-/g, "").length !== 16}
                  >
                    Restore
                  </Button>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <AlertDialog open={restoreConfirmationOpen} onOpenChange={setRestoreConfirmationOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Switch to this guest profile?</AlertDialogTitle>
            <AlertDialogDescription>
              This device will switch to the profile in the code; profiles are not merged. If this device has guest progress you want to keep, create a transfer code for it first. Switching does not delete its server-side progress.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isRestoringGuest}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={isRestoringGuest}
              onClick={(event) => {
                event.preventDefault();
                void submitGuestRestore();
              }}
            >
              {isRestoringGuest ? "Restoring…" : "Switch profile"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ── Merge Guest Progress (shown only for signed-in users with guest data) ── */}
      {isSignedIn && <MergeGuestProgress />}

      {/* ── Statistics ───────────────────────────────────────────────────── */}
      {profileId && (
        <div ref={statsSectionRef} id="statistics" className="space-y-4 scroll-mt-20">
          <div className="flex items-center gap-2 bg-card rounded-2xl px-5 py-4 border border-border">
            <BarChart2 className="w-5 h-5 text-muted-foreground" />
            <h2 className="text-xl font-serif font-bold tracking-tight">Statistics</h2>
          </div>

          {/* ── Tournament Streak ─────────────────────────────────────────────── */}
          {tournamentStreak && tournamentStreak.totalTop3Finishes > 0 && (
            <Card
              className="cursor-pointer hover:border-violet-300 transition-colors border-violet-200/70 bg-gradient-to-br from-violet-50 to-purple-50"
              onClick={() => setLocation("/leaderboard")}
            >
              <CardContent className="pt-5 pb-5">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Trophy className="w-4 h-4 text-violet-500" />
                    <p className="text-sm font-semibold text-violet-800">Tournament Streak</p>
                  </div>
                  <span className="text-xs text-violet-500 underline underline-offset-2">View leaderboard →</span>
                </div>
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div>
                    <p className="text-2xl font-black text-violet-600 flex items-center justify-center gap-0.5">
                      {tournamentStreak.currentStreak > 0 && <span className="text-lg">🔥</span>}
                      {tournamentStreak.currentStreak}
                    </p>
                    <p className="text-xs text-muted-foreground">current</p>
                  </div>
                  <div>
                    <p className="text-2xl font-black text-foreground">{tournamentStreak.bestStreak}</p>
                    <p className="text-xs text-muted-foreground">best</p>
                  </div>
                  <div>
                    <p className="text-2xl font-black text-foreground">{tournamentStreak.totalTop3Finishes}</p>
                    <p className="text-xs text-muted-foreground">top-3 total</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* ── Tournament Badges ─────────────────────────────────────────────── */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Trophy className="w-4 h-4" /> Tournament Badges
              </CardTitle>
              {(!badges || badges.length === 0) && (
                <CardDescription className="text-xs">
                  Finish in the top 3 of a weekly or monthly tournament to earn badges.
                </CardDescription>
              )}
            </CardHeader>
            {badges && badges.length > 0 && (
              <CardContent className="space-y-3">
                {badges.map((badge) => {
                  const meta = BADGE_META[badge.badgeType] ?? BADGE_META["weekly_1st"];
                  return (
                    <div key={badge.id} className={`flex items-center justify-between gap-2 rounded-xl border-2 p-3 ${meta.borderColor}`}>
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={`w-10 h-10 shrink-0 rounded-full flex items-center justify-center text-2xl ${meta.bg}`}>
                          {meta.emoji}
                        </div>
                        <div className="min-w-0">
                          <p className={`text-sm font-bold truncate ${meta.color}`}>{meta.title}</p>
                          <p className="text-xs text-muted-foreground truncate">
                            {formatPeriodLabel(badge.tournamentPeriod)} · {badge.totalPoints.toLocaleString()} pts
                          </p>
                        </div>
                      </div>
                      <Button size="sm" variant="ghost" className="gap-1.5 text-xs h-8 shrink-0" onClick={() => setShareSheetToken(badge.shareToken)}>
                        <Share2 className="w-3.5 h-3.5" /> Share
                      </Button>
                    </div>
                  );
                })}
              </CardContent>
            )}
          </Card>

          {/* Game selector */}
          <div id="profile-game-stats" className="flex scroll-mt-24 items-center gap-2 rounded-xl border border-border bg-card px-3 py-2">
            <span className="flex shrink-0 items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <Trophy className="h-3.5 w-3.5" /> Game stats
            </span>
            <GameCombobox
              value={gameTab}
              onChange={(value) => setGameTab(value as GameTab)}
              ariaLabel="Game stats"
              triggerClassName="h-9 flex-1 bg-background sm:max-w-xs"
              options={([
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
                ["science-quiz", "Science Quiz"],
                ["maths-quiz", "Maths Quiz"],
                ["gk-quiz", "GK Quiz"],
              ] as const).filter((entry) => (RUBIKS_VISIBLE || entry[0] !== "rubiks") && (BOLT_SORT_VISIBLE || entry[0] !== "bolt-sort")).sort((a, b) => categoryRank(a[0]) - categoryRank(b[0])).map(([id, label]) => {
                const Icon = GAME_ICONS[id];
                const category = gameCategoryFor(id);
                return { value: id, label, group: category ? GAME_CATEGORY_LABELS[category] : undefined, icon: <Icon className={`h-4 w-4 shrink-0 ${gameIconColor(id)}`} /> };
              })}
            />
          </div>

          {statsLoading && (
            <div className="space-y-4">
              <Skeleton className="h-48 w-full" />
              <div className="grid grid-cols-2 gap-4">
                <Skeleton className="h-24" /><Skeleton className="h-24" />
                <Skeleton className="h-24" /><Skeleton className="h-24" />
              </div>
            </div>
          )}

          {/* ── Sudoku tab ───────────────────────────────────── */}
          {!statsLoading && gameTab === "sudoku" && (
            <div className="space-y-4 animate-in fade-in duration-300">
              <StreakCalendar profileId={profileId} />

              {stats ? (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <Card className="bg-card border-primary/10 shadow-sm">
                      <CardContent className="p-5 flex flex-col items-center text-center gap-2">
                        <div className="p-3 bg-primary/10 rounded-full text-primary"><Hash className="w-5 h-5" /></div>
                        <p className="text-xs text-muted-foreground">Total Games</p>
                        <p className="text-2xl font-bold">{stats.totalGames}</p>
                      </CardContent>
                    </Card>
                    <Card className="bg-card border-primary/10 shadow-sm">
                      <CardContent className="p-5 flex flex-col items-center text-center gap-2">
                        <div className="p-3 bg-green-100 text-green-700 rounded-full"><Target className="w-5 h-5" /></div>
                        <p className="text-xs text-muted-foreground">Win Rate</p>
                        <p className="text-2xl font-bold">{Math.round((stats.winRate || 0) * 100)}%</p>
                      </CardContent>
                    </Card>
                    <Card className="bg-card border-primary/10 shadow-sm">
                      <CardContent className="p-5 flex flex-col items-center text-center gap-2">
                        <div className="p-3 bg-orange-100 text-orange-700 rounded-full"><Zap className="w-5 h-5" /></div>
                        <p className="text-xs text-muted-foreground">Win Streak</p>
                        <p className="text-2xl font-bold">{stats.currentStreak || 0}</p>
                      </CardContent>
                    </Card>
                    <Card className="bg-card border-primary/10 shadow-sm">
                      <CardContent className="p-5 flex flex-col items-center text-center gap-2">
                        <div className="p-3 bg-blue-100 text-blue-700 rounded-full"><TrendingUp className="w-5 h-5" /></div>
                        <p className="text-xs text-muted-foreground">Total Wins</p>
                        <p className="text-2xl font-bold">{stats.totalWins}</p>
                      </CardContent>
                    </Card>
                  </div>

                  <BestTimesSudoku stats={stats} formatTime={formatTime} />
                </>
              ) : (
                <p className="text-center text-sm text-muted-foreground py-4">Play some Sudoku games to see your stats!</p>
              )}

              <AchievementsCard profileId={profileId} game="sudoku" />
            </div>
          )}

          {/* ── Memory tab ───────────────────────────────────── */}
          {!statsLoading && gameTab === "memory" && (
            <div className="space-y-4 animate-in fade-in duration-300">
              <MemoryStreakCalendar profileId={profileId} />

              {mem ? (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <Card className="bg-card border-purple-100 shadow-sm">
                      <CardContent className="p-5 flex flex-col items-center text-center gap-2">
                        <div className="p-3 bg-purple-100 rounded-full text-purple-600"><Layers className="w-5 h-5" /></div>
                        <p className="text-xs text-muted-foreground">Total Games</p>
                        <p className="text-2xl font-bold">{mem.totalGames ?? 0}</p>
                      </CardContent>
                    </Card>
                    <Card className="bg-card border-purple-100 shadow-sm">
                      <CardContent className="p-5 flex flex-col items-center text-center gap-2">
                        <div className="p-3 bg-green-100 text-green-700 rounded-full"><Target className="w-5 h-5" /></div>
                        <p className="text-xs text-muted-foreground">Complete Rate</p>
                        <p className="text-2xl font-bold">{Math.round((mem.winRate || 0) * 100)}%</p>
                      </CardContent>
                    </Card>
                    <Card className="bg-card border-purple-100 shadow-sm">
                      <CardContent className="p-5 flex flex-col items-center text-center gap-2">
                        <div className="p-3 bg-purple-100 text-purple-700 rounded-full"><Flame className="w-5 h-5" /></div>
                        <p className="text-xs text-muted-foreground">Win Streak</p>
                        <p className="text-2xl font-bold">{mem.winStreak ?? 0}</p>
                      </CardContent>
                    </Card>
                    <Card className="bg-card border-purple-100 shadow-sm">
                      <CardContent className="p-5 flex flex-col items-center text-center gap-2">
                        <div className="p-3 bg-blue-100 text-blue-700 rounded-full"><TrendingUp className="w-5 h-5" /></div>
                        <p className="text-xs text-muted-foreground">Total Wins</p>
                        <p className="text-2xl font-bold">{mem.totalWins ?? 0}</p>
                      </CardContent>
                    </Card>
                  </div>

                  <BestTimesMemory mem={mem} formatTime={formatTime} />
                </>
              ) : (
                <p className="text-center text-sm text-muted-foreground py-4">Play some Memory Match games to see your stats!</p>
              )}

              <AchievementsCard profileId={profileId} game="memory" />
            </div>
          )}

          {/* ── Jigsaw tab ───────────────────────────────────── */}
          {!statsLoading && gameTab === "jigsaw" && (
            <div className="space-y-4 animate-in fade-in duration-300">
              <JigsawDailyCalendar profileId={profileId} />

              {jigsawStats ? (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <Card className="border-amber-200/60 bg-card shadow-sm dark:border-amber-900/40">
                      <CardContent className="flex flex-col items-center gap-2 p-5 text-center">
                        <div className="rounded-full bg-amber-100 p-3 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300"><Puzzle className="h-5 w-5" /></div>
                        <p className="text-xs text-muted-foreground">Games Played</p>
                        <p className="text-2xl font-bold">{jigsawStats.totalGames ?? 0}</p>
                      </CardContent>
                    </Card>
                    <Card className="border-amber-200/60 bg-card shadow-sm dark:border-amber-900/40">
                      <CardContent className="flex flex-col items-center gap-2 p-5 text-center">
                        <div className="rounded-full bg-green-100 p-3 text-green-700"><Target className="h-5 w-5" /></div>
                        <p className="text-xs text-muted-foreground">Win Rate</p>
                        <p className="text-2xl font-bold">{Math.round(((jigsawStats.winRate ?? 0) * 100))}%</p>
                      </CardContent>
                    </Card>
                    <Card className="border-amber-200/60 bg-card shadow-sm dark:border-amber-900/40">
                      <CardContent className="flex flex-col items-center gap-2 p-5 text-center">
                        <div className="rounded-full bg-orange-100 p-3 text-orange-700"><Trophy className="h-5 w-5" /></div>
                        <p className="text-xs text-muted-foreground">Total Wins</p>
                        <p className="text-2xl font-bold">{jigsawStats.totalWins ?? 0}</p>
                      </CardContent>
                    </Card>
                    <Card className="border-amber-200/60 bg-card shadow-sm dark:border-amber-900/40">
                      <CardContent className="flex flex-col items-center gap-2 p-5 text-center">
                        <div className="rounded-full bg-blue-100 p-3 text-blue-700"><TrendingUp className="h-5 w-5" /></div>
                        <p className="text-xs text-muted-foreground">Jigsaw Points</p>
                        <p className="text-2xl font-bold">{(jigsawStats.totalPoints ?? 0).toLocaleString()}</p>
                      </CardContent>
                    </Card>
                  </div>
                  <BestTimesJigsaw stats={jigsawStats} formatTime={formatTime} />
                  <AchievementsCard profileId={profileId} game="jigsaw" />
                </>
              ) : (
                <>
                  <p className="rounded-xl border bg-card p-5 text-center text-sm text-muted-foreground">No completed games yet. Play a Jigsaw puzzle to start tracking your statistics.</p>
                  <BestTimesJigsaw stats={{}} formatTime={formatTime} />
                  <AchievementsCard profileId={profileId} game="jigsaw" />
                </>
              )}
            </div>
          )}
          {!statsLoading && gameTab === "word-search" && (
            <WordSearchStatsPanel profileId={profileId} />
          )}
          {!statsLoading && gameTab === "minesweeper" && (
            <MinesweeperStatsPanel profileId={profileId} />
          )}
          {!statsLoading && gameTab === "slide-puzzle" && (
            <SlidePuzzleStatsPanel profileId={profileId} />
          )}
          {!statsLoading && gameTab === "game-2048" && (
            <Game2048StatsPanel profileId={profileId} />
          )}
          {!statsLoading && gameTab === "jumble" && (
            <JumbleStatsPanel profileId={profileId} />
          )}
          {!statsLoading && gameTab === "snake" && (
            <SnakeStatsPanel profileId={profileId} />
          )}
          {!statsLoading && gameTab === "pipe-connect" && (
            <PipeConnectStatsPanel profileId={profileId} />
          )}
          {!statsLoading && gameTab === "ball-roll" && (
            <BallRollStatsPanel profileId={profileId} />
          )}
          {!statsLoading && gameTab === "maze" && (
            <MazeStatsPanel profileId={profileId} />
          )}
          {!statsLoading && gameTab === "maths-operator" && (
            <MathsOperatorStatsPanel profileId={profileId} />
          )}
          {!statsLoading && gameTab === "light-connect" && (
            <LightConnectStatsPanel profileId={profileId} />
          )}
          {!statsLoading && gameTab === "aptitude" && (
            <AptitudeStatsPanel profileId={profileId} />
          )}
          {!statsLoading && gameTab === "box-push" && (
            <BoxPushStatsPanel profileId={profileId} />
          )}
          {!statsLoading && gameTab === "liquid-tube" && (
            <LiquidTubeStatsPanel profileId={profileId} />
          )}
          {!statsLoading && gameTab === "ball-sort" && (
            <BallSortStatsPanel profileId={profileId} />
          )}
          {!statsLoading && gameTab === "number-sums" && (
            <NumberSumsStatsPanel profileId={profileId} />
          )}
          {!statsLoading && gameTab === "nonogram" && (
            <NonogramStatsPanel profileId={profileId} />
          )}
          {!statsLoading && gameTab === "find-number" && (
            <FindNumberStatsPanel profileId={profileId} />
          )}
          {!statsLoading && gameTab === "solitaire" && (
            <SolitaireStatsPanel profileId={profileId} />
          )}
          {!statsLoading && gameTab === "spider" && (
            <SpiderStatsPanel profileId={profileId} />
          )}
          {!statsLoading && gameTab === "freecell" && (
            <FreecellStatsPanel profileId={profileId} />
          )}
          {!statsLoading && gameTab === "pyramid" && (
            <PyramidStatsPanel profileId={profileId} />
          )}
          {!statsLoading && gameTab === "tripeaks" && (
            <TripeaksStatsPanel profileId={profileId} />
          )}
          {!statsLoading && gameTab === "crescent" && (
            <CrescentStatsPanel profileId={profileId} />
          )}
          {!statsLoading && gameTab === "color-loops" && (
            <ColorLoopsStatsPanel profileId={profileId} />
          )}
          {!statsLoading && gameTab === "color-fill" && (
            <ColorFillStatsPanel profileId={profileId} />
          )}
          {!statsLoading && gameTab === "color-balls" && (
            <ColorBallsStatsPanel profileId={profileId} />
          )}
          {!statsLoading && gameTab === "tens" && (
            <TensStatsPanel profileId={profileId} />
          )}
          {!statsLoading && gameTab === "crossword" && (
            <CrosswordStatsPanel profileId={profileId} />
          )}
          {!statsLoading && gameTab === "number-search" && (
            <NumberSearchStatsPanel profileId={profileId} />
          )}
          {!statsLoading && gameTab === "number-path" && (
            <NumberPathStatsPanel profileId={profileId} />
          )}
          {!statsLoading && gameTab === "color-connect" && (
            <ColorConnectStatsPanel profileId={profileId} />
          )}
          {!statsLoading && gameTab === "mastermind" && (
            <MastermindStatsPanel profileId={profileId} />
          )}
          {!statsLoading && gameTab === "typing-rush" && (
            <TypingRushStatsPanel profileId={profileId} />
          )}
          {!statsLoading && gameTab === "shikaku" && (
            <ShikakuStatsPanel profileId={profileId} />
          )}
          {!statsLoading && BOLT_SORT_VISIBLE && gameTab === "bolt-sort" && (
            <BoltSortStatsPanel profileId={profileId} />
          )}
          {!statsLoading && gameTab === "traffic-jam" && (
            <TrafficJamStatsPanel profileId={profileId} />
          )}
          {!statsLoading && gameTab === "parking-lot" && (
            <ParkingLotStatsPanel profileId={profileId} />
          )}
          {!statsLoading && gameTab === "animal-escape" && (
            <AnimalEscapeStatsPanel profileId={profileId} />
          )}
          {!statsLoading && gameTab === "ring-sort" && (
            <RingSortStatsPanel profileId={profileId} />
          )}
          {!statsLoading && gameTab === "odd-images" && (
            <OddImagesStatsPanel profileId={profileId} />
          )}
          {!statsLoading && gameTab === "memory-order" && (
            <MemoryOrderStatsPanel profileId={profileId} />
          )}
          {!statsLoading && gameTab === "mahjong" && (
            <MahjongStatsPanel profileId={profileId} />
          )}
          {!statsLoading && RUBIKS_VISIBLE && gameTab === "rubiks" && (
            <RubiksStatsPanel profileId={profileId} />
          )}
          {!statsLoading && quizSubjectForGameId(gameTab) && (
            <QuizStatsPanel profileId={profileId} subjectId={quizSubjectForGameId(gameTab)!} />
          )}
        </div>
      )}

      {shareSheetBadge && shareSheetMeta && (
        <BadgeShareSheet
          open={!!shareSheetToken}
          onClose={() => setShareSheetToken(null)}
          shareUrl={shareSheetUrl}
          badgeTitle={shareSheetMeta.title}
          username={profile?.username ?? "Player"}
          points={shareSheetBadge.totalPoints}
          period={formatPeriodLabel(shareSheetBadge.tournamentPeriod)}
        />
      )}

    </div>
  );
}
