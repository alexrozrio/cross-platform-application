import React, { useState, useEffect, useRef } from "react";
import { Link, useSearch, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import {
  useGetLeaderboard,
  useGetTournamentLeaderboard,
  customFetch,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Trophy,
  Medal,
  Award,
  Star,
  CalendarDays,
  Calendar,
  Zap,
  ChevronDown,
  ChevronUp,
  Brain,
  Box,
  Puzzle,
  Bomb,
  Grid2x2,
  LayoutGrid,
  WholeWord,
  Timer,
  Repeat2,
  TrendingUp,
  TrendingDown,
  Minus,
  Calculator,
  PartyPopper,
  Gift,
} from "lucide-react";
import { LevelBadge } from "@/components/level-badge";
import { getLevelFromXp } from "@/lib/levels";
import { usePageMeta } from "@/components/page-meta";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/hooks/use-auth";
import { showEventModal } from "@/hooks/use-event-modal";
import { QUIZ_LEVELS, QUIZ_SUBJECTS, quizGameId, quizSubject, type QuizSubject } from "@/lib/quiz";
import { MINESWEEPER_LEVELS, type MinesweeperDifficulty } from "@/lib/minesweeper";
import { SLIDE_PUZZLE_LEVELS, type SlidePuzzleDifficulty } from "@/lib/slide-puzzle";
import { GAME_2048_LEVELS } from "@/lib/game-2048";
import { JUMBLE_LEVELS } from "@/lib/jumble-words";
import { SNAKE_LEVELS } from "@/lib/snake";
import { PIPE_CONNECT_LEVELS } from "@/lib/pipe-connect";
import { BALL_ROLL_LEVELS } from "@/lib/ball-roll";
import { MAZE_LEVELS } from "@/lib/maze";
import { MATHS_OPERATOR_LEVELS } from "@/lib/maths-operator";
import { LIGHT_CONNECT_LEVELS } from "@/lib/light-connect";
import { APTITUDE_LEVELS } from "@/lib/aptitude";
import { BOX_PUSH_LEVELS } from "@/lib/box-push";
import { LIQUID_TUBE_LEVELS } from "@/lib/liquid-tube";
import { BALL_SORT_LEVELS } from "@/lib/ball-sort";
import { NUMBER_SUMS_LEVELS } from "@/lib/number-sums";
import { NONOGRAM_LEVELS } from "@/lib/nonogram";
import { FIND_NUMBER_LEVELS } from "@/lib/find-number";
import { SOLITAIRE_LEVELS } from "@/lib/solitaire";
import { SPIDER_LEVELS } from "@/lib/spider";
import { FREECELL_LEVELS } from "@/lib/freecell";
import { PYRAMID_LEVELS } from "@/lib/pyramid";
import { TRIPEAKS_LEVELS } from "@/lib/tripeaks";
import { CRESCENT_LEVELS } from "@/lib/crescent";
import { COLOR_LOOPS_LEVELS } from "@/lib/color-loops";
import { NUMBER_PATH_LEVELS } from "@/lib/number-path";
import { COLOR_CONNECT_LEVELS } from "@/lib/color-connect";
import { MASTERMIND_LEVELS } from "@/lib/mastermind";
import { RING_SORT_LEVELS } from "@/lib/ring-sort";
import { BOLT_SORT_LEVELS, BOLT_SORT_VISIBLE } from "@/lib/bolt-sort";
import { TRAFFIC_JAM_LEVELS } from "@/lib/traffic-jam";
import { PARKING_LOT_LEVELS } from "@/lib/parking-lot";
import { ANIMAL_ESCAPE_LEVELS } from "@/lib/animal-escape";
import { TYPING_RUSH_LEVELS } from "@/lib/typing-rush";
import { ODD_IMAGE_LEVELS, ODD_IMAGE_LEVEL_ORDER, type OddImageLevel } from "@/lib/odd-images";
import { MEMORY_ORDER_LEVELS, MEMORY_ORDER_LEVEL_ORDER, type MemoryOrderLevel } from "@/lib/memory-order";
import { MAHJONG_LEVELS, MAHJONG_LEVEL_ORDER, type MahjongLevel } from "@/lib/mahjong";
import { JIGSAW_SIZE_NAMES } from "@/lib/jigsaw-session";
import { GAME_ICONS, gameIconColor } from "@/lib/game-icons";
import { GAME_CATEGORY_LABELS, GAME_CATEGORY_ORDER, gameCategoryFor } from "@/lib/game-categories";
import { RUBIKS_VISIBLE } from "@/lib/rubiks";
import { GameCover } from "@/components/game-cover";
import { gameBasePoints, sudokuBasePoints } from "@/lib/scoring-meta";

type MainTab = "alltime" | "weekly" | "monthly" | "festive";

interface FestiveEventInfo {
  name: string;
  startDate: string;
  endDate: string;
  gems: number[];
  frameImageUrl: string | null;
  backgroundImageUrl: string | null;
}

interface FestiveStatus {
  configured: boolean;
  phase: "disabled" | "upcoming" | "active" | "ended";
  event: FestiveEventInfo | null;
  serverTime?: string;
}

interface FestiveLeaderboardData {
  phase: string;
  event: FestiveEventInfo | null;
  periodLabel?: string;
  endsAt?: string;
  entries: {
    rank: number;
    profileId: number;
    username: string;
    avatar: string | null;
    xp: number;
    totalPoints: number;
    games: number;
  }[];
}

function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

/** Derive the UTC end Date from a period string ("YYYY-WNN" or "YYYY-MM"). */
function periodEndDate(period: string): Date {
  if (period.includes("-W")) {
    const [yearStr, weekStr] = period.split("-W");
    const year = parseInt(yearStr);
    const week = parseInt(weekStr);
    const jan4 = new Date(Date.UTC(year, 0, 4));
    const startOfWeek1 = new Date(jan4);
    startOfWeek1.setUTCDate(jan4.getUTCDate() - ((jan4.getUTCDay() || 7) - 1));
    const start = new Date(startOfWeek1);
    start.setUTCDate(startOfWeek1.getUTCDate() + (week - 1) * 7);
    const end = new Date(start);
    end.setUTCDate(start.getUTCDate() + 7);
    return end;
  } else {
    const [yearStr, monthStr] = period.split("-");
    const year = parseInt(yearStr);
    const month = parseInt(monthStr) - 1;
    return new Date(Date.UTC(year, month + 1, 1));
  }
}

/** Returns a live "Xd Yh Zm remaining" string, ticking every minute. */
function usePeriodCountdown(period: string | undefined): string {
  const [display, setDisplay] = useState("");

  useEffect(() => {
    if (!period) { setDisplay(""); return; }

    const compute = () => {
      const end = periodEndDate(period);
      const diffMs = end.getTime() - Date.now();
      if (diffMs <= 0) { setDisplay("Ended"); return; }
      const totalSec = Math.floor(diffMs / 1000);
      const days  = Math.floor(totalSec / 86400);
      const hours = Math.floor((totalSec % 86400) / 3600);
      const mins  = Math.floor((totalSec % 3600) / 60);
      const parts: string[] = [];
      if (days  > 0) parts.push(`${days}d`);
      if (hours > 0) parts.push(`${hours}h`);
      parts.push(`${mins}m`);
      setDisplay(parts.join(" ") + " remaining");
    };

    compute();
    const id = setInterval(compute, 60_000);
    return () => clearInterval(id);
  }, [period]);

  return display;
}

const diffColor: Record<string, string> = {
  easy: "bg-green-100 text-green-700 border-green-200",
  medium: "bg-yellow-100 text-yellow-700 border-yellow-200",
  hard: "bg-orange-100 text-orange-700 border-orange-200",
  expert: "bg-red-100 text-red-700 border-red-200",
};

function RankNumber({ rank }: { rank: number }) {
  if (rank === 1)
    return (
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-yellow-100 text-yellow-600 ring-1 ring-yellow-300 dark:bg-yellow-950/40 dark:text-yellow-400 dark:ring-yellow-800">
        <Trophy className="h-4 w-4" />
      </div>
    );
  if (rank === 2)
    return (
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500 ring-1 ring-slate-300 dark:bg-slate-800/60 dark:text-slate-300 dark:ring-slate-600">
        <Medal className="h-4 w-4" />
      </div>
    );
  if (rank === 3)
    return (
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-orange-100 text-orange-600 ring-1 ring-orange-300 dark:bg-orange-950/40 dark:text-orange-400 dark:ring-orange-800">
        <Award className="h-4 w-4" />
      </div>
    );
  return <span className="w-7 shrink-0 text-center text-sm font-black tabular-nums text-muted-foreground">{rank}</span>;
}


// ─── Collapsible points guide (tournament tabs) ────────────────────────────────

// Base points per level, pulled from the same configs the games score with —
// keeps this table in sync automatically. Object.values preserves the
// easy → expert declaration order in every LEVELS record.
const levelBases = (levels: Record<string, { basePoints: number }>) =>
  Object.values(levels).map((l) => l.basePoints);

const QUIZ_BASES = QUIZ_LEVELS.map(
  (level) => quizSubject("science").levels[level].basePoints,
);

const QUIZ_LEVELS_XP = QUIZ_LEVELS.map(
  (level) => quizSubject("science").levels[level].xp,
);

const levelXps = (levels: Record<string, { xp: number }>) =>
  Object.values(levels).map((l) => l.xp);

const SCORE_TIER_ROWS: {
  game: string;
  slug: string;
  tier: "quick" | "standard" | "long";
  bases: number[];
  /** XP per level, aligned with `bases`. Omit when XP uses a different axis (Jigsaw). */
  xps?: number[];
}[] = [
  { game: "Quiz (Science · Maths · GK)", slug: "quiz", tier: "quick", bases: gameBasePoints("quiz"), xps: QUIZ_LEVELS_XP },
  { game: "Odd Images", slug: "odd-image", tier: "quick", bases: gameBasePoints("odd-image"), xps: ODD_IMAGE_LEVEL_ORDER.map((l) => ODD_IMAGE_LEVELS[l].xp) },
  { game: "Memory Order", slug: "memory-order", tier: "quick", bases: gameBasePoints("memory-order"), xps: MEMORY_ORDER_LEVEL_ORDER.map((l) => MEMORY_ORDER_LEVELS[l].xp) },
  { game: "Memory Match", slug: "memory", tier: "quick", bases: gameBasePoints("memory"), xps: [1, 1, 2, 3] },
  { game: "Snake", slug: "snake", tier: "standard", bases: gameBasePoints("snake"), xps: levelXps(SNAKE_LEVELS) },
  { game: "Maze", slug: "maze", tier: "standard", bases: gameBasePoints("maze"), xps: levelXps(MAZE_LEVELS) },
  { game: "Ball Roll", slug: "ball-roll", tier: "standard", bases: gameBasePoints("ball-roll"), xps: levelXps(BALL_ROLL_LEVELS) },
  { game: "Pipe Connect", slug: "pipe-connect", tier: "standard", bases: gameBasePoints("pipe-connect"), xps: levelXps(PIPE_CONNECT_LEVELS) },
  { game: "Light Connect", slug: "light-connect", tier: "standard", bases: gameBasePoints("light-connect"), xps: levelXps(LIGHT_CONNECT_LEVELS) },
  { game: "Aptitude", slug: "aptitude", tier: "standard", bases: gameBasePoints("aptitude"), xps: levelXps(APTITUDE_LEVELS) },
  { game: "Jumble Words", slug: "jumble", tier: "standard", bases: gameBasePoints("jumble"), xps: levelXps(JUMBLE_LEVELS) },
  { game: "Maths Operator", slug: "maths-operator", tier: "standard", bases: gameBasePoints("maths-operator"), xps: levelXps(MATHS_OPERATOR_LEVELS) },
  { game: "Box Push", slug: "box-push", tier: "standard", bases: gameBasePoints("box-push"), xps: levelXps(BOX_PUSH_LEVELS) },
  { game: "Liquid Tube", slug: "liquid-tube", tier: "standard", bases: gameBasePoints("liquid-tube"), xps: levelXps(LIQUID_TUBE_LEVELS) },
  { game: "Ball Sort", slug: "ball-sort", tier: "standard", bases: gameBasePoints("ball-sort"), xps: levelXps(BALL_SORT_LEVELS) },
  { game: "Number Sums", slug: "number-sums", tier: "standard", bases: gameBasePoints("number-sums"), xps: levelXps(NUMBER_SUMS_LEVELS) },
  { game: "Nonogram", slug: "nonogram", tier: "standard", bases: gameBasePoints("nonogram"), xps: levelXps(NONOGRAM_LEVELS) },
  { game: "Find the Number", slug: "find-number", tier: "standard", bases: gameBasePoints("find-number"), xps: levelXps(FIND_NUMBER_LEVELS) },
  { game: "Solitaire", slug: "solitaire", tier: "standard", bases: gameBasePoints("solitaire"), xps: levelXps(SOLITAIRE_LEVELS) },
  { game: "Spider Solitaire", slug: "spider", tier: "standard", bases: gameBasePoints("spider"), xps: levelXps(SPIDER_LEVELS) },
  { game: "FreeCell Solitaire", slug: "freecell", tier: "standard", bases: gameBasePoints("freecell"), xps: levelXps(FREECELL_LEVELS) },
  { game: "Pyramid Solitaire", slug: "pyramid", tier: "long", bases: gameBasePoints("pyramid"), xps: levelXps(PYRAMID_LEVELS) },
  { game: "Tripeaks Solitaire", slug: "tripeaks", tier: "long", bases: gameBasePoints("tripeaks"), xps: levelXps(TRIPEAKS_LEVELS) },
  { game: "Crescent Solitaire", slug: "crescent", tier: "long", bases: gameBasePoints("crescent"), xps: levelXps(CRESCENT_LEVELS) },
  { game: "Color Loops", slug: "color-loops", tier: "standard", bases: gameBasePoints("color-loops"), xps: levelXps(COLOR_LOOPS_LEVELS) },
  { game: "Color Fill", slug: "color-fill", tier: "standard", bases: gameBasePoints("color-fill"), xps: [1, 2, 3, 4] },
  { game: "Color Balls", slug: "color-balls", tier: "standard", bases: gameBasePoints("color-balls"), xps: [1, 2, 3, 4] },
  { game: "Tens", slug: "tens", tier: "standard", bases: gameBasePoints("tens"), xps: [1, 2, 3, 4] },
  { game: "Crossword", slug: "crossword", tier: "standard", bases: gameBasePoints("crossword"), xps: [1, 2, 3, 4] },
  { game: "Shikaku", slug: "shikaku", tier: "standard", bases: gameBasePoints("shikaku"), xps: [1, 2, 3, 4] },
  { game: "Typing Rush", slug: "typing-rush", tier: "standard", bases: gameBasePoints("typing-rush"), xps: levelXps(TYPING_RUSH_LEVELS) },
  { game: "Ring Sort", slug: "ring-sort", tier: "standard", bases: gameBasePoints("ring-sort"), xps: levelXps(RING_SORT_LEVELS) },
  ...(BOLT_SORT_VISIBLE ? [{ game: "Bolt Sort", slug: "bolt-sort", tier: "standard" as const, bases: gameBasePoints("bolt-sort"), xps: levelXps(BOLT_SORT_LEVELS) }] : []),
  { game: "Traffic Jam", slug: "traffic-jam", tier: "standard", bases: gameBasePoints("traffic-jam"), xps: levelXps(TRAFFIC_JAM_LEVELS) },
  { game: "Parking Lot", slug: "parking-lot", tier: "standard", bases: gameBasePoints("parking-lot"), xps: levelXps(PARKING_LOT_LEVELS) },
  { game: "Animal Escape", slug: "animal-escape", tier: "standard", bases: gameBasePoints("animal-escape"), xps: levelXps(ANIMAL_ESCAPE_LEVELS) },
  { game: "Word Search", slug: "word-search", tier: "standard", bases: gameBasePoints("word-search"), xps: [1, 1, 2, 3] },
  { game: "Number Search", slug: "number-search", tier: "standard", bases: gameBasePoints("number-search"), xps: [1, 1, 2, 3] },
  { game: "Number Path", slug: "number-path", tier: "standard", bases: gameBasePoints("number-path"), xps: levelXps(NUMBER_PATH_LEVELS) },
  { game: "Color Connect", slug: "color-connect", tier: "standard", bases: gameBasePoints("color-connect"), xps: levelXps(COLOR_CONNECT_LEVELS) },
  { game: "Mastermind", slug: "mastermind", tier: "standard", bases: gameBasePoints("mastermind"), xps: levelXps(MASTERMIND_LEVELS) },
  { game: "Minesweeper", slug: "minesweeper", tier: "standard", bases: gameBasePoints("minesweeper"), xps: [1, 1, 2, 3] },
  { game: "Mahjong", slug: "mahjong", tier: "long", bases: gameBasePoints("mahjong"), xps: MAHJONG_LEVEL_ORDER.map((l) => MAHJONG_LEVELS[l].xp) },
  { game: "2048", slug: "game-2048", tier: "long", bases: gameBasePoints("game-2048"), xps: levelXps(GAME_2048_LEVELS) },
  { game: "Slide Puzzle", slug: "slide-puzzle", tier: "long", bases: gameBasePoints("slide-puzzle"), xps: levelXps(SLIDE_PUZZLE_LEVELS) },
  { game: "Jigsaw", slug: "jigsaw", tier: "long", bases: gameBasePoints("jigsaw") },
  ...(RUBIKS_VISIBLE ? [{ game: "Rubik's Cube", slug: "rubiks", tier: "long" as const, bases: gameBasePoints("rubiks"), xps: [1, 2, 3, 4] }] : []),
];

const TIER_META = {
  quick: { label: "Quick", cls: "text-green-700" },
  standard: { label: "Standard", cls: "text-blue-700" },
  long: { label: "Long", cls: "text-orange-700" },
} as const;

function tierPointRange(tier: "quick" | "standard" | "long"): string {
  const rows = SCORE_TIER_ROWS.filter((row) => row.tier === tier);
  const easy = rows.map((row) => row.bases[0]);
  const expert = rows.map((row) => row.bases[3]);
  return `Easy ${Math.min(...easy)}–${Math.max(...easy)} · Expert ${Math.min(...expert)}–${Math.max(...expert)}`;
}

const SCORE_FORMULAS: { game: string; formula: string }[] = [
  { game: "Every game — base", formula: "Base = level anchor (250 / 450 / 750 / 1,200) × game effort (0.85–1.30) × time scale (0.85–1.15 from par time)" },
  { game: "Completed / won round", formula: "Points = Base × (0.60 + 0.40 × efficiency) × (1 + 0.10 × speed bonus + 0.10 × move bonus) × penalties" },
  { game: "Abandoned / incomplete round", formula: "Points = Base × 0.25 × progress or accuracy × penalties; zero progress scores 0" },
  { game: "Accuracy games (Quiz · Jumble · Aptitude · Maths · Odd Images · Memory Order)", formula: "Efficiency = correct ÷ questions; wrong attempts can add a move/attempt bonus; unfinished rounds use the 0.25 progress rule" },
  { game: "Time + move board games", formula: "Speed bonus = progress toward par time; move bonus = par moves ÷ your moves; both are capped at +10%" },
  { game: "Hint / reset / mistake games", formula: "The same base and bonus curve, multiplied by the game's hint, reset, mine, mistake, undo or tip penalty" },
  { game: "Mastermind", formula: "Fewer guesses supplies the move bonus; hints apply the penalty; failed codes score 0" },
  { game: "Memory Match", formula: "Board size selects the level anchor and par; extra flips and tips apply penalties" },
  { game: "Jigsaw", formula: "Grid size selects the anchor/par; extra placements and assists apply penalties" },
  { game: "Sudoku", formula: "Difficulty selects the anchor; grid size sets par (3×3 → 16×16); mistakes and hints apply penalties" },
  { game: "2048 · Snake", formula: "Efficiency is the highest tile or food goal reached; progress is not counted twice" },
  { game: "Typing Rush", formula: "Prompt completion and accuracy set efficiency; saved time adds the speed bonus; hints apply the penalty" },
  { game: "Card games", formula: "Ranked points use the shared formula. The classic table score (moves, foundations, redeals, +700 win bonus) is stored separately as the in-game score" },
];

function PointsGuide() {
  const [open, setOpen] = useState(false);
  const gameModeRows = [
    {
      game: "Sudoku",
      kids: "3×3 · 4×4 · 6×6",
      adult: "9×9 · 16×16",
      all: "All five sizes",
    },
    {
      game: "Memory Match",
      kids: "Easy · Medium",
      adult: "Hard · Expert",
      all: "All four boards",
    },
    {
      game: "Jigsaw",
      kids: "Easy · Medium",
      adult: "Hard · Expert",
      all: "All four sizes",
    },
    {
      game: "Word Search",
      kids: "Easy · Medium",
      adult: "Hard · Expert",
      all: "All four levels",
    },
    {
      game: "Number Search",
      kids: "Easy · Medium",
      adult: "Hard · Expert",
      all: "All four levels",
    },
    {
      game: "Number Path",
      kids: "Easy · Medium",
      adult: "Hard · Expert",
      all: "All four levels",
    },
    {
      game: "Color Connect",
      kids: "Easy · Medium",
      adult: "Hard · Expert",
      all: "All four levels",
    },
    {
      game: "Mastermind",
      kids: "Easy · Medium",
      adult: "Hard · Expert",
      all: "All four levels",
    },
    {
      game: "Minesweeper",
      kids: "Easy · Medium",
      adult: "Hard · Expert",
      all: "All four levels",
    },
    {
      game: "Slide Puzzle",
      kids: "Easy · Medium",
      adult: "Hard · Expert",
      all: "All four sizes",
    },
    {
      game: "2048",
      kids: "3×3 · 4×4",
      adult: "5×5 · 6×6",
      all: "All four boards",
    },
    {
      game: "Jumble Words",
      kids: "Easy · Medium",
      adult: "Hard · Expert",
      all: "All four levels",
    },
    {
      game: "Snake",
      kids: "Easy · Medium",
      adult: "Hard · Expert",
      all: "All four levels",
    },
    {
      game: "Pipe Connect",
      kids: "Easy · Medium",
      adult: "Hard · Expert",
      all: "All four boards",
    },
    {
      game: "Memory Order",
      kids: "Easy · Medium",
      adult: "Hard · Expert",
      all: "All four levels",
    },
    {
      game: "Mahjong Solitaire",
      kids: "Easy · Medium",
      adult: "Hard · Expert",
      all: "All four layouts",
    },
    {
      game: "Odd Images",
      kids: "Easy · Medium",
      adult: "Hard · Expert",
      all: "All four levels",
    },
    {
      game: "Maths Operator",
      kids: "Easy · Medium",
      adult: "Hard · Expert",
      all: "All four levels",
    },
    {
      game: "Light Connect",
      kids: "Easy · Medium",
      adult: "Hard · Expert",
      all: "All four levels",
    },
    {
      game: "Aptitude",
      kids: "Easy · Medium",
      adult: "Hard · Expert",
      all: "All four levels",
    },
    {
      game: "Box Push",
      kids: "Easy · Medium",
      adult: "Hard · Expert",
      all: "All four levels",
    },
    {
      game: "Liquid Tube",
      kids: "Easy · Medium",
      adult: "Hard · Expert",
      all: "All four levels",
    },
    {
      game: "Color Loops",
      kids: "Easy · Medium",
      adult: "Hard · Expert",
      all: "All four levels",
    },
    {
      game: "Ring Sort",
      kids: "Easy · Medium",
      adult: "Hard · Expert",
      all: "All four levels",
    },
    {
      game: "Traffic Jam",
      kids: "Easy · Medium",
      adult: "Hard · Expert",
      all: "All four levels",
    },
    {
      game: "Parking Lot",
      kids: "Easy · Medium",
      adult: "Hard · Expert",
      all: "All four levels",
    },
    {
      game: "Animal Escape",
      kids: "Easy · Medium",
      adult: "Hard · Expert",
      all: "All four levels",
    },
    ...(BOLT_SORT_VISIBLE ? [{
      game: "Bolt Sort",
      kids: "Easy · Medium",
      adult: "Hard · Expert",
      all: "All four levels",
    }] : []),
    ...(RUBIKS_VISIBLE ? [{
      game: "Rubik's Cube",
      kids: "All four puzzles",
      adult: "All four puzzles",
      all: "All four puzzles",
    }] : []),
    {
      game: "Quizzes",
      kids: "Easy · Medium",
      adult: "Hard · Expert",
      all: "All four levels",
    },
  ] as const;

  const baseTierRows: {
    tier: keyof typeof TIER_META;
    points: string;
    length: string;
    examples: string;
  }[] = [
    {
      tier: "quick",
      points: tierPointRange("quick"),
      length: "short par times",
      examples: "Quizzes, Odd Images, Memory Order, Memory Match",
    },
    {
      tier: "standard",
      points: tierPointRange("standard"),
      length: "medium par times",
      examples: "Board puzzles, Pipe/Light Connect, Word Search, Minesweeper",
    },
    {
      tier: "long",
      points: tierPointRange("long"),
      length: "long par times",
      examples: "Mahjong, 2048, Slide Puzzle, Jigsaw, Rubik's, card games",
    },
  ];

  const tierGroups = (["quick", "standard", "long"] as const).map((tier) => ({
    ...TIER_META[tier],
    rows: SCORE_TIER_ROWS.filter((row) => row.tier === tier),
  }));

  return (
    <div className="rounded-2xl border border-border overflow-hidden">
      <button
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="w-full flex items-center justify-between gap-4 px-5 py-4 bg-card hover:bg-muted/40 transition-colors text-left"
      >
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Calculator className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-sm">How points are calculated</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Speed, difficulty, mistakes and hints all matter
            </p>
          </div>
        </div>
        {open ? (
          <ChevronUp className="w-4 h-4 text-muted-foreground shrink-0" />
        ) : (
          <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" />
        )}
      </button>
      {open && (
        <div className="border-t border-border bg-muted px-4 py-5 sm:px-6 space-y-5">
          <p className="text-sm text-muted-foreground">
            Every game now uses one balanced scoring model. The level sets the main point anchor,
            the game's cognitive effort adjusts it slightly, and its par time makes quick and long
            games distinct without creating huge gaps. XP is tracked separately.
          </p>

          <section className="space-y-3">
            <div>
              <h3 className="text-sm font-semibold">What affects score</h3>
              <p className="text-xs text-muted-foreground">
                The base reflects level, game effort and time commitment; performance then moves the result within a narrow band.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-border bg-background/80 p-4">
                <p className="text-xs font-semibold text-muted-foreground">Speed bonus</p>
                <p className="mt-1 font-mono text-xl font-bold text-green-600">Up to +10%</p>
                <p className="mt-1 text-xs text-muted-foreground">Finish ahead of the level's par time to earn the full speed bonus.</p>
              </div>
              <div className="rounded-xl border border-border bg-background/80 p-4">
                <p className="text-xs font-semibold text-muted-foreground">Accuracy &amp; moves</p>
                <p className="mt-1 font-mono text-xl font-bold text-sky-600">0.60–1.20× base</p>
                <p className="mt-1 text-xs text-muted-foreground">Correct answers, progress, par-move efficiency and guess quality set the performance multiplier.</p>
              </div>
              <div className="rounded-xl border border-border bg-background/80 p-4">
                <p className="text-xs font-semibold text-muted-foreground">Mistakes &amp; hints</p>
                <p className="mt-1 font-mono text-xl font-bold text-orange-500">Penalty ×</p>
                <p className="mt-1 text-xs text-muted-foreground">Game-specific penalties apply to hints, resets, mines, undos, tips and mistakes.</p>
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-border bg-background/80 p-4 space-y-3">
            <div>
              <h3 className="text-sm font-semibold">Base points by level, effort and time</h3>
              <p className="text-xs text-muted-foreground">
                Easy → Expert anchors are 250 / 450 / 750 / 1,200. Each game has an effort multiplier from 0.85 to 1.30, and par time adds a gentle 0.85–1.15 scale. At the same level, the highest and lowest game bases stay within about 2×.
              </p>
            </div>
            <div className="space-y-2 sm:hidden">
              {baseTierRows.map((row) => (
                <div key={row.tier} className="rounded-lg border border-border bg-background/80 px-3 py-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-xs font-semibold ${TIER_META[row.tier].cls}`}>{TIER_META[row.tier].label}</span>
                    <span className="font-mono text-xs font-semibold text-muted-foreground">{row.points}</span>
                  </div>
                  <p className="mt-1 text-[11px] text-muted-foreground">{row.length} · {row.examples}</p>
                </div>
              ))}
            </div>
            <div className="hidden overflow-x-auto rounded-lg border border-border sm:block">
              <div className="min-w-[620px]">
                <div className="grid grid-cols-[0.7fr_1.2fr_0.8fr_1.6fr] bg-muted/50 text-[11px] font-semibold text-muted-foreground px-3 py-2">
                  <span>Tier</span>
                  <span>Base points · Easy → Expert</span>
                  <span>Length</span>
                  <span>Example games</span>
                </div>
                {baseTierRows.map((row) => (
                  <div key={row.tier} className="grid grid-cols-[0.7fr_1.2fr_0.8fr_1.6fr] border-t border-border px-3 py-2 text-xs">
                    <span className={`font-semibold ${TIER_META[row.tier].cls}`}>{TIER_META[row.tier].label}</span>
                    <span className="font-mono text-muted-foreground">{row.points}</span>
                    <span className="text-muted-foreground">{row.length}</span>
                    <span className="text-muted-foreground">{row.examples}</span>
                  </div>
                ))}
              </div>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Sudoku uses the same level anchor and effort multiplier, while grid size sets its par time (3×3 through 16×16). Its 16×16 Expert base is 1,794 before performance bonuses. Card games also keep a separate classic table score for their in-game score readout; the ranked points in challenges and leaderboards use the unified formula above.
            </p>
          </section>

          <Accordion type="multiple" defaultValue={["points-xp"]} className="space-y-3">
            <AccordionItem value="points-xp" className="rounded-xl border border-border bg-background/80 px-4 border-b-0">
              <AccordionTrigger className="py-3 text-sm font-semibold hover:no-underline">Base points &amp; XP by game</AccordionTrigger>
              <AccordionContent>
                <p className="mb-3 text-xs text-muted-foreground">
                  Each cell shows base points with the XP awarded per win below. XP builds your rank — it's added after every completed game regardless of speed or mistakes, and harder levels reward more. ①–④ = progression order (Easy → Expert, or size order for games with custom level names).
                </p>
                <div className="space-y-4">
                  {tierGroups.map((group) => (
                    <div key={group.label} className="overflow-hidden rounded-lg border border-border">
                      <div className="bg-muted/50 px-3 py-2 text-xs font-semibold">{group.label} games</div>
                      <div className="sm:hidden">
                        {group.rows.map((row, i) => (
                          <div key={row.game} className={`px-3 py-2 text-xs ${i % 2 !== 0 ? "bg-muted/20" : ""}`}>
                            <p className="font-semibold text-foreground">{row.game}</p>
                            <div className="mt-1 flex flex-wrap gap-1">
                              {row.bases.map((b, j) => (
                                <span key={j} className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                                  {j + 1}. {b.toLocaleString()}
                                  {row.xps?.[j] != null && <span className="font-semibold text-amber-600"> +{row.xps[j]} XP</span>}
                                </span>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="hidden overflow-x-auto sm:block">
                        <div className="min-w-[560px]">
                          <div className="grid grid-cols-[1.5fr_repeat(4,1fr)] bg-muted-foreground/10 text-[11px] font-semibold text-muted-foreground px-3 py-2">
                            <span>Game</span>
                            <span className="text-center">①</span>
                            <span className="text-center">②</span>
                            <span className="text-center">③</span>
                            <span className="text-center">④</span>
                          </div>
                          {group.rows.map((row, i) => (
                            <div key={row.game} className={`grid grid-cols-[1.5fr_repeat(4,1fr)] px-3 py-2 text-xs ${i % 2 !== 0 ? "bg-muted/20" : ""}`}>
                              <span className="font-semibold text-foreground">{row.game}</span>
                              {row.bases.map((b, j) => (
                                <span key={j} className="text-center font-mono leading-tight">
                                  {b.toLocaleString()}
                                  {row.xps?.[j] != null && (
                                    <span className="block text-[10px] font-semibold text-amber-600">
                                      +{row.xps[j]} XP
                                    </span>
                                  )}
                                </span>
                              ))}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-[11px] text-muted-foreground">
                  ①–④ = Easy → Expert for most games; board/grid/puzzle size order for the rest. Exceptions: <span className="font-semibold text-foreground">Sudoku</span> XP is per difficulty (Easy 1 · Med 2 · Hard 3 · Expert 5) on every grid; <span className="font-semibold text-foreground">Jigsaw</span> XP is per board size (2×2 → 1 XP · 3×3 → 2 XP · 4×4 → 3 XP · 5×5 → 4 XP); Memory Match, Word Search &amp; Minesweeper only award XP on wins.
                </p>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="formulas" className="rounded-xl border border-border bg-background/80 px-4 border-b-0">
              <AccordionTrigger className="py-3 text-sm font-semibold hover:no-underline">Scoring formulas</AccordionTrigger>
              <AccordionContent>
                <div className="grid gap-2 sm:grid-cols-2">
                  {SCORE_FORMULAS.map((f) => (
                    <div key={f.game} className="rounded-lg border border-border bg-muted/30 p-3">
                      <p className="text-xs font-semibold">{f.game}</p>
                      <p className="mt-1 font-mono text-[11px] text-muted-foreground leading-relaxed">{f.formula}</p>
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-[11px] text-muted-foreground">
                  Any positive score has a 10-point minimum; zero progress scores 0. The speed and move/accuracy bonuses each contribute at most +10%, so a winning round normally lands between 0.60× and 1.20× its level base. Daily &amp; friend challenges use the same formulas with shared seeds.
                </p>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="modes" className="rounded-xl border border-border bg-background/80 px-4 border-b-0">
              <AccordionTrigger className="py-3 text-sm font-semibold hover:no-underline">Game modes</AccordionTrigger>
              <AccordionContent>
                <p className="mb-3 text-xs text-muted-foreground">
                  Your Game Mode (set in Profile) controls which grid sizes and difficulties are available across all games and challenges.
                </p>
                <div className="space-y-2 sm:hidden">
                  {gameModeRows.map((row) => (
                    <div key={row.game} className="rounded-lg border border-border bg-background/80 px-3 py-2.5">
                      <p className="text-xs font-semibold text-foreground">{row.game}</p>
                      <dl className="mt-1.5 space-y-1 text-[11px] text-muted-foreground">
                        <div className="flex gap-2"><dt className="w-14 shrink-0 font-semibold text-green-700">Starter</dt><dd>{row.kids}</dd></div>
                        <div className="flex gap-2"><dt className="w-14 shrink-0 font-semibold text-blue-700">Game Master</dt><dd>{row.adult}</dd></div>
                        <div className="flex gap-2"><dt className="w-14 shrink-0 font-semibold text-violet-700">All modes</dt><dd>{row.all}</dd></div>
                      </dl>
                    </div>
                  ))}
                </div>
                <div className="hidden overflow-x-auto rounded-lg border border-border sm:block">
                  <div className="min-w-[420px]">
                    <div className="grid grid-cols-4 bg-muted/50 text-[11px] font-semibold text-muted-foreground px-3 py-2">
                      <span>Game</span>
                      <span className="text-center text-green-700">Starter</span>
                      <span className="text-center text-blue-700">Game Master</span>
                      <span className="text-center text-violet-700">All modes</span>
                    </div>
                    {gameModeRows.map((row, i) => (
                      <div key={row.game} className={`grid grid-cols-4 border-t border-border px-3 py-2 text-xs ${i % 2 !== 0 ? "bg-muted/20" : ""}`}>
                        <span className="font-semibold text-foreground">{row.game}</span>
                        <span className="text-center text-muted-foreground">{row.kids}</span>
                        <span className="text-center text-muted-foreground">{row.adult}</span>
                        <span className="text-center text-muted-foreground">{row.all}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <p className="mt-3 text-[11px] text-muted-foreground">
                  Leaderboard scores from all modes appear together — a Starter-mode player and a Game Master-mode player can both rank on the same board. Change your mode anytime under Profile → Game Mode.
                </p>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>
      )}
    </div>
  );
}

// ─── All-time leaderboard ─────────────────────────────────────────────────────

const GRID_LABELS: Record<string, string> = {
  all: "All Grids",
  "3": "3×3 Baby",
  "4": "4×4 Mini",
  "6": "6×6 Dual",
  "9": "9×9 Classic",
  "16": "16×16 Pro",
};

function AlltimeBoard({ myProfileId }: { myProfileId?: number }) {
  const { data, isLoading } = useGetLeaderboard({ limit: 50 } as any);

  return (
    <div className="space-y-3 sm:space-y-5">
      <Card className="shadow-md border-primary/10">
        <CardHeader className="bg-card pb-4 border-b">
          <CardTitle className="text-lg flex items-center gap-2">
            {(() => { const Icon = GAME_ICONS.sudoku; return <Icon className="w-5 h-5 text-primary" />; })()}
            Sudoku — All Grids Combined
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-4">
              {[1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          ) : !data || data.length === 0 ? (
            <div className="p-12 text-center text-muted-foreground">
              <Trophy className="w-10 h-10 mx-auto mb-3 opacity-20" />
              <p className="font-medium">No completed games yet.</p>
              <p className="text-sm mt-1">Complete a puzzle to claim the top spot!</p>
            </div>
          ) : (
            <div className="divide-y">
              {data.map((entry) => {
                const isMe = myProfileId !== undefined && entry.profileId === myProfileId;
                return (
                  <div key={`${entry.profileId}-${entry.rank}`}>
                    <div
                      data-testid={`leaderboard-sudoku-row-${entry.profileId}`}
                      className={`w-full flex items-center justify-between gap-2 px-3 sm:px-5 py-4 transition-colors text-left ${isMe ? "bg-primary/8 hover:bg-primary/12" : "hover:bg-muted/40"}`}
                    >
                      <div className="min-w-0 flex-1 flex items-center gap-2 sm:gap-4">
                        <RankNumber rank={entry.rank} />
                        <div className="min-w-0 flex-1">
                          <p title={entry.username} className={`min-w-0 truncate font-semibold ${isMe ? "text-primary" : ""}`}>
                            {entry.username}
                          </p>
                          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                            {entry.xp !== undefined && <LevelBadge xp={entry.xp} size="xs" />}
                            {isMe && (
                              <span className="rounded-full bg-primary px-1.5 py-px text-[8px] font-bold uppercase tracking-wider text-primary-foreground">You</span>
                            )}
                            <span>{(entry as any).gamesPlayed ?? 0} game{((entry as any).gamesPlayed ?? 0) !== 1 ? "s" : ""}</span>
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 sm:gap-3 shrink-0 ml-1 sm:ml-4">
                        <div className="text-right">
                          <p data-testid={`leaderboard-sudoku-score-${entry.profileId}`} className="font-black text-lg sm:text-xl tabular-nums whitespace-nowrap text-primary">
                            {((entry as any).points as number ?? 0).toLocaleString()}
                          </p>
                          <p className="text-xs text-muted-foreground mt-0.5">pts</p>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <PointsGuide />
    </div>
  );
}

// ─── Tournament leaderboard ───────────────────────────────────────────────────

interface BreakdownData {
  sudoku: { gridSize: number; points: number; games: number }[];
  memory: { gridSize: number; points: number; games: number }[];
  jigsaw: { gridSize: number; points: number; games: number }[];
  wordSearch: { difficulty: string; points: number; games: number }[];
  minesweeper: { difficulty: string; points: number; games: number }[];
  slidePuzzle: { difficulty: string; points: number; games: number }[];
  game2048: { difficulty: string; points: number; games: number }[];
  jumble: { difficulty: string; points: number; games: number }[];
  snake: { difficulty: string; points: number; games: number }[];
  pipeConnect: { difficulty: string; points: number; games: number }[];
  ballRoll: { difficulty: string; points: number; games: number }[];
  maze: { difficulty: string; points: number; games: number }[];
  mathsOperator: { difficulty: string; points: number; games: number }[];
  lightConnect: { difficulty: string; points: number; games: number }[];
  aptitude: { difficulty: string; points: number; games: number }[];
  boxPush: { difficulty: string; points: number; games: number }[];
  liquidTube: { difficulty: string; points: number; games: number }[];
  ballSort: { difficulty: string; points: number; games: number }[];
  numberSums: { difficulty: string; points: number; games: number }[];
  nonogram: { difficulty: string; points: number; games: number }[];
  findNumber: { difficulty: string; points: number; games: number }[];
  solitaire: { difficulty: string; points: number; games: number }[];
  spider: { difficulty: string; points: number; games: number }[];
  freecell: { difficulty: string; points: number; games: number }[];
  pyramid: { difficulty: string; points: number; games: number }[];
  tripeaks: { difficulty: string; points: number; games: number }[];
  crescent: { difficulty: string; points: number; games: number }[];
  colorLoops: { difficulty: string; points: number; games: number }[];
  colorFill: { difficulty: string; points: number; games: number }[];
  colorBalls: { difficulty: string; points: number; games: number }[];
  tens: { difficulty: string; points: number; games: number }[];
  crossword: { difficulty: string; points: number; games: number }[];
  numberSearch: { difficulty: string; points: number; games: number }[];
  numberPath?: { difficulty: string; points: number; games: number }[];
  colorConnect?: { difficulty: string; points: number; games: number }[];
  mastermind?: { difficulty: string; points: number; games: number }[];
  typingRush?: { difficulty: string; points: number; games: number }[];
  shikaku: { difficulty: string; points: number; games: number }[];
  ringSort: { difficulty: string; points: number; games: number }[];
  boltSort: { difficulty: string; points: number; games: number }[];
  trafficJam: { difficulty: string; points: number; games: number }[];
  parkingLot: { difficulty: string; points: number; games: number }[];
  animalEscape: { difficulty: string; points: number; games: number }[];
  oddImages: { level: OddImageLevel; points: number; games: number }[];
  memoryOrder: { level: MemoryOrderLevel; points: number; games: number }[];
  mahjong: { level: MahjongLevel; points: number; games: number }[];
  quiz?: { subject: string; level: string; points: number; games: number }[];
}

// ─── All-games per-player summary (game-level totals, no option breakdown) ──

function GameSummaryPanel({
  profileId,
  type,
  period,
}: {
  profileId: number;
  type: "weekly" | "monthly" | "alltime";
  period: string;
}) {
  const { data, isLoading } = useQuery<BreakdownData>({
    queryKey: ["tournament-breakdown", profileId, type, period],
    queryFn: () =>
      customFetch<BreakdownData>(
        `/api/tournaments/breakdown?profileId=${profileId}&type=${type}&period=${encodeURIComponent(period)}`,
      ),
    staleTime: 0,
    refetchOnMount: "always",
    refetchInterval: type === "alltime" ? 60_000 : 30_000,
  });

  if (isLoading) {
    return (
      <div className="px-5 pb-4 pt-2 space-y-2">
        <Skeleton className="h-16 w-full" />
      </div>
    );
  }

  const sum = (items: { points: number; games: number }[] | undefined) =>
    (items ?? []).reduce((acc, item) => ({ points: acc.points + (item.points ?? 0), games: acc.games + (item.games ?? 0) }), { points: 0, games: 0 });

  const quizFor = (subject: QuizSubject) =>
    sum((data?.quiz ?? []).filter((row) => row.subject === subject));

  const rows = [
    { id: "sudoku", label: "Sudoku", icon: GAME_ICONS.sudoku, ...sum(data?.sudoku) },
    { id: "memory", label: "Memory Match", icon: GAME_ICONS.memory, ...sum(data?.memory) },
    { id: "jigsaw", label: "Jigsaw", icon: GAME_ICONS.jigsaw, ...sum(data?.jigsaw) },
    { id: "word-search", label: "Word Search", icon: GAME_ICONS["word-search"], ...sum(data?.wordSearch) },
    { id: "minesweeper", label: "Minesweeper", icon: GAME_ICONS.minesweeper, ...sum(data?.minesweeper) },
    { id: "slide-puzzle", label: "Slide Puzzle", icon: GAME_ICONS["slide-puzzle"], ...sum(data?.slidePuzzle) },
    { id: "game-2048", label: "2048", icon: GAME_ICONS["game-2048"], ...sum(data?.game2048) },
    { id: "jumble", label: "Jumble Words", icon: GAME_ICONS.jumble, ...sum(data?.jumble) },
    { id: "snake", label: "Snake", icon: GAME_ICONS.snake, ...sum(data?.snake) },
    { id: "pipe-connect", label: "Pipe Connect", icon: GAME_ICONS["pipe-connect"], ...sum(data?.pipeConnect) },
    { id: "ball-roll", label: "Ball Roll", icon: GAME_ICONS["ball-roll"], ...sum(data?.ballRoll) },
    { id: "maze", label: "Maze", icon: GAME_ICONS["maze"], ...sum(data?.maze) },
    { id: "maths-operator", label: "Maths Operator", icon: GAME_ICONS["maths-operator"], ...sum(data?.mathsOperator) },
    { id: "light-connect", label: "Light Connect", icon: GAME_ICONS["light-connect"], ...sum(data?.lightConnect) },
    { id: "aptitude", label: "Aptitude", icon: GAME_ICONS.aptitude, ...sum(data?.aptitude) },
    { id: "box-push", label: "Box Push", icon: GAME_ICONS["box-push"], ...sum(data?.boxPush) },
    { id: "liquid-tube", label: "Liquid Tube", icon: GAME_ICONS["liquid-tube"], ...sum(data?.liquidTube) },
    { id: "ball-sort", label: "Ball Sort", icon: GAME_ICONS["ball-sort"], ...sum(data?.ballSort) },
    { id: "number-sums", label: "Number Sums", icon: GAME_ICONS["number-sums"], ...sum(data?.numberSums) },
    { id: "nonogram", label: "Nonogram", icon: GAME_ICONS["nonogram"], ...sum(data?.nonogram) },
    { id: "find-number", label: "Find the Number", icon: GAME_ICONS["find-number"], ...sum(data?.findNumber) },
    { id: "solitaire", label: "Solitaire", icon: GAME_ICONS["solitaire"], ...sum(data?.solitaire) },
    { id: "spider", label: "Spider Solitaire", icon: GAME_ICONS["spider"], ...sum(data?.spider) },
    { id: "freecell", label: "FreeCell Solitaire", icon: GAME_ICONS["freecell"], ...sum(data?.freecell) },
    { id: "pyramid", label: "Pyramid Solitaire", icon: GAME_ICONS["pyramid"], ...sum(data?.pyramid) },
    { id: "tripeaks", label: "Tripeaks Solitaire", icon: GAME_ICONS["tripeaks"], ...sum(data?.tripeaks) },
    { id: "crescent", label: "Crescent Solitaire", icon: GAME_ICONS["crescent"], ...sum(data?.crescent) },
    { id: "color-loops", label: "Color Loops", icon: GAME_ICONS["color-loops"], ...sum(data?.colorLoops) },
    { id: "color-fill", label: "Color Fill", icon: GAME_ICONS["color-fill"], ...sum(data?.colorFill) },
    { id: "color-balls", label: "Color Balls", icon: GAME_ICONS["color-balls"], ...sum(data?.colorBalls) },
    { id: "tens", label: "Tens", icon: GAME_ICONS.tens, ...sum(data?.tens) },
    { id: "crossword", label: "Crossword", icon: GAME_ICONS.crossword, ...sum(data?.crossword) },
    { id: "number-search", label: "Number Search", icon: GAME_ICONS["number-search"], ...sum(data?.numberSearch) },
    { id: "number-path", label: "Number Path", icon: GAME_ICONS["number-path"], ...sum(data?.numberPath) },
    { id: "color-connect", label: "Color Connect", icon: GAME_ICONS["color-connect"], ...sum(data?.colorConnect) },
    { id: "mastermind", label: "Mastermind", icon: GAME_ICONS["mastermind"], ...sum(data?.mastermind) },
    { id: "typing-rush", label: "Typing Rush", icon: GAME_ICONS["typing-rush"], ...sum(data?.typingRush) },
    { id: "shikaku", label: "Shikaku", icon: GAME_ICONS["shikaku"], ...sum(data?.shikaku) },
    { id: "ring-sort", label: "Ring Sort", icon: GAME_ICONS["ring-sort"], ...sum(data?.ringSort) },
    { id: "bolt-sort", label: "Bolt Sort", icon: GAME_ICONS["bolt-sort"], ...sum(data?.boltSort) },
    { id: "traffic-jam", label: "Traffic Jam", icon: GAME_ICONS["traffic-jam"], ...sum(data?.trafficJam) },
    { id: "parking-lot", label: "Parking Lot", icon: GAME_ICONS["parking-lot"], ...sum(data?.parkingLot) },
    { id: "animal-escape", label: "Animal Escape", icon: GAME_ICONS["animal-escape"], ...sum(data?.animalEscape) },
    { id: "odd-images", label: "Odd Images", icon: GAME_ICONS["odd-images"], ...sum(data?.oddImages) },
    { id: "memory-order", label: "Memory Order", icon: GAME_ICONS["memory-order"], ...sum(data?.memoryOrder) },
    { id: "mahjong", label: "Mahjong Solitaire", icon: GAME_ICONS.mahjong, ...sum(data?.mahjong) },
    { id: "science-quiz", label: `${QUIZ_SUBJECTS.science.shortName} Quiz`, icon: GAME_ICONS["science-quiz"], ...quizFor("science") },
    { id: "maths-quiz", label: `${QUIZ_SUBJECTS.maths.shortName} Quiz`, icon: GAME_ICONS["maths-quiz"], ...quizFor("maths") },
    { id: "gk-quiz", label: `${QUIZ_SUBJECTS.gk.shortName} Quiz`, icon: GAME_ICONS["gk-quiz"], ...quizFor("gk") },
  ].filter((row) => row.games > 0);

  return (
    <div className="border-t bg-muted/20 px-5 pb-4 pt-3">
      {rows.length === 0 ? (
        <p className="py-2 text-center text-xs text-muted-foreground">No completed games in this period.</p>
      ) : (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {rows.map((row) => (
            <div key={row.id} className="flex items-center justify-between gap-2 rounded-xl border border-border bg-background px-3 py-2.5">
              <div className="flex min-w-0 items-center gap-2">
                {(() => { const Icon = row.icon; return <Icon className={`h-4 w-4 shrink-0 ${gameIconColor(row.id)}`} />; })()}
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-foreground">{row.label}</p>
                  <p className="text-[10px] text-muted-foreground">{row.games} game{row.games !== 1 ? "s" : ""}</p>
                </div>
              </div>
              <p className="shrink-0 text-sm font-black tabular-nums text-primary">{row.points.toLocaleString()}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function TournamentBoard({
  type,
  myProfileId,
}: {
  type: "weekly" | "monthly" | "alltime";
  myProfileId?: number;
}) {
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [rankDeltas, setRankDeltas] = useState<Record<"weekly" | "monthly", number | null>>({
    weekly: null,
    monthly: null,
  });

  // Keep each tournament period's baseline separate. The board stays mounted
  // while its type changes, so a single previous-rank ref compares weekly rank
  // against monthly rank and falsely reports a change whenever tabs switch.
  const prevRanksRef = useRef<Record<"weekly" | "monthly", number | null | undefined>>({
    weekly: undefined,
    monthly: undefined,
  });
  const trackedProfileIdRef = useRef(myProfileId);

  const { data, isLoading } = useGetTournamentLeaderboard({ type }, {
    query: {
      queryKey: ["/api/tournaments/leaderboard", { type }],
      refetchInterval: type === "alltime" ? 60_000 : 30_000,
    },
  });

  // Detect rank changes across refetches and show a persistent event + delta badge
  useEffect(() => {
    if (trackedProfileIdRef.current !== myProfileId) {
      trackedProfileIdRef.current = myProfileId;
      prevRanksRef.current = { weekly: undefined, monthly: undefined };
      setRankDeltas({ weekly: null, monthly: null });
    }

    if (!data?.entries || !myProfileId) return;
    const myEntry = data.entries.find((e) => e.profileId === myProfileId);
    const newRank = myEntry?.rank ?? null;

    if (type === "alltime") return;

    const previousRank = prevRanksRef.current[type];
    if (previousRank === undefined) {
      // First load for this period — establish its own baseline without alerting.
      prevRanksRef.current[type] = newRank;
      return;
    }

    if (
      newRank !== null &&
      previousRank !== null &&
      newRank !== previousRank
    ) {
      const delta = previousRank - newRank; // positive = moved up
      setRankDeltas((previous) => ({ ...previous, [type]: delta }));

      if (delta > 0) {
        showEventModal({
          type: "tournament_rank_up",
          delta,
          newRank,
          period: type as "weekly" | "monthly",
        });
      } else {
        showEventModal({
          type: "tournament_rank_down",
          delta,
          newRank,
          period: type as "weekly" | "monthly",
        });
      }

    }

    prevRanksRef.current[type] = newRank;
  }, [data, myProfileId, type]);

  const rankDelta = type === "alltime" ? null : rankDeltas[type];
  const Icon = type === "weekly" ? CalendarDays : type === "monthly" ? Calendar : Zap;
  const label = type === "weekly"
    ? "Weekly Tournament"
    : type === "monthly"
      ? "Monthly Tournament"
      : "All-Time Leaderboard";
  const countdown = usePeriodCountdown(type === "alltime" ? undefined : data?.period);

  const toggleRow = (profileId: number) => {
    setExpandedId((prev) => (prev === profileId ? null : profileId));
  };

  return (
    <div className="space-y-5">
      {/* Period info + countdown */}
      {data && (
        <div className="leaderboard-period-info flex flex-wrap items-center justify-between gap-2 bg-card rounded-xl sm:rounded-2xl border border-border px-3 py-2 sm:px-4 sm:py-3">
          <div className="leaderboard-period-label flex items-center gap-2 text-sm text-muted-foreground min-w-0">
            <Icon className="w-4 h-4 shrink-0" />
            <span className="min-w-0 break-words leading-snug">
              <span className="hidden sm:inline">
                {type === "alltime" ? "Ranking period: " : "Current period: "}
              </span>
              <span className="font-semibold text-foreground">
                {data.periodLabel}
              </span>
            </span>
          </div>
          {countdown && (
            <div className="leaderboard-period-countdown flex items-center gap-1.5 text-xs font-medium text-amber-600 bg-amber-50 border border-amber-200 rounded-full px-2.5 py-1 shrink-0">
              <Timer className="w-3 h-3" />
              <span className="leaderboard-countdown-full">{countdown}</span>
              <span className="leaderboard-countdown-compact">
                {countdown.replace(/\s+remaining$/, "")}
              </span>
            </div>
          )}
        </div>
      )}

      <Card className="shadow-md border-primary/10">
        <CardHeader className="bg-card pb-4 border-b">
          <CardTitle className="text-lg flex items-center gap-2">
            <Star className="w-5 h-5 text-amber-500 fill-amber-500" />
            {label} — Total Score Ranking
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-4">
              {[1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          ) : !data || !data.entries || data.entries.length === 0 ? (
            <div className="p-12 text-center text-muted-foreground">
              <Star className="w-10 h-10 mx-auto mb-3 opacity-20" />
              <p className="font-medium">
                {type === "alltime"
                  ? "No completed games yet."
                  : `No games yet this ${type === "weekly" ? "week" : "month"}.`}
              </p>
              <p className="text-sm mt-1">
                Complete games in any title — from Sudoku and Snake to Traffic Jam, Parking Lot, and Animal Escape — to earn points and climb the rankings!
              </p>
            </div>
          ) : (
            <div className="divide-y">
              {data.entries.map((entry) => {
                const isMe =
                  myProfileId !== undefined && entry.profileId === myProfileId;
                const isExpanded = expandedId === entry.profileId;
                return (
                  <div key={entry.profileId}>
                    <button
                      data-testid={`leaderboard-tournament-row-${type}-${entry.profileId}`}
                      onClick={() => toggleRow(entry.profileId)}
                      className={`w-full flex items-center justify-between gap-2 px-3 sm:px-5 py-4 transition-colors text-left ${isMe ? "bg-primary/8 hover:bg-primary/12" : "hover:bg-muted/40"} ${isExpanded ? "bg-muted/30" : ""}`}
                    >
                      <div className="min-w-0 flex-1 flex items-center gap-2 sm:gap-4">
                        <RankNumber rank={entry.rank} />
                        <div className="min-w-0 flex-1">
                          <div className="min-w-0 flex items-center gap-2 flex-wrap">
                            <p
                              title={entry.username}
                              className={`min-w-0 flex-1 font-semibold truncate ${isMe ? "text-primary" : ""}`}
                            >
                              {entry.username}
                            </p>
                            {isMe && rankDelta !== null && (
                              <span
                                className={`text-[10px] font-bold rounded-full px-1.5 py-0.5 border flex items-center gap-0.5 animate-in fade-in duration-300 ${
                                  rankDelta > 0
                                    ? "bg-green-100 text-green-700 border-green-200"
                                    : rankDelta < 0
                                      ? "bg-red-100 text-red-600 border-red-200"
                                      : "bg-slate-100 text-slate-500 border-slate-200"
                                }`}
                              >
                                {rankDelta > 0 ? (
                                  <>
                                    <TrendingUp className="w-2.5 h-2.5" /> +
                                    {rankDelta}
                                  </>
                                ) : rankDelta < 0 ? (
                                  <>
                                    <TrendingDown className="w-2.5 h-2.5" />{" "}
                                    {rankDelta}
                                  </>
                                ) : (
                                  <>
                                    <Minus className="w-2.5 h-2.5" /> 0
                                  </>
                                )}
                              </span>
                            )}
                            {(entry as any).streak >= 2 && (
                              <span
                                className={`text-[10px] font-bold rounded-full px-1.5 py-0.5 border flex items-center gap-0.5 ${
                                  (entry as any).streak >= 5
                                    ? "bg-orange-100 text-orange-700 border-orange-200"
                                    : "bg-amber-100 text-amber-700 border-amber-200"
                                }`}
                              >
                                🔥 {(entry as any).streak}w
                              </span>
                            )}
                          </div>
                          <div className="mt-1.5 flex items-center gap-2">
                            {(entry as any).xp !== undefined && (
                              <LevelBadge xp={(entry as any).xp} size="xs" />
                            )}
                            {typeof (entry as any).xp === "number" && (() => {
                              const lvl = getLevelFromXp((entry as any).xp);
                              return (
                                <>
                                  <div className="h-1 w-16 overflow-hidden rounded-full bg-muted sm:w-24">
                                    <div
                                      className="h-full rounded-full transition-all"
                                      style={{ width: `${lvl.progress}%`, backgroundColor: lvl.color }}
                                    />
                                  </div>
                                  <span className="text-[10px] font-medium text-muted-foreground tabular-nums whitespace-nowrap">
                                    {lvl.name} · {(entry as any).xp.toLocaleString()} XP
                                  </span>
                                </>
                              );
                            })()}
                            {isMe && (
                              <span className="rounded-full bg-primary px-1.5 py-px text-[8px] font-bold uppercase tracking-wider text-primary-foreground">You</span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 sm:gap-3 shrink-0 ml-1 sm:ml-4">
                        <div className="text-right">
                          <p data-testid={`leaderboard-tournament-score-${type}-${entry.profileId}`} className="text-lg sm:text-xl font-black text-primary tabular-nums whitespace-nowrap">
                            {entry.totalPoints.toLocaleString()}
                          </p>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            total pts
                          </p>
                        </div>
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4 text-muted-foreground shrink-0" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" />
                        )}
                      </div>
                    </button>

                    {isExpanded && data.period && (
                      <GameSummaryPanel
                        profileId={entry.profileId}
                        type={type}
                        period={data.period}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <PointsGuide />
    </div>
  );
}

// ─── Memory scoring guide ─────────────────────────────────────────────────────

function MemoryScoringGuide() {
  const [open, setOpen] = useState(false);
  const bases = gameBasePoints("memory");
  return (
    <div className="rounded-2xl border border-border overflow-hidden">
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-5 py-4 bg-card hover:bg-muted/40 transition-colors text-left"
      >
        <div>
          <p className="font-semibold text-sm">
            How points &amp; XP are calculated
          </p>
          <p className="text-xs text-muted-foreground mt-0.5">
            Score is based on difficulty, speed, and efficiency
          </p>
        </div>
        {open ? (
          <ChevronUp className="w-4 h-4 text-muted-foreground shrink-0" />
        ) : (
          <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" />
        )}
      </button>
      {open && (
        <div className="border-t border-border px-5 py-4 bg-muted space-y-4">
          {/* Base points table */}
          <div>
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">
              Base points &amp; par time per difficulty
            </p>
            <div className="rounded-xl border overflow-hidden text-xs">
              <div className="grid grid-cols-4 bg-muted-foreground/15 text-[10px] font-semibold text-muted-foreground px-3 py-2">
                <span>Level</span>
                <span className="text-center">Base pts</span>
                <span className="text-center">Par time</span>
                <span className="text-center">XP</span>
              </div>
              {[
                {
                  label: "Easy · 2×4",
                  cls: "text-green-700",
                  base: bases[0].toLocaleString(),
                  par: "0:25",
                  xp: "1 XP",
                },
                {
                  label: "Medium · 4×4",
                  cls: "text-blue-700",
                  base: bases[1].toLocaleString(),
                  par: "1:00",
                  xp: "1 XP",
                },
                {
                  label: "Hard · 8×4",
                  cls: "text-yellow-700",
                  base: bases[2].toLocaleString(),
                  par: "2:00",
                  xp: "2 XP",
                },
                {
                  label: "Expert · 8×8",
                  cls: "text-orange-700",
                  base: bases[3].toLocaleString(),
                  par: "5:00",
                  xp: "3 XP",
                },
              ].map((row, i) => (
                <div
                  key={row.label}
                  className={`grid grid-cols-4 px-3 py-2 text-xs ${i % 2 === 0 ? "bg-background" : "bg-muted/20"}`}
                >
                  <span className={`font-semibold ${row.cls}`}>
                    {row.label}
                  </span>
                  <span className="text-center font-mono">{row.base}</span>
                  <span className="text-center font-mono">{row.par}</span>
                  <span className="text-center font-bold text-amber-600">
                    {row.xp}
                  </span>
                </div>
              ))}
            </div>
          </div>
          {/* Score modifiers */}
          <div>
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">
              Score modifiers
            </p>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
              <span>⚡ Speed bonus (under par)</span>
              <span className="font-mono text-right text-green-600 font-semibold">
                up to +10%
              </span>
              <span>🎯 Flip-efficiency bonus</span>
              <span className="font-mono text-right text-green-600 font-semibold">
                up to +10%
              </span>
              <span>🔁 Per extra flip beyond minimum</span>
              <span className="font-mono text-right text-red-500">
                −2% each (floor 50%)
              </span>
              <span>💡 Per tip</span>
              <span className="font-mono text-right text-red-500">
                −15% each (floor 60%)
              </span>
            </div>
            <p className="text-[10px] text-muted-foreground mt-2 italic">
              Speed and flip-efficiency bonuses each reach +10% when you finish
              under par and near the minimum flip count (2 × number of pairs).
              A higher level sets a higher base, but a clean lower-level run can
              still outscore a rough higher-level one. Incomplete boards earn
              25% × progress; any positive result has a 10-point floor and zero
              progress scores 0.
            </p>
          </div>
          {/* Formula */}
          <div className="rounded-lg bg-muted/30 px-4 py-3 text-[11px] text-muted-foreground font-mono leading-relaxed">
            points = round(Base × (0.60 + 0.40 × efficiency) × (1 + 0.10 ×
            speedBonus + 0.10 × moveBonus) × penalties) &nbsp;·&nbsp; win
            0.60–1.20× Base &nbsp;·&nbsp; floor 10 pts
          </div>
          <p className="text-[11px] text-muted-foreground leading-relaxed">
            Daily &amp; weekly challenge bonuses award extra XP and gems on top
            of the base XP above.
          </p>

          {/* Game Modes */}
          <div>
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">
              🎮 Game Modes
            </p>
            <p className="text-xs text-muted-foreground mb-3">
              Your Game Mode (set in Profile) controls which grid sizes are available for Memory Match.
            </p>
            <div className="rounded-xl border overflow-hidden text-xs">
              <div className="grid grid-cols-2 bg-muted/50 text-[10px] font-semibold text-muted-foreground px-3 py-2">
                <span>Mode</span>
                <span className="text-center">Unlocked sizes</span>
              </div>
              {[
                { mode: "🌱 Starter",  sizes: "Easy (2×4) · Medium (4×4)",   cls: "text-green-700" },
                { mode: "🏆 Game Master", sizes: "Hard (8×4) · Expert (8×8)", cls: "text-blue-700"  },
                { mode: "🌍 4 All", sizes: "All four boards",             cls: "text-violet-700" },
              ].map((row, i) => (
                <div
                  key={row.mode}
                  className={`grid grid-cols-2 px-3 py-2 text-xs ${i % 2 !== 0 ? "bg-muted/20" : ""}`}
                >
                  <span className={`font-semibold ${row.cls}`}>{row.mode}</span>
                  <span className="text-center text-muted-foreground">{row.sizes}</span>
                </div>
              ))}
            </div>
            <p className="text-[10px] text-muted-foreground mt-2 italic">
              All modes compete on the same leaderboard. Change your mode anytime under Profile → Game Mode.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Memory Match leaderboard ─────────────────────────────────────────────────

type MemorySize = 2 | 4 | 6 | 8;
type MemoryTab = "all" | MemorySize;

const MEMORY_SIZES: { size: MemorySize; label: string; pairs: number }[] = [
  { size: 2, label: "Easy", pairs: 4 },
  { size: 4, label: "Medium", pairs: 8 },
  { size: 6, label: "Hard", pairs: 16 },
  { size: 8, label: "Expert", pairs: 32 },
];

interface MemoryEntry {
  profileId: number;
  username: string;
  avatar: string | null;
  profileXp?: number;
  points: number;
  xpEarned: number | null;
  elapsedSeconds: number | null;
  flips: number | null;
  completedAt: string | null;
  // "All" tab extras
  gamesPlayed?: number;
  totalXp?: number;
}

function MemoryBoard({ myProfileId }: { myProfileId?: number }) {
  const [data, setData] = useState<MemoryEntry[] | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    customFetch<MemoryEntry[]>("/api/memory-games/leaderboard?gridSize=all")
      .then((rows) => setData(rows))
      .catch(() => setData([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-5">
      <Card className="shadow-md border-purple-200/60">
        <CardHeader className="bg-card pb-4 border-b">
          <CardTitle className="text-lg flex items-center gap-2">
            <Brain className="w-5 h-5 text-violet-500" />
            Memory Match — All Levels Combined
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-6 space-y-4">
              {[1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          ) : !data || data.length === 0 ? (
            <div className="p-12 text-center text-muted-foreground">
              <Brain className="w-10 h-10 mx-auto mb-3 opacity-20" />
              <p className="font-medium">No Memory Match games played yet.</p>
              <p className="text-sm mt-1">Play Memory Match to claim the top spot!</p>
            </div>
          ) : (
            <div className="divide-y">
              {data.map((entry, i) => {
                const rank = i + 1;
                const isMe = myProfileId !== undefined && entry.profileId === myProfileId;
                return (
                  <div key={`${entry.profileId}-${i}`}>
                    <div
                      data-testid={`leaderboard-memory-row-${entry.profileId}`}
                      className={`w-full flex items-center justify-between gap-2 px-3 sm:px-5 py-4 transition-colors text-left ${isMe ? "bg-primary/8 hover:bg-primary/12" : "hover:bg-muted/40"}`}
                    >
                      <div className="min-w-0 flex-1 flex items-center gap-2 sm:gap-4">
                        <RankNumber rank={rank} />
                        <div className="min-w-0 flex-1">
                          <p title={entry.username} className={`min-w-0 truncate font-semibold ${isMe ? "text-primary" : ""}`}>
                            {entry.username}
                          </p>
                          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                            {entry.profileXp != null && <LevelBadge xp={entry.profileXp} size="xs" />}
                            {isMe && (
                              <span className="rounded-full bg-primary px-1.5 py-px text-[8px] font-bold uppercase tracking-wider text-primary-foreground">You</span>
                            )}
                            <span>{(entry as any).gamesPlayed ?? 0} game{((entry as any).gamesPlayed ?? 0) !== 1 ? "s" : ""}</span>
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 sm:gap-3 shrink-0 ml-1 sm:ml-4">
                        <div className="text-right">
                          <p data-testid={`leaderboard-memory-score-${entry.profileId}`} className="font-black text-lg sm:text-xl tabular-nums whitespace-nowrap text-violet-600">
                            {entry.points.toLocaleString()}
                          </p>
                          <p className="text-xs text-muted-foreground mt-0.5">pts</p>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <MemoryScoringGuide />
    </div>
  );
}

type JigsawLeaderboardEntry = {
  rank: number;
  profileId: number;
  username: string;
  avatar: string | null;
  totalPoints: number;
  gamesPlayed: number;
  bestTime: number;
  sizes: Record<number, { points: number; games: number }>;
};

function JigsawScoringGuide() {
  const [open, setOpen] = useState(false);
  const bases = gameBasePoints("jigsaw");
  return (
    <div className="overflow-hidden rounded-2xl border border-amber-200/70 dark:border-amber-900/50">
      <button onClick={() => setOpen((value) => !value)} className="flex w-full items-center justify-between bg-card px-5 py-4 text-left transition-colors hover:bg-muted/40">
        <div>
          <p className="text-sm font-semibold">How Jigsaw points are calculated</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Board size, time, moves, and assists all count.</p>
        </div>
        {open ? <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />}
      </button>
      {open && (
        <div className="space-y-4 border-t border-border bg-muted px-5 py-4 text-sm">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[{ size: 2, base: bases[0], par: 45, xp: 1, gems: 1 }, { size: 3, base: bases[1], par: 90, xp: 2, gems: 2 }, { size: 4, base: bases[2], par: 150, xp: 3, gems: 3 }, { size: 5, base: bases[3], par: 240, xp: 4, gems: 3 }].map((item) => (
              <div key={item.size} className="rounded-xl border border-border bg-background p-3">
                <p className="font-bold">{JIGSAW_SIZE_NAMES[item.size as keyof typeof JIGSAW_SIZE_NAMES]} · {item.size}×{item.size}</p>
                <p className="mt-1 text-xs text-muted-foreground">Base {item.base.toLocaleString()} pts</p>
                <p className="text-xs text-muted-foreground">Par {formatTime(item.par)}</p>
                <p className="text-xs text-muted-foreground">+{item.xp} XP · {item.gems} 💎 per win</p>
              </div>
            ))}
          </div>
          <div className="rounded-lg border border-border bg-background px-4 py-3 text-[11px] text-muted-foreground">
            <p className="font-semibold text-foreground">Score formula</p>
            <p className="mt-1 font-mono leading-relaxed">points = round(Base(board size) × (0.60 + 0.40 × efficiency) × (1 + 0.10 × speedBonus + 0.10 × moveBonus) × penalties)</p>
            <p className="mt-1 leading-relaxed">Board size sets the base; a clean solve has efficiency 1, and speed plus placement efficiency each add up to +10%. Each clue preview or piece-number tip/assist costs 10% (penalty floor 50%). A completed board normally scores 0.60–1.20× base; an unfinished board earns 25% × placed-piece progress, any positive result has a 10-point floor, and zero progress scores 0. XP and gems are awarded by board size: 1–4 XP and 1–3 gems.</p>
          </div>
        </div>
      )}
    </div>
  );
}

function JigsawBoard({ myProfileId }: { myProfileId?: number }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["/api/jigsaw-games/leaderboard", "all"],
    queryFn: () => customFetch<{ gridSize: number | "all"; entries: JigsawLeaderboardEntry[] }>("/api/jigsaw-games/leaderboard?gridSize=all"),
    refetchInterval: 60_000,
  });

  return (
    <div className="space-y-5">
      <Card className="border-amber-200/70 shadow-md dark:border-amber-900/50">
        <CardHeader className="border-b bg-card pb-4">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Puzzle className="h-5 w-5 text-amber-600" /> Jigsaw — All Board Sizes
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-4 p-6">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          ) : isError ? (
            <div className="p-10 text-center text-sm text-muted-foreground">Jigsaw leaderboard could not be loaded. Please try again.</div>
          ) : !data?.entries.length ? (
            <div className="p-12 text-center text-muted-foreground">
              <Puzzle className="mx-auto mb-3 h-10 w-10 opacity-20" />
              <p className="font-medium">No completed Jigsaw games yet.</p>
              <p className="mt-1 text-sm">Complete a picture puzzle to claim the top spot.</p>
            </div>
          ) : (
            <div className="divide-y">
              {data.entries.map((entry) => {
                const isMe = myProfileId !== undefined && entry.profileId === myProfileId;
                return (
                  <div key={entry.profileId}>
                    <div className={`flex w-full items-center justify-between gap-2 px-3 py-4 text-left transition-colors sm:px-5 ${isMe ? "bg-amber-50/70 hover:bg-amber-50 dark:bg-amber-950/20" : "hover:bg-muted/40"}`}>
                      <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-4">
                        <RankNumber rank={entry.rank} />
                        <div className="min-w-0 flex-1">
                          <p title={entry.username} className={`min-w-0 truncate font-semibold ${isMe ? "text-amber-800 dark:text-amber-300" : ""}`}>{entry.username}</p>
                          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">{(entry as any).xp != null && <LevelBadge xp={(entry as any).xp} size="xs" />}{isMe && <span className="rounded-full bg-amber-600 px-1.5 py-px text-[8px] font-bold uppercase tracking-wider text-white">You</span>}{entry.gamesPlayed} game{entry.gamesPlayed !== 1 ? "s" : ""}</p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <div className="text-right">
                          <p className="whitespace-nowrap text-lg font-black tabular-nums text-amber-700 dark:text-amber-300 sm:text-xl">{entry.totalPoints.toLocaleString()}</p>
                          <p className="mt-0.5 text-xs text-muted-foreground">pts</p>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
      <JigsawScoringGuide />
    </div>
  );
}

function WordSearchScoringGuide() {
  const [open, setOpen] = useState(false);
  const bases = gameBasePoints("word-search");
  return (
    <div className="overflow-hidden rounded-2xl border border-violet-200/70 dark:border-violet-800/40">
      <button onClick={() => setOpen((value) => !value)} className="flex w-full items-center justify-between bg-card px-5 py-4 text-left transition-colors hover:bg-muted/40">
        <div>
          <p className="text-sm font-semibold">How Word Search points &amp; XP are calculated</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Difficulty, speed, tries, and hints all count.</p>
        </div>
        {open ? <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />}
      </button>
      {open && (
        <div className="space-y-4 border-t border-border bg-muted px-5 py-4 text-sm">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[{ level: "Easy · 6×6", base: bases[0], par: "2:00", tries: 6, gems: 1 }, { level: "Medium · 8×8", base: bases[1], par: "4:00", tries: 8, gems: 2 }, { level: "Hard · 12×12", base: bases[2], par: "7:00", tries: 10, gems: 3 }, { level: "Expert · 14×14", base: bases[3], par: "12:00", tries: 12, gems: 4 }].map((item) => (
              <div key={item.level} className="rounded-xl border border-border bg-background p-3">
                <p className="font-bold">{item.level}</p>
                <p className="mt-1 text-xs text-muted-foreground">Base {item.base.toLocaleString()} pts</p>
                <p className="text-xs text-muted-foreground">Par {item.par}</p>
                <p className="text-xs text-muted-foreground">{item.gems} 💎 · {item.tries} min tries</p>
              </div>
            ))}
          </div>
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">XP by difficulty</p>
            <div className="overflow-hidden rounded-xl border border-border text-xs">
              <div className="grid grid-cols-4 bg-muted-foreground/15 px-3 py-2 text-[10px] font-semibold text-muted-foreground"><span>Difficulty</span><span className="text-center">XP</span><span className="text-center">Gems</span><span className="text-center">Grid</span></div>
              {[
                { label: "Easy", xp: "1 XP", gems: "1 💎", grid: "6×6" },
                { label: "Medium", xp: "1 XP", gems: "2 💎", grid: "8×8" },
                { label: "Hard", xp: "2 XP", gems: "3 💎", grid: "12×12" },
                { label: "Expert", xp: "3 XP", gems: "4 💎", grid: "14×14" },
              ].map((row, index) => <div key={row.label} className={`grid grid-cols-4 px-3 py-2 ${index % 2 === 0 ? "bg-background" : "bg-muted/20"}`}><span className="font-semibold">{row.label}</span><span className="text-center font-semibold text-amber-600">{row.xp}</span><span className="text-center font-mono">{row.gems}</span><span className="text-center font-mono">{row.grid}</span></div>)}
            </div>
          </div>
          <div className="rounded-lg border border-border bg-background px-4 py-3 text-[11px] text-muted-foreground">
            <p className="font-semibold text-foreground">Score formula</p>
            <p className="mt-1 font-mono leading-relaxed">points = round(Base × (0.60 + 0.40 × efficiency) × (1 + 0.10 × speedBonus + 0.10 × moveBonus) × penalties)</p>
            <p className="mt-1 leading-relaxed">Efficiency is the share of hidden words found; speed and selection efficiency each add up to +10%. Each selection try beyond the expected word count costs 2.5% (penalty floor 45%), and each hint costs 20% (floor 60%). A completed board normally scores 0.60–1.20× base; an unfinished board earns 25% × words-found progress, any positive result has a 10-point floor, and zero progress scores 0.</p>
          </div>
        </div>
      )}
    </div>
  );
}

type WordSearchLeaderboardEntry = { rank: number; profileId: number; username: string; avatar: string | null; xp: number; totalPoints: number; gamesPlayed: number };

function WordSearchBoard({ myProfileId }: { myProfileId?: number }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["/api/word-search-games/leaderboard"],
    queryFn: () => customFetch<WordSearchLeaderboardEntry[]>("/api/word-search-games/leaderboard"),
    refetchInterval: 60_000,
  });
  return <div className="space-y-5">
    <Card className="shadow-md border-violet-200/60 dark:border-violet-800/40">
      <CardHeader className="border-b bg-card pb-4"><CardTitle className="flex items-center gap-2 text-lg"><GameCover game="word-search" className="h-7 w-7 rounded-lg object-cover ring-1 ring-black/5 dark:ring-white/10" /> Word Search — All Difficulties</CardTitle></CardHeader>
      <CardContent className="p-0">
        {isLoading ? <div className="space-y-4 p-6">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          : isError ? <div className="p-10 text-center text-sm text-muted-foreground">Word Search leaderboard could not be loaded. Please try again.</div>
          : !data?.length ? <div className="p-12 text-center text-muted-foreground"><WholeWord className="mx-auto mb-3 h-10 w-10 opacity-20" /><p className="font-medium">No completed Word Search games yet.</p><p className="mt-1 text-sm">Complete a puzzle to claim the top spot.</p></div>
          : <div className="divide-y">{data.map((entry) => {
            const isMe = myProfileId !== undefined && entry.profileId === myProfileId;
            return <div key={entry.profileId}>
              <div className={`flex w-full items-center justify-between gap-2 px-3 py-4 text-left transition-colors sm:px-5 ${isMe ? "bg-violet-50/70 hover:bg-violet-50 dark:bg-violet-950/20" : "hover:bg-muted/40"}`}>
                <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-4"><RankNumber rank={entry.rank} /><div className="min-w-0 flex-1"><p title={entry.username} className={`min-w-0 truncate font-semibold ${isMe ? "text-violet-800 dark:text-violet-300" : ""}`}>{entry.username}</p><p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">{(entry as any).xp != null && <LevelBadge xp={(entry as any).xp} size="xs" />}{isMe && <span className="rounded-full bg-violet-600 px-1.5 py-px text-[8px] font-bold uppercase tracking-wider text-white">You</span>}{entry.gamesPlayed} game{entry.gamesPlayed !== 1 ? "s" : ""}</p></div></div>
                <div className="flex shrink-0 items-center gap-2"><div className="text-right"><p className="whitespace-nowrap text-lg font-black tabular-nums text-violet-700 dark:text-violet-300 sm:text-xl">{entry.totalPoints.toLocaleString()}</p><p className="mt-0.5 text-xs text-muted-foreground">pts</p></div></div>
              </div>
            </div>;
          })}</div>}
      </CardContent>
    </Card>
    <WordSearchScoringGuide />
  </div>;
}

function MinesweeperScoringGuide() {
  const [open, setOpen] = useState(false);
  const bases = gameBasePoints("minesweeper");
  return (
    <div className="overflow-hidden rounded-2xl border border-emerald-200/70 dark:border-emerald-800/40">
      <button onClick={() => setOpen((value) => !value)} className="flex w-full items-center justify-between bg-card px-5 py-4 text-left transition-colors hover:bg-muted/40">
        <div>
          <p className="text-sm font-semibold">How Minesweeper points &amp; XP are calculated</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Difficulty, speed, mine hits, and hints all count. Only wins score.</p>
        </div>
        {open ? <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />}
      </button>
      {open && (
        <div className="space-y-4 border-t border-border bg-muted px-5 py-4 text-sm">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[{ level: "Easy", base: bases[0], par: "1:30", board: "6×6 · 5", gems: 1 }, { level: "Medium", base: bases[1], par: "3:00", board: "8×8 · 12", gems: 2 }, { level: "Hard", base: bases[2], par: "6:00", board: "12×12 · 24", gems: 3 }, { level: "Expert", base: bases[3], par: "10:00", board: "14×14 · 34", gems: 4 }].map((item) => (
              <div key={item.level} className="rounded-xl border border-border bg-background p-3">
                <p className="font-bold">{item.level}</p>
                <p className="mt-1 text-xs text-muted-foreground">Base {item.base.toLocaleString()} pts</p>
                <p className="text-xs text-muted-foreground">Par {item.par}</p>
                <p className="text-xs text-muted-foreground">{item.board} mines · {item.gems} 💎</p>
              </div>
            ))}
          </div>
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">XP by difficulty</p>
            <div className="overflow-hidden rounded-xl border border-border text-xs">
              <div className="grid grid-cols-4 bg-muted-foreground/15 px-3 py-2 text-[10px] font-semibold text-muted-foreground"><span>Difficulty</span><span className="text-center">XP</span><span className="text-center">Gems</span><span className="text-center">Board</span></div>
              {[
                { label: "Easy", xp: "1 XP", gems: "1 💎", grid: "6×6" },
                { label: "Medium", xp: "1 XP", gems: "2 💎", grid: "8×8" },
                { label: "Hard", xp: "2 XP", gems: "3 💎", grid: "12×12" },
                { label: "Expert", xp: "3 XP", gems: "4 💎", grid: "14×14" },
              ].map((row, index) => <div key={row.label} className={`grid grid-cols-4 px-3 py-2 ${index % 2 === 0 ? "bg-background" : "bg-muted/20"}`}><span className="font-semibold">{row.label}</span><span className="text-center font-semibold text-amber-600">{row.xp}</span><span className="text-center font-mono">{row.gems}</span><span className="text-center font-mono">{row.grid}</span></div>)}
            </div>
          </div>
          <div className="rounded-lg border border-border bg-background px-4 py-3 text-[11px] text-muted-foreground">
            <p className="font-semibold text-foreground">Score formula</p>
            <p className="mt-1 font-mono leading-relaxed">points = round(Base × (0.60 + 0.40 × efficiency) × (1 + 0.10 × speedBonus + 0.10 × moveBonus) × penalties)</p>
            <p className="mt-1 leading-relaxed">A clean clear has efficiency 1; speed and safe-reveal efficiency each add up to +10%. Each mine hit costs 15% (penalty floor 40%), and each hint costs 20% (floor 60%). Three mine hits ends the game and a lost board scores 0; only wins award XP and gems. A winning round normally scores 0.60–1.20× base, and any positive winning score has a 10-point floor.</p>
          </div>
        </div>
      )}
    </div>
  );
}

type MinesweeperLeaderboardEntry = { rank: number; profileId: number; username: string; avatar: string | null; xp: number; totalPoints: number; gamesPlayed: number };

function MinesweeperBoard({ myProfileId }: { myProfileId?: number }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["/api/minesweeper-games/leaderboard"],
    queryFn: () => customFetch<MinesweeperLeaderboardEntry[]>("/api/minesweeper-games/leaderboard"),
    refetchInterval: 60_000,
  });
  return <div className="space-y-5">
    <Card className="shadow-md border-emerald-200/60 dark:border-emerald-800/40">
      <CardHeader className="border-b bg-card pb-4"><CardTitle className="flex items-center gap-2 text-lg"><Bomb className="h-5 w-5 text-emerald-600" /> Minesweeper — All Difficulties</CardTitle></CardHeader>
      <CardContent className="p-0">
        {isLoading ? <div className="space-y-4 p-6">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          : isError ? <div className="p-10 text-center text-sm text-muted-foreground">Minesweeper leaderboard could not be loaded. Please try again.</div>
          : !data?.length ? <div className="p-12 text-center text-muted-foreground"><Bomb className="mx-auto mb-3 h-10 w-10 opacity-20" /><p className="font-medium">No completed Minesweeper games yet.</p><p className="mt-1 text-sm">Clear a minefield to claim the top spot.</p></div>
          : <div className="divide-y">{data.map((entry) => {
            const isMe = myProfileId !== undefined && entry.profileId === myProfileId;
            return <div key={entry.profileId}>
              <div className={`flex w-full items-center justify-between gap-2 px-3 py-4 text-left transition-colors sm:px-5 ${isMe ? "bg-emerald-50/70 hover:bg-emerald-50 dark:bg-emerald-950/20" : "hover:bg-muted/40"}`}>
                <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-4"><RankNumber rank={entry.rank} /><div className="min-w-0 flex-1"><p title={entry.username} className={`min-w-0 truncate font-semibold ${isMe ? "text-emerald-800 dark:text-emerald-300" : ""}`}>{entry.username}</p><p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">{(entry as any).xp != null && <LevelBadge xp={(entry as any).xp} size="xs" />}{isMe && <span className="rounded-full bg-emerald-600 px-1.5 py-px text-[8px] font-bold uppercase tracking-wider text-white">You</span>}{entry.gamesPlayed} game{entry.gamesPlayed !== 1 ? "s" : ""}</p></div></div>
                <div className="flex shrink-0 items-center gap-2"><div className="text-right"><p className="whitespace-nowrap text-lg font-black tabular-nums text-emerald-700 dark:text-emerald-300 sm:text-xl">{entry.totalPoints.toLocaleString()}</p><p className="mt-0.5 text-xs text-muted-foreground">pts</p></div></div>
              </div>
            </div>;
          })}</div>}
      </CardContent>
    </Card>
    <MinesweeperScoringGuide />
  </div>;
}

function SlidePuzzleScoringGuide() {
  const [open, setOpen] = useState(false);
  const bases = gameBasePoints("slide-puzzle");
  return (
    <div className="overflow-hidden rounded-2xl border border-sky-200/70 dark:border-sky-800/40">
      <button onClick={() => setOpen((value) => !value)} className="flex w-full items-center justify-between bg-card px-5 py-4 text-left transition-colors hover:bg-muted/40">
        <div>
          <p className="text-sm font-semibold">How Slide Puzzle points &amp; XP are calculated</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Board size, speed, move efficiency, and hints all count.</p>
        </div>
        {open ? <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />}
      </button>
      {open && (
        <div className="space-y-4 border-t border-border bg-muted px-5 py-4 text-sm">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[{ level: "Easy · 2×2", base: bases[0], par: "1:30", moves: 12, gems: 1 }, { level: "Medium · 3×3", base: bases[1], par: "5:00", moves: 60, gems: 2 }, { level: "Hard · 4×4", base: bases[2], par: "20:00", moves: 160, gems: 3 }, { level: "Expert · 5×5", base: bases[3], par: "45:00", moves: 320, gems: 4 }].map((item) => (
              <div key={item.level} className="rounded-xl border border-border bg-background p-3">
                <p className="font-bold">{item.level}</p>
                <p className="mt-1 text-xs text-muted-foreground">Base {item.base.toLocaleString()} pts</p>
                <p className="text-xs text-muted-foreground">Par {item.par} · {item.moves} moves</p>
                <p className="text-xs text-muted-foreground">{item.gems} 💎</p>
              </div>
            ))}
          </div>
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">XP by level</p>
            <div className="overflow-hidden rounded-xl border border-border text-xs">
              <div className="grid grid-cols-4 bg-muted-foreground/15 px-3 py-2 text-[10px] font-semibold text-muted-foreground"><span>Level</span><span className="text-center">XP</span><span className="text-center">Gems</span><span className="text-center">Tiles</span></div>
              {[
                { label: "Easy · 2×2", xp: "1 XP", gems: "1 💎", tiles: "3" },
                { label: "Medium · 3×3", xp: "1 XP", gems: "2 💎", tiles: "8" },
                { label: "Hard · 4×4", xp: "2 XP", gems: "3 💎", tiles: "15" },
                { label: "Expert · 5×5", xp: "3 XP", gems: "4 💎", tiles: "24" },
              ].map((row, index) => <div key={row.label} className={`grid grid-cols-4 px-3 py-2 ${index % 2 === 0 ? "bg-background" : "bg-muted/20"}`}><span className="font-semibold">{row.label}</span><span className="text-center font-semibold text-amber-600">{row.xp}</span><span className="text-center font-mono">{row.gems}</span><span className="text-center font-mono">{row.tiles}</span></div>)}
            </div>
          </div>
          <div className="rounded-lg border border-border bg-background px-4 py-3 text-[11px] text-muted-foreground">
            <p className="font-semibold text-foreground">Score formula</p>
            <p className="mt-1 font-mono leading-relaxed">points = round(Base × (0.60 + 0.40 × efficiency) × (1 + 0.10 × speedBonus + 0.10 × moveBonus) × penalties)</p>
            <p className="mt-1 leading-relaxed">A solved board has efficiency 1; speed and par-move efficiency (par moves ÷ your moves) each add up to +10%. Each hint costs 15% (penalty floor 70%). A completed solve normally scores 0.60–1.20× base; an unsolved board earns 25% × tile progress, any positive result has a 10-point floor, and zero progress scores 0. XP and gems are awarded on completed solves.</p>
          </div>
        </div>
      )}
    </div>
  );
}

type SlidePuzzleLeaderboardEntry = { rank: number; profileId: number; username: string; avatar: string | null; xp: number; totalPoints: number; gamesPlayed: number };
type RubiksLeaderboardEntry = { rank: number; profileId: number; username: string; avatar: string | null; xp: number; totalPoints: number; gamesPlayed: number };

type QuizLeaderboardEntry = { rank: number; profileId: number; username: string; avatar: string | null; xp: number; totalPoints: number; gamesPlayed: number };

function QuizBoard({ myProfileId, subjectId }: { myProfileId?: number; subjectId: QuizSubject }) {
  const subject = quizSubject(subjectId);
  const { data, isLoading, isError } = useQuery({
    queryKey: ["/api/quiz-games/leaderboard", subjectId],
    queryFn: () => customFetch<QuizLeaderboardEntry[]>(`/api/quiz-games/leaderboard?subject=${subjectId}`),
    refetchInterval: 60_000,
  });
  return <div className="space-y-5">
    <Card className={`shadow-md ${subject.theme.border}`}>
      <CardHeader className="border-b bg-card pb-4"><CardTitle className="flex items-center gap-2 text-lg"><GameCover game={quizGameId(subjectId)} className="h-7 w-7 rounded-lg object-cover ring-1 ring-black/5 dark:ring-white/10" /> {subject.name} — All Levels</CardTitle></CardHeader>
      <CardContent className="p-0">
        {isLoading ? <div className="space-y-4 p-6">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          : isError ? <div className="p-10 text-center text-sm text-muted-foreground">Quiz leaderboard could not be loaded. Please try again.</div>
          : !data?.length ? <div className="p-12 text-center text-muted-foreground"><GameCover game={quizGameId(subjectId)} className="mx-auto mb-3 h-12 w-12 rounded-xl object-cover opacity-60" /><p className="font-medium">No completed quizzes yet.</p><p className="mt-1 text-sm">Answer a few questions to claim the top spot.</p></div>
          : <div className="divide-y">{data.map((entry) => {
            const isMe = myProfileId !== undefined && entry.profileId === myProfileId;
            return <div key={entry.profileId}>
              <div className={`flex w-full items-center justify-between gap-2 px-3 py-4 text-left transition-colors sm:px-5 ${isMe ? subject.theme.row : "hover:bg-muted/40"}`}>
                <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-4"><RankNumber rank={entry.rank} /><div className="min-w-0 flex-1"><p title={entry.username} className={`min-w-0 truncate font-semibold ${isMe ? subject.theme.strong : ""}`}>{entry.username}</p><p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">{(entry as any).xp != null && <LevelBadge xp={(entry as any).xp} size="xs" />}{isMe && <span className={`rounded-full px-1.5 py-px text-[8px] font-bold uppercase tracking-wider text-white ${subject.theme.btn.split(" ")[0]}`}>You</span>}{entry.gamesPlayed} quiz{entry.gamesPlayed !== 1 ? "zes" : ""}</p></div></div>
                <div className="flex shrink-0 items-center gap-2"><div className="text-right"><p className={`whitespace-nowrap text-lg font-black tabular-nums sm:text-xl ${subject.theme.strong}`}>{entry.totalPoints.toLocaleString()}</p><p className="mt-0.5 text-xs text-muted-foreground">pts</p></div></div>
              </div>
            </div>;
          })}</div>}
      </CardContent>
    </Card>
    <QuizScoringGuide subject={subject} />
  </div>;
}

function QuizScoringGuide({ subject }: { subject: ReturnType<typeof quizSubject> }) {
  const [open, setOpen] = useState(false);
  const levels = QUIZ_LEVELS.map((level) => ({ level, config: subject.levels[level] }));
  const bases = gameBasePoints("quiz");
  return (
    <div className={`overflow-hidden rounded-2xl border ${subject.theme.border}`}>
      <button onClick={() => setOpen((value) => !value)} className="flex w-full items-center justify-between bg-card px-5 py-4 text-left transition-colors hover:bg-muted/40">
        <div>
          <p className="text-sm font-semibold">How {subject.name} points &amp; XP are calculated</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Accuracy, speed, and level all count. Rounds with no correct answers score zero.</p>
        </div>
        {open ? <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />}
      </button>
      {open && (
        <div className="space-y-4 border-t border-border bg-muted px-5 py-4 text-sm">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {levels.map(({ level, config }, levelIndex) => (
              <div key={level} className="rounded-xl border border-border bg-background p-3">
                <p className="font-bold">{config.label}</p>
                <p className="mt-1 text-xs text-muted-foreground">{config.questions} questions</p>
                <p className="text-xs text-muted-foreground">Base {bases[levelIndex].toLocaleString()} pts</p>
                <p className="text-xs text-muted-foreground">Par {Math.round(config.parSeconds / 60)}:{String(config.parSeconds % 60).padStart(2, "0")}</p>
                <p className="text-xs text-muted-foreground">{config.xp} XP · {config.gems} 💎</p>
              </div>
            ))}
          </div>
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">XP &amp; gems by level</p>
            <div className="overflow-hidden rounded-xl border border-border text-xs">
              <div className="grid grid-cols-4 bg-muted-foreground/15 px-3 py-2 text-[10px] font-semibold text-muted-foreground"><span>Level</span><span className="text-center">XP</span><span className="text-center">Gems</span><span className="text-center">Questions</span></div>
              {levels.map(({ level, config }, index) => (
                <div key={level} className={`grid grid-cols-4 px-3 py-2 ${index % 2 === 0 ? "bg-background" : "bg-muted/20"}`}>
                  <span className="font-semibold">{config.label}</span>
                  <span className="text-center font-semibold text-amber-600">{config.xp} XP</span>
                  <span className="text-center font-mono">{config.gems} 💎</span>
                  <span className="text-center font-mono">{config.questions}</span>
                </div>
              ))}
            </div>
          </div>
          <div className={`rounded-lg border ${subject.theme.border} ${subject.theme.soft} px-4 py-3 text-[11px] text-muted-foreground`}>
            <p className="font-semibold text-foreground">Score formula</p>
            <p className="mt-1 font-mono leading-relaxed">points = round(Base × (0.60 + 0.40 × accuracy) × (1 + 0.10 × speedBonus + 0.10 × attemptBonus) × penalties)</p>
            <p className="mt-1 leading-relaxed">Accuracy is the share of questions answered correctly and sets efficiency; speed and clean-attempt efficiency each add up to +10%. A completed quiz normally scores 0.60–1.20× base; an unfinished quiz earns 25% × accuracy, any positive result has a 10-point floor, and a round with no correct answers scores 0. Points, XP, and gems are only awarded when at least one answer is correct. Daily challenges use the same formula with today's fixed question set.</p>
          </div>
        </div>
      )}
    </div>
  );
}

function SlidePuzzleBoard({ myProfileId }: { myProfileId?: number }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["/api/slide-puzzle-games/leaderboard"],
    queryFn: () => customFetch<SlidePuzzleLeaderboardEntry[]>("/api/slide-puzzle-games/leaderboard"),
    refetchInterval: 60_000,
  });
  return <div className="space-y-5">
    <Card className="shadow-md border-sky-200/60 dark:border-sky-800/40">
      <CardHeader className="border-b bg-card pb-4"><CardTitle className="flex items-center gap-2 text-lg"><GameCover game="slide-puzzle" className="h-7 w-7 rounded-lg object-cover ring-1 ring-black/5 dark:ring-white/10" /> Slide Puzzle — All Board Sizes</CardTitle></CardHeader>
      <CardContent className="p-0">
        {isLoading ? <div className="space-y-4 p-6">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          : isError ? <div className="p-10 text-center text-sm text-muted-foreground">Slide Puzzle leaderboard could not be loaded. Please try again.</div>
          : !data?.length ? <div className="p-12 text-center text-muted-foreground"><Grid2x2 className="mx-auto mb-3 h-10 w-10 opacity-20" /><p className="font-medium">No completed Slide Puzzles yet.</p><p className="mt-1 text-sm">Solve a board to claim the top spot.</p></div>
          : <div className="divide-y">{data.map((entry) => {
            const isMe = myProfileId !== undefined && entry.profileId === myProfileId;
            return <div key={entry.profileId}>
              <div className={`flex w-full items-center justify-between gap-2 px-3 py-4 text-left transition-colors sm:px-5 ${isMe ? "bg-sky-50/70 hover:bg-sky-50 dark:bg-sky-950/20" : "hover:bg-muted/40"}`}>
                <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-4"><RankNumber rank={entry.rank} /><div className="min-w-0 flex-1"><p title={entry.username} className={`min-w-0 truncate font-semibold ${isMe ? "text-sky-800 dark:text-sky-300" : ""}`}>{entry.username}</p><p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">{(entry as any).xp != null && <LevelBadge xp={(entry as any).xp} size="xs" />}{isMe && <span className="rounded-full bg-sky-600 px-1.5 py-px text-[8px] font-bold uppercase tracking-wider text-white">You</span>}{entry.gamesPlayed} game{entry.gamesPlayed !== 1 ? "s" : ""}</p></div></div>
                <div className="flex shrink-0 items-center gap-2"><div className="text-right"><p className="whitespace-nowrap text-lg font-black tabular-nums text-sky-700 dark:text-sky-300 sm:text-xl">{entry.totalPoints.toLocaleString()}</p><p className="mt-0.5 text-xs text-muted-foreground">pts</p></div></div>
              </div>
            </div>;
          })}</div>}
      </CardContent>
    </Card>
    <SlidePuzzleScoringGuide />
  </div>;
}

function OddImagesScoringGuide() {
  const [open, setOpen] = useState(false);
  const bases = gameBasePoints("odd-image");
  return (
    <div className="overflow-hidden rounded-2xl border border-teal-200/70 dark:border-teal-800/40">
      <button onClick={() => setOpen((value) => !value)} className="flex w-full items-center justify-between bg-card px-5 py-4 text-left transition-colors hover:bg-muted/40">
        <div>
          <p className="text-sm font-semibold">How Odd Images points &amp; XP are calculated</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Grid size, questions, accuracy, and speed all count.</p>
        </div>
        {open ? <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />}
      </button>
      {open && (
        <div className="space-y-4 border-t border-border bg-muted px-5 py-4 text-sm">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {ODD_IMAGE_LEVEL_ORDER.map((level, levelIndex) => {
              const config = ODD_IMAGE_LEVELS[level];
              const par = `${Math.floor(config.parSeconds / 60)}:${String(config.parSeconds % 60).padStart(2, "0")}`;
              return (
                <div key={level} className="rounded-xl border border-border bg-background p-3">
                  <p className="font-bold">{config.label} · {config.gridSize}×{config.gridSize}</p>
                  <p className="mt-1 text-xs text-muted-foreground">Base {bases[levelIndex].toLocaleString()} pts</p>
                  <p className="text-xs text-muted-foreground">Par {par} · {config.questions} questions</p>
                  <p className="text-xs text-muted-foreground">{config.gems} 💎</p>
                </div>
              );
            })}
          </div>
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">XP by difficulty</p>
            <div className="overflow-hidden rounded-xl border border-border text-xs">
              <div className="grid grid-cols-4 bg-muted-foreground/15 px-3 py-2 text-[10px] font-semibold text-muted-foreground"><span>Difficulty</span><span className="text-center">XP</span><span className="text-center">Gems</span><span className="text-center">Grid</span></div>
              {ODD_IMAGE_LEVEL_ORDER.map((level, index) => {
                const config = ODD_IMAGE_LEVELS[level];
                return <div key={level} className={`grid grid-cols-4 px-3 py-2 ${index % 2 === 0 ? "bg-background" : "bg-muted/20"}`}><span className="font-semibold">{config.label}</span><span className="text-center font-semibold text-amber-600">{config.xp} XP</span><span className="text-center font-mono">{config.gems} 💎</span><span className="text-center font-mono">{config.gridSize}×{config.gridSize}</span></div>;
              })}
            </div>
          </div>
          <div className="rounded-lg border border-border bg-background px-4 py-3 text-[11px] text-muted-foreground">
            <p className="font-semibold text-foreground">Score formula</p>
            <p className="mt-1 font-mono leading-relaxed">points = round(Base × (0.60 + 0.40 × accuracy) × (1 + 0.10 × speedBonus + 0.10 × attemptBonus) × penalties)</p>
            <p className="mt-1 leading-relaxed">Accuracy is the share of grids answered correctly and sets efficiency; speed and clean-attempt efficiency each add up to +10%. A completed round normally scores 0.60–1.20× base; an unfinished round earns 25% × accuracy, any positive result has a 10-point floor, and a round with zero correct answers scores 0 points.</p>
          </div>
        </div>
      )}
    </div>
  );
}

type OddImageLeaderboardEntry = { rank: number; profileId: number; username: string; avatar: string | null; xp: number; totalPoints: number; gamesPlayed: number };

function OddImagesBoard({ myProfileId }: { myProfileId?: number }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["/api/odd-image-games/leaderboard"],
    queryFn: () => customFetch<OddImageLeaderboardEntry[]>("/api/odd-image-games/leaderboard"),
    refetchInterval: 60_000,
  });
  return <div className="space-y-5">
    <Card className="shadow-md border-teal-200/60 dark:border-teal-800/40">
      <CardHeader className="border-b bg-card pb-4"><CardTitle className="flex items-center gap-2 text-lg"><GameCover game="odd-images" className="h-7 w-7 rounded-lg object-cover ring-1 ring-black/5 dark:ring-white/10" /> Odd Images — All Levels</CardTitle></CardHeader>
      <CardContent className="p-0">
        {isLoading ? <div className="space-y-4 p-6">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          : isError ? <div className="p-10 text-center text-sm text-muted-foreground">Odd Images leaderboard could not be loaded. Please try again.</div>
          : !data?.length ? <div className="p-12 text-center text-muted-foreground"><Trophy className="mx-auto mb-3 h-10 w-10 opacity-20" /><p className="font-medium">No completed Odd Images games yet.</p><p className="mt-1 text-sm">Find the odd image to claim the top spot.</p></div>
          : <div className="divide-y">{data.map((entry) => {
            const isMe = myProfileId !== undefined && entry.profileId === myProfileId;
            return <div key={entry.profileId} className={isMe ? "bg-teal-50/70 dark:bg-teal-950/20" : ""}>
              <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-4 px-3 py-4 sm:px-5">
                <RankNumber rank={entry.rank} />
                <div className="min-w-0 flex-1"><p title={entry.username} className={`min-w-0 truncate font-semibold ${isMe ? "text-teal-800 dark:text-teal-300" : ""}`}>{entry.username}</p><p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">{(entry as any).xp != null && <LevelBadge xp={(entry as any).xp} size="xs" />}{isMe && <span className="rounded-full bg-teal-600 px-1.5 py-px text-[8px] font-bold uppercase tracking-wider text-white">You</span>}{entry.gamesPlayed} game{entry.gamesPlayed !== 1 ? "s" : ""}</p></div>
                <div className="flex shrink-0 items-center gap-2"><div className="text-right"><p className="whitespace-nowrap text-lg font-black tabular-nums text-teal-700 dark:text-teal-300 sm:text-xl">{entry.totalPoints.toLocaleString()}</p><p className="mt-0.5 text-xs text-muted-foreground">pts</p></div></div>
              </div>
            </div>;
          })}</div>}
      </CardContent>
    </Card>
    <OddImagesScoringGuide />
  </div>;
}

function MemoryOrderScoringGuide() {
  const [open, setOpen] = useState(false);
  const bases = gameBasePoints("memory-order");
  return (
    <div className="overflow-hidden rounded-2xl border border-fuchsia-200/70 dark:border-fuchsia-800/40">
      <button onClick={() => setOpen((value) => !value)} className="flex w-full items-center justify-between bg-card px-5 py-4 text-left transition-colors hover:bg-muted/40">
        <div>
          <p className="text-sm font-semibold">How Memory Order points &amp; XP are calculated</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Sequence length, view time, accuracy, and speed all count.</p>
        </div>
        {open ? <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />}
      </button>
      {open && (
        <div className="space-y-4 border-t border-border bg-muted px-5 py-4 text-sm">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {MEMORY_ORDER_LEVEL_ORDER.map((level, levelIndex) => {
              const config = MEMORY_ORDER_LEVELS[level];
              const par = `${Math.floor(config.parSeconds / 60)}:${String(config.parSeconds % 60).padStart(2, "0")}`;
              return (
                <div key={level} className="rounded-xl border border-border bg-background p-3">
                  <p className="font-bold">{config.label} · {config.sequenceLength} images</p>
                  <p className="mt-1 text-xs text-muted-foreground">Base {bases[levelIndex].toLocaleString()} pts</p>
                  <p className="text-xs text-muted-foreground">Par {par} · {config.questions} rounds</p>
                  <p className="text-xs text-muted-foreground">{config.viewSeconds}s view · {config.gems} 💎</p>
                </div>
              );
            })}
          </div>
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">XP by difficulty</p>
            <div className="overflow-hidden rounded-xl border border-border text-xs">
              <div className="grid grid-cols-4 bg-muted-foreground/15 px-3 py-2 text-[10px] font-semibold text-muted-foreground"><span>Difficulty</span><span className="text-center">XP</span><span className="text-center">Gems</span><span className="text-center">Sequence</span></div>
              {MEMORY_ORDER_LEVEL_ORDER.map((level, index) => {
                const config = MEMORY_ORDER_LEVELS[level];
                return <div key={level} className={`grid grid-cols-4 px-3 py-2 ${index % 2 === 0 ? "bg-background" : "bg-muted/20"}`}><span className="font-semibold">{config.label}</span><span className="text-center font-semibold text-amber-600">{config.xp} XP</span><span className="text-center font-mono">{config.gems} 💎</span><span className="text-center font-mono">{config.sequenceLength} imgs</span></div>;
              })}
            </div>
          </div>
          <div className="rounded-lg border border-border bg-background px-4 py-3 text-[11px] text-muted-foreground">
            <p className="font-semibold text-foreground">Score formula</p>
            <p className="mt-1 font-mono leading-relaxed">points = round(Base × (0.60 + 0.40 × accuracy) × (1 + 0.10 × speedBonus + 0.10 × attemptBonus) × penalties)</p>
            <p className="mt-1 leading-relaxed">Accuracy is the share of sequences recalled in the exact order and sets efficiency; speed and clean-attempt efficiency each add up to +10%. A completed round normally scores 0.60–1.20× base; an unfinished round earns 25% × accuracy, any positive result has a 10-point floor, and a round with zero correct sequences scores 0 points.</p>
          </div>
        </div>
      )}
    </div>
  );
}

type MemoryOrderLeaderboardEntry = { rank: number; profileId: number; username: string; avatar: string | null; xp: number; totalPoints: number; gamesPlayed: number };

function MemoryOrderBoard({ myProfileId }: { myProfileId?: number }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["/api/memory-order-games/leaderboard"],
    queryFn: () => customFetch<MemoryOrderLeaderboardEntry[]>("/api/memory-order-games/leaderboard"),
    refetchInterval: 60_000,
  });
  return <div className="space-y-5">
    <Card className="shadow-md border-fuchsia-200/60 dark:border-fuchsia-800/40">
      <CardHeader className="border-b bg-card pb-4"><CardTitle className="flex items-center gap-2 text-lg"><GameCover game="memory-order" className="h-7 w-7 rounded-lg object-cover ring-1 ring-black/5 dark:ring-white/10" /> Memory Order — All Levels</CardTitle></CardHeader>
      <CardContent className="p-0">
        {isLoading ? <div className="space-y-4 p-6">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          : isError ? <div className="p-10 text-center text-sm text-muted-foreground">Memory Order leaderboard could not be loaded. Please try again.</div>
          : !data?.length ? <div className="p-12 text-center text-muted-foreground"><Trophy className="mx-auto mb-3 h-10 w-10 opacity-20" /><p className="font-medium">No completed Memory Order games yet.</p><p className="mt-1 text-sm">Recall the order to claim the top spot.</p></div>
          : <div className="divide-y">{data.map((entry) => {
            const isMe = myProfileId !== undefined && entry.profileId === myProfileId;
            return <div key={entry.profileId} className={isMe ? "bg-fuchsia-50/70 dark:bg-fuchsia-950/20" : ""}>
              <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-4 px-3 py-4 sm:px-5">
                <RankNumber rank={entry.rank} />
                <div className="min-w-0 flex-1"><p title={entry.username} className={`min-w-0 truncate font-semibold ${isMe ? "text-fuchsia-800 dark:text-fuchsia-300" : ""}`}>{entry.username}</p><p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">{(entry as any).xp != null && <LevelBadge xp={(entry as any).xp} size="xs" />}{isMe && <span className="rounded-full bg-fuchsia-600 px-1.5 py-px text-[8px] font-bold uppercase tracking-wider text-white">You</span>}{entry.gamesPlayed} game{entry.gamesPlayed !== 1 ? "s" : ""}</p></div>
                <div className="flex shrink-0 items-center gap-2"><div className="text-right"><p className="whitespace-nowrap text-lg font-black tabular-nums text-fuchsia-700 dark:text-fuchsia-300 sm:text-xl">{entry.totalPoints.toLocaleString()}</p><p className="mt-0.5 text-xs text-muted-foreground">pts</p></div></div>
              </div>
            </div>;
          })}</div>}
      </CardContent>
    </Card>
    <MemoryOrderScoringGuide />
  </div>;
}


function MahjongScoringGuide() {
  const [open, setOpen] = useState(false);
  const bases = gameBasePoints("mahjong");
  return (
    <div className="overflow-hidden rounded-2xl border border-emerald-200/70 dark:border-emerald-800/40">
      <button onClick={() => setOpen((value) => !value)} className="flex w-full items-center justify-between bg-card px-5 py-4 text-left transition-colors hover:bg-muted/40">
        <div>
          <p className="text-sm font-semibold">How Mahjong points &amp; XP are calculated</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Layout size, clear speed, and hint/undo efficiency all count.</p>
        </div>
        {open ? <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />}
      </button>
      {open && (
        <div className="space-y-4 border-t border-border bg-muted px-5 py-4 text-sm">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {MAHJONG_LEVEL_ORDER.map((level, levelIndex) => {
              const config = MAHJONG_LEVELS[level];
              const par = `${Math.floor(config.parSeconds / 60)}:${String(config.parSeconds % 60).padStart(2, "0")}`;
              return (
                <div key={level} className="rounded-xl border border-border bg-background p-3">
                  <p className="font-bold">{config.label} · {config.mode === "baby" ? "Starter" : "Game Master"}</p>
                  <p className="mt-1 text-xs text-muted-foreground">Base {bases[levelIndex].toLocaleString()} pts</p>
                  <p className="text-xs text-muted-foreground">{config.tileCount} tiles · {config.pairCount} pairs</p>
                  <p className="text-xs text-muted-foreground">Par {par} · {config.hints} hints · {config.gems} 💎</p>
                </div>
              );
            })}
          </div>
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">XP by difficulty</p>
            <div className="overflow-hidden rounded-xl border border-border text-xs">
              <div className="grid grid-cols-4 bg-muted-foreground/15 px-3 py-2 text-[10px] font-semibold text-muted-foreground"><span>Difficulty</span><span className="text-center">XP</span><span className="text-center">Gems</span><span className="text-center">Tiles</span></div>
              {MAHJONG_LEVEL_ORDER.map((level, index) => {
                const config = MAHJONG_LEVELS[level];
                return <div key={level} className={`grid grid-cols-4 px-3 py-2 ${index % 2 === 0 ? "bg-background" : "bg-muted/20"}`}><span className="font-semibold">{config.label}</span><span className="text-center font-semibold text-amber-600">{config.xp} XP</span><span className="text-center font-mono">{config.gems} 💎</span><span className="text-center font-mono">{config.tileCount}</span></div>;
              })}
            </div>
          </div>
          <div className="rounded-lg border border-border bg-background px-4 py-3 text-[11px] text-muted-foreground">
            <p className="font-semibold text-foreground">Score formula</p>
            <p className="mt-1 font-mono leading-relaxed">points = round(Base × (0.60 + 0.40 × efficiency) × (1 + 0.10 × speedBonus + 0.10 × moveBonus) × penalties)</p>
            <p className="mt-1 leading-relaxed">A fully cleared board has efficiency 1; clearing under par and matching with fewer moves each add up to +10%. Hints cost 4% each and undos cost 1% each, with the combined penalty floored at 0.6. Only a fully cleared board is scored; a clear normally lands at 0.60–1.20× base and any positive score has a 10-point floor.</p>
          </div>
        </div>
      )}
    </div>
  );
}

type MahjongLeaderboardEntry = { rank: number; profileId: number; username: string; avatar: string | null; xp: number; totalPoints: number; gamesPlayed: number };

function MahjongBoard({ myProfileId }: { myProfileId?: number }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["/api/mahjong-games/leaderboard"],
    queryFn: () => customFetch<MahjongLeaderboardEntry[]>("/api/mahjong-games/leaderboard"),
    refetchInterval: 60_000,
  });
  return <div className="space-y-5">
    <Card className="shadow-md border-emerald-200/60 dark:border-emerald-800/40">
      <CardHeader className="border-b bg-card pb-4"><CardTitle className="flex items-center gap-2 text-lg"><GameCover game="mahjong" className="h-7 w-7 rounded-lg object-cover ring-1 ring-black/5 dark:ring-white/10" /> Mahjong Solitaire — All Levels</CardTitle></CardHeader>
      <CardContent className="p-0">
        {isLoading ? <div className="space-y-4 p-6">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          : isError ? <div className="p-10 text-center text-sm text-muted-foreground">Mahjong leaderboard could not be loaded. Please try again.</div>
          : !data?.length ? <div className="p-12 text-center text-muted-foreground"><Trophy className="mx-auto mb-3 h-10 w-10 opacity-20" /><p className="font-medium">No cleared Mahjong boards yet.</p><p className="mt-1 text-sm">Match free tile pairs to claim the top spot.</p></div>
          : <div className="divide-y">{data.map((entry) => {
            const isMe = myProfileId !== undefined && entry.profileId === myProfileId;
            return <div key={entry.profileId} className={isMe ? "bg-emerald-50/70 dark:bg-emerald-950/20" : ""}>
              <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-4 px-3 py-4 sm:px-5">
                <RankNumber rank={entry.rank} />
                <div className="min-w-0 flex-1"><p title={entry.username} className={`min-w-0 truncate font-semibold ${isMe ? "text-emerald-800 dark:text-emerald-300" : ""}`}>{entry.username}</p><p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">{(entry as any).xp != null && <LevelBadge xp={(entry as any).xp} size="xs" />}{isMe && <span className="rounded-full bg-emerald-600 px-1.5 py-px text-[8px] font-bold uppercase tracking-wider text-white">You</span>}{entry.gamesPlayed} game{entry.gamesPlayed !== 1 ? "s" : ""}</p></div>
                <div className="flex shrink-0 items-center gap-2"><div className="text-right"><p className="whitespace-nowrap text-lg font-black tabular-nums text-emerald-700 dark:text-emerald-300 sm:text-xl">{entry.totalPoints.toLocaleString()}</p><p className="mt-0.5 text-xs text-muted-foreground">pts</p></div></div>
              </div>
            </div>;
          })}</div>}
      </CardContent>
    </Card>
    <MahjongScoringGuide />
  </div>;
}


function RubiksBoard({ myProfileId }: { myProfileId?: number }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["/api/rubiks-games/leaderboard"],
    queryFn: () => customFetch<RubiksLeaderboardEntry[]>("/api/rubiks-games/leaderboard"),
    refetchInterval: 60_000,
  });
  return <div className="space-y-5">
    <Card className="shadow-md border-rose-200/60 dark:border-rose-800/40">
      <CardHeader className="border-b bg-card pb-4"><CardTitle className="flex items-center gap-2 text-lg"><GameCover game="rubiks" className="h-7 w-7 rounded-lg object-cover ring-1 ring-black/5 dark:ring-white/10" /> Rubik's Cube — All Puzzles</CardTitle></CardHeader>
      <CardContent className="p-0">
        {isLoading ? <div className="space-y-4 p-6">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          : isError ? <div className="p-10 text-center text-sm text-muted-foreground">Rubik's Cube leaderboard could not be loaded. Please try again.</div>
          : !data?.length ? <div className="p-12 text-center text-muted-foreground"><Box className="mx-auto mb-3 h-10 w-10 opacity-20" /><p className="font-medium">No completed puzzles yet.</p><p className="mt-1 text-sm">Solve a cube to claim the top spot.</p></div>
          : <div className="divide-y">{data.map((entry) => {
            const isMe = myProfileId !== undefined && entry.profileId === myProfileId;
            return <div key={entry.profileId} className={isMe ? "bg-rose-50/70 dark:bg-rose-950/20" : ""}>
              <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-4"><RankNumber rank={entry.rank} /><div className="min-w-0 flex-1"><p title={entry.username} className={`truncate font-semibold ${isMe ? "text-rose-800 dark:text-rose-300" : ""}`}>{entry.username}</p><p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">{(entry as any).xp != null && <LevelBadge xp={(entry as any).xp} size="xs" />}{isMe && <span className="rounded-full bg-rose-600 px-1.5 py-px text-[8px] font-bold uppercase tracking-wider text-white">You</span>}{entry.gamesPlayed} solve{entry.gamesPlayed !== 1 ? "s" : ""}</p></div></div>
              <div className="flex shrink-0 items-center gap-2"><div className="text-right"><p className="whitespace-nowrap text-lg font-black tabular-nums text-rose-700 dark:text-rose-300 sm:text-xl">{entry.totalPoints.toLocaleString()}</p><p className="mt-0.5 text-xs text-muted-foreground">pts</p></div></div>
            </div>;
          })}</div>}
      </CardContent>
    </Card>
  </div>;
}

function Game2048ScoringGuide() {
  const [open, setOpen] = useState(false);
  const bases = gameBasePoints("game-2048");
  return (
    <div className="overflow-hidden rounded-2xl border border-orange-200/70 dark:border-orange-800/40">
      <button onClick={() => setOpen((value) => !value)} className="flex w-full items-center justify-between bg-card px-5 py-4 text-left transition-colors hover:bg-muted/40">
        <div>
          <p className="text-sm font-semibold">How 2048 points &amp; XP are calculated</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Biggest tile, speed, and move efficiency all count.</p>
        </div>
        {open ? <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />}
      </button>
      {open && (
        <div className="space-y-4 border-t border-border bg-muted px-5 py-4 text-sm">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[{ level: "Easy · 3×3", mode: "Starter", base: bases[0], par: "10:00", target: 256, gems: 1 }, { level: "Medium · 4×4", mode: "Starter", base: bases[1], par: "25:00", target: 512, gems: 2 }, { level: "Hard · 5×5", mode: "Game Master", base: bases[2], par: "45:00", target: 1024, gems: 3 }, { level: "Expert · 6×6", mode: "Game Master", base: bases[3], par: "75:00", target: 2048, gems: 5 }].map((item) => (
              <div key={item.level} className="rounded-xl border border-border bg-background p-3">
                <p className="font-bold">{item.level}</p>
                <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{item.mode} mode</p>
                <p className="mt-1 text-xs text-muted-foreground">Base {item.base.toLocaleString()} pts</p>
                <p className="text-xs text-muted-foreground">Par {item.par} · target {item.target}</p>
                <p className="text-xs text-muted-foreground">{item.gems} 💎</p>
              </div>
            ))}
          </div>
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">XP &amp; gems by level</p>
            <div className="overflow-hidden rounded-xl border border-border text-xs">
              <div className="grid grid-cols-4 bg-muted-foreground/15 px-3 py-2 text-[10px] font-semibold text-muted-foreground"><span>Level</span><span className="text-center">XP</span><span className="text-center">Gems</span><span className="text-center">Target tile</span></div>
              {Object.values(GAME_2048_LEVELS).map((level, index) => (
                <div key={level.id} className={`grid grid-cols-4 px-3 py-2 ${index % 2 === 0 ? "bg-background" : "bg-muted/20"}`}>
                  <span className="font-semibold">{level.label} · {level.size}×{level.size}</span>
                  <span className="text-center font-semibold text-amber-600">{level.xp} XP</span>
                  <span className="text-center font-mono">{level.gems} 💎</span>
                  <span className="text-center font-mono">{level.targetTile}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-lg border border-border bg-background px-4 py-3 text-[11px] text-muted-foreground">
            <p className="font-semibold text-foreground">Score formula</p>
            <p className="mt-1 font-mono leading-relaxed">points = round(Base × (0.60 + 0.40 × tileRatio) × (1 + 0.10 × speedBonus + 0.10 × moveBonus) × penalties)</p>
            <p className="mt-1 leading-relaxed">Efficiency is the ratio of the highest tile you reach to the level&apos;s target tile, so reaching the target gives efficiency 1; the old separate tile multiplier is folded into this curve. Speed and par-move efficiency each add up to +10%. A target run normally scores 0.60–1.20× base; a run that ends early earns 25% × tile-ratio progress, any positive result has a 10-point floor, and no merged progress scores 0. Daily challenges use the same formula with today&apos;s shared tile sequence.</p>
          </div>
        </div>
      )}
    </div>
  );
}

type Game2048LeaderboardEntry = { rank: number; profileId: number; username: string; avatar: string | null; xp: number; totalPoints: number; gamesPlayed: number };

function Game2048Board({ myProfileId }: { myProfileId?: number }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["/api/game-2048-games/leaderboard"],
    queryFn: () => customFetch<Game2048LeaderboardEntry[]>("/api/game-2048-games/leaderboard"),
    refetchInterval: 60_000,
  });
  return <div className="space-y-5">
    <Card className="shadow-md border-orange-200/60 dark:border-orange-800/40">
      <CardHeader className="border-b bg-card pb-4"><CardTitle className="flex items-center gap-2 text-lg"><GameCover game="game-2048" className="h-7 w-7 rounded-lg object-cover ring-1 ring-black/5 dark:ring-white/10" /> 2048 — All Board Sizes</CardTitle></CardHeader>
      <CardContent className="p-0">
        {isLoading ? <div className="space-y-4 p-6">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          : isError ? <div className="p-10 text-center text-sm text-muted-foreground">2048 leaderboard could not be loaded. Please try again.</div>
          : !data?.length ? <div className="p-12 text-center text-muted-foreground"><Grid2x2 className="mx-auto mb-3 h-10 w-10 opacity-20" /><p className="font-medium">No completed 2048 games yet.</p><p className="mt-1 text-sm">Merge tiles to claim the top spot.</p></div>
          : <div className="divide-y">{data.map((entry) => {
            const isMe = myProfileId !== undefined && entry.profileId === myProfileId;
            return <div key={entry.profileId} className={isMe ? "bg-orange-50/70 dark:bg-orange-950/20" : ""}>
              <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-4 px-3 py-4 sm:px-5">
                <RankNumber rank={entry.rank} />
                <div className="min-w-0 flex-1"><p title={entry.username} className={`min-w-0 truncate font-semibold ${isMe ? "text-orange-800 dark:text-orange-300" : ""}`}>{entry.username}</p><p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">{(entry as any).xp != null && <LevelBadge xp={(entry as any).xp} size="xs" />}{isMe && <span className="rounded-full bg-orange-600 px-1.5 py-px text-[8px] font-bold uppercase tracking-wider text-white">You</span>}{entry.gamesPlayed} game{entry.gamesPlayed !== 1 ? "s" : ""}</p></div>
                <div className="flex shrink-0 items-center gap-2"><div className="text-right"><p className="whitespace-nowrap text-lg font-black tabular-nums text-orange-700 dark:text-orange-300 sm:text-xl">{entry.totalPoints.toLocaleString()}</p><p className="mt-0.5 text-xs text-muted-foreground">pts</p></div></div>
              </div>
            </div>;
          })}</div>}
      </CardContent>
    </Card>
    <Game2048ScoringGuide />
  </div>;
}

function JumbleScoringGuide() {
  const [open, setOpen] = useState(false);
  return (
    <div className="overflow-hidden rounded-2xl border border-cyan-200/70 dark:border-cyan-800/40">
      <button onClick={() => setOpen((value) => !value)} className="flex w-full items-center justify-between bg-card px-5 py-4 text-left transition-colors hover:bg-muted/40">
        <div>
          <p className="text-sm font-semibold">How Jumble Words points &amp; XP are calculated</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Accuracy, speed, and word difficulty all count.</p>
        </div>
        {open ? <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />}
      </button>
      {open && (
        <div className="space-y-4 border-t border-border bg-muted px-5 py-4 text-sm">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[{ level: "Easy", mode: "Starter", words: 5, par: "3:00", gems: 1 }, { level: "Medium", mode: "Starter", words: 8, par: "5:00", gems: 2 }, { level: "Hard", mode: "Game Master", words: 10, par: "7:00", gems: 3 }, { level: "Expert", mode: "Game Master", words: 12, par: "10:00", gems: 5 }].map((item) => (
              <div key={item.level} className="rounded-xl border border-border bg-background p-3">
                <p className="font-bold">{item.level}</p>
                <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{item.mode} mode</p>
                <p className="mt-1 text-xs text-muted-foreground">{item.words} words per round</p>
                <p className="text-xs text-muted-foreground">Par {item.par}</p>
                <p className="text-xs text-muted-foreground">{item.gems} 💎</p>
              </div>
            ))}
          </div>
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">XP &amp; gems by level</p>
            <div className="overflow-hidden rounded-xl border border-border text-xs">
              <div className="grid grid-cols-4 bg-muted-foreground/15 px-3 py-2 text-[10px] font-semibold text-muted-foreground"><span>Level</span><span className="text-center">XP</span><span className="text-center">Gems</span><span className="text-center">Words</span></div>
              {Object.values(JUMBLE_LEVELS).map((level, index) => (
                <div key={level.id} className={`grid grid-cols-4 px-3 py-2 ${index % 2 === 0 ? "bg-background" : "bg-muted/20"}`}>
                  <span className="font-semibold">{level.label}</span>
                  <span className="text-center font-semibold text-amber-600">{level.xp} XP</span>
                  <span className="text-center font-mono">{level.gems} 💎</span>
                  <span className="text-center font-mono">{level.questions}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-lg border border-border bg-background px-4 py-3 text-[11px] text-muted-foreground">
            <p className="font-semibold text-foreground">Score formula</p>
            <p className="mt-1 font-mono leading-relaxed">points = round(Base × (0.60 + 0.40 × accuracy) × (1 + 0.10 × speedBonus + 0.10 × attemptBonus) × penalties)</p>
            <p className="mt-1 leading-relaxed">Accuracy is the share of words solved and sets efficiency; speed and clean-attempt efficiency each add up to +10%, with fewer wrong attempts improving the attempt bonus. A completed round normally scores 0.60–1.20× base; an unfinished round earns 25% × accuracy, any positive result has a 10-point floor, and zero solved words scores 0. Daily challenges use the same formula with today&apos;s shared word set.</p>
          </div>
        </div>
      )}
    </div>
  );
}

type JumbleLeaderboardEntry = { rank: number; profileId: number; username: string; avatar: string | null; xp: number; totalPoints: number; gamesPlayed: number };

function JumbleBoard({ myProfileId }: { myProfileId?: number }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["/api/jumble-games/leaderboard"],
    queryFn: () => customFetch<JumbleLeaderboardEntry[]>("/api/jumble-games/leaderboard"),
    refetchInterval: 60_000,
  });
  return <div className="space-y-5">
    <Card className="shadow-md border-cyan-200/60 dark:border-cyan-800/40">
      <CardHeader className="border-b bg-card pb-4"><CardTitle className="flex items-center gap-2 text-lg"><GameCover game="jumble" className="h-7 w-7 rounded-lg object-cover ring-1 ring-black/5 dark:ring-white/10" /> Jumble Words — All Levels</CardTitle></CardHeader>
      <CardContent className="p-0">
        {isLoading ? <div className="space-y-4 p-6">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          : isError ? <div className="p-10 text-center text-sm text-muted-foreground">Jumble Words leaderboard could not be loaded. Please try again.</div>
          : !data?.length ? <div className="p-12 text-center text-muted-foreground"><LayoutGrid className="mx-auto mb-3 h-10 w-10 opacity-20" /><p className="font-medium">No completed Jumble rounds yet.</p><p className="mt-1 text-sm">Unscramble words to claim the top spot.</p></div>
          : <div className="divide-y">{data.map((entry) => {
            const isMe = myProfileId !== undefined && entry.profileId === myProfileId;
            return <div key={entry.profileId} className={isMe ? "bg-cyan-50/70 dark:bg-cyan-950/20" : ""}>
              <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-4 px-3 py-4 sm:px-5">
                <RankNumber rank={entry.rank} />
                <div className="min-w-0 flex-1"><p title={entry.username} className={`min-w-0 truncate font-semibold ${isMe ? "text-cyan-800 dark:text-cyan-300" : ""}`}>{entry.username}</p><p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">{(entry as any).xp != null && <LevelBadge xp={(entry as any).xp} size="xs" />}{isMe && <span className="rounded-full bg-cyan-600 px-1.5 py-px text-[8px] font-bold uppercase tracking-wider text-white">You</span>}{entry.gamesPlayed} game{entry.gamesPlayed !== 1 ? "s" : ""}</p></div>
                <div className="flex shrink-0 items-center gap-2"><div className="text-right"><p className="whitespace-nowrap text-lg font-black tabular-nums text-cyan-700 dark:text-cyan-300 sm:text-xl">{entry.totalPoints.toLocaleString()}</p><p className="mt-0.5 text-xs text-muted-foreground">pts</p></div></div>
              </div>
            </div>;
          })}</div>}
      </CardContent>
    </Card>
    <JumbleScoringGuide />
  </div>;
}

function SnakeScoringGuide() {
  const [open, setOpen] = useState(false);
  return (
    <div className="overflow-hidden rounded-2xl border border-green-200/70 dark:border-green-800/40">
      <button onClick={() => setOpen((value) => !value)} className="flex w-full items-center justify-between bg-card px-5 py-4 text-left transition-colors hover:bg-muted/40">
        <div>
          <p className="text-sm font-semibold">How Snake points &amp; XP are calculated</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Apples eaten, speed, and move efficiency all count.</p>
        </div>
        {open ? <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />}
      </button>
      {open && (
        <div className="space-y-4 border-t border-border bg-muted px-5 py-4 text-sm">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[{ level: "Easy", mode: "Starter", grid: "12×12", foods: 8, par: "3:00", gems: 1 }, { level: "Medium", mode: "Starter", grid: "14×14", foods: 12, par: "5:00", gems: 2 }, { level: "Hard", mode: "Game Master", grid: "16×16", foods: 16, par: "7:00", gems: 3 }, { level: "Expert", mode: "Game Master", grid: "18×18", foods: 20, par: "10:00", gems: 5 }].map((item) => (
              <div key={item.level} className="rounded-xl border border-border bg-background p-3">
                <p className="font-bold">{item.level}</p>
                <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{item.mode} mode</p>
                <p className="mt-1 text-xs text-muted-foreground">{item.grid} grid · endless apples</p>
                <p className="text-xs text-muted-foreground">Par {item.par}</p>
                <p className="text-xs text-muted-foreground">{item.gems} 💎</p>
              </div>
            ))}
          </div>
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">XP &amp; gems by level</p>
            <div className="overflow-hidden rounded-xl border border-border text-xs">
              <div className="grid grid-cols-4 bg-muted-foreground/15 px-3 py-2 text-[10px] font-semibold text-muted-foreground"><span>Level</span><span className="text-center">XP</span><span className="text-center">Gems</span><span className="text-center">Goal</span></div>
              {Object.values(SNAKE_LEVELS).map((level, index) => (
                <div key={level.id} className={`grid grid-cols-4 px-3 py-2 ${index % 2 === 0 ? "bg-background" : "bg-muted/20"}`}>
                  <span className="font-semibold">{level.label} · {level.gridSize}×{level.gridSize}</span>
                  <span className="text-center font-semibold text-amber-600">{level.xp} XP</span>
                  <span className="text-center font-mono">{level.gems} 💎</span>
                  <span className="text-center font-mono">{level.foods}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-lg border border-border bg-background px-4 py-3 text-[11px] text-muted-foreground">
            <p className="font-semibold text-foreground">Score formula</p>
            <p className="mt-1 font-mono leading-relaxed">points = round(Base × (0.60 + 0.40 × foodRatio) × (1 + 0.10 × speedBonus + 0.10 × moveBonus) × penalties)</p>
            <p className="mt-1 leading-relaxed">Runs are endless — the round ends only when you crash. Efficiency is the share of the level&apos;s food goal eaten, so reaching the goal gives efficiency 1; the old separate food multiplier is folded into this curve. Speed and move efficiency (fewer wasted moves) each add up to +10%. A run normally scores 0.60–1.20× base at the goal; a crashed run earns 25% × food-goal progress, any positive result has a 10-point floor, and no food eaten scores 0. Daily challenges use the same formula with today&apos;s shared board seed.</p>
          </div>
        </div>
      )}
    </div>
  );
}

type SnakeLeaderboardEntry = { rank: number; profileId: number; username: string; avatar: string | null; xp: number; totalPoints: number; gamesPlayed: number };

function SnakeBoard({ myProfileId }: { myProfileId?: number }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["/api/snake-games/leaderboard"],
    queryFn: () => customFetch<SnakeLeaderboardEntry[]>("/api/snake-games/leaderboard"),
    refetchInterval: 60_000,
  });
  return <div className="space-y-5">
    <Card className="shadow-md border-green-200/60 dark:border-green-800/40">
      <CardHeader className="border-b bg-card pb-4"><CardTitle className="flex items-center gap-2 text-lg"><GameCover game="snake" className="h-7 w-7 rounded-lg object-cover ring-1 ring-black/5 dark:ring-white/10" /> Snake — All Levels</CardTitle></CardHeader>
      <CardContent className="p-0">
        {isLoading ? <div className="space-y-4 p-6">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          : isError ? <div className="p-10 text-center text-sm text-muted-foreground">Snake leaderboard could not be loaded. Please try again.</div>
          : !data?.length ? <div className="p-12 text-center text-muted-foreground"><LayoutGrid className="mx-auto mb-3 h-10 w-10 opacity-20" /><p className="font-medium">No completed Snake runs yet.</p><p className="mt-1 text-sm">Eat apples to claim the top spot.</p></div>
          : <div className="divide-y">{data.map((entry) => {
            const isMe = myProfileId !== undefined && entry.profileId === myProfileId;
            return <div key={entry.profileId} className={isMe ? "bg-green-50/70 dark:bg-green-950/20" : ""}>
              <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-4 px-3 py-4 sm:px-5">
                <RankNumber rank={entry.rank} />
                <div className="min-w-0 flex-1"><p title={entry.username} className={`min-w-0 truncate font-semibold ${isMe ? "text-green-800 dark:text-green-300" : ""}`}>{entry.username}</p><p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">{(entry as any).xp != null && <LevelBadge xp={(entry as any).xp} size="xs" />}{isMe && <span className="rounded-full bg-green-600 px-1.5 py-px text-[8px] font-bold uppercase tracking-wider text-white">You</span>}{entry.gamesPlayed} game{entry.gamesPlayed !== 1 ? "s" : ""}</p></div>
                <div className="flex shrink-0 items-center gap-2"><div className="text-right"><p className="whitespace-nowrap text-lg font-black tabular-nums text-green-700 dark:text-green-300 sm:text-xl">{entry.totalPoints.toLocaleString()}</p><p className="mt-0.5 text-xs text-muted-foreground">pts</p></div></div>
              </div>
            </div>;
          })}</div>}
      </CardContent>
    </Card>
    <SnakeScoringGuide />
  </div>;
}

function PipeConnectScoringGuide() {
  const [open, setOpen] = useState(false);
  return (
    <div className="overflow-hidden rounded-2xl border border-sky-200/70 dark:border-sky-800/40">
      <button onClick={() => setOpen((value) => !value)} className="flex w-full items-center justify-between bg-card px-5 py-4 text-left transition-colors hover:bg-muted/40">
        <div>
          <p className="text-sm font-semibold">How Pipe Connect points &amp; XP are calculated</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Solve speed and rotation efficiency both count.</p>
        </div>
        {open ? <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />}
      </button>
      {open && (
        <div className="space-y-4 border-t border-border bg-muted px-5 py-4 text-sm">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[{ level: "Easy", mode: "Starter", grid: "4×4", par: "1:30", gems: 1 }, { level: "Medium", mode: "Starter", grid: "5×5", par: "3:00", gems: 2 }, { level: "Hard", mode: "Game Master", grid: "6×6", par: "6:00", gems: 3 }, { level: "Expert", mode: "Game Master", grid: "7×7", par: "10:00", gems: 5 }].map((item) => (
              <div key={item.level} className="rounded-xl border border-border bg-background p-3">
                <p className="font-bold">{item.level}</p>
                <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{item.mode} mode</p>
                <p className="mt-1 text-xs text-muted-foreground">{item.grid} board</p>
                <p className="text-xs text-muted-foreground">Par {item.par}</p>
                <p className="text-xs text-muted-foreground">{item.gems} 💎</p>
              </div>
            ))}
          </div>
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">XP &amp; gems by level</p>
            <div className="overflow-hidden rounded-xl border border-border text-xs">
              <div className="grid grid-cols-4 bg-muted-foreground/15 px-3 py-2 text-[10px] font-semibold text-muted-foreground"><span>Level</span><span className="text-center">XP</span><span className="text-center">Gems</span><span className="text-center">Par</span></div>
              {Object.values(PIPE_CONNECT_LEVELS).map((level, index) => (
                <div key={level.id} className={`grid grid-cols-4 px-3 py-2 ${index % 2 === 0 ? "bg-background" : "bg-muted/20"}`}>
                  <span className="font-semibold">{level.label} · {level.size}×{level.size} · {level.pairs} flow{level.pairs > 1 ? "s" : ""}</span>
                  <span className="text-center font-semibold text-amber-600">{level.xp} XP</span>
                  <span className="text-center font-mono">{level.gems} 💎</span>
                  <span className="text-center font-mono">{Math.floor(level.parSeconds / 60)}:{String(level.parSeconds % 60).padStart(2, "0")}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-lg border border-border bg-background px-4 py-3 text-[11px] text-muted-foreground">
            <p className="font-semibold text-foreground">Score formula</p>
            <p className="mt-1 font-mono leading-relaxed">points = round(Base × (0.60 + 0.40 × efficiency) × (1 + 0.10 × speedBonus + 0.10 × moveBonus) × penalties)</p>
            <p className="mt-1 leading-relaxed">A board only counts once every colored flow reaches its outlet, giving efficiency 1. Finishing under par and solving near the par move count each add up to +10%; par moves are calibrated at about 1.5 rotations per tile. A completed board normally scores 0.60–1.20× base; an incomplete board earns 25% × flow progress, any positive result has a 10-point floor, and zero progress scores 0. Daily challenges use the same formula with today&apos;s shared pipeline seed.</p>
          </div>
        </div>
      )}
    </div>
  );
}

type PipeConnectLeaderboardEntry = { rank: number; profileId: number; username: string; avatar: string | null; xp: number; totalPoints: number; gamesPlayed: number };

function PipeConnectBoard({ myProfileId }: { myProfileId?: number }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["/api/pipe-connect-games/leaderboard"],
    queryFn: () => customFetch<PipeConnectLeaderboardEntry[]>("/api/pipe-connect-games/leaderboard"),
    refetchInterval: 60_000,
  });
  return <div className="space-y-5">
    <Card className="shadow-md border-sky-200/60 dark:border-sky-800/40">
      <CardHeader className="border-b bg-card pb-4"><CardTitle className="flex items-center gap-2 text-lg"><GameCover game="pipe-connect" className="h-7 w-7 rounded-lg object-cover ring-1 ring-black/5 dark:ring-white/10" /> Pipe Connect — All Levels</CardTitle></CardHeader>
      <CardContent className="p-0">
        {isLoading ? <div className="space-y-4 p-6">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          : isError ? <div className="p-10 text-center text-sm text-muted-foreground">Pipe Connect leaderboard could not be loaded. Please try again.</div>
          : !data?.length ? <div className="p-12 text-center text-muted-foreground"><LayoutGrid className="mx-auto mb-3 h-10 w-10 opacity-20" /><p className="font-medium">No completed Pipe Connect boards yet.</p><p className="mt-1 text-sm">Connect the pipes to claim the top spot.</p></div>
          : <div className="divide-y">{data.map((entry) => {
            const isMe = myProfileId !== undefined && entry.profileId === myProfileId;
            return <div key={entry.profileId} className={isMe ? "bg-sky-50/70 dark:bg-sky-950/20" : ""}>
              <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-4 px-3 py-4 sm:px-5">
                <RankNumber rank={entry.rank} />
                <div className="min-w-0 flex-1"><p title={entry.username} className={`min-w-0 truncate font-semibold ${isMe ? "text-sky-800 dark:text-sky-300" : ""}`}>{entry.username}</p><p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">{(entry as any).xp != null && <LevelBadge xp={(entry as any).xp} size="xs" />}{isMe && <span className="rounded-full bg-sky-600 px-1.5 py-px text-[8px] font-bold uppercase tracking-wider text-white">You</span>}{entry.gamesPlayed} game{entry.gamesPlayed !== 1 ? "s" : ""}</p></div>
                <div className="flex shrink-0 items-center gap-2"><div className="text-right"><p className="whitespace-nowrap text-lg font-black tabular-nums text-sky-700 dark:text-sky-300 sm:text-xl">{entry.totalPoints.toLocaleString()}</p><p className="mt-0.5 text-xs text-muted-foreground">pts</p></div></div>
              </div>
            </div>;
          })}</div>}
      </CardContent>
    </Card>
    <PipeConnectScoringGuide />
  </div>;
}

type BallRollLeaderboardEntry = { rank: number; profileId: number; username: string; avatar: string | null; xp: number; totalPoints: number; gamesPlayed: number };

function BallRollBoard({ myProfileId }: { myProfileId?: number }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["/api/ball-roll-games/leaderboard"],
    queryFn: () => customFetch<BallRollLeaderboardEntry[]>("/api/ball-roll-games/leaderboard"),
    refetchInterval: 60_000,
  });
  return <div className="space-y-5">
    <Card className="shadow-md border-emerald-200/60 dark:border-emerald-800/40">
      <CardHeader className="border-b bg-card pb-4"><CardTitle className="flex items-center gap-2 text-lg"><GameCover game="ball-roll" className="h-7 w-7 rounded-lg object-cover ring-1 ring-black/5 dark:ring-white/10" /> Ball Roll — All Levels</CardTitle></CardHeader>
      <CardContent className="p-0">
        {isLoading ? <div className="space-y-4 p-6">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          : isError ? <div className="p-10 text-center text-sm text-muted-foreground">Ball Roll leaderboard could not be loaded. Please try again.</div>
          : !data?.length ? <div className="p-12 text-center text-muted-foreground"><LayoutGrid className="mx-auto mb-3 h-10 w-10 opacity-20" /><p className="font-medium">No completed Ball Roll puzzles yet.</p><p className="mt-1 text-sm">Connect the pipes and guide the ball to the goal to claim the top spot.</p></div>
          : <div className="divide-y">{data.map((entry) => {
            const isMe = myProfileId !== undefined && entry.profileId === myProfileId;
            return <div key={entry.profileId} className={isMe ? "bg-emerald-50/70 dark:bg-emerald-950/20" : ""}>
              <div className="flex min-w-0 flex-1 items-center gap-2 px-3 py-4 sm:gap-4 sm:px-5">
                <RankNumber rank={entry.rank} />
                <div className="min-w-0 flex-1"><p title={entry.username} className={`min-w-0 truncate font-semibold ${isMe ? "text-emerald-800 dark:text-emerald-300" : ""}`}>{entry.username}</p><p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground"><LevelBadge xp={entry.xp} size="xs" />{isMe && <span className="rounded-full bg-emerald-600 px-1.5 py-px text-[8px] font-bold uppercase tracking-wider text-white">You</span>}{entry.gamesPlayed} game{entry.gamesPlayed !== 1 ? "s" : ""}</p></div>
                <div className="shrink-0 text-right"><p className="whitespace-nowrap text-lg font-black tabular-nums text-emerald-700 dark:text-emerald-300 sm:text-xl">{entry.totalPoints.toLocaleString()}</p><p className="mt-0.5 text-xs text-muted-foreground">pts</p></div>
              </div>
            </div>;
          })}</div>}
      </CardContent>
    </Card>
    <BallRollScoringGuide />
  </div>;
}

function BallRollScoringGuide() {
  const [open, setOpen] = useState(false);
  return <div className="overflow-hidden rounded-2xl border border-emerald-200/70 dark:border-emerald-800/40">
    <button onClick={() => setOpen((value) => !value)} className="flex w-full items-center justify-between bg-card px-5 py-4 text-left transition-colors hover:bg-muted/40">
      <div><p className="text-sm font-semibold">How Ball Roll points &amp; XP are calculated</p><p className="mt-0.5 text-xs text-muted-foreground">Board size, completion time, and rotation efficiency count.</p></div>
      {open ? <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />}
    </button>
    {open && <div className="space-y-3 border-t border-border bg-muted px-5 py-4 text-sm">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{Object.values(BALL_ROLL_LEVELS).map((level, levelIndex) => <div key={level.difficulty} className="rounded-xl border border-border bg-background p-3"><p className="font-bold">{level.label}</p><p className="mt-1 text-xs text-muted-foreground">{level.cols}×{level.rows} maze</p><p className="text-xs text-muted-foreground">{gameBasePoints("ball-roll")[levelIndex].toLocaleString()} base · {level.xp} XP · {level.gems} 💎</p></div>)}</div>
      <div className="rounded-lg border border-border bg-background px-4 py-3 text-[11px] text-muted-foreground"><p className="font-semibold text-foreground">Score formula</p><p className="mt-1 font-mono">points = round(Base × (0.60 + 0.40 × efficiency) × (1 + 0.10 × speedBonus + 0.10 × moveBonus) × penalties)</p><p className="mt-1">Connect the top source to the bottom destination to score. A completed path has efficiency 1; faster solves and fewer rotations each add up to +10%. A win normally scores 0.60–1.20× base; an incomplete board earns 25% × path progress, any positive result has a 10-point floor, and zero progress scores 0.</p></div>
    </div>}
  </div>;
}

type MazeLeaderboardEntry = { rank: number; profileId: number; username: string; avatar: string | null; xp: number; totalPoints: number; gamesPlayed: number };

function MazeBoard({ myProfileId }: { myProfileId?: number }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["/api/maze-games/leaderboard"],
    queryFn: () => customFetch<MazeLeaderboardEntry[]>("/api/maze-games/leaderboard"),
    refetchInterval: 60_000,
  });
  return <div className="space-y-5">
    <Card className="shadow-md border-teal-200/60 dark:border-teal-800/40">
      <CardHeader className="border-b bg-card pb-4"><CardTitle className="flex items-center gap-2 text-lg"><GameCover game="maze" className="h-7 w-7 rounded-lg object-cover ring-1 ring-black/5 dark:ring-white/10" /> Maze — All Levels</CardTitle></CardHeader>
      <CardContent className="p-0">
        {isLoading ? <div className="space-y-4 p-6">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          : isError ? <div className="p-10 text-center text-sm text-muted-foreground">Maze leaderboard could not be loaded. Please try again.</div>
          : !data?.length ? <div className="p-12 text-center text-muted-foreground"><LayoutGrid className="mx-auto mb-3 h-10 w-10 opacity-20" /><p className="font-medium">No completed mazes yet.</p><p className="mt-1 text-sm">Find your way from start to exit to claim the top spot.</p></div>
          : <div className="divide-y">{data.map((entry) => {
            const isMe = myProfileId !== undefined && entry.profileId === myProfileId;
            return <div key={entry.profileId} className={isMe ? "bg-teal-50/70 dark:bg-teal-950/20" : ""}>
              <div className="flex min-w-0 flex-1 items-center gap-2 px-3 py-4 sm:gap-4 sm:px-5">
                <RankNumber rank={entry.rank} />
                <div className="min-w-0 flex-1"><p title={entry.username} className={`min-w-0 truncate font-semibold ${isMe ? "text-teal-800 dark:text-teal-300" : ""}`}>{entry.username}</p><p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground"><LevelBadge xp={entry.xp} size="xs" />{isMe && <span className="rounded-full bg-teal-600 px-1.5 py-px text-[8px] font-bold uppercase tracking-wider text-white">You</span>}{entry.gamesPlayed} game{entry.gamesPlayed !== 1 ? "s" : ""}</p></div>
                <div className="shrink-0 text-right"><p className="whitespace-nowrap text-lg font-black tabular-nums text-teal-700 dark:text-teal-300 sm:text-xl">{entry.totalPoints.toLocaleString()}</p><p className="mt-0.5 text-xs text-muted-foreground">pts</p></div>
              </div>
            </div>;
          })}</div>}
      </CardContent>
    </Card>
    <MazeScoringGuide />
  </div>;
}

function MazeScoringGuide() {
  const [open, setOpen] = useState(false);
  return <div className="overflow-hidden rounded-2xl border border-teal-200/70 dark:border-teal-800/40">
    <button onClick={() => setOpen((value) => !value)} className="flex w-full items-center justify-between bg-card px-5 py-4 text-left transition-colors hover:bg-muted/40">
      <div><p className="text-sm font-semibold">How Maze points &amp; XP are calculated</p><p className="mt-0.5 text-xs text-muted-foreground">Maze size, completion time, and move efficiency count.</p></div>
      {open ? <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />}
    </button>
    {open && <div className="space-y-3 border-t border-border bg-muted px-5 py-4 text-sm">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{Object.values(MAZE_LEVELS).map((level, levelIndex) => <div key={level.difficulty} className="rounded-xl border border-border bg-background p-3"><p className="font-bold">{level.label}</p><p className="mt-1 text-xs text-muted-foreground">{level.size}×{level.size} maze</p><p className="text-xs text-muted-foreground">{gameBasePoints("maze")[levelIndex].toLocaleString()} base · {level.xp} XP · {level.gems} 💎</p></div>)}</div>
      <div className="rounded-lg border border-border bg-background px-4 py-3 text-[11px] text-muted-foreground"><p className="font-semibold text-foreground">Score formula</p><p className="mt-1 font-mono">points = round(Base × (0.60 + 0.40 × efficiency) × (1 + 0.10 × speedBonus + 0.10 × moveBonus) × penalties)</p><p className="mt-1">Reach the exit to score. A completed maze has efficiency 1; faster solves and fewer moves each add up to +10%. A win normally scores 0.60–1.20× base; an incomplete maze earns 25% × exploration progress, any positive result has a 10-point floor, and zero progress scores 0.</p></div>
    </div>}
  </div>;
}

function BoxPushScoringGuide() {
  const [open, setOpen] = useState(false);
  return (
    <div className="overflow-hidden rounded-2xl border border-lime-200/70 dark:border-lime-800/40">
      <button onClick={() => setOpen((value) => !value)} className="flex w-full items-center justify-between bg-card px-5 py-4 text-left transition-colors hover:bg-muted/40">
        <div>
          <p className="text-sm font-semibold">How Box Push points &amp; XP are calculated</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Solve speed and move efficiency both count.</p>
        </div>
        {open ? <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />}
      </button>
      {open && (
        <div className="space-y-4 border-t border-border bg-muted px-5 py-4 text-sm">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[{ level: "Easy", mode: "Starter", grid: "8×8", par: "2:00", gems: 1 }, { level: "Medium", mode: "Starter", grid: "9×9", par: "4:00", gems: 2 }, { level: "Hard", mode: "Game Master", grid: "10×10", par: "7:00", gems: 3 }, { level: "Expert", mode: "Game Master", grid: "11×11", par: "10:00", gems: 5 }].map((item) => (
              <div key={item.level} className="rounded-xl border border-border bg-background p-3">
                <p className="font-bold">{item.level}</p>
                <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{item.mode} mode</p>
                <p className="mt-1 text-xs text-muted-foreground">{item.grid} board</p>
                <p className="text-xs text-muted-foreground">Par {item.par}</p>
                <p className="text-xs text-muted-foreground">{item.gems} 💎</p>
              </div>
            ))}
          </div>
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">XP &amp; gems by level</p>
            <div className="overflow-hidden rounded-xl border border-border text-xs">
              <div className="grid grid-cols-4 bg-muted-foreground/15 px-3 py-2 text-[10px] font-semibold text-muted-foreground"><span>Level</span><span className="text-center">XP</span><span className="text-center">Gems</span><span className="text-center">Par</span></div>
              {Object.values(BOX_PUSH_LEVELS).map((level, index) => (
                <div key={level.id} className={`grid grid-cols-4 px-3 py-2 ${index % 2 === 0 ? "bg-background" : "bg-muted/20"}`}>
                  <span className="font-semibold">{level.label} · {level.width}×{level.height}</span>
                  <span className="text-center font-semibold text-amber-600">{level.xp} XP</span>
                  <span className="text-center font-mono">{level.gems} 💎</span>
                  <span className="text-center font-mono">{Math.floor(level.parSeconds / 60)}:{String(level.parSeconds % 60).padStart(2, "0")}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-lg border border-border bg-background px-4 py-3 text-[11px] text-muted-foreground">
            <p className="font-semibold text-foreground">Score formula</p>
            <p className="mt-1 font-mono leading-relaxed">points = round(Base × (0.60 + 0.40 × efficiency) × (1 + 0.10 × speedBonus + 0.10 × moveBonus) × penalties)</p>
            <p className="mt-1 leading-relaxed">A board only counts once every box is on its target, giving efficiency 1. Finishing under par and solving near the par move count each add up to +10%; par moves scale with warehouse size and box count. A completed board normally scores 0.60–1.20× base; an incomplete board earns 25% × box-placement progress, any positive result has a 10-point floor, and zero progress scores 0. Daily challenges use the same formula with today&apos;s shared warehouse puzzle.</p>
          </div>
        </div>
      )}
    </div>
  );
}

type BoxPushLeaderboardEntry = { rank: number; profileId: number; username: string; avatar: string | null; xp: number; totalPoints: number; gamesPlayed: number };

function BoxPushBoard({ myProfileId }: { myProfileId?: number }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["/api/box-push-games/leaderboard"],
    queryFn: () => customFetch<BoxPushLeaderboardEntry[]>("/api/box-push-games/leaderboard"),
    refetchInterval: 60_000,
  });
  return <div className="space-y-5">
    <Card className="shadow-md border-lime-200/60 dark:border-lime-800/40">
      <CardHeader className="border-b bg-card pb-4"><CardTitle className="flex items-center gap-2 text-lg"><GameCover game="box-push" className="h-7 w-7 rounded-lg object-cover ring-1 ring-black/5 dark:ring-white/10" /> Box Push — All Levels</CardTitle></CardHeader>
      <CardContent className="p-0">
        {isLoading ? <div className="space-y-4 p-6">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          : isError ? <div className="p-10 text-center text-sm text-muted-foreground">Box Push leaderboard could not be loaded. Please try again.</div>
          : !data?.length ? <div className="p-12 text-center text-muted-foreground"><LayoutGrid className="mx-auto mb-3 h-10 w-10 opacity-20" /><p className="font-medium">No completed Box Push puzzles yet.</p><p className="mt-1 text-sm">Push every box onto its target to claim the top spot.</p></div>
          : <div className="divide-y">{data.map((entry) => {
            const isMe = myProfileId !== undefined && entry.profileId === myProfileId;
            return <div key={entry.profileId} className={isMe ? "bg-lime-50/70 dark:bg-lime-950/20" : ""}>
              <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-4 px-3 py-4 sm:px-5">
                <RankNumber rank={entry.rank} />
                <div className="min-w-0 flex-1"><p title={entry.username} className={`min-w-0 truncate font-semibold ${isMe ? "text-lime-800 dark:text-lime-300" : ""}`}>{entry.username}</p><p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">{(entry as any).xp != null && <LevelBadge xp={(entry as any).xp} size="xs" />}{isMe && <span className="rounded-full bg-lime-600 px-1.5 py-px text-[8px] font-bold uppercase tracking-wider text-white">You</span>}{entry.gamesPlayed} game{entry.gamesPlayed !== 1 ? "s" : ""}</p></div>
                <div className="flex shrink-0 items-center gap-2"><div className="text-right"><p className="whitespace-nowrap text-lg font-black tabular-nums text-lime-700 dark:text-lime-300 sm:text-xl">{entry.totalPoints.toLocaleString()}</p><p className="mt-0.5 text-xs text-muted-foreground">pts</p></div></div>
              </div>
            </div>;
          })}</div>}
      </CardContent>
    </Card>
    <BoxPushScoringGuide />
  </div>;
}

function LiquidTubeScoringGuide() {
  const [open, setOpen] = useState(false);
  return (
    <div className="overflow-hidden rounded-2xl border border-cyan-200/70 dark:border-cyan-800/40">
      <button onClick={() => setOpen((value) => !value)} className="flex w-full items-center justify-between bg-card px-5 py-4 text-left transition-colors hover:bg-muted/40">
        <div>
          <p className="text-sm font-semibold">How Liquid Tube points &amp; XP are calculated</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Solve speed and pour efficiency both count.</p>
        </div>
        {open ? <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />}
      </button>
      {open && (
        <div className="space-y-4 border-t border-border bg-muted px-5 py-4 text-sm">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[{ level: "Easy", mode: "Starter", tubes: "5 tubes · 3 colors", par: "2:00", gems: 1 }, { level: "Medium", mode: "Starter", tubes: "6 tubes · 4 colors", par: "4:00", gems: 2 }, { level: "Hard", mode: "Game Master", tubes: "7 tubes · 5 colors", par: "7:00", gems: 3 }, { level: "Expert", mode: "Game Master", tubes: "8 tubes · 6 colors", par: "10:00", gems: 5 }].map((item) => (
              <div key={item.level} className="rounded-xl border border-border bg-background p-3">
                <p className="font-bold">{item.level}</p>
                <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{item.mode} mode</p>
                <p className="mt-1 text-xs text-muted-foreground">{item.tubes}</p>
                <p className="text-xs text-muted-foreground">Par {item.par}</p>
                <p className="text-xs text-muted-foreground">{item.gems} 💎</p>
              </div>
            ))}
          </div>
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">XP &amp; gems by level</p>
            <div className="overflow-hidden rounded-xl border border-border text-xs">
              <div className="grid grid-cols-4 bg-muted-foreground/15 px-3 py-2 text-[10px] font-semibold text-muted-foreground"><span>Level</span><span className="text-center">XP</span><span className="text-center">Gems</span><span className="text-center">Par</span></div>
              {Object.values(LIQUID_TUBE_LEVELS).map((level, index) => (
                <div key={level.id} className={`grid grid-cols-4 px-3 py-2 ${index % 2 === 0 ? "bg-background" : "bg-muted/20"}`}>
                  <span className="font-semibold">{level.label} · {level.colors} colors</span>
                  <span className="text-center font-semibold text-amber-600">{level.xp} XP</span>
                  <span className="text-center font-mono">{level.gems} 💎</span>
                  <span className="text-center font-mono">{Math.floor(level.parSeconds / 60)}:{String(level.parSeconds % 60).padStart(2, "0")}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-lg border border-border bg-background px-4 py-3 text-[11px] text-muted-foreground">
            <p className="font-semibold text-foreground">Score formula</p>
            <p className="mt-1 font-mono leading-relaxed">points = round(Base × (0.60 + 0.40 × efficiency) × (1 + 0.10 × speedBonus + 0.10 × moveBonus) × penalties)</p>
            <p className="mt-1 leading-relaxed">A puzzle only counts once every tube holds a single color, giving efficiency 1. Finishing under par and pouring near the par move count each add up to +10%; par moves scale with the color count. A completed sort normally scores 0.60–1.20× base; an incomplete sort earns 25% × sorting progress, any positive result has a 10-point floor, and zero progress scores 0. Daily challenges use the same formula with today&apos;s shared puzzle.</p>
          </div>
        </div>
      )}
    </div>
  );
}

type LiquidTubeLeaderboardEntry = { rank: number; profileId: number; username: string; avatar: string | null; xp: number; totalPoints: number; gamesPlayed: number };

function LiquidTubeBoard({ myProfileId }: { myProfileId?: number }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["/api/liquid-tube-games/leaderboard"],
    queryFn: () => customFetch<LiquidTubeLeaderboardEntry[]>("/api/liquid-tube-games/leaderboard"),
    refetchInterval: 60_000,
  });
  return <div className="space-y-5">
    <Card className="shadow-md border-cyan-200/60 dark:border-cyan-800/40">
      <CardHeader className="border-b bg-card pb-4"><CardTitle className="flex items-center gap-2 text-lg"><GameCover game="liquid-tube" className="h-7 w-7 rounded-lg object-cover ring-1 ring-black/5 dark:ring-white/10" /> Liquid Tube — All Levels</CardTitle></CardHeader>
      <CardContent className="p-0">
        {isLoading ? <div className="space-y-4 p-6">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          : isError ? <div className="p-10 text-center text-sm text-muted-foreground">Liquid Tube leaderboard could not be loaded. Please try again.</div>
          : !data?.length ? <div className="p-12 text-center text-muted-foreground"><LayoutGrid className="mx-auto mb-3 h-10 w-10 opacity-20" /><p className="font-medium">No completed Liquid Tube puzzles yet.</p><p className="mt-1 text-sm">Sort every color into its own tube to claim the top spot.</p></div>
          : <div className="divide-y">{data.map((entry) => {
            const isMe = myProfileId !== undefined && entry.profileId === myProfileId;
            return <div key={entry.profileId} className={isMe ? "bg-cyan-50/70 dark:bg-cyan-950/20" : ""}>
              <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-4 px-3 py-4 sm:px-5">
                <RankNumber rank={entry.rank} />
                <div className="min-w-0 flex-1"><p title={entry.username} className={`min-w-0 truncate font-semibold ${isMe ? "text-cyan-800 dark:text-cyan-300" : ""}`}>{entry.username}</p><p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">{(entry as any).xp != null && <LevelBadge xp={(entry as any).xp} size="xs" />}{isMe && <span className="rounded-full bg-cyan-600 px-1.5 py-px text-[8px] font-bold uppercase tracking-wider text-white">You</span>}{entry.gamesPlayed} game{entry.gamesPlayed !== 1 ? "s" : ""}</p></div>
                <div className="flex shrink-0 items-center gap-2"><div className="text-right"><p className="whitespace-nowrap text-lg font-black tabular-nums text-cyan-700 dark:text-cyan-300 sm:text-xl">{entry.totalPoints.toLocaleString()}</p><p className="mt-0.5 text-xs text-muted-foreground">pts</p></div></div>
              </div>
            </div>;
          })}</div>}
      </CardContent>
    </Card>
    <LiquidTubeScoringGuide />
  </div>;
}

function BallSortScoringGuide() {
  const [open, setOpen] = useState(false);
  return (
    <div className="overflow-hidden rounded-2xl border border-pink-200/70 dark:border-pink-800/40">
      <button onClick={() => setOpen((value) => !value)} className="flex w-full items-center justify-between bg-card px-5 py-4 text-left transition-colors hover:bg-muted/40">
        <div>
          <p className="text-sm font-semibold">How Ball Sort points &amp; XP are calculated</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Solve speed and pour efficiency both count.</p>
        </div>
        {open ? <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />}
      </button>
      {open && (
        <div className="space-y-4 border-t border-border bg-muted px-5 py-4 text-sm">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[{ level: "Easy", mode: "Starter", tubes: "5 tubes · 3 colors", par: "2:00", gems: 1 }, { level: "Medium", mode: "Starter", tubes: "6 tubes · 4 colors", par: "4:00", gems: 2 }, { level: "Hard", mode: "Game Master", tubes: "7 tubes · 5 colors", par: "7:00", gems: 3 }, { level: "Expert", mode: "Game Master", tubes: "8 tubes · 6 colors", par: "10:00", gems: 5 }].map((item) => (
              <div key={item.level} className="rounded-xl border border-border bg-background p-3">
                <p className="font-bold">{item.level}</p>
                <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{item.mode} mode</p>
                <p className="mt-1 text-xs text-muted-foreground">{item.tubes}</p>
                <p className="text-xs text-muted-foreground">Par {item.par}</p>
                <p className="text-xs text-muted-foreground">{item.gems} 💎</p>
              </div>
            ))}
          </div>
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">XP &amp; gems by level</p>
            <div className="overflow-hidden rounded-xl border border-border text-xs">
              <div className="grid grid-cols-4 bg-muted-foreground/15 px-3 py-2 text-[10px] font-semibold text-muted-foreground"><span>Level</span><span className="text-center">XP</span><span className="text-center">Gems</span><span className="text-center">Par</span></div>
              {Object.values(BALL_SORT_LEVELS).map((level, index) => (
                <div key={level.id} className={`grid grid-cols-4 px-3 py-2 ${index % 2 === 0 ? "bg-background" : "bg-muted/20"}`}>
                  <span className="font-semibold">{level.label} · {level.colors} colors</span>
                  <span className="text-center font-semibold text-amber-600">{level.xp} XP</span>
                  <span className="text-center font-mono">{level.gems} 💎</span>
                  <span className="text-center font-mono">{Math.floor(level.parSeconds / 60)}:{String(level.parSeconds % 60).padStart(2, "0")}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-lg border border-border bg-background px-4 py-3 text-[11px] text-muted-foreground">
            <p className="font-semibold text-foreground">Score formula</p>
            <p className="mt-1 font-mono leading-relaxed">points = round(Base × (0.60 + 0.40 × efficiency) × (1 + 0.10 × speedBonus + 0.10 × moveBonus) × penalties)</p>
            <p className="mt-1 leading-relaxed">A puzzle only counts once every tube holds a single color, giving efficiency 1. Finishing under par and pouring near the par move count each add up to +10%; par moves scale with the color count. A completed sort normally scores 0.60–1.20× base; an incomplete sort earns 25% × sorting progress, any positive result has a 10-point floor, and zero progress scores 0. Daily challenges use the same formula with today&apos;s shared puzzle.</p>
          </div>
        </div>
      )}
    </div>
  );
}

type BallSortLeaderboardEntry = { rank: number; profileId: number; username: string; avatar: string | null; xp: number; totalPoints: number; gamesPlayed: number };

function BallSortBoard({ myProfileId }: { myProfileId?: number }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["/api/ball-sort-games/leaderboard"],
    queryFn: () => customFetch<BallSortLeaderboardEntry[]>("/api/ball-sort-games/leaderboard"),
    refetchInterval: 60_000,
  });
  return <div className="space-y-5">
    <Card className="shadow-md border-pink-200/60 dark:border-pink-800/40">
      <CardHeader className="border-b bg-card pb-4"><CardTitle className="flex items-center gap-2 text-lg"><GameCover game="ball-sort" className="h-7 w-7 rounded-lg object-cover ring-1 ring-black/5 dark:ring-white/10" /> Ball Sort — All Levels</CardTitle></CardHeader>
      <CardContent className="p-0">
        {isLoading ? <div className="space-y-4 p-6">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          : isError ? <div className="p-10 text-center text-sm text-muted-foreground">Ball Sort leaderboard could not be loaded. Please try again.</div>
          : !data?.length ? <div className="p-12 text-center text-muted-foreground"><LayoutGrid className="mx-auto mb-3 h-10 w-10 opacity-20" /><p className="font-medium">No completed Ball Sort puzzles yet.</p><p className="mt-1 text-sm">Sort every color into its own tube to claim the top spot.</p></div>
          : <div className="divide-y">{data.map((entry) => {
            const isMe = myProfileId !== undefined && entry.profileId === myProfileId;
            return <div key={entry.profileId} className={isMe ? "bg-pink-50/70 dark:bg-pink-950/20" : ""}>
              <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-4 px-3 py-4 sm:px-5">
                <RankNumber rank={entry.rank} />
                <div className="min-w-0 flex-1"><p title={entry.username} className={`min-w-0 truncate font-semibold ${isMe ? "text-pink-800 dark:text-pink-300" : ""}`}>{entry.username}</p><p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">{(entry as any).xp != null && <LevelBadge xp={(entry as any).xp} size="xs" />}{isMe && <span className="rounded-full bg-pink-600 px-1.5 py-px text-[8px] font-bold uppercase tracking-wider text-white">You</span>}{entry.gamesPlayed} game{entry.gamesPlayed !== 1 ? "s" : ""}</p></div>
                <div className="flex shrink-0 items-center gap-2"><div className="text-right"><p className="whitespace-nowrap text-lg font-black tabular-nums text-pink-700 dark:text-pink-300 sm:text-xl">{entry.totalPoints.toLocaleString()}</p><p className="mt-0.5 text-xs text-muted-foreground">pts</p></div></div>
              </div>
            </div>;
          })}</div>}
      </CardContent>
    </Card>
    <BallSortScoringGuide />
  </div>;
}

function NumberSumsScoringGuide() {
  const [open, setOpen] = useState(false);
  return (
    <div className="overflow-hidden rounded-2xl border border-indigo-200/70 dark:border-indigo-800/40">
      <button onClick={() => setOpen((value) => !value)} className="flex w-full items-center justify-between bg-card px-5 py-4 text-left transition-colors hover:bg-muted/40">
        <div>
          <p className="text-sm font-semibold">How Number Sums points &amp; XP are calculated</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Solve speed and tap efficiency both count.</p>
        </div>
        {open ? <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />}
      </button>
      {open && (
        <div className="space-y-4 border-t border-border bg-muted px-5 py-4 text-sm">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[{ level: "Easy", mode: "Starter", tubes: "4×4 grid", par: "2:30", gems: 1 }, { level: "Medium", mode: "Starter", tubes: "5×5 grid", par: "5:00", gems: 2 }, { level: "Hard", mode: "Game Master", tubes: "6×6 grid", par: "9:00", gems: 3 }, { level: "Expert", mode: "Game Master", tubes: "7×7 grid", par: "15:00", gems: 5 }].map((item) => (
              <div key={item.level} className="rounded-xl border border-border bg-background p-3">
                <p className="font-bold">{item.level}</p>
                <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{item.mode} mode</p>
                <p className="mt-1 text-xs text-muted-foreground">{item.tubes}</p>
                <p className="text-xs text-muted-foreground">Par {item.par}</p>
                <p className="text-xs text-muted-foreground">{item.gems} 💎</p>
              </div>
            ))}
          </div>
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">XP &amp; gems by level</p>
            <div className="overflow-hidden rounded-xl border border-border text-xs">
              <div className="grid grid-cols-4 bg-muted-foreground/15 px-3 py-2 text-[10px] font-semibold text-muted-foreground"><span>Level</span><span className="text-center">XP</span><span className="text-center">Gems</span><span className="text-center">Par</span></div>
              {Object.values(NUMBER_SUMS_LEVELS).map((level, index) => (
                <div key={level.id} className={`grid grid-cols-4 px-3 py-2 ${index % 2 === 0 ? "bg-background" : "bg-muted/20"}`}>
                  <span className="font-semibold">{level.label} · {level.size}×{level.size} grid</span>
                  <span className="text-center font-semibold text-amber-600">{level.xp} XP</span>
                  <span className="text-center font-mono">{level.gems} 💎</span>
                  <span className="text-center font-mono">{Math.floor(level.parSeconds / 60)}:{String(level.parSeconds % 60).padStart(2, "0")}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-lg border border-border bg-background px-4 py-3 text-[11px] text-muted-foreground">
            <p className="font-semibold text-foreground">Score formula</p>
            <p className="mt-1 font-mono leading-relaxed">points = round(Base × (0.60 + 0.40 × efficiency) × (1 + 0.10 × speedBonus + 0.10 × moveBonus) × penalties)</p>
            <p className="mt-1 leading-relaxed">A puzzle only counts once every row and column sum matches its clue and all zero cells are crossed out, giving efficiency 1. Finishing under par and tapping near the par move count each add up to +10%; par moves scale with grid size. A completed grid normally scores 0.60–1.20× base; an incomplete grid earns 25% × cell progress, any positive result has a 10-point floor, and zero progress scores 0. Daily challenges use the same formula with today&apos;s shared puzzle.</p>
          </div>
        </div>
      )}
    </div>
  );
}

type NumberSumsLeaderboardEntry = { rank: number; profileId: number; username: string; avatar: string | null; xp: number; totalPoints: number; gamesPlayed: number };

function NumberSumsBoard({ myProfileId }: { myProfileId?: number }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["/api/number-sums-games/leaderboard"],
    queryFn: () => customFetch<NumberSumsLeaderboardEntry[]>("/api/number-sums-games/leaderboard"),
    refetchInterval: 60_000,
  });
  return <div className="space-y-5">
    <Card className="shadow-md border-indigo-200/60 dark:border-indigo-800/40">
      <CardHeader className="border-b bg-card pb-4"><CardTitle className="flex items-center gap-2 text-lg"><GameCover game="number-sums" className="h-7 w-7 rounded-lg object-cover ring-1 ring-black/5 dark:ring-white/10" /> Number Sums — All Levels</CardTitle></CardHeader>
      <CardContent className="p-0">
        {isLoading ? <div className="space-y-4 p-6">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          : isError ? <div className="p-10 text-center text-sm text-muted-foreground">Number Sums leaderboard could not be loaded. Please try again.</div>
          : !data?.length ? <div className="p-12 text-center text-muted-foreground"><LayoutGrid className="mx-auto mb-3 h-10 w-10 opacity-20" /><p className="font-medium">No completed Number Sums puzzles yet.</p><p className="mt-1 text-sm">Mark cells to match every row and column clue to claim the top spot.</p></div>
          : <div className="divide-y">{data.map((entry) => {
            const isMe = myProfileId !== undefined && entry.profileId === myProfileId;
            return <div key={entry.profileId} className={isMe ? "bg-indigo-50/70 dark:bg-indigo-950/20" : ""}>
              <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-4 px-3 py-4 sm:px-5">
                <RankNumber rank={entry.rank} />
                <div className="min-w-0 flex-1"><p title={entry.username} className={`min-w-0 truncate font-semibold ${isMe ? "text-indigo-800 dark:text-indigo-300" : ""}`}>{entry.username}</p><p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">{(entry as any).xp != null && <LevelBadge xp={(entry as any).xp} size="xs" />}{isMe && <span className="rounded-full bg-indigo-600 px-1.5 py-px text-[8px] font-bold uppercase tracking-wider text-white">You</span>}{entry.gamesPlayed} game{entry.gamesPlayed !== 1 ? "s" : ""}</p></div>
                <div className="flex shrink-0 items-center gap-2"><div className="text-right"><p className="whitespace-nowrap text-lg font-black tabular-nums text-indigo-700 dark:text-indigo-300 sm:text-xl">{entry.totalPoints.toLocaleString()}</p><p className="mt-0.5 text-xs text-muted-foreground">pts</p></div></div>
              </div>
            </div>;
          })}</div>}
      </CardContent>
    </Card>
    <NumberSumsScoringGuide />
  </div>;
}

function NonogramScoringGuide() {
  const [open, setOpen] = useState(false);
  return (
    <div className="overflow-hidden rounded-2xl border border-indigo-200/70 dark:border-indigo-800/40">
      <button onClick={() => setOpen((value) => !value)} className="flex w-full items-center justify-between bg-card px-5 py-4 text-left transition-colors hover:bg-muted/40">
        <div>
          <p className="text-sm font-semibold">How Nonogram points &amp; XP are calculated</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Solve speed and tap efficiency both count.</p>
        </div>
        {open ? <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />}
      </button>
      {open && (
        <div className="space-y-4 border-t border-border bg-muted px-5 py-4 text-sm">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[{ level: "Easy", mode: "Starter", tubes: "5×5 grid", par: "4:00", gems: 1 }, { level: "Medium", mode: "Starter", tubes: "8×8 grid", par: "6:40", gems: 2 }, { level: "Hard", mode: "Game Master", tubes: "10×10 grid", par: "10:00", gems: 3 }, { level: "Expert", mode: "Game Master", tubes: "12×12 grid", par: "15:00", gems: 5 }].map((item) => (
              <div key={item.level} className="rounded-xl border border-border bg-background p-3">
                <p className="font-bold">{item.level}</p>
                <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{item.mode} mode</p>
                <p className="mt-1 text-xs text-muted-foreground">{item.tubes}</p>
                <p className="text-xs text-muted-foreground">Par {item.par}</p>
                <p className="text-xs text-muted-foreground">{item.gems} 💎</p>
              </div>
            ))}
          </div>
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">XP &amp; gems by level</p>
            <div className="overflow-hidden rounded-xl border border-border text-xs">
              <div className="grid grid-cols-4 bg-muted-foreground/15 px-3 py-2 text-[10px] font-semibold text-muted-foreground"><span>Level</span><span className="text-center">XP</span><span className="text-center">Gems</span><span className="text-center">Par</span></div>
              {Object.values(NONOGRAM_LEVELS).map((level, index) => (
                <div key={level.id} className={`grid grid-cols-4 px-3 py-2 ${index % 2 === 0 ? "bg-background" : "bg-muted/20"}`}>
                  <span className="font-semibold">{level.label} · {level.size}×{level.size} grid</span>
                  <span className="text-center font-semibold text-amber-600">{level.xp} XP</span>
                  <span className="text-center font-mono">{level.gems} 💎</span>
                  <span className="text-center font-mono">{Math.floor(level.parSeconds / 60)}:{String(level.parSeconds % 60).padStart(2, "0")}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-lg border border-border bg-background px-4 py-3 text-[11px] text-muted-foreground">
            <p className="font-semibold text-foreground">Score formula</p>
            <p className="mt-1 font-mono leading-relaxed">points = round(Base × (0.60 + 0.40 × efficiency) × (1 + 0.10 × speedBonus + 0.10 × moveBonus) × penalties)</p>
            <p className="mt-1 leading-relaxed">A puzzle only counts once every row and column clue is matched, giving efficiency 1. Finishing under par and filling near the par move count each add up to +10%; par moves scale with grid size. A completed grid normally scores 0.60–1.20× base; an incomplete grid earns 25% × clue progress, any positive result has a 10-point floor, and zero progress scores 0. Daily challenges use the same formula with today&apos;s shared puzzle.</p>
          </div>
        </div>
      )}
    </div>
  );
}

function FindNumberScoringGuide() {
  const [open, setOpen] = useState(false);
  return (
    <div className="overflow-hidden rounded-2xl border border-purple-200/70 dark:border-purple-800/40">
      <button onClick={() => setOpen((value) => !value)} className="flex w-full items-center justify-between bg-card px-5 py-4 text-left transition-colors hover:bg-muted/40">
        <div>
          <p className="text-sm font-semibold">How Find the Number points &amp; XP are calculated</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Speed and clean taps both count.</p>
        </div>
        {open ? <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />}
      </button>
      {open && (
        <div className="space-y-4 border-t border-border bg-muted px-5 py-4 text-sm">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[{ level: "Easy", mode: "Starter", tubes: "6×6 · 20 numbers", par: "1:30", gems: 1 }, { level: "Medium", mode: "Starter", tubes: "7×7 · 30 numbers", par: "2:30", gems: 2 }, { level: "Hard", mode: "Game Master", tubes: "9×9 · 50 numbers", par: "5:00", gems: 3 }, { level: "Expert", mode: "Game Master", tubes: "10×10 · 100 numbers", par: "10:00", gems: 5 }].map((item) => (
              <div key={item.level} className="rounded-xl border border-border bg-background p-3">
                <p className="font-bold">{item.level}</p>
                <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{item.mode} mode</p>
                <p className="mt-1 text-xs text-muted-foreground">{item.tubes}</p>
                <p className="text-xs text-muted-foreground">Par {item.par}</p>
                <p className="text-xs text-muted-foreground">{item.gems} 💎</p>
              </div>
            ))}
          </div>
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">XP &amp; gems by level</p>
            <div className="overflow-hidden rounded-xl border border-border text-xs">
              <div className="grid grid-cols-4 bg-muted-foreground/15 px-3 py-2 text-[10px] font-semibold text-muted-foreground"><span>Level</span><span className="text-center">XP</span><span className="text-center">Gems</span><span className="text-center">Par</span></div>
              {Object.values(FIND_NUMBER_LEVELS).map((level, index) => (
                <div key={level.id} className={`grid grid-cols-4 px-3 py-2 ${index % 2 === 0 ? "bg-background" : "bg-muted/20"}`}>
                  <span className="font-semibold">{level.label} · {level.size}×{level.size} grid</span>
                  <span className="text-center font-semibold text-amber-600">{level.xp} XP</span>
                  <span className="text-center font-mono">{level.gems} 💎</span>
                  <span className="text-center font-mono">{Math.floor(level.parSeconds / 60)}:{String(level.parSeconds % 60).padStart(2, "0")}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-lg border border-border bg-background px-4 py-3 text-[11px] text-muted-foreground">
            <p className="font-semibold text-foreground">Score formula</p>
            <p className="mt-1 font-mono leading-relaxed">points = round(Base × (0.60 + 0.40 × efficiency) × (1 + 0.10 × speedBonus + 0.10 × moveBonus) × penalties)</p>
            <p className="mt-1 leading-relaxed">A board only counts once every hidden number is found in order, giving efficiency 1. Finishing under par and tapping near the par move count each add up to +10%; par moves scale with grid size and number count. A completed board normally scores 0.60–1.20× base; an incomplete board earns 25% × numbers-found progress, any positive result has a 10-point floor, and zero progress scores 0. Daily challenges use the same formula with today&apos;s shared puzzle.</p>
          </div>
        </div>
      )}
    </div>
  );
}

type NonogramLeaderboardEntry = { rank: number; profileId: number; username: string; avatar: string | null; xp: number; totalPoints: number; gamesPlayed: number };

function NonogramBoard({ myProfileId }: { myProfileId?: number }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["/api/nonogram-games/leaderboard"],
    queryFn: () => customFetch<NonogramLeaderboardEntry[]>("/api/nonogram-games/leaderboard"),
    refetchInterval: 60_000,
  });
  return <div className="space-y-5">
    <Card className="shadow-md border-indigo-200/60 dark:border-indigo-800/40">
      <CardHeader className="border-b bg-card pb-4"><CardTitle className="flex items-center gap-2 text-lg"><GameCover game="nonogram" className="h-7 w-7 rounded-lg object-cover ring-1 ring-black/5 dark:ring-white/10" /> Nonogram — All Levels</CardTitle></CardHeader>
      <CardContent className="p-0">
        {isLoading ? <div className="space-y-4 p-6">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          : isError ? <div className="p-10 text-center text-sm text-muted-foreground">Nonogram leaderboard could not be loaded. Please try again.</div>
          : !data?.length ? <div className="p-12 text-center text-muted-foreground"><LayoutGrid className="mx-auto mb-3 h-10 w-10 opacity-20" /><p className="font-medium">No completed Nonogram puzzles yet.</p><p className="mt-1 text-sm">Fill cells to match every row and column clue to claim the top spot.</p></div>
          : <div className="divide-y">{data.map((entry) => {
            const isMe = myProfileId !== undefined && entry.profileId === myProfileId;
            return <div key={entry.profileId} className={isMe ? "bg-indigo-50/70 dark:bg-indigo-950/20" : ""}>
              <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-4 px-3 py-4 sm:px-5">
                <RankNumber rank={entry.rank} />
                <div className="min-w-0 flex-1"><p title={entry.username} className={`min-w-0 truncate font-semibold ${isMe ? "text-indigo-800 dark:text-indigo-300" : ""}`}>{entry.username}</p><p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">{(entry as any).xp != null && <LevelBadge xp={(entry as any).xp} size="xs" />}{isMe && <span className="rounded-full bg-indigo-600 px-1.5 py-px text-[8px] font-bold uppercase tracking-wider text-white">You</span>}{entry.gamesPlayed} game{entry.gamesPlayed !== 1 ? "s" : ""}</p></div>
                <div className="flex shrink-0 items-center gap-2"><div className="text-right"><p className="whitespace-nowrap text-lg font-black tabular-nums text-indigo-700 dark:text-indigo-300 sm:text-xl">{entry.totalPoints.toLocaleString()}</p><p className="mt-0.5 text-xs text-muted-foreground">pts</p></div></div>
              </div>
            </div>;
          })}</div>}
      </CardContent>
    </Card>
    <NonogramScoringGuide />
  </div>;
}

type FindNumberLeaderboardEntry = { rank: number; profileId: number; username: string; avatar: string | null; xp: number; totalPoints: number; gamesPlayed: number };

function FindNumberBoard({ myProfileId }: { myProfileId?: number }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["/api/find-number-games/leaderboard"],
    queryFn: () => customFetch<FindNumberLeaderboardEntry[]>("/api/find-number-games/leaderboard"),
    refetchInterval: 60_000,
  });
  return <div className="space-y-5">
    <Card className="shadow-md border-purple-200/60 dark:border-purple-800/40">
      <CardHeader className="border-b bg-card pb-4"><CardTitle className="flex items-center gap-2 text-lg"><GameCover game="find-number" className="h-7 w-7 rounded-lg object-cover ring-1 ring-black/5 dark:ring-white/10" /> Find the Number — All Levels</CardTitle></CardHeader>
      <CardContent className="p-0">
        {isLoading ? <div className="space-y-4 p-6">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          : isError ? <div className="p-10 text-center text-sm text-muted-foreground">Find the Number leaderboard could not be loaded. Please try again.</div>
          : !data?.length ? <div className="p-12 text-center text-muted-foreground"><LayoutGrid className="mx-auto mb-3 h-10 w-10 opacity-20" /><p className="font-medium">No completed Find the Number boards yet.</p><p className="mt-1 text-sm">Find every number in order to claim the top spot.</p></div>
          : <div className="divide-y">{data.map((entry) => {
            const isMe = myProfileId !== undefined && entry.profileId === myProfileId;
            return <div key={entry.profileId} className={isMe ? "bg-purple-50/70 dark:bg-purple-950/20" : ""}>
              <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-4 px-3 py-4 sm:px-5">
                <RankNumber rank={entry.rank} />
                <div className="min-w-0 flex-1"><p title={entry.username} className={`min-w-0 truncate font-semibold ${isMe ? "text-purple-800 dark:text-purple-300" : ""}`}>{entry.username}</p><p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">{(entry as any).xp != null && <LevelBadge xp={(entry as any).xp} size="xs" />}{isMe && <span className="rounded-full bg-purple-600 px-1.5 py-px text-[8px] font-bold uppercase tracking-wider text-white">You</span>}{entry.gamesPlayed} game{entry.gamesPlayed !== 1 ? "s" : ""}</p></div>
                <div className="flex shrink-0 items-center gap-2"><div className="text-right"><p className="whitespace-nowrap text-lg font-black tabular-nums text-purple-700 dark:text-purple-300 sm:text-xl">{entry.totalPoints.toLocaleString()}</p><p className="mt-0.5 text-xs text-muted-foreground">pts</p></div></div>
              </div>
            </div>;
          })}</div>}
      </CardContent>
    </Card>
    <FindNumberScoringGuide />
  </div>;
}

function SolitaireScoringGuide() {
  const [open, setOpen] = useState(false);
  return (
    <div className="overflow-hidden rounded-2xl border border-rose-200/70 dark:border-rose-800/40">
      <button onClick={() => setOpen((value) => !value)} className="flex w-full items-center justify-between bg-card px-5 py-4 text-left transition-colors hover:bg-muted/40">
        <div>
          <p className="text-sm font-semibold">How Solitaire points &amp; XP are calculated</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Classic Klondike scoring — every deal starts fresh.</p>
        </div>
        {open ? <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />}
      </button>
      {open && (
        <div className="space-y-4 border-t border-border bg-muted px-5 py-4 text-sm">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[{ level: "Easy", mode: "Starter", deal: "Draw 1 · unlimited redeals", par: "10:00", gems: 1 }, { level: "Medium", mode: "Starter", deal: "Draw 3 · unlimited redeals", par: "15:00", gems: 2 }, { level: "Hard", mode: "Game Master", deal: "Draw 3 · 3 redeals", par: "20:00", gems: 3 }, { level: "Expert", mode: "Game Master", deal: "Draw 3 · 1 redeal", par: "25:00", gems: 5 }].map((item) => (
              <div key={item.level} className="rounded-xl border border-border bg-background p-3">
                <p className="font-bold">{item.level}</p>
                <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{item.mode} mode</p>
                <p className="mt-1 text-xs text-muted-foreground">{item.deal}</p>
                <p className="text-xs text-muted-foreground">Par {item.par}</p>
                <p className="text-xs text-muted-foreground">{item.gems} 💎</p>
              </div>
            ))}
          </div>
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">XP &amp; gems by level</p>
            <div className="overflow-hidden rounded-xl border border-border text-xs">
              <div className="grid grid-cols-4 bg-muted-foreground/15 px-3 py-2 text-[10px] font-semibold text-muted-foreground"><span>Level</span><span className="text-center">XP</span><span className="text-center">Gems</span><span className="text-center">Par</span></div>
              {Object.values(SOLITAIRE_LEVELS).map((level, index) => (
                <div key={level.id} className={`grid grid-cols-4 px-3 py-2 ${index % 2 === 0 ? "bg-background" : "bg-muted/20"}`}>
                  <span className="font-semibold">{level.label} · Draw {level.drawCount}{level.maxRedeals === -1 ? " · ∞ redeals" : ` · ${level.maxRedeals} redeals`}</span>
                  <span className="text-center font-semibold text-amber-600">{level.xp} XP</span>
                  <span className="text-center font-mono">{level.gems} 💎</span>
                  <span className="text-center font-mono">{Math.floor(level.parSeconds / 60)}:{String(level.parSeconds % 60).padStart(2, "0")}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-lg border border-border bg-background px-4 py-3 text-[11px] text-muted-foreground">
            <p className="font-semibold text-foreground">Ranked points — leaderboards, challenges &amp; rewards</p>
            <p className="mt-1 font-mono leading-relaxed">points = round(Base × (0.60 + 0.40 × efficiency) × (1 + 0.10 × speedBonus + 0.10 × moveBonus) × penalties)</p>
            <p className="mt-1 leading-relaxed">Ranked bases Easy → Expert: {gameBasePoints("solitaire").join(" / ")} pts. Speed and move efficiency each add up to +10%; a winning deal normally scores 0.60–1.20× base, an unfinished deal earns 25% × progress, any positive score has a 10-point floor, and zero progress scores 0. These ranked points feed leaderboards, challenges, XP and the points reward modal.</p>
            <p className="mt-2 font-semibold text-foreground">Classic table score — board &amp; end panel only</p>
            <p className="mt-1 font-mono leading-relaxed">Klondike move points + win bonus, clamped at 0</p>
            <p className="mt-1 leading-relaxed">Waste → tableau pays 5, waste → foundation pays 10, tableau → tableau pays 5, and tableau → foundation pays 10. Recycles cost 20 each and pulling a card back off a foundation costs 15. Winning adds a +700 classic win bonus to this table score — it is not a ranked or leaderboard bonus. Classic score never drops below zero. Daily challenges use the same seeded deal for everyone.</p>
          </div>
        </div>
      )}
    </div>
  );
}

type SolitaireLeaderboardEntry = { rank: number; profileId: number; username: string; avatar: string | null; xp: number; totalPoints: number; gamesPlayed: number };

function SolitaireBoard({ myProfileId }: { myProfileId?: number }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["/api/solitaire-games/leaderboard"],
    queryFn: () => customFetch<SolitaireLeaderboardEntry[]>("/api/solitaire-games/leaderboard"),
    refetchInterval: 60_000,
  });
  return <div className="space-y-5">
    <Card className="shadow-md border-rose-200/60 dark:border-rose-800/40">
      <CardHeader className="border-b bg-card pb-4"><CardTitle className="flex items-center gap-2 text-lg"><GameCover game="solitaire" className="h-7 w-7 rounded-lg object-cover ring-1 ring-black/5 dark:ring-white/10" /> Solitaire — All Levels</CardTitle></CardHeader>
      <CardContent className="p-0">
        {isLoading ? <div className="space-y-4 p-6">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          : isError ? <div className="p-10 text-center text-sm text-muted-foreground">Solitaire leaderboard could not be loaded. Please try again.</div>
          : !data?.length ? <div className="p-12 text-center text-muted-foreground"><LayoutGrid className="mx-auto mb-3 h-10 w-10 opacity-20" /><p className="font-medium">No completed Solitaire games yet.</p><p className="mt-1 text-sm">Build all four foundations from Ace to King to claim the top spot.</p></div>
          : <div className="divide-y">{data.map((entry) => {
            const isMe = myProfileId !== undefined && entry.profileId === myProfileId;
            return <div key={entry.profileId} className={isMe ? "bg-rose-50/70 dark:bg-rose-950/20" : ""}>
              <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-4 px-3 py-4 sm:px-5">
                <RankNumber rank={entry.rank} />
                <div className="min-w-0 flex-1"><p title={entry.username} className={`min-w-0 truncate font-semibold ${isMe ? "text-rose-800 dark:text-rose-300" : ""}`}>{entry.username}</p><p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">{(entry as any).xp != null && <LevelBadge xp={(entry as any).xp} size="xs" />}{isMe && <span className="rounded-full bg-rose-600 px-1.5 py-px text-[8px] font-bold uppercase tracking-wider text-white">You</span>}{entry.gamesPlayed} game{entry.gamesPlayed !== 1 ? "s" : ""}</p></div>
                <div className="flex shrink-0 items-center gap-2"><div className="text-right"><p className="whitespace-nowrap text-lg font-black tabular-nums text-rose-700 dark:text-rose-300 sm:text-xl">{entry.totalPoints.toLocaleString()}</p><p className="mt-0.5 text-xs text-muted-foreground">pts</p></div></div>
              </div>
            </div>;
          })}</div>}
      </CardContent>
    </Card>
    <SolitaireScoringGuide />
  </div>;
}

function SpiderScoringGuide() {
  const [open, setOpen] = useState(false);
  return (
    <div className="overflow-hidden rounded-2xl border border-violet-200/70 dark:border-violet-800/40">
      <button onClick={() => setOpen((value) => !value)} className="flex w-full items-center justify-between bg-card px-5 py-4 text-left transition-colors hover:bg-muted/40">
        <div>
          <p className="text-sm font-semibold">How Spider Solitaire points &amp; XP are calculated</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Spider scoring — every deal starts fresh.</p>
        </div>
        {open ? <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />}
      </button>
      {open && (
        <div className="space-y-4 border-t border-border bg-muted px-5 py-4 text-sm">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[{ level: "Easy", mode: "Starter", deal: "1 suit · 5 stock deals", par: "15:00", gems: 1 }, { level: "Medium", mode: "Starter", deal: "2 suits · 5 stock deals", par: "20:00", gems: 2 }, { level: "Hard", mode: "Game Master", deal: "4 suits · 5 stock deals", par: "25:00", gems: 3 }, { level: "Expert", mode: "Game Master", deal: "4 suits · deep tableau · 4 stock deals", par: "30:00", gems: 5 }].map((item) => (
              <div key={item.level} className="rounded-xl border border-border bg-background p-3">
                <p className="font-bold">{item.level}</p>
                <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{item.mode} mode</p>
                <p className="mt-1 text-xs text-muted-foreground">{item.deal}</p>
                <p className="text-xs text-muted-foreground">Par {item.par}</p>
                <p className="text-xs text-muted-foreground">{item.gems} 💎</p>
              </div>
            ))}
          </div>
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">XP &amp; gems by level</p>
            <div className="overflow-hidden rounded-xl border border-border text-xs">
              <div className="grid grid-cols-4 bg-muted-foreground/15 px-3 py-2 text-[10px] font-semibold text-muted-foreground"><span>Level</span><span className="text-center">XP</span><span className="text-center">Gems</span><span className="text-center">Par</span></div>
              {Object.values(SPIDER_LEVELS).map((level, index) => (
                <div key={level.id} className={`grid grid-cols-4 px-3 py-2 ${index % 2 === 0 ? "bg-background" : "bg-muted/20"}`}>
                  <span className="font-semibold">{level.label} · {level.suitCount} suit{level.suitCount === 1 ? "" : "s"} · {level.stockDeals} stock deals</span>
                  <span className="text-center font-semibold text-amber-600">{level.xp} XP</span>
                  <span className="text-center font-mono">{level.gems} 💎</span>
                  <span className="text-center font-mono">{Math.floor(level.parSeconds / 60)}:{String(level.parSeconds % 60).padStart(2, "0")}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-lg border border-border bg-background px-4 py-3 text-[11px] text-muted-foreground">
            <p className="font-semibold text-foreground">Ranked points — leaderboards, challenges &amp; rewards</p>
            <p className="mt-1 font-mono leading-relaxed">points = round(Base × (0.60 + 0.40 × efficiency) × (1 + 0.10 × speedBonus + 0.10 × moveBonus) × penalties)</p>
            <p className="mt-1 leading-relaxed">Ranked bases Easy → Expert: {gameBasePoints("spider").join(" / ")} pts. Speed and move efficiency each add up to +10%; a winning deal normally scores 0.60–1.20× base, an unfinished deal earns 25% × progress, any positive score has a 10-point floor, and zero progress scores 0. These ranked points feed leaderboards, challenges, XP and the points reward modal.</p>
            <p className="mt-2 font-semibold text-foreground">Classic table score — board &amp; end panel only</p>
            <p className="mt-1 font-mono leading-relaxed">Spider move points + run bonuses + win bonus</p>
            <p className="mt-1 leading-relaxed">Every tableau move earns 5 points and each automatically cleared same-suit King-to-Ace run earns 500 — eight runs clear the board. Winning adds a +700 classic win bonus to this table score — it is not a ranked or leaderboard bonus. Daily challenges use the same seeded deal for everyone.</p>
          </div>
        </div>
      )}
    </div>
  );
}

type SpiderLeaderboardEntry = { rank: number; profileId: number; username: string; avatar: string | null; xp: number; totalPoints: number; gamesPlayed: number };

function SpiderBoard({ myProfileId }: { myProfileId?: number }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["/api/spider-games/leaderboard"],
    queryFn: () => customFetch<SpiderLeaderboardEntry[]>("/api/spider-games/leaderboard"),
    refetchInterval: 60_000,
  });
  return <div className="space-y-5">
    <Card className="shadow-md border-violet-200/60 dark:border-violet-800/40">
      <CardHeader className="border-b bg-card pb-4"><CardTitle className="flex items-center gap-2 text-lg"><GameCover game="spider" className="h-7 w-7 rounded-lg object-cover ring-1 ring-black/5 dark:ring-white/10" /> Spider Solitaire — All Levels</CardTitle></CardHeader>
      <CardContent className="p-0">
        {isLoading ? <div className="space-y-4 p-6">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          : isError ? <div className="p-10 text-center text-sm text-muted-foreground">Spider leaderboard could not be loaded. Please try again.</div>
          : !data?.length ? <div className="p-12 text-center text-muted-foreground"><LayoutGrid className="mx-auto mb-3 h-10 w-10 opacity-20" /><p className="font-medium">No completed Spider games yet.</p><p className="mt-1 text-sm">Clear all eight same-suit runs to claim the top spot.</p></div>
          : <div className="divide-y">{data.map((entry) => {
            const isMe = myProfileId !== undefined && entry.profileId === myProfileId;
            return <div key={entry.profileId} className={isMe ? "bg-violet-50/70 dark:bg-violet-950/20" : ""}>
              <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-4 px-3 py-4 sm:px-5">
                <RankNumber rank={entry.rank} />
                <div className="min-w-0 flex-1"><p title={entry.username} className={`min-w-0 truncate font-semibold ${isMe ? "text-violet-800 dark:text-violet-300" : ""}`}>{entry.username}</p><p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">{(entry as any).xp != null && <LevelBadge xp={(entry as any).xp} size="xs" />}{isMe && <span className="rounded-full bg-violet-600 px-1.5 py-px text-[8px] font-bold uppercase tracking-wider text-white">You</span>}{entry.gamesPlayed} game{entry.gamesPlayed !== 1 ? "s" : ""}</p></div>
                <div className="flex shrink-0 items-center gap-2"><div className="text-right"><p className="whitespace-nowrap text-lg font-black tabular-nums text-violet-700 dark:text-violet-300 sm:text-xl">{entry.totalPoints.toLocaleString()}</p><p className="mt-0.5 text-xs text-muted-foreground">pts</p></div></div>
              </div>
            </div>;
          })}</div>}
      </CardContent>
    </Card>
    <SpiderScoringGuide />
  </div>;
}

function FreecellScoringGuide() {
  const [open, setOpen] = useState(false);
  return (
    <div className="overflow-hidden rounded-2xl border border-violet-200/70 dark:border-violet-800/40">
      <button onClick={() => setOpen((value) => !value)} className="flex w-full items-center justify-between bg-card px-5 py-4 text-left transition-colors hover:bg-muted/40">
        <div>
          <p className="text-sm font-semibold">How FreeCell Solitaire points &amp; XP are calculated</p>
          <p className="mt-0.5 text-xs text-muted-foreground">FreeCell scoring — every deal starts fresh.</p>
        </div>
        {open ? <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />}
      </button>
      {open && (
        <div className="space-y-4 border-t border-border bg-muted px-5 py-4 text-sm">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[{ level: "Easy", mode: "Starter", deal: "6 free cells", par: "15:00", gems: 1 }, { level: "Medium", mode: "Starter", deal: "5 free cells", par: "20:00", gems: 2 }, { level: "Hard", mode: "Game Master", deal: "4 free cells", par: "25:00", gems: 3 }, { level: "Expert", mode: "Game Master", deal: "3 free cells", par: "30:00", gems: 5 }].map((item) => (
              <div key={item.level} className="rounded-xl border border-border bg-background p-3">
                <p className="font-bold">{item.level}</p>
                <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{item.mode} mode</p>
                <p className="mt-1 text-xs text-muted-foreground">{item.deal}</p>
                <p className="text-xs text-muted-foreground">Par {item.par}</p>
                <p className="text-xs text-muted-foreground">{item.gems} 💎</p>
              </div>
            ))}
          </div>
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">XP &amp; gems by level</p>
            <div className="overflow-hidden rounded-xl border border-border text-xs">
              <div className="grid grid-cols-4 bg-muted-foreground/15 px-3 py-2 text-[10px] font-semibold text-muted-foreground"><span>Level</span><span className="text-center">XP</span><span className="text-center">Gems</span><span className="text-center">Par</span></div>
              {Object.values(FREECELL_LEVELS).map((level, index) => (
                <div key={level.id} className={`grid grid-cols-4 px-3 py-2 ${index % 2 === 0 ? "bg-background" : "bg-muted/20"}`}>
                  <span className="font-semibold">{level.label} · {level.freeCells} free cells</span>
                  <span className="text-center font-semibold text-amber-600">{level.xp} XP</span>
                  <span className="text-center font-mono">{level.gems} 💎</span>
                  <span className="text-center font-mono">{Math.floor(level.parSeconds / 60)}:{String(level.parSeconds % 60).padStart(2, "0")}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-lg border border-border bg-background px-4 py-3 text-[11px] text-muted-foreground">
            <p className="font-semibold text-foreground">Ranked points — leaderboards, challenges &amp; rewards</p>
            <p className="mt-1 font-mono leading-relaxed">points = round(Base × (0.60 + 0.40 × efficiency) × (1 + 0.10 × speedBonus + 0.10 × moveBonus) × penalties)</p>
            <p className="mt-1 leading-relaxed">Ranked bases Easy → Expert: {gameBasePoints("freecell").join(" / ")} pts. Speed and move efficiency each add up to +10%; a winning deal normally scores 0.60–1.20× base, an unfinished deal earns 25% × progress, any positive score has a 10-point floor, and zero progress scores 0. These ranked points feed leaderboards, challenges, XP and the points reward modal.</p>
            <p className="mt-2 font-semibold text-foreground">Classic table score — board &amp; end panel only</p>
            <p className="mt-1 font-mono leading-relaxed">FreeCell move points + foundation bonuses + win bonus</p>
            <p className="mt-1 leading-relaxed">Every move earns 1 point and each card sent to a foundation earns 10 — all 52 cards win the game. Moving a foundation card back to the tableau costs 15 points. Winning adds a +700 classic win bonus to this table score — it is not a ranked or leaderboard bonus. Daily challenges use the same seeded deal for everyone.</p>
          </div>
        </div>
      )}
    </div>
  );
}

type FreecellLeaderboardEntry = { rank: number; profileId: number; username: string; avatar: string | null; xp: number; totalPoints: number; gamesPlayed: number };

function FreecellBoard({ myProfileId }: { myProfileId?: number }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["/api/freecell-games/leaderboard"],
    queryFn: () => customFetch<FreecellLeaderboardEntry[]>("/api/freecell-games/leaderboard"),
    refetchInterval: 60_000,
  });
  return <div className="space-y-5">
    <Card className="shadow-md border-violet-200/60 dark:border-violet-800/40">
      <CardHeader className="border-b bg-card pb-4"><CardTitle className="flex items-center gap-2 text-lg"><GameCover game="freecell" className="h-7 w-7 rounded-lg object-cover ring-1 ring-black/5 dark:ring-white/10" /> Pyramid Solitaire — All Levels</CardTitle></CardHeader>
      <CardContent className="p-0">
        {isLoading ? <div className="space-y-4 p-6">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          : isError ? <div className="p-10 text-center text-sm text-muted-foreground">FreeCell leaderboard could not be loaded. Please try again.</div>
          : !data?.length ? <div className="p-12 text-center text-muted-foreground"><LayoutGrid className="mx-auto mb-3 h-10 w-10 opacity-20" /><p className="font-medium">No completed Pyramid games yet.</p><p className="mt-1 text-sm">Fill all four foundations to claim the top spot.</p></div>
          : <div className="divide-y">{data.map((entry) => {
            const isMe = myProfileId !== undefined && entry.profileId === myProfileId;
            return <div key={entry.profileId} className={isMe ? "bg-violet-50/70 dark:bg-violet-950/20" : ""}>
              <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-4 px-3 py-4 sm:px-5">
                <RankNumber rank={entry.rank} />
                <div className="min-w-0 flex-1"><p title={entry.username} className={`min-w-0 truncate font-semibold ${isMe ? "text-violet-800 dark:text-violet-300" : ""}`}>{entry.username}</p><p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">{(entry as any).xp != null && <LevelBadge xp={(entry as any).xp} size="xs" />}{isMe && <span className="rounded-full bg-violet-600 px-1.5 py-px text-[8px] font-bold uppercase tracking-wider text-white">You</span>}{entry.gamesPlayed} game{entry.gamesPlayed !== 1 ? "s" : ""}</p></div>
                <div className="flex shrink-0 items-center gap-2"><div className="text-right"><p className="whitespace-nowrap text-lg font-black tabular-nums text-violet-700 dark:text-violet-300 sm:text-xl">{entry.totalPoints.toLocaleString()}</p><p className="mt-0.5 text-xs text-muted-foreground">pts</p></div></div>
              </div>
            </div>;
          })}</div>}
      </CardContent>
    </Card>
    <FreecellScoringGuide />
  </div>;
}

function PyramidScoringGuide() {
  const [open, setOpen] = useState(false);
  return (
    <div className="overflow-hidden rounded-2xl border border-amber-200/70 dark:border-amber-800/40">
      <button onClick={() => setOpen((value) => !value)} className="flex w-full items-center justify-between bg-card px-5 py-4 text-left transition-colors hover:bg-muted/40">
        <div>
          <p className="text-sm font-semibold">How Pyramid Solitaire points &amp; XP are calculated</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Pyramid scoring — every deal starts fresh.</p>
        </div>
        {open ? <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />}
      </button>
      {open && (
        <div className="space-y-4 border-t border-border bg-muted px-5 py-4 text-sm">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[{ level: "Easy", mode: "Starter", deal: "Unlimited passes", par: "10:00", gems: 1 }, { level: "Medium", mode: "Starter", deal: "5 passes", par: "15:00", gems: 2 }, { level: "Hard", mode: "Game Master", deal: "3 passes", par: "20:00", gems: 3 }, { level: "Expert", mode: "Game Master", deal: "1 pass", par: "25:00", gems: 5 }].map((item) => (
              <div key={item.level} className="rounded-xl border border-border bg-background p-3">
                <p className="font-bold">{item.level}</p>
                <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{item.mode} mode</p>
                <p className="mt-1 text-xs text-muted-foreground">{item.deal}</p>
                <p className="text-xs text-muted-foreground">Par {item.par}</p>
                <p className="text-xs text-muted-foreground">{item.gems} 💎</p>
              </div>
            ))}
          </div>
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">XP &amp; gems by level</p>
            <div className="overflow-hidden rounded-xl border border-border text-xs">
              <div className="grid grid-cols-4 bg-muted-foreground/15 px-3 py-2 text-[10px] font-semibold text-muted-foreground"><span>Level</span><span className="text-center">XP</span><span className="text-center">Gems</span><span className="text-center">Par</span></div>
              {Object.values(PYRAMID_LEVELS).map((level, index) => (
                <div key={level.id} className={`grid grid-cols-4 px-3 py-2 ${index % 2 === 0 ? "bg-background" : "bg-muted/20"}`}>
                  <span className="font-semibold">{level.label} · {level.maxPasses === -1 ? "Unlimited passes" : `${level.maxPasses} pass${level.maxPasses === 1 ? "" : "es"}`}</span>
                  <span className="text-center font-semibold text-amber-600">{level.xp} XP</span>
                  <span className="text-center font-mono">{level.gems} 💎</span>
                  <span className="text-center font-mono">{Math.floor(level.parSeconds / 60)}:{String(level.parSeconds % 60).padStart(2, "0")}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-lg border border-border bg-background px-4 py-3 text-[11px] text-muted-foreground">
            <p className="font-semibold text-foreground">Ranked points — leaderboards, challenges &amp; rewards</p>
            <p className="mt-1 font-mono leading-relaxed">points = round(Base × (0.60 + 0.40 × efficiency) × (1 + 0.10 × speedBonus + 0.10 × moveBonus) × penalties)</p>
            <p className="mt-1 leading-relaxed">Ranked bases Easy → Expert: {gameBasePoints("pyramid").join(" / ")} pts. Speed and move efficiency each add up to +10%; a winning deal normally scores 0.60–1.20× base, an unfinished deal earns 25% × progress, any positive score has a 10-point floor, and zero progress scores 0. These ranked points feed leaderboards, challenges, XP and the points reward modal.</p>
            <p className="mt-2 font-semibold text-foreground">Classic table score — board &amp; end panel only</p>
            <p className="mt-1 font-mono leading-relaxed">Pyramid pair points + waste-King bonuses + win bonus</p>
            <p className="mt-1 leading-relaxed">Every pair removed earns 10 points and recycling the stock costs 10 — clearing all 28 pyramid cards wins the game, plus a +700 classic win bonus added to this table score (not to ranked leaderboard points). Daily challenges use the same seeded deal for everyone.</p>
          </div>
        </div>
      )}
    </div>
  );
}

type PyramidLeaderboardEntry = { rank: number; profileId: number; username: string; avatar: string | null; xp: number; totalPoints: number; gamesPlayed: number };

function PyramidBoard({ myProfileId }: { myProfileId?: number }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["/api/pyramid-games/leaderboard"],
    queryFn: () => customFetch<PyramidLeaderboardEntry[]>("/api/pyramid-games/leaderboard"),
    refetchInterval: 60_000,
  });
  return <div className="space-y-5">
    <Card className="shadow-md border-amber-200/60 dark:border-amber-800/40">
      <CardHeader className="border-b bg-card pb-4"><CardTitle className="flex items-center gap-2 text-lg"><GameCover game="pyramid" className="h-7 w-7 rounded-lg object-cover ring-1 ring-black/5 dark:ring-white/10" /> Pyramid Solitaire — All Levels</CardTitle></CardHeader>
      <CardContent className="p-0">
        {isLoading ? <div className="space-y-4 p-6">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          : isError ? <div className="p-10 text-center text-sm text-muted-foreground">Pyramid leaderboard could not be loaded. Please try again.</div>
          : !data?.length ? <div className="p-12 text-center text-muted-foreground"><LayoutGrid className="mx-auto mb-3 h-10 w-10 opacity-20" /><p className="font-medium">No completed Pyramid games yet.</p><p className="mt-1 text-sm">Clear the pyramid to claim the top spot.</p></div>
          : <div className="divide-y">{data.map((entry) => {
            const isMe = myProfileId !== undefined && entry.profileId === myProfileId;
            return <div key={entry.profileId} className={isMe ? "bg-amber-50/70 dark:bg-amber-950/20" : ""}>
              <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-4 px-3 py-4 sm:px-5">
                <RankNumber rank={entry.rank} />
                <div className="min-w-0 flex-1"><p title={entry.username} className={`min-w-0 truncate font-semibold ${isMe ? "text-amber-800 dark:text-amber-300" : ""}`}>{entry.username}</p><p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">{(entry as any).xp != null && <LevelBadge xp={(entry as any).xp} size="xs" />}{isMe && <span className="rounded-full bg-amber-600 px-1.5 py-px text-[8px] font-bold uppercase tracking-wider text-white">You</span>}{entry.gamesPlayed} game{entry.gamesPlayed !== 1 ? "s" : ""}</p></div>
                <div className="flex shrink-0 items-center gap-2"><div className="text-right"><p className="whitespace-nowrap text-lg font-black tabular-nums text-amber-700 dark:text-amber-300 sm:text-xl">{entry.totalPoints.toLocaleString()}</p><p className="mt-0.5 text-xs text-muted-foreground">pts</p></div></div>
              </div>
            </div>;
          })}</div>}
      </CardContent>
    </Card>
    <PyramidScoringGuide />
  </div>;
}

function TripeaksScoringGuide() {
  const [open, setOpen] = useState(false);
  return (
    <div className="overflow-hidden rounded-2xl border border-emerald-200/70 dark:border-emerald-800/40">
      <button onClick={() => setOpen((value) => !value)} className="flex w-full items-center justify-between bg-card px-5 py-4 text-left transition-colors hover:bg-muted/40">
        <div>
          <p className="text-sm font-semibold">How Tripeaks Solitaire points &amp; XP are calculated</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Tripeaks scoring — every deal starts fresh.</p>
        </div>
        {open ? <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />}
      </button>
      {open && (
        <div className="space-y-4 border-t border-border bg-muted px-5 py-4 text-sm">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[{ level: "Easy", mode: "Starter", deal: "Unlimited passes", par: "10:00", gems: 1 }, { level: "Medium", mode: "Starter", deal: "5 passes", par: "15:00", gems: 2 }, { level: "Hard", mode: "Game Master", deal: "3 passes", par: "20:00", gems: 3 }, { level: "Expert", mode: "Game Master", deal: "1 pass", par: "25:00", gems: 5 }].map((item) => (
              <div key={item.level} className="rounded-xl border border-border bg-background p-3">
                <p className="font-bold">{item.level}</p>
                <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{item.mode} mode</p>
                <p className="mt-1 text-xs text-muted-foreground">{item.deal}</p>
                <p className="text-xs text-muted-foreground">Par {item.par}</p>
                <p className="text-xs text-muted-foreground">{item.gems} 💎</p>
              </div>
            ))}
          </div>
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">XP &amp; gems by level</p>
            <div className="overflow-hidden rounded-xl border border-border text-xs">
              <div className="grid grid-cols-4 bg-muted-foreground/15 px-3 py-2 text-[10px] font-semibold text-muted-foreground"><span>Level</span><span className="text-center">XP</span><span className="text-center">Gems</span><span className="text-center">Par</span></div>
              {Object.values(TRIPEAKS_LEVELS).map((level, index) => (
                <div key={level.id} className={`grid grid-cols-4 px-3 py-2 ${index % 2 === 0 ? "bg-background" : "bg-muted/20"}`}>
                  <span className="font-semibold">{level.label} · {level.maxPasses === -1 ? "Unlimited passes" : `${level.maxPasses} pass${level.maxPasses === 1 ? "" : "es"}`}</span>
                  <span className="text-center font-semibold text-emerald-600">{level.xp} XP</span>
                  <span className="text-center font-mono">{level.gems} 💎</span>
                  <span className="text-center font-mono">{Math.floor(level.parSeconds / 60)}:{String(level.parSeconds % 60).padStart(2, "0")}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-lg border border-border bg-background px-4 py-3 text-[11px] text-muted-foreground">
            <p className="font-semibold text-foreground">Ranked points — leaderboards, challenges &amp; rewards</p>
            <p className="mt-1 font-mono leading-relaxed">points = round(Base × (0.60 + 0.40 × efficiency) × (1 + 0.10 × speedBonus + 0.10 × moveBonus) × penalties)</p>
            <p className="mt-1 leading-relaxed">Ranked bases Easy → Expert: {gameBasePoints("tripeaks").join(" / ")} pts. Speed and move efficiency each add up to +10%; a winning deal normally scores 0.60–1.20× base, an unfinished deal earns 25% × progress, any positive score has a 10-point floor, and zero progress scores 0. These ranked points feed leaderboards, challenges, XP and the points reward modal.</p>
            <p className="mt-2 font-semibold text-foreground">Classic table score — board &amp; end panel only</p>
            <p className="mt-1 font-mono leading-relaxed">Tripeaks play points + recycle penalty + win bonus</p>
            <p className="mt-1 leading-relaxed">Every pair removed earns 10 points and recycling the stock costs 10 — clearing all 28 tripeaks cards wins the game, plus a +700 classic win bonus added to this table score (not to ranked leaderboard points). Daily challenges use the same seeded deal for everyone.</p>
          </div>
        </div>
      )}
    </div>
  );
}

type TripeaksLeaderboardEntry = { rank: number; profileId: number; username: string; avatar: string | null; xp: number; totalPoints: number; gamesPlayed: number };

function TripeaksBoard({ myProfileId }: { myProfileId?: number }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["/api/tripeaks-games/leaderboard"],
    queryFn: () => customFetch<TripeaksLeaderboardEntry[]>("/api/tripeaks-games/leaderboard"),
    refetchInterval: 60_000,
  });
  return <div className="space-y-5">
    <Card className="shadow-md border-emerald-200/60 dark:border-emerald-800/40">
      <CardHeader className="border-b bg-card pb-4"><CardTitle className="flex items-center gap-2 text-lg"><GameCover game="pyramid" className="h-7 w-7 rounded-lg object-cover ring-1 ring-black/5 dark:ring-white/10" /> Tripeaks Solitaire — All Levels</CardTitle></CardHeader>
      <CardContent className="p-0">
        {isLoading ? <div className="space-y-4 p-6">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          : isError ? <div className="p-10 text-center text-sm text-muted-foreground">Pyramid leaderboard could not be loaded. Please try again.</div>
          : !data?.length ? <div className="p-12 text-center text-muted-foreground"><LayoutGrid className="mx-auto mb-3 h-10 w-10 opacity-20" /><p className="font-medium">No completed Pyramid games yet.</p><p className="mt-1 text-sm">Clear the peaks to claim the top spot.</p></div>
          : <div className="divide-y">{data.map((entry) => {
            const isMe = myProfileId !== undefined && entry.profileId === myProfileId;
            return <div key={entry.profileId} className={isMe ? "bg-emerald-50/70 dark:bg-emerald-950/20" : ""}>
              <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-4 px-3 py-4 sm:px-5">
                <RankNumber rank={entry.rank} />
                <div className="min-w-0 flex-1"><p title={entry.username} className={`min-w-0 truncate font-semibold ${isMe ? "text-emerald-800 dark:text-emerald-300" : ""}`}>{entry.username}</p><p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">{(entry as any).xp != null && <LevelBadge xp={(entry as any).xp} size="xs" />}{isMe && <span className="rounded-full bg-emerald-600 px-1.5 py-px text-[8px] font-bold uppercase tracking-wider text-white">You</span>}{entry.gamesPlayed} game{entry.gamesPlayed !== 1 ? "s" : ""}</p></div>
                <div className="flex shrink-0 items-center gap-2"><div className="text-right"><p className="whitespace-nowrap text-lg font-black tabular-nums text-emerald-700 dark:text-emerald-300 sm:text-xl">{entry.totalPoints.toLocaleString()}</p><p className="mt-0.5 text-xs text-muted-foreground">pts</p></div></div>
              </div>
            </div>;
          })}</div>}
      </CardContent>
    </Card>
    <TripeaksScoringGuide />
  </div>;
}

function CrescentScoringGuide() {
  const [open, setOpen] = useState(false);
  return (
    <div className="overflow-hidden rounded-2xl border border-sky-200/70 dark:border-sky-800/40">
      <button onClick={() => setOpen((value) => !value)} className="flex w-full items-center justify-between bg-card px-5 py-4 text-left transition-colors hover:bg-muted/40">
        <div>
          <p className="text-sm font-semibold">How Crescent Solitaire points &amp; XP are calculated</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Crescent scoring — every deal starts fresh.</p>
        </div>
        {open ? <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />}
      </button>
      {open && (
        <div className="space-y-4 border-t border-border bg-muted px-5 py-4 text-sm">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[{ level: "Easy", mode: "Starter", deal: "6 redeals", par: "10:00", gems: 1 }, { level: "Medium", mode: "Starter", deal: "5 redeals", par: "15:00", gems: 2 }, { level: "Hard", mode: "Game Master", deal: "4 redeals", par: "20:00", gems: 3 }, { level: "Expert", mode: "Game Master", deal: "3 redeals", par: "25:00", gems: 5 }].map((item) => (
              <div key={item.level} className="rounded-xl border border-border bg-background p-3">
                <p className="font-bold">{item.level}</p>
                <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{item.mode} mode</p>
                <p className="mt-1 text-xs text-muted-foreground">{item.deal}</p>
                <p className="text-xs text-muted-foreground">Par {item.par}</p>
                <p className="text-xs text-muted-foreground">{item.gems} 💎</p>
              </div>
            ))}
          </div>
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">XP &amp; gems by level</p>
            <div className="overflow-hidden rounded-xl border border-border text-xs">
              <div className="grid grid-cols-4 bg-muted-foreground/15 px-3 py-2 text-[10px] font-semibold text-muted-foreground"><span>Level</span><span className="text-center">XP</span><span className="text-center">Gems</span><span className="text-center">Par</span></div>
              {Object.values(CRESCENT_LEVELS).map((level, index) => (
                <div key={level.id} className={`grid grid-cols-4 px-3 py-2 ${index % 2 === 0 ? "bg-background" : "bg-muted/20"}`}>
                  <span className="font-semibold">{level.label} · {`${level.redeals} redeal${level.redeals === 1 ? "" : "s"}`}</span>
                  <span className="text-center font-semibold text-sky-600">{level.xp} XP</span>
                  <span className="text-center font-mono">{level.gems} 💎</span>
                  <span className="text-center font-mono">{Math.floor(level.parSeconds / 60)}:{String(level.parSeconds % 60).padStart(2, "0")}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-lg border border-border bg-background px-4 py-3 text-[11px] text-muted-foreground">
            <p className="font-semibold text-foreground">Ranked points — leaderboards, challenges &amp; rewards</p>
            <p className="mt-1 font-mono leading-relaxed">points = round(Base × (0.60 + 0.40 × efficiency) × (1 + 0.10 × speedBonus + 0.10 × moveBonus) × penalties)</p>
            <p className="mt-1 leading-relaxed">Ranked bases Easy → Expert: {gameBasePoints("crescent").join(" / ")} pts. Speed and move efficiency each add up to +10%; a winning deal normally scores 0.60–1.20× base, an unfinished deal earns 25% × progress, any positive score has a 10-point floor, and zero progress scores 0. These ranked points feed leaderboards, challenges, XP and the points reward modal.</p>
            <p className="mt-2 font-semibold text-foreground">Classic table score — board &amp; end panel only</p>
            <p className="mt-1 font-mono leading-relaxed">Crescent foundation points + tableau moves + redeal penalty + win bonus</p>
            <p className="mt-1 leading-relaxed">Every card sent to a foundation earns 10 points, tableau builds earn 5, and each pile-rotating redeal costs 10 — clearing all 96 tableau cards wins the game, plus a +700 classic win bonus added to this table score (not to ranked leaderboard points). Daily challenges use the same seeded deal for everyone.</p>
          </div>
        </div>
      )}
    </div>
  );
}

type CrescentLeaderboardEntry = { rank: number; profileId: number; username: string; avatar: string | null; xp: number; totalPoints: number; gamesPlayed: number };

function CrescentBoard({ myProfileId }: { myProfileId?: number }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["/api/crescent-games/leaderboard"],
    queryFn: () => customFetch<CrescentLeaderboardEntry[]>("/api/crescent-games/leaderboard"),
    refetchInterval: 60_000,
  });
  return <div className="space-y-5">
    <Card className="shadow-md border-sky-200/60 dark:border-sky-800/40">
      <CardHeader className="border-b bg-card pb-4"><CardTitle className="flex items-center gap-2 text-lg"><GameCover game="crescent" className="h-7 w-7 rounded-lg object-cover ring-1 ring-black/5 dark:ring-white/10" /> Crescent Solitaire — All Levels</CardTitle></CardHeader>
      <CardContent className="p-0">
        {isLoading ? <div className="space-y-4 p-6">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          : isError ? <div className="p-10 text-center text-sm text-muted-foreground">Crescent leaderboard could not be loaded. Please try again.</div>
          : !data?.length ? <div className="p-12 text-center text-muted-foreground"><LayoutGrid className="mx-auto mb-3 h-10 w-10 opacity-20" /><p className="font-medium">No completed Crescent games yet.</p><p className="mt-1 text-sm">Clear the crescent to claim the top spot.</p></div>
          : <div className="divide-y">{data.map((entry) => {
            const isMe = myProfileId !== undefined && entry.profileId === myProfileId;
            return <div key={entry.profileId} className={isMe ? "bg-sky-50/70 dark:bg-sky-950/20" : ""}>
              <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-4 px-3 py-4 sm:px-5">
                <RankNumber rank={entry.rank} />
                <div className="min-w-0 flex-1"><p title={entry.username} className={`min-w-0 truncate font-semibold ${isMe ? "text-sky-800 dark:text-sky-300" : ""}`}>{entry.username}</p><p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">{(entry as any).xp != null && <LevelBadge xp={(entry as any).xp} size="xs" />}{isMe && <span className="rounded-full bg-sky-600 px-1.5 py-px text-[8px] font-bold uppercase tracking-wider text-white">You</span>}{entry.gamesPlayed} game{entry.gamesPlayed !== 1 ? "s" : ""}</p></div>
                <div className="flex shrink-0 items-center gap-2"><div className="text-right"><p className="whitespace-nowrap text-lg font-black tabular-nums text-sky-700 dark:text-sky-300 sm:text-xl">{entry.totalPoints.toLocaleString()}</p><p className="mt-0.5 text-xs text-muted-foreground">pts</p></div></div>
              </div>
            </div>;
          })}</div>}
      </CardContent>
    </Card>
    <CrescentScoringGuide />
  </div>;
}

function ColorLoopsScoringGuide() {
  const [open, setOpen] = useState(false);
  return (
    <div className="overflow-hidden rounded-2xl border border-rose-200/70 dark:border-rose-800/40">
      <button onClick={() => setOpen((value) => !value)} className="flex w-full items-center justify-between bg-card px-5 py-4 text-left transition-colors hover:bg-muted/40">
        <div>
          <p className="text-sm font-semibold">How Color Loops points &amp; XP are calculated</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Solve speed and stroke efficiency both count.</p>
        </div>
        {open ? <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />}
      </button>
      {open && (
        <div className="space-y-4 border-t border-border bg-muted px-5 py-4 text-sm">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[{ level: "Easy", mode: "Starter", board: "5×5 · 3 pairs", par: "2:00", gems: 1 }, { level: "Medium", mode: "Starter", board: "6×6 · 4 pairs", par: "4:00", gems: 2 }, { level: "Hard", mode: "Game Master", board: "7×7 · 5 pairs", par: "7:00", gems: 3 }, { level: "Expert", mode: "Game Master", board: "8×8 · 6 pairs", par: "10:00", gems: 5 }].map((item) => (
              <div key={item.level} className="rounded-xl border border-border bg-background p-3">
                <p className="font-bold">{item.level}</p>
                <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{item.mode} mode</p>
                <p className="mt-1 text-xs text-muted-foreground">{item.board}</p>
                <p className="text-xs text-muted-foreground">Par {item.par}</p>
                <p className="text-xs text-muted-foreground">{item.gems} 💎</p>
              </div>
            ))}
          </div>
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">XP &amp; gems by level</p>
            <div className="overflow-hidden rounded-xl border border-border text-xs">
              <div className="grid grid-cols-4 bg-muted-foreground/15 px-3 py-2 text-[10px] font-semibold text-muted-foreground"><span>Level</span><span className="text-center">XP</span><span className="text-center">Gems</span><span className="text-center">Par</span></div>
              {Object.values(COLOR_LOOPS_LEVELS).map((level, index) => (
                <div key={level.id} className={`grid grid-cols-4 px-3 py-2 ${index % 2 === 0 ? "bg-background" : "bg-muted/20"}`}>
                  <span className="font-semibold">{level.label} · {level.size}×{level.size} · {level.pairs} pairs</span>
                  <span className="text-center font-semibold text-amber-600">{level.xp} XP</span>
                  <span className="text-center font-mono">{level.gems} 💎</span>
                  <span className="text-center font-mono">{Math.floor(level.parSeconds / 60)}:{String(level.parSeconds % 60).padStart(2, "0")}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-lg border border-border bg-background px-4 py-3 text-[11px] text-muted-foreground">
            <p className="font-semibold text-foreground">Score formula</p>
            <p className="mt-1 font-mono leading-relaxed">points = round(Base × (0.60 + 0.40 × efficiency) × (1 + 0.10 × speedBonus + 0.10 × moveBonus) × penalties)</p>
            <p className="mt-1 leading-relaxed">A board only counts once every cell is filled, giving efficiency 1. Finishing under par and drawing near the par move count each add up to +10%; par moves scale with board size. A completed board normally scores 0.60–1.20× base; an incomplete board earns 25% × fill progress, any positive result has a 10-point floor, and zero progress scores 0. Daily challenges use the same formula with today&apos;s shared board.</p>
          </div>
        </div>
      )}
    </div>
  );
}

type ColorLoopsLeaderboardEntry = { rank: number; profileId: number; username: string; avatar: string | null; xp: number; totalPoints: number; gamesPlayed: number };

function ColorLoopsBoard({ myProfileId }: { myProfileId?: number }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["/api/color-loops-games/leaderboard"],
    queryFn: () => customFetch<ColorLoopsLeaderboardEntry[]>("/api/color-loops-games/leaderboard"),
    refetchInterval: 60_000,
  });
  return <div className="space-y-5">
    <Card className="shadow-md border-rose-200/60 dark:border-rose-800/40">
      <CardHeader className="border-b bg-card pb-4"><CardTitle className="flex items-center gap-2 text-lg"><GameCover game="color-loops" className="h-7 w-7 rounded-lg object-cover ring-1 ring-black/5 dark:ring-white/10" /> Color Loops — All Levels</CardTitle></CardHeader>
      <CardContent className="p-0">
        {isLoading ? <div className="space-y-4 p-6">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          : isError ? <div className="p-10 text-center text-sm text-muted-foreground">Color Loops leaderboard could not be loaded. Please try again.</div>
          : !data?.length ? <div className="p-12 text-center text-muted-foreground"><LayoutGrid className="mx-auto mb-3 h-10 w-10 opacity-20" /><p className="font-medium">No completed Color Loops puzzles yet.</p><p className="mt-1 text-sm">Connect every dot pair and fill the grid to claim the top spot.</p></div>
          : <div className="divide-y">{data.map((entry) => {
            const isMe = myProfileId !== undefined && entry.profileId === myProfileId;
            return <div key={entry.profileId} className={isMe ? "bg-rose-50/70 dark:bg-rose-950/20" : ""}>
              <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-4 px-3 py-4 sm:px-5">
                <RankNumber rank={entry.rank} />
                <div className="min-w-0 flex-1"><p title={entry.username} className={`min-w-0 truncate font-semibold ${isMe ? "text-rose-800 dark:text-rose-300" : ""}`}>{entry.username}</p><p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">{(entry as any).xp != null && <LevelBadge xp={(entry as any).xp} size="xs" />}{isMe && <span className="rounded-full bg-rose-600 px-1.5 py-px text-[8px] font-bold uppercase tracking-wider text-white">You</span>}{entry.gamesPlayed} game{entry.gamesPlayed !== 1 ? "s" : ""}</p></div>
                <div className="flex shrink-0 items-center gap-2"><div className="text-right"><p className="whitespace-nowrap text-lg font-black tabular-nums text-rose-700 dark:text-rose-300 sm:text-xl">{entry.totalPoints.toLocaleString()}</p><p className="mt-0.5 text-xs text-muted-foreground">pts</p></div></div>
              </div>
            </div>;
          })}</div>}
      </CardContent>
    </Card>
    <ColorLoopsScoringGuide />
  </div>;
}

const COLOR_FILL_LEVEL_INFO = [
  { level: "Easy", board: "5×5 · 4 colors", par: "2:00", xp: 1, gems: 1 },
  { level: "Medium", board: "6×6 · 5 colors", par: "4:00", xp: 2, gems: 2 },
  { level: "Hard", board: "7×7 · 6 colors", par: "7:00", xp: 3, gems: 3 },
  { level: "Expert", board: "8×8 · 7 colors", par: "10:00", xp: 4, gems: 5 },
];

function ColorFillScoringGuide() {
  const [open, setOpen] = useState(false);
  return (
    <div className="overflow-hidden rounded-2xl border border-violet-200/70 dark:border-violet-800/40">
      <button onClick={() => setOpen((value) => !value)} className="flex w-full items-center justify-between bg-card px-5 py-4 text-left transition-colors hover:bg-muted/40">
        <div>
          <p className="text-sm font-semibold">How Color Fill points &amp; XP are calculated</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Solve speed and move efficiency both count.</p>
        </div>
        {open ? <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />}
      </button>
      {open && (
        <div className="space-y-4 border-t border-border bg-muted px-5 py-4 text-sm">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {COLOR_FILL_LEVEL_INFO.map((item) => (
              <div key={item.level} className="rounded-xl border border-border bg-background p-3">
                <p className="font-bold">{item.level}</p>
                <p className="mt-1 text-xs text-muted-foreground">{item.board}</p>
                <p className="text-xs text-muted-foreground">Par {item.par}</p>
                <p className="text-xs text-muted-foreground">{item.gems} 💎</p>
              </div>
            ))}
          </div>
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">XP &amp; gems by level</p>
            <div className="overflow-hidden rounded-xl border border-border text-xs">
              <div className="grid grid-cols-4 bg-muted-foreground/15 px-3 py-2 text-[10px] font-semibold text-muted-foreground"><span>Level</span><span className="text-center">XP</span><span className="text-center">Gems</span><span className="text-center">Par</span></div>
              {COLOR_FILL_LEVEL_INFO.map((item, index) => (
                <div key={item.level} className={`grid grid-cols-4 px-3 py-2 ${index % 2 === 0 ? "bg-background" : "bg-muted/20"}`}>
                  <span className="font-semibold">{item.level} · {item.board}</span>
                  <span className="text-center font-semibold text-amber-600">{item.xp} XP</span>
                  <span className="text-center font-mono">{item.gems} 💎</span>
                  <span className="text-center font-mono">{item.par}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-lg border border-border bg-background px-4 py-3 text-[11px] text-muted-foreground">
            <p className="font-semibold text-foreground">Score formula</p>
            <p className="mt-1 font-mono leading-relaxed">points = round(Base × (0.60 + 0.40 × efficiency) × (1 + 0.10 × speedBonus + 0.10 × moveBonus) × penalties)</p>
            <p className="mt-1 leading-relaxed">A puzzle only counts once every cell is filled to its exact region size, giving efficiency 1. Finishing under par and filling near the par move count each add up to +10%; par moves scale with grid size. A completed puzzle normally scores 0.60–1.20× base; an incomplete puzzle earns 25% × fill progress, any positive result has a 10-point floor, and zero progress scores 0. Daily challenges use the same formula with today&apos;s shared puzzle.</p>
          </div>
        </div>
      )}
    </div>
  );
}

type ColorFillLeaderboardEntry = { rank: number; profileId: number; username: string; avatar: string | null; xp: number; totalPoints: number; gamesPlayed: number };

function ColorFillBoard({ myProfileId }: { myProfileId?: number }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["/api/color-fill-games/leaderboard"],
    queryFn: () => customFetch<ColorFillLeaderboardEntry[]>("/api/color-fill-games/leaderboard"),
    refetchInterval: 60_000,
  });
  return <div className="space-y-5">
    <Card className="shadow-md border-violet-200/60 dark:border-violet-800/40">
      <CardHeader className="border-b bg-card pb-4"><CardTitle className="flex items-center gap-2 text-lg"><GameCover game="color-fill" className="h-7 w-7 rounded-lg object-cover ring-1 ring-black/5 dark:ring-white/10" /> Color Fill — All Levels</CardTitle></CardHeader>
      <CardContent className="p-0">
        {isLoading ? <div className="space-y-4 p-6">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          : isError ? <div className="p-10 text-center text-sm text-muted-foreground">Color Fill leaderboard could not be loaded. Please try again.</div>
          : !data?.length ? <div className="p-12 text-center text-muted-foreground"><LayoutGrid className="mx-auto mb-3 h-10 w-10 opacity-20" /><p className="font-medium">No completed Color Fill puzzles yet.</p><p className="mt-1 text-sm">Flood every region to size and fill the grid to claim the top spot.</p></div>
          : <div className="divide-y">{data.map((entry) => {
            const isMe = myProfileId !== undefined && entry.profileId === myProfileId;
            return <div key={entry.profileId} className={isMe ? "bg-violet-50/70 dark:bg-violet-950/20" : ""}>
              <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-4 px-3 py-4 sm:px-5">
                <RankNumber rank={entry.rank} />
                <div className="min-w-0 flex-1"><p title={entry.username} className={`min-w-0 truncate font-semibold ${isMe ? "text-violet-800 dark:text-violet-300" : ""}`}>{entry.username}</p><p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">{(entry as any).xp != null && <LevelBadge xp={(entry as any).xp} size="xs" />}{isMe && <span className="rounded-full bg-violet-600 px-1.5 py-px text-[8px] font-bold uppercase tracking-wider text-white">You</span>}{entry.gamesPlayed} game{entry.gamesPlayed !== 1 ? "s" : ""}</p></div>
                <div className="flex shrink-0 items-center gap-2"><div className="text-right"><p className="whitespace-nowrap text-lg font-black tabular-nums text-violet-700 dark:text-violet-300 sm:text-xl">{entry.totalPoints.toLocaleString()}</p><p className="mt-0.5 text-xs text-muted-foreground">pts</p></div></div>
              </div>
            </div>;
          })}</div>}
      </CardContent>
    </Card>
    <ColorFillScoringGuide />
  </div>;
}

const COLOR_BALLS_LEVEL_INFO = [
  { level: "Easy", board: "8×8 · 4 colors", par: "2:30", xp: 1, gems: 1 },
  { level: "Medium", board: "10×10 · 5 colors", par: "5:00", xp: 2, gems: 2 },
  { level: "Hard", board: "10×12 · 6 colors", par: "8:00", xp: 3, gems: 3 },
  { level: "Expert", board: "12×14 · 7 colors", par: "12:00", xp: 4, gems: 5 },
];

function ColorBallsScoringGuide() {
  const [open, setOpen] = useState(false);
  return (
    <div className="overflow-hidden rounded-2xl border border-rose-200/70 dark:border-rose-800/40">
      <button onClick={() => setOpen((value) => !value)} className="flex w-full items-center justify-between bg-card px-5 py-4 text-left transition-colors hover:bg-muted/40">
        <div>
          <p className="text-sm font-semibold">How Color Balls points &amp; XP are calculated</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Group size, speed, and move efficiency all count.</p>
        </div>
        {open ? <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />}
      </button>
      {open && (
        <div className="space-y-4 border-t border-border bg-muted px-5 py-4 text-sm">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {COLOR_BALLS_LEVEL_INFO.map((item) => (
              <div key={item.level} className="rounded-xl border border-border bg-background p-3">
                <p className="font-bold">{item.level}</p>
                <p className="mt-1 text-xs text-muted-foreground">{item.board}</p>
                <p className="text-xs text-muted-foreground">Par {item.par}</p>
                <p className="text-xs text-muted-foreground">{item.gems} 💎</p>
              </div>
            ))}
          </div>
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">XP &amp; gems by level</p>
            <div className="overflow-hidden rounded-xl border border-border text-xs">
              <div className="grid grid-cols-4 bg-muted-foreground/15 px-3 py-2 text-[10px] font-semibold text-muted-foreground"><span>Level</span><span className="text-center">XP</span><span className="text-center">Gems</span><span className="text-center">Par</span></div>
              {COLOR_BALLS_LEVEL_INFO.map((item, index) => (
                <div key={item.level} className={`grid grid-cols-4 px-3 py-2 ${index % 2 === 0 ? "bg-background" : "bg-muted/20"}`}>
                  <span className="font-semibold">{item.level} · {item.board}</span>
                  <span className="text-center font-semibold text-amber-600">{item.xp} XP</span>
                  <span className="text-center font-mono">{item.gems} 💎</span>
                  <span className="text-center font-mono">{item.par}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-lg border border-border bg-background px-4 py-3 text-[11px] text-muted-foreground">
            <p className="font-semibold text-foreground">Ranked points — leaderboards, challenges &amp; rewards</p>
            <p className="mt-1 font-mono leading-relaxed">points = round(Base × (0.60 + 0.40 × efficiency) × (1 + 0.10 × speedBonus + 0.10 × moveBonus) × penalties)</p>
            <p className="mt-1 leading-relaxed">Ranked bases Easy → Expert: {gameBasePoints("color-balls").join(" / ")} pts. Efficiency is board-clear progress (1 for a fully cleared board); speed and efficient pops/moves each add up to +10%. A cleared board normally scores 0.60–1.20× base; a partial board earns 25% × clear progress, any positive result has a 10-point floor, and zero progress scores 0. These ranked points feed leaderboards, challenges, XP and the points reward modal. Daily challenges use the same formula with today&apos;s shared puzzle.</p>
            <p className="mt-2 font-semibold text-foreground">Classic on-board score — board &amp; end panel only</p>
            <p className="mt-1 font-mono leading-relaxed">group n × (n − 1) + clear completion bonus</p>
            <p className="mt-1 leading-relaxed">The separate classic score shown on the board and end panel awards n × (n − 1) for each popped group of n balls, plus a clear completion bonus of 1,000 / 1,500 / 2,200 / 3,000 by level. This is the local game score only — it does not feed ranked leaderboard points.</p>
          </div>
        </div>
      )}
    </div>
  );
}

type ColorBallsLeaderboardEntry = { rank: number; profileId: number; username: string; avatar: string | null; xp: number; totalPoints: number; gamesPlayed: number };

function ColorBallsBoard({ myProfileId }: { myProfileId?: number }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["/api/color-balls-games/leaderboard"],
    queryFn: () => customFetch<ColorBallsLeaderboardEntry[]>("/api/color-balls-games/leaderboard"),
    refetchInterval: 60_000,
  });
  return <div className="space-y-5">
    <Card className="shadow-md border-rose-200/60 dark:border-rose-800/40">
      <CardHeader className="border-b bg-card pb-4"><CardTitle className="flex items-center gap-2 text-lg"><GameCover game="color-balls" className="h-7 w-7 rounded-lg object-cover ring-1 ring-black/5 dark:ring-white/10" /> Color Balls — All Levels</CardTitle></CardHeader>
      <CardContent className="p-0">
        {isLoading ? <div className="space-y-4 p-6">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          : isError ? <div className="p-10 text-center text-sm text-muted-foreground">Color Balls leaderboard could not be loaded. Please try again.</div>
          : !data?.length ? <div className="p-12 text-center text-muted-foreground"><LayoutGrid className="mx-auto mb-3 h-10 w-10 opacity-20" /><p className="font-medium">No completed Color Balls puzzles yet.</p><p className="mt-1 text-sm">Pop matching color groups and clear the board to claim the top spot.</p></div>
          : <div className="divide-y">{data.map((entry) => {
            const isMe = myProfileId !== undefined && entry.profileId === myProfileId;
            return <div key={entry.profileId} className={isMe ? "bg-rose-50/70 dark:bg-rose-950/20" : ""}>
              <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-4 px-3 py-4 sm:px-5">
                <RankNumber rank={entry.rank} />
                <div className="min-w-0 flex-1"><p title={entry.username} className={`min-w-0 truncate font-semibold ${isMe ? "text-rose-800 dark:text-rose-300" : ""}`}>{entry.username}</p><p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">{(entry as any).xp != null && <LevelBadge xp={(entry as any).xp} size="xs" />}{isMe && <span className="rounded-full bg-rose-600 px-1.5 py-px text-[8px] font-bold uppercase tracking-wider text-white">You</span>}{entry.gamesPlayed} game{entry.gamesPlayed !== 1 ? "s" : ""}</p></div>
                <div className="flex shrink-0 items-center gap-2"><div className="text-right"><p className="whitespace-nowrap text-lg font-black tabular-nums text-rose-700 dark:text-rose-300 sm:text-xl">{entry.totalPoints.toLocaleString()}</p><p className="mt-0.5 text-xs text-muted-foreground">pts</p></div></div>
              </div>
            </div>;
          })}</div>}
      </CardContent>
    </Card>
    <ColorBallsScoringGuide />
  </div>;
}

const TENS_LEVEL_INFO = [
  { level: "Easy", board: "6×6 · numbers 1–9", par: "2:00", xp: 1, gems: 1 },
  { level: "Medium", board: "8×8 · numbers 1–9", par: "4:00", xp: 2, gems: 2 },
  { level: "Hard", board: "10×10 · numbers 1–9", par: "6:00", xp: 3, gems: 3 },
  { level: "Expert", board: "10×12 · numbers 1–9", par: "9:00", xp: 4, gems: 5 },
];

function TensScoringGuide() {
  const [open, setOpen] = useState(false);
  return (
    <div className="overflow-hidden rounded-2xl border border-indigo-200/70 dark:border-indigo-800/40">
      <button onClick={() => setOpen((value) => !value)} className="flex w-full items-center justify-between bg-card px-5 py-4 text-left transition-colors hover:bg-muted/40">
        <div>
          <p className="text-sm font-semibold">How Tens points &amp; XP are calculated</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Chain length, speed, and move efficiency all count.</p>
        </div>
        {open ? <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />}
      </button>
      {open && (
        <div className="space-y-4 border-t border-border bg-muted px-5 py-4 text-sm">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {TENS_LEVEL_INFO.map((item) => (
              <div key={item.level} className="rounded-xl border border-border bg-background p-3">
                <p className="font-bold">{item.level}</p>
                <p className="mt-1 text-xs text-muted-foreground">{item.board}</p>
                <p className="text-xs text-muted-foreground">Par {item.par}</p>
                <p className="text-xs text-muted-foreground">{item.gems} 💎</p>
              </div>
            ))}
          </div>
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">XP &amp; gems by level</p>
            <div className="overflow-hidden rounded-xl border border-border text-xs">
              <div className="grid grid-cols-4 bg-muted-foreground/15 px-3 py-2 text-[10px] font-semibold text-muted-foreground"><span>Level</span><span className="text-center">XP</span><span className="text-center">Gems</span><span className="text-center">Par</span></div>
              {TENS_LEVEL_INFO.map((item, index) => (
                <div key={item.level} className={`grid grid-cols-4 px-3 py-2 ${index % 2 === 0 ? "bg-background" : "bg-muted/20"}`}>
                  <span className="font-semibold">{item.level} · {item.board}</span>
                  <span className="text-center font-semibold text-amber-600">{item.xp} XP</span>
                  <span className="text-center font-mono">{item.gems} 💎</span>
                  <span className="text-center font-mono">{item.par}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-lg border border-border bg-background px-4 py-3 text-[11px] text-muted-foreground">
            <p className="font-semibold text-foreground">Ranked points — leaderboards, challenges &amp; rewards</p>
            <p className="mt-1 font-mono leading-relaxed">points = round(Base × (0.60 + 0.40 × efficiency) × (1 + 0.10 × speedBonus + 0.10 × moveBonus) × penalties)</p>
            <p className="mt-1 leading-relaxed">Ranked bases Easy → Expert: {gameBasePoints("tens").join(" / ")} pts. Efficiency is board-clear progress (1 for a fully cleared board); speed and efficient chains/paths each add up to +10%. A cleared board normally scores 0.60–1.20× base; a partial board earns 25% × clear progress, any positive result has a 10-point floor, and zero progress scores 0. One shuffle per game is included. These ranked points feed leaderboards, challenges, XP and the points reward modal. Daily challenges use the same formula with today&apos;s shared board.</p>
            <p className="mt-2 font-semibold text-foreground">Classic on-board score — board &amp; end panel only</p>
            <p className="mt-1 font-mono leading-relaxed">chain length n × 10 + clear completion bonus</p>
            <p className="mt-1 leading-relaxed">The separate classic score shown on the board and end panel awards n × 10 for each cleared chain of n numbers, plus a clear completion bonus of 1,000 / 1,500 / 2,200 / 3,000 by level. This is the local game score only — it does not feed ranked leaderboard points.</p>
          </div>
        </div>
      )}
    </div>
  );
}

type TensLeaderboardEntry = { rank: number; profileId: number; username: string; avatar: string | null; xp: number; totalPoints: number; gamesPlayed: number };

function TensBoard({ myProfileId }: { myProfileId?: number }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["/api/tens-games/leaderboard"],
    queryFn: () => customFetch<TensLeaderboardEntry[]>("/api/tens-games/leaderboard"),
    refetchInterval: 60_000,
  });
  return <div className="space-y-5">
    <Card className="shadow-md border-indigo-200/60 dark:border-indigo-800/40">
      <CardHeader className="border-b bg-card pb-4"><CardTitle className="flex items-center gap-2 text-lg"><GameCover game="tens" className="h-7 w-7 rounded-lg object-cover ring-1 ring-black/5 dark:ring-white/10" /> Tens — All Levels</CardTitle></CardHeader>
      <CardContent className="p-0">
        {isLoading ? <div className="space-y-4 p-6">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          : isError ? <div className="p-10 text-center text-sm text-muted-foreground">Tens leaderboard could not be loaded. Please try again.</div>
          : !data?.length ? <div className="p-12 text-center text-muted-foreground"><LayoutGrid className="mx-auto mb-3 h-10 w-10 opacity-20" /><p className="font-medium">No completed Tens games yet.</p><p className="mt-1 text-sm">Connect adjacent numbers that total 10 and clear the board to claim the top spot.</p></div>
          : <div className="divide-y">{data.map((entry) => {
            const isMe = myProfileId !== undefined && entry.profileId === myProfileId;
            return <div key={entry.profileId} className={isMe ? "bg-indigo-50/70 dark:bg-indigo-950/20" : ""}>
              <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-4 px-3 py-4 sm:px-5">
                <RankNumber rank={entry.rank} />
                <div className="min-w-0 flex-1"><p title={entry.username} className={`min-w-0 truncate font-semibold ${isMe ? "text-indigo-800 dark:text-indigo-300" : ""}`}>{entry.username}</p><p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">{(entry as any).xp != null && <LevelBadge xp={(entry as any).xp} size="xs" />}{isMe && <span className="rounded-full bg-indigo-600 px-1.5 py-px text-[8px] font-bold uppercase tracking-wider text-white">You</span>}{entry.gamesPlayed} game{entry.gamesPlayed !== 1 ? "s" : ""}</p></div>
                <div className="flex shrink-0 items-center gap-2"><div className="text-right"><p className="whitespace-nowrap text-lg font-black tabular-nums text-indigo-700 dark:text-indigo-300 sm:text-xl">{entry.totalPoints.toLocaleString()}</p><p className="mt-0.5 text-xs text-muted-foreground">pts</p></div></div>
              </div>
            </div>;
          })}</div>}
      </CardContent>
    </Card>
    <TensScoringGuide />
  </div>;
}

const CROSSWORD_LEVEL_INFO = [
  { level: "Easy", board: "7×7 · 5 words", par: "3:00", xp: 1, gems: 1 },
  { level: "Medium", board: "9×9 · 8 words", par: "5:00", xp: 2, gems: 2 },
  { level: "Hard", board: "11×11 · 11 words · reverse", par: "8:00", xp: 3, gems: 3 },
  { level: "Expert", board: "13×13 · 15 words · reverse", par: "12:00", xp: 4, gems: 5 },
];

function CrosswordScoringGuide() {
  const [open, setOpen] = useState(false);
  return (
    <div className="overflow-hidden rounded-2xl border border-amber-200/70 dark:border-amber-800/40">
      <button onClick={() => setOpen((value) => !value)} className="flex w-full items-center justify-between bg-card px-5 py-4 text-left transition-colors hover:bg-muted/40">
        <div>
          <p className="text-sm font-semibold">How Crossword points &amp; XP are calculated</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Solve speed, accuracy, and move efficiency all count.</p>
        </div>
        {open ? <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />}
      </button>
      {open && (
        <div className="space-y-4 border-t border-border bg-muted px-5 py-4 text-sm">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {CROSSWORD_LEVEL_INFO.map((item) => (
              <div key={item.level} className="rounded-xl border border-border bg-background p-3">
                <p className="font-bold">{item.level}</p>
                <p className="mt-1 text-xs text-muted-foreground">{item.board}</p>
                <p className="text-xs text-muted-foreground">Par {item.par}</p>
                <p className="text-xs text-muted-foreground">{item.gems} 💎</p>
              </div>
            ))}
          </div>
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">XP &amp; gems by level</p>
            <div className="overflow-hidden rounded-xl border border-border text-xs">
              <div className="grid grid-cols-4 bg-muted-foreground/15 px-3 py-2 text-[10px] font-semibold text-muted-foreground"><span>Level</span><span className="text-center">XP</span><span className="text-center">Gems</span><span className="text-center">Par</span></div>
              {CROSSWORD_LEVEL_INFO.map((item, index) => (
                <div key={item.level} className={`grid grid-cols-4 px-3 py-2 ${index % 2 === 0 ? "bg-background" : "bg-muted/20"}`}>
                  <span className="font-semibold">{item.level} · {item.board}</span>
                  <span className="text-center font-semibold text-amber-600">{item.xp} XP</span>
                  <span className="text-center font-mono">{item.gems} 💎</span>
                  <span className="text-center font-mono">{item.par}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-lg border border-border bg-background px-4 py-3 text-[11px] text-muted-foreground">
            <p className="font-semibold text-foreground">Score formula</p>
            <p className="mt-1 font-mono leading-relaxed">points = round(Base × (0.60 + 0.40 × efficiency) × (1 + 0.10 × speedBonus + 0.10 × moveBonus) × penalties)</p>
            <p className="mt-1 leading-relaxed">Fill every numbered square with the correct letters to solve the puzzle; a full solve has efficiency 1. Finishing under par and making efficient entries each add up to +10%; par moves scale with the number of words. A full solve normally scores 0.60–1.20× base; a partial puzzle earns 25% × word progress, but only full solves award XP, gems, and achievements. A hint reveals one correct letter. Every Standard and Daily game generates a fresh layout from the seed with new words and clues. Any positive score has a 10-point floor; zero progress scores 0.</p>
          </div>
        </div>
      )}
    </div>
  );
}

type CrosswordLeaderboardEntry = { rank: number; profileId: number; username: string; avatar: string | null; xp: number; totalPoints: number; gamesPlayed: number };

function CrosswordBoard({ myProfileId }: { myProfileId?: number }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["/api/crossword-games/leaderboard"],
    queryFn: () => customFetch<CrosswordLeaderboardEntry[]>("/api/crossword-games/leaderboard"),
    refetchInterval: 60_000,
  });
  return <div className="space-y-5">
    <Card className="shadow-md border-amber-200/60 dark:border-amber-800/40">
      <CardHeader className="border-b bg-card pb-4"><CardTitle className="flex items-center gap-2 text-lg"><GameCover game="crossword" className="h-7 w-7 rounded-lg object-cover ring-1 ring-black/5 dark:ring-white/10" /> Crossword — All Levels</CardTitle></CardHeader>
      <CardContent className="p-0">
        {isLoading ? <div className="space-y-4 p-6">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          : isError ? <div className="p-10 text-center text-sm text-muted-foreground">Crossword leaderboard could not be loaded. Please try again.</div>
          : !data?.length ? <div className="p-12 text-center text-muted-foreground"><LayoutGrid className="mx-auto mb-3 h-10 w-10 opacity-20" /><p className="font-medium">No completed Crossword puzzles yet.</p><p className="mt-1 text-sm">Fill the numbered grid from the clues to claim the top spot.</p></div>
          : <div className="divide-y">{data.map((entry) => {
            const isMe = myProfileId !== undefined && entry.profileId === myProfileId;
            return <div key={entry.profileId} className={isMe ? "bg-amber-50/70 dark:bg-amber-950/20" : ""}>
              <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-4 px-3 py-4 sm:px-5">
                <RankNumber rank={entry.rank} />
                <div className="min-w-0 flex-1"><p title={entry.username} className={`min-w-0 truncate font-semibold ${isMe ? "text-amber-800 dark:text-amber-300" : ""}`}>{entry.username}</p><p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">{(entry as any).xp != null && <LevelBadge xp={(entry as any).xp} size="xs" />}{isMe && <span className="rounded-full bg-amber-600 px-1.5 py-px text-[8px] font-bold uppercase tracking-wider text-white">You</span>}{entry.gamesPlayed} game{entry.gamesPlayed !== 1 ? "s" : ""}</p></div>
                <div className="flex shrink-0 items-center gap-2"><div className="text-right"><p className="whitespace-nowrap text-lg font-black tabular-nums text-amber-700 dark:text-amber-300 sm:text-xl">{entry.totalPoints.toLocaleString()}</p><p className="mt-0.5 text-xs text-muted-foreground">pts</p></div></div>
              </div>
            </div>;
          })}</div>}
      </CardContent>
    </Card>
    <CrosswordScoringGuide />
  </div>;
}

const NUMBER_SEARCH_LEVEL_INFO = [
  { level: "Easy", board: "6×6 · 5 sequences · 3 digits", par: "2:00", xp: 1, gems: 1 },
  { level: "Medium", board: "8×8 · 7 sequences · 3–4 digits", par: "4:00", xp: 1, gems: 2 },
  { level: "Hard", board: "10×10 · 9 sequences · 4–5 digits", par: "7:00", xp: 2, gems: 3 },
  { level: "Expert", board: "12×12 · 12 sequences · 4–6 digits", par: "12:00", xp: 3, gems: 4 },
];

function NumberSearchScoringGuide() {
  const [open, setOpen] = useState(false);
  return (
    <div className="overflow-hidden rounded-2xl border border-emerald-200/70 dark:border-emerald-800/40">
      <button onClick={() => setOpen((value) => !value)} className="flex w-full items-center justify-between bg-card px-5 py-4 text-left transition-colors hover:bg-muted/40">
        <div>
          <p className="text-sm font-semibold">How Number Search points &amp; XP are calculated</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Difficulty, speed, tries, and hints all count.</p>
        </div>
        {open ? <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />}
      </button>
      {open && (
        <div className="space-y-4 border-t border-border bg-muted px-5 py-4 text-sm">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {NUMBER_SEARCH_LEVEL_INFO.map((item) => (
              <div key={item.level} className="rounded-xl border border-border bg-background p-3">
                <p className="font-bold">{item.level}</p>
                <p className="mt-1 text-xs text-muted-foreground">{item.board}</p>
                <p className="text-xs text-muted-foreground">Par {item.par}</p>
                <p className="text-xs text-muted-foreground">{item.gems} 💎</p>
              </div>
            ))}
          </div>
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">XP &amp; gems by level</p>
            <div className="overflow-hidden rounded-xl border border-border text-xs">
              <div className="grid grid-cols-4 bg-muted-foreground/15 px-3 py-2 text-[10px] font-semibold text-muted-foreground"><span>Level</span><span className="text-center">XP</span><span className="text-center">Gems</span><span className="text-center">Par</span></div>
              {NUMBER_SEARCH_LEVEL_INFO.map((item, index) => (
                <div key={item.level} className={`grid grid-cols-4 px-3 py-2 ${index % 2 === 0 ? "bg-background" : "bg-muted/20"}`}>
                  <span className="font-semibold">{item.level} · {item.board}</span>
                  <span className="text-center font-semibold text-emerald-600">{item.xp} XP</span>
                  <span className="text-center font-mono">{item.gems} 💎</span>
                  <span className="text-center font-mono">{item.par}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-lg border border-border bg-background px-4 py-3 text-[11px] text-muted-foreground">
            <p className="font-semibold text-foreground">Score formula</p>
            <p className="mt-1 font-mono leading-relaxed">points = round(Base × (0.60 + 0.40 × efficiency) × (1 + 0.10 × speedBonus + 0.10 × moveBonus) × penalties)</p>
            <p className="mt-1 leading-relaxed">Drag across the 0–9 grid to find every hidden number sequence. Efficiency is the share of sequences found; speed and selection efficiency each add up to +10%. Each selection try beyond the expected sequence count costs 2.5% (penalty floor 45%), and each hint costs 20% (floor 60%). Easy and Medium hide sequences left-to-right and top-to-bottom; Hard and Expert use all eight directions. A completed board normally scores 0.60–1.20× base; an incomplete board earns 25% × sequences-found progress, any positive result has a 10-point floor, and zero progress scores 0.</p>
          </div>
        </div>
      )}
    </div>
  );
}

const NUMBER_PATH_LEVEL_INFO = [
  { level: "Easy", board: "5×5 · numbers 1–5", par: "2:00", xp: 1, gems: 1 },
  { level: "Medium", board: "6×6 · numbers 1–6", par: "4:00", xp: 2, gems: 2 },
  { level: "Hard", board: "7×7 · numbers 1–8", par: "7:00", xp: 3, gems: 3 },
  { level: "Expert", board: "8×8 · numbers 1–10", par: "12:00", xp: 4, gems: 5 },
];

function NumberPathScoringGuide() {
  const [open, setOpen] = useState(false);
  return (
    <div className="overflow-hidden rounded-2xl border border-indigo-200/70 dark:border-indigo-800/40">
      <button onClick={() => setOpen((value) => !value)} className="flex w-full items-center justify-between bg-card px-5 py-4 text-left transition-colors hover:bg-muted/40">
        <div>
          <p className="text-sm font-semibold">How Number Path points &amp; XP are calculated</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Difficulty, speed, resets, and hints all count.</p>
        </div>
        {open ? <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />}
      </button>
      {open && (
        <div className="space-y-4 border-t border-border bg-muted px-5 py-4 text-sm">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {NUMBER_PATH_LEVEL_INFO.map((item) => (
              <div key={item.level} className="rounded-xl border border-border bg-background p-3">
                <p className="font-bold">{item.level}</p>
                <p className="mt-1 text-xs text-muted-foreground">{item.board}</p>
                <p className="text-xs text-muted-foreground">Par {item.par}</p>
                <p className="text-xs text-muted-foreground">{item.gems} 💎</p>
              </div>
            ))}
          </div>
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">XP &amp; gems by level</p>
            <div className="overflow-hidden rounded-xl border border-border text-xs">
              <div className="grid grid-cols-4 bg-muted-foreground/15 px-3 py-2 text-[10px] font-semibold text-muted-foreground"><span>Level</span><span className="text-center">XP</span><span className="text-center">Gems</span><span className="text-center">Par</span></div>
              {NUMBER_PATH_LEVEL_INFO.map((item, index) => (
                <div key={item.level} className={`grid grid-cols-4 px-3 py-2 ${index % 2 === 0 ? "bg-background" : "bg-muted/20"}`}>
                  <span className="font-semibold">{item.level} · {item.board}</span>
                  <span className="text-center font-semibold text-indigo-600">{item.xp} XP</span>
                  <span className="text-center font-mono">{item.gems} 💎</span>
                  <span className="text-center font-mono">{item.par}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-lg border border-border bg-background px-4 py-3 text-[11px] text-muted-foreground">
            <p className="font-semibold text-foreground">Score formula</p>
            <p className="mt-1 font-mono leading-relaxed">points = round(Base × (0.60 + 0.40 × efficiency) × (1 + 0.10 × speedBonus + 0.10 × moveBonus) × penalties)</p>
            <p className="mt-1 leading-relaxed">Draw one continuous path from 1 to the last number that covers every cell of the grid. A complete path has efficiency 1; speed and path efficiency each add up to +10%. Each reset beyond the free allowance costs 5% (penalty floor 45%), and each hint costs 20% (floor 60%). A completed path normally scores 0.60–1.20× base; an incomplete path earns 25% × cell-coverage progress, any positive result has a 10-point floor, and zero progress scores 0.</p>
          </div>
        </div>
      )}
    </div>
  );
}

type NumberPathLeaderboardEntry = { rank: number; profileId: number; username: string; avatar: string | null; xp: number; totalPoints: number; gamesPlayed: number };

function NumberPathBoard({ myProfileId }: { myProfileId?: number }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["/api/number-path-games/leaderboard"],
    queryFn: () => customFetch<NumberPathLeaderboardEntry[]>("/api/number-path-games/leaderboard"),
    refetchInterval: 60_000,
  });
  return <div className="space-y-5">
    <Card className="shadow-md border-indigo-200/60 dark:border-indigo-800/40">
      <CardHeader className="border-b bg-card pb-4"><CardTitle className="flex items-center gap-2 text-lg"><GameCover game="number-path" className="h-7 w-7 rounded-lg object-cover ring-1 ring-black/5 dark:ring-white/10" /> Number Path — All Levels</CardTitle></CardHeader>
      <CardContent className="p-0">
        {isLoading ? <div className="space-y-4 p-6">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          : isError ? <div className="p-10 text-center text-sm text-muted-foreground">Number Path leaderboard could not be loaded. Please try again.</div>
          : !data?.length ? <div className="p-12 text-center text-muted-foreground"><LayoutGrid className="mx-auto mb-3 h-10 w-10 opacity-20" /><p className="font-medium">No completed Number Path games yet.</p><p className="mt-1 text-sm">Connect 1 to the last number and cover every cell to claim the top spot.</p></div>
          : <div className="divide-y">{data.map((entry) => {
            const isMe = myProfileId !== undefined && entry.profileId === myProfileId;
            return <div key={entry.profileId} className={isMe ? "bg-indigo-50/70 dark:bg-indigo-950/20" : ""}>
              <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-4 px-3 py-4 sm:px-5">
                <RankNumber rank={entry.rank} />
                <div className="min-w-0 flex-1"><p title={entry.username} className={`min-w-0 truncate font-semibold ${isMe ? "text-indigo-800 dark:text-indigo-300" : ""}`}>{entry.username}</p><p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">{(entry as any).xp != null && <LevelBadge xp={(entry as any).xp} size="xs" />}{isMe && <span className="rounded-full bg-indigo-600 px-1.5 py-px text-[8px] font-bold uppercase tracking-wider text-white">You</span>}{entry.gamesPlayed} game{entry.gamesPlayed !== 1 ? "s" : ""}</p></div>
                <div className="flex shrink-0 items-center gap-2"><div className="text-right"><p className="whitespace-nowrap text-lg font-black tabular-nums text-indigo-700 dark:text-indigo-300 sm:text-xl">{entry.totalPoints.toLocaleString()}</p><p className="mt-0.5 text-xs text-muted-foreground">pts</p></div></div>
              </div>
            </div>;
          })}</div>}
      </CardContent>
    </Card>
    <NumberPathScoringGuide />
  </div>;
}

const COLOR_CONNECT_LEVEL_INFO = [
  { level: "Easy", board: "4 color pairs", par: "2:00", xp: COLOR_CONNECT_LEVELS.easy.xp, gems: COLOR_CONNECT_LEVELS.easy.gems },
  { level: "Medium", board: "5 color pairs", par: "4:00", xp: COLOR_CONNECT_LEVELS.medium.xp, gems: COLOR_CONNECT_LEVELS.medium.gems },
  { level: "Hard", board: "6 color pairs", par: "7:00", xp: COLOR_CONNECT_LEVELS.hard.xp, gems: COLOR_CONNECT_LEVELS.hard.gems },
  { level: "Expert", board: "7 color pairs", par: "12:00", xp: COLOR_CONNECT_LEVELS.expert.xp, gems: COLOR_CONNECT_LEVELS.expert.gems },
];

function ColorConnectScoringGuide() {
  const [open, setOpen] = useState(false);
  return (
    <div className="overflow-hidden rounded-2xl border border-purple-200/70 dark:border-purple-800/40">
      <button onClick={() => setOpen((value) => !value)} className="flex w-full items-center justify-between bg-card px-5 py-4 text-left transition-colors hover:bg-muted/40">
        <div>
          <p className="text-sm font-semibold">How Color Connect points &amp; XP are calculated</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Difficulty, speed, resets, and hints all count.</p>
        </div>
        {open ? <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />}
      </button>
      {open && (
        <div className="space-y-4 border-t border-border bg-muted px-5 py-4 text-sm">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {COLOR_CONNECT_LEVEL_INFO.map((item) => (
              <div key={item.level} className="rounded-xl border border-border bg-background p-3">
                <p className="font-bold">{item.level}</p>
                <p className="mt-1 text-xs text-muted-foreground">{item.board}</p>
                <p className="text-xs text-muted-foreground">Par {item.par}</p>
                <p className="text-xs text-muted-foreground">{item.gems} 💎</p>
              </div>
            ))}
          </div>
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">XP &amp; gems by level</p>
            <div className="overflow-hidden rounded-xl border border-border text-xs">
              <div className="grid grid-cols-4 bg-muted-foreground/15 px-3 py-2 text-[10px] font-semibold text-muted-foreground"><span>Level</span><span className="text-center">XP</span><span className="text-center">Gems</span><span className="text-center">Par</span></div>
              {COLOR_CONNECT_LEVEL_INFO.map((item, index) => (
                <div key={item.level} className={`grid grid-cols-4 px-3 py-2 ${index % 2 === 0 ? "bg-background" : "bg-muted/20"}`}>
                  <span className="font-semibold">{item.level} · {item.board}</span>
                  <span className="text-center font-semibold text-purple-600">{item.xp} XP</span>
                  <span className="text-center font-mono">{item.gems} 💎</span>
                  <span className="text-center font-mono">{item.par}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-lg border border-border bg-background px-4 py-3 text-[11px] text-muted-foreground">
            <p className="font-semibold text-foreground">Score formula</p>
            <p className="mt-1 font-mono leading-relaxed">points = round(Base × (0.60 + 0.40 × efficiency) × (1 + 0.10 × speedBonus + 0.10 × moveBonus) × penalties)</p>
            <p className="mt-1 leading-relaxed">Connect every pair of matching colored dots with free-style non-crossing lines — dots sit on opposite edges, top/bottom or left/right. A completed board has efficiency 1; speed and connection efficiency each add up to +10%. Each reset beyond the free allowance costs 5% (penalty floor 45%), and each hint costs 20% (floor 60%). A completed board normally scores 0.60–1.20× base; an incomplete board earns 25% × pairs-connected progress, any positive result has a 10-point floor, and zero progress scores 0.</p>
          </div>
        </div>
      )}
    </div>
  );
}

type ColorConnectLeaderboardEntry = { rank: number; profileId: number; username: string; avatar: string | null; xp: number; totalPoints: number; gamesPlayed: number };

function ColorConnectBoard({ myProfileId }: { myProfileId?: number }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["/api/color-connect-games/leaderboard"],
    queryFn: () => customFetch<ColorConnectLeaderboardEntry[]>("/api/color-connect-games/leaderboard"),
    refetchInterval: 60_000,
  });
  return <div className="space-y-5">
    <Card className="shadow-md border-purple-200/60 dark:border-purple-800/40">
      <CardHeader className="border-b bg-card pb-4"><CardTitle className="flex items-center gap-2 text-lg"><GameCover game="color-connect" className="h-7 w-7 rounded-lg object-cover ring-1 ring-black/5 dark:ring-white/10" /> Color Connect — All Levels</CardTitle></CardHeader>
      <CardContent className="p-0">
        {isLoading ? <div className="space-y-4 p-6">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          : isError ? <div className="p-10 text-center text-sm text-muted-foreground">Color Connect leaderboard could not be loaded. Please try again.</div>
          : !data?.length ? <div className="p-12 text-center text-muted-foreground"><LayoutGrid className="mx-auto mb-3 h-10 w-10 opacity-20" /><p className="font-medium">No completed Color Connect games yet.</p><p className="mt-1 text-sm">Draw a free-style line between every matching color pair to claim the top spot.</p></div>
          : <div className="divide-y">{data.map((entry) => {
            const isMe = myProfileId !== undefined && entry.profileId === myProfileId;
            return <div key={entry.profileId} className={isMe ? "bg-purple-50/70 dark:bg-purple-950/20" : ""}>
              <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-4 px-3 py-4 sm:px-5">
                <RankNumber rank={entry.rank} />
                <div className="min-w-0 flex-1"><p title={entry.username} className={`min-w-0 truncate font-semibold ${isMe ? "text-purple-800 dark:text-purple-300" : ""}`}>{entry.username}</p><p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">{(entry as any).xp != null && <LevelBadge xp={(entry as any).xp} size="xs" />}{isMe && <span className="rounded-full bg-purple-600 px-1.5 py-px text-[8px] font-bold uppercase tracking-wider text-white">You</span>}{entry.gamesPlayed} game{entry.gamesPlayed !== 1 ? "s" : ""}</p></div>
                <div className="flex shrink-0 items-center gap-2"><div className="text-right"><p className="whitespace-nowrap text-lg font-black tabular-nums text-purple-700 dark:text-purple-300 sm:text-xl">{entry.totalPoints.toLocaleString()}</p><p className="mt-0.5 text-xs text-muted-foreground">pts</p></div></div>
              </div>
            </div>;
          })}</div>}
      </CardContent>
    </Card>
    <ColorConnectScoringGuide />
  </div>;
}

const TYPING_RUSH_LEVEL_INFO = (["easy", "medium", "hard", "expert"] as const).map((difficulty) => {
  const level = TYPING_RUSH_LEVELS[difficulty];
  const minutes = Math.floor(level.durationSeconds / 60);
  const seconds = String(level.durationSeconds % 60).padStart(2, "0");
  return {
    level: level.label,
    board: level.description,
    par: minutes + ":" + seconds,
    unit: level.unitPoints,
    accuracy: Math.round(level.accuracyFloor * 100),
    xp: level.xp,
    gems: level.gems,
  };
});

function TypingRushScoringGuide() {
  const [open, setOpen] = useState(false);
  return (
    <div className="overflow-hidden rounded-2xl border border-sky-200/70 dark:border-sky-800/40">
      <button onClick={() => setOpen((value) => !value)} className="flex w-full items-center justify-between bg-card px-5 py-4 text-left transition-colors hover:bg-muted/40">
        <div>
          <p className="text-sm font-semibold">How Typing Rush points &amp; XP are calculated</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Prompts completed, accuracy, speed, and hints all count.</p>
        </div>
        {open ? <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />}
      </button>
      {open && (
        <div className="space-y-4 border-t border-border bg-muted px-5 py-4 text-sm">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {TYPING_RUSH_LEVEL_INFO.map((item) => (
              <div key={item.level} className="rounded-xl border border-border bg-background p-3">
                <p className="font-bold">{item.level}</p>
                <p className="mt-1 text-xs text-muted-foreground">{item.board}</p>
                <p className="text-xs text-muted-foreground">Timer {item.par}</p>
                <p className="text-xs text-muted-foreground">{item.gems} 💎</p>
              </div>
            ))}
          </div>
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">XP, gems &amp; scoring by level</p>
            <div className="overflow-hidden rounded-xl border border-border text-xs">
              <div className="grid grid-cols-5 bg-muted-foreground/15 px-3 py-2 text-[10px] font-semibold text-muted-foreground"><span>Level</span><span className="text-center">Timer</span><span className="text-center">Base pts</span><span className="text-center">XP</span><span className="text-center">Gems</span></div>
              {TYPING_RUSH_LEVEL_INFO.map((item, index) => (
                <div key={item.level} className={`grid grid-cols-5 px-3 py-2 ${index % 2 === 0 ? "bg-background" : "bg-muted/20"}`}>
                  <span className="font-semibold">{item.level} · {item.board}</span>
                  <span className="text-center font-mono">{item.par}</span>
                  <span className="text-center font-mono">{gameBasePoints("typing-rush")[index]}</span>
                  <span className="text-center font-semibold text-sky-600">{item.xp} XP</span>
                  <span className="text-center font-mono">{item.gems} 💎</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-lg border border-border bg-background px-4 py-3 text-[11px] text-muted-foreground">
            <p className="font-semibold text-foreground">Score formula</p>
            <p className="mt-1 font-mono leading-relaxed">points = round(Base × (0.60 + 0.40 × efficiency) × (1 + 0.10 × speedBonus) × hintPenalty),&nbsp; efficiency = 0.6 × prompt progress + 0.4 × accuracy</p>
            <p className="mt-1 leading-relaxed">Prompt completion and typing accuracy set efficiency: 0.6 × (prompts completed ÷ target) + 0.4 × character accuracy. Finishing every target prompt before the timer ends enables the speed bonus, worth up to +10%; each time hint costs 10% (penalty floor 70%). A full clear normally scores 0.60–1.20× base, and partial sessions score through the same efficiency curve. Any positive result has a 10-point floor, while zero completed prompts scores 0. The old additive unit-points-plus-characters formula and its 5,000+ point totals are gone — Typing Rush now uses the same base curve as every other game.</p>
          </div>
        </div>
      )}
    </div>
  );
}

type TypingRushLeaderboardEntry = { rank: number; profileId: number; username: string; avatar: string | null; xp: number; totalPoints: number; gamesPlayed: number };

function TypingRushBoard({ myProfileId }: { myProfileId?: number }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["/api/typing-rush-games/leaderboard"],
    queryFn: () => customFetch<TypingRushLeaderboardEntry[]>("/api/typing-rush-games/leaderboard"),
    refetchInterval: 60_000,
  });
  return <div className="space-y-5">
    <Card className="shadow-md border-sky-200/60 dark:border-sky-800/40">
      <CardHeader className="border-b bg-card pb-4"><CardTitle className="flex items-center gap-2 text-lg"><GameCover game="typing-rush" className="h-7 w-7 rounded-lg object-cover ring-1 ring-black/5 dark:ring-white/10" /> Typing Rush — All Levels</CardTitle></CardHeader>
      <CardContent className="p-0">
        {isLoading ? <div className="space-y-4 p-6">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          : isError ? <div className="p-10 text-center text-sm text-muted-foreground">Typing Rush leaderboard could not be loaded. Please try again.</div>
          : !data?.length ? <div className="p-12 text-center text-muted-foreground"><LayoutGrid className="mx-auto mb-3 h-10 w-10 opacity-20" /><p className="font-medium">No completed Typing Rush games yet.</p><p className="mt-1 text-sm">Finish a round to claim the top spot.</p></div>
          : <div className="divide-y">{data.map((entry) => {
            const isMe = myProfileId !== undefined && entry.profileId === myProfileId;
            return <div key={entry.profileId} className={isMe ? "bg-sky-50/70 dark:bg-sky-950/20" : ""}>
              <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-4 px-3 py-4 sm:px-5">
                <RankNumber rank={entry.rank} />
                <div className="min-w-0 flex-1"><p title={entry.username} className={`min-w-0 truncate font-semibold ${isMe ? "text-sky-800 dark:text-sky-300" : ""}`}>{entry.username}</p><p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">{(entry as any).xp != null && <LevelBadge xp={(entry as any).xp} size="xs" />}{isMe && <span className="rounded-full bg-sky-600 px-1.5 py-px text-[8px] font-bold uppercase tracking-wider text-white">You</span>}{entry.gamesPlayed} game{entry.gamesPlayed !== 1 ? "s" : ""}</p></div>
                <div className="flex shrink-0 items-center gap-2"><div className="text-right"><p className="whitespace-nowrap text-lg font-black tabular-nums text-sky-700 dark:text-sky-300 sm:text-xl">{entry.totalPoints.toLocaleString()}</p><p className="mt-0.5 text-xs text-muted-foreground">pts</p></div></div>
              </div>
            </div>;
          })}</div>}
      </CardContent>
    </Card>
    <TypingRushScoringGuide />
  </div>;
}

const MASTERMIND_LEVEL_INFO = [
  { level: "Easy", board: "4 pegs · 4 symbols · 12 tries", par: "2:00", xp: MASTERMIND_LEVELS.easy.xp, gems: MASTERMIND_LEVELS.easy.gems },
  { level: "Medium", board: "4 pegs · 5 symbols · 12 tries", par: "3:00", xp: MASTERMIND_LEVELS.medium.xp, gems: MASTERMIND_LEVELS.medium.gems },
  { level: "Hard", board: "5 pegs · 6 symbols · 12 tries", par: "5:00", xp: MASTERMIND_LEVELS.hard.xp, gems: MASTERMIND_LEVELS.hard.gems },
  { level: "Expert", board: "5 pegs · 7 symbols · 12 tries", par: "7:00", xp: MASTERMIND_LEVELS.expert.xp, gems: MASTERMIND_LEVELS.expert.gems },
];

function MastermindScoringGuide() {
  const [open, setOpen] = useState(false);
  return (
    <div className="overflow-hidden rounded-2xl border border-rose-200/70 dark:border-rose-800/40">
      <button onClick={() => setOpen((value) => !value)} className="flex w-full items-center justify-between bg-card px-5 py-4 text-left transition-colors hover:bg-muted/40">
        <div>
          <p className="text-sm font-semibold">How Mastermind points &amp; XP are calculated</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Difficulty, fewer guesses, speed, and hints all count.</p>
        </div>
        {open ? <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />}
      </button>
      {open && (
        <div className="space-y-4 border-t border-border bg-muted px-5 py-4 text-sm">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {MASTERMIND_LEVEL_INFO.map((item) => (
              <div key={item.level} className="rounded-xl border border-border bg-background p-3">
                <p className="font-bold">{item.level}</p>
                <p className="mt-1 text-xs text-muted-foreground">{item.board}</p>
                <p className="text-xs text-muted-foreground">Par {item.par}</p>
                <p className="text-xs text-muted-foreground">{item.gems} 💎</p>
              </div>
            ))}
          </div>
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">XP &amp; gems by level</p>
            <div className="overflow-hidden rounded-xl border border-border text-xs">
              <div className="grid grid-cols-4 bg-muted-foreground/15 px-3 py-2 text-[10px] font-semibold text-muted-foreground"><span>Level</span><span className="text-center">XP</span><span className="text-center">Gems</span><span className="text-center">Par</span></div>
              {MASTERMIND_LEVEL_INFO.map((item, index) => (
                <div key={item.level} className={`grid grid-cols-4 px-3 py-2 ${index % 2 === 0 ? "bg-background" : "bg-muted/20"}`}>
                  <span className="font-semibold">{item.level} · {item.board}</span>
                  <span className="text-center font-semibold text-rose-600">{item.xp} XP</span>
                  <span className="text-center font-mono">{item.gems} 💎</span>
                  <span className="text-center font-mono">{item.par}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-lg border border-border bg-background px-4 py-3 text-[11px] text-muted-foreground">
            <p className="font-semibold text-foreground">Score formula</p>
            <p className="mt-1 font-mono leading-relaxed">points = round(Base × (0.60 + 0.40 × efficiency) × (1 + 0.10 × speedBonus + 0.10 × guessBonus) × hintPenalty)</p>
            <p className="mt-1 leading-relaxed">Deduce the hidden ordered code using exact (green) and misplaced (amber) feedback. Solving in fewer guesses raises the guess-efficiency bonus and beating par time raises the speed bonus; each can add up to +10%. Each hint costs 20% (penalty floor 40%). Only a cracked code scores — an unsolved code scores 0. A solve normally lands at 0.60–1.20× base, and any positive score has a 10-point floor.</p>
          </div>
        </div>
      )}
    </div>
  );
}

type MastermindLeaderboardEntry = { rank: number; profileId: number; username: string; avatar: string | null; xp: number; totalPoints: number; gamesPlayed: number };

function MastermindBoard({ myProfileId }: { myProfileId?: number }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["/api/mastermind-games/leaderboard"],
    queryFn: () => customFetch<MastermindLeaderboardEntry[]>("/api/mastermind-games/leaderboard"),
    refetchInterval: 60_000,
  });
  return <div className="space-y-5">
    <Card className="shadow-md border-rose-200/60 dark:border-rose-800/40">
      <CardHeader className="border-b bg-card pb-4"><CardTitle className="flex items-center gap-2 text-lg"><GameCover game="mastermind" className="h-7 w-7 rounded-lg object-cover ring-1 ring-black/5 dark:ring-white/10" /> Mastermind — All Levels</CardTitle></CardHeader>
      <CardContent className="p-0">
        {isLoading ? <div className="space-y-4 p-6">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          : isError ? <div className="p-10 text-center text-sm text-muted-foreground">Mastermind leaderboard could not be loaded. Please try again.</div>
          : !data?.length ? <div className="p-12 text-center text-muted-foreground"><LayoutGrid className="mx-auto mb-3 h-10 w-10 opacity-20" /><p className="font-medium">No completed Mastermind games yet.</p><p className="mt-1 text-sm">Crack the hidden code to claim the top spot.</p></div>
          : <div className="divide-y">{data.map((entry) => {
            const isMe = myProfileId !== undefined && entry.profileId === myProfileId;
            return <div key={entry.profileId} className={isMe ? "bg-rose-50/70 dark:bg-rose-950/20" : ""}>
              <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-4 px-3 py-4 sm:px-5">
                <RankNumber rank={entry.rank} />
                <div className="min-w-0 flex-1"><p title={entry.username} className={`min-w-0 truncate font-semibold ${isMe ? "text-rose-800 dark:text-rose-300" : ""}`}>{entry.username}</p><p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">{(entry as any).xp != null && <LevelBadge xp={(entry as any).xp} size="xs" />}{isMe && <span className="rounded-full bg-rose-600 px-1.5 py-px text-[8px] font-bold uppercase tracking-wider text-white">You</span>}{entry.gamesPlayed} game{entry.gamesPlayed !== 1 ? "s" : ""}</p></div>
                <div className="flex shrink-0 items-center gap-2"><div className="text-right"><p className="whitespace-nowrap text-lg font-black tabular-nums text-rose-700 dark:text-rose-300 sm:text-xl">{entry.totalPoints.toLocaleString()}</p><p className="mt-0.5 text-xs text-muted-foreground">pts</p></div></div>
              </div>
            </div>;
          })}</div>}
      </CardContent>
    </Card>
    <MastermindScoringGuide />
  </div>;
}

type NumberSearchLeaderboardEntry = { rank: number; profileId: number; username: string; avatar: string | null; xp: number; totalPoints: number; gamesPlayed: number };

function NumberSearchBoard({ myProfileId }: { myProfileId?: number }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["/api/number-search-games/leaderboard"],
    queryFn: () => customFetch<NumberSearchLeaderboardEntry[]>("/api/number-search-games/leaderboard"),
    refetchInterval: 60_000,
  });
  return <div className="space-y-5">
    <Card className="shadow-md border-emerald-200/60 dark:border-emerald-800/40">
      <CardHeader className="border-b bg-card pb-4"><CardTitle className="flex items-center gap-2 text-lg"><GameCover game="number-search" className="h-7 w-7 rounded-lg object-cover ring-1 ring-black/5 dark:ring-white/10" /> Number Search — All Levels</CardTitle></CardHeader>
      <CardContent className="p-0">
        {isLoading ? <div className="space-y-4 p-6">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          : isError ? <div className="p-10 text-center text-sm text-muted-foreground">Number Search leaderboard could not be loaded. Please try again.</div>
          : !data?.length ? <div className="p-12 text-center text-muted-foreground"><LayoutGrid className="mx-auto mb-3 h-10 w-10 opacity-20" /><p className="font-medium">No completed Number Search games yet.</p><p className="mt-1 text-sm">Find the hidden number sequences to claim the top spot.</p></div>
          : <div className="divide-y">{data.map((entry) => {
            const isMe = myProfileId !== undefined && entry.profileId === myProfileId;
            return <div key={entry.profileId} className={isMe ? "bg-emerald-50/70 dark:bg-emerald-950/20" : ""}>
              <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-4 px-3 py-4 sm:px-5">
                <RankNumber rank={entry.rank} />
                <div className="min-w-0 flex-1"><p title={entry.username} className={`min-w-0 truncate font-semibold ${isMe ? "text-emerald-800 dark:text-emerald-300" : ""}`}>{entry.username}</p><p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">{(entry as any).xp != null && <LevelBadge xp={(entry as any).xp} size="xs" />}{isMe && <span className="rounded-full bg-emerald-600 px-1.5 py-px text-[8px] font-bold uppercase tracking-wider text-white">You</span>}{entry.gamesPlayed} game{entry.gamesPlayed !== 1 ? "s" : ""}</p></div>
                <div className="flex shrink-0 items-center gap-2"><div className="text-right"><p className="whitespace-nowrap text-lg font-black tabular-nums text-emerald-700 dark:text-emerald-300 sm:text-xl">{entry.totalPoints.toLocaleString()}</p><p className="mt-0.5 text-xs text-muted-foreground">pts</p></div></div>
              </div>
            </div>;
          })}</div>}
      </CardContent>
    </Card>
    <NumberSearchScoringGuide />
  </div>;
}

const SHIKAKU_LEVEL_INFO = [
  { level: "Easy", board: "5×5 · 5 clues", par: "2:00", xp: 1, gems: 1 },
  { level: "Medium", board: "6×6 · 8 clues", par: "4:00", xp: 2, gems: 2 },
  { level: "Hard", board: "7×7 · 10 clues", par: "7:00", xp: 3, gems: 3 },
  { level: "Expert", board: "8×8 · 12 clues", par: "10:00", xp: 4, gems: 5 },
];

function ShikakuScoringGuide() {
  const [open, setOpen] = useState(false);
  return (
    <div className="overflow-hidden rounded-2xl border border-sky-200/70 dark:border-sky-800/40">
      <button onClick={() => setOpen((value) => !value)} className="flex w-full items-center justify-between bg-card px-5 py-4 text-left transition-colors hover:bg-muted/40">
        <div>
          <p className="text-sm font-semibold">How Shikaku points &amp; XP are calculated</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Solve speed and draw efficiency both count.</p>
        </div>
        {open ? <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />}
      </button>
      {open && (
        <div className="space-y-4 border-t border-border bg-muted px-5 py-4 text-sm">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {SHIKAKU_LEVEL_INFO.map((item) => (
              <div key={item.level} className="rounded-xl border border-border bg-background p-3">
                <p className="font-bold">{item.level}</p>
                <p className="mt-1 text-xs text-muted-foreground">{item.board}</p>
                <p className="text-xs text-muted-foreground">Par {item.par}</p>
                <p className="text-xs text-muted-foreground">{item.gems} 💎</p>
              </div>
            ))}
          </div>
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">XP &amp; gems by level</p>
            <div className="overflow-hidden rounded-xl border border-border text-xs">
              <div className="grid grid-cols-4 bg-muted-foreground/15 px-3 py-2 text-[10px] font-semibold text-muted-foreground"><span>Level</span><span className="text-center">XP</span><span className="text-center">Gems</span><span className="text-center">Par</span></div>
              {SHIKAKU_LEVEL_INFO.map((item, index) => (
                <div key={item.level} className={`grid grid-cols-4 px-3 py-2 ${index % 2 === 0 ? "bg-background" : "bg-muted/20"}`}>
                  <span className="font-semibold">{item.level} · {item.board}</span>
                  <span className="text-center font-semibold text-amber-600">{item.xp} XP</span>
                  <span className="text-center font-mono">{item.gems} 💎</span>
                  <span className="text-center font-mono">{item.par}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-lg border border-border bg-background px-4 py-3 text-[11px] text-muted-foreground">
            <p className="font-semibold text-foreground">Score formula</p>
            <p className="mt-1 font-mono leading-relaxed">points = round(Base × (0.60 + 0.40 × efficiency) × (1 + 0.10 × speedBonus + 0.10 × moveBonus) × penalties)</p>
            <p className="mt-1 leading-relaxed">A puzzle only counts once every rectangle is placed and the whole grid is covered — each rectangle must contain exactly one clue and match its area — giving efficiency 1. Finishing under par and drawing near the par move count each add up to +10%; par moves scale with grid size. A completed puzzle normally scores 0.60–1.20× base; an incomplete puzzle earns 25% × coverage progress, any positive result has a 10-point floor, and zero progress scores 0. Daily challenges use the same formula with today&apos;s shared puzzle.</p>
          </div>
        </div>
      )}
    </div>
  );
}

type ShikakuLeaderboardEntry = { rank: number; profileId: number; username: string; avatar: string | null; xp: number; totalPoints: number; gamesPlayed: number };

function ShikakuBoard({ myProfileId }: { myProfileId?: number }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["/api/shikaku-games/leaderboard"],
    queryFn: () => customFetch<ShikakuLeaderboardEntry[]>("/api/shikaku-games/leaderboard"),
    refetchInterval: 60_000,
  });
  return <div className="space-y-5">
    <Card className="shadow-md border-sky-200/60 dark:border-sky-800/40">
      <CardHeader className="border-b bg-card pb-4"><CardTitle className="flex items-center gap-2 text-lg"><GameCover game="shikaku" className="h-7 w-7 rounded-lg object-cover ring-1 ring-black/5 dark:ring-white/10" /> Shikaku — All Levels</CardTitle></CardHeader>
      <CardContent className="p-0">
        {isLoading ? <div className="space-y-4 p-6">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          : isError ? <div className="p-10 text-center text-sm text-muted-foreground">Shikaku leaderboard could not be loaded. Please try again.</div>
          : !data?.length ? <div className="p-12 text-center text-muted-foreground"><LayoutGrid className="mx-auto mb-3 h-10 w-10 opacity-20" /><p className="font-medium">No completed Shikaku puzzles yet.</p><p className="mt-1 text-sm">Partition the grid into rectangles to claim the top spot.</p></div>
          : <div className="divide-y">{data.map((entry) => {
            const isMe = myProfileId !== undefined && entry.profileId === myProfileId;
            return <div key={entry.profileId} className={isMe ? "bg-sky-50/70 dark:bg-sky-950/20" : ""}>
              <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-4 px-3 py-4 sm:px-5">
                <RankNumber rank={entry.rank} />
                <div className="min-w-0 flex-1"><p title={entry.username} className={`min-w-0 truncate font-semibold ${isMe ? "text-sky-800 dark:text-sky-300" : ""}`}>{entry.username}</p><p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">{(entry as any).xp != null && <LevelBadge xp={(entry as any).xp} size="xs" />}{isMe && <span className="rounded-full bg-sky-600 px-1.5 py-px text-[8px] font-bold uppercase tracking-wider text-white">You</span>}{entry.gamesPlayed} game{entry.gamesPlayed !== 1 ? "s" : ""}</p></div>
                <div className="flex shrink-0 items-center gap-2"><div className="text-right"><p className="whitespace-nowrap text-lg font-black tabular-nums text-sky-700 dark:text-sky-300 sm:text-xl">{entry.totalPoints.toLocaleString()}</p><p className="mt-0.5 text-xs text-muted-foreground">pts</p></div></div>
              </div>
            </div>;
          })}</div>}
      </CardContent>
    </Card>
    <ShikakuScoringGuide />
  </div>;
}

function RingSortScoringGuide() {
  const [open, setOpen] = useState(false);
  return (
    <div className="overflow-hidden rounded-2xl border border-violet-200/70 dark:border-violet-800/40">
      <button onClick={() => setOpen((value) => !value)} className="flex w-full items-center justify-between bg-card px-5 py-4 text-left transition-colors hover:bg-muted/40">
        <div>
          <p className="text-sm font-semibold">How Ring Sort points &amp; XP are calculated</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Solve speed and stroke efficiency both count.</p>
        </div>
        {open ? <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />}
      </button>
      {open && (
        <div className="space-y-4 border-t border-border bg-muted px-5 py-4 text-sm">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[{ level: "Easy", mode: "Starter", board: "5 pegs · 3 colors", par: "2:00", gems: 1 }, { level: "Medium", mode: "Starter", board: "6 pegs · 4 colors", par: "4:00", gems: 2 }, { level: "Hard", mode: "Game Master", board: "7 pegs · 5 colors", par: "7:00", gems: 3 }, { level: "Expert", mode: "Game Master", board: "8 pegs · 6 colors", par: "10:00", gems: 5 }].map((item) => (
              <div key={item.level} className="rounded-xl border border-border bg-background p-3">
                <p className="font-bold">{item.level}</p>
                <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{item.mode} mode</p>
                <p className="mt-1 text-xs text-muted-foreground">{item.board}</p>
                <p className="text-xs text-muted-foreground">Par {item.par}</p>
                <p className="text-xs text-muted-foreground">{item.gems} 💎</p>
              </div>
            ))}
          </div>
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">XP &amp; gems by level</p>
            <div className="overflow-hidden rounded-xl border border-border text-xs">
              <div className="grid grid-cols-4 bg-muted-foreground/15 px-3 py-2 text-[10px] font-semibold text-muted-foreground"><span>Level</span><span className="text-center">XP</span><span className="text-center">Gems</span><span className="text-center">Par</span></div>
              {Object.values(RING_SORT_LEVELS).map((level, index) => (
                <div key={level.id} className={`grid grid-cols-4 px-3 py-2 ${index % 2 === 0 ? "bg-background" : "bg-muted/20"}`}>
                  <span className="font-semibold">{level.label} · {level.colors} colors · {level.pegs} pegs</span>
                  <span className="text-center font-semibold text-amber-600">{level.xp} XP</span>
                  <span className="text-center font-mono">{level.gems} 💎</span>
                  <span className="text-center font-mono">{Math.floor(level.parSeconds / 60)}:{String(level.parSeconds % 60).padStart(2, "0")}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-lg border border-border bg-background px-4 py-3 text-[11px] text-muted-foreground">
            <p className="font-semibold text-foreground">Score formula</p>
            <p className="mt-1 font-mono leading-relaxed">points = round(Base × (0.60 + 0.40 × efficiency) × (1 + 0.10 × speedBonus + 0.10 × moveBonus) × penalties)</p>
            <p className="mt-1 leading-relaxed">A puzzle only counts once every peg holds a single color, giving efficiency 1. Finishing under par and sorting near the par move count each add up to +10%; par moves scale with board size. A completed sort normally scores 0.60–1.20× base; an incomplete sort earns 25% × sorting progress, any positive result has a 10-point floor, and zero progress scores 0. Daily challenges use the same formula with today&apos;s shared board.</p>
          </div>
        </div>
      )}
    </div>
  );
}

function BoltSortScoringGuide() {
  const [open, setOpen] = useState(false);
  return (
    <div className="overflow-hidden rounded-2xl border border-orange-200/70 dark:border-orange-800/40">
      <button onClick={() => setOpen((value) => !value)} className="flex w-full items-center justify-between bg-card px-5 py-4 text-left transition-colors hover:bg-muted/40">
        <div>
          <p className="text-sm font-semibold">How Bolt Sort points &amp; XP are calculated</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Solve speed and stroke efficiency both count.</p>
        </div>
        {open ? <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />}
      </button>
      {open && (
        <div className="space-y-4 border-t border-border bg-muted px-5 py-4 text-sm">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[{ level: "Easy", mode: "Starter", board: "5 pegs · 3 colors", par: "2:00", gems: 1 }, { level: "Medium", mode: "Starter", board: "6 pegs · 4 colors", par: "4:00", gems: 2 }, { level: "Hard", mode: "Game Master", board: "7 pegs · 5 colors", par: "7:00", gems: 3 }, { level: "Expert", mode: "Game Master", board: "8 pegs · 6 colors", par: "10:00", gems: 5 }].map((item) => (
              <div key={item.level} className="rounded-xl border border-border bg-background p-3">
                <p className="font-bold">{item.level}</p>
                <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{item.mode} mode</p>
                <p className="mt-1 text-xs text-muted-foreground">{item.board}</p>
                <p className="text-xs text-muted-foreground">Par {item.par}</p>
                <p className="text-xs text-muted-foreground">{item.gems} 💎</p>
              </div>
            ))}
          </div>
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">XP &amp; gems by level</p>
            <div className="overflow-hidden rounded-xl border border-border text-xs">
              <div className="grid grid-cols-4 bg-muted-foreground/15 px-3 py-2 text-[10px] font-semibold text-muted-foreground"><span>Level</span><span className="text-center">XP</span><span className="text-center">Gems</span><span className="text-center">Par</span></div>
              {Object.values(BOLT_SORT_LEVELS).map((level, index) => (
                <div key={level.id} className={`grid grid-cols-4 px-3 py-2 ${index % 2 === 0 ? "bg-background" : "bg-muted/20"}`}>
                  <span className="font-semibold">{level.label} · {level.colors} colors · {level.pegs} pegs</span>
                  <span className="text-center font-semibold text-amber-600">{level.xp} XP</span>
                  <span className="text-center font-mono">{level.gems} 💎</span>
                  <span className="text-center font-mono">{Math.floor(level.parSeconds / 60)}:{String(level.parSeconds % 60).padStart(2, "0")}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-lg border border-border bg-background px-4 py-3 text-[11px] text-muted-foreground">
            <p className="font-semibold text-foreground">Score formula</p>
            <p className="mt-1 font-mono leading-relaxed">points = round(Base × (0.60 + 0.40 × efficiency) × (1 + 0.10 × speedBonus + 0.10 × moveBonus) × penalties)</p>
            <p className="mt-1 leading-relaxed">A puzzle only counts once every peg holds a single color, giving efficiency 1. Finishing under par and sorting near the par move count each add up to +10%; par moves scale with board size. A completed sort normally scores 0.60–1.20× base; an incomplete sort earns 25% × sorting progress, any positive result has a 10-point floor, and zero progress scores 0. Daily challenges use the same formula with today&apos;s shared board.</p>
          </div>
        </div>
      )}
    </div>
  );
}

type RingSortLeaderboardEntry = { rank: number; profileId: number; username: string; avatar: string | null; xp: number; totalPoints: number; gamesPlayed: number };

function RingSortBoard({ myProfileId }: { myProfileId?: number }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["/api/ring-sort-games/leaderboard"],
    queryFn: () => customFetch<RingSortLeaderboardEntry[]>("/api/ring-sort-games/leaderboard"),
    refetchInterval: 60_000,
  });
  return <div className="space-y-5">
    <Card className="shadow-md border-violet-200/60 dark:border-violet-800/40">
      <CardHeader className="border-b bg-card pb-4"><CardTitle className="flex items-center gap-2 text-lg"><GameCover game="ring-sort" className="h-7 w-7 rounded-lg object-cover ring-1 ring-black/5 dark:ring-white/10" /> Ring Sort — All Levels</CardTitle></CardHeader>
      <CardContent className="p-0">
        {isLoading ? <div className="space-y-4 p-6">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          : isError ? <div className="p-10 text-center text-sm text-muted-foreground">Ring Sort leaderboard could not be loaded. Please try again.</div>
          : !data?.length ? <div className="p-12 text-center text-muted-foreground"><LayoutGrid className="mx-auto mb-3 h-10 w-10 opacity-20" /><p className="font-medium">No completed Ring Sort puzzles yet.</p><p className="mt-1 text-sm">Sort every color onto its own peg to claim the top spot.</p></div>
          : <div className="divide-y">{data.map((entry) => {
            const isMe = myProfileId !== undefined && entry.profileId === myProfileId;
            return <div key={entry.profileId} className={isMe ? "bg-violet-50/70 dark:bg-violet-950/20" : ""}>
              <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-4 px-3 py-4 sm:px-5">
                <RankNumber rank={entry.rank} />
                <div className="min-w-0 flex-1"><p title={entry.username} className={`min-w-0 truncate font-semibold ${isMe ? "text-violet-800 dark:text-violet-300" : ""}`}>{entry.username}</p><p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">{(entry as any).xp != null && <LevelBadge xp={(entry as any).xp} size="xs" />}{isMe && <span className="rounded-full bg-violet-600 px-1.5 py-px text-[8px] font-bold uppercase tracking-wider text-white">You</span>}{entry.gamesPlayed} game{entry.gamesPlayed !== 1 ? "s" : ""}</p></div>
                <div className="flex shrink-0 items-center gap-2"><div className="text-right"><p className="whitespace-nowrap text-lg font-black tabular-nums text-violet-700 dark:text-violet-300 sm:text-xl">{entry.totalPoints.toLocaleString()}</p><p className="mt-0.5 text-xs text-muted-foreground">pts</p></div></div>
              </div>
            </div>;
          })}</div>}
      </CardContent>
    </Card>
    <RingSortScoringGuide />
  </div>;
}

type BoltSortLeaderboardEntry = { rank: number; profileId: number; username: string; avatar: string | null; xp: number; totalPoints: number; gamesPlayed: number };

function BoltSortBoard({ myProfileId }: { myProfileId?: number }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["/api/bolt-sort-games/leaderboard"],
    queryFn: () => customFetch<BoltSortLeaderboardEntry[]>("/api/bolt-sort-games/leaderboard"),
    refetchInterval: 60_000,
  });
  return <div className="space-y-5">
    <Card className="shadow-md border-orange-200/60 dark:border-orange-800/40">
      <CardHeader className="border-b bg-card pb-4"><CardTitle className="flex items-center gap-2 text-lg"><GameCover game="bolt-sort" className="h-7 w-7 rounded-lg object-cover ring-1 ring-black/5 dark:ring-white/10" /> Bolt Sort — All Levels</CardTitle></CardHeader>
      <CardContent className="p-0">
        {isLoading ? <div className="space-y-4 p-6">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          : isError ? <div className="p-10 text-center text-sm text-muted-foreground">Bolt Sort leaderboard could not be loaded. Please try again.</div>
          : !data?.length ? <div className="p-12 text-center text-muted-foreground"><LayoutGrid className="mx-auto mb-3 h-10 w-10 opacity-20" /><p className="font-medium">No completed Bolt Sort puzzles yet.</p><p className="mt-1 text-sm">Sort every color onto its own peg to claim the top spot.</p></div>
          : <div className="divide-y">{data.map((entry) => {
            const isMe = myProfileId !== undefined && entry.profileId === myProfileId;
            return <div key={entry.profileId} className={isMe ? "bg-orange-50/70 dark:bg-orange-950/20" : ""}>
              <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-4 px-3 py-4 sm:px-5">
                <RankNumber rank={entry.rank} />
                <div className="min-w-0 flex-1"><p title={entry.username} className={`min-w-0 truncate font-semibold ${isMe ? "text-orange-800 dark:text-orange-300" : ""}`}>{entry.username}</p><p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">{(entry as any).xp != null && <LevelBadge xp={(entry as any).xp} size="xs" />}{isMe && <span className="rounded-full bg-orange-600 px-1.5 py-px text-[8px] font-bold uppercase tracking-wider text-white">You</span>}{entry.gamesPlayed} game{entry.gamesPlayed !== 1 ? "s" : ""}</p></div>
                <div className="flex shrink-0 items-center gap-2"><div className="text-right"><p className="whitespace-nowrap text-lg font-black tabular-nums text-orange-700 dark:text-orange-300 sm:text-xl">{entry.totalPoints.toLocaleString()}</p><p className="mt-0.5 text-xs text-muted-foreground">pts</p></div></div>
              </div>
            </div>;
          })}</div>}
      </CardContent>
    </Card>
    <BoltSortScoringGuide />
  </div>;
}

function ParkingLotScoringGuide() {
  const [open, setOpen] = useState(false);
  return (
    <div className="overflow-hidden rounded-2xl border border-orange-200/70 dark:border-orange-800/40">
      <button onClick={() => setOpen((value) => !value)} className="flex w-full items-center justify-between bg-card px-5 py-4 text-left transition-colors hover:bg-muted/40">
        <div>
          <p className="text-sm font-semibold">How Parking Lot points &amp; XP are calculated</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Move efficiency and speed both count.</p>
        </div>
        {open ? <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />}
      </button>
      {open && (
        <div className="space-y-4 border-t border-border bg-muted px-5 py-4 text-sm">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {Object.values(PARKING_LOT_LEVELS).map((level) => (
              <div key={level.id} className="rounded-xl border border-border bg-background p-3">
                <p className="font-bold">{level.label}</p>
                <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{level.mode === "baby" ? "Starter" : "Game Master"} mode</p>
                <p className="mt-1 text-xs text-muted-foreground">{level.size}×{level.size} · {level.vehicles} vehicles</p>
                <p className="text-xs text-muted-foreground">Par {Math.floor(level.parSeconds / 60)}:{String(level.parSeconds % 60).padStart(2, "0")}</p>
                <p className="text-xs text-muted-foreground">{level.gems} 💎</p>
              </div>
            ))}
          </div>
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">XP &amp; gems by level</p>
            <div className="overflow-hidden rounded-xl border border-border text-xs">
              <div className="grid grid-cols-4 bg-muted-foreground/15 px-3 py-2 text-[10px] font-semibold text-muted-foreground"><span>Level</span><span className="text-center">XP</span><span className="text-center">Gems</span><span className="text-center">Par</span></div>
              {Object.values(PARKING_LOT_LEVELS).map((level, index) => (
                <div key={level.id} className={`grid grid-cols-4 px-3 py-2 ${index % 2 === 0 ? "bg-background" : "bg-muted/20"}`}>
                  <span className="font-semibold">{level.label} · {level.size}×{level.size} · {level.vehicles} vehicles</span>
                  <span className="text-center font-semibold text-orange-600">{level.xp} XP</span>
                  <span className="text-center font-mono">{level.gems} 💎</span>
                  <span className="text-center font-mono">{Math.floor(level.parSeconds / 60)}:{String(level.parSeconds % 60).padStart(2, "0")}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-lg border border-border bg-background px-4 py-3 text-[11px] text-muted-foreground">
            <p className="font-semibold text-foreground">Score formula</p>
            <p className="mt-1 font-mono leading-relaxed">points = round(Base × (0.60 + 0.40 × efficiency) × (1 + 0.10 × speedBonus + 0.10 × moveBonus) × penalties)</p>
            <p className="mt-1 leading-relaxed">A puzzle only counts once your target car has driven out through the exit gate, giving efficiency 1. Finishing under par and solving near the calibrated par move count each add up to +10%. A completed puzzle normally scores 0.60–1.20× base; an incomplete puzzle earns 25% × exit progress, any positive result has a 10-point floor, and zero progress scores 0. Daily challenges use the same formula with today&apos;s shared board.</p>
          </div>
        </div>
      )}
    </div>
  );
}

type ParkingLotLeaderboardEntry = { rank: number; profileId: number; username: string; avatar: string | null; xp: number; totalPoints: number; gamesPlayed: number };

function ParkingLotBoard({ myProfileId }: { myProfileId?: number }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["/api/parking-lot-games/leaderboard"],
    queryFn: () => customFetch<ParkingLotLeaderboardEntry[]>("/api/parking-lot-games/leaderboard"),
    refetchInterval: 60_000,
  });
  return <div className="space-y-5">
    <Card className="shadow-md border-orange-200/60 dark:border-orange-800/40">
      <CardHeader className="border-b bg-card pb-4"><CardTitle className="flex items-center gap-2 text-lg"><GameCover game="parking-lot" className="h-7 w-7 rounded-lg object-cover ring-1 ring-black/5 dark:ring-white/10" /> Parking Lot — All Levels</CardTitle></CardHeader>
      <CardContent className="p-0">
        {isLoading ? <div className="space-y-4 p-6">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          : isError ? <div className="p-10 text-center text-sm text-muted-foreground">Parking Lot leaderboard could not be loaded. Please try again.</div>
          : !data?.length ? <div className="p-12 text-center text-muted-foreground"><LayoutGrid className="mx-auto mb-3 h-10 w-10 opacity-20" /><p className="font-medium">No completed Parking Lot puzzles yet.</p><p className="mt-1 text-sm">Move the blockers and drive your target car to the exit to claim the top spot.</p></div>
          : <div className="divide-y">{data.map((entry) => {
            const isMe = myProfileId !== undefined && entry.profileId === myProfileId;
            return <div key={entry.profileId} className={isMe ? "bg-orange-50/70 dark:bg-orange-950/20" : ""}>
              <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-4 px-3 py-4 sm:px-5">
                <RankNumber rank={entry.rank} />
                <div className="min-w-0 flex-1"><p title={entry.username} className={`min-w-0 truncate font-semibold ${isMe ? "text-orange-800 dark:text-orange-300" : ""}`}>{entry.username}</p><p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">{(entry as any).xp != null && <LevelBadge xp={(entry as any).xp} size="xs" />}{isMe && <span className="rounded-full bg-orange-600 px-1.5 py-px text-[8px] font-bold uppercase tracking-wider text-white">You</span>}{entry.gamesPlayed} game{entry.gamesPlayed !== 1 ? "s" : ""}</p></div>
                <div className="flex shrink-0 items-center gap-2"><div className="text-right"><p className="whitespace-nowrap text-lg font-black tabular-nums text-orange-700 dark:text-orange-300 sm:text-xl">{entry.totalPoints.toLocaleString()}</p><p className="mt-0.5 text-xs text-muted-foreground">pts</p></div></div>
              </div>
            </div>;
          })}</div>}
      </CardContent>
    </Card>
    <ParkingLotScoringGuide />
  </div>;
}


function TrafficJamScoringGuide() {
  const [open, setOpen] = useState(false);
  return (
    <div className="overflow-hidden rounded-2xl border border-red-200/70 dark:border-red-800/40">
      <button onClick={() => setOpen((value) => !value)} className="flex w-full items-center justify-between bg-card px-5 py-4 text-left transition-colors hover:bg-muted/40">
        <div>
          <p className="text-sm font-semibold">How Traffic Jam points &amp; XP are calculated</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Slide efficiency and speed both count.</p>
        </div>
        {open ? <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />}
      </button>
      {open && (
        <div className="space-y-4 border-t border-border bg-muted px-5 py-4 text-sm">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[{ level: "Easy", mode: "Starter", board: "6×6 · 8 cars", par: "2:00", gems: 1 }, { level: "Medium", mode: "Starter", board: "7×7 · 10 cars", par: "4:00", gems: 2 }, { level: "Hard", mode: "Game Master", board: "8×8 · 13 cars", par: "7:00", gems: 3 }, { level: "Expert", mode: "Game Master", board: "10×10 · 16 cars", par: "10:00", gems: 5 }].map((item) => (
              <div key={item.level} className="rounded-xl border border-border bg-background p-3">
                <p className="font-bold">{item.level}</p>
                <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{item.mode} mode</p>
                <p className="mt-1 text-xs text-muted-foreground">{item.board}</p>
                <p className="text-xs text-muted-foreground">Par {item.par}</p>
                <p className="text-xs text-muted-foreground">{item.gems} 💎</p>
              </div>
            ))}
          </div>
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">XP &amp; gems by level</p>
            <div className="overflow-hidden rounded-xl border border-border text-xs">
              <div className="grid grid-cols-4 bg-muted-foreground/15 px-3 py-2 text-[10px] font-semibold text-muted-foreground"><span>Level</span><span className="text-center">XP</span><span className="text-center">Gems</span><span className="text-center">Par</span></div>
              {Object.values(TRAFFIC_JAM_LEVELS).map((level, index) => (
                <div key={level.id} className={`grid grid-cols-4 px-3 py-2 ${index % 2 === 0 ? "bg-background" : "bg-muted/20"}`}>
                  <span className="font-semibold">{level.label} · {level.size}×{level.size} · {level.cars} cars</span>
                  <span className="text-center font-semibold text-orange-600">{level.xp} XP</span>
                  <span className="text-center font-mono">{level.gems} 💎</span>
                  <span className="text-center font-mono">{Math.floor(level.parSeconds / 60)}:{String(level.parSeconds % 60).padStart(2, "0")}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-lg border border-border bg-background px-4 py-3 text-[11px] text-muted-foreground">
            <p className="font-semibold text-foreground">Score formula</p>
            <p className="mt-1 font-mono leading-relaxed">points = round(Base × (0.60 + 0.40 × efficiency) × (1 + 0.10 × speedBonus + 0.10 × moveBonus) × penalties)</p>
            <p className="mt-1 leading-relaxed">A puzzle only counts once every car has driven off the board, giving efficiency 1. Finishing under par and sliding near the par move count each add up to +10%; par moves scale with board size. A completed puzzle normally scores 0.60–1.20× base; an incomplete puzzle earns 25% × cars-cleared progress, any positive result has a 10-point floor, and zero progress scores 0. Daily challenges use the same formula with today&apos;s shared board.</p>
          </div>
        </div>
      )}
    </div>
  );
}

type TrafficJamLeaderboardEntry = { rank: number; profileId: number; username: string; avatar: string | null; xp: number; totalPoints: number; gamesPlayed: number };

function TrafficJamBoard({ myProfileId }: { myProfileId?: number }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["/api/traffic-jam-games/leaderboard"],
    queryFn: () => customFetch<TrafficJamLeaderboardEntry[]>("/api/traffic-jam-games/leaderboard"),
    refetchInterval: 60_000,
  });
  return <div className="space-y-5">
    <Card className="shadow-md border-red-200/60 dark:border-red-800/40">
      <CardHeader className="border-b bg-card pb-4"><CardTitle className="flex items-center gap-2 text-lg"><GameCover game="traffic-jam" className="h-7 w-7 rounded-lg object-cover ring-1 ring-black/5 dark:ring-white/10" /> Traffic Jam — All Levels</CardTitle></CardHeader>
      <CardContent className="p-0">
        {isLoading ? <div className="space-y-4 p-6">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          : isError ? <div className="p-10 text-center text-sm text-muted-foreground">Traffic Jam leaderboard could not be loaded. Please try again.</div>
          : !data?.length ? <div className="p-12 text-center text-muted-foreground"><LayoutGrid className="mx-auto mb-3 h-10 w-10 opacity-20" /><p className="font-medium">No completed Traffic Jam puzzles yet.</p><p className="mt-1 text-sm">Drive every car off the board to claim the top spot.</p></div>
          : <div className="divide-y">{data.map((entry) => {
            const isMe = myProfileId !== undefined && entry.profileId === myProfileId;
            return <div key={entry.profileId} className={isMe ? "bg-red-50/70 dark:bg-red-950/20" : ""}>
              <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-4 px-3 py-4 sm:px-5">
                <RankNumber rank={entry.rank} />
                <div className="min-w-0 flex-1"><p title={entry.username} className={`min-w-0 truncate font-semibold ${isMe ? "text-red-800 dark:text-red-300" : ""}`}>{entry.username}</p><p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">{(entry as any).xp != null && <LevelBadge xp={(entry as any).xp} size="xs" />}{isMe && <span className="rounded-full bg-red-600 px-1.5 py-px text-[8px] font-bold uppercase tracking-wider text-white">You</span>}{entry.gamesPlayed} game{entry.gamesPlayed !== 1 ? "s" : ""}</p></div>
                <div className="flex shrink-0 items-center gap-2"><div className="text-right"><p className="whitespace-nowrap text-lg font-black tabular-nums text-red-700 dark:text-red-300 sm:text-xl">{entry.totalPoints.toLocaleString()}</p><p className="mt-0.5 text-xs text-muted-foreground">pts</p></div></div>
              </div>
            </div>;
          })}</div>}
      </CardContent>
    </Card>
    <TrafficJamScoringGuide />
  </div>;
}


function AnimalEscapeScoringGuide() {
  const [open, setOpen] = useState(false);
  return (
    <div className="overflow-hidden rounded-2xl border border-amber-200/70 dark:border-amber-800/40">
      <button onClick={() => setOpen((value) => !value)} className="flex w-full items-center justify-between bg-card px-5 py-4 text-left transition-colors hover:bg-muted/40">
        <div>
          <p className="text-sm font-semibold">How Animal Escape points &amp; XP are calculated</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Slide efficiency and speed both count.</p>
        </div>
        {open ? <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />}
      </button>
      {open && (
        <div className="space-y-4 border-t border-border bg-muted px-5 py-4 text-sm">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[{ level: "Easy", mode: "Starter", board: "5×5 · 8 animals", par: "2:00", gems: 1 }, { level: "Medium", mode: "Starter", board: "6×6 · 13 animals", par: "4:00", gems: 2 }, { level: "Hard", mode: "Game Master", board: "6×6 · 15 animals", par: "7:00", gems: 3 }, { level: "Expert", mode: "Game Master", board: "7×7 · 20 animals", par: "10:00", gems: 5 }].map((item) => (
              <div key={item.level} className="rounded-xl border border-border bg-background p-3">
                <p className="font-bold">{item.level}</p>
                <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{item.mode} mode</p>
                <p className="mt-1 text-xs text-muted-foreground">{item.board}</p>
                <p className="text-xs text-muted-foreground">Par {item.par}</p>
                <p className="text-xs text-muted-foreground">{item.gems} 💎</p>
              </div>
            ))}
          </div>
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">XP &amp; gems by level</p>
            <div className="overflow-hidden rounded-xl border border-border text-xs">
              <div className="grid grid-cols-4 bg-muted-foreground/15 px-3 py-2 text-[10px] font-semibold text-muted-foreground"><span>Level</span><span className="text-center">XP</span><span className="text-center">Gems</span><span className="text-center">Par</span></div>
              {Object.values(ANIMAL_ESCAPE_LEVELS).map((level, index) => (
                <div key={level.id} className={`grid grid-cols-4 px-3 py-2 ${index % 2 === 0 ? "bg-background" : "bg-muted/20"}`}>
                  <span className="font-semibold">{level.label} · {level.size}×{level.size} · {level.animals} animals</span>
                  <span className="text-center font-semibold text-orange-600">{level.xp} XP</span>
                  <span className="text-center font-mono">{level.gems} 💎</span>
                  <span className="text-center font-mono">{Math.floor(level.parSeconds / 60)}:{String(level.parSeconds % 60).padStart(2, "0")}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-lg border border-border bg-background px-4 py-3 text-[11px] text-muted-foreground">
            <p className="font-semibold text-foreground">Score formula</p>
            <p className="mt-1 font-mono leading-relaxed">points = round(Base × (0.60 + 0.40 × efficiency) × (1 + 0.10 × speedBonus + 0.10 × moveBonus) × penalties)</p>
            <p className="mt-1 leading-relaxed">A puzzle only counts once every animal has escaped, giving efficiency 1. Finishing under par and sliding near the par move count each add up to +10%; par moves scale with board size. A completed rescue normally scores 0.60–1.20× base; an incomplete rescue earns 25% × animals-freed progress, any positive result has a 10-point floor, and zero progress scores 0. Daily challenges use the same formula with today&apos;s shared board.</p>
          </div>
        </div>
      )}
    </div>
  );
}

type AnimalEscapeLeaderboardEntry = { rank: number; profileId: number; username: string; avatar: string | null; xp: number; totalPoints: number; gamesPlayed: number };

function AnimalEscapeBoard({ myProfileId }: { myProfileId?: number }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["/api/animal-escape-games/leaderboard"],
    queryFn: () => customFetch<AnimalEscapeLeaderboardEntry[]>("/api/animal-escape-games/leaderboard"),
    refetchInterval: 60_000,
  });
  return <div className="space-y-5">
    <Card className="shadow-md border-amber-200/60 dark:border-amber-800/40">
      <CardHeader className="border-b bg-card pb-4"><CardTitle className="flex items-center gap-2 text-lg"><GameCover game="animal-escape" className="h-7 w-7 rounded-lg object-cover ring-1 ring-black/5 dark:ring-white/10" /> Animal Escape — All Levels</CardTitle></CardHeader>
      <CardContent className="p-0">
        {isLoading ? <div className="space-y-4 p-6">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          : isError ? <div className="p-10 text-center text-sm text-muted-foreground">Animal Escape leaderboard could not be loaded. Please try again.</div>
          : !data?.length ? <div className="p-12 text-center text-muted-foreground"><LayoutGrid className="mx-auto mb-3 h-10 w-10 opacity-20" /><p className="font-medium">No completed Animal Escape puzzles yet.</p><p className="mt-1 text-sm">Free every animal to claim the top spot.</p></div>
          : <div className="divide-y">{data.map((entry) => {
            const isMe = myProfileId !== undefined && entry.profileId === myProfileId;
            return <div key={entry.profileId} className={isMe ? "bg-amber-50/70 dark:bg-amber-950/20" : ""}>
              <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-4 px-3 py-4 sm:px-5">
                <RankNumber rank={entry.rank} />
                <div className="min-w-0 flex-1"><p title={entry.username} className={`min-w-0 truncate font-semibold ${isMe ? "text-amber-800 dark:text-amber-300" : ""}`}>{entry.username}</p><p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">{(entry as any).xp != null && <LevelBadge xp={(entry as any).xp} size="xs" />}{isMe && <span className="rounded-full bg-amber-600 px-1.5 py-px text-[8px] font-bold uppercase tracking-wider text-white">You</span>}{entry.gamesPlayed} game{entry.gamesPlayed !== 1 ? "s" : ""}</p></div>
                <div className="flex shrink-0 items-center gap-2"><div className="text-right"><p className="whitespace-nowrap text-lg font-black tabular-nums text-amber-700 dark:text-amber-300 sm:text-xl">{entry.totalPoints.toLocaleString()}</p><p className="mt-0.5 text-xs text-muted-foreground">pts</p></div></div>
              </div>
            </div>;
          })}</div>}
      </CardContent>
    </Card>
    <AnimalEscapeScoringGuide />
  </div>;
}

function MathsOperatorScoringGuide() {
  const [open, setOpen] = useState(false);
  return (
    <div className="overflow-hidden rounded-2xl border border-indigo-200/70 dark:border-indigo-800/40">
      <button onClick={() => setOpen((value) => !value)} className="flex w-full items-center justify-between bg-card px-5 py-4 text-left transition-colors hover:bg-muted/40">
        <div>
          <p className="text-sm font-semibold">How Maths Operator points &amp; XP are calculated</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Accuracy, speed, and clean guesses all count.</p>
        </div>
        {open ? <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />}
      </button>
      {open && (
        <div className="space-y-4 border-t border-border bg-muted px-5 py-4 text-sm">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[{ level: "Easy", mode: "Starter", questions: "10", par: "2:30", gems: 1 }, { level: "Medium", mode: "Starter", questions: "12", par: "4:00", gems: 2 }, { level: "Hard", mode: "Game Master", questions: "15", par: "6:00", gems: 3 }, { level: "Expert", mode: "Game Master", questions: "20", par: "8:00", gems: 5 }].map((item) => (
              <div key={item.level} className="rounded-xl border border-border bg-background p-3">
                <p className="font-bold">{item.level}</p>
                <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{item.mode} mode</p>
                <p className="mt-1 text-xs text-muted-foreground">{item.questions} questions</p>
                <p className="text-xs text-muted-foreground">Par {item.par}</p>
                <p className="text-xs text-muted-foreground">{item.gems} 💎</p>
              </div>
            ))}
          </div>
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">XP &amp; gems by level</p>
            <div className="overflow-hidden rounded-xl border border-border text-xs">
              <div className="grid grid-cols-4 bg-muted-foreground/15 px-3 py-2 text-[10px] font-semibold text-muted-foreground"><span>Level</span><span className="text-center">XP</span><span className="text-center">Gems</span><span className="text-center">Par</span></div>
              {Object.values(MATHS_OPERATOR_LEVELS).map((level, index) => (
                <div key={level.id} className={`grid grid-cols-4 px-3 py-2 ${index % 2 === 0 ? "bg-background" : "bg-muted/20"}`}>
                  <span className="font-semibold">{level.label} · {level.questions} questions</span>
                  <span className="text-center font-semibold text-amber-600">{level.xp} XP</span>
                  <span className="text-center font-mono">{level.gems} 💎</span>
                  <span className="text-center font-mono">{Math.floor(level.parSeconds / 60)}:{String(level.parSeconds % 60).padStart(2, "0")}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-lg border border-border bg-background px-4 py-3 text-[11px] text-muted-foreground">
            <p className="font-semibold text-foreground">Score formula</p>
            <p className="mt-1 font-mono leading-relaxed">points = round(Base × (0.60 + 0.40 × accuracy) × (1 + 0.10 × speedBonus + 0.10 × attemptBonus) × penalties)</p>
            <p className="mt-1 leading-relaxed">Accuracy is the share of the round&apos;s questions answered correctly and sets efficiency; speed and clean-attempt efficiency each add up to +10%, with fewer wrong guesses improving the attempt bonus. A completed round normally scores 0.60–1.20× base; an unfinished round earns 25% × accuracy, any positive result has a 10-point floor, and zero correct answers scores 0. Daily challenges use the same formula with today&apos;s shared equations.</p>
          </div>
        </div>
      )}
    </div>
  );
}

type MathsOperatorLeaderboardEntry = { rank: number; profileId: number; username: string; avatar: string | null; xp: number; totalPoints: number; gamesPlayed: number };

function MathsOperatorBoard({ myProfileId }: { myProfileId?: number }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["/api/maths-operator-games/leaderboard"],
    queryFn: () => customFetch<MathsOperatorLeaderboardEntry[]>("/api/maths-operator-games/leaderboard"),
    refetchInterval: 60_000,
  });
  return <div className="space-y-5">
    <Card className="shadow-md border-indigo-200/60 dark:border-indigo-800/40">
      <CardHeader className="border-b bg-card pb-4"><CardTitle className="flex items-center gap-2 text-lg"><GameCover game="maths-operator" className="h-7 w-7 rounded-lg object-cover ring-1 ring-black/5 dark:ring-white/10" /> Maths Operator — All Levels</CardTitle></CardHeader>
      <CardContent className="p-0">
        {isLoading ? <div className="space-y-4 p-6">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          : isError ? <div className="p-10 text-center text-sm text-muted-foreground">Maths Operator leaderboard could not be loaded. Please try again.</div>
          : !data?.length ? <div className="p-12 text-center text-muted-foreground"><Calculator className="mx-auto mb-3 h-10 w-10 opacity-20" /><p className="font-medium">No completed Maths Operator rounds yet.</p><p className="mt-1 text-sm">Find the missing operators to claim the top spot.</p></div>
          : <div className="divide-y">{data.map((entry) => {
            const isMe = myProfileId !== undefined && entry.profileId === myProfileId;
            return <div key={entry.profileId} className={isMe ? "bg-indigo-50/70 dark:bg-indigo-950/20" : ""}>
              <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-4 px-3 py-4 sm:px-5">
                <RankNumber rank={entry.rank} />
                <div className="min-w-0 flex-1"><p title={entry.username} className={`min-w-0 truncate font-semibold ${isMe ? "text-indigo-800 dark:text-indigo-300" : ""}`}>{entry.username}</p><p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">{(entry as any).xp != null && <LevelBadge xp={(entry as any).xp} size="xs" />}{isMe && <span className="rounded-full bg-indigo-600 px-1.5 py-px text-[8px] font-bold uppercase tracking-wider text-white">You</span>}{entry.gamesPlayed} game{entry.gamesPlayed !== 1 ? "s" : ""}</p></div>
                <div className="flex shrink-0 items-center gap-2"><div className="text-right"><p className="whitespace-nowrap text-lg font-black tabular-nums text-indigo-700 dark:text-indigo-300 sm:text-xl">{entry.totalPoints.toLocaleString()}</p><p className="mt-0.5 text-xs text-muted-foreground">pts</p></div></div>
              </div>
            </div>;
          })}</div>}
      </CardContent>
    </Card>
    <MathsOperatorScoringGuide />
  </div>;
}

function LightConnectScoringGuide() {
  const [open, setOpen] = useState(false);
  return (
    <div className="overflow-hidden rounded-2xl border border-amber-200/70 dark:border-amber-800/40">
      <button onClick={() => setOpen((value) => !value)} className="flex w-full items-center justify-between bg-card px-5 py-4 text-left transition-colors hover:bg-muted/40">
        <div>
          <p className="text-sm font-semibold">How Light Connect points &amp; XP are calculated</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Solve speed and rotation efficiency both count.</p>
        </div>
        {open ? <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />}
      </button>
      {open && (
        <div className="space-y-4 border-t border-border bg-muted px-5 py-4 text-sm">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[{ level: "Easy", mode: "Starter", grid: "4×4", bulbs: "2 💡", par: "1:30", gems: 1 }, { level: "Medium", mode: "Starter", grid: "5×5", bulbs: "3 💡", par: "3:00", gems: 2 }, { level: "Hard", mode: "Game Master", grid: "6×6", bulbs: "4 💡", par: "6:00", gems: 3 }, { level: "Expert", mode: "Game Master", grid: "7×7", bulbs: "5 💡", par: "10:00", gems: 5 }].map((item) => (
              <div key={item.level} className="rounded-xl border border-border bg-background p-3">
                <p className="font-bold">{item.level}</p>
                <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{item.mode} mode</p>
                <p className="mt-1 text-xs text-muted-foreground">{item.grid} board</p>
                <p className="text-xs text-muted-foreground">{item.bulbs} · Par {item.par}</p>
                <p className="text-xs text-muted-foreground">{item.gems} 💎</p>
              </div>
            ))}
          </div>
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">XP &amp; gems by level</p>
            <div className="overflow-hidden rounded-xl border border-border text-xs">
              <div className="grid grid-cols-4 bg-muted-foreground/15 px-3 py-2 text-[10px] font-semibold text-muted-foreground"><span>Level</span><span className="text-center">XP</span><span className="text-center">Gems</span><span className="text-center">Par</span></div>
              {Object.values(LIGHT_CONNECT_LEVELS).map((level, index) => (
                <div key={level.id} className={`grid grid-cols-4 px-3 py-2 ${index % 2 === 0 ? "bg-background" : "bg-muted/20"}`}>
                  <span className="font-semibold">{level.label} · {level.size}×{level.size} · {level.lights}💡</span>
                  <span className="text-center font-semibold text-amber-600">{level.xp} XP</span>
                  <span className="text-center font-mono">{level.gems} 💎</span>
                  <span className="text-center font-mono">{Math.floor(level.parSeconds / 60)}:{String(level.parSeconds % 60).padStart(2, "0")}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-lg border border-border bg-background px-4 py-3 text-[11px] text-muted-foreground">
            <p className="font-semibold text-foreground">Score formula</p>
            <p className="mt-1 font-mono leading-relaxed">points = round(Base × (0.60 + 0.40 × efficiency) × (1 + 0.10 × speedBonus + 0.10 × moveBonus) × penalties)</p>
            <p className="mt-1 leading-relaxed">A board only counts once every bulb is lit, giving efficiency 1. Finishing under par and rotating near the par move count each add up to +10%; par moves are calibrated at about 1.5 rotations per wire. A completed board normally scores 0.60–1.20× base; an incomplete board earns 25% × lit-bulb progress, any positive result has a 10-point floor, and zero progress scores 0. Daily challenges use the same formula with today&apos;s shared wiring seed.</p>
          </div>
        </div>
      )}
    </div>
  );
}

type LightConnectLeaderboardEntry = { rank: number; profileId: number; username: string; avatar: string | null; xp: number; totalPoints: number; gamesPlayed: number };

function LightConnectBoard({ myProfileId }: { myProfileId?: number }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["/api/light-connect-games/leaderboard"],
    queryFn: () => customFetch<LightConnectLeaderboardEntry[]>("/api/light-connect-games/leaderboard"),
    refetchInterval: 60_000,
  });
  return <div className="space-y-5">
    <Card className="shadow-md border-amber-200/60 dark:border-amber-800/40">
      <CardHeader className="border-b bg-card pb-4"><CardTitle className="flex items-center gap-2 text-lg"><GameCover game="light-connect" className="h-7 w-7 rounded-lg object-cover ring-1 ring-black/5 dark:ring-white/10" /> Light Connect — All Levels</CardTitle></CardHeader>
      <CardContent className="p-0">
        {isLoading ? <div className="space-y-4 p-6">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          : isError ? <div className="p-10 text-center text-sm text-muted-foreground">Light Connect leaderboard could not be loaded. Please try again.</div>
          : !data?.length ? <div className="p-12 text-center text-muted-foreground"><LayoutGrid className="mx-auto mb-3 h-10 w-10 opacity-20" /><p className="font-medium">No completed Light Connect boards yet.</p><p className="mt-1 text-sm">Light every bulb to claim the top spot.</p></div>
          : <div className="divide-y">{data.map((entry) => {
            const isMe = myProfileId !== undefined && entry.profileId === myProfileId;
            return <div key={entry.profileId} className={isMe ? "bg-amber-50/70 dark:bg-amber-950/20" : ""}>
              <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-4 px-3 py-4 sm:px-5">
                <RankNumber rank={entry.rank} />
                <div className="min-w-0 flex-1"><p title={entry.username} className={`min-w-0 truncate font-semibold ${isMe ? "text-amber-800 dark:text-amber-300" : ""}`}>{entry.username}</p><p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">{(entry as any).xp != null && <LevelBadge xp={(entry as any).xp} size="xs" />}{isMe && <span className="rounded-full bg-amber-500 px-1.5 py-px text-[8px] font-bold uppercase tracking-wider text-white">You</span>}{entry.gamesPlayed} game{entry.gamesPlayed !== 1 ? "s" : ""}</p></div>
                <div className="flex shrink-0 items-center gap-2"><div className="text-right"><p className="whitespace-nowrap text-lg font-black tabular-nums text-amber-600 dark:text-amber-400 sm:text-xl">{entry.totalPoints.toLocaleString()}</p><p className="mt-0.5 text-xs text-muted-foreground">pts</p></div></div>
              </div>
            </div>;
          })}</div>}
      </CardContent>
    </Card>
    <LightConnectScoringGuide />
  </div>;
}

function AptitudeScoringGuide() {
  const [open, setOpen] = useState(false);
  return (
    <div className="overflow-hidden rounded-2xl border border-purple-200/70 dark:border-purple-800/40">
      <button onClick={() => setOpen((value) => !value)} className="flex w-full items-center justify-between bg-card px-5 py-4 text-left transition-colors hover:bg-muted/40">
        <div>
          <p className="text-sm font-semibold">How Aptitude points &amp; XP are calculated</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Accuracy, speed, and clean guesses all count.</p>
        </div>
        {open ? <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />}
      </button>
      {open && (
        <div className="space-y-4 border-t border-border bg-muted px-5 py-4 text-sm">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[{ level: "Easy", mode: "Starter", questions: "8", par: "2:00", gems: 1 }, { level: "Medium", mode: "Starter", questions: "10", par: "3:20", gems: 2 }, { level: "Hard", mode: "Game Master", questions: "12", par: "5:20", gems: 3 }, { level: "Expert", mode: "Game Master", questions: "15", par: "7:40", gems: 5 }].map((item) => (
              <div key={item.level} className="rounded-xl border border-border bg-background p-3">
                <p className="font-bold">{item.level}</p>
                <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{item.mode} mode</p>
                <p className="mt-1 text-xs text-muted-foreground">{item.questions} questions</p>
                <p className="text-xs text-muted-foreground">Par {item.par}</p>
                <p className="text-xs text-muted-foreground">{item.gems} 💎</p>
              </div>
            ))}
          </div>
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">XP &amp; gems by level</p>
            <div className="overflow-hidden rounded-xl border border-border text-xs">
              <div className="grid grid-cols-4 bg-muted-foreground/15 px-3 py-2 text-[10px] font-semibold text-muted-foreground"><span>Level</span><span className="text-center">XP</span><span className="text-center">Gems</span><span className="text-center">Par</span></div>
              {Object.values(APTITUDE_LEVELS).map((level, index) => (
                <div key={level.id} className={`grid grid-cols-4 px-3 py-2 ${index % 2 === 0 ? "bg-background" : "bg-muted/20"}`}>
                  <span className="font-semibold">{level.label} · {level.questions} questions</span>
                  <span className="text-center font-semibold text-purple-600">{level.xp} XP</span>
                  <span className="text-center font-mono">{level.gems} 💎</span>
                  <span className="text-center font-mono">{Math.floor(level.parSeconds / 60)}:{String(level.parSeconds % 60).padStart(2, "0")}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-lg border border-border bg-background px-4 py-3 text-[11px] text-muted-foreground">
            <p className="font-semibold text-foreground">Score formula</p>
            <p className="mt-1 font-mono leading-relaxed">points = round(Base × (0.60 + 0.40 × accuracy) × (1 + 0.10 × speedBonus + 0.10 × attemptBonus) × penalties)</p>
            <p className="mt-1 leading-relaxed">Accuracy is the share of correct answers and sets efficiency; speed and clean-attempt efficiency each add up to +10%, with fewer wrong guesses improving the attempt bonus. A completed round normally scores 0.60–1.20× base; an unfinished round earns 25% × accuracy, any positive result has a 10-point floor, and zero correct answers scores 0. Daily challenges use the same formula with today&apos;s shared question seed.</p>
          </div>
        </div>
      )}
    </div>
  );
}

type AptitudeLeaderboardEntry = { rank: number; profileId: number; username: string; avatar: string | null; xp: number; totalPoints: number; gamesPlayed: number };

function AptitudeBoard({ myProfileId }: { myProfileId?: number }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["/api/aptitude-games/leaderboard"],
    queryFn: () => customFetch<AptitudeLeaderboardEntry[]>("/api/aptitude-games/leaderboard"),
    refetchInterval: 60_000,
  });
  return <div className="space-y-5">
    <Card className="shadow-md border-purple-200/60 dark:border-purple-800/40">
      <CardHeader className="border-b bg-card pb-4"><CardTitle className="flex items-center gap-2 text-lg"><GameCover game="aptitude" className="h-7 w-7 rounded-lg object-cover ring-1 ring-black/5 dark:ring-white/10" /> Aptitude — All Levels</CardTitle></CardHeader>
      <CardContent className="p-0">
        {isLoading ? <div className="space-y-4 p-6">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          : isError ? <div className="p-10 text-center text-sm text-muted-foreground">Aptitude leaderboard could not be loaded. Please try again.</div>
          : !data?.length ? <div className="p-12 text-center text-muted-foreground"><Brain className="mx-auto mb-3 h-10 w-10 opacity-20" /><p className="font-medium">No completed Aptitude rounds yet.</p><p className="mt-1 text-sm">Answer the questions to claim the top spot.</p></div>
          : <div className="divide-y">{data.map((entry) => {
            const isMe = myProfileId !== undefined && entry.profileId === myProfileId;
            return <div key={entry.profileId} className={isMe ? "bg-purple-50/70 dark:bg-purple-950/20" : ""}>
              <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-4 px-3 py-4 sm:px-5">
                <RankNumber rank={entry.rank} />
                <div className="min-w-0 flex-1"><p title={entry.username} className={`min-w-0 truncate font-semibold ${isMe ? "text-purple-800 dark:text-purple-300" : ""}`}>{entry.username}</p><p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">{(entry as any).xp != null && <LevelBadge xp={(entry as any).xp} size="xs" />}{isMe && <span className="rounded-full bg-purple-600 px-1.5 py-px text-[8px] font-bold uppercase tracking-wider text-white">You</span>}{entry.gamesPlayed} game{entry.gamesPlayed !== 1 ? "s" : ""}</p></div>
                <div className="flex shrink-0 items-center gap-2"><div className="text-right"><p className="whitespace-nowrap text-lg font-black tabular-nums text-purple-600 dark:text-purple-400 sm:text-xl">{entry.totalPoints.toLocaleString()}</p><p className="mt-0.5 text-xs text-muted-foreground">pts</p></div></div>
              </div>
            </div>;
          })}</div>}
      </CardContent>
    </Card>
    <AptitudeScoringGuide />
  </div>;
}

// ─── Page ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

function LeaderboardScopeLinks({
  active,
}: {
  active: "all" | "sudoku" | "memory" | "jigsaw" | "word-search" | "minesweeper" | "slide-puzzle" | "game-2048" | "jumble" | "snake" | "pipe-connect" | "ball-roll" | "maze" | "maths-operator" | "light-connect" | "aptitude" | "box-push" | "liquid-tube" | "ball-sort" | "number-sums" | "nonogram" | "find-number" | "solitaire" | "spider" | "freecell" | "pyramid" | "tripeaks" | "crescent" | "color-loops" | "color-fill" | "color-balls" | "tens" | "crossword" | "number-search" | "number-path" | "color-connect" | "mastermind" | "typing-rush" | "shikaku" | "ring-sort" | "bolt-sort" | "traffic-jam" | "parking-lot" | "animal-escape" | "odd-images" | "memory-order" | "mahjong" | "rubiks" | "science-quiz" | "maths-quiz" | "gk-quiz";
}) {
  const [, setLocation] = useLocation();
  const links = ([
    { id: "all", href: "/leaderboard/", label: "All Games", icon: Trophy },
    { id: "sudoku", href: "/leaderboard/sudoku/", label: "Sudoku", icon: GAME_ICONS.sudoku },
    { id: "memory", href: "/leaderboard/memory/", label: "Memory Match", icon: GAME_ICONS.memory },
    { id: "jigsaw", href: "/leaderboard/jigsaw/", label: "Jigsaw", icon: GAME_ICONS.jigsaw },
    { id: "word-search", href: "/leaderboard/word-search/", label: "Word Search", icon: GAME_ICONS["word-search"] },
    { id: "minesweeper", href: "/leaderboard/minesweeper/", label: "Minesweeper", icon: GAME_ICONS.minesweeper },
    { id: "slide-puzzle", href: "/leaderboard/slide-puzzle/", label: "Slide Puzzle", icon: GAME_ICONS["slide-puzzle"] },
    { id: "game-2048", href: "/leaderboard/game-2048/", label: "2048", icon: GAME_ICONS["game-2048"] },
    { id: "jumble", href: "/leaderboard/jumble/", label: "Jumble Words", icon: GAME_ICONS.jumble },
    { id: "snake", href: "/leaderboard/snake/", label: "Snake", icon: GAME_ICONS.snake },
    { id: "pipe-connect", href: "/leaderboard/pipe-connect/", label: "Pipe Connect", icon: GAME_ICONS["pipe-connect"] },
    { id: "ball-roll", href: "/leaderboard/ball-roll/", label: "Ball Roll", icon: GAME_ICONS["ball-roll"] },
    { id: "maze", href: "/leaderboard/maze/", label: "Maze", icon: GAME_ICONS["maze"] },
    { id: "maths-operator", href: "/leaderboard/maths-operator/", label: "Maths Operator", icon: GAME_ICONS["maths-operator"] },
    { id: "light-connect", href: "/leaderboard/light-connect/", label: "Light Connect", icon: GAME_ICONS["light-connect"] },
    { id: "aptitude", href: "/leaderboard/aptitude/", label: "Aptitude", icon: GAME_ICONS.aptitude },
    { id: "box-push", href: "/leaderboard/box-push/", label: "Box Push", icon: GAME_ICONS["box-push"] },
    { id: "liquid-tube", href: "/leaderboard/liquid-tube/", label: "Liquid Tube", icon: GAME_ICONS["liquid-tube"] },
    { id: "ball-sort", href: "/leaderboard/ball-sort/", label: "Ball Sort", icon: GAME_ICONS["ball-sort"] },
    { id: "number-sums", href: "/leaderboard/number-sums/", label: "Number Sums", icon: GAME_ICONS["number-sums"] },
    { id: "nonogram", href: "/leaderboard/nonogram/", label: "Nonogram", icon: GAME_ICONS["nonogram"] },
    { id: "find-number", href: "/leaderboard/find-number/", label: "Find the Number", icon: GAME_ICONS["find-number"] },
    { id: "solitaire", href: "/leaderboard/solitaire/", label: "Solitaire", icon: GAME_ICONS["solitaire"] },
  { id: "spider", href: "/leaderboard/spider/", label: "Spider Solitaire", icon: GAME_ICONS["spider"] },
  { id: "freecell", href: "/leaderboard/freecell/", label: "FreeCell Solitaire", icon: GAME_ICONS["freecell"] },
  { id: "pyramid", href: "/leaderboard/pyramid/", label: "Pyramid Solitaire", icon: GAME_ICONS["pyramid"] },
  { id: "tripeaks", href: "/leaderboard/tripeaks/", label: "Tripeaks Solitaire", icon: GAME_ICONS["tripeaks"] },
  { id: "crescent", href: "/leaderboard/crescent/", label: "Crescent Solitaire", icon: GAME_ICONS["crescent"] },
    { id: "color-loops", href: "/leaderboard/color-loops/", label: "Color Loops", icon: GAME_ICONS["color-loops"] },
    { id: "color-fill", href: "/leaderboard/color-fill/", label: "Color Fill", icon: GAME_ICONS["color-fill"] },
    { id: "color-balls", href: "/leaderboard/color-balls/", label: "Color Balls", icon: GAME_ICONS["color-balls"] },
    { id: "tens", href: "/leaderboard/tens/", label: "Tens", icon: GAME_ICONS.tens },
    { id: "crossword", href: "/leaderboard/crossword/", label: "Crossword", icon: GAME_ICONS.crossword },
    { id: "number-search", href: "/leaderboard/number-search/", label: "Number Search", icon: GAME_ICONS["number-search"] },
    { id: "number-path", href: "/leaderboard/number-path/", label: "Number Path", icon: GAME_ICONS["number-path"] },
    { id: "color-connect", href: "/leaderboard/color-connect/", label: "Color Connect", icon: GAME_ICONS["color-connect"] },
    { id: "mastermind", href: "/leaderboard/mastermind/", label: "Mastermind", icon: GAME_ICONS["mastermind"] },
    { id: "typing-rush", href: "/leaderboard/typing-rush/", label: "Typing Rush", icon: GAME_ICONS["typing-rush"] },
    { id: "shikaku", href: "/leaderboard/shikaku/", label: "Shikaku", icon: GAME_ICONS["shikaku"] },
    { id: "ring-sort", href: "/leaderboard/ring-sort/", label: "Ring Sort", icon: GAME_ICONS["ring-sort"] },
    { id: "bolt-sort", href: "/leaderboard/bolt-sort/", label: "Bolt Sort", icon: GAME_ICONS["bolt-sort"] },
    { id: "traffic-jam", href: "/leaderboard/traffic-jam/", label: "Traffic Jam", icon: GAME_ICONS["traffic-jam"] },
    { id: "parking-lot", href: "/leaderboard/parking-lot/", label: "Parking Lot", icon: GAME_ICONS["parking-lot"] },
    { id: "animal-escape", href: "/leaderboard/animal-escape/", label: "Animal Escape", icon: GAME_ICONS["animal-escape"] },
    { id: "odd-images", href: "/leaderboard/odd-images/", label: "Odd Images", icon: GAME_ICONS["odd-images"] },
    { id: "memory-order", href: "/leaderboard/memory-order/", label: "Memory Order", icon: GAME_ICONS["memory-order"] },
    { id: "mahjong", href: "/leaderboard/mahjong/", label: "Mahjong Solitaire", icon: GAME_ICONS.mahjong },
    { id: "rubiks", href: "/leaderboard/rubiks/", label: "Rubik's Cube", icon: GAME_ICONS.rubiks },
    { id: "science-quiz", href: "/leaderboard/science-quiz/", label: "Science Quiz", icon: GAME_ICONS["science-quiz"] },
    { id: "maths-quiz", href: "/leaderboard/maths-quiz/", label: "Maths Quiz", icon: GAME_ICONS["maths-quiz"] },
    { id: "gk-quiz", href: "/leaderboard/gk-quiz/", label: "GK Quiz", icon: GAME_ICONS["gk-quiz"] },
  ] as const).filter((link) => (RUBIKS_VISIBLE || link.id !== "rubiks") && (BOLT_SORT_VISIBLE || link.id !== "bolt-sort"));
  const selected = links.find((link) => link.id === active) ?? links[0];
  const SelectedIcon = selected.icon;
  const groupedLinks = GAME_CATEGORY_ORDER
    .map((category) => ({
      category,
      items: links.filter((link) => gameCategoryFor(link.id) === category),
    }))
    .filter((group) => group.items.length > 0);

  return (
    <div className="leaderboard-game-picker flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2">
      <span className="leaderboard-game-picker-label flex shrink-0 items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        <Trophy className="h-3.5 w-3.5" /> Leaderboard
      </span>
      <Select value={active} onValueChange={(value) => {
        const target = links.find((link) => link.id === value);
        if (target) setLocation(target.href);
      }}>
        <SelectTrigger className="leaderboard-game-picker-trigger h-9 flex-1 bg-background" aria-label="Leaderboard game">
          <SelectValue>
            <span className="leaderboard-game-picker-value flex items-center gap-2">
              <SelectedIcon className={`h-4 w-4 shrink-0 ${gameIconColor(active)}`} />
              <span className="leaderboard-game-picker-name">{selected.label}</span>
            </span>
          </SelectValue>
        </SelectTrigger>
        <SelectContent className="max-h-80 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-border">
          {links.filter((link) => link.id === "all").map(({ id, label, icon: Icon }) => (
            <SelectItem key={id} value={id}>
              <span className="flex items-center gap-2">
                <Icon className={`h-4 w-4 shrink-0 ${gameIconColor(id)}`} />
                {label}
              </span>
            </SelectItem>
          ))}
          {groupedLinks.map((group) => (
            <SelectGroup key={group.category}>
              <SelectLabel>{GAME_CATEGORY_LABELS[group.category]}</SelectLabel>
              {group.items.map(({ id, label, icon: Icon }) => (
                <SelectItem key={id} value={id}>
                  <span className="flex items-center gap-2">
                    <Icon className={`h-4 w-4 shrink-0 ${gameIconColor(id)}`} />
                    {label}
                  </span>
                </SelectItem>
              ))}
            </SelectGroup>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

const PLAY_LINKS: Record<
  "sudoku" | "memory" | "jigsaw" | "word-search" | "minesweeper" | "slide-puzzle" | "game-2048" | "jumble" | "snake" | "pipe-connect" | "ball-roll" | "maze" | "maths-operator" | "light-connect" | "aptitude" | "box-push" | "liquid-tube" | "ball-sort" | "number-sums" | "nonogram" | "find-number" | "solitaire" | "spider" | "freecell" | "pyramid" | "tripeaks" | "crescent" | "color-loops" | "color-fill" | "color-balls" | "tens" | "crossword" | "number-search" | "number-path" | "color-connect" | "mastermind" | "typing-rush" | "shikaku" | "ring-sort" | "bolt-sort" | "traffic-jam" | "parking-lot" | "animal-escape" | "odd-images" | "memory-order" | "mahjong" | "rubiks" | "science-quiz" | "maths-quiz" | "gk-quiz",
  { href: string; label: string; ariaLabel: string; icon: typeof Zap; borderClass: string; iconClass: string }
> = {
  sudoku: { href: "/sudoku", label: "Play Sudoku", ariaLabel: "Play Sudoku", icon: GAME_ICONS.sudoku, borderClass: "border-border", iconClass: "text-primary" },
  memory: { href: "/memory/", label: "Play Memory", ariaLabel: "Play Memory Match", icon: GAME_ICONS.memory, borderClass: "border-border", iconClass: "text-primary" },
  jigsaw: { href: "/jigsaw", label: "Play Jigsaw", ariaLabel: "Play Jigsaw", icon: GAME_ICONS.jigsaw, borderClass: "border-border", iconClass: "text-amber-600" },
  "word-search": { href: "/word-search", label: "Word Search", ariaLabel: "Play Word Search", icon: GAME_ICONS["word-search"], borderClass: "border-violet-200 dark:border-violet-800", iconClass: "text-violet-600" },
  minesweeper: { href: "/minesweeper", label: "Minesweeper", ariaLabel: "Play Minesweeper", icon: GAME_ICONS.minesweeper, borderClass: "border-emerald-200 dark:border-emerald-800", iconClass: "text-emerald-600" },
  "slide-puzzle": { href: "/slide-puzzle", label: "Slide Puzzle", ariaLabel: "Play Slide Puzzle", icon: GAME_ICONS["slide-puzzle"], borderClass: "border-sky-200 dark:border-sky-800", iconClass: "text-sky-600" },
  "game-2048": { href: "/game-2048", label: "2048", ariaLabel: "Play 2048", icon: GAME_ICONS["game-2048"], borderClass: "border-orange-200 dark:border-orange-800", iconClass: "text-orange-600" },
  jumble: { href: "/jumble", label: "Jumble Words", ariaLabel: "Play Jumble Words", icon: GAME_ICONS.jumble, borderClass: "border-cyan-200 dark:border-cyan-800", iconClass: "text-cyan-600" },
  snake: { href: "/snake", label: "Snake", ariaLabel: "Play Snake", icon: GAME_ICONS.snake, borderClass: "border-green-200 dark:border-green-800", iconClass: "text-green-600" },
  "pipe-connect": { href: "/pipe-connect", label: "Pipe Connect", ariaLabel: "Play Pipe Connect", icon: GAME_ICONS["pipe-connect"], borderClass: "border-sky-200 dark:border-sky-800", iconClass: "text-sky-600" },
  "ball-roll": { href: "/ball-roll", label: "Ball Roll", ariaLabel: "Play Ball Roll", icon: GAME_ICONS["ball-roll"], borderClass: "border-emerald-200 dark:border-emerald-800", iconClass: "text-emerald-600" },
  maze: { href: "/maze", label: "Maze", ariaLabel: "Play Maze", icon: GAME_ICONS["maze"], borderClass: "border-teal-200 dark:border-teal-800", iconClass: "text-teal-600" },
  "maths-operator": { href: "/maths-operator", label: "Maths Operator", ariaLabel: "Play Maths Operator", icon: GAME_ICONS["maths-operator"], borderClass: "border-indigo-200 dark:border-indigo-800", iconClass: "text-indigo-600" },
  "light-connect": { href: "/light-connect", label: "Light Connect", ariaLabel: "Play Light Connect", icon: GAME_ICONS["light-connect"], borderClass: "border-amber-200 dark:border-amber-800", iconClass: "text-amber-500" },
  aptitude: { href: "/aptitude", label: "Aptitude", ariaLabel: "Play Aptitude", icon: GAME_ICONS.aptitude, borderClass: "border-purple-200 dark:border-purple-800", iconClass: "text-purple-600" },
  "box-push": { href: "/box-push", label: "Box Push", ariaLabel: "Play Box Push", icon: GAME_ICONS["box-push"], borderClass: "border-lime-200 dark:border-lime-800", iconClass: "text-lime-600" },
  "liquid-tube": { href: "/liquid-tube", label: "Liquid Tube", ariaLabel: "Play Liquid Tube", icon: GAME_ICONS["liquid-tube"], borderClass: "border-cyan-200 dark:border-cyan-800", iconClass: "text-cyan-600" },
  "ball-sort": { href: "/ball-sort", label: "Ball Sort", ariaLabel: "Play Ball Sort", icon: GAME_ICONS["ball-sort"], borderClass: "border-pink-200 dark:border-pink-800", iconClass: "text-pink-600" },
  "number-sums": { href: "/number-sums", label: "Number Sums", ariaLabel: "Play Number Sums", icon: GAME_ICONS["number-sums"], borderClass: "border-indigo-200 dark:border-indigo-800", iconClass: "text-indigo-600" },
  "nonogram": { href: "/nonogram", label: "Nonogram", ariaLabel: "Play Nonogram", icon: GAME_ICONS["nonogram"], borderClass: "border-teal-200 dark:border-teal-800", iconClass: "text-teal-600" },
  "find-number": { href: "/find-number", label: "Find the Number", ariaLabel: "Play Find the Number", icon: GAME_ICONS["find-number"], borderClass: "border-purple-200 dark:border-purple-800", iconClass: "text-purple-600" },
  "solitaire": { href: "/solitaire", label: "Solitaire", ariaLabel: "Play Solitaire", icon: GAME_ICONS["solitaire"], borderClass: "border-rose-200 dark:border-rose-800", iconClass: "text-rose-600" },
  "spider": { href: "/spider", label: "Spider Solitaire", ariaLabel: "Play Spider Solitaire", icon: GAME_ICONS["spider"], borderClass: "border-violet-200 dark:border-violet-800", iconClass: "text-violet-600" },
  "freecell": { href: "/freecell", label: "FreeCell Solitaire", ariaLabel: "Play FreeCell Solitaire", icon: GAME_ICONS["freecell"], borderClass: "border-violet-200 dark:border-violet-800", iconClass: "text-violet-600" },
  "pyramid": { href: "/pyramid", label: "Pyramid Solitaire", ariaLabel: "Play Pyramid Solitaire", icon: GAME_ICONS["pyramid"], borderClass: "border-amber-200 dark:border-amber-800", iconClass: "text-amber-600" },
  "tripeaks": { href: "/tripeaks", label: "Tripeaks Solitaire", ariaLabel: "Play Tripeaks Solitaire", icon: GAME_ICONS["tripeaks"], borderClass: "border-emerald-200 dark:border-emerald-800", iconClass: "text-emerald-600" },
  "crescent": { href: "/crescent", label: "Crescent Solitaire", ariaLabel: "Play Crescent Solitaire", icon: GAME_ICONS["crescent"], borderClass: "border-sky-200 dark:border-sky-800", iconClass: "text-sky-600" },
  "color-loops": { href: "/color-loops", label: "Color Loops", ariaLabel: "Play Color Loops", icon: GAME_ICONS["color-loops"], borderClass: "border-rose-200 dark:border-rose-800", iconClass: "text-rose-600" },
  "color-fill": { href: "/color-fill", label: "Color Fill", ariaLabel: "Play Color Fill", icon: GAME_ICONS["color-fill"], borderClass: "border-violet-200 dark:border-violet-800", iconClass: "text-violet-600" },
  "color-balls": { href: "/color-balls", label: "Color Balls", ariaLabel: "Play Color Balls", icon: GAME_ICONS["color-balls"], borderClass: "border-rose-200 dark:border-rose-800", iconClass: "text-rose-600" },
  "tens": { href: "/tens", label: "Tens", ariaLabel: "Play Tens", icon: GAME_ICONS.tens, borderClass: "border-indigo-200 dark:border-indigo-800", iconClass: "text-indigo-600" },
  "crossword": { href: "/crossword", label: "Crossword", ariaLabel: "Play Crossword", icon: GAME_ICONS.crossword, borderClass: "border-amber-200 dark:border-amber-800", iconClass: "text-amber-700" },
  "number-search": { href: "/number-search", label: "Number Search", ariaLabel: "Play Number Search", icon: GAME_ICONS["number-search"], borderClass: "border-emerald-200 dark:border-emerald-800", iconClass: "text-emerald-600" },
  "number-path": { href: "/number-path", label: "Number Path", ariaLabel: "Play Number Path", icon: GAME_ICONS["number-path"], borderClass: "border-indigo-200 dark:border-indigo-800", iconClass: "text-indigo-600" },
  "color-connect": { href: "/color-connect", label: "Color Connect", ariaLabel: "Play Color Connect", icon: GAME_ICONS["color-connect"], borderClass: "border-purple-200 dark:border-purple-800", iconClass: "text-purple-600" },
  "mastermind": { href: "/mastermind", label: "Mastermind", ariaLabel: "Play Mastermind", icon: GAME_ICONS["mastermind"], borderClass: "border-rose-200 dark:border-rose-800", iconClass: "text-rose-600" },
  "typing-rush": { href: "/typing-rush", label: "Typing Rush", ariaLabel: "Play Typing Rush", icon: GAME_ICONS["typing-rush"], borderClass: "border-sky-200 dark:border-sky-800", iconClass: "text-sky-600" },
  "shikaku": { href: "/shikaku", label: "Shikaku", ariaLabel: "Play Shikaku", icon: GAME_ICONS["shikaku"], borderClass: "border-sky-200 dark:border-sky-800", iconClass: "text-sky-600" },
  "ring-sort": { href: "/ring-sort", label: "Ring Sort", ariaLabel: "Play Ring Sort", icon: GAME_ICONS["ring-sort"], borderClass: "border-violet-200 dark:border-violet-800", iconClass: "text-violet-600" },
  "bolt-sort": { href: "/bolt-sort", label: "Bolt Sort", ariaLabel: "Play Bolt Sort", icon: GAME_ICONS["bolt-sort"], borderClass: "border-orange-200 dark:border-orange-800", iconClass: "text-orange-600" },
  "traffic-jam": { href: "/traffic-jam", label: "Traffic Jam", ariaLabel: "Play Traffic Jam", icon: GAME_ICONS["traffic-jam"], borderClass: "border-red-200 dark:border-red-800", iconClass: "text-red-600" },
  "parking-lot": { href: "/parking-lot", label: "Parking Lot", ariaLabel: "Play Parking Lot", icon: GAME_ICONS["parking-lot"], borderClass: "border-orange-200 dark:border-orange-800", iconClass: "text-orange-600" },
  "animal-escape": { href: "/animal-escape", label: "Animal Escape", ariaLabel: "Play Animal Escape", icon: GAME_ICONS["animal-escape"], borderClass: "border-amber-200 dark:border-amber-800", iconClass: "text-amber-500" },
  "odd-images": { href: "/odd-images", label: "Odd Images", ariaLabel: "Play Odd Images", icon: GAME_ICONS["odd-images"], borderClass: "border-teal-200 dark:border-teal-800", iconClass: "text-teal-600" },
  "memory-order": { href: "/memory-order", label: "Memory Order", ariaLabel: "Play Memory Order", icon: GAME_ICONS["memory-order"], borderClass: "border-fuchsia-200 dark:border-fuchsia-800", iconClass: "text-fuchsia-600" },
  mahjong: { href: "/mahjong", label: "Mahjong", ariaLabel: "Play Mahjong Solitaire", icon: GAME_ICONS.mahjong, borderClass: "border-emerald-200 dark:border-emerald-800", iconClass: "text-emerald-600" },
  rubiks: { href: "/rubiks", label: "Rubik's Cube", ariaLabel: "Play Rubik's Cube", icon: GAME_ICONS.rubiks, borderClass: "border-rose-200 dark:border-rose-800", iconClass: "text-rose-600" },
  "science-quiz": { href: "/quiz/science", label: "Science Quiz", ariaLabel: "Play Science Quiz", icon: GAME_ICONS["science-quiz"], borderClass: "border-violet-200 dark:border-violet-800", iconClass: "text-violet-600" },
  "maths-quiz": { href: "/quiz/maths", label: "Maths Quiz", ariaLabel: "Play Maths Quiz", icon: GAME_ICONS["maths-quiz"], borderClass: "border-sky-200 dark:border-sky-800", iconClass: "text-sky-600" },
  "gk-quiz": { href: "/quiz/gk", label: "GK Quiz", ariaLabel: "Play GK Quiz", icon: GAME_ICONS["gk-quiz"], borderClass: "border-amber-200 dark:border-amber-800", iconClass: "text-amber-600" },
};

// ─── Festive event leaderboard ────────────────────────────────────────────────

function FestiveBoard({ myProfileId }: { myProfileId?: number }) {
  const { data: status } = useQuery<FestiveStatus>({
    queryKey: ["/api/festive/status"],
    queryFn: () => customFetch<FestiveStatus>("/api/festive/status"),
    refetchInterval: 60_000,
  });
  const { data, isLoading } = useQuery<FestiveLeaderboardData>({
    queryKey: ["/api/festive/leaderboard"],
    queryFn: () => customFetch<FestiveLeaderboardData>("/api/festive/leaderboard"),
    refetchInterval: 30_000,
    enabled: status?.phase === "active" || status?.phase === "ended",
  });

  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const event = data?.event ?? status?.event ?? null;
  const frameUrl = event?.frameImageUrl ?? null;
  const bgUrl = event?.backgroundImageUrl ?? null;

  const endsAt = data?.endsAt ? new Date(data.endsAt).getTime() : null;
  const msLeft = endsAt !== null ? endsAt - now : null;
  const countdown =
    msLeft === null
      ? null
      : msLeft <= 0
        ? "Ended"
        : msLeft >= 86_400_000
          ? `${Math.floor(msLeft / 86_400_000)}d ${Math.floor((msLeft % 86_400_000) / 3_600_000)}h left`
          : msLeft >= 3_600_000
            ? `${Math.floor(msLeft / 3_600_000)}h ${Math.floor((msLeft % 3_600_000) / 60_000)}m left`
            : `${Math.max(1, Math.floor(msLeft / 60_000))}m left`;

  const dateRange = event
    ? `${new Date(event.startDate).toLocaleDateString("en-US", { month: "short", day: "numeric" })} – ${new Date(event.endDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`
    : "";

  const gems = event?.gems ?? [];
  const placeEmoji = ["🥇", "🥈", "🥉"];

  return (
    <div className="relative space-y-5">
      {/* Custom background image, or a default festive gradient */}
      <div
        aria-hidden
        className={`pointer-events-none absolute inset-0 -z-10 rounded-3xl ${
          bgUrl
            ? "bg-cover bg-center opacity-45"
            : "bg-gradient-to-br from-fuchsia-200/60 via-rose-100/50 to-amber-200/60 dark:from-fuchsia-950/60 dark:via-rose-950/40 dark:to-amber-950/50"
        }`}
        style={bgUrl ? { backgroundImage: `url(${bgUrl})` } : undefined}
      />

      {/* Event banner */}
      <div className="relative overflow-hidden rounded-2xl border border-fuchsia-200 bg-gradient-to-r from-fuchsia-50 via-rose-50 to-amber-50 px-4 py-4 text-center dark:border-fuchsia-900 dark:from-fuchsia-950/60 dark:via-rose-950/40 dark:to-amber-950/40">
        <PartyPopper className="mx-auto mb-1.5 h-7 w-7 text-fuchsia-500" />
        <h2 className="font-serif text-xl font-bold tracking-tight sm:text-2xl">
          {event?.name ?? "Festival"} Leaderboard
        </h2>
        <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
          {dateRange}
          {countdown && (
            <span className="ml-2 inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
              <Timer className="h-3 w-3" /> {countdown}
            </span>
          )}
        </p>
        {gems.length >= 3 && (
          <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs font-semibold text-foreground/80">
            {gems.slice(0, 3).map((g, i) => (
              <span key={i} className="inline-flex items-center gap-1">
                <span>{placeEmoji[i]}</span>
                <span className="tabular-nums">{g.toLocaleString()} gems</span>
              </span>
            ))}
            <span className="inline-flex items-center gap-1 text-muted-foreground">
              <Gift className="h-3.5 w-3.5" /> + festival badges for top 3
            </span>
          </div>
        )}
      </div>

      {/* Board with optional decorative frame (CSS border-image: only the
          image edges render as the border, so any rectangular festive image
          works and the centre never covers the list) */}
      <div
        className="relative"
        style={
          frameUrl
            ? {
                borderImage: `url("${frameUrl}") 15% / 24px stretch`,
                borderWidth: 24,
                borderStyle: "solid",
                borderColor: "transparent",
              }
            : undefined
        }
      >
        <Card className="shadow-md border-fuchsia-300 dark:border-fuchsia-800 bg-card/70 backdrop-blur-[2px]">
          <CardHeader className="bg-card pb-4 border-b">
            <CardTitle className="text-lg flex items-center gap-2">
              <PartyPopper className="w-5 h-5 text-fuchsia-500" />
              {event?.name ?? "Festival"} — Total Score Ranking
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-6 space-y-4">
                {[1, 2, 3, 4, 5].map((i) => (
                  <Skeleton key={i} className="h-14 w-full" />
                ))}
              </div>
            ) : !data || data.entries.length === 0 ? (
              <div className="p-12 text-center text-muted-foreground">
                <PartyPopper className="w-10 h-10 mx-auto mb-3 opacity-20" />
                <p className="font-medium">No festival points yet.</p>
                <p className="text-sm mt-1">
                  Play any game during the event window to earn points and climb the festival rankings!
                </p>
              </div>
            ) : (
              <div className="divide-y">
                {data.entries.map((entry) => {
                  const isMe = myProfileId !== undefined && entry.profileId === myProfileId;
                  return (
                    <div
                      key={entry.profileId}
                      className={`flex items-center justify-between gap-2 px-3 sm:px-5 py-4 transition-colors ${isMe ? "bg-primary/8" : ""}`}
                    >
                      <div className="min-w-0 flex-1 flex items-center gap-2 sm:gap-4">
                        <RankNumber rank={entry.rank} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <p
                              title={entry.username}
                              className={`min-w-0 flex-1 font-semibold truncate ${isMe ? "text-primary" : ""}`}
                            >
                              {entry.username}
                            </p>
                            {isMe && (
                              <span className="rounded-full bg-primary px-1.5 py-px text-[8px] font-bold uppercase tracking-wider text-primary-foreground">You</span>
                            )}
                          </div>
                          <div className="mt-1.5 flex items-center gap-2">
                            <LevelBadge xp={entry.xp} size="xs" />
                            {typeof entry.xp === "number" && (() => {
                              const lvl = getLevelFromXp(entry.xp);
                              return (
                                <>
                                  <div className="h-1 w-16 overflow-hidden rounded-full bg-muted sm:w-24">
                                    <div
                                      className="h-full rounded-full transition-all"
                                      style={{ width: `${lvl.progress}%`, backgroundColor: lvl.color }}
                                    />
                                  </div>
                                  <span className="text-[10px] font-medium text-muted-foreground tabular-nums whitespace-nowrap">
                                    {lvl.name} · {entry.xp.toLocaleString()} XP
                                  </span>
                                </>
                              );
                            })()}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0 ml-1 sm:ml-4">
                        <div className="text-right">
                          <p className="text-lg sm:text-xl font-black text-fuchsia-600 dark:text-fuchsia-400 tabular-nums whitespace-nowrap">
                            {entry.totalPoints.toLocaleString()}
                          </p>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {entry.games} game{entry.games !== 1 ? "s" : ""}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <p className="text-center text-xs text-muted-foreground">
        Top 3 players when the event ends win festival badges and bonus gems.
      </p>
    </div>
  );
}

export default function Leaderboard({
  gamePage: routeGamePage,
}: {
  gamePage?: "sudoku" | "memory" | "jigsaw" | "word-search" | "minesweeper" | "slide-puzzle" | "game-2048" | "jumble" | "snake" | "pipe-connect" | "ball-roll" | "maze" | "maths-operator" | "light-connect" | "aptitude" | "box-push" | "liquid-tube" | "ball-sort" | "number-sums" | "nonogram" | "find-number" | "solitaire" | "spider" | "freecell" | "pyramid" | "tripeaks" | "crescent" | "color-loops" | "color-fill" | "color-balls" | "tens" | "crossword" | "number-search" | "number-path" | "color-connect" | "mastermind" | "typing-rush" | "shikaku" | "ring-sort" | "bolt-sort" | "traffic-jam" | "parking-lot" | "animal-escape" | "odd-images" | "memory-order" | "mahjong" | "rubiks" | "science-quiz" | "maths-quiz" | "gk-quiz";
} = {}) {
  const search = useSearch();
  const requestedTab = new URLSearchParams(search).get("tab");
  const gamePage =
    routeGamePage ??
    (requestedTab === "sudoku" || requestedTab === "memory" || requestedTab === "jigsaw" || requestedTab === "word-search" || requestedTab === "minesweeper" || requestedTab === "slide-puzzle" || requestedTab === "game-2048" || requestedTab === "jumble" || requestedTab === "snake" || requestedTab === "pipe-connect" || requestedTab === "ball-roll" || requestedTab === "maze" || requestedTab === "maths-operator" || requestedTab === "light-connect" || requestedTab === "aptitude" || requestedTab === "box-push" || requestedTab === "liquid-tube" || requestedTab === "ball-sort" || requestedTab === "number-sums" || requestedTab === "nonogram" || requestedTab === "find-number" || requestedTab === "solitaire" || requestedTab === "color-loops" || requestedTab === "color-fill" || requestedTab === "color-balls" || requestedTab === "tens" || requestedTab === "crossword" || requestedTab === "number-search" || requestedTab === "number-path" || requestedTab === "color-connect" || requestedTab === "mastermind" || requestedTab === "typing-rush" || requestedTab === "ring-sort" || requestedTab === "bolt-sort" || requestedTab === "traffic-jam" || requestedTab === "parking-lot" || requestedTab === "animal-escape" || requestedTab === "odd-images" || requestedTab === "memory-order" || requestedTab === "mahjong" || requestedTab === "rubiks" || requestedTab === "science-quiz" || requestedTab === "maths-quiz" || requestedTab === "gk-quiz" ? requestedTab : null);
  const initialTab: MainTab =
    requestedTab === "monthly" || requestedTab === "alltime"
      ? requestedTab
      : "weekly";
  usePageMeta({
    title:
      gamePage === "sudoku"
        ? "Sudoku Leaderboard | Play Brain Games . Online"
        : gamePage === "memory"
          ? "Memory Match Leaderboard | Play Brain Games . Online"
          : gamePage === "jigsaw"
            ? "Jigsaw Leaderboard | Play Brain Games . Online"
          : gamePage === "word-search"
            ? "Word Search Leaderboard | Play Brain Games . Online"
            : gamePage === "minesweeper"
              ? "Minesweeper Leaderboard | Play Brain Games . Online"
              : gamePage === "slide-puzzle"
                ? "Slide Puzzle Leaderboard | Play Brain Games . Online"
                : gamePage === "game-2048"
                  ? "2048 Leaderboard | Play Brain Games . Online"
                : gamePage === "jumble"
                  ? "Jumble Words Leaderboard | Play Brain Games . Online"
                : gamePage === "snake"
                  ? "Snake Leaderboard | Play Brain Games . Online"
                : gamePage === "pipe-connect"
                  ? "Pipe Connect Leaderboard | Play Brain Games . Online"
                : gamePage === "ball-roll"
                  ? "Ball Roll Leaderboard | Play Brain Games . Online"
                : gamePage === "maze"
                  ? "Maze Leaderboard | Play Brain Games . Online"
                : gamePage === "maths-operator"
                  ? "Maths Operator Leaderboard | Play Brain Games . Online"
                : gamePage === "light-connect"
                  ? "Light Connect Leaderboard | Play Brain Games . Online"
                : gamePage === "aptitude"
                  ? "Aptitude Leaderboard | Play Brain Games . Online"
                : gamePage === "box-push"
                  ? "Box Push Leaderboard | Play Brain Games . Online"
                : gamePage === "liquid-tube"
                  ? "Liquid Tube Leaderboard | Play Brain Games . Online"
                : gamePage === "ball-sort"
                  ? "Ball Sort Leaderboard | Play Brain Games . Online"
                : gamePage === "number-sums"
                  ? "Number Sums Leaderboard | Play Brain Games . Online"
                : gamePage === "nonogram"
                  ? "Nonogram Leaderboard | Play Brain Games . Online"
                  : gamePage === "find-number"
                    ? "Find the Number Leaderboard | Play Brain Games . Online"
                : gamePage === "solitaire"
                  ? "Solitaire Leaderboard | Play Brain Games . Online"
                : gamePage === "spider"
                  ? "Spider Solitaire Leaderboard | Play Brain Games . Online"
                  : gamePage === "freecell"
                  ? "FreeCell Solitaire Leaderboard | Play Brain Games . Online"
                  : gamePage === "pyramid"
                  ? "Pyramid Solitaire Leaderboard | Play Brain Games . Online"
                  : gamePage === "tripeaks"
                  ? "Tripeaks Solitaire Leaderboard | Play Brain Games . Online"
                  : gamePage === "crescent"
                  ? "Crescent Solitaire Leaderboard | Play Brain Games . Online"
                : gamePage === "color-loops"
                  ? "Color Loops Leaderboard | Play Brain Games . Online"
                : gamePage === "color-fill"
                  ? "Color Fill Leaderboard | Play Brain Games . Online"
                : gamePage === "color-balls"
                  ? "Color Balls Leaderboard | Play Brain Games . Online"
                : gamePage === "tens"
                  ? "Tens Leaderboard | Play Brain Games . Online"
                : gamePage === "crossword"
                  ? "Crossword Leaderboard | Play Brain Games . Online"
                : gamePage === "number-search"
                  ? "Number Search Leaderboard | Play Brain Games . Online"
                : gamePage === "number-path"
                  ? "Number Path Leaderboard | Play Brain Games . Online"
                : gamePage === "color-connect"
                  ? "Color Connect Leaderboard | Play Brain Games . Online"
                : gamePage === "mastermind"
                  ? "Mastermind Leaderboard | Play Brain Games . Online"
                : gamePage === "typing-rush"
                  ? "Typing Rush Leaderboard | Play Brain Games . Online"
                : gamePage === "shikaku"
                  ? "Shikaku Leaderboard | Play Brain Games . Online"
                : gamePage === "ring-sort"
                  ? "Ring Sort Leaderboard | Play Brain Games . Online"
                : gamePage === "bolt-sort"
                  ? "Bolt Sort Leaderboard | Play Brain Games . Online"
                : gamePage === "traffic-jam"
                  ? "Traffic Jam Leaderboard | Play Brain Games . Online"
                : gamePage === "parking-lot"
                  ? "Parking Lot Leaderboard | Play Brain Games . Online"
                : gamePage === "animal-escape"
                  ? "Animal Escape Leaderboard | Play Brain Games . Online"
                : gamePage === "odd-images"
                  ? "Odd Images Leaderboard | Play Brain Games . Online"
                : gamePage === "memory-order"
                  ? "Memory Order Leaderboard | Play Brain Games . Online"
                : gamePage === "mahjong"
                  ? "Mahjong Leaderboard | Play Brain Games . Online"
                : gamePage === "rubiks"
                  ? "Rubik's Cube Leaderboard | Play Brain Games . Online"
                : gamePage === "science-quiz"
                  ? "Science Quiz Leaderboard | Play Brain Games . Online"
                  : gamePage === "maths-quiz"
                    ? "Maths Quiz Leaderboard | Play Brain Games . Online"
                    : gamePage === "gk-quiz"
                      ? "GK Quiz Leaderboard | Play Brain Games . Online"
                      : "All Games Leaderboard | Play Brain Games . Online",
    description:
      gamePage === "sudoku"
        ? "Compare all-time Sudoku points across every grid size on Play Brain Games . Online."
        : gamePage === "memory"
          ? "Compare all-time Memory Match scores across every level on Play Brain Games . Online."
          : gamePage === "jigsaw"
            ? "Compare Jigsaw puzzle points across all board sizes on Play Brain Games . Online."
          : gamePage === "word-search"
            ? "Compare all-time Word Search points across every difficulty on Play Brain Games . Online."
            : gamePage === "minesweeper"
              ? "Compare all-time Minesweeper points across every board size on Play Brain Games . Online."
              : gamePage === "slide-puzzle"
                ? "Compare all-time Slide Puzzle points across every board size on Play Brain Games . Online."
                : gamePage === "game-2048"
                  ? "Compare all-time 2048 points across every board size on Play Brain Games . Online."
                : gamePage === "jumble"
                  ? "Compare all-time Jumble Words points across every level on Play Brain Games . Online."
                : gamePage === "snake"
                  ? "Compare all-time Snake points across every level on Play Brain Games . Online."
                : gamePage === "pipe-connect"
                  ? "Compare all-time Pipe Connect points across every level on Play Brain Games . Online."
                : gamePage === "ball-roll"
                  ? "Compare all-time Ball Roll points across every maze size on Play Brain Games . Online."
                : gamePage === "maze"
                  ? "Compare all-time Maze points across every maze size on Play Brain Games . Online."
                : gamePage === "maths-operator"
                  ? "Compare all-time Maths Operator points across every level on Play Brain Games . Online."
                : gamePage === "light-connect"
                  ? "Compare all-time Light Connect points across every level on Play Brain Games . Online."
                : gamePage === "aptitude"
                  ? "Compare all-time Aptitude points across every level on Play Brain Games . Online."
                : gamePage === "box-push"
                  ? "Compare all-time Box Push points across every level on Play Brain Games . Online."
                : gamePage === "liquid-tube"
                  ? "Compare all-time Liquid Tube points across every level on Play Brain Games . Online."
                : gamePage === "ball-sort"
                  ? "Compare all-time Ball Sort points across every level on Play Brain Games . Online."
                : gamePage === "number-sums"
                  ? "Compare all-time Number Sums points across every level on Play Brain Games . Online."
                : gamePage === "nonogram"
                  ? "Compare all-time Nonogram points across every level on Play Brain Games . Online."
                  : gamePage === "find-number"
                    ? "Compare all-time Find the Number points across every level on Play Brain Games . Online."
                : gamePage === "solitaire"
                  ? "Compare all-time Solitaire points across every level on Play Brain Games . Online."
                : gamePage === "spider"
                  ? "Compare all-time Spider Solitaire points across every level on Play Brain Games . Online."
                  : gamePage === "freecell"
                  ? "Compare all-time FreeCell Solitaire points across every level on Play Brain Games . Online."
                  : gamePage === "pyramid"
                  ? "Compare all-time Pyramid Solitaire points across every level on Play Brain Games . Online."
                  : gamePage === "tripeaks"
                  ? "Compare all-time Tripeaks Solitaire points across every level on Play Brain Games . Online."
                  : gamePage === "crescent"
                  ? "Compare all-time Crescent Solitaire points across every level on Play Brain Games . Online."
                : gamePage === "color-loops"
                  ? "Compare all-time Color Loops points across every level on Play Brain Games . Online."
                : gamePage === "color-fill"
                  ? "Compare all-time Color Fill points across every level on Play Brain Games . Online."
                : gamePage === "color-balls"
                  ? "Compare all-time Color Balls points across every level on Play Brain Games . Online."
                : gamePage === "tens"
                  ? "Compare all-time Tens points across every level on Play Brain Games . Online."
                : gamePage === "crossword"
                  ? "Compare all-time Crossword points across every level on Play Brain Games . Online."
                : gamePage === "number-search"
                  ? "Compare all-time Number Search points across every level on Play Brain Games . Online."
                : gamePage === "number-path"
                  ? "Compare all-time Number Path points across every level on Play Brain Games . Online."
                : gamePage === "color-connect"
                  ? "Compare all-time Color Connect points across every level on Play Brain Games . Online."
                : gamePage === "mastermind"
                  ? "Compare all-time Mastermind points across every level on Play Brain Games . Online."
                : gamePage === "typing-rush"
                  ? "Compare all-time Typing Rush points across every level on Play Brain Games . Online."
                : gamePage === "shikaku"
                  ? "Compare all-time Shikaku points across every level on Play Brain Games . Online."
                : gamePage === "ring-sort"
                  ? "Compare all-time Ring Sort points across every level on Play Brain Games . Online."
                : gamePage === "bolt-sort"
                  ? "Compare all-time Bolt Sort points across every level on Play Brain Games . Online."
                : gamePage === "traffic-jam"
                  ? "Compare all-time Traffic Jam points across every level on Play Brain Games . Online."
                : gamePage === "parking-lot"
                  ? "Compare all-time Parking Lot points across every level on Play Brain Games . Online."
                : gamePage === "animal-escape"
                  ? "Compare all-time Animal Escape points across every level on Play Brain Games . Online."
                : gamePage === "odd-images"
                  ? "Compare all-time Odd Images points across every level on Play Brain Games . Online."
                : gamePage === "memory-order"
                  ? "Compare all-time Memory Order points across every level on Play Brain Games . Online."
                : gamePage === "mahjong"
                  ? "Compare all-time Mahjong Solitaire points across every level on Play Brain Games . Online."
                : gamePage === "rubiks"
                  ? "Compare all-time Rubik's Cube points across every puzzle on Play Brain Games . Online."
                : gamePage === "science-quiz"
                  ? "Compare all-time Science Quiz points across every level on Play Brain Games . Online."
                  : gamePage === "maths-quiz"
                    ? "Compare all-time Maths Quiz points across every level on Play Brain Games . Online."
                    : gamePage === "gk-quiz"
                      ? "Compare all-time GK Quiz points across every level on Play Brain Games . Online."
                      : "Compare weekly, monthly, and all-time scores across all games on Play Brain Games . Online.",
    path: gamePage ? `/leaderboard/${gamePage}/` : "/leaderboard/",
  });
  const [tab, setTab] = useState<MainTab>(initialTab);
  const { profileId } = useAuth();
  const myProfileId = profileId ?? undefined;

  // Festive event: while active it takes the default tab slot in place of
  // All-Time (the tab bar only fits three options).
  const festiveStatusQuery = useQuery<FestiveStatus>({
    queryKey: ["/api/festive/status"],
    queryFn: () => customFetch<FestiveStatus>("/api/festive/status"),
    refetchInterval: 60_000,
  });
  const festiveActive = festiveStatusQuery.data?.phase === "active";
  const festiveEventName = festiveStatusQuery.data?.event?.name ?? "Festival";
  const tabChosenRef = useRef(false);

  useEffect(() => {
    if (festiveActive) {
      const explicitPeriodTab = requestedTab === "weekly" || requestedTab === "monthly";
      if (!tabChosenRef.current && !explicitPeriodTab) {
        // No explicit choice yet — the festive board is the default during the event.
        setTab("festive");
      } else if (tab === "alltime") {
        // All-Time is hidden while the event runs.
        setTab("weekly");
      }
    } else if (tab === "festive") {
      setTab("weekly");
    }
  }, [festiveActive, tab, requestedTab]);
  const title =
    gamePage === "sudoku"
      ? "Sudoku Leaderboard"
      : gamePage === "memory"
        ? "Memory Match Leaderboard"
        : gamePage === "jigsaw"
          ? "Jigsaw Leaderboard"
        : gamePage === "word-search"
          ? "Word Search Leaderboard"
          : gamePage === "minesweeper"
            ? "Minesweeper Leaderboard"
            : gamePage === "slide-puzzle"
              ? "Slide Puzzle Leaderboard"
              : gamePage === "game-2048"
                ? "2048 Leaderboard"
              : gamePage === "jumble"
                ? "Jumble Words Leaderboard"
              : gamePage === "snake"
                ? "Snake Leaderboard"
              : gamePage === "pipe-connect"
                ? "Pipe Connect Leaderboard"
              : gamePage === "ball-roll"
                ? "Ball Roll Leaderboard"
              : gamePage === "maze"
                ? "Maze Leaderboard"
              : gamePage === "maths-operator"
                ? "Maths Operator Leaderboard"
              : gamePage === "light-connect"
                ? "Light Connect Leaderboard"
              : gamePage === "aptitude"
                ? "Aptitude Leaderboard"
              : gamePage === "box-push"
                ? "Box Push Leaderboard"
              : gamePage === "liquid-tube"
                ? "Liquid Tube Leaderboard"
              : gamePage === "ball-sort"
                ? "Ball Sort Leaderboard"
              : gamePage === "number-sums"
                ? "Number Sums Leaderboard"
              : gamePage === "nonogram"
                ? "Nonogram Leaderboard"
                : gamePage === "find-number"
                  ? "Find the Number Leaderboard"
              : gamePage === "solitaire"
                ? "Solitaire Leaderboard"
              : gamePage === "spider"
                ? "Spider Solitaire Leaderboard"
                : gamePage === "freecell"
                ? "FreeCell Solitaire Leaderboard"
                : gamePage === "pyramid"
                ? "Pyramid Solitaire Leaderboard"
                : gamePage === "tripeaks"
                ? "Tripeaks Solitaire Leaderboard"
                : gamePage === "crescent"
                ? "Crescent Solitaire Leaderboard"
              : gamePage === "color-loops"
                ? "Color Loops Leaderboard"
              : gamePage === "color-fill"
                ? "Color Fill Leaderboard"
              : gamePage === "color-balls"
                ? "Color Balls Leaderboard"
              : gamePage === "tens"
                ? "Tens Leaderboard"
              : gamePage === "crossword"
                ? "Crossword Leaderboard"
              : gamePage === "number-search"
                ? "Number Search Leaderboard"
              : gamePage === "number-path"
                ? "Number Path Leaderboard"
              : gamePage === "color-connect"
                ? "Color Connect Leaderboard"
              : gamePage === "mastermind"
                ? "Mastermind Leaderboard"
              : gamePage === "typing-rush"
                ? "Typing Rush Leaderboard"
              : gamePage === "shikaku"
                ? "Shikaku Leaderboard"
              : gamePage === "ring-sort"
                ? "Ring Sort Leaderboard"
              : gamePage === "bolt-sort"
                ? "Bolt Sort Leaderboard"
              : gamePage === "traffic-jam"
                ? "Traffic Jam Leaderboard"
              : gamePage === "parking-lot"
                ? "Parking Lot Leaderboard"
              : gamePage === "animal-escape"
                ? "Animal Escape Leaderboard"
              : gamePage === "odd-images"
                ? "Odd Images Leaderboard"
              : gamePage === "memory-order"
                ? "Memory Order Leaderboard"
              : gamePage === "mahjong"
                ? "Mahjong Solitaire Leaderboard"
              : gamePage === "rubiks"
                ? "Rubik's Cube Leaderboard"
              : gamePage === "science-quiz"
                ? "Science Quiz Leaderboard"
                : gamePage === "maths-quiz"
                  ? "Maths Quiz Leaderboard"
                  : gamePage === "gk-quiz"
                    ? "GK Quiz Leaderboard"
                    : "Leaderboard";
  const subtitle =
    gamePage === "sudoku"
      ? "All-time points across every Sudoku grid size."
      : gamePage === "memory"
        ? "All-time scores across every Memory Match level."
        : gamePage === "jigsaw"
          ? "All-time points across every Jigsaw board size."
        : gamePage === "word-search"
          ? "All-time points across every Word Search difficulty."
          : gamePage === "minesweeper"
            ? "All-time points across every Minesweeper board size."
            : gamePage === "slide-puzzle"
              ? "All-time points across every Slide Puzzle board size."
              : gamePage === "game-2048"
                ? "All-time points across every 2048 board size."
              : gamePage === "jumble"
                ? "All-time points across every Jumble Words level."
              : gamePage === "snake"
                ? "All-time points across every Snake level."
              : gamePage === "pipe-connect"
                ? "All-time points across every Pipe Connect level."
              : gamePage === "ball-roll"
                ? "All-time points across every Ball Roll maze size."
              : gamePage === "maze"
                ? "All-time points across every Maze size."
              : gamePage === "maths-operator"
                ? "All-time points across every Maths Operator level."
              : gamePage === "light-connect"
                ? "All-time points across every Light Connect level."
              : gamePage === "aptitude"
                ? "All-time points across every Aptitude level."
              : gamePage === "box-push"
                ? "All-time points across every Box Push level."
              : gamePage === "liquid-tube"
                ? "All-time points across every Liquid Tube level."
              : gamePage === "ball-sort"
                ? "All-time points across every Ball Sort level."
              : gamePage === "number-sums"
                ? "All-time points across every Number Sums level."
              : gamePage === "nonogram"
                ? "All-time points across every Nonogram level."
                : gamePage === "find-number"
                  ? "All-time points across every Find the Number level."
              : gamePage === "solitaire"
                ? "All-time points across every Solitaire level."
              : gamePage === "spider"
                ? "All-time points across every Spider Solitaire level."
                : gamePage === "freecell"
                ? "All-time points across every FreeCell Solitaire level."
                : gamePage === "pyramid"
                ? "All-time points across every Pyramid Solitaire level."
                : gamePage === "tripeaks"
                ? "All-time points across every Tripeaks Solitaire level."
                : gamePage === "crescent"
                ? "All-time points across every Crescent Solitaire level."
              : gamePage === "color-loops"
                ? "All-time points across every Color Loops level."
              : gamePage === "color-fill"
                ? "All-time points across every Color Fill level."
              : gamePage === "color-balls"
                ? "All-time points across every Color Balls level."
              : gamePage === "tens"
                ? "All-time points across every Tens level."
              : gamePage === "crossword"
                ? "All-time points across every Crossword level."
              : gamePage === "number-search"
                ? "All-time points across every Number Search level."
              : gamePage === "number-path"
                ? "All-time points across every Number Path level."
              : gamePage === "color-connect"
                ? "All-time points across every Color Connect level."
              : gamePage === "mastermind"
                ? "All-time points across every Mastermind level."
              : gamePage === "typing-rush"
                ? "All-time points across every Typing Rush level."
              : gamePage === "shikaku"
                ? "All-time points across every Shikaku level."
              : gamePage === "ring-sort"
                ? "All-time points across every Ring Sort level."
              : gamePage === "bolt-sort"
                ? "All-time points across every Bolt Sort level."
              : gamePage === "traffic-jam"
                ? "All-time points across every Traffic Jam level."
              : gamePage === "parking-lot"
                ? "All-time points across every Parking Lot level."
              : gamePage === "animal-escape"
                ? "All-time points across every Animal Escape level."
              : gamePage === "odd-images"
                ? "All-time points across every Odd Images level."
              : gamePage === "memory-order"
                ? "All-time points across every Memory Order level."
              : gamePage === "mahjong"
                ? "All-time points across every Mahjong level."
              : gamePage === "rubiks"
                ? "All-time points across every Rubik's Cube puzzle."
              : gamePage === "science-quiz"
                ? "All-time points across every Science Quiz level."
                : gamePage === "maths-quiz"
                  ? "All-time points across every Maths Quiz level."
                  : gamePage === "gk-quiz"
                    ? "All-time points across every GK Quiz level."
                    : "Weekly, monthly, and all-time rankings across all games.";

  return (
    <div className="max-w-2xl md:max-w-3xl lg:max-w-6xl mx-auto w-full space-y-3 sm:space-y-6 animate-in fade-in duration-500">
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2 bg-card rounded-xl sm:rounded-2xl px-3 py-2.5 sm:px-5 sm:py-4 border border-border">
          <div className="space-y-0.5 min-w-0 flex-1">
            <h1 className="text-xl sm:text-3xl font-serif font-bold tracking-tight leading-tight">
              {title}
            </h1>
            <p className="text-sm text-muted-foreground hidden sm:block">
              {subtitle}
            </p>
          </div>
          {(() => {
            const playLink = gamePage ? PLAY_LINKS[gamePage] : null;
            if (!playLink) return null;
            const PlayIcon = playLink.icon;
            return (
              <Link
                href={playLink.href}
                aria-label={playLink.ariaLabel}
                title={playLink.ariaLabel}
                className={`inline-flex items-center gap-1.5 rounded-lg border bg-card p-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted sm:px-2.5 sm:py-1.5 sm:text-sm ${playLink.borderClass}`}
              >
                <PlayIcon className={`h-3.5 w-3.5 ${playLink.iconClass}`} />
                <span className="hidden sm:inline">{playLink.label}</span>
              </Link>
            );
          })()}
        </div>
      </div>

      <LeaderboardScopeLinks active={gamePage ?? "all"} />

      {gamePage === "sudoku" ? (
        <AlltimeBoard myProfileId={myProfileId} />
      ) : gamePage === "memory" ? (
        <MemoryBoard myProfileId={myProfileId} />
      ) : gamePage === "jigsaw" ? (
        <JigsawBoard myProfileId={myProfileId} />
      ) : gamePage === "word-search" ? (
        <WordSearchBoard myProfileId={myProfileId} />
      ) : gamePage === "minesweeper" ? (
        <MinesweeperBoard myProfileId={myProfileId} />
      ) : gamePage === "slide-puzzle" ? (
        <SlidePuzzleBoard myProfileId={myProfileId} />
      ) : gamePage === "game-2048" ? (
        <Game2048Board myProfileId={myProfileId} />
      ) : gamePage === "jumble" ? (
        <JumbleBoard myProfileId={myProfileId} />
      ) : gamePage === "snake" ? (
        <SnakeBoard myProfileId={myProfileId} />
      ) : gamePage === "pipe-connect" ? (
        <PipeConnectBoard myProfileId={myProfileId} />
      ) : gamePage === "ball-roll" ? (
        <BallRollBoard myProfileId={myProfileId} />
      ) : gamePage === "maze" ? (
        <MazeBoard myProfileId={myProfileId} />
      ) : gamePage === "maths-operator" ? (
        <MathsOperatorBoard myProfileId={myProfileId} />
      ) : gamePage === "light-connect" ? (
        <LightConnectBoard myProfileId={myProfileId} />
      ) : gamePage === "aptitude" ? (
        <AptitudeBoard myProfileId={myProfileId} />
      ) : gamePage === "box-push" ? (
        <BoxPushBoard myProfileId={myProfileId} />
      ) : gamePage === "liquid-tube" ? (
        <LiquidTubeBoard myProfileId={myProfileId} />
      ) : gamePage === "ball-sort" ? (
        <BallSortBoard myProfileId={myProfileId} />
      ) : gamePage === "number-sums" ? (
        <NumberSumsBoard myProfileId={myProfileId} />
      ) : gamePage === "nonogram" ? (
        <NonogramBoard myProfileId={myProfileId} />
      ) : gamePage === "find-number" ? (
        <FindNumberBoard myProfileId={myProfileId} />
      ) : gamePage === "solitaire" ? (
        <SolitaireBoard myProfileId={myProfileId} />
      ) : gamePage === "spider" ? (
        <SpiderBoard myProfileId={myProfileId} />
      ) : gamePage === "freecell" ? (
        <FreecellBoard myProfileId={myProfileId} />
      ) : gamePage === "pyramid" ? (
        <PyramidBoard myProfileId={myProfileId} />
      ) : gamePage === "tripeaks" ? (
        <TripeaksBoard myProfileId={myProfileId} />
      ) : gamePage === "crescent" ? (
        <CrescentBoard myProfileId={myProfileId} />
      ) : gamePage === "color-loops" ? (
        <ColorLoopsBoard myProfileId={myProfileId} />
      ) : gamePage === "color-fill" ? (
        <ColorFillBoard myProfileId={myProfileId} />
      ) : gamePage === "color-balls" ? (
        <ColorBallsBoard myProfileId={myProfileId} />
      ) : gamePage === "tens" ? (
        <TensBoard myProfileId={myProfileId} />
      ) : gamePage === "crossword" ? (
        <CrosswordBoard myProfileId={myProfileId} />
      ) : gamePage === "number-search" ? (
        <NumberSearchBoard myProfileId={myProfileId} />
      ) : gamePage === "number-path" ? (
        <NumberPathBoard myProfileId={myProfileId} />
      ) : gamePage === "color-connect" ? (
        <ColorConnectBoard myProfileId={myProfileId} />
      ) : gamePage === "mastermind" ? (
        <MastermindBoard myProfileId={myProfileId} />
      ) : gamePage === "typing-rush" ? (
        <TypingRushBoard myProfileId={myProfileId} />
      ) : gamePage === "shikaku" ? (
        <ShikakuBoard myProfileId={myProfileId} />
      ) : gamePage === "ring-sort" ? (
        <RingSortBoard myProfileId={myProfileId} />
      ) : gamePage === "bolt-sort" ? (
        <BoltSortBoard myProfileId={myProfileId} />
      ) : gamePage === "traffic-jam" ? (
        <TrafficJamBoard myProfileId={myProfileId} />
      ) : gamePage === "parking-lot" ? (
        <ParkingLotBoard myProfileId={myProfileId} />
      ) : gamePage === "animal-escape" ? (
        <AnimalEscapeBoard myProfileId={myProfileId} />
      ) : gamePage === "odd-images" ? (
        <OddImagesBoard myProfileId={myProfileId} />
      ) : gamePage === "memory-order" ? (
        <MemoryOrderBoard myProfileId={myProfileId} />
      ) : gamePage === "mahjong" ? (
        <MahjongBoard myProfileId={myProfileId} />
      ) : gamePage === "rubiks" ? (
        <RubiksBoard myProfileId={myProfileId} />
      ) : gamePage === "science-quiz" ? (
        <QuizBoard myProfileId={myProfileId} subjectId="science" />
      ) : gamePage === "maths-quiz" ? (
        <QuizBoard myProfileId={myProfileId} subjectId="maths" />
      ) : gamePage === "gk-quiz" ? (
        <QuizBoard myProfileId={myProfileId} subjectId="gk" />
      ) : (
        <>
          <Tabs
            value={tab}
            onValueChange={(v) => {
              tabChosenRef.current = true;
              setTab(v as MainTab);
            }}
            className="w-full"
          >
            <TabsList className="leaderboard-tabs grid w-full grid-cols-3 gap-1 h-auto p-0.5 sm:p-1">
              {festiveActive && (
                <TabsTrigger value="festive" className="leaderboard-tab-trigger flex flex-row items-center gap-1.5 leading-tight py-2 sm:flex-col sm:gap-0 sm:py-1.5">
                  <span className="leaderboard-tab-main flex items-center justify-center gap-1">
                    <PartyPopper className="leaderboard-tab-icon w-3.5 h-3.5 shrink-0 text-fuchsia-500" />
                    <span className="truncate">{festiveEventName}</span>
                  </span>
                  <span className="hidden text-[9px] font-normal opacity-60 sm:block">festival</span>
                </TabsTrigger>
              )}
              <TabsTrigger value="weekly" className="leaderboard-tab-trigger flex flex-row items-center gap-1.5 leading-tight py-2 sm:flex-col sm:gap-0 sm:py-1.5">
                <span className="leaderboard-tab-main flex items-center justify-center gap-1">
                  <CalendarDays className="leaderboard-tab-icon w-3.5 h-3.5 shrink-0" />
                  <span>Weekly</span>
                </span>
                <span className="hidden text-[9px] font-normal opacity-60 sm:block">tournament</span>
              </TabsTrigger>
              <TabsTrigger value="monthly" className="leaderboard-tab-trigger flex flex-row items-center gap-1.5 leading-tight py-2 sm:flex-col sm:gap-0 sm:py-1.5">
                <span className="leaderboard-tab-main flex items-center justify-center gap-1">
                  <Calendar className="leaderboard-tab-icon w-3.5 h-3.5 shrink-0" />
                  <span>Monthly</span>
                </span>
                <span className="hidden text-[9px] font-normal opacity-60 sm:block">tournament</span>
              </TabsTrigger>
              {!festiveActive && (
                <TabsTrigger value="alltime" className="leaderboard-tab-trigger flex flex-row items-center gap-1.5 leading-tight py-2 sm:flex-col sm:gap-0 sm:py-1.5">
                  <span className="leaderboard-tab-main flex items-center justify-center gap-1">
                    <Zap className="leaderboard-tab-icon w-3.5 h-3.5 shrink-0" />
                    <span>All Time</span>
                  </span>
                  <span className="hidden text-[9px] font-normal opacity-60 sm:block">all games</span>
                </TabsTrigger>
              )}
            </TabsList>
          </Tabs>

          {tab === "festive" && festiveActive ? (
            <FestiveBoard myProfileId={myProfileId} />
          ) : (
            <TournamentBoard
              type={tab === "festive" ? "weekly" : tab}
              myProfileId={myProfileId}
            />
          )}
        </>
      )}
    </div>
  );
}
