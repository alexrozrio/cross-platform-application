import React, { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useImageTheme } from "@/hooks/use-image-theme";
import { usePageMeta } from "@/components/page-meta";
import { ThemeIcon } from "@/components/theme-icons";
import { MobileContentDisclosure } from "@/components/mobile-content-disclosure";
import {
  Loader as Loader2,
  RotateCcw,
  Flame,
  ChevronDown,
  ChevronRight,
  Puzzle,
  Search,
  Copy,
  Images,
  List,
  LayoutGrid,
  LayoutDashboard,
  Star,
  X,
  type LucideIcon,
} from "lucide-react";
import { Snake } from "@/components/snake-icon";
import { customFetch, useGetProfile } from "@workspace/api-client-react";
import { generateOfflinePuzzle } from "@/lib/sudoku-generator";
import { getLevelFromXp } from "@/lib/levels";
import { getTheme } from "@/lib/themes";
import { sudokuGamePath } from "@/lib/sudoku-routes";
import { usePortalNativeAd } from "@/lib/native-portal-ad";
import { WORD_SEARCH_LEVELS, type WordSearchDifficulty } from "@/lib/word-search";
import { MINESWEEPER_LEVELS, type MinesweeperDifficulty } from "@/lib/minesweeper";
import { SLIDE_PUZZLE_LEVELS, type SlidePuzzleDifficulty } from "@/lib/slide-puzzle";
import { GAME_2048_LEVELS, type Game2048Difficulty } from "@/lib/game-2048";
import { JUMBLE_LEVELS, type JumbleDifficulty } from "@/lib/jumble-words";
import { SNAKE_LEVELS, type SnakeDifficulty } from "@/lib/snake";
import { MAZE_LEVELS, type MazeDifficulty } from "@/lib/maze";
import { PIPE_CONNECT_LEVELS, type PipeConnectDifficulty } from "@/lib/pipe-connect";
import { BALL_ROLL_LEVELS, type BallRollDifficulty } from "@/lib/ball-roll";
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
import { COLOR_FILL_LEVELS_BY_ID, type ColorFillDifficulty } from "@/lib/color-fill";
import { COLOR_BALLS_LEVELS_BY_ID, type ColorBallsDifficulty } from "@/lib/color-balls";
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
import { RUBIKS_LEVELS, RUBIKS_VISIBLE } from "@/lib/rubiks";
import { QUIZ_LEVELS, QUIZ_SUBJECTS, quizGameId, type QuizLevel, type QuizSubject } from "@/lib/quiz";
import { GAME_ICONS, gameIconColor } from "@/lib/game-icons";
import { portalMobileRowSizes } from "@/lib/portal-grid-layout";
import { FavoriteButton } from "@/components/favorite-button";
import { useFavorites } from "@/hooks/use-favorites";
import { GAME_CATEGORY_LABELS, GAME_CATEGORY_ORDER, type GameCategory } from "@/lib/game-categories";
import { GAME_IMAGES } from "@/lib/game-images";
import { getPortalView, setPortalView } from "@/lib/device-preferences";
import { GameCover } from "@/components/game-cover";
import {
  getLastPlayedDifficulty,
  LAST_GRID_SIZE_KEY,
  rememberSudokuDifficulty,
} from "@/lib/sudoku-preferences";
import {
  JIGSAW_SESSION_STORAGE_KEY,
  JIGSAW_SIZE_NAMES,
  jigsawSizeLabel,
  parseSavedJigsawSession,
  type SavedJigsawSession,
} from "@/lib/jigsaw-session";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

interface ActiveGame {
  id: number;
  puzzle?: { gridSize: number; difficulty: string };
  mistakeCount: number;
}

interface MemorySession {
  gridSize: number;
  flips: number;
  elapsed: number;
  savedAt: number;
  cards: { matched: boolean }[];
}

type PortalGameView = "box" | "grid" | "list";
type PortalGameCategory = GameCategory;
const PORTAL_CATEGORY_ORDER = GAME_CATEGORY_ORDER;
const PORTAL_CATEGORY_LABELS = GAME_CATEGORY_LABELS;

interface PortalGameEntry {
  id: string;
  name: string;
  href: string;
  icon: LucideIcon;
  /** Icon color class. */
  color: string;
  /** Soft background for the list-view icon chip. */
  chip: string;
  /** Colorful gradient for the grid-view tile. */
  gradient: string;
  tagline: string;
  desc: string;
  keywords?: string;
  category: PortalGameCategory;
}

const FEATURED_GAME_IDS = new Set(["sudoku", "memory", "jigsaw", "word-search", "minesweeper", "slide-puzzle", "game-2048", "jumble", "snake", "maze", "pipe-connect", "ball-roll", "maths-operator", "light-connect", "aptitude", "box-push", "liquid-tube", "ball-sort", "color-loops", "color-fill", "color-balls", "tens", "crossword", "number-search", "number-path", "color-connect", "mastermind", "typing-rush", "shikaku", "ring-sort", "number-sums", "nonogram", "find-number", "solitaire", "spider", "freecell", "pyramid", "tripeaks", "crescent", "odd-images", "memory-order", "mahjong", "science-quiz", "maths-quiz", "gk-quiz", "bolt-sort", "traffic-jam", "parking-lot", "animal-escape"]);

const PORTAL_GAMES: PortalGameEntry[] = [
  {
    id: "sudoku", category: "number", name: "Sudoku", href: "/sudoku",
    icon: GAME_ICONS.sudoku, color: gameIconColor("sudoku"), chip: "bg-primary/10",
    gradient: "from-cyan-100 via-sky-50 to-indigo-100 dark:from-cyan-950/80 dark:via-sky-950/75 dark:to-indigo-950/80",
    tagline: "Numbers · letters · icons",
    desc: "Fill the grid so every row, column, and box contains each symbol exactly once. 5 grid sizes, 4 difficulty levels.",
    keywords: "number puzzle grid",
  },
  {
    id: "memory", category: "memory", name: "Memory Match", href: "/memory/",
    icon: GAME_ICONS.memory, color: gameIconColor("memory"), chip: "bg-violet-100 dark:bg-violet-950/60",
    gradient: "from-fuchsia-100 via-violet-50 to-amber-100 dark:from-fuchsia-950/75 dark:via-violet-950/80 dark:to-amber-950/60",
    tagline: "Card matching",
    desc: "Flip cards to find matching pairs. Beat the clock and minimise your flips to maximise your score.",
    keywords: "pairs cards concentration",
  },
  {
    id: "jigsaw", category: "tiles", name: "Jigsaw Puzzle", href: "/jigsaw",
    icon: GAME_ICONS.jigsaw, color: gameIconColor("jigsaw"), chip: "bg-amber-100 dark:bg-amber-950/60",
    gradient: "from-amber-50 via-orange-50 to-yellow-50 dark:from-amber-950/70 dark:via-orange-950/65 dark:to-yellow-950/70",
    tagline: "Picture puzzle",
    desc: "Rebuild a picture piece by piece on 2×2 to 5×5 boards. Choose a level, use tips and previews, and earn points, XP, and gems.",
    keywords: "pieces picture",
  },
  {
    id: "word-search", category: "word", name: "Word Search", href: "/word-search",
    icon: GAME_ICONS["word-search"], color: gameIconColor("word-search"), chip: "bg-fuchsia-100 dark:bg-fuchsia-950/60",
    gradient: "from-violet-100 via-fuchsia-50 to-pink-100 dark:from-violet-950/75 dark:via-fuchsia-950/70 dark:to-pink-950/60",
    tagline: "Hidden words",
    desc: "Find theme-based words hidden in a letter grid. Choose one of four levels and resume your puzzle later.",
    keywords: "letters find words",
  },
  {
    id: "minesweeper", category: "arcade", name: "Minesweeper", href: "/minesweeper",
    icon: GAME_ICONS.minesweeper, color: gameIconColor("minesweeper"), chip: "bg-emerald-100 dark:bg-emerald-950/60",
    gradient: "from-emerald-100 via-teal-50 to-cyan-100 dark:from-emerald-950/75 dark:via-teal-950/70 dark:to-cyan-950/60",
    tagline: "Clear the field",
    desc: "Reveal safe cells and dodge the mines across four board sizes. Kids mode gets the small boards, Adult mode the big ones — hit three mines and it's over.",
    keywords: "mines flags grid",
  },
  {
    id: "slide-puzzle", category: "sliding", name: "Slide Puzzle", href: "/slide-puzzle",
    icon: GAME_ICONS["slide-puzzle"], color: gameIconColor("slide-puzzle"), chip: "bg-sky-100 dark:bg-sky-950/60",
    gradient: "from-sky-100 via-cyan-50 to-blue-100 dark:from-sky-950/75 dark:via-cyan-950/70 dark:to-blue-950/60",
    tagline: "Slide to order",
    desc: "Slide tiles into order on boards from 2×2 to 5×5 — numbers, letters, or pictures. Finish under par with few moves for bonus points.",
    keywords: "tiles 15 puzzle",
  },
  {
    id: "game-2048", category: "number", name: "2048", href: "/game-2048",
    icon: GAME_ICONS["game-2048"], color: gameIconColor("game-2048"), chip: "bg-orange-100 dark:bg-orange-950/60",
    gradient: "from-orange-100 via-amber-50 to-yellow-100 dark:from-orange-950/75 dark:via-amber-950/70 dark:to-yellow-950/60",
    tagline: "Merge & reach 2048",
    desc: "Slide and merge numbered tiles on boards from 3×3 to 6×6. Reach the target tile before you run out of moves — daily challenges and duels included.",
    keywords: "merge numbers tiles",
  },
  {
    id: "jumble", category: "word", name: "Jumble Words", href: "/jumble",
    icon: GAME_ICONS.jumble, color: gameIconColor("jumble"), chip: "bg-cyan-100 dark:bg-cyan-950/60",
    gradient: "from-cyan-100 via-sky-50 to-blue-100 dark:from-cyan-950/75 dark:via-sky-950/70 dark:to-blue-950/60",
    tagline: "Unscramble the word",
    desc: "Jumbled English letters hide a real word — rebuild it letter by letter across four levels with growing word counts and difficulty.",
    keywords: "anagram letters word",
  },
  {
    id: "snake", category: "arcade", name: "Snake", href: "/snake",
    icon: GAME_ICONS.snake, color: gameIconColor("snake"), chip: "bg-green-100 dark:bg-green-950/60",
    gradient: "from-green-100 via-emerald-50 to-teal-100 dark:from-green-950/75 dark:via-emerald-950/70 dark:to-teal-950/60",
    tagline: "Eat & grow",
    desc: "Guide the classic Nokia snake to eat food and grow — four speeds and grid sizes, Kids and Adult modes, daily challenges and duels.",
    keywords: "snake eat grow classic",
  },
  {
    id: "maze", category: "arcade", name: "Maze", href: "/maze",
    icon: GAME_ICONS.maze, color: gameIconColor("maze"), chip: "bg-teal-100 dark:bg-teal-950/60",
    gradient: "from-teal-100 via-emerald-50 to-cyan-100 dark:from-teal-950/75 dark:via-emerald-950/70 dark:to-cyan-950/60",
    tagline: "Find the exit",
    desc: "Navigate from the green start to the red exit. Use the arrow keys, WASD, or on-screen controls across four maze sizes, with daily challenges and leaderboards.",
    keywords: "maze route navigate exit",
  },
  {
    id: "pipe-connect", category: "connect", name: "Pipe Connect", href: "/pipe-connect",
    icon: GAME_ICONS["pipe-connect"], color: gameIconColor("pipe-connect"), chip: "bg-sky-100 dark:bg-sky-950/60",
    gradient: "from-sky-100 via-blue-50 to-indigo-100 dark:from-sky-950/75 dark:via-blue-950/70 dark:to-indigo-950/60",
    tagline: "Rotate & connect",
    desc: "Rotate pipe tiles until water flows from inlet to outlet — four board sizes from 4×4 to 7×7, Kids and Adult modes, daily challenges and duels.",
    keywords: "pipes rotate connect netwalk",
  },
  {
    id: "ball-roll", category: "connect", name: "Ball Roll", href: "/ball-roll",
    icon: GAME_ICONS["ball-roll"], color: gameIconColor("ball-roll"), chip: "bg-sky-100 dark:bg-sky-950/60",
    gradient: "from-sky-100 via-cyan-50 to-blue-100 dark:from-sky-950/75 dark:via-cyan-950/70 dark:to-blue-950/60",
    tagline: "Rotate & roll",
    desc: "Rotate pipe tiles to connect the top source to the bottom goal, then watch the ball roll. Four levels, daily challenges, and duels.",
    keywords: "ball pipe rotate connect source destination",
  },
  {
    id: "maths-operator", category: "number", name: "Maths Operator", href: "/maths-operator",
    icon: GAME_ICONS["maths-operator"], color: gameIconColor("maths-operator"), chip: "bg-indigo-100 dark:bg-indigo-950/60",
    gradient: "from-indigo-100 via-violet-50 to-purple-100 dark:from-indigo-950/75 dark:via-violet-950/70 dark:to-purple-950/60",
    tagline: "Find the operator",
    desc: "Pick the missing +, −, × or ÷ to complete each equation — four levels from single-digit sums to multi-digit division, Kids and Adult modes, daily challenges and duels.",
    keywords: "maths operator missing operator equation",
  },
  {
    id: "number-sums", category: "number", name: "Number Sums", href: "/number-sums",
    icon: GAME_ICONS["number-sums"], color: gameIconColor("number-sums"), chip: "bg-indigo-100 dark:bg-indigo-950/60",
    gradient: "from-indigo-100 via-violet-50 to-purple-100 dark:from-indigo-950/75 dark:via-violet-950/70 dark:to-purple-950/60",
    tagline: "Hit the target sums",
    desc: "Select numbers on a grid so every row and column adds up to its target. Four grid sizes, Kids and Adult modes, daily challenges and duels.",
    keywords: "number sums grid logic puzzle target",
  },
  {
    id: "nonogram", category: "number", name: "Nonogram", href: "/nonogram",
    icon: GAME_ICONS["nonogram"], color: gameIconColor("nonogram"), chip: "bg-teal-100 dark:bg-teal-950/60",
    gradient: "from-teal-100 via-cyan-50 to-emerald-100 dark:from-teal-950/75 dark:via-cyan-950/70 dark:to-emerald-950/60",
    tagline: "Fill the grid, match the clues",
    desc: "A picross logic puzzle — row and column clues list the lengths of filled runs. Tap cells to fill or empty them until every clue matches. Four grid sizes, Kids and Adult modes, daily challenges and duels.",
    keywords: "nonogram picross logic puzzle grid clues",
  },
  {
    id: "find-number", category: "number", name: "Find the Number", href: "/find-number",
    icon: GAME_ICONS["find-number"], color: gameIconColor("find-number"), chip: "bg-purple-100 dark:bg-purple-950/60",
    gradient: "from-purple-100 via-fuchsia-50 to-pink-100 dark:from-purple-950/75 dark:via-fuchsia-950/70 dark:to-pink-950/60",
    tagline: "Find every number in order",
    desc: "Numbers 1 upward are scattered across the grid — tap the next one, then the next, until they're all found. Harder levels reshuffle the board after every pick. Four grid sizes, Kids and Adult modes, daily challenges and duels.",
    keywords: "find the number order puzzle grid scan ascending",
  },
  {
    id: "solitaire", category: "cards", name: "Solitaire", href: "/solitaire",
    icon: GAME_ICONS["solitaire"], color: gameIconColor("solitaire"), chip: "bg-rose-100 dark:bg-rose-950/60",
    gradient: "from-rose-100 via-red-50 to-pink-100 dark:from-rose-950/75 dark:via-red-950/70 dark:to-pink-950/60",
    tagline: "Classic Klondike patience",
    desc: "The timeless card game — draw from the stock, build tableau stacks, and race all four foundations from Ace to King. Four difficulty levels, daily challenges and duels.",
    keywords: "solitaire klondike patience card game classic",
  },
  {
    id: "spider", category: "cards", name: "Spider Solitaire", href: "/spider",
    icon: GAME_ICONS["spider"], color: gameIconColor("spider"), chip: "bg-violet-100 dark:bg-violet-950/60",
    gradient: "from-violet-100 via-purple-50 to-fuchsia-100 dark:from-violet-950/75 dark:via-purple-950/70 dark:to-fuchsia-950/60",
    tagline: "Ten columns, eight runs to clear",
    desc: "The classic Spider patience — build same-suit descending sequences across ten columns and clear eight King-to-Ace runs. Four difficulty levels from one suit to four, daily challenges and duels.",
    keywords: "spider solitaire card game patience two decks",
  },
  {
    id: "freecell", category: "cards", name: "FreeCell Solitaire", href: "/freecell",
    icon: GAME_ICONS["freecell"], color: gameIconColor("freecell"), chip: "bg-blue-100 dark:bg-blue-950/60",
    gradient: "from-blue-100 via-indigo-50 to-sky-100 dark:from-blue-950/75 dark:via-indigo-950/70 dark:to-sky-950/60",
    tagline: "Park cards, fill four foundations",
    desc: "The classic FreeCell patience — every card face up, eight columns, and free cells to park cards in. Build all four foundations Ace to King. Four free-cell difficulties, daily challenges and duels.",
    keywords: "freecell free cell solitaire card game patience foundations",
  },
  {
    id: "pyramid", category: "cards", name: "Pyramid Solitaire", href: "/pyramid",
    icon: GAME_ICONS["pyramid"], color: gameIconColor("pyramid"), chip: "bg-amber-100 dark:bg-amber-950/60",
    gradient: "from-amber-100 via-yellow-50 to-orange-100 dark:from-amber-950/75 dark:via-yellow-950/70 dark:to-orange-950/60",
    tagline: "Pair cards that add to 13",
    desc: "The classic Pyramid patience — all 28 cards face-up in a triangle, pair exposed cards that sum to 13, and clear the pyramid before the stock runs out. Four stock-pass difficulties, daily challenges and duels.",
    keywords: "pyramid solitaire card game patience triangle pairs",
  },
  {
    id: "tripeaks", category: "cards", name: "Tripeaks Solitaire", href: "/tripeaks",
    icon: GAME_ICONS["tripeaks"], color: gameIconColor("tripeaks"), chip: "bg-emerald-100 dark:bg-emerald-950/60",
    gradient: "from-emerald-100 via-teal-50 to-cyan-100 dark:from-emerald-950/75 dark:via-teal-950/70 dark:to-cyan-950/60",
    tagline: "One rank off the waste",
    desc: "The classic TriPeaks patience — three peaks of cards, play exposed cards one rank higher or lower than the waste top, and clear all 28 before the stock runs out. Four stock-pass difficulties, daily challenges and duels.",
    keywords: "tripeaks solitaire card game patience peaks",
  },
  {
    id: "crescent", category: "cards", name: "Crescent Solitaire", href: "/crescent",
    icon: GAME_ICONS["crescent"], color: gameIconColor("crescent"), chip: "bg-sky-100 dark:bg-sky-950/60",
    gradient: "from-sky-100 via-blue-50 to-cyan-100 dark:from-sky-950/75 dark:via-blue-950/70 dark:to-cyan-950/60",
    tagline: "Eight foundations, two decks",
    desc: "The classic Crescent patience — sixteen tableau piles in an arc, eight foundations, single-card moves one rank apart, and pile-rotating redeals. Four redeal difficulties, daily challenges and duels.",
    keywords: "crescent solitaire card game patience foundations arc",
  },
  {
    id: "light-connect", category: "connect", name: "Light Connect", href: "/light-connect",
    icon: GAME_ICONS["light-connect"], color: gameIconColor("light-connect"), chip: "bg-amber-100 dark:bg-amber-950/60",
    gradient: "from-amber-100 via-yellow-50 to-orange-100 dark:from-amber-950/75 dark:via-yellow-950/70 dark:to-orange-950/60",
    tagline: "Wire it up, light it all",
    desc: "Rotate wire tiles to carry power from the centre to every bulb — four board sizes from 4×4 to 7×7, Kids and Adult modes, daily challenges and duels.",
    keywords: "lights bulbs wires power connect netwalk",
  },
  {
    id: "aptitude", category: "quiz", name: "Aptitude", href: "/aptitude",
    icon: GAME_ICONS["aptitude"], color: gameIconColor("aptitude"), chip: "bg-purple-100 dark:bg-purple-950/60",
    gradient: "from-purple-100 via-violet-50 to-fuchsia-100 dark:from-purple-950/75 dark:via-violet-950/70 dark:to-fuchsia-950/60",
    tagline: "Exam-style brain quiz",
    desc: "Solve aptitude questions — mental math, number series, analogies, coding-decoding, word problems, and logic — across four levels, Kids and Adult modes, daily challenges and duels.",
    keywords: "aptitude test reasoning quiz competitive exam",
  },
  {
    id: "box-push", category: "sorting", name: "Box Push", href: "/box-push",
    icon: GAME_ICONS["box-push"], color: gameIconColor("box-push"), chip: "bg-lime-100 dark:bg-lime-950/60",
    gradient: "from-lime-100 via-emerald-50 to-green-100 dark:from-lime-950/75 dark:via-emerald-950/70 dark:to-green-950/60",
    tagline: "Warehouse box puzzle",
    desc: "Push every crate onto its target in a Sokoban-style warehouse — you can only push, never pull. Four levels, Kids and Adult modes, daily challenges and duels.",
    keywords: "sokoban boxes push warehouse puzzle",
  },
  {
    id: "liquid-tube", category: "sorting", name: "Liquid Tube", href: "/liquid-tube",
    icon: GAME_ICONS["liquid-tube"], color: gameIconColor("liquid-tube"), chip: "bg-cyan-100 dark:bg-cyan-950/60",
    gradient: "from-cyan-100 via-sky-50 to-blue-100 dark:from-cyan-950/75 dark:via-sky-950/70 dark:to-blue-950/60",
    tagline: "Water-sort puzzle",
    desc: "Pour colored liquid between tubes until every tube holds a single color. Four levels, Kids and Adult modes, daily challenges and duels.",
    keywords: "water sort liquid tubes colors puzzle",
  },
  {
    id: "ball-sort", category: "sorting", name: "Ball Sort", href: "/ball-sort",
    icon: GAME_ICONS["ball-sort"], color: gameIconColor("ball-sort"), chip: "bg-pink-100 dark:bg-pink-950/60",
    gradient: "from-pink-100 via-rose-50 to-fuchsia-100 dark:from-pink-950/75 dark:via-rose-950/70 dark:to-fuchsia-950/60",
    tagline: "Ball-sort puzzle",
    desc: "Move colored balls between tubes until every tube holds a single color. Four levels, Kids and Adult modes, daily challenges and duels.",
    keywords: "ball sort water sort tubes colors puzzle",
  },
  {
    id: "color-loops", category: "connect", name: "Color Loops", href: "/color-loops",
    icon: GAME_ICONS["color-loops"], color: gameIconColor("color-loops"), chip: "bg-rose-100 dark:bg-rose-950/60",
    gradient: "from-rose-100 via-pink-50 to-fuchsia-100 dark:from-rose-950/75 dark:via-pink-950/70 dark:to-fuchsia-950/60",
    tagline: "Connect-the-dots puzzle",
    desc: "Drag paths between matching colored dots and fill the entire grid without crossings. Four levels, Kids and Adult modes, daily challenges and duels.",
    keywords: "flow free numberlink connect dots paths grid puzzle",
  },
  {
    id: "color-fill", category: "connect", name: "Color Fill", href: "/color-fill",
    icon: GAME_ICONS["color-fill"], color: gameIconColor("color-fill"), chip: "bg-violet-100 dark:bg-violet-950/60",
    gradient: "from-violet-100 via-purple-50 to-fuchsia-100 dark:from-violet-950/75 dark:via-purple-950/70 dark:to-fuchsia-950/60",
    tagline: "Flood-fill puzzle",
    desc: "Grow each numbered color region to its exact size — flood the whole grid without exceeding any count. Four levels, daily challenges and duels.",
    keywords: "color fill flood fill regions grid puzzle paint",
  },
  {
    id: "color-balls", category: "connect", name: "Color Balls", href: "/color-balls",
    icon: GAME_ICONS["color-balls"], color: gameIconColor("color-balls"), chip: "bg-rose-100 dark:bg-rose-950/60",
    gradient: "from-rose-100 via-orange-50 to-amber-100 dark:from-rose-950/75 dark:via-orange-950/70 dark:to-amber-950/60",
    tagline: "Pop same-color groups",
    desc: "Tap groups of 2+ matching color balls to pop them — remaining balls fall and slide together until no moves remain. Four levels, daily challenges and duels.",
    keywords: "color balls samegame pop groups grid puzzle",
  },
  {
    id: "tens", category: "number", name: "Tens", href: "/tens",
    icon: GAME_ICONS.tens, color: gameIconColor("tens"), chip: "bg-indigo-100 dark:bg-indigo-950/60",
    gradient: "from-indigo-100 via-violet-50 to-purple-100 dark:from-indigo-950/75 dark:via-violet-950/70 dark:to-purple-950/60",
    tagline: "Make 10 from adjacent numbers",
    desc: "Connect adjacent numbers 1–9 that add up to 10 to clear them — tiles fall and columns slide together, with one shuffle per game. Four levels, daily challenges and duels.",
    keywords: "tens 10s make 10 numbers sum adjacent path puzzle",
  },
  {
    id: "crossword", category: "word", name: "Crossword", href: "/crossword",
    icon: GAME_ICONS.crossword, color: gameIconColor("crossword"), chip: "bg-amber-100 dark:bg-amber-950/60",
    gradient: "from-amber-100 via-orange-50 to-yellow-100 dark:from-amber-950/75 dark:via-orange-950/70 dark:to-yellow-950/60",
    tagline: "Fill the grid from clues",
    desc: "Solve a fresh numbered crossword every game — across and down clues, reverse entries on Hard and Expert, hints, daily challenges and duels across four levels.",
    keywords: "crossword word puzzle clues across down grid letters fill",
  },
  {
    id: "number-search", category: "number", name: "Number Search", href: "/number-search",
    icon: GAME_ICONS["number-search"], color: gameIconColor("number-search"), chip: "bg-emerald-100 dark:bg-emerald-950/60",
    gradient: "from-emerald-100 via-teal-50 to-cyan-100 dark:from-emerald-950/75 dark:via-teal-950/70 dark:to-cyan-950/60",
    tagline: "Hidden number sequences",
    desc: "Hunt hidden number sequences in a 0–9 digit grid. Easy and Medium run left-to-right and top-to-bottom; Hard and Expert hide sequences in all eight directions. Four levels, daily challenges and duels.",
    keywords: "number search sequence hidden digits find grid puzzle",
  },
  {
    id: "number-path", category: "connect", name: "Number Path", href: "/number-path",
    icon: GAME_ICONS["number-path"], color: gameIconColor("number-path"), chip: "bg-indigo-100 dark:bg-indigo-950/60",
    gradient: "from-indigo-100 via-violet-50 to-fuchsia-100 dark:from-indigo-950/75 dark:via-violet-950/70 dark:to-fuchsia-950/60",
    tagline: "Connect 1 to the last number",
    desc: "Draw one continuous path from 1 to the last number that covers every cell of the grid. Visit numbered checkpoints in order, backtrack freely, and finish with every cell filled. Four levels, daily challenges and duels.",
    keywords: "number path connect numbers order grid line full coverage puzzle",
  },
  {
    id: "color-connect", category: "connect", name: "Color Connect", href: "/color-connect",
    icon: GAME_ICONS["color-connect"], color: gameIconColor("color-connect"), chip: "bg-purple-100 dark:bg-purple-950/60",
    gradient: "from-purple-100 via-fuchsia-50 to-violet-100 dark:from-purple-950/75 dark:via-fuchsia-950/70 dark:to-violet-950/60",
    tagline: "Connect matching colors edge to edge",
    desc: "Draw free-style lines linking matching colored dots arranged along opposite edges — top and bottom, or left and right — without crossing another color line. Four levels add more color pairs, plus daily challenges and duels.",
    keywords: "color connect free style dots lines edge top bottom left right color pairing puzzle",
  },
  {
    id: "mastermind", category: "number", name: "Mastermind", href: "/mastermind",
    icon: GAME_ICONS["mastermind"], color: gameIconColor("mastermind"), chip: "bg-rose-100 dark:bg-rose-950/60",
    gradient: "from-rose-100 via-pink-50 to-amber-100 dark:from-rose-950/75 dark:via-pink-950/70 dark:to-amber-950/60",
    tagline: "Crack the hidden code",
    desc: "Guess the hidden ordered code and use exact and misplaced feedback to crack it before your tries run out. Play with numbers, colors, letters, or icons across four levels, with daily challenges and duels.",
    keywords: "mastermind code breaker guess colors numbers letters icons logic puzzle",
  },
  {
    id: "typing-rush", category: "word", name: "Typing Rush", href: "/typing-rush",
    icon: GAME_ICONS["typing-rush"], color: gameIconColor("typing-rush"), chip: "bg-sky-100 dark:bg-sky-950/60",
    gradient: "from-sky-100 via-cyan-50 to-blue-100 dark:from-sky-950/75 dark:via-cyan-950/70 dark:to-blue-950/60",
    tagline: "Timed typing game",
    desc: "Type words and sentences against a countdown timer. Earn points for prompts completed, accuracy, and time saved across four levels, with daily challenges and duels.",
    keywords: "typing rush type words sentences speed accuracy wpm countdown keyboard game",
  },
  {
    id: "shikaku", category: "connect", name: "Shikaku", href: "/shikaku",
    icon: GAME_ICONS.shikaku, color: gameIconColor("shikaku"), chip: "bg-sky-100 dark:bg-sky-950/60",
    gradient: "from-sky-100 via-cyan-50 to-blue-100 dark:from-sky-950/75 dark:via-cyan-950/70 dark:to-blue-950/60",
    tagline: "Partition the grid",
    desc: "Draw rectangles so each numbered clue matches its area and every cell is covered exactly once. Four levels, daily challenges, and duels.",
    keywords: "shikaku rectangles partition area clue grid logic puzzle",
  },
  {
    id: "ring-sort", category: "sorting", name: "Ring Sort", href: "/ring-sort",
    icon: GAME_ICONS["ring-sort"], color: gameIconColor("ring-sort"), chip: "bg-violet-100 dark:bg-violet-950/60",
    gradient: "from-violet-100 via-purple-50 to-fuchsia-100 dark:from-violet-950/75 dark:via-purple-950/70 dark:to-fuchsia-950/60",
    tagline: "Ring-sort puzzle",
    desc: "Slide colored rings between pegs until every peg holds a single color. Four levels, Kids and Adult modes, daily challenges and duels.",
    keywords: "ring sort rings pegs colors puzzle towers",
  },
  ...(BOLT_SORT_VISIBLE ? [{
    id: "bolt-sort", category: "sorting" as const, name: "Bolt Sort", href: "/bolt-sort",
    icon: GAME_ICONS["bolt-sort"], color: gameIconColor("bolt-sort"), chip: "bg-orange-100 dark:bg-orange-950/60",
    gradient: "from-orange-100 via-amber-50 to-yellow-100 dark:from-orange-950/75 dark:via-amber-950/70 dark:to-yellow-950/60",
    tagline: "Bolt-sort puzzle",
    desc: "Stack colored bolts and nuts on pegs until every peg holds a single color. Four levels, Kids and Adult modes, daily challenges and duels.",
    keywords: "bolt sort nuts bolts pegs colors puzzle hardware workshop",
  }] : []),
  {
    id: "traffic-jam", category: "sliding", name: "Traffic Jam", href: "/traffic-jam",
    icon: GAME_ICONS["traffic-jam"], color: gameIconColor("traffic-jam"), chip: "bg-red-100 dark:bg-red-950/60",
    gradient: "from-red-100 via-rose-50 to-orange-100 dark:from-red-950/75 dark:via-rose-950/70 dark:to-orange-950/60",
    tagline: "Traffic-jam puzzle",
    desc: "Slide cars along their lanes and drive every vehicle off the board. Four levels, Kids and Adult modes, daily challenges and duels.",
    keywords: "traffic jam cars parking rush hour puzzle slide gridlock",
  },
  {
    id: "parking-lot", category: "sliding", name: "Parking Lot", href: "/parking-lot",
    icon: GAME_ICONS["parking-lot"], color: gameIconColor("parking-lot"), chip: "bg-orange-100 dark:bg-orange-950/60",
    gradient: "from-orange-100 via-amber-50 to-yellow-100 dark:from-orange-950/75 dark:via-amber-950/70 dark:to-yellow-950/60",
    tagline: "Parking-lot puzzle",
    desc: "Move buses, trucks, trailers, and cars out of the way to drive your car to the exit. Four levels, Kids and Adult modes, daily challenges and duels.",
    keywords: "parking lot car rush hour exit blocker puzzle slide vehicles",
  },
  {
    id: "animal-escape", category: "sliding", name: "Animal Escape", href: "/animal-escape",
    icon: GAME_ICONS["animal-escape"], color: gameIconColor("animal-escape"), chip: "bg-amber-100 dark:bg-amber-950/60",
    gradient: "from-amber-100 via-orange-50 to-orange-100 dark:from-amber-950/75 dark:via-orange-950/70 dark:to-orange-950/60",
    tagline: "Animal-escape puzzle",
    desc: "Slide animals the way their arrows point and guide every last one to freedom. Four levels, Kids and Adult modes, daily challenges and duels.",
    keywords: "animal escape slide puzzle gridlock lane animals",
  },
  {
    id: "odd-images", category: "memory", name: "Odd Images", href: "/odd-images",
    icon: GAME_ICONS["odd-images"], color: gameIconColor("odd-images"), chip: "bg-teal-100 dark:bg-teal-950/60",
    gradient: "from-teal-100 via-cyan-50 to-sky-100 dark:from-teal-950/75 dark:via-cyan-950/70 dark:to-sky-950/60",
    tagline: "Spot the difference",
    desc: "Find the one image that does not belong in each grid. Grid size and question count grow from Easy to Expert.",
    keywords: "different image grid vision",
  },
  {
    id: "memory-order", category: "memory", name: "Memory Order", href: "/memory-order",
    icon: GAME_ICONS["memory-order"], color: gameIconColor("memory-order"), chip: "bg-fuchsia-100 dark:bg-fuchsia-950/60",
    gradient: "from-fuchsia-100 via-violet-50 to-purple-100 dark:from-fuchsia-950/75 dark:via-violet-950/70 dark:to-purple-950/60",
    tagline: "Remember the sequence",
    desc: "Watch images appear one by one, then tap them back in the exact order. Sequence length, view time, and rounds grow from Easy to Expert.",
    keywords: "sequence memory recall order",
  },
  {
    id: "mahjong", category: "tiles", name: "Mahjong Solitaire", href: "/mahjong",
    icon: GAME_ICONS["mahjong"], color: gameIconColor("mahjong"), chip: "bg-emerald-100 dark:bg-emerald-950/60",
    gradient: "from-emerald-100 via-teal-50 to-green-100 dark:from-emerald-950/75 dark:via-teal-950/70 dark:to-green-950/60",
    tagline: "Match the free tiles",
    desc: "Clear the stacked tile layout by matching identical free pairs — bigger and denser boards from Easy to Expert.",
    keywords: "tiles match pairs solitaire mahjong",
  },
  ...(RUBIKS_VISIBLE ? [{
    id: "rubiks", category: "arcade" as const, name: "Rubik's Cube", href: "/rubiks",
    icon: GAME_ICONS.rubiks, color: gameIconColor("rubiks"), chip: "bg-rose-100 dark:bg-rose-950/60",
    gradient: "from-rose-100 via-pink-50 to-orange-100 dark:from-rose-950/75 dark:via-pink-950/70 dark:to-orange-950/60",
    tagline: "Twist and solve",
    desc: "Solve the Pocket Cube (2×2), classic Rubik's Cube (3×3), Pyraminx and Rubik's Revenge (4×4) against the clock — with daily challenges and duels.",
    keywords: "cube twist turns 3d",
  }] : []),
  ...(Object.keys(QUIZ_SUBJECTS) as QuizSubject[]).map((id): PortalGameEntry => {
    const subject = QUIZ_SUBJECTS[id];
    return {
      id: quizGameId(id), category: "quiz", name: `${subject.shortName} Quiz`, href: `/quiz/${id}`,
      icon: GAME_ICONS[quizGameId(id)], color: gameIconColor(quizGameId(id)), chip: subject.theme.soft,
      gradient: `${subject.gradient} ${subject.gradientDark}`,
      tagline: subject.tagline,
      desc: `Timed ${subject.name.toLowerCase()} questions — four levels from 5 to 12 questions. Answer fast and accurately to maximise points, XP, and gems.`,
      keywords: `${subject.name} trivia questions`,
    };
  }),
];

interface DailyChallengeLink {
  gameId: string;
  name: string;
  category: GameCategory;
  href: string;
  description: string;
}

const DAILY_CHALLENGE_LINKS: DailyChallengeLink[] = [
  { gameId: "sudoku", name: "Sudoku", category: "number", href: "/daily-challenge", description: "One shared puzzle per day" },
  { gameId: "memory", name: "Memory Match", category: "memory", href: "/memory-challenge/", description: "Daily + weekly challenge" },
  { gameId: "jigsaw", name: "Jigsaw Puzzle", category: "tiles", href: "/jigsaw-challenge", description: "Daily picture challenge" },
  { gameId: "word-search", name: "Word Search", category: "word", href: "/word-search-challenge", description: "One shared word puzzle each day" },
  { gameId: "minesweeper", name: "Minesweeper", category: "arcade", href: "/minesweeper-challenge", description: "One shared minefield each day" },
  { gameId: "slide-puzzle", name: "Slide Puzzle", category: "sliding", href: "/slide-puzzle-challenge", description: "One shared scramble each day" },
  { gameId: "game-2048", name: "2048", category: "number", href: "/game-2048-challenge", description: "One shared tile sequence each day" },
  { gameId: "jumble", name: "Jumble Words", category: "word", href: "/jumble-challenge", description: "One shared word set each day" },
  { gameId: "snake", name: "Snake", category: "arcade", href: "/snake-challenge", description: "One shared food trail each day" },
  { gameId: "maze", name: "Maze", category: "arcade", href: "/maze-challenge", description: "One shared maze each day" },
  { gameId: "pipe-connect", name: "Pipe Connect", category: "connect", href: "/pipe-connect-challenge", description: "One shared pipeline each day" },
  { gameId: "ball-roll", name: "Ball Roll", category: "connect", href: "/ball-roll-challenge", description: "One shared roll puzzle each day" },
  { gameId: "maths-operator", name: "Maths Operator", category: "number", href: "/maths-operator-challenge", description: "One shared set of equations each day" },
  { gameId: "number-sums", name: "Number Sums", category: "number", href: "/number-sums-challenge", description: "One shared sum grid each day" },
  { gameId: "nonogram", name: "Nonogram", category: "number", href: "/nonogram-challenge", description: "One shared picture puzzle each day" },
  { gameId: "find-number", name: "Find the Number", category: "number", href: "/find-number-challenge", description: "One shared number board each day" },
  { gameId: "solitaire", name: "Solitaire", category: "cards", href: "/solitaire-challenge", description: "One shared card deal each day" },
  { gameId: "spider", name: "Spider Solitaire", category: "cards", href: "/spider-challenge", description: "One shared card deal each day" },
  { gameId: "freecell", name: "FreeCell Solitaire", category: "cards", href: "/freecell-challenge", description: "One shared card deal each day" },
  { gameId: "pyramid", name: "Pyramid Solitaire", category: "cards", href: "/pyramid-challenge", description: "One shared pyramid deal each day" },
  { gameId: "tripeaks", name: "Tripeaks Solitaire", category: "cards", href: "/tripeaks-challenge", description: "One shared tripeaks deal each day" },
  { gameId: "crescent", name: "Crescent Solitaire", category: "cards", href: "/crescent-challenge", description: "One shared crescent deal each day" },
  { gameId: "light-connect", name: "Light Connect", category: "connect", href: "/light-connect-challenge", description: "One shared wiring puzzle each day" },
  { gameId: "aptitude", name: "Aptitude", category: "quiz", href: "/aptitude-challenge", description: "One shared set of questions each day" },
  { gameId: "box-push", name: "Box Push", category: "sorting", href: "/box-push-challenge", description: "One shared warehouse puzzle each day" },
  { gameId: "liquid-tube", name: "Liquid Tube", category: "sorting", href: "/liquid-tube-challenge", description: "One shared sorting puzzle each day" },
  { gameId: "ball-sort", name: "Ball Sort", category: "sorting", href: "/ball-sort-challenge", description: "One shared ball puzzle each day" },
  { gameId: "color-loops", name: "Color Loops", category: "connect", href: "/color-loops-challenge", description: "One shared connect-the-dots board each day" },
  { gameId: "color-fill", name: "Color Fill", category: "connect", href: "/color-fill-challenge", description: "One shared flood-fill puzzle each day" },
  { gameId: "color-balls", name: "Color Balls", category: "connect", href: "/color-balls-challenge", description: "One shared color-ball board each day" },
  { gameId: "tens", name: "Tens", category: "number", href: "/tens-challenge", description: "One shared sum-of-10 board each day" },
  { gameId: "crossword", name: "Crossword", category: "word", href: "/crossword-challenge", description: "One shared crossword puzzle each day" },
  { gameId: "number-search", name: "Number Search", category: "number", href: "/number-search-challenge", description: "One shared number sequence puzzle each day" },
  { gameId: "number-path", name: "Number Path", category: "connect", href: "/number-path-challenge", description: "One shared number path puzzle each day" },
  { gameId: "color-connect", name: "Color Connect", category: "connect", href: "/color-connect-challenge", description: "One shared free-style color-connect board each day" },
  { gameId: "mastermind", name: "Mastermind", category: "number", href: "/mastermind-challenge", description: "One shared secret code to crack each day" },
  { gameId: "typing-rush", name: "Typing Rush", category: "word", href: "/typing-rush-challenge", description: "One shared set of typing prompts each day" },
  { gameId: "shikaku", name: "Shikaku", category: "connect", href: "/shikaku-challenge", description: "One shared rectangle puzzle each day" },
  { gameId: "ring-sort", name: "Ring Sort", category: "sorting", href: "/ring-sort-challenge", description: "One shared ring puzzle each day" },
  { gameId: "traffic-jam", name: "Traffic Jam", category: "sliding", href: "/traffic-jam-challenge", description: "One shared traffic puzzle each day" },
  { gameId: "parking-lot", name: "Parking Lot", category: "sliding", href: "/parking-lot-challenge", description: "One shared parking puzzle each day" },
  { gameId: "animal-escape", name: "Animal Escape", category: "sliding", href: "/animal-escape-challenge", description: "One shared animal puzzle each day" },
  { gameId: "odd-images", name: "Odd Images", category: "memory", href: "/odd-images-challenge", description: "One shared image grid each day" },
  { gameId: "memory-order", name: "Memory Order", category: "memory", href: "/memory-order-challenge", description: "One shared image sequence each day" },
  { gameId: "mahjong", name: "Mahjong Solitaire", category: "tiles", href: "/mahjong-challenge", description: "One shared tile layout each day" },
];

function IconSetPreview({ themeId, className = "" }: { themeId: string; className?: string }) {
  return (
    <div aria-label="Sample icons from the selected icon set" className={`relative z-10 flex items-center gap-1 ${className}`}>
      {[1, 2, 3, 4].map((value) => (
        <span key={value} className="inline-flex items-center justify-center opacity-80">
          <ThemeIcon themeId={themeId} value={value} size={22} />
        </span>
      ))}
      <span aria-hidden="true" className="ml-1 self-end pb-0.5 text-xs text-muted-foreground/60">…</span>
    </div>
  );
}

const GRID_QUICK_START = [
  { size: 3, label: "3×3", sublabel: "Baby" },
  { size: 4, label: "4×4", sublabel: "Mini" },
  { size: 6, label: "6×6", sublabel: "Dual" },
  { size: 9, label: "9×9", sublabel: "Classic" },
  { size: 16, label: "16×16", sublabel: "Pro" },
];

export default function Portal() {
  const [, setLocation] = useLocation();
  usePortalNativeAd();
  const landingPageSchema = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "Play Brain Games . Online",
    applicationCategory: "GameApplication",
    operatingSystem: "Web",
    description:
      "Play free games — Sudoku, Memory Match, Jigsaw, Word Search, Minesweeper, Slide Puzzle, 2048, Jumble Words, Snake, Maze, Pipe Connect, Ball Roll, Maths Operator, Light Connect, Aptitude, Box Push, Liquid Tube, Ball Sort, Number Sums, Nonogram, Find the Number, Solitaire, Spider Solitaire, FreeCell Solitaire, Pyramid Solitaire, Tripeaks Solitaire, Crescent Solitaire, Color Loops, Color Fill, Color Balls, Tens, Crossword, Number Search, Number Path, Color Connect, Mastermind, Typing Rush, Shikaku, Ring Sort, Traffic Jam, Parking Lot, Animal Escape, Odd Images, Memory Order, Mahjong Solitaire, and Science, Maths & GK quizzes — with daily challenges, leaderboards, guest play, and optional synced progress.",
    url: new URL("/", window.location.origin).toString(),
  };
  usePageMeta({
    title: "Free Puzzle & Quiz Games Online | Play Brain Games . Online",
    description:
      "Play free browser-based Sudoku, Memory Match, Jigsaw, Word Search, Minesweeper, Slide Puzzle, 2048, Jumble Words, Snake, Maze, Pipe Connect, Ball Roll, Maths Operator, Light Connect, Aptitude, Box Push, Liquid Tube, Ball Sort, Number Sums, Nonogram, Find the Number, Solitaire, Spider Solitaire, FreeCell Solitaire, Pyramid Solitaire, Tripeaks Solitaire, Crescent Solitaire, Color Loops, Color Fill, Color Balls, Tens, Crossword, Number Search, Number Path, Color Connect, Mastermind, Typing Rush, Shikaku, Ring Sort, Traffic Jam, Parking Lot, Animal Escape, Odd Images, Memory Order, Mahjong Solitaire, and Science, Maths & GK quizzes. Choose a game, join daily challenges, and play as a guest or sync progress.",
    path: "/",
    structuredData: landingPageSchema,
  });
  const { profileId, isReady } = useAuth();
  const { themeId } = useImageTheme();
  const [loadingSize, setLoadingSize] = useState<number | null>(null);

  const { data: profile } = useGetProfile(profileId as number);

  const gameMode = (profile?.gameMode ?? "4all") as
    | "children"
    | "adult"
    | "4all";

  const visibleSudokuSizes = GRID_QUICK_START.filter((opt) =>
    gameMode === "children"
      ? [3, 4, 6].includes(opt.size)
      : gameMode === "adult"
        ? [9, 16].includes(opt.size)
        : true,
  );

  const ALL_MEMORY_OPTIONS = [
    { size: 2, label: "Easy", sub: "4 pairs" },
    { size: 4, label: "Medium", sub: "8 pairs" },
    { size: 6, label: "Hard", sub: "16 pairs" },
    { size: 8, label: "Expert", sub: "32 pairs" },
  ];
  const visibleMemoryOptions = ALL_MEMORY_OPTIONS.filter((opt) =>
    gameMode === "children"
      ? [2, 4].includes(opt.size)
      : gameMode === "adult"
        ? [6, 8].includes(opt.size)
        : true,
  );
  const visibleJigsawSizes = ([2, 3, 4, 5] as const).filter((size) =>
    gameMode === "children" ? size <= 3 : gameMode === "adult" ? size >= 4 : true,
  );
  const visibleWordSearchLevels: WordSearchDifficulty[] = (["beginner", "easy", "medium", "hard"] as WordSearchDifficulty[]).filter((level) =>
    gameMode === "children" ? WORD_SEARCH_LEVELS[level].mode === "baby" : gameMode === "adult" ? WORD_SEARCH_LEVELS[level].mode === "adult" : true,
  );
  const launchWordSearch = (difficulty: WordSearchDifficulty) =>
    setLocation(`/word-search?start=1&difficulty=${difficulty}&theme=${encodeURIComponent(`icon-${themeId}`)}`);
  const visibleMinesweeperLevels: MinesweeperDifficulty[] = (["beginner", "easy", "medium", "hard"] as MinesweeperDifficulty[]).filter((level) =>
    gameMode === "children" ? MINESWEEPER_LEVELS[level].mode === "baby" : gameMode === "adult" ? MINESWEEPER_LEVELS[level].mode === "adult" : true,
  );
  const launchMinesweeper = (difficulty: MinesweeperDifficulty) =>
    setLocation(`/minesweeper?start=1&difficulty=${difficulty}`);
  const visibleSlidePuzzleLevels: SlidePuzzleDifficulty[] = (["2x2", "3x3", "4x4", "5x5"] as SlidePuzzleDifficulty[]).filter((level) =>
    gameMode === "children" ? SLIDE_PUZZLE_LEVELS[level].mode === "baby" : gameMode === "adult" ? SLIDE_PUZZLE_LEVELS[level].mode === "adult" : true,
  );
  const launchSlidePuzzle = (difficulty: SlidePuzzleDifficulty) =>
    setLocation(`/slide-puzzle?start=1&difficulty=${difficulty}`);
  const visibleGame2048Levels: Game2048Difficulty[] = (["3x3", "4x4", "5x5", "6x6"] as Game2048Difficulty[]).filter((level) =>
    gameMode === "children" ? GAME_2048_LEVELS[level].mode === "baby" : gameMode === "adult" ? GAME_2048_LEVELS[level].mode === "adult" : true,
  );
  const launchGame2048 = (difficulty: Game2048Difficulty) =>
    setLocation(`/game-2048?start=1&difficulty=${difficulty}`);
  const visibleJumbleLevels: JumbleDifficulty[] = (["easy", "medium", "hard", "expert"] as JumbleDifficulty[]).filter((level) =>
    gameMode === "children" ? JUMBLE_LEVELS[level].mode === "baby" : gameMode === "adult" ? JUMBLE_LEVELS[level].mode === "adult" : true,
  );
  const launchJumble = (difficulty: JumbleDifficulty) =>
    setLocation(`/jumble?start=1&difficulty=${difficulty}`);
  const visibleSnakeLevels: SnakeDifficulty[] = (["easy", "medium", "hard", "expert"] as SnakeDifficulty[]).filter((level) =>
    gameMode === "children" ? SNAKE_LEVELS[level].mode === "baby" : gameMode === "adult" ? SNAKE_LEVELS[level].mode === "adult" : true,
  );
  const launchSnake = (difficulty: SnakeDifficulty) =>
    setLocation(`/snake?start=1&difficulty=${difficulty}`);
  const visibleMazeLevels: MazeDifficulty[] = (["easy", "medium", "hard", "expert"] as MazeDifficulty[]).filter((level) =>
    gameMode === "children" ? MAZE_LEVELS[level].mode === "baby" : gameMode === "adult" ? MAZE_LEVELS[level].mode === "adult" : true,
  );
  const launchMaze = (difficulty: MazeDifficulty) =>
    setLocation(`/maze?start=1&difficulty=${difficulty}`);
  const visiblePipeConnectLevels: PipeConnectDifficulty[] = (["easy", "medium", "hard", "expert"] as PipeConnectDifficulty[]).filter((level) =>
    gameMode === "children" ? PIPE_CONNECT_LEVELS[level].mode === "baby" : gameMode === "adult" ? PIPE_CONNECT_LEVELS[level].mode === "adult" : true,
  );
  const launchPipeConnect = (difficulty: PipeConnectDifficulty) =>
    setLocation(`/pipe-connect?start=1&difficulty=${difficulty}`);
  const visibleBallRollLevels: BallRollDifficulty[] = (["easy", "medium", "hard", "expert"] as BallRollDifficulty[]).filter((level) =>
    gameMode === "children" ? BALL_ROLL_LEVELS[level].mode === "baby" : gameMode === "adult" ? BALL_ROLL_LEVELS[level].mode === "adult" : true,
  );
  const launchBallRoll = (difficulty: BallRollDifficulty) =>
    setLocation(`/ball-roll?start=1&difficulty=${difficulty}`);
  const visibleMathsOperatorLevels: MathsOperatorDifficulty[] = (["easy", "medium", "hard", "expert"] as MathsOperatorDifficulty[]).filter((level) =>
    gameMode === "children" ? MATHS_OPERATOR_LEVELS[level].mode === "baby" : gameMode === "adult" ? MATHS_OPERATOR_LEVELS[level].mode === "adult" : true,
  );
  const launchMathsOperator = (difficulty: MathsOperatorDifficulty) =>
    setLocation(`/maths-operator?start=1&difficulty=${difficulty}`);
  const visibleNumberSumsLevels: NumberSumsDifficulty[] = (["easy", "medium", "hard", "expert"] as NumberSumsDifficulty[]).filter((level) =>
    gameMode === "children" ? NUMBER_SUMS_LEVELS[level].mode === "baby" : gameMode === "adult" ? NUMBER_SUMS_LEVELS[level].mode === "adult" : true,
  );
  const launchNumberSums = (difficulty: NumberSumsDifficulty) =>
    setLocation(`/number-sums?start=1&difficulty=${difficulty}`);
  const visibleNonogramLevels: NonogramDifficulty[] = (["easy", "medium", "hard", "expert"] as NonogramDifficulty[]).filter((level) =>
    gameMode === "children" ? NONOGRAM_LEVELS[level].mode === "baby" : gameMode === "adult" ? NONOGRAM_LEVELS[level].mode === "adult" : true,
  );
  const launchNonogram = (difficulty: NonogramDifficulty) =>
    setLocation(`/nonogram?start=1&difficulty=${difficulty}`);
  const visibleFindNumberLevels: FindNumberDifficulty[] = (["easy", "medium", "hard", "expert"] as FindNumberDifficulty[]).filter((level) =>
    gameMode === "children" ? FIND_NUMBER_LEVELS[level].mode === "baby" : gameMode === "adult" ? FIND_NUMBER_LEVELS[level].mode === "adult" : true,
  );
  const launchFindNumber = (difficulty: FindNumberDifficulty) =>
    setLocation(`/find-number?start=1&difficulty=${difficulty}`);
  const visibleSolitaireLevels: SolitaireDifficulty[] = (["easy", "medium", "hard", "expert"] as SolitaireDifficulty[]).filter((level) =>
    gameMode === "children" ? SOLITAIRE_LEVELS[level].mode === "baby" : gameMode === "adult" ? SOLITAIRE_LEVELS[level].mode === "adult" : true,
  );
  const launchSolitaire = (difficulty: SolitaireDifficulty) =>
    setLocation(`/solitaire?start=1&difficulty=${difficulty}`);
  const visibleSpiderLevels: SpiderDifficulty[] = (["easy", "medium", "hard", "expert"] as SpiderDifficulty[]).filter((level) =>
    gameMode === "children" ? SPIDER_LEVELS[level].mode === "baby" : gameMode === "adult" ? SPIDER_LEVELS[level].mode === "adult" : true,
  );
  const launchSpider = (difficulty: SpiderDifficulty) =>
    setLocation(`/spider?start=1&difficulty=${difficulty}`);
  const visibleFreecellLevels: FreecellDifficulty[] = (["easy", "medium", "hard", "expert"] as FreecellDifficulty[]).filter((level) =>
    gameMode === "children" ? FREECELL_LEVELS[level].mode === "baby" : gameMode === "adult" ? FREECELL_LEVELS[level].mode === "adult" : true,
  );
  const launchFreecell = (difficulty: FreecellDifficulty) =>
    setLocation(`/freecell?start=1&difficulty=${difficulty}`);
  const visiblePyramidLevels: PyramidDifficulty[] = (["easy", "medium", "hard", "expert"] as PyramidDifficulty[]).filter((level) =>
    gameMode === "children" ? PYRAMID_LEVELS[level].mode === "baby" : gameMode === "adult" ? PYRAMID_LEVELS[level].mode === "adult" : true,
  );
  const launchPyramid = (difficulty: PyramidDifficulty) =>
    setLocation(`/pyramid?start=1&difficulty=${difficulty}`);
  const visibleTripeaksLevels: TripeaksDifficulty[] = (["easy", "medium", "hard", "expert"] as TripeaksDifficulty[]).filter((level) =>
    gameMode === "children" ? TRIPEAKS_LEVELS[level].mode === "baby" : gameMode === "adult" ? TRIPEAKS_LEVELS[level].mode === "adult" : true,
  );
  const launchTripeaks = (difficulty: TripeaksDifficulty) =>
    setLocation(`/tripeaks?start=1&difficulty=${difficulty}`);
  const visibleCrescentLevels: CrescentDifficulty[] = (["easy", "medium", "hard", "expert"] as CrescentDifficulty[]).filter((level) =>
    gameMode === "children" ? CRESCENT_LEVELS[level].mode === "baby" : gameMode === "adult" ? CRESCENT_LEVELS[level].mode === "adult" : true,
  );
  const launchCrescent = (difficulty: CrescentDifficulty) =>
    setLocation(`/crescent?start=1&difficulty=${difficulty}`);
  const visibleLightConnectLevels: LightConnectDifficulty[] = (["easy", "medium", "hard", "expert"] as LightConnectDifficulty[]).filter((level) =>
    gameMode === "children" ? LIGHT_CONNECT_LEVELS[level].mode === "baby" : gameMode === "adult" ? LIGHT_CONNECT_LEVELS[level].mode === "adult" : true,
  );
  const launchLightConnect = (difficulty: LightConnectDifficulty) =>
    setLocation(`/light-connect?start=1&difficulty=${difficulty}`);
  const visibleAptitudeLevels: AptitudeDifficulty[] = (["easy", "medium", "hard", "expert"] as AptitudeDifficulty[]).filter((level) =>
    gameMode === "children" ? APTITUDE_LEVELS[level].mode === "baby" : gameMode === "adult" ? APTITUDE_LEVELS[level].mode === "adult" : true,
  );
  const launchAptitude = (difficulty: AptitudeDifficulty) =>
    setLocation(`/aptitude?start=1&difficulty=${difficulty}`);
  const visibleBoxPushLevels: BoxPushDifficulty[] = (["easy", "medium", "hard", "expert"] as BoxPushDifficulty[]).filter((level) =>
    gameMode === "children" ? BOX_PUSH_LEVELS[level].mode === "baby" : gameMode === "adult" ? BOX_PUSH_LEVELS[level].mode === "adult" : true,
  );
  const launchBoxPush = (difficulty: BoxPushDifficulty) =>
    setLocation(`/box-push?start=1&difficulty=${difficulty}`);
  const visibleLiquidTubeLevels: LiquidTubeDifficulty[] = (["easy", "medium", "hard", "expert"] as LiquidTubeDifficulty[]).filter((level) =>
    gameMode === "children" ? LIQUID_TUBE_LEVELS[level].mode === "baby" : gameMode === "adult" ? LIQUID_TUBE_LEVELS[level].mode === "adult" : true,
  );
  const launchLiquidTube = (difficulty: LiquidTubeDifficulty) =>
    setLocation(`/liquid-tube?start=1&difficulty=${difficulty}`);
  const visibleBallSortLevels: BallSortDifficulty[] = (["easy", "medium", "hard", "expert"] as BallSortDifficulty[]).filter((level) =>
    gameMode === "children" ? BALL_SORT_LEVELS[level].mode === "baby" : gameMode === "adult" ? BALL_SORT_LEVELS[level].mode === "adult" : true,
  );
  const launchBallSort = (difficulty: BallSortDifficulty) =>
    setLocation(`/ball-sort?start=1&difficulty=${difficulty}`);
  const visibleColorLoopsLevels: ColorLoopsDifficulty[] = (["easy", "medium", "hard", "expert"] as ColorLoopsDifficulty[]).filter((level) =>
    gameMode === "children" ? COLOR_LOOPS_LEVELS[level].mode === "baby" : gameMode === "adult" ? COLOR_LOOPS_LEVELS[level].mode === "adult" : true,
  );
  const launchColorLoops = (difficulty: ColorLoopsDifficulty) =>
    setLocation(`/color-loops?start=1&difficulty=${difficulty}`);
  const visibleColorFillLevels: ColorFillDifficulty[] = (["easy", "medium", "hard", "expert"] as ColorFillDifficulty[]).filter((level) =>
    gameMode === "children" ? COLOR_FILL_LEVELS_BY_ID[level].mode === "baby" : gameMode === "adult" ? COLOR_FILL_LEVELS_BY_ID[level].mode === "adult" : true,
  );
  const launchColorFill = (difficulty: ColorFillDifficulty) =>
    setLocation(`/color-fill?start=1&difficulty=${difficulty}`);
  const visibleColorBallsLevels: ColorBallsDifficulty[] = (["easy", "medium", "hard", "expert"] as ColorBallsDifficulty[]).filter((level) =>
    gameMode === "children" ? COLOR_BALLS_LEVELS_BY_ID[level].mode === "baby" : gameMode === "adult" ? COLOR_BALLS_LEVELS_BY_ID[level].mode === "adult" : true,
  );
  const launchColorBalls = (difficulty: ColorBallsDifficulty) =>
    setLocation(`/color-balls?start=1&difficulty=${difficulty}`);
  const visibleTensLevels: TensDifficulty[] = (["easy", "medium", "hard", "expert"] as TensDifficulty[]).filter((level) =>
    gameMode === "children" ? TENS_LEVELS[level].mode === "baby" : gameMode === "adult" ? TENS_LEVELS[level].mode === "adult" : true,
  );
  const launchTens = (difficulty: TensDifficulty) =>
    setLocation(`/tens?start=1&difficulty=${difficulty}`);
  const visibleCrosswordLevels: CrosswordDifficulty[] = (["easy", "medium", "hard", "expert"] as CrosswordDifficulty[]).filter((level) =>
    gameMode === "children" ? CROSSWORD_LEVELS[level].mode === "baby" : gameMode === "adult" ? CROSSWORD_LEVELS[level].mode === "adult" : true,
  );
  const launchCrossword = (difficulty: CrosswordDifficulty) =>
    setLocation(`/crossword?start=1&difficulty=${difficulty}`);
  const visibleNumberSearchLevels: NumberSearchDifficulty[] = (["easy", "medium", "hard", "expert"] as NumberSearchDifficulty[]).filter((level) =>
    gameMode === "children" ? NUMBER_SEARCH_LEVELS[level].mode === "baby" : gameMode === "adult" ? NUMBER_SEARCH_LEVELS[level].mode === "adult" : true,
  );
  const launchNumberSearch = (difficulty: NumberSearchDifficulty) =>
    setLocation(`/number-search?start=1&difficulty=${difficulty}`);
  const visibleNumberPathLevels: NumberPathDifficulty[] = (["easy", "medium", "hard", "expert"] as NumberPathDifficulty[]).filter((level) =>
    gameMode === "children" ? NUMBER_PATH_LEVELS[level].mode === "baby" : gameMode === "adult" ? NUMBER_PATH_LEVELS[level].mode === "adult" : true,
  );
  const launchNumberPath = (difficulty: NumberPathDifficulty) =>
    setLocation(`/number-path?start=1&difficulty=${difficulty}`);
  const visibleColorConnectLevels: ColorConnectDifficulty[] = (["easy", "medium", "hard", "expert"] as ColorConnectDifficulty[]).filter((level) =>
    gameMode === "children" ? COLOR_CONNECT_LEVELS[level].mode === "baby" : gameMode === "adult" ? COLOR_CONNECT_LEVELS[level].mode === "adult" : true,
  );
  const launchColorConnect = (difficulty: ColorConnectDifficulty) =>
    setLocation(`/color-connect?start=1&difficulty=${difficulty}`);
  const visibleMastermindLevels: MastermindDifficulty[] = (["easy", "medium", "hard", "expert"] as MastermindDifficulty[]).filter((level) =>
    gameMode === "children" ? MASTERMIND_LEVELS[level].mode === "baby" : gameMode === "adult" ? MASTERMIND_LEVELS[level].mode === "adult" : true,
  );
  const launchMastermind = (difficulty: MastermindDifficulty) =>
    setLocation(`/mastermind?start=1&difficulty=${difficulty}`);
  const visibleTypingRushLevels: TypingRushDifficulty[] = (["easy", "medium", "hard", "expert"] as TypingRushDifficulty[]).filter((level) =>
    gameMode === "children" ? TYPING_RUSH_LEVELS[level].mode === "baby" : gameMode === "adult" ? TYPING_RUSH_LEVELS[level].mode === "adult" : true,
  );
  const launchTypingRush = (difficulty: TypingRushDifficulty) =>
    setLocation(`/typing-rush?start=1&difficulty=${difficulty}`);
  const visibleShikakuLevels: ShikakuDifficulty[] = (["easy", "medium", "hard", "expert"] as ShikakuDifficulty[]).filter((level) =>
    gameMode === "children" ? SHIKAKU_LEVELS[level].mode === "baby" : gameMode === "adult" ? SHIKAKU_LEVELS[level].mode === "adult" : true,
  );
  const launchShikaku = (difficulty: ShikakuDifficulty) =>
    setLocation(`/shikaku?start=1&difficulty=${difficulty}`);
  const visibleRingSortLevels: RingSortDifficulty[] = (["easy", "medium", "hard", "expert"] as RingSortDifficulty[]).filter((level) =>
    gameMode === "children" ? RING_SORT_LEVELS[level].mode === "baby" : gameMode === "adult" ? RING_SORT_LEVELS[level].mode === "adult" : true,
  );
  const launchRingSort = (difficulty: RingSortDifficulty) =>
    setLocation(`/ring-sort?start=1&difficulty=${difficulty}`);
  const visibleBoltSortLevels: BoltSortDifficulty[] = (["easy", "medium", "hard", "expert"] as BoltSortDifficulty[]).filter((level) =>
    gameMode === "children" ? BOLT_SORT_LEVELS[level].mode === "baby" : gameMode === "adult" ? BOLT_SORT_LEVELS[level].mode === "adult" : true,
  );
  const launchBoltSort = (difficulty: BoltSortDifficulty) =>
    setLocation(`/bolt-sort?start=1&difficulty=${difficulty}`);
  const visibleTrafficJamLevels: TrafficJamDifficulty[] = (["easy", "medium", "hard", "expert"] as TrafficJamDifficulty[]).filter((level) =>
    gameMode === "children" ? TRAFFIC_JAM_LEVELS[level].mode === "baby" : gameMode === "adult" ? TRAFFIC_JAM_LEVELS[level].mode === "adult" : true,
  );
  const launchTrafficJam = (difficulty: TrafficJamDifficulty) =>
    setLocation(`/traffic-jam?start=1&difficulty=${difficulty}`);
  const visibleParkingLotLevels: ParkingLotDifficulty[] = (["easy", "medium", "hard", "expert"] as ParkingLotDifficulty[]).filter((level) =>
    gameMode === "children" ? PARKING_LOT_LEVELS[level].mode === "baby" : gameMode === "adult" ? PARKING_LOT_LEVELS[level].mode === "adult" : true,
  );
  const launchParkingLot = (difficulty: ParkingLotDifficulty) =>
    setLocation(`/parking-lot?start=1&difficulty=${difficulty}`);
  const visibleAnimalEscapeLevels: AnimalEscapeDifficulty[] = (["easy", "medium", "hard", "expert"] as AnimalEscapeDifficulty[]).filter((level) =>
    gameMode === "children" ? ANIMAL_ESCAPE_LEVELS[level].mode === "baby" : gameMode === "adult" ? ANIMAL_ESCAPE_LEVELS[level].mode === "adult" : true,
  );
  const launchAnimalEscape = (difficulty: AnimalEscapeDifficulty) =>
    setLocation(`/animal-escape?start=1&difficulty=${difficulty}`);
  const visibleOddImageLevels: OddImageLevel[] = ODD_IMAGE_LEVEL_ORDER.filter((level) =>
    gameMode === "children" ? ODD_IMAGE_LEVELS[level].mode === "baby" : gameMode === "adult" ? ODD_IMAGE_LEVELS[level].mode === "adult" : true,
  );
  const launchOddImages = (level: OddImageLevel) =>
    setLocation(`/odd-images?start=1&level=${level}`);
  const visibleMemoryOrderLevels: MemoryOrderLevel[] = MEMORY_ORDER_LEVEL_ORDER.filter((level) =>
    gameMode === "children" ? MEMORY_ORDER_LEVELS[level].mode === "baby" : gameMode === "adult" ? MEMORY_ORDER_LEVELS[level].mode === "adult" : true,
  );
  const launchMemoryOrder = (level: MemoryOrderLevel) =>
    setLocation(`/memory-order?start=1&level=${level}`);
  const visibleMahjongLevels: MahjongLevel[] = MAHJONG_LEVEL_ORDER.filter((level) =>
    gameMode === "children" ? MAHJONG_LEVELS[level].mode === "baby" : gameMode === "adult" ? MAHJONG_LEVELS[level].mode === "adult" : true,
  );
  const launchMahjong = (level: MahjongLevel) =>
    setLocation(`/mahjong?start=1&level=${level}`);
  const visibleQuizLevelsFor = (id: QuizSubject) =>
    QUIZ_LEVELS.filter((level) =>
      gameMode === "children" ? QUIZ_SUBJECTS[id].levels[level].mode === "baby" : gameMode === "adult" ? QUIZ_SUBJECTS[id].levels[level].mode === "adult" : true,
    );
  const launchQuiz = (subject: QuizSubject, level: QuizLevel) =>
    setLocation(`/quiz/${subject}?start=1&level=${level}`);

  const [activeGame, setActiveGame] = useState<ActiveGame | null>(null);
  const [memorySession, setMemorySession] = useState<MemorySession | null>(
    null,
  );
  const [jigsawSession, setJigsawSession] = useState<SavedJigsawSession | null>(null);
  const [dailyChallengesOpen, setDailyChallengesOpen] = useState(false);
  const [aboutGamesOpen, setAboutGamesOpen] = useState(false);
  const [gameView, setGameViewState] = useState<PortalGameView>(() => getPortalView(profileId));
  const [gameSearch, setGameSearch] = useState("");
  const gameViewLoaded = React.useRef(false);

  // Restore this user's last selected view once auth resolves.
  useEffect(() => {
    if (!isReady || gameViewLoaded.current) return;
    gameViewLoaded.current = true;
    setGameViewState(getPortalView(profileId));
  }, [isReady, profileId]); // eslint-disable-line react-hooks/exhaustive-deps

  const setGameView = (view: PortalGameView) => {
    setGameViewState(view);
    setPortalView(profileId, view);
  };

  // Search always starts empty each time the home screen is opened.
  useEffect(() => {
    setGameSearch("");
  }, []);

  const gameQuery = gameSearch.trim().toLowerCase();
  const filteredGames = gameQuery
    ? PORTAL_GAMES.filter(
        (game) =>
          game.name.toLowerCase().includes(gameQuery) ||
          game.keywords?.toLowerCase().includes(gameQuery),
      )
    : PORTAL_GAMES;
  const matchesGame = (id: string) => filteredGames.some((game) => game.id === id);
  const extraPortalGames = filteredGames.filter((game) => !FEATURED_GAME_IDS.has(game.id));
  const canResumeJigsaw = Boolean(
    jigsawSession &&
      (gameMode === "children"
        ? jigsawSession.gridSize <= 3
        : gameMode === "adult"
          ? jigsawSession.gridSize >= 4
          : true),
  );
  const jigsawSessionTime = jigsawSession
    ? `${Math.floor(jigsawSession.elapsed / 60).toString().padStart(2, "0")}:${(jigsawSession.elapsed % 60).toString().padStart(2, "0")}`
    : "";

  useEffect(() => {
    if (!profileId || !isReady) return;
    customFetch<ActiveGame>(`/api/sudoku-games/active/${profileId}`)
      .then((g) => setActiveGame(g))
      .catch(() => setActiveGame(null));
  }, [profileId, isReady]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("brain-games-memory-session");
      if (!raw) {
        setMemorySession(null);
        return;
      }
      const s: MemorySession = JSON.parse(raw);
      if (!s.savedAt || Date.now() - s.savedAt > 12 * 60 * 60 * 1000) {
        localStorage.removeItem("brain-games-memory-session");
        setMemorySession(null);
        return;
      }
      setMemorySession(s);
    } catch {
      setMemorySession(null);
    }
  }, []);

  useEffect(() => {
    try {
      const session = parseSavedJigsawSession(localStorage.getItem(JIGSAW_SESSION_STORAGE_KEY));
      if (!session) localStorage.removeItem(JIGSAW_SESSION_STORAGE_KEY);
      setJigsawSession(session);
    } catch {
      setJigsawSession(null);
    }
  }, []);

  const handleQuickStart = async (size: number) => {
    // Only block if another start is already in flight — do NOT block on !isReady.
    // Auth resolving is not a reason to prevent the user from playing.
    if (loadingSize !== null) return;
    setLoadingSize(size);

    const difficulty = getLastPlayedDifficulty();

    // Always pre-generate an offline puzzle immediately — this is instant (bank lookup).
    // Whatever happens with the API, the user can play right away.
    try {
      generateOfflinePuzzle(difficulty, size);
      localStorage.setItem(LAST_GRID_SIZE_KEY, String(size));
      rememberSudokuDifficulty(difficulty);
    } catch {
      /* ignore */
    }

    // No profile → play offline straight away, no API needed.
    if (!profileId) {
      // Offline games are identified by gameId=0. Remove the legacy shared
      // key so older sessions cannot be restored into the new puzzle.
      localStorage.removeItem("sudoku-grid-0");
      localStorage.removeItem("sudoku-notes-0");
      localStorage.removeItem("sudoku-elapsed-0");
      setLoadingSize(null);
      setLocation(sudokuGamePath(size, difficulty, 0, "number", Date.now()));
      return;
    }

    let settled = false;

    const goOffline = () => {
      if (settled) return;
      settled = true;
      localStorage.removeItem("sudoku-grid-0");
      localStorage.removeItem("sudoku-notes-0");
      localStorage.removeItem("sudoku-elapsed-0");
      setLoadingSize(null);
      setLocation(sudokuGamePath(size, difficulty, 0, "number", Date.now()));
    };

    // Give the API 1.5 s — same budget as the home page.
    // If it hasn't responded by then, start the offline game immediately.
    const timer = setTimeout(goOffline, 1500);

    try {
      const puzzle = await customFetch<{ id: number; difficulty: string }>(
        `/api/sudoku-puzzles/new?difficulty=${difficulty}&gridSize=${size}`,
      );
      const game = await customFetch<{ id: number }>("/api/sudoku-games", {
        method: "POST",
        body: JSON.stringify({ profileId, puzzleId: puzzle.id, difficulty }),
      });
      clearTimeout(timer);
      if (!settled) {
        settled = true;
        setLoadingSize(null);
        setLocation(sudokuGamePath(size, difficulty, game.id));
      }
    } catch {
      clearTimeout(timer);
      goOffline();
    }
  };

  const sudokuGridCols =
    visibleSudokuSizes.length <= 2
      ? "grid-cols-2"
      : visibleSudokuSizes.length === 3
        ? "grid-cols-3"
        : visibleSudokuSizes.length === 4
          ? "grid-cols-4"
          : "grid-cols-5";
  const memoryGridCols =
    visibleMemoryOptions.length <= 2
      ? "grid-cols-2"
      : visibleMemoryOptions.length === 3
        ? "grid-cols-3"
        : "grid-cols-4";
  const jigsawGridCols = visibleJigsawSizes.length <= 2 ? "grid-cols-2" : "grid-cols-4";

  return (
    <div className="animate-in fade-in duration-500 pb-8">
      {/* ═══════════════════════════════════════════════════════════
          MOBILE QUICK LAUNCH — shown only on mobile (top of screen)
          ═══════════════════════════════════════════════════════════ */}
      <div className="md:hidden space-y-3 mb-6">
        <GameViewToolbar view={gameView} onViewChange={setGameView} search={gameSearch} onSearchChange={setGameSearch} />
        {gameView === "box" ? (
        <>
        <PortalFavoriteGames view="box" games={PORTAL_GAMES} onOpen={(href) => setLocation(href)} />
        {/* Sudoku quick launch — featured game */}
        <div className={`relative isolate overflow-hidden rounded-2xl border-2 border-primary/55 bg-gradient-to-br from-cyan-100 via-sky-50 to-indigo-100 p-4 space-y-3 shadow-xl shadow-primary/20 ring-1 ring-inset ring-white/70 dark:from-cyan-950/80 dark:via-sky-950/75 dark:to-indigo-950/80 dark:ring-white/10 ${matchesGame("sudoku") ? "" : "hidden"}`}>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-cyan-400 via-primary to-indigo-500"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-10 -left-8 h-28 w-28 rounded-full bg-cyan-300/35 blur-2xl dark:bg-cyan-400/15"
          />
          {/* Puzzle-grid backdrop */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-2 -top-3 grid h-32 w-32 rotate-6 grid-cols-3 overflow-hidden rounded-2xl border-2 border-primary/20 bg-white/20 opacity-70 dark:bg-white/5"
          >
            {Array.from({ length: 9 }, (_, i) => (
              <span
                key={i}
                className="flex items-center justify-center border border-primary/10 text-lg font-black text-primary/20"
              >
                {[5, 2, 8, 1, 7, 3, 9, 4, 6][i]}
              </span>
            ))}
          </div>
          <div className="relative z-10 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <GameCover game="sudoku" className="h-10 w-10 shrink-0 rounded-xl object-cover" />
              <div>
                <span className="block text-xl font-black leading-tight text-slate-900 dark:text-white">
                  Sudoku
                </span>
                <span className="mt-1 inline-flex w-fit rounded-full bg-white/65 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-primary shadow-sm dark:bg-slate-950/30">
                  Numbers · letters · icons
                </span>
              </div>
            </div>
            <FavoriteButton gameId="sudoku" className="shrink-0" />
            <button
              onClick={() => setLocation("/sudoku")}
              className="rounded-full bg-primary px-3 py-1.5 text-[11px] font-bold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
            >
              All options
            </button>
          </div>
          <p className="relative z-10 text-[11px] font-medium leading-tight text-foreground/80">
            Choose a grid and start solving.
          </p>
          <div className={`grid gap-1.5 ${sudokuGridCols}`}>
            {visibleSudokuSizes.map((opt) => (
              <button
                key={opt.size}
                onClick={() => handleQuickStart(opt.size)}
                disabled={loadingSize !== null}
                className="relative z-10 flex min-h-[58px] flex-col items-center justify-center rounded-xl border-2 border-primary/30 bg-white/75 px-2 py-2 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/60 hover:bg-white active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-slate-950/35 dark:hover:bg-slate-950/55"
              >
                {loadingSize === opt.size ? (
                  <Loader2 className="w-4 h-4 text-primary animate-spin" />
                ) : (
                  <>
                    <span className="font-black text-base leading-none text-primary">
                      {opt.label}
                    </span>
                    <span className="mt-1 text-xs text-muted-foreground leading-none">
                      {opt.sublabel}
                    </span>
                  </>
                )}
              </button>
            ))}
          </div>
        </div>

        {activeGame &&
          (() => {
            const gs = activeGame.puzzle?.gridSize;
            const validForMode =
              gameMode === "children"
                ? [3, 4, 6].includes(gs!)
                : gameMode === "adult"
                  ? [9, 16].includes(gs!)
                  : true;
            return validForMode ? (
              <button
                onClick={() =>
                  setLocation(
                    sudokuGamePath(
                      activeGame.puzzle?.gridSize ?? 9,
                      activeGame.puzzle?.difficulty ?? "easy",
                      activeGame.id,
                    ),
                  )
                }
                className="w-full flex items-center gap-3 rounded-xl border-2 border-primary/30 bg-card px-4 py-2.5 text-left hover:bg-muted transition-all"
              >
                <RotateCcw className="w-4 h-4 text-primary shrink-0" />
                <div className="flex-1 min-w-0">
                  <span className="text-sm font-semibold text-primary">
                    Resume Sudoku
                  </span>
                  {activeGame.puzzle && (
                    <span className="text-xs text-muted-foreground capitalize ml-2">
                      {activeGame.puzzle.gridSize}×{activeGame.puzzle.gridSize}{" "}
                      · {activeGame.puzzle.difficulty}
                    </span>
                  )}
                </div>
                <span className="text-primary text-sm shrink-0">→</span>
              </button>
            ) : null;
          })()}

        {/* Memory Match quick launch — featured game */}
        <div className={`relative isolate overflow-hidden rounded-2xl border-2 border-violet-400/60 bg-gradient-to-br from-fuchsia-100 via-violet-50 to-amber-100 p-4 space-y-3 shadow-xl shadow-violet-500/20 ring-1 ring-inset ring-white/70 dark:from-fuchsia-950/75 dark:via-violet-950/80 dark:to-amber-950/60 dark:ring-white/10 ${matchesGame("memory") ? "" : "hidden"}`}>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-violet-500 via-fuchsia-500 to-amber-400"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-fuchsia-300/35 blur-2xl dark:bg-fuchsia-400/15"
          />
          {/* Stacked card backdrop */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-5 top-2 h-28 w-20 rotate-12 rounded-xl border-2 border-violet-300/20 bg-violet-100/30 opacity-55 shadow-sm dark:border-violet-300/10 dark:bg-violet-300/5"
          >
            <div className="flex h-full items-center justify-center text-3xl opacity-40">
              ?
            </div>
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-14 top-5 h-28 w-20 -rotate-6 rounded-xl border-2 border-violet-300/25 bg-violet-50/45 opacity-60 shadow-sm dark:border-violet-300/10 dark:bg-violet-200/5"
          >
            <div className="flex h-full items-center justify-center">
              <Copy className="h-8 w-8 text-violet-700/30 dark:text-violet-200/20" />
            </div>
          </div>
          <div className="relative z-10 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <GameCover game="memory" className="h-10 w-10 shrink-0 rounded-xl object-cover" />
              <div>
                <span className="block text-xl font-black leading-tight text-slate-900 dark:text-white">
                  Memory Match
                </span>
                <span className="mt-1 inline-flex w-fit rounded-full bg-white/65 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-violet-700 shadow-sm dark:bg-slate-950/30 dark:text-violet-300">
                  Card matching
                </span>
              </div>
            </div>
            <FavoriteButton gameId="memory" className="shrink-0" />
            <button
              onClick={() => setLocation("/memory/")}
              className="rounded-full bg-violet-500 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition-colors hover:bg-violet-600"
            >
              All options
            </button>
          </div>
          <p className="relative z-10 text-[11px] font-medium leading-tight text-foreground/80">
            Find matching pairs and beat your score.
          </p>
          <IconSetPreview themeId={themeId} className="mt-1" />
          <div className={`grid gap-1.5 ${memoryGridCols}`}>
            {visibleMemoryOptions.map((opt) => (
              <button
                key={opt.size}
                onClick={() => setLocation(`/memory?size=${opt.size}`)}
                className="relative z-10 flex min-h-[58px] flex-col items-center justify-center rounded-xl border-2 border-violet-400/35 bg-white/75 px-2 py-2 shadow-sm transition-all hover:-translate-y-0.5 hover:border-violet-400/65 hover:bg-white active:translate-y-0 dark:bg-slate-950/35 dark:hover:bg-slate-950/55"
              >
                <span className="font-black text-base leading-none text-violet-600">
                  {opt.label}
                </span>
                <span className="mt-1 text-xs text-muted-foreground leading-none">
                  {opt.sub}
                </span>
              </button>
            ))}
          </div>
        </div>

        {memorySession &&
          (() => {
            const gs = memorySession.gridSize;
            const validForMode =
              gameMode === "children"
                ? [2, 4].includes(gs)
                : gameMode === "adult"
                  ? [6, 8].includes(gs)
                  : true;
            if (!validForMode) return null;
            const matched = memorySession.cards.filter((c) => c.matched).length;
            const total = memorySession.cards.length / 2;
            const sizeLabel =
              gs === 2 ? "2×4" : gs === 4 ? "4×4" : gs === 6 ? "8×4" : "8×8";
            return (
              <button
                onClick={() => setLocation("/memory/?resume=1")}
                className="w-full flex items-center gap-3 rounded-xl border-2 border-violet-400/30 bg-card px-4 py-2.5 text-left hover:bg-muted transition-all"
              >
                <RotateCcw className="w-4 h-4 text-violet-600 shrink-0" />
                <div className="flex-1 min-w-0">
                  <span className="text-sm font-semibold text-violet-700 dark:text-violet-400">
                    Resume Memory Match
                  </span>
                  <span className="text-xs text-muted-foreground ml-2">
                    {sizeLabel} · {matched}/{total} pairs
                  </span>
                </div>
                <span className="text-violet-500 text-sm shrink-0">→</span>
              </button>
            );
          })()}

        {canResumeJigsaw && jigsawSession && (
          <button
            type="button"
            onClick={() => setLocation("/jigsaw?resume=1")}
            data-testid="button-resume-jigsaw-from-portal"
            className="w-full flex items-center gap-3 rounded-xl border-2 border-primary/30 bg-card px-4 py-2.5 text-left transition-all hover:border-primary/60 hover:bg-muted"
          >
            <RotateCcw className="h-4 w-4 shrink-0 text-primary" />
            <span className="flex-1 min-w-0">
              <span className="block text-sm font-semibold text-foreground">Resume Jigsaw</span>
              <span className="text-xs text-muted-foreground">
                {jigsawSizeLabel(jigsawSession.gridSize)} · {jigsawSession.moves} moves · {jigsawSessionTime}
              </span>
            </span>
            <span className="shrink-0 text-sm text-primary">→</span>
          </button>
        )}

        {/* Jigsaw Puzzle quick launch */}
        <div className={`relative isolate overflow-hidden rounded-2xl border-2 border-amber-300/60 bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50 p-4 space-y-3 shadow-xl shadow-amber-500/15 ring-1 ring-inset ring-white/70 dark:from-amber-950/70 dark:via-orange-950/65 dark:to-yellow-950/70 dark:ring-white/10 ${matchesGame("jigsaw") ? "" : "hidden"}`}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-amber-400 via-orange-400 to-yellow-400" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -left-8 h-28 w-28 rounded-full bg-amber-300/35 blur-2xl dark:bg-amber-400/15" />
          {/* Puzzle piece backdrop */}
          <div aria-hidden="true" className="pointer-events-none absolute -right-4 -top-4 h-24 w-24 rotate-12 rounded-xl border-2 border-amber-400/30 bg-amber-200/40 opacity-60 shadow-sm dark:bg-amber-400/10">
            <div className="flex h-full items-center justify-center"><Puzzle className="h-16 w-16 text-amber-700/30 dark:text-amber-300/25" /></div>
          </div>
          <div className="relative z-10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <GameCover game="jigsaw" className="h-10 w-10 shrink-0 rounded-xl object-cover" />
              <div><span className="block text-xl font-bold leading-tight text-foreground">Jigsaw Puzzle</span><span className="mt-1 inline-flex rounded-full bg-white/65 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-amber-700 shadow-sm dark:bg-slate-950/30 dark:text-amber-300">Picture puzzle</span></div>
            </div>
            <FavoriteButton gameId="jigsaw" className="shrink-0" /><button onClick={() => setLocation("/jigsaw")} className="rounded-full bg-amber-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition-colors hover:bg-amber-700">All options</button>
          </div>
          <p className="relative z-10 text-[11px] font-medium leading-tight text-foreground/80">Rebuild a picture, one piece at a time.</p>
          <IconSetPreview themeId={themeId} className="mt-1" />
          <div className={`relative z-10 grid gap-1.5 ${jigsawGridCols}`}>
                {visibleJigsawSizes.map((size) => (
              <button key={size} onClick={() => setLocation(`/jigsaw?gridSize=${size}&level=1&imageKey=1&play=1`)} className="relative z-10 flex min-h-[58px] flex-col items-center justify-center rounded-xl border-2 border-amber-400/35 bg-white/75 px-2 py-2 shadow-sm transition-all hover:-translate-y-0.5 hover:border-amber-400/65 hover:bg-white active:translate-y-0 dark:bg-slate-950/35 dark:hover:bg-slate-950/55">
                <span className="font-bold text-base leading-none text-amber-700">{JIGSAW_SIZE_NAMES[size]}</span>
                <span className="mt-1 text-xs leading-none text-muted-foreground">{size * size} pieces</span>
              </button>
            ))}
          </div>
        </div>

        {/* Word Search quick launch */}
        <section className={`relative isolate overflow-hidden rounded-2xl border-2 border-violet-400/60 bg-gradient-to-br from-violet-100 via-fuchsia-50 to-pink-100 p-4 shadow-xl shadow-violet-500/20 ring-1 ring-inset ring-white/70 dark:from-violet-950/75 dark:via-fuchsia-950/70 dark:to-pink-950/60 dark:ring-white/10 ${matchesGame("word-search") ? "" : "hidden"}`}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-violet-500 via-fuchsia-500 to-pink-400" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-fuchsia-300/35 blur-2xl dark:bg-fuchsia-400/15" />
          <div aria-hidden="true" className="pointer-events-none absolute right-4 top-3 grid h-20 w-20 rotate-6 grid-cols-3 overflow-hidden rounded-xl border border-violet-400/15 bg-white/15 opacity-60 dark:bg-white/5">{"WORDSEARCH".slice(0, 9).split("").map((letter, index) => <span key={index} className="flex items-center justify-center border border-violet-400/10 text-xs font-black text-violet-700/25 dark:text-violet-200/20">{letter}</span>)}</div>
          <div className="relative z-10 flex items-center justify-between gap-3"><div className="flex items-center gap-2.5"><GameCover game="word-search" className="h-10 w-10 shrink-0 rounded-xl object-cover" /><div><span className="block text-xl font-black leading-tight text-slate-900 dark:text-white">Word Search</span><span className="mt-1 inline-flex w-fit rounded-full bg-white/65 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-violet-700 shadow-sm dark:bg-slate-950/30 dark:text-violet-300">Hidden words</span></div></div><FavoriteButton gameId="word-search" className="shrink-0" /><button onClick={() => setLocation("/word-search")} className="rounded-full bg-violet-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition-colors hover:bg-violet-700">All options</button></div>
          <p className="relative z-10 text-[11px] font-medium leading-tight text-foreground/80">Find hidden words in the letter grid.</p>
          <IconSetPreview themeId={themeId} className="mt-1" />
          <div className={`relative z-10 mt-2 grid gap-1.5 ${visibleWordSearchLevels.length <= 2 ? "grid-cols-2" : "grid-cols-4"}`}>
            {visibleWordSearchLevels.map((level) => <button key={level} onClick={() => launchWordSearch(level)} className="relative z-10 flex min-h-[58px] flex-col items-center justify-center rounded-xl border-2 border-violet-400/35 bg-white/75 px-1 py-2 shadow-sm transition-all hover:-translate-y-0.5 hover:border-violet-400/65 hover:bg-white active:translate-y-0 dark:bg-slate-950/35 dark:hover:bg-slate-950/55"><span className="font-black text-sm leading-tight text-violet-700 dark:text-violet-300">{WORD_SEARCH_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{WORD_SEARCH_LEVELS[level].wordCount} words</span></button>)}
          </div>
        </section>

        {/* Minesweeper quick launch */}
        <section className={`relative isolate overflow-hidden rounded-2xl border-2 border-emerald-400/60 bg-gradient-to-br from-emerald-100 via-teal-50 to-cyan-100 p-4 shadow-xl shadow-emerald-500/20 ring-1 ring-inset ring-white/70 dark:from-emerald-950/75 dark:via-teal-950/70 dark:to-cyan-950/60 dark:ring-white/10 ${matchesGame("minesweeper") ? "" : "hidden"}`}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-400" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-teal-300/35 blur-2xl dark:bg-teal-400/15" />
          <div aria-hidden="true" className="pointer-events-none absolute right-4 top-3 grid h-20 w-20 rotate-6 grid-cols-3 overflow-hidden rounded-xl border border-emerald-400/15 bg-white/15 opacity-60 dark:bg-white/5">{["1", "💣", "1", "", "2", "1", "🚩", "", "3"].map((cell, index) => <span key={index} className="flex items-center justify-center border border-emerald-400/10 text-xs font-black text-emerald-700/25 dark:text-emerald-200/20">{cell}</span>)}</div>
          <div className="relative z-10 flex items-center justify-between gap-3"><div className="flex items-center gap-2.5"><GameCover game="minesweeper" className="h-10 w-10 shrink-0 rounded-xl object-cover" /><div><span className="block text-xl font-black leading-tight text-slate-900 dark:text-white">Minesweeper</span><span className="mt-1 inline-flex w-fit rounded-full bg-white/65 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-700 shadow-sm dark:bg-slate-950/30 dark:text-emerald-300">Clear the field</span></div></div><FavoriteButton gameId="minesweeper" className="shrink-0" /><button onClick={() => setLocation("/minesweeper")} className="rounded-full bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition-colors hover:bg-emerald-700">All options</button></div>
          <p className="relative z-10 text-[11px] font-medium leading-tight text-foreground/80">Reveal every safe cell — dodge the mines.</p>
          <div className={`relative z-10 mt-2 grid gap-1.5 ${visibleMinesweeperLevels.length <= 2 ? "grid-cols-2" : "grid-cols-4"}`}>
            {visibleMinesweeperLevels.map((level) => <button key={level} onClick={() => launchMinesweeper(level)} className="relative z-10 flex min-h-[58px] flex-col items-center justify-center rounded-xl border-2 border-emerald-400/35 bg-white/75 px-1 py-2 shadow-sm transition-all hover:-translate-y-0.5 hover:border-emerald-400/65 hover:bg-white active:translate-y-0 dark:bg-slate-950/35 dark:hover:bg-slate-950/55"><span className="font-black text-sm leading-tight text-emerald-700 dark:text-emerald-300">{MINESWEEPER_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{MINESWEEPER_LEVELS[level].mines} mines</span></button>)}
          </div>
        </section>

        {/* Slide Puzzle quick launch */}
        <section className={`relative isolate overflow-hidden rounded-2xl border-2 border-sky-400/60 bg-gradient-to-br from-sky-100 via-cyan-50 to-blue-100 p-4 shadow-xl shadow-sky-500/20 ring-1 ring-inset ring-white/70 dark:from-sky-950/75 dark:via-cyan-950/70 dark:to-blue-950/60 dark:ring-white/10 ${matchesGame("slide-puzzle") ? "" : "hidden"}`}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-500 via-cyan-500 to-blue-400" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-cyan-300/35 blur-2xl dark:bg-cyan-400/15" />
          <div aria-hidden="true" className="pointer-events-none absolute right-4 top-3 grid h-20 w-20 rotate-6 grid-cols-3 overflow-hidden rounded-xl border border-sky-400/15 bg-white/15 opacity-60 dark:bg-white/5">{[1, 2, 3, 4, 0, 5, 7, 8, 6].map((tile, index) => <span key={index} className="flex items-center justify-center border border-sky-400/10 text-xs font-black text-sky-700/25 dark:text-sky-200/20">{tile === 0 ? "·" : tile}</span>)}</div>
          <div className="relative z-10 flex items-center justify-between gap-3"><div className="flex items-center gap-2.5"><GameCover game="slide-puzzle" className="h-10 w-10 shrink-0 rounded-xl object-cover" /><div><span className="block text-xl font-black leading-tight text-slate-900 dark:text-white">Slide Puzzle</span><span className="mt-1 inline-flex w-fit rounded-full bg-white/65 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-sky-700 shadow-sm dark:bg-slate-950/30 dark:text-sky-300">Slide to order</span></div></div><FavoriteButton gameId="slide-puzzle" className="shrink-0" /><button onClick={() => setLocation("/slide-puzzle")} className="rounded-full bg-sky-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition-colors hover:bg-sky-700">All options</button></div>
          <p className="relative z-10 text-[11px] font-medium leading-tight text-foreground/80">Slide the tiles back into order.</p>
          <IconSetPreview themeId={themeId} className="mt-1" />
          <div className={`relative z-10 mt-2 grid gap-1.5 ${visibleSlidePuzzleLevels.length <= 2 ? "grid-cols-2" : "grid-cols-4"}`}>
            {visibleSlidePuzzleLevels.map((level) => <button key={level} onClick={() => launchSlidePuzzle(level)} className="relative z-10 flex min-h-[58px] flex-col items-center justify-center rounded-xl border-2 border-sky-400/35 bg-white/75 px-1 py-2 shadow-sm transition-all hover:-translate-y-0.5 hover:border-sky-400/65 hover:bg-white active:translate-y-0 dark:bg-slate-950/35 dark:hover:bg-slate-950/55"><span className="font-black text-sm leading-tight text-sky-700 dark:text-sky-300">{SLIDE_PUZZLE_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{SLIDE_PUZZLE_LEVELS[level].tiles} tiles</span></button>)}
          </div>
        </section>

        {/* 2048 quick launch */}
        <section className={`relative isolate overflow-hidden rounded-2xl border-2 border-orange-400/60 bg-gradient-to-br from-orange-100 via-amber-50 to-yellow-100 p-4 shadow-xl shadow-orange-500/20 ring-1 ring-inset ring-white/70 dark:from-orange-950/75 dark:via-amber-950/70 dark:to-yellow-950/60 dark:ring-white/10 ${matchesGame("game-2048") ? "" : "hidden"}`}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-orange-500 via-amber-500 to-yellow-400" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-amber-300/35 blur-2xl dark:bg-amber-400/15" />
          <div aria-hidden="true" className="pointer-events-none absolute right-4 top-3 grid h-20 w-20 rotate-6 grid-cols-2 gap-1 overflow-hidden rounded-xl border border-orange-400/15 bg-white/15 opacity-60 dark:bg-white/5">{["2", "4", "8", "16", "32", "64", "128", "256", "512"].map((tile, index) => <span key={index} className="flex items-center justify-center border border-orange-400/10 text-[10px] font-black text-orange-700/30 dark:text-orange-200/20">{tile}</span>)}</div>
          <div className="relative z-10 flex items-center justify-between gap-3"><div className="flex items-center gap-2.5"><GameCover game="game-2048" className="h-10 w-10 shrink-0 rounded-xl object-cover" /><div><span className="block text-xl font-black leading-tight text-slate-900 dark:text-white">2048</span><span className="mt-1 inline-flex w-fit rounded-full bg-white/65 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-orange-700 shadow-sm dark:bg-slate-950/30 dark:text-orange-300">Merge &amp; reach</span></div></div><FavoriteButton gameId="game-2048" className="shrink-0" /><button onClick={() => setLocation("/game-2048")} className="rounded-full bg-orange-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition-colors hover:bg-orange-700">All options</button></div>
          <p className="relative z-10 text-[11px] font-medium leading-tight text-foreground/80">Slide tiles to merge matching numbers.</p>
          <div className={`relative z-10 mt-2 grid gap-1.5 ${visibleGame2048Levels.length <= 2 ? "grid-cols-2" : "grid-cols-4"}`}>
            {visibleGame2048Levels.map((level) => <button key={level} onClick={() => launchGame2048(level)} className="relative z-10 flex min-h-[58px] flex-col items-center justify-center rounded-xl border-2 border-orange-400/35 bg-white/75 px-1 py-2 shadow-sm transition-all hover:-translate-y-0.5 hover:border-orange-400/65 hover:bg-white active:translate-y-0 dark:bg-slate-950/35 dark:hover:bg-slate-950/55"><span className="font-black text-sm leading-tight text-orange-700 dark:text-orange-300">{GAME_2048_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{GAME_2048_LEVELS[level].size}×{GAME_2048_LEVELS[level].size} · {GAME_2048_LEVELS[level].targetTile}</span></button>)}
          </div>
        </section>

        {/* Jumble Words quick launch */}
        <section className={`relative isolate overflow-hidden rounded-2xl border-2 border-cyan-400/60 bg-gradient-to-br from-cyan-100 via-sky-50 to-blue-100 p-4 shadow-xl shadow-cyan-500/20 ring-1 ring-inset ring-white/70 dark:from-cyan-950/75 dark:via-sky-950/70 dark:to-blue-950/60 dark:ring-white/10 ${matchesGame("jumble") ? "" : "hidden"}`}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-cyan-500 via-sky-500 to-blue-400" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-sky-300/35 blur-2xl dark:bg-sky-400/15" />
          <div aria-hidden="true" className="pointer-events-none absolute right-4 top-3 grid h-20 w-20 rotate-6 grid-cols-3 overflow-hidden rounded-xl border border-cyan-400/15 bg-white/15 opacity-60 dark:bg-white/5">{["T", "A", "C", "E", "P", "O", "H", "S", "R"].map((letter, index) => <span key={index} className="flex items-center justify-center border border-cyan-400/10 text-[10px] font-black text-cyan-700/30 dark:text-cyan-200/20">{letter}</span>)}</div>
          <div className="relative z-10 flex items-center justify-between gap-3"><div className="flex items-center gap-2.5"><GameCover game="jumble" className="h-10 w-10 shrink-0 rounded-xl object-cover" /><div><span className="block text-xl font-black leading-tight text-slate-900 dark:text-white">Jumble Words</span><span className="mt-1 inline-flex w-fit rounded-full bg-white/65 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-cyan-700 shadow-sm dark:bg-slate-950/30 dark:text-cyan-300">Unscramble &amp; spell</span></div></div><FavoriteButton gameId="jumble" className="shrink-0" /><button onClick={() => setLocation("/jumble")} className="rounded-full bg-cyan-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition-colors hover:bg-cyan-700">All options</button></div>
          <p className="relative z-10 text-[11px] font-medium leading-tight text-foreground/80">Rebuild the hidden word from jumbled letters.</p>
          <div className={`relative z-10 mt-2 grid gap-1.5 ${visibleJumbleLevels.length <= 2 ? "grid-cols-2" : "grid-cols-4"}`}>
            {visibleJumbleLevels.map((level) => <button key={level} onClick={() => launchJumble(level)} className="relative z-10 flex min-h-[58px] flex-col items-center justify-center rounded-xl border-2 border-cyan-400/35 bg-white/75 px-1 py-2 shadow-sm transition-all hover:-translate-y-0.5 hover:border-cyan-400/65 hover:bg-white active:translate-y-0 dark:bg-slate-950/35 dark:hover:bg-slate-950/55"><span className="font-black text-sm leading-tight text-cyan-700 dark:text-cyan-300">{JUMBLE_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{JUMBLE_LEVELS[level].questions} words</span></button>)}
          </div>
        </section>

        {/* Snake quick launch */}
        <section className={`relative isolate overflow-hidden rounded-2xl border-2 border-green-400/60 bg-gradient-to-br from-green-100 via-emerald-50 to-teal-100 p-4 shadow-xl shadow-green-500/20 ring-1 ring-inset ring-white/70 dark:from-green-950/75 dark:via-emerald-950/70 dark:to-teal-950/60 dark:ring-white/10 ${matchesGame("snake") ? "" : "hidden"}`}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-green-500 via-emerald-500 to-teal-400" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-emerald-300/35 blur-2xl dark:bg-emerald-400/15" />
          <div aria-hidden="true" className="pointer-events-none absolute right-4 top-3 grid h-20 w-20 rotate-6 grid-cols-4 overflow-hidden rounded-xl border border-green-400/15 bg-white/15 opacity-60 dark:bg-white/5">{["·", "·", "●", "·", "·", "·", "●", "·", "·", "·", "●", "·", "·", "·", "·", "·"].map((cell, index) => <span key={index} className={`flex items-center justify-center text-[10px] font-black ${cell === "●" ? "text-green-700/40 dark:text-green-200/25" : "text-emerald-700/20 dark:text-emerald-200/15"}`}>{cell}</span>)}</div>
          <div className="relative z-10 flex items-center justify-between gap-3"><div className="flex items-center gap-2.5"><GameCover game="snake" className="h-10 w-10 shrink-0 rounded-xl object-cover" /><div><span className="block text-xl font-black leading-tight text-slate-900 dark:text-white">Snake</span><span className="mt-1 inline-flex w-fit rounded-full bg-white/65 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-green-700 shadow-sm dark:bg-slate-950/30 dark:text-green-300">Eat &amp; grow</span></div></div><FavoriteButton gameId="snake" className="shrink-0" /><button onClick={() => setLocation("/snake")} className="rounded-full bg-green-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition-colors hover:bg-green-700">All options</button></div>
          <p className="relative z-10 text-[11px] font-medium leading-tight text-foreground/80">Guide the snake to the food before you hit a wall.</p>
          <div className={`relative z-10 mt-2 grid gap-1.5 ${visibleSnakeLevels.length <= 2 ? "grid-cols-2" : "grid-cols-4"}`}>
            {visibleSnakeLevels.map((level) => <button key={level} onClick={() => launchSnake(level)} className="relative z-10 flex min-h-[58px] flex-col items-center justify-center rounded-xl border-2 border-green-400/35 bg-white/75 px-1 py-2 shadow-sm transition-all hover:-translate-y-0.5 hover:border-green-400/65 hover:bg-white active:translate-y-0 dark:bg-slate-950/35 dark:hover:bg-slate-950/55"><span className="font-black text-sm leading-tight text-green-700 dark:text-green-300">{SNAKE_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{SNAKE_LEVELS[level].gridSize}×{SNAKE_LEVELS[level].gridSize}</span></button>)}
          </div>
        </section>

        {/* Maze quick launch */}
        <section className={`relative isolate overflow-hidden rounded-2xl border-2 border-teal-400/60 bg-gradient-to-br from-teal-100 via-emerald-50 to-cyan-100 p-4 shadow-xl shadow-teal-500/20 ring-1 ring-inset ring-white/70 dark:from-teal-950/75 dark:via-emerald-950/70 dark:to-cyan-950/60 dark:ring-white/10 ${matchesGame("maze") ? "" : "hidden"}`}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-teal-500 via-emerald-500 to-cyan-400" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-teal-300/35 blur-2xl dark:bg-teal-400/15" />
          <div className="relative z-10 flex items-center justify-between gap-3"><div className="flex items-center gap-2.5"><GameCover game="maze" className="h-10 w-10 shrink-0 rounded-xl object-cover" /><div><span className="block text-xl font-black leading-tight text-slate-900 dark:text-white">Maze</span><span className="mt-1 inline-flex w-fit rounded-full bg-white/65 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-teal-700 shadow-sm dark:bg-slate-950/30 dark:text-teal-300">Find the exit</span></div></div><FavoriteButton gameId="maze" className="shrink-0" /><button onClick={() => setLocation("/maze")} className="rounded-full bg-teal-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition-colors hover:bg-teal-700">All options</button></div>
          <p className="relative z-10 text-[11px] font-medium leading-tight text-foreground/80">Navigate from start to finish through a freshly generated maze.</p>
          <div className={`relative z-10 mt-2 grid gap-1.5 ${visibleMazeLevels.length <= 2 ? "grid-cols-2" : "grid-cols-4"}`}>
            {visibleMazeLevels.map((level) => <button key={level} onClick={() => launchMaze(level)} className="relative z-10 flex min-h-[58px] flex-col items-center justify-center rounded-xl border-2 border-teal-400/35 bg-white/75 px-1 py-2 shadow-sm transition-all hover:-translate-y-0.5 hover:border-teal-400/65 hover:bg-white active:translate-y-0 dark:bg-slate-950/35 dark:hover:bg-slate-950/55"><span className="font-black text-sm leading-tight text-teal-700 dark:text-teal-300">{MAZE_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{MAZE_LEVELS[level].size}×{MAZE_LEVELS[level].size}</span></button>)}
          </div>
        </section>

        {/* Pipe Connect quick launch */}
        <section className={`relative isolate overflow-hidden rounded-2xl border-2 border-sky-400/60 bg-gradient-to-br from-sky-100 via-blue-50 to-indigo-100 p-4 shadow-xl shadow-sky-500/20 ring-1 ring-inset ring-white/70 dark:from-sky-950/75 dark:via-blue-950/70 dark:to-indigo-950/60 dark:ring-white/10 ${matchesGame("pipe-connect") ? "" : "hidden"}`}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-500 via-blue-500 to-indigo-400" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-blue-300/35 blur-2xl dark:bg-blue-400/15" />
          <div className="relative z-10 flex items-center justify-between gap-3"><div className="flex items-center gap-2.5"><GameCover game="pipe-connect" className="h-10 w-10 shrink-0 rounded-xl object-cover" /><div><span className="block text-xl font-black leading-tight text-slate-900 dark:text-white">Pipe Connect</span><span className="mt-1 inline-flex w-fit rounded-full bg-white/65 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-sky-700 shadow-sm dark:bg-slate-950/30 dark:text-sky-300">Rotate &amp; connect</span></div></div><FavoriteButton gameId="pipe-connect" className="shrink-0" /><button onClick={() => setLocation("/pipe-connect")} className="rounded-full bg-sky-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition-colors hover:bg-sky-700">All options</button></div>
          <p className="relative z-10 text-[11px] font-medium leading-tight text-foreground/80">Rotate the pipes until water reaches the outlet.</p>
          <div className={`relative z-10 mt-2 grid gap-1.5 ${visiblePipeConnectLevels.length <= 2 ? "grid-cols-2" : "grid-cols-4"}`}>
            {visiblePipeConnectLevels.map((level) => <button key={level} onClick={() => launchPipeConnect(level)} className="relative z-10 flex min-h-[58px] flex-col items-center justify-center rounded-xl border-2 border-sky-400/35 bg-white/75 px-1 py-2 shadow-sm transition-all hover:-translate-y-0.5 hover:border-sky-400/65 hover:bg-white active:translate-y-0 dark:bg-slate-950/35 dark:hover:bg-slate-950/55"><span className="font-black text-sm leading-tight text-sky-700 dark:text-sky-300">{PIPE_CONNECT_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{PIPE_CONNECT_LEVELS[level].size}×{PIPE_CONNECT_LEVELS[level].size}</span></button>)}
          </div>
        </section>

        {/* Maths Operator quick launch */}
        {/* Ball Roll quick launch */}
        <section className={`relative isolate overflow-hidden rounded-2xl border-2 border-blue-400/60 bg-gradient-to-br from-blue-100 via-sky-50 to-cyan-100 p-4 shadow-xl shadow-blue-500/20 ring-1 ring-inset ring-white/70 dark:from-blue-950/75 dark:via-sky-950/70 dark:to-cyan-950/60 dark:ring-white/10 ${matchesGame("ball-roll") ? "" : "hidden"}`}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-blue-500 via-sky-500 to-cyan-400" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-sky-300/35 blur-2xl dark:bg-sky-400/15" />
          <div className="relative z-10 flex items-center justify-between gap-3"><div className="flex items-center gap-2.5"><GameCover game="ball-roll" className="h-10 w-10 shrink-0 rounded-xl object-cover" /><div><span className="block text-xl font-black leading-tight text-slate-900 dark:text-white">Ball Roll</span><span className="mt-1 inline-flex w-fit rounded-full bg-white/65 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-blue-700 shadow-sm dark:bg-slate-950/30 dark:text-blue-300">Roll to goal</span></div></div><FavoriteButton gameId="ball-roll" className="shrink-0" /><button onClick={() => setLocation("/ball-roll")} className="rounded-full bg-blue-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition-colors hover:bg-blue-700">All options</button></div>
          <p className="relative z-10 text-[11px] font-medium leading-tight text-foreground/80">Roll the ball to the goal without dropping into holes.</p>
          <div className={`relative z-10 mt-2 grid gap-1.5 ${visibleBallRollLevels.length <= 2 ? "grid-cols-2" : "grid-cols-4"}`}>
            {visibleBallRollLevels.map((level) => <button key={level} onClick={() => launchBallRoll(level)} className="relative z-10 flex min-h-[58px] flex-col items-center justify-center rounded-xl border-2 border-blue-400/35 bg-white/75 px-1 py-2 shadow-sm transition-all hover:-translate-y-0.5 hover:border-blue-400/65 hover:bg-white active:translate-y-0 dark:bg-slate-950/35 dark:hover:bg-slate-950/55"><span className="font-black text-sm leading-tight text-blue-700 dark:text-blue-300">{BALL_ROLL_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{BALL_ROLL_LEVELS[level].cols}×{BALL_ROLL_LEVELS[level].rows}</span></button>)}
          </div>
        </section>

        <section className={`relative isolate overflow-hidden rounded-2xl border-2 border-indigo-400/60 bg-gradient-to-br from-indigo-100 via-violet-50 to-purple-100 p-4 shadow-xl shadow-indigo-500/20 ring-1 ring-inset ring-white/70 dark:from-indigo-950/75 dark:via-violet-950/70 dark:to-purple-950/60 dark:ring-white/10 ${matchesGame("maths-operator") ? "" : "hidden"}`}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-indigo-500 via-violet-500 to-purple-400" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-violet-300/35 blur-2xl dark:bg-violet-400/15" />
          <div className="relative z-10 flex items-center justify-between gap-3"><div className="flex items-center gap-2.5"><GameCover game="maths-operator" className="h-10 w-10 shrink-0 rounded-xl object-cover" /><div><span className="block text-xl font-black leading-tight text-slate-900 dark:text-white">Maths Operator</span><span className="mt-1 inline-flex w-fit rounded-full bg-white/65 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-indigo-700 shadow-sm dark:bg-slate-950/30 dark:text-indigo-300">Find the operator</span></div></div><FavoriteButton gameId="maths-operator" className="shrink-0" /><button onClick={() => setLocation("/maths-operator")} className="rounded-full bg-indigo-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition-colors hover:bg-indigo-700">All options</button></div>
          <p className="relative z-10 text-[11px] font-medium leading-tight text-foreground/80">Pick the missing operator to solve each equation.</p>
          <div className={`relative z-10 mt-2 grid gap-1.5 ${visibleMathsOperatorLevels.length <= 2 ? "grid-cols-2" : "grid-cols-4"}`}>
            {visibleMathsOperatorLevels.map((level) => <button key={level} onClick={() => launchMathsOperator(level)} className="relative z-10 flex min-h-[58px] flex-col items-center justify-center rounded-xl border-2 border-indigo-400/35 bg-white/75 px-1 py-2 shadow-sm transition-all hover:-translate-y-0.5 hover:border-indigo-400/65 hover:bg-white active:translate-y-0 dark:bg-slate-950/35 dark:hover:bg-slate-950/55"><span className="font-black text-sm leading-tight text-indigo-700 dark:text-indigo-300">{MATHS_OPERATOR_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{MATHS_OPERATOR_LEVELS[level].questions} Qs</span></button>)}
          </div>
        </section>

        {/* Number Sums quick launch */}
        <section className={`relative isolate overflow-hidden rounded-2xl border-2 border-indigo-400/60 bg-gradient-to-br from-indigo-100 via-violet-50 to-purple-100 p-4 shadow-xl shadow-indigo-500/20 ring-1 ring-inset ring-white/70 dark:from-indigo-950/75 dark:via-violet-950/70 dark:to-purple-950/60 dark:ring-white/10 ${matchesGame("number-sums") ? "" : "hidden"}`}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-indigo-500 via-violet-500 to-purple-400" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-violet-300/35 blur-2xl dark:bg-violet-400/15" />
          <div className="relative z-10 flex items-center justify-between gap-3"><div className="flex items-center gap-2.5"><GameCover game="number-sums" className="h-10 w-10 shrink-0 rounded-xl object-cover" /><div><span className="block text-xl font-black leading-tight text-slate-900 dark:text-white">Number Sums</span><span className="mt-1 inline-flex w-fit rounded-full bg-white/65 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-indigo-700 shadow-sm dark:bg-slate-950/30 dark:text-indigo-300">Hit the target sums</span></div></div><FavoriteButton gameId="number-sums" className="shrink-0" /><button onClick={() => setLocation("/number-sums")} className="rounded-full bg-indigo-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition-colors hover:bg-indigo-700">All options</button></div>
          <p className="relative z-10 text-[11px] font-medium leading-tight text-foreground/80">Select numbers so every row and column hits its target.</p>
          <div className={`relative z-10 mt-2 grid gap-1.5 ${visibleNumberSumsLevels.length <= 2 ? "grid-cols-2" : "grid-cols-4"}`}>
            {visibleNumberSumsLevels.map((level) => <button key={level} onClick={() => launchNumberSums(level)} className="relative z-10 flex min-h-[58px] flex-col items-center justify-center rounded-xl border-2 border-indigo-400/35 bg-white/75 px-1 py-2 shadow-sm transition-all hover:-translate-y-0.5 hover:border-indigo-400/65 hover:bg-white active:translate-y-0 dark:bg-slate-950/35 dark:hover:bg-slate-950/55"><span className="font-black text-sm leading-tight text-indigo-700 dark:text-indigo-300">{NUMBER_SUMS_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{NUMBER_SUMS_LEVELS[level].size}×{NUMBER_SUMS_LEVELS[level].size} grid</span></button>)}
          </div>
        </section>

        {/* Nonogram quick launch */}
        <section className={`relative isolate overflow-hidden rounded-2xl border-2 border-teal-400/60 bg-gradient-to-br from-teal-100 via-cyan-50 to-emerald-100 p-4 shadow-xl shadow-teal-500/20 ring-1 ring-inset ring-white/70 dark:from-teal-950/75 dark:via-cyan-950/70 dark:to-emerald-950/60 dark:ring-white/10 ${matchesGame("nonogram") ? "" : "hidden"}`}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-teal-500 via-cyan-500 to-emerald-400" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-cyan-300/35 blur-2xl dark:bg-cyan-400/15" />
          <div className="relative z-10 flex items-center justify-between gap-3"><div className="flex items-center gap-2.5"><GameCover game="nonogram" className="h-10 w-10 shrink-0 rounded-xl object-cover" /><div><span className="block text-xl font-black leading-tight text-slate-900 dark:text-white">Nonogram</span><span className="mt-1 inline-flex w-fit rounded-full bg-white/65 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-teal-700 shadow-sm dark:bg-slate-950/30 dark:text-teal-300">Match the clues</span></div></div><FavoriteButton gameId="nonogram" className="shrink-0" /><button onClick={() => setLocation("/nonogram")} className="rounded-full bg-teal-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition-colors hover:bg-teal-700">All options</button></div>
          <p className="relative z-10 text-[11px] font-medium leading-tight text-foreground/80">Fill cells until every row and column clue matches.</p>
          <div className={`relative z-10 mt-2 grid gap-1.5 ${visibleNonogramLevels.length <= 2 ? "grid-cols-2" : "grid-cols-4"}`}>
            {visibleNonogramLevels.map((level) => <button key={level} onClick={() => launchNonogram(level)} className="relative z-10 flex min-h-[58px] flex-col items-center justify-center rounded-xl border-2 border-teal-400/35 bg-white/75 px-1 py-2 shadow-sm transition-all hover:-translate-y-0.5 hover:border-teal-400/65 hover:bg-white active:translate-y-0 dark:bg-slate-950/35 dark:hover:bg-slate-950/55"><span className="font-black text-sm leading-tight text-teal-700 dark:text-teal-300">{NONOGRAM_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{NONOGRAM_LEVELS[level].size}×{NONOGRAM_LEVELS[level].size} grid</span></button>)}
          </div>
        </section>

        {/* Find the Number quick launch */}
        <section className={`relative isolate overflow-hidden rounded-2xl border-2 border-purple-400/60 bg-gradient-to-br from-purple-100 via-fuchsia-50 to-pink-100 p-4 shadow-xl shadow-purple-500/20 ring-1 ring-inset ring-white/70 dark:from-purple-950/75 dark:via-fuchsia-950/70 dark:to-pink-950/60 dark:ring-white/10 ${matchesGame("find-number") ? "" : "hidden"}`}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-purple-500 via-fuchsia-500 to-pink-400" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-fuchsia-300/35 blur-2xl dark:bg-fuchsia-400/15" />
          <div className="relative z-10 flex items-center justify-between gap-3"><div className="flex items-center gap-2.5"><GameCover game="find-number" className="h-10 w-10 shrink-0 rounded-xl object-cover" /><div><span className="block text-xl font-black leading-tight text-slate-900 dark:text-white">Find the Number</span><span className="mt-1 inline-flex w-fit rounded-full bg-white/65 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-purple-700 shadow-sm dark:bg-slate-950/30 dark:text-purple-300">Find every number</span></div></div><FavoriteButton gameId="find-number" className="shrink-0" /><button onClick={() => setLocation("/find-number")} className="rounded-full bg-purple-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition-colors hover:bg-purple-700">All options</button></div>
          <p className="relative z-10 text-[11px] font-medium leading-tight text-foreground/80">Tap the numbers in order — 1, 2, 3 and up.</p>
          <div className={`relative z-10 mt-2 grid gap-1.5 ${visibleFindNumberLevels.length <= 2 ? "grid-cols-2" : "grid-cols-4"}`}>
            {visibleFindNumberLevels.map((level) => <button key={level} onClick={() => launchFindNumber(level)} className="relative z-10 flex min-h-[58px] flex-col items-center justify-center rounded-xl border-2 border-purple-400/35 bg-white/75 px-1 py-2 shadow-sm transition-all hover:-translate-y-0.5 hover:border-purple-400/65 hover:bg-white active:translate-y-0 dark:bg-slate-950/35 dark:hover:bg-slate-950/55"><span className="font-black text-sm leading-tight text-purple-700 dark:text-purple-300">{FIND_NUMBER_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{FIND_NUMBER_LEVELS[level].size}×{FIND_NUMBER_LEVELS[level].size} · {FIND_NUMBER_LEVELS[level].count} nums</span></button>)}
          </div>
        </section>

        {/* Solitaire quick launch */}
        <section className={`relative isolate overflow-hidden rounded-2xl border-2 border-rose-400/60 bg-gradient-to-br from-rose-100 via-red-50 to-pink-100 p-4 shadow-xl shadow-rose-500/20 ring-1 ring-inset ring-white/70 dark:from-rose-950/75 dark:via-red-950/70 dark:to-pink-950/60 dark:ring-white/10 ${matchesGame("solitaire") ? "" : "hidden"}`}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-rose-500 via-red-500 to-pink-400" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-red-300/35 blur-2xl dark:bg-red-400/15" />
          <div className="relative z-10 flex items-center justify-between gap-3"><div className="flex items-center gap-2.5"><GameCover game="solitaire" className="h-10 w-10 shrink-0 rounded-xl object-cover" /><div><span className="block text-xl font-black leading-tight text-slate-900 dark:text-white">Solitaire</span><span className="mt-1 inline-flex w-fit rounded-full bg-white/65 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-rose-700 shadow-sm dark:bg-slate-950/30 dark:text-rose-300">Classic Klondike</span></div></div><FavoriteButton gameId="solitaire" className="shrink-0" /><button onClick={() => setLocation("/solitaire")} className="rounded-full bg-rose-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition-colors hover:bg-rose-700">All options</button></div>
          <p className="relative z-10 text-[11px] font-medium leading-tight text-foreground/80">Build all four foundations from Ace to King.</p>
          <div className={`relative z-10 mt-2 grid gap-1.5 ${visibleSolitaireLevels.length <= 2 ? "grid-cols-2" : "grid-cols-4"}`}>
            {visibleSolitaireLevels.map((level) => <button key={level} onClick={() => launchSolitaire(level)} className="relative z-10 flex min-h-[58px] flex-col items-center justify-center rounded-xl border-2 border-rose-400/35 bg-white/75 px-1 py-2 shadow-sm transition-all hover:-translate-y-0.5 hover:border-rose-400/65 hover:bg-white active:translate-y-0 dark:bg-slate-950/35 dark:hover:bg-slate-950/55"><span className="font-black text-sm leading-tight text-rose-700 dark:text-rose-300">{SOLITAIRE_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">Draw {SOLITAIRE_LEVELS[level].drawCount}</span></button>)}
          </div>
        </section>

        {/* Spider Solitaire quick launch */}
        <section className={`relative isolate overflow-hidden rounded-2xl border-2 border-violet-400/60 bg-gradient-to-br from-violet-100 via-purple-50 to-fuchsia-100 p-4 shadow-xl shadow-violet-500/20 ring-1 ring-inset ring-white/70 dark:from-violet-950/75 dark:via-purple-950/70 dark:to-fuchsia-950/60 dark:ring-white/10 ${matchesGame("spider") ? "" : "hidden"}`}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-violet-500 via-purple-500 to-fuchsia-400" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-purple-300/35 blur-2xl dark:bg-purple-400/15" />
          <div className="relative z-10 flex items-center justify-between gap-3"><div className="flex items-center gap-2.5"><GameCover game="spider" className="h-10 w-10 shrink-0 rounded-xl object-cover" /><div><span className="block text-xl font-black leading-tight text-slate-900 dark:text-white">Spider Solitaire</span><span className="mt-1 inline-flex w-fit rounded-full bg-white/65 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-violet-700 shadow-sm dark:bg-slate-950/30 dark:text-violet-300">Two decks, ten columns</span></div></div><FavoriteButton gameId="spider" className="shrink-0" /><button onClick={() => setLocation("/spider")} className="rounded-full bg-violet-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition-colors hover:bg-violet-700">All options</button></div>
          <p className="relative z-10 text-[11px] font-medium leading-tight text-foreground/80">Build same-suit runs and clear all eight foundations.</p>
          <div className={`relative z-10 mt-2 grid gap-1.5 ${visibleSpiderLevels.length <= 2 ? "grid-cols-2" : "grid-cols-4"}`}>
            {visibleSpiderLevels.map((level) => <button key={level} onClick={() => launchSpider(level)} className="relative z-10 flex min-h-[58px] flex-col items-center justify-center rounded-xl border-2 border-violet-400/35 bg-white/75 px-1 py-2 shadow-sm transition-all hover:-translate-y-0.5 hover:border-violet-400/65 hover:bg-white active:translate-y-0 dark:bg-slate-950/35 dark:hover:bg-slate-950/55"><span className="font-black text-sm leading-tight text-violet-700 dark:text-violet-300">{SPIDER_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{SPIDER_LEVELS[level].suitCount} suit{SPIDER_LEVELS[level].suitCount === 1 ? "" : "s"} · {SPIDER_LEVELS[level].stockDeals} deals</span></button>)}
          </div>
        </section>

        {/* FreeCell Solitaire quick launch */}
        <section className={`relative isolate overflow-hidden rounded-2xl border-2 border-blue-400/60 bg-gradient-to-br from-blue-100 via-indigo-50 to-sky-100 p-4 shadow-xl shadow-blue-500/20 ring-1 ring-inset ring-white/70 dark:from-blue-950/75 dark:via-indigo-950/70 dark:to-sky-950/60 dark:ring-white/10 ${matchesGame("freecell") ? "" : "hidden"}`}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-sky-400" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-purple-300/35 blur-2xl dark:bg-purple-400/15" />
          <div className="relative z-10 flex items-center justify-between gap-3"><div className="flex items-center gap-2.5"><GameCover game="freecell" className="h-10 w-10 shrink-0 rounded-xl object-cover" /><div><span className="block text-xl font-black leading-tight text-slate-900 dark:text-white">FreeCell Solitaire</span><span className="mt-1 inline-flex w-fit rounded-full bg-white/65 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-violet-700 shadow-sm dark:bg-slate-950/30 dark:text-violet-300">Eight columns, four foundations</span></div></div><FavoriteButton gameId="freecell" className="shrink-0" /><button onClick={() => setLocation("/freecell")} className="rounded-full bg-blue-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition-colors hover:bg-blue-700">All options</button></div>
          <p className="relative z-10 text-[11px] font-medium leading-tight text-foreground/80">Park cards in free cells and build all four foundations.</p>
          <div className={`relative z-10 mt-2 grid gap-1.5 ${visibleFreecellLevels.length <= 2 ? "grid-cols-2" : "grid-cols-4"}`}>
            {visibleFreecellLevels.map((level) => <button key={level} onClick={() => launchFreecell(level)} className="relative z-10 flex min-h-[58px] flex-col items-center justify-center rounded-xl border-2 border-blue-400/35 bg-white/75 px-1 py-2 shadow-sm transition-all hover:-translate-y-0.5 hover:border-blue-400/65 hover:bg-white active:translate-y-0 dark:bg-slate-950/35 dark:hover:bg-slate-950/55"><span className="font-black text-sm leading-tight text-blue-700 dark:text-blue-300">{FREECELL_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{FREECELL_LEVELS[level].freeCells} free cells</span></button>)}
          </div>
        </section>
        <section className={`relative isolate overflow-hidden rounded-2xl border-2 border-amber-400/60 bg-gradient-to-br from-amber-100 via-yellow-50 to-orange-100 p-4 shadow-xl shadow-amber-500/20 ring-1 ring-inset ring-white/70 dark:from-amber-950/75 dark:via-yellow-950/70 dark:to-orange-950/60 dark:ring-white/10 ${matchesGame("pyramid") ? "" : "hidden"}`}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-sky-400" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-purple-300/35 blur-2xl dark:bg-purple-400/15" />
          <div className="relative z-10 flex items-center justify-between gap-3"><div className="flex items-center gap-2.5"><GameCover game="pyramid" className="h-10 w-10 shrink-0 rounded-xl object-cover" /><div><span className="block text-xl font-black leading-tight text-slate-900 dark:text-white">Pyramid Solitaire</span><span className="mt-1 inline-flex w-fit rounded-full bg-white/65 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-amber-700 shadow-sm dark:bg-slate-950/30 dark:text-amber-300">28 cards, pairs to 13</span></div></div><FavoriteButton gameId="pyramid" className="shrink-0" /><button onClick={() => setLocation("/pyramid")} className="rounded-full bg-amber-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition-colors hover:bg-amber-700">All options</button></div>
          <p className="relative z-10 text-[11px] font-medium leading-tight text-foreground/80">Park cards in free cells and build all four foundations.</p>
          <div className={`relative z-10 mt-2 grid gap-1.5 ${visiblePyramidLevels.length <= 2 ? "grid-cols-2" : "grid-cols-4"}`}>
            {visiblePyramidLevels.map((level) => <button key={level} onClick={() => launchPyramid(level)} className="relative z-10 flex min-h-[58px] flex-col items-center justify-center rounded-xl border-2 border-amber-400/35 bg-white/75 px-1 py-2 shadow-sm transition-all hover:-translate-y-0.5 hover:border-amber-400/65 hover:bg-white active:translate-y-0 dark:bg-slate-950/35 dark:hover:bg-slate-950/55"><span className="font-black text-sm leading-tight text-amber-700 dark:text-amber-300">{PYRAMID_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{PYRAMID_LEVELS[level].maxPasses === -1 ? "Unlimited" : `${PYRAMID_LEVELS[level].maxPasses} passes`}</span></button>)}
          </div>
        </section>
        <section className={`relative isolate overflow-hidden rounded-2xl border-2 border-emerald-400/60 bg-gradient-to-br from-emerald-100 via-yellow-50 to-orange-100 p-4 shadow-xl shadow-emerald-500/20 ring-1 ring-inset ring-white/70 dark:from-emerald-950/75 dark:via-yellow-950/70 dark:to-orange-950/60 dark:ring-white/10 ${matchesGame("tripeaks") ? "" : "hidden"}`}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-sky-400" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-purple-300/35 blur-2xl dark:bg-purple-400/15" />
          <div className="relative z-10 flex items-center justify-between gap-3"><div className="flex items-center gap-2.5"><GameCover game="tripeaks" className="h-10 w-10 shrink-0 rounded-xl object-cover" /><div><span className="block text-xl font-black leading-tight text-slate-900 dark:text-white">Tripeaks Solitaire</span><span className="mt-1 inline-flex w-fit rounded-full bg-white/65 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-700 shadow-sm dark:bg-slate-950/30 dark:text-emerald-300">28 cards, one rank off</span></div></div><FavoriteButton gameId="tripeaks" className="shrink-0" /><button onClick={() => setLocation("/tripeaks")} className="rounded-full bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition-colors hover:bg-emerald-700">All options</button></div>
          <p className="relative z-10 text-[11px] font-medium leading-tight text-foreground/80">Play exposed cards one rank off the waste top.</p>
          <div className={`relative z-10 mt-2 grid gap-1.5 ${visibleTripeaksLevels.length <= 2 ? "grid-cols-2" : "grid-cols-4"}`}>
            {visibleTripeaksLevels.map((level) => <button key={level} onClick={() => launchTripeaks(level)} className="relative z-10 flex min-h-[58px] flex-col items-center justify-center rounded-xl border-2 border-emerald-400/35 bg-white/75 px-1 py-2 shadow-sm transition-all hover:-translate-y-0.5 hover:border-emerald-400/65 hover:bg-white active:translate-y-0 dark:bg-slate-950/35 dark:hover:bg-slate-950/55"><span className="font-black text-sm leading-tight text-emerald-700 dark:text-emerald-300">{TRIPEAKS_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{TRIPEAKS_LEVELS[level].maxPasses === -1 ? "Unlimited" : `${TRIPEAKS_LEVELS[level].maxPasses} passes`}</span></button>)}
          </div>
        </section>

        {/* Crescent Solitaire quick launch */}
        <section className={`relative isolate overflow-hidden rounded-2xl border-2 border-sky-400/60 bg-gradient-to-br from-sky-100 via-blue-50 to-cyan-100 p-4 shadow-xl shadow-sky-500/20 ring-1 ring-inset ring-white/70 dark:from-sky-950/75 dark:via-blue-950/70 dark:to-cyan-950/60 dark:ring-white/10 ${matchesGame("crescent") ? "" : "hidden"}`}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-500 via-blue-500 to-cyan-400" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-sky-300/35 blur-2xl dark:bg-sky-400/15" />
          <div className="relative z-10 flex items-center justify-between gap-3"><div className="flex items-center gap-2.5"><GameCover game="crescent" className="h-10 w-10 shrink-0 rounded-xl object-cover" /><div><span className="block text-xl font-black leading-tight text-slate-900 dark:text-white">Crescent Solitaire</span><span className="mt-1 inline-flex w-fit rounded-full bg-white/65 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-sky-700 shadow-sm dark:bg-slate-950/30 dark:text-sky-300">Eight foundations, two decks</span></div></div><FavoriteButton gameId="crescent" className="shrink-0" /><button onClick={() => setLocation("/crescent")} className="rounded-full bg-sky-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition-colors hover:bg-sky-700">All options</button></div>
          <p className="relative z-10 text-[11px] font-medium leading-tight text-foreground/80">Move top cards to eight foundations or matching piles one rank apart.</p>
          <div className={`relative z-10 mt-2 grid gap-1.5 ${visibleCrescentLevels.length <= 2 ? "grid-cols-2" : "grid-cols-4"}`}>
            {visibleCrescentLevels.map((level) => <button key={level} onClick={() => launchCrescent(level)} className="relative z-10 flex min-h-[58px] flex-col items-center justify-center rounded-xl border-2 border-sky-400/35 bg-white/75 px-1 py-2 shadow-sm transition-all hover:-translate-y-0.5 hover:border-sky-400/65 hover:bg-white active:translate-y-0 dark:bg-slate-950/35 dark:hover:bg-slate-950/55"><span className="font-black text-sm leading-tight text-sky-700 dark:text-sky-300">{CRESCENT_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{`${CRESCENT_LEVELS[level].redeals} redeals`}</span></button>)}
          </div>
        </section>

        {/* Light Connect quick launch */}
        <section className={`relative isolate overflow-hidden rounded-2xl border-2 border-amber-400/60 bg-gradient-to-br from-amber-100 via-yellow-50 to-orange-100 p-4 shadow-xl shadow-amber-500/20 ring-1 ring-inset ring-white/70 dark:from-amber-950/75 dark:via-yellow-950/70 dark:to-orange-950/60 dark:ring-white/10 ${matchesGame("light-connect") ? "" : "hidden"}`}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-amber-500 via-yellow-500 to-orange-400" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-yellow-300/35 blur-2xl dark:bg-yellow-400/15" />
          <div className="relative z-10 flex items-center justify-between gap-3"><div className="flex items-center gap-2.5"><GameCover game="light-connect" className="h-10 w-10 shrink-0 rounded-xl object-cover" /><div><span className="block text-xl font-black leading-tight text-slate-900 dark:text-white">Light Connect</span><span className="mt-1 inline-flex w-fit rounded-full bg-white/65 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-amber-700 shadow-sm dark:bg-slate-950/30 dark:text-amber-300">Wire &amp; light</span></div></div><FavoriteButton gameId="light-connect" className="shrink-0" /><button onClick={() => setLocation("/light-connect")} className="rounded-full bg-amber-500 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition-colors hover:bg-amber-600">All options</button></div>
          <p className="relative z-10 text-[11px] font-medium leading-tight text-foreground/80">Rotate wires until power reaches every bulb.</p>
          <div className={`relative z-10 mt-2 grid gap-1.5 ${visibleLightConnectLevels.length <= 2 ? "grid-cols-2" : "grid-cols-4"}`}>
            {visibleLightConnectLevels.map((level) => <button key={level} onClick={() => launchLightConnect(level)} className="relative z-10 flex min-h-[58px] flex-col items-center justify-center rounded-xl border-2 border-amber-400/35 bg-white/75 px-1 py-2 shadow-sm transition-all hover:-translate-y-0.5 hover:border-amber-400/65 hover:bg-white active:translate-y-0 dark:bg-slate-950/35 dark:hover:bg-slate-950/55"><span className="font-black text-sm leading-tight text-amber-700 dark:text-amber-300">{LIGHT_CONNECT_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{LIGHT_CONNECT_LEVELS[level].size}×{LIGHT_CONNECT_LEVELS[level].size} · {LIGHT_CONNECT_LEVELS[level].lights}💡</span></button>)}
          </div>
        </section>

        {/* Aptitude quick launch */}
        <section className={`relative isolate overflow-hidden rounded-2xl border-2 border-purple-400/60 bg-gradient-to-br from-purple-100 via-violet-50 to-fuchsia-100 p-4 shadow-xl shadow-purple-500/20 ring-1 ring-inset ring-white/70 dark:from-purple-950/75 dark:via-violet-950/70 dark:to-fuchsia-950/60 dark:ring-white/10 ${matchesGame("aptitude") ? "" : "hidden"}`}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-purple-500 via-violet-500 to-fuchsia-400" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-violet-300/35 blur-2xl dark:bg-violet-400/15" />
          <div className="relative z-10 flex items-center justify-between gap-3"><div className="flex items-center gap-2.5"><GameCover game="aptitude" className="h-10 w-10 shrink-0 rounded-xl object-cover" /><div><span className="block text-xl font-black leading-tight text-slate-900 dark:text-white">Aptitude</span><span className="mt-1 inline-flex w-fit rounded-full bg-white/65 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-purple-700 shadow-sm dark:bg-slate-950/30 dark:text-purple-300">Exam-style quiz</span></div></div><FavoriteButton gameId="aptitude" className="shrink-0" /><button onClick={() => setLocation("/aptitude")} className="rounded-full bg-purple-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition-colors hover:bg-purple-700">All options</button></div>
          <p className="relative z-10 text-[11px] font-medium leading-tight text-foreground/80">Mental math, series, analogies &amp; logic — race the clock.</p>
          <div className={`relative z-10 mt-2 grid gap-1.5 ${visibleAptitudeLevels.length <= 2 ? "grid-cols-2" : "grid-cols-4"}`}>
            {visibleAptitudeLevels.map((level) => <button key={level} onClick={() => launchAptitude(level)} className="relative z-10 flex min-h-[58px] flex-col items-center justify-center rounded-xl border-2 border-purple-400/35 bg-white/75 px-1 py-2 shadow-sm transition-all hover:-translate-y-0.5 hover:border-purple-400/65 hover:bg-white active:translate-y-0 dark:bg-slate-950/35 dark:hover:bg-slate-950/55"><span className="font-black text-sm leading-tight text-purple-700 dark:text-purple-300">{APTITUDE_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{APTITUDE_LEVELS[level].questions} Qs</span></button>)}
          </div>
        </section>

        {/* Box Push quick launch */}
        <section className={`relative isolate overflow-hidden rounded-2xl border-2 border-lime-400/60 bg-gradient-to-br from-lime-100 via-emerald-50 to-green-100 p-4 shadow-xl shadow-lime-500/20 ring-1 ring-inset ring-white/70 dark:from-lime-950/75 dark:via-emerald-950/70 dark:to-green-950/60 dark:ring-white/10 ${matchesGame("box-push") ? "" : "hidden"}`}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-lime-500 via-emerald-500 to-green-400" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-emerald-300/35 blur-2xl dark:bg-emerald-400/15" />
          <div className="relative z-10 flex items-center justify-between gap-3"><div className="flex items-center gap-2.5"><GameCover game="box-push" className="h-10 w-10 shrink-0 rounded-xl object-cover" /><div><span className="block text-xl font-black leading-tight text-slate-900 dark:text-white">Box Push</span><span className="mt-1 inline-flex w-fit rounded-full bg-white/65 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-lime-700 shadow-sm dark:bg-slate-950/30 dark:text-lime-300">Warehouse puzzle</span></div></div><FavoriteButton gameId="box-push" className="shrink-0" /><button onClick={() => setLocation("/box-push")} className="rounded-full bg-lime-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition-colors hover:bg-lime-700">All options</button></div>
          <p className="relative z-10 text-[11px] font-medium leading-tight text-foreground/80">Push every crate onto its target — plan each move.</p>
          <div className={`relative z-10 mt-2 grid gap-1.5 ${visibleBoxPushLevels.length <= 2 ? "grid-cols-2" : "grid-cols-4"}`}>
            {visibleBoxPushLevels.map((level) => <button key={level} onClick={() => launchBoxPush(level)} className="relative z-10 flex min-h-[58px] flex-col items-center justify-center rounded-xl border-2 border-lime-400/35 bg-white/75 px-1 py-2 shadow-sm transition-all hover:-translate-y-0.5 hover:border-lime-400/65 hover:bg-white active:translate-y-0 dark:bg-slate-950/35 dark:hover:bg-slate-950/55"><span className="font-black text-sm leading-tight text-lime-700 dark:text-lime-300">{BOX_PUSH_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{BOX_PUSH_LEVELS[level].boxes} boxes</span></button>)}
          </div>
        </section>

        {/* Liquid Tube quick launch */}
        <section className={`relative isolate overflow-hidden rounded-2xl border-2 border-cyan-400/60 bg-gradient-to-br from-cyan-100 via-sky-50 to-blue-100 p-4 shadow-xl shadow-cyan-500/20 ring-1 ring-inset ring-white/70 dark:from-cyan-950/75 dark:via-sky-950/70 dark:to-blue-950/60 dark:ring-white/10 ${matchesGame("liquid-tube") ? "" : "hidden"}`}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-cyan-500 via-sky-500 to-blue-400" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-sky-300/35 blur-2xl dark:bg-sky-400/15" />
          <div className="relative z-10 flex items-center justify-between gap-3"><div className="flex items-center gap-2.5"><GameCover game="liquid-tube" className="h-10 w-10 shrink-0 rounded-xl object-cover" /><div><span className="block text-xl font-black leading-tight text-slate-900 dark:text-white">Liquid Tube</span><span className="mt-1 inline-flex w-fit rounded-full bg-white/65 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-cyan-700 shadow-sm dark:bg-slate-950/30 dark:text-cyan-300">Water-sort puzzle</span></div></div><FavoriteButton gameId="liquid-tube" className="shrink-0" /><button onClick={() => setLocation("/liquid-tube")} className="rounded-full bg-cyan-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition-colors hover:bg-cyan-700">All options</button></div>
          <p className="relative z-10 text-[11px] font-medium leading-tight text-foreground/80">Pour colors between tubes — sort every color into one tube.</p>
          <div className={`relative z-10 mt-2 grid gap-1.5 ${visibleLiquidTubeLevels.length <= 2 ? "grid-cols-2" : "grid-cols-4"}`}>
            {visibleLiquidTubeLevels.map((level) => <button key={level} onClick={() => launchLiquidTube(level)} className="relative z-10 flex min-h-[58px] flex-col items-center justify-center rounded-xl border-2 border-cyan-400/35 bg-white/75 px-1 py-2 shadow-sm transition-all hover:-translate-y-0.5 hover:border-cyan-400/65 hover:bg-white active:translate-y-0 dark:bg-slate-950/35 dark:hover:bg-slate-950/55"><span className="font-black text-sm leading-tight text-cyan-700 dark:text-cyan-300">{LIQUID_TUBE_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{LIQUID_TUBE_LEVELS[level].colors} colors</span></button>)}
          </div>
        </section>

        {/* Ball Sort quick launch */}
        <section className={`relative isolate overflow-hidden rounded-2xl border-2 border-pink-400/60 bg-gradient-to-br from-pink-100 via-rose-50 to-fuchsia-100 p-4 shadow-xl shadow-pink-500/20 ring-1 ring-inset ring-white/70 dark:from-pink-950/75 dark:via-rose-950/70 dark:to-fuchsia-950/60 dark:ring-white/10 ${matchesGame("ball-sort") ? "" : "hidden"}`}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-pink-500 via-rose-500 to-fuchsia-400" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-rose-300/35 blur-2xl dark:bg-rose-400/15" />
          <div className="relative z-10 flex items-center justify-between gap-3"><div className="flex items-center gap-2.5"><GameCover game="ball-sort" className="h-10 w-10 shrink-0 rounded-xl object-cover" /><div><span className="block text-xl font-black leading-tight text-slate-900 dark:text-white">Ball Sort</span><span className="mt-1 inline-flex w-fit rounded-full bg-white/65 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-pink-700 shadow-sm dark:bg-slate-950/30 dark:text-pink-300">Ball-sort puzzle</span></div></div><FavoriteButton gameId="ball-sort" className="shrink-0" /><FavoriteButton gameId="ball-sort" className="shrink-0" /><button onClick={() => setLocation("/ball-sort")} className="rounded-full bg-pink-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition-colors hover:bg-pink-700">All options</button></div>
          <p className="relative z-10 text-[11px] font-medium leading-tight text-foreground/80">Move balls between tubes — sort every color into one tube.</p>
          <div className={`relative z-10 mt-2 grid gap-1.5 ${visibleBallSortLevels.length <= 2 ? "grid-cols-2" : "grid-cols-4"}`}>
            {visibleBallSortLevels.map((level) => <button key={level} onClick={() => launchBallSort(level)} className="relative z-10 flex min-h-[58px] flex-col items-center justify-center rounded-xl border-2 border-pink-400/35 bg-white/75 px-1 py-2 shadow-sm transition-all hover:-translate-y-0.5 hover:border-pink-400/65 hover:bg-white active:translate-y-0 dark:bg-slate-950/35 dark:hover:bg-slate-950/55"><span className="font-black text-sm leading-tight text-pink-700 dark:text-pink-300">{BALL_SORT_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{BALL_SORT_LEVELS[level].colors} colors · {BALL_SORT_LEVELS[level].tubes} tubes</span></button>)}
          </div>
        </section>

        {/* Color Loops quick launch */}
        <section className={`relative isolate overflow-hidden rounded-2xl border-2 border-rose-400/60 bg-gradient-to-br from-rose-100 via-pink-50 to-fuchsia-100 p-4 shadow-xl shadow-rose-500/20 ring-1 ring-inset ring-white/70 dark:from-rose-950/75 dark:via-pink-950/70 dark:to-fuchsia-950/60 dark:ring-white/10 ${matchesGame("color-loops") ? "" : "hidden"}`}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-rose-500 via-pink-500 to-fuchsia-400" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-pink-300/35 blur-2xl dark:bg-pink-400/15" />
          <div className="relative z-10 flex items-center justify-between gap-3"><div className="flex items-center gap-2.5"><GameCover game="color-loops" className="h-10 w-10 shrink-0 rounded-xl object-cover" /><div><span className="block text-xl font-black leading-tight text-slate-900 dark:text-white">Color Loops</span><span className="mt-1 inline-flex w-fit rounded-full bg-white/65 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-rose-700 shadow-sm dark:bg-slate-950/30 dark:text-rose-300">Connect-the-dots puzzle</span></div></div><FavoriteButton gameId="color-loops" className="shrink-0" /><button onClick={() => setLocation("/color-loops")} className="rounded-full bg-rose-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition-colors hover:bg-rose-700">All options</button></div>
          <p className="relative z-10 text-[11px] font-medium leading-tight text-foreground/80">Connect matching dots with paths — fill every cell without crossings.</p>
          <div className={`relative z-10 mt-2 grid gap-1.5 ${visibleColorLoopsLevels.length <= 2 ? "grid-cols-2" : "grid-cols-4"}`}>
            {visibleColorLoopsLevels.map((level) => <button key={level} onClick={() => launchColorLoops(level)} className="relative z-10 flex min-h-[58px] flex-col items-center justify-center rounded-xl border-2 border-rose-400/35 bg-white/75 px-1 py-2 shadow-sm transition-all hover:-translate-y-0.5 hover:border-rose-400/65 hover:bg-white active:translate-y-0 dark:bg-slate-950/35 dark:hover:bg-slate-950/55"><span className="font-black text-sm leading-tight text-rose-700 dark:text-rose-300">{COLOR_LOOPS_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{COLOR_LOOPS_LEVELS[level].size}×{COLOR_LOOPS_LEVELS[level].size} · {COLOR_LOOPS_LEVELS[level].pairs} pairs</span></button>)}
          </div>
        </section>

        {/* Color Balls quick launch */}
        <section className={`relative isolate overflow-hidden rounded-2xl border-2 border-rose-400/60 bg-gradient-to-br from-rose-100 via-orange-50 to-amber-100 p-4 shadow-xl shadow-rose-500/20 ring-1 ring-inset ring-white/70 dark:from-rose-950/75 dark:via-orange-950/70 dark:to-amber-950/60 dark:ring-white/10 ${matchesGame("color-balls") ? "" : "hidden"}`}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-rose-500 via-orange-400 to-amber-400" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-orange-300/35 blur-2xl dark:bg-orange-400/15" />
          <div className="relative z-10 flex items-center justify-between gap-3"><div className="flex items-center gap-2.5"><GameCover game="color-balls" className="h-10 w-10 shrink-0 rounded-xl object-cover" /><div><span className="block text-xl font-black leading-tight text-slate-900 dark:text-white">Color Balls</span><span className="mt-1 inline-flex w-fit rounded-full bg-white/65 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-rose-700 shadow-sm dark:bg-slate-950/30 dark:text-rose-300">Pop groups puzzle</span></div></div><FavoriteButton gameId="color-balls" className="shrink-0" /><button onClick={() => setLocation("/color-balls")} className="rounded-full bg-rose-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition-colors hover:bg-rose-700">All options</button></div>
          <p className="relative z-10 text-[11px] font-medium leading-tight text-foreground/80">Pop matching color groups — balls fall and columns slide together.</p>
          <div className={`relative z-10 mt-2 grid gap-1.5 ${visibleColorBallsLevels.length <= 2 ? "grid-cols-2" : "grid-cols-4"}`}>
            {visibleColorBallsLevels.map((level) => <button key={level} onClick={() => launchColorBalls(level)} className="relative z-10 flex min-h-[58px] flex-col items-center justify-center rounded-xl border-2 border-rose-400/35 bg-white/75 px-1 py-2 shadow-sm transition-all hover:-translate-y-0.5 hover:border-rose-400/65 hover:bg-white active:translate-y-0 dark:bg-slate-950/35 dark:hover:bg-slate-950/55"><span className="font-black text-sm leading-tight text-rose-700 dark:text-rose-300">{COLOR_BALLS_LEVELS_BY_ID[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{COLOR_BALLS_LEVELS_BY_ID[level].cols}×{COLOR_BALLS_LEVELS_BY_ID[level].rows} · {COLOR_BALLS_LEVELS_BY_ID[level].colors} colors</span></button>)}
          </div>
        </section>

        {/* Crossword quick launch */}
        <section className={`relative isolate overflow-hidden rounded-2xl border-2 border-amber-400/60 bg-gradient-to-br from-amber-100 via-orange-50 to-yellow-100 p-4 shadow-xl shadow-amber-500/20 ring-1 ring-inset ring-white/70 dark:from-amber-950/75 dark:via-orange-950/70 dark:to-yellow-950/60 dark:ring-white/10 ${matchesGame("crossword") ? "" : "hidden"}`}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-amber-500 via-orange-500 to-yellow-400" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-orange-300/35 blur-2xl dark:bg-orange-400/15" />
          <div className="relative z-10 flex items-center justify-between gap-3"><div className="flex items-center gap-2.5"><GameCover game="crossword" className="h-10 w-10 shrink-0 rounded-xl object-cover" /><div><span className="block text-xl font-black leading-tight text-slate-900 dark:text-white">Crossword</span><span className="mt-1 inline-flex w-fit rounded-full bg-white/65 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-amber-700 shadow-sm dark:bg-slate-950/30 dark:text-amber-300">Word puzzle</span></div></div><FavoriteButton gameId="crossword" className="shrink-0" /><button onClick={() => setLocation("/crossword")} className="rounded-full bg-amber-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition-colors hover:bg-amber-700">All options</button></div>
          <p className="relative z-10 text-[11px] font-medium leading-tight text-foreground/80">Fill numbered cells from across and down clues — a fresh grid every game, reverse entries on Hard and Expert.</p>
          <div className={`relative z-10 mt-2 grid gap-1.5 ${visibleCrosswordLevels.length <= 2 ? "grid-cols-2" : "grid-cols-4"}`}>
            {visibleCrosswordLevels.map((level) => <button key={level} onClick={() => launchCrossword(level)} className="relative z-10 flex min-h-[58px] flex-col items-center justify-center rounded-xl border-2 border-amber-400/35 bg-white/75 px-1 py-2 shadow-sm transition-all hover:-translate-y-0.5 hover:border-amber-400/65 hover:bg-white active:translate-y-0 dark:bg-slate-950/35 dark:hover:bg-slate-950/55"><span className="font-black text-sm leading-tight text-amber-700 dark:text-amber-300">{CROSSWORD_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{CROSSWORD_LEVELS[level].size}×{CROSSWORD_LEVELS[level].size} · {CROSSWORD_LEVELS[level].targetWords} words</span></button>)}
          </div>
        </section>

        {/* Number Search quick launch */}
        <section className={`relative isolate overflow-hidden rounded-2xl border-2 border-emerald-400/60 bg-gradient-to-br from-emerald-100 via-teal-50 to-cyan-100 p-4 shadow-xl shadow-emerald-500/20 ring-1 ring-inset ring-white/70 dark:from-emerald-950/75 dark:via-teal-950/70 dark:to-cyan-950/60 dark:ring-white/10 ${matchesGame("number-search") ? "" : "hidden"}`}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-400" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-teal-300/35 blur-2xl dark:bg-teal-400/15" />
          <div aria-hidden="true" className="pointer-events-none absolute right-4 top-3 grid h-20 w-20 rotate-6 grid-cols-3 overflow-hidden rounded-xl border border-emerald-400/15 bg-white/15 opacity-60 dark:bg-white/5">{["4", "7", "1", "9", "0", "3", "8", "2", "5"].map((digit, index) => <span key={index} className="flex items-center justify-center border border-emerald-400/10 text-xs font-black text-emerald-700/25 dark:text-emerald-200/20">{digit}</span>)}</div>
          <div className="relative z-10 flex items-center justify-between gap-3"><div className="flex items-center gap-2.5"><GameCover game="number-search" className="h-10 w-10 shrink-0 rounded-xl object-cover" /><div><span className="block text-xl font-black leading-tight text-slate-900 dark:text-white">Number Search</span><span className="mt-1 inline-flex w-fit rounded-full bg-white/65 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-700 shadow-sm dark:bg-slate-950/30 dark:text-emerald-300">Hidden sequences</span></div></div><FavoriteButton gameId="number-search" className="shrink-0" /><button onClick={() => setLocation("/number-search")} className="rounded-full bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition-colors hover:bg-emerald-700">All options</button></div>
          <p className="relative z-10 text-[11px] font-medium leading-tight text-foreground/80">Find hidden number sequences in the 0–9 grid.</p>
          <div className={`relative z-10 mt-2 grid gap-1.5 ${visibleNumberSearchLevels.length <= 2 ? "grid-cols-2" : "grid-cols-4"}`}>
            {visibleNumberSearchLevels.map((level) => <button key={level} onClick={() => launchNumberSearch(level)} className="relative z-10 flex min-h-[58px] flex-col items-center justify-center rounded-xl border-2 border-emerald-400/35 bg-white/75 px-1 py-2 shadow-sm transition-all hover:-translate-y-0.5 hover:border-emerald-400/65 hover:bg-white active:translate-y-0 dark:bg-slate-950/35 dark:hover:bg-slate-950/55"><span className="font-black text-sm leading-tight text-emerald-700 dark:text-emerald-300">{NUMBER_SEARCH_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{NUMBER_SEARCH_LEVELS[level].size}×{NUMBER_SEARCH_LEVELS[level].size} · {NUMBER_SEARCH_LEVELS[level].sequenceCount} sequences</span></button>)}
          </div>
        </section>

        {/* Number Path quick launch */}
        <section className={`relative isolate overflow-hidden rounded-2xl border-2 border-indigo-400/60 bg-gradient-to-br from-indigo-100 via-violet-50 to-fuchsia-100 p-4 shadow-xl shadow-indigo-500/20 ring-1 ring-inset ring-white/70 dark:from-indigo-950/75 dark:via-violet-950/70 dark:to-fuchsia-950/60 dark:ring-white/10 ${matchesGame("number-path") ? "" : "hidden"}`}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-400" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-violet-300/35 blur-2xl dark:bg-violet-400/15" />
          <div aria-hidden="true" className="pointer-events-none absolute right-4 top-3 grid h-20 w-20 rotate-6 grid-cols-3 gap-1 overflow-hidden rounded-xl border border-indigo-400/15 bg-white/15 p-1.5 opacity-60 dark:bg-white/5">{[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => <span key={n} className="flex items-center justify-center rounded-full bg-indigo-500/15 text-xs font-black text-indigo-700/35 dark:text-indigo-200/25">{n}</span>)}</div>
          <div className="relative z-10 flex items-center justify-between gap-3"><div className="flex items-center gap-2.5"><GameCover game="number-path" className="h-10 w-10 shrink-0 rounded-xl object-cover" /><div><span className="block text-xl font-black leading-tight text-slate-900 dark:text-white">Number Path</span><span className="mt-1 inline-flex w-fit rounded-full bg-white/65 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-indigo-700 shadow-sm dark:bg-slate-950/30 dark:text-indigo-300">Number line puzzle</span></div></div><FavoriteButton gameId="number-path" className="shrink-0" /><button onClick={() => setLocation("/number-path")} className="rounded-full bg-indigo-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition-colors hover:bg-indigo-700">All options</button></div>
          <p className="relative z-10 text-[11px] font-medium leading-tight text-foreground/80">Connect 1 to the last number through every cell in one continuous path.</p>
          <div className={`relative z-10 mt-2 grid gap-1.5 ${visibleNumberPathLevels.length <= 2 ? "grid-cols-2" : "grid-cols-4"}`}>
            {visibleNumberPathLevels.map((level) => <button key={level} onClick={() => launchNumberPath(level)} className="relative z-10 flex min-h-[58px] flex-col items-center justify-center rounded-xl border-2 border-indigo-400/35 bg-white/75 px-1 py-2 shadow-sm transition-all hover:-translate-y-0.5 hover:border-indigo-400/65 hover:bg-white active:translate-y-0 dark:bg-slate-950/35 dark:hover:bg-slate-950/55"><span className="font-black text-sm leading-tight text-indigo-700 dark:text-indigo-300">{NUMBER_PATH_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{NUMBER_PATH_LEVELS[level].description}</span></button>)}
          </div>
        </section>

        {/* Color Connect quick launch */}
        <section className={`relative isolate overflow-hidden rounded-2xl border-2 border-purple-400/60 bg-gradient-to-br from-purple-100 via-fuchsia-50 to-violet-100 p-4 shadow-xl shadow-purple-500/20 ring-1 ring-inset ring-white/70 dark:from-purple-950/75 dark:via-fuchsia-950/70 dark:to-violet-950/60 dark:ring-white/10 ${matchesGame("color-connect") ? "" : "hidden"}`}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-purple-500 via-fuchsia-500 to-violet-400" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-fuchsia-300/35 blur-2xl dark:bg-fuchsia-400/15" />
          <div aria-hidden="true" className="pointer-events-none absolute right-4 top-3 grid h-20 w-20 rotate-6 grid-cols-4 gap-1.5 overflow-hidden rounded-xl border border-purple-400/15 bg-white/15 p-2 opacity-60 dark:bg-white/5">{[0, 1, 2, 3, 4, 5, 6, 7].map((n) => <span key={n} className={`rounded-full ${n % 4 === 0 ? "bg-red-500/30" : n % 4 === 1 ? "bg-blue-500/30" : n % 4 === 2 ? "bg-emerald-500/30" : "bg-amber-500/30"}`} />)}</div>
          <div className="relative z-10 flex items-center justify-between gap-3"><div className="flex items-center gap-2.5"><GameCover game="color-connect" className="h-10 w-10 shrink-0 rounded-xl object-cover" /><div><span className="block text-xl font-black leading-tight text-slate-900 dark:text-white">Color Connect</span><span className="mt-1 inline-flex w-fit rounded-full bg-white/65 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-purple-700 shadow-sm dark:bg-slate-950/30 dark:text-purple-300">Free-style connect</span></div></div><FavoriteButton gameId="color-connect" className="shrink-0" /><button onClick={() => setLocation("/color-connect")} className="rounded-full bg-purple-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition-colors hover:bg-purple-700">All options</button></div>
          <p className="relative z-10 text-[11px] font-medium leading-tight text-foreground/80">Connect matching dots along opposite edges with free-style non-crossing lines.</p>
          <div className={`relative z-10 mt-2 grid gap-1.5 ${visibleColorConnectLevels.length <= 2 ? "grid-cols-2" : "grid-cols-4"}`}>
            {visibleColorConnectLevels.map((level) => <button key={level} onClick={() => launchColorConnect(level)} className="relative z-10 flex min-h-[58px] flex-col items-center justify-center rounded-xl border-2 border-purple-400/35 bg-white/75 px-1 py-2 shadow-sm transition-all hover:-translate-y-0.5 hover:border-purple-400/65 hover:bg-white active:translate-y-0 dark:bg-slate-950/35 dark:hover:bg-slate-950/55"><span className="font-black text-sm leading-tight text-purple-700 dark:text-purple-300">{COLOR_CONNECT_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{COLOR_CONNECT_LEVELS[level].description}</span></button>)}
          </div>
        </section>

        {/* Mastermind quick launch */}
        <section className={`relative isolate overflow-hidden rounded-2xl border-2 border-rose-400/60 bg-gradient-to-br from-rose-100 via-pink-50 to-amber-100 p-4 shadow-xl shadow-rose-500/20 ring-1 ring-inset ring-white/70 dark:from-rose-950/75 dark:via-pink-950/70 dark:to-amber-950/60 dark:ring-white/10 ${matchesGame("mastermind") ? "" : "hidden"}`}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-rose-500 via-pink-500 to-amber-400" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-pink-300/35 blur-2xl dark:bg-pink-400/15" />
          <div aria-hidden="true" className="pointer-events-none absolute right-4 top-3 grid h-20 w-20 grid-cols-4 gap-1.5 overflow-hidden rounded-xl border border-rose-400/15 bg-white/15 p-2 opacity-60 dark:bg-white/5">{[0, 1, 2, 3, 4, 5, 6, 7].map((n) => <span key={n} className={`rounded-full ${n % 4 === 0 ? "bg-emerald-500/30" : n % 4 === 1 ? "bg-amber-500/30" : "bg-rose-500/25"}`} />)}</div>
          <div className="relative z-10 flex items-center justify-between gap-3"><div className="flex items-center gap-2.5"><GameCover game="mastermind" className="h-10 w-10 shrink-0 rounded-xl object-cover" /><div><span className="block text-xl font-black leading-tight text-slate-900 dark:text-white">Mastermind</span><span className="mt-1 inline-flex w-fit rounded-full bg-white/65 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-rose-700 shadow-sm dark:bg-slate-950/30 dark:text-rose-300">Code-breaking puzzle</span></div></div><FavoriteButton gameId="mastermind" className="shrink-0" /><button onClick={() => setLocation("/mastermind")} className="rounded-full bg-rose-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition-colors hover:bg-rose-700">All options</button></div>
          <p className="relative z-10 text-[11px] font-medium leading-tight text-foreground/80">Crack the hidden code with exact and misplaced feedback.</p>
          <div className={`relative z-10 mt-2 grid gap-1.5 ${visibleMastermindLevels.length <= 2 ? "grid-cols-2" : "grid-cols-4"}`}>
            {visibleMastermindLevels.map((level) => <button key={level} onClick={() => launchMastermind(level)} className="relative z-10 flex min-h-[58px] flex-col items-center justify-center rounded-xl border-2 border-rose-400/35 bg-white/75 px-1 py-2 shadow-sm transition-all hover:-translate-y-0.5 hover:border-rose-400/65 hover:bg-white active:translate-y-0 dark:bg-slate-950/35 dark:hover:bg-slate-950/55"><span className="font-black text-sm leading-tight text-rose-700 dark:text-rose-300">{MASTERMIND_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{MASTERMIND_LEVELS[level].description}</span></button>)}
          </div>
        </section>

        {/* Typing Rush quick launch */}
        <section className={`relative isolate overflow-hidden rounded-2xl border-2 border-sky-400/60 bg-gradient-to-br from-sky-100 via-cyan-50 to-blue-100 p-4 shadow-xl shadow-sky-500/20 ring-1 ring-inset ring-white/70 dark:from-sky-950/75 dark:via-cyan-950/70 dark:to-blue-950/60 dark:ring-white/10 ${matchesGame("typing-rush") ? "" : "hidden"}`}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-500 via-cyan-500 to-blue-400" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-cyan-300/35 blur-2xl dark:bg-cyan-400/15" />
          <div className="relative z-10 flex items-center justify-between gap-3"><div className="flex items-center gap-2.5"><GameCover game="typing-rush" className="h-10 w-10 shrink-0 rounded-xl object-cover" /><div><span className="block text-xl font-black leading-tight text-slate-900 dark:text-white">Typing Rush</span><span className="mt-1 inline-flex w-fit rounded-full bg-white/65 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-sky-700 shadow-sm dark:bg-slate-950/30 dark:text-sky-300">Timed typing game</span></div></div><FavoriteButton gameId="typing-rush" className="shrink-0" /><button onClick={() => setLocation("/typing-rush")} className="rounded-full bg-sky-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition-colors hover:bg-sky-700">All options</button></div>
          <p className="relative z-10 text-[11px] font-medium leading-tight text-foreground/80">Type words and sentences before the countdown runs out — earn points for speed and accuracy.</p>
          <div className={`relative z-10 mt-2 grid gap-1.5 ${visibleTypingRushLevels.length <= 2 ? "grid-cols-2" : "grid-cols-4"}`}>
            {visibleTypingRushLevels.map((level) => <button key={level} onClick={() => launchTypingRush(level)} className="relative z-10 flex min-h-[58px] flex-col items-center justify-center rounded-xl border-2 border-sky-400/35 bg-white/75 px-1 py-2 shadow-sm transition-all hover:-translate-y-0.5 hover:border-sky-400/65 hover:bg-white active:translate-y-0 dark:bg-slate-950/35 dark:hover:bg-slate-950/55"><span className="font-black text-sm leading-tight text-sky-700 dark:text-sky-300">{TYPING_RUSH_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{TYPING_RUSH_LEVELS[level].description}</span></button>)}
          </div>
        </section>

        {/* Shikaku quick launch */}
        <section className={`relative isolate overflow-hidden rounded-2xl border-2 border-cyan-400/60 bg-gradient-to-br from-cyan-100 via-sky-50 to-blue-100 p-4 shadow-xl shadow-cyan-500/20 ring-1 ring-inset ring-white/70 dark:from-cyan-950/75 dark:via-sky-950/70 dark:to-blue-950/60 dark:ring-white/10 ${matchesGame("shikaku") ? "" : "hidden"}`}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-cyan-500 via-sky-500 to-blue-400" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-cyan-300/35 blur-2xl dark:bg-cyan-400/15" />
          <div className="relative z-10 flex items-center justify-between gap-3"><div className="flex items-center gap-2.5"><GameCover game="shikaku" className="h-10 w-10 shrink-0 rounded-xl object-cover" /><div><span className="block text-xl font-black leading-tight text-slate-900 dark:text-white">Shikaku</span><span className="mt-1 inline-flex w-fit rounded-full bg-white/65 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-cyan-700 shadow-sm dark:bg-slate-950/30 dark:text-cyan-300">Tile the grid</span></div></div><FavoriteButton gameId="shikaku" className="shrink-0" /><button onClick={() => setLocation("/shikaku")} className="rounded-full bg-cyan-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition-colors hover:bg-cyan-700">All options</button></div>
          <p className="relative z-10 text-[11px] font-medium leading-tight text-foreground/80">Split the grid into rectangles that match each numbered clue.</p>
          <div className={`relative z-10 mt-2 grid gap-1.5 ${visibleShikakuLevels.length <= 2 ? "grid-cols-2" : "grid-cols-4"}`}>
            {visibleShikakuLevels.map((level) => <button key={level} onClick={() => launchShikaku(level)} className="relative z-10 flex min-h-[58px] flex-col items-center justify-center rounded-xl border-2 border-cyan-400/35 bg-white/75 px-1 py-2 shadow-sm transition-all hover:-translate-y-0.5 hover:border-cyan-400/65 hover:bg-white active:translate-y-0 dark:bg-slate-950/35 dark:hover:bg-slate-950/55"><span className="font-black text-sm leading-tight text-cyan-700 dark:text-cyan-300">{SHIKAKU_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{SHIKAKU_LEVELS[level].size}×{SHIKAKU_LEVELS[level].size}</span></button>)}
          </div>
        </section>

        {/* Tens quick launch */}
        <section className={`relative isolate overflow-hidden rounded-2xl border-2 border-indigo-400/60 bg-gradient-to-br from-indigo-100 via-violet-50 to-purple-100 p-4 shadow-xl shadow-indigo-500/20 ring-1 ring-inset ring-white/70 dark:from-indigo-950/75 dark:via-violet-950/70 dark:to-purple-950/60 dark:ring-white/10 ${matchesGame("tens") ? "" : "hidden"}`}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-indigo-500 via-violet-500 to-purple-400" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-violet-300/35 blur-2xl dark:bg-violet-400/15" />
          <div className="relative z-10 flex items-center justify-between gap-3"><div className="flex items-center gap-2.5"><GameCover game="tens" className="h-10 w-10 shrink-0 rounded-xl object-cover" /><div><span className="block text-xl font-black leading-tight text-slate-900 dark:text-white">Tens</span><span className="mt-1 inline-flex w-fit rounded-full bg-white/65 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-indigo-700 shadow-sm dark:bg-slate-950/30 dark:text-indigo-300">Make 10 puzzle</span></div></div><FavoriteButton gameId="tens" className="shrink-0" /><button onClick={() => setLocation("/tens")} className="rounded-full bg-indigo-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition-colors hover:bg-indigo-700">All options</button></div>
          <p className="relative z-10 text-[11px] font-medium leading-tight text-foreground/80">Connect adjacent numbers that sum to 10 — tiles fall and columns slide together.</p>
          <div className={`relative z-10 mt-2 grid gap-1.5 ${visibleTensLevels.length <= 2 ? "grid-cols-2" : "grid-cols-4"}`}>
            {visibleTensLevels.map((level) => <button key={level} onClick={() => launchTens(level)} className="relative z-10 flex min-h-[58px] flex-col items-center justify-center rounded-xl border-2 border-indigo-400/35 bg-white/75 px-1 py-2 shadow-sm transition-all hover:-translate-y-0.5 hover:border-indigo-400/65 hover:bg-white active:translate-y-0 dark:bg-slate-950/35 dark:hover:bg-slate-950/55"><span className="font-black text-sm leading-tight text-indigo-700 dark:text-indigo-300">{TENS_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{TENS_LEVELS[level].cols}×{TENS_LEVELS[level].rows} · numbers 1–9</span></button>)}
          </div>
        </section>

        {/* Color Fill quick launch */}
        <section className={`relative isolate overflow-hidden rounded-2xl border-2 border-violet-400/60 bg-gradient-to-br from-violet-100 via-purple-50 to-fuchsia-100 p-4 shadow-xl shadow-violet-500/20 ring-1 ring-inset ring-white/70 dark:from-violet-950/75 dark:via-purple-950/70 dark:to-fuchsia-950/60 dark:ring-white/10 ${matchesGame("color-fill") ? "" : "hidden"}`}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-violet-500 via-purple-500 to-fuchsia-400" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-purple-300/35 blur-2xl dark:bg-purple-400/15" />
          <div className="relative z-10 flex items-center justify-between gap-3"><div className="flex items-center gap-2.5"><GameCover game="color-fill" className="h-10 w-10 shrink-0 rounded-xl object-cover" /><div><span className="block text-xl font-black leading-tight text-slate-900 dark:text-white">Color Fill</span><span className="mt-1 inline-flex w-fit rounded-full bg-white/65 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-violet-700 shadow-sm dark:bg-slate-950/30 dark:text-violet-300">Flood-fill puzzle</span></div></div><FavoriteButton gameId="color-fill" className="shrink-0" /><button onClick={() => setLocation("/color-fill")} className="rounded-full bg-violet-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition-colors hover:bg-violet-700">All options</button></div>
          <p className="relative z-10 text-[11px] font-medium leading-tight text-foreground/80">Grow each numbered color to its exact size — flood the whole grid.</p>
          <div className={`relative z-10 mt-2 grid gap-1.5 ${visibleColorFillLevels.length <= 2 ? "grid-cols-2" : "grid-cols-4"}`}>
            {visibleColorFillLevels.map((level) => <button key={level} onClick={() => launchColorFill(level)} className="relative z-10 flex min-h-[58px] flex-col items-center justify-center rounded-xl border-2 border-violet-400/35 bg-white/75 px-1 py-2 shadow-sm transition-all hover:-translate-y-0.5 hover:border-violet-400/65 hover:bg-white active:translate-y-0 dark:bg-slate-950/35 dark:hover:bg-slate-950/55"><span className="font-black text-sm leading-tight text-violet-700 dark:text-violet-300">{COLOR_FILL_LEVELS_BY_ID[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{COLOR_FILL_LEVELS_BY_ID[level].size}×{COLOR_FILL_LEVELS_BY_ID[level].size} · {COLOR_FILL_LEVELS_BY_ID[level].colors} colors</span></button>)}
          </div>
        </section>

        {/* Ring Sort quick launch */}
        <section className={`relative isolate overflow-hidden rounded-2xl border-2 border-violet-400/60 bg-gradient-to-br from-violet-100 via-purple-50 to-fuchsia-100 p-4 shadow-xl shadow-violet-500/20 ring-1 ring-inset ring-white/70 dark:from-violet-950/75 dark:via-purple-950/70 dark:to-fuchsia-950/60 dark:ring-white/10 ${matchesGame("ring-sort") ? "" : "hidden"}`}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-violet-500 via-purple-500 to-fuchsia-400" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-purple-300/35 blur-2xl dark:bg-purple-400/15" />
          <div className="relative z-10 flex items-center justify-between gap-3"><div className="flex items-center gap-2.5"><GameCover game="ring-sort" className="h-10 w-10 shrink-0 rounded-xl object-cover" /><div><span className="block text-xl font-black leading-tight text-slate-900 dark:text-white">Ring Sort</span><span className="mt-1 inline-flex w-fit rounded-full bg-white/65 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-violet-700 shadow-sm dark:bg-slate-950/30 dark:text-violet-300">Ring-sort puzzle</span></div></div><FavoriteButton gameId="ring-sort" className="shrink-0" /><button onClick={() => setLocation("/ring-sort")} className="rounded-full bg-violet-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition-colors hover:bg-violet-700">All options</button></div>
          <p className="relative z-10 text-[11px] font-medium leading-tight text-foreground/80">Slide top rings between pegs — match colors or use an empty peg.</p>
          <div className={`relative z-10 mt-2 grid gap-1.5 ${visibleRingSortLevels.length <= 2 ? "grid-cols-2" : "grid-cols-4"}`}>
            {visibleRingSortLevels.map((level) => <button key={level} onClick={() => launchRingSort(level)} className="relative z-10 flex min-h-[58px] flex-col items-center justify-center rounded-xl border-2 border-violet-400/35 bg-white/75 px-1 py-2 shadow-sm transition-all hover:-translate-y-0.5 hover:border-violet-400/65 hover:bg-white active:translate-y-0 dark:bg-slate-950/35 dark:hover:bg-slate-950/55"><span className="font-black text-sm leading-tight text-violet-700 dark:text-violet-300">{RING_SORT_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{RING_SORT_LEVELS[level].colors} colors · {RING_SORT_LEVELS[level].pegs} pegs</span></button>)}
          </div>
        </section>

        {/* Bolt Sort quick launch */}
        {BOLT_SORT_VISIBLE && (
        <section className={`relative isolate overflow-hidden rounded-2xl border-2 border-orange-400/60 bg-gradient-to-br from-orange-100 via-amber-50 to-yellow-100 p-4 shadow-xl shadow-orange-500/20 ring-1 ring-inset ring-white/70 dark:from-orange-950/75 dark:via-amber-950/70 dark:to-yellow-950/60 dark:ring-white/10 ${matchesGame("bolt-sort") ? "" : "hidden"}`}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-orange-500 via-amber-500 to-yellow-400" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-amber-300/35 blur-2xl dark:bg-amber-400/15" />
          <div className="relative z-10 flex items-center justify-between gap-3"><div className="flex items-center gap-2.5"><GameCover game="bolt-sort" className="h-10 w-10 shrink-0 rounded-xl object-cover" /><div><span className="block text-xl font-black leading-tight text-slate-900 dark:text-white">Bolt Sort</span><span className="mt-1 inline-flex w-fit rounded-full bg-white/65 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-orange-700 shadow-sm dark:bg-slate-950/30 dark:text-orange-300">Bolt-sort puzzle</span></div></div><FavoriteButton gameId="bolt-sort" className="shrink-0" /><button onClick={() => setLocation("/bolt-sort")} className="rounded-full bg-orange-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition-colors hover:bg-orange-700">All options</button></div>
          <p className="relative z-10 text-[11px] font-medium leading-tight text-foreground/80">Stack bolts and nuts on pegs — match colors or use an empty peg.</p>
          <div className={`relative z-10 mt-2 grid gap-1.5 ${visibleBoltSortLevels.length <= 2 ? "grid-cols-2" : "grid-cols-4"}`}>
            {visibleBoltSortLevels.map((level) => <button key={level} onClick={() => launchBoltSort(level)} className="relative z-10 flex min-h-[58px] flex-col items-center justify-center rounded-xl border-2 border-orange-400/35 bg-white/75 px-1 py-2 shadow-sm transition-all hover:-translate-y-0.5 hover:border-orange-400/65 hover:bg-white active:translate-y-0 dark:bg-slate-950/35 dark:hover:bg-slate-950/55"><span className="font-black text-sm leading-tight text-orange-700 dark:text-orange-300">{BOLT_SORT_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{BOLT_SORT_LEVELS[level].colors} colors · {BOLT_SORT_LEVELS[level].pegs} pegs</span></button>)}
          </div>
        </section>
        )}

        {/* Traffic Jam quick launch */}
        <section className={`relative isolate overflow-hidden rounded-2xl border-2 border-red-400/60 bg-gradient-to-br from-red-100 via-rose-50 to-orange-100 p-4 shadow-xl shadow-red-500/20 ring-1 ring-inset ring-white/70 dark:from-red-950/75 dark:via-rose-950/70 dark:to-orange-950/60 dark:ring-white/10 ${matchesGame("traffic-jam") ? "" : "hidden"}`}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-red-500 via-rose-500 to-orange-400" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-rose-300/35 blur-2xl dark:bg-rose-400/15" />
          <div className="relative z-10 flex items-center justify-between gap-3"><div className="flex items-center gap-2.5"><GameCover game="traffic-jam" className="h-10 w-10 shrink-0 rounded-xl object-cover" /><div><span className="block text-xl font-black leading-tight text-slate-900 dark:text-white">Traffic Jam</span><span className="mt-1 inline-flex w-fit rounded-full bg-white/65 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-red-700 shadow-sm dark:bg-slate-950/30 dark:text-red-300">Traffic-jam puzzle</span></div></div><FavoriteButton gameId="traffic-jam" className="shrink-0" /><button onClick={() => setLocation("/traffic-jam")} className="rounded-full bg-red-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition-colors hover:bg-red-700">All options</button></div>
          <p className="relative z-10 text-[11px] font-medium leading-tight text-foreground/80">Slide cars along their lanes — reach an edge and drive them out.</p>
          <div className={`relative z-10 mt-2 grid gap-1.5 ${visibleTrafficJamLevels.length <= 2 ? "grid-cols-2" : "grid-cols-4"}`}>
            {visibleTrafficJamLevels.map((level) => <button key={level} onClick={() => launchTrafficJam(level)} className="relative z-10 flex min-h-[58px] flex-col items-center justify-center rounded-xl border-2 border-red-400/35 bg-white/75 px-1 py-2 shadow-sm transition-all hover:-translate-y-0.5 hover:border-red-400/65 hover:bg-white active:translate-y-0 dark:bg-slate-950/35 dark:hover:bg-slate-950/55"><span className="font-black text-sm leading-tight text-red-700 dark:text-red-300">{TRAFFIC_JAM_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{TRAFFIC_JAM_LEVELS[level].size}×{TRAFFIC_JAM_LEVELS[level].size} · {TRAFFIC_JAM_LEVELS[level].cars} cars</span></button>)}
          </div>
        </section>

        {/* Parking Lot quick launch */}
        <section className={`relative isolate overflow-hidden rounded-2xl border-2 border-orange-400/60 bg-gradient-to-br from-orange-100 via-amber-50 to-orange-100 p-4 shadow-xl shadow-orange-500/20 ring-1 ring-inset ring-white/70 dark:from-orange-950/75 dark:via-amber-950/70 dark:to-orange-950/60 dark:ring-white/10 ${matchesGame("parking-lot") ? "" : "hidden"}`}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-orange-500 via-amber-500 to-orange-400" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-amber-300/35 blur-2xl dark:bg-amber-400/15" />
          <div className="relative z-10 flex items-center justify-between gap-3"><div className="flex items-center gap-2.5"><GameCover game="parking-lot" className="h-10 w-10 shrink-0 rounded-xl object-cover" /><div><span className="block text-xl font-black leading-tight text-slate-900 dark:text-white">Parking Lot</span><span className="mt-1 inline-flex w-fit rounded-full bg-white/65 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-orange-700 shadow-sm dark:bg-slate-950/30 dark:text-orange-300">Parking-lot puzzle</span></div></div><FavoriteButton gameId="parking-lot" className="shrink-0" /><button onClick={() => setLocation("/parking-lot")} className="rounded-full bg-orange-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition-colors hover:bg-orange-700">All options</button></div>
          <p className="relative z-10 text-[11px] font-medium leading-tight text-foreground/80">Move the blocking vehicles aside and drive your car out through the exit.</p>
          <div className={`relative z-10 mt-2 grid gap-1.5 ${visibleParkingLotLevels.length <= 2 ? "grid-cols-2" : "grid-cols-4"}`}>
            {visibleParkingLotLevels.map((level) => <button key={level} onClick={() => launchParkingLot(level)} className="relative z-10 flex min-h-[58px] flex-col items-center justify-center rounded-xl border-2 border-orange-400/35 bg-white/75 px-1 py-2 shadow-sm transition-all hover:-translate-y-0.5 hover:border-orange-400/65 hover:bg-white active:translate-y-0 dark:bg-slate-950/35 dark:hover:bg-slate-950/55"><span className="font-black text-sm leading-tight text-orange-700 dark:text-orange-300">{PARKING_LOT_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{PARKING_LOT_LEVELS[level].size}×{PARKING_LOT_LEVELS[level].size} · {PARKING_LOT_LEVELS[level].vehicles} vehicles</span></button>)}
          </div>
        </section>

        {/* Animal Escape quick launch */}
        <section className={`relative isolate overflow-hidden rounded-2xl border-2 border-amber-400/60 bg-gradient-to-br from-amber-100 via-orange-50 to-orange-100 p-4 shadow-xl shadow-amber-500/20 ring-1 ring-inset ring-white/70 dark:from-amber-950/75 dark:via-orange-950/70 dark:to-orange-950/60 dark:ring-white/10 ${matchesGame("animal-escape") ? "" : "hidden"}`}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-amber-500 via-orange-500 to-orange-400" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-amber-300/35 blur-2xl dark:bg-amber-400/15" />
          <div className="relative z-10 flex items-center justify-between gap-3"><div className="flex items-center gap-2.5"><GameCover game="animal-escape" className="h-10 w-10 shrink-0 rounded-xl object-cover" /><div><span className="block text-xl font-black leading-tight text-slate-900 dark:text-white">Animal Escape</span><span className="mt-1 inline-flex w-fit rounded-full bg-white/65 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-amber-700 shadow-sm dark:bg-slate-950/30 dark:text-amber-300">Animal-escape puzzle</span></div></div><FavoriteButton gameId="animal-escape" className="shrink-0" /><button onClick={() => setLocation("/animal-escape")} className="rounded-full bg-amber-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition-colors hover:bg-amber-700">All options</button></div>
          <p className="relative z-10 text-[11px] font-medium leading-tight text-foreground/80">Slide each animal along its arrow to clear the pen.</p>
          <div className={`relative z-10 mt-2 grid gap-1.5 ${visibleAnimalEscapeLevels.length <= 2 ? "grid-cols-2" : "grid-cols-4"}`}>
            {visibleAnimalEscapeLevels.map((level) => <button key={level} onClick={() => launchAnimalEscape(level)} className="relative z-10 flex min-h-[58px] flex-col items-center justify-center rounded-xl border-2 border-amber-400/35 bg-white/75 px-1 py-2 shadow-sm transition-all hover:-translate-y-0.5 hover:border-amber-400/65 hover:bg-white active:translate-y-0 dark:bg-slate-950/35 dark:hover:bg-slate-950/55"><span className="font-black text-sm leading-tight text-amber-700 dark:text-amber-300">{ANIMAL_ESCAPE_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{ANIMAL_ESCAPE_LEVELS[level].size}×{ANIMAL_ESCAPE_LEVELS[level].size} · {ANIMAL_ESCAPE_LEVELS[level].animals} animals</span></button>)}
          </div>
        </section>

        {/* Odd Images quick launch */}
        <section className={`relative isolate overflow-hidden rounded-2xl border-2 border-teal-400/60 bg-gradient-to-br from-teal-100 via-cyan-50 to-sky-100 p-4 shadow-xl shadow-teal-500/20 ring-1 ring-inset ring-white/70 dark:from-teal-950/75 dark:via-cyan-950/70 dark:to-sky-950/60 dark:ring-white/10 ${matchesGame("odd-images") ? "" : "hidden"}`}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-teal-500 via-cyan-500 to-sky-400" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-cyan-300/35 blur-2xl dark:bg-cyan-400/15" />
          <div aria-hidden="true" className="pointer-events-none absolute right-4 top-3 grid h-20 w-20 rotate-6 grid-cols-3 overflow-hidden rounded-xl border border-teal-400/15 bg-white/15 opacity-60 dark:bg-white/5">{["same", "same", "odd", "same", "odd", "same", "same", "same", "same"].map((cell, index) => <span key={index} className={`flex items-center justify-center border border-teal-400/10 text-[9px] font-black ${cell === "odd" ? "bg-rose-400/25 text-rose-700/35 dark:text-rose-200/25" : "text-teal-700/25 dark:text-teal-200/20"}`}>{cell === "odd" ? "?" : "✓"}</span>)}</div>
          <div className="relative z-10 flex items-center justify-between gap-3"><div className="flex items-center gap-2.5"><GameCover game="odd-images" className="h-10 w-10 shrink-0 rounded-xl object-cover" /><div><span className="block text-xl font-black leading-tight text-slate-900 dark:text-white">Odd Images</span><span className="mt-1 inline-flex w-fit rounded-full bg-white/65 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-teal-700 shadow-sm dark:bg-slate-950/30 dark:text-teal-300">Spot the difference</span></div></div><FavoriteButton gameId="odd-images" className="shrink-0" /><button onClick={() => setLocation("/odd-images")} className="rounded-full bg-teal-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition-colors hover:bg-teal-700">All options</button></div>
          <p className="relative z-10 text-[11px] font-medium leading-tight text-foreground/80">Find the one image that does not belong.</p>
          <IconSetPreview themeId={themeId} className="mt-1" />
          <div className={`relative z-10 mt-2 grid gap-1.5 ${visibleOddImageLevels.length <= 2 ? "grid-cols-2" : "grid-cols-4"}`}>
            {visibleOddImageLevels.map((level) => <button key={level} onClick={() => launchOddImages(level)} className="relative z-10 flex min-h-[58px] flex-col items-center justify-center rounded-xl border-2 border-teal-400/35 bg-white/75 px-1 py-2 shadow-sm transition-all hover:-translate-y-0.5 hover:border-teal-400/65 hover:bg-white active:translate-y-0 dark:bg-slate-950/35 dark:hover:bg-slate-950/55"><span className="font-black text-sm leading-tight text-teal-700 dark:text-teal-300">{ODD_IMAGE_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{ODD_IMAGE_LEVELS[level].gridSize}×{ODD_IMAGE_LEVELS[level].gridSize} · {ODD_IMAGE_LEVELS[level].questions} Qs</span></button>)}
          </div>
        </section>

        {/* Memory Order quick launch */}
        <section className={`relative isolate overflow-hidden rounded-2xl border-2 border-fuchsia-400/60 bg-gradient-to-br from-fuchsia-100 via-violet-50 to-purple-100 p-4 shadow-xl shadow-fuchsia-500/20 ring-1 ring-inset ring-white/70 dark:from-fuchsia-950/75 dark:via-violet-950/70 dark:to-purple-950/60 dark:ring-white/10 ${matchesGame("memory-order") ? "" : "hidden"}`}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-fuchsia-500 via-violet-500 to-purple-400" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-violet-300/35 blur-2xl dark:bg-violet-400/15" />
          <div aria-hidden="true" className="pointer-events-none absolute right-4 top-3 flex h-20 w-20 rotate-6 items-center justify-center gap-1 overflow-hidden rounded-xl border border-fuchsia-400/15 bg-white/15 p-1.5 opacity-60 dark:bg-white/5">{["1", "2", "3", "4"].map((n, index) => <span key={index} className="flex h-7 w-7 items-center justify-center rounded-md border border-fuchsia-400/10 text-[10px] font-black text-fuchsia-700/35 dark:text-fuchsia-200/25">{n}</span>)}</div>
          <div className="relative z-10 flex items-center justify-between gap-3"><div className="flex items-center gap-2.5"><GameCover game="memory-order" className="h-10 w-10 shrink-0 rounded-xl object-cover" /><div><span className="block text-xl font-black leading-tight text-slate-900 dark:text-white">Memory Order</span><span className="mt-1 inline-flex w-fit rounded-full bg-white/65 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-fuchsia-700 shadow-sm dark:bg-slate-950/30 dark:text-fuchsia-300">Recall the order</span></div></div><FavoriteButton gameId="memory-order" className="shrink-0" /><button onClick={() => setLocation("/memory-order")} className="rounded-full bg-fuchsia-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition-colors hover:bg-fuchsia-700">All options</button></div>
          <p className="relative z-10 text-[11px] font-medium leading-tight text-foreground/80">Watch the images, then tap them back in order.</p>
          <IconSetPreview themeId={themeId} className="mt-1" />
          <div className={`relative z-10 mt-2 grid gap-1.5 ${visibleMemoryOrderLevels.length <= 2 ? "grid-cols-2" : "grid-cols-4"}`}>
            {visibleMemoryOrderLevels.map((level) => <button key={level} onClick={() => launchMemoryOrder(level)} className="relative z-10 flex min-h-[58px] flex-col items-center justify-center rounded-xl border-2 border-fuchsia-400/35 bg-white/75 px-1 py-2 shadow-sm transition-all hover:-translate-y-0.5 hover:border-fuchsia-400/65 hover:bg-white active:translate-y-0 dark:bg-slate-950/35 dark:hover:bg-slate-950/55"><span className="font-black text-sm leading-tight text-fuchsia-700 dark:text-fuchsia-300">{MEMORY_ORDER_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{MEMORY_ORDER_LEVELS[level].sequenceLength} imgs · {MEMORY_ORDER_LEVELS[level].questions} rounds</span></button>)}
          </div>
        </section>

        {/* Mahjong Solitaire quick launch */}
        <section className={`relative isolate overflow-hidden rounded-2xl border-2 border-emerald-400/60 bg-gradient-to-br from-emerald-100 via-teal-50 to-green-100 p-4 shadow-xl shadow-emerald-500/20 ring-1 ring-inset ring-white/70 dark:from-emerald-950/75 dark:via-teal-950/70 dark:to-green-950/60 dark:ring-white/10 ${matchesGame("mahjong") ? "" : "hidden"}`}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-500 via-teal-500 to-green-400" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-teal-300/35 blur-2xl dark:bg-teal-400/15" />
          <div aria-hidden="true" className="pointer-events-none absolute right-4 top-3 grid h-20 w-20 rotate-6 grid-cols-3 gap-1 overflow-hidden rounded-xl border border-emerald-400/15 bg-white/15 p-1.5 opacity-60 dark:bg-white/5">{["一", "二", "三", "四", "五", "六", "七", "八", "九"].map((glyph, index) => <span key={index} className="flex items-center justify-center rounded-md border border-emerald-400/10 text-[10px] font-black text-emerald-700/35 dark:text-emerald-200/25">{glyph}</span>)}</div>
          <div className="relative z-10 flex items-center justify-between gap-3"><div className="flex items-center gap-2.5"><GameCover game="mahjong" className="h-10 w-10 shrink-0 rounded-xl object-cover" /><div><span className="block text-xl font-black leading-tight text-slate-900 dark:text-white">Mahjong Solitaire</span><span className="mt-1 inline-flex w-fit rounded-full bg-white/65 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-700 shadow-sm dark:bg-slate-950/30 dark:text-emerald-300">Match the tiles</span></div></div><FavoriteButton gameId="mahjong" className="shrink-0" /><button onClick={() => setLocation("/mahjong")} className="rounded-full bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition-colors hover:bg-emerald-700">All options</button></div>
          <p className="relative z-10 text-[11px] font-medium leading-tight text-foreground/80">Match identical free tiles to clear the board.</p>
          <div className={`relative z-10 mt-2 grid gap-1.5 ${visibleMahjongLevels.length <= 2 ? "grid-cols-2" : "grid-cols-4"}`}>
            {visibleMahjongLevels.map((level) => <button key={level} onClick={() => launchMahjong(level)} className="relative z-10 flex min-h-[58px] flex-col items-center justify-center rounded-xl border-2 border-emerald-400/35 bg-white/75 px-1 py-2 shadow-sm transition-all hover:-translate-y-0.5 hover:border-emerald-400/65 hover:bg-white active:translate-y-0 dark:bg-slate-950/35 dark:hover:bg-slate-950/55"><span className="font-black text-sm leading-tight text-emerald-700 dark:text-emerald-300">{MAHJONG_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{MAHJONG_LEVELS[level].pairCount} pairs</span></button>)}
          </div>
        </section>

        {/* Rubik's Cube quick launch */}
        {RUBIKS_VISIBLE && (
        <section className={`relative isolate overflow-hidden rounded-2xl border-2 border-rose-400/60 bg-gradient-to-br from-rose-100 via-red-50 to-orange-100 p-4 shadow-xl shadow-rose-500/20 ring-1 ring-inset ring-white/70 dark:from-rose-950/75 dark:via-red-950/70 dark:to-orange-950/60 dark:ring-white/10 ${matchesGame("rubiks") ? "" : "hidden"}`}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-rose-500 via-red-500 to-orange-400" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-red-300/35 blur-2xl dark:bg-red-400/15" />
          <div aria-hidden="true" className="pointer-events-none absolute right-4 top-3 grid h-20 w-20 rotate-6 grid-cols-2 gap-1 overflow-hidden rounded-xl border border-rose-400/15 bg-white/15 opacity-60 dark:bg-white/5">{["⬜", "🟧", "🟩", "🟦", "⬜", "🟥", "🟨", "🟩", "⬜"].map((sticker, index) => <span key={index} className="flex items-center justify-center rounded-sm border border-rose-400/10 text-xs">{sticker}</span>)}</div>
          <div className="relative z-10 flex items-center justify-between gap-3"><div className="flex items-center gap-2.5"><GameCover game="rubiks" className="h-10 w-10 shrink-0 rounded-xl object-cover" /><div><span className="block text-xl font-black leading-tight text-slate-900 dark:text-white">Rubik's Cube</span><span className="mt-1 inline-flex w-fit rounded-full bg-white/65 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-rose-700 shadow-sm dark:bg-slate-950/30 dark:text-rose-300">Twist &amp; solve</span></div></div><FavoriteButton gameId="rubiks" className="shrink-0" /><button onClick={() => setLocation("/rubiks")} className="rounded-full bg-rose-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition-colors hover:bg-rose-700">All options</button></div>
          <p className="relative z-10 text-[11px] font-medium leading-tight text-foreground/80">Twist the layers until every face is one colour.</p>
          <div className="relative z-10 mt-2 grid grid-cols-4 gap-1.5">
            {RUBIKS_LEVELS.map((level) => <button key={level.puzzle} onClick={() => setLocation(`/rubiks?puzzle=${level.puzzle}`)} className="relative z-10 flex min-h-[58px] flex-col items-center justify-center rounded-xl border-2 border-rose-400/35 bg-white/75 px-1 py-2 shadow-sm transition-all hover:-translate-y-0.5 hover:border-rose-400/65 hover:bg-white active:translate-y-0 dark:bg-slate-950/35 dark:hover:bg-slate-950/55"><span className="font-black text-sm leading-tight text-rose-700 dark:text-rose-300">{level.label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{level.name} · {level.puzzle === "pyraminx" ? "Pyramid" : level.puzzle}</span></button>)}
          </div>
        </section>
        )}

        {/* Quiz quick launches — one card per subject */}
        {(Object.keys(QUIZ_SUBJECTS) as QuizSubject[]).map((id) => {
          const subject = QUIZ_SUBJECTS[id];
          const levels = visibleQuizLevelsFor(id);
          return (
            <section key={id} className={`relative isolate overflow-hidden rounded-2xl border-2 bg-gradient-to-br ${subject.gradient} ${subject.gradientDark} p-4 shadow-xl ring-1 ring-inset ring-white/70 dark:ring-white/10 ${matchesGame(quizGameId(id)) ? "" : "hidden"}`}>
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1" style={{ backgroundColor: subject.theme.hex }} />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full blur-2xl dark:blur-3xl" style={{ backgroundColor: `${subject.theme.hex}59` }} />
              <div aria-hidden="true" className="pointer-events-none absolute right-4 top-3 grid h-20 w-20 rotate-6 grid-cols-2 gap-1 overflow-hidden rounded-xl border bg-white/15 p-1.5 opacity-60 dark:bg-white/5" style={{ borderColor: `${subject.theme.hex}26` }}>{["A", "B", "C", "D", "E", "F", "G", "H"].map((letter) => <span key={letter} className="flex items-center justify-center rounded-md border text-xs font-black" style={{ borderColor: `${subject.theme.hex}1a`, color: `${subject.theme.hex}40` }}>{letter}</span>)}</div>
              <div className="relative z-10 flex items-center justify-between gap-3"><div className="flex items-center gap-2.5"><GameCover game={quizGameId(id)} className="h-10 w-10 shrink-0 rounded-xl object-cover" /><div><span className="block text-xl font-black leading-tight text-slate-900 dark:text-white">{subject.shortName} Quiz</span><span className="mt-1 inline-flex w-fit rounded-full bg-white/65 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] shadow-sm dark:bg-slate-950/30" style={{ color: subject.theme.hex }}>{subject.tagline}</span></div></div><FavoriteButton gameId={quizGameId(id)} className="shrink-0" /><button onClick={() => setLocation(`/quiz/${id}`)} className={`rounded-full px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition-colors ${subject.theme.btn}`}>All options</button></div>
              <p className="relative z-10 text-[11px] font-medium leading-tight text-foreground/80">Timed multiple-choice questions across four levels.</p>
              <div className={`relative z-10 mt-2 grid gap-1.5 ${levels.length <= 2 ? "grid-cols-2" : "grid-cols-4"}`}>
                {levels.map((level) => <button key={level} onClick={() => launchQuiz(id, level)} className={`relative z-10 flex min-h-[58px] flex-col items-center justify-center rounded-xl border-2 bg-white/75 px-1 py-2 shadow-sm transition-all hover:-translate-y-0.5 hover:bg-white active:translate-y-0 dark:bg-slate-950/35 dark:hover:bg-slate-950/55 ${subject.theme.border} ${subject.theme.hover}`}><span className={`font-black text-sm leading-tight ${subject.theme.strong}`}>{subject.levels[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{subject.levels[level].detail.replace("questions", "quiz")}</span></button>)}
              </div>
            </section>
          );
        })}
        {extraPortalGames.length > 0 && <PortalGameEntries view="box" games={extraPortalGames} onOpen={(href) => setLocation(href)} />}
        </>
        ) : (
          <>
            <PortalFavoriteGames view={gameView} games={PORTAL_GAMES} onOpen={(href) => setLocation(href)} />
            <PortalGameEntries view={gameView} games={filteredGames} onOpen={(href) => setLocation(href)} />
          </>
        )}

        {/* Daily Challenges */}
        <Collapsible
          open={dailyChallengesOpen}
          onOpenChange={setDailyChallengesOpen}
          className="rounded-2xl border-2 border-orange-200/70 bg-card p-4 dark:border-orange-800/30"
        >
          <CollapsibleTrigger asChild>
            <button
              type="button"
              aria-expanded={dailyChallengesOpen}
              className="flex w-full items-center gap-2 text-left"
            >
              <Flame className="h-4 w-4 shrink-0 text-orange-500" />
              <span className="font-bold text-sm">Daily Challenges</span>
              <span className="ml-auto text-xs text-muted-foreground">
                Refreshes at 00:00 UTC
              </span>
              <ChevronDown
                aria-hidden="true"
                className={`h-4 w-4 shrink-0 text-orange-400 transition-transform duration-200 ${
                  dailyChallengesOpen ? "rotate-180" : ""
                }`}
              />
              <span className="sr-only">
                {dailyChallengesOpen ? "Collapse" : "Expand"} daily challenges
              </span>
            </button>
          </CollapsibleTrigger>
          <CollapsibleContent className="space-y-2 pt-3">
            <DailyChallengeLinks compact onOpen={setLocation} />
          </CollapsibleContent>
        </Collapsible>

        {/* Level banner (mobile) */}
        {profile &&
          (() => {
            const xp = profile.xp ?? 0;
            const level = getLevelFromXp(xp);
            return (
              <button
                onClick={() => setLocation("/profile")}
                className="w-full text-left rounded-2xl px-4 py-3 flex items-center gap-3 transition-all hover:opacity-90 active:scale-[0.99] bg-card"
                style={{
                  border: `1.5px solid ${level.ring}55`,
                }}
              >
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center font-black text-xs shrink-0"
                  style={{
                    backgroundColor: level.color,
                    color: level.textColor,
                    boxShadow: `0 0 0 2.5px ${level.ring}`,
                  }}
                >
                  {level.index + 1}
                </div>
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-sm font-black"
                      style={{ color: level.color }}
                    >
                      {level.name}
                    </span>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {xp.toLocaleString()} XP
                    </span>
                  </div>
                  {level.nextTier && (
                    <div
                      className="h-1 rounded-full overflow-hidden"
                      style={{ backgroundColor: `${level.color}22` }}
                    >
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${level.progress}%`,
                          backgroundColor: level.color,
                        }}
                      />
                    </div>
                  )}
                </div>
              </button>
            );
          })()}
      </div>

      {/* ═══════════════════════════════════════════════════════════
          DESKTOP LAYOUT — full cards with embedded quick-start
          ═══════════════════════════════════════════════════════════ */}
      <div className="hidden md:block space-y-10">
        {/* Title */}
        <div className="text-center space-y-2 pt-4 bg-card rounded-2xl px-6 py-5 border border-border">
          <h1 className="text-4xl font-serif font-bold tracking-tight">
            Play Brain Games . Online
          </h1>
          <p className="text-muted-foreground text-lg">
            Choose your game and play
          </p>
          {!profileId && isReady && (
            <p className="text-sm text-muted-foreground">
              <button
                className="underline underline-offset-2 hover:text-foreground transition-colors"
                onClick={() => setLocation("/sign-in")}
              >
                Sign in
              </button>{" "}
              to sync progress across devices
            </p>
          )}
        </div>

        {/* Level banner */}
        {profile &&
          (() => {
            const xp = profile.xp ?? 0;
            const level = getLevelFromXp(xp);
            return (
              <button
                onClick={() => setLocation("/profile")}
                className="w-full text-left rounded-2xl px-4 py-3 flex items-center gap-4 transition-all hover:opacity-90 active:scale-[0.99] bg-card"
                style={{ border: `1.5px solid ${level.ring}55` }}
              >
                <div
                  className="w-9 h-9 rounded-full flex items-center justify-center font-black text-sm shrink-0"
                  style={{
                    backgroundColor: level.color,
                    color: level.textColor,
                    boxShadow: `0 0 0 2.5px ${level.ring}`,
                  }}
                >
                  {level.index + 1}
                </div>
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-sm font-black"
                      style={{ color: level.color }}
                    >
                      {level.name}
                    </span>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {xp.toLocaleString()} XP
                    </span>
                  </div>
                  {level.nextTier ? (
                    <>
                      <div
                        className="h-1.5 rounded-full overflow-hidden"
                        style={{ backgroundColor: `${level.color}22` }}
                      >
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${level.progress}%`,
                            backgroundColor: level.color,
                          }}
                        />
                      </div>
                      <p className="text-[10px] text-muted-foreground">
                        {(level.nextTier.minXp - xp).toLocaleString()} XP to{" "}
                        <span
                          style={{
                            color: level.nextTier.color,
                            fontWeight: 700,
                          }}
                        >
                          {level.nextTier.name}
                        </span>
                      </p>
                    </>
                  ) : (
                    <p
                      className="text-xs font-semibold"
                      style={{ color: level.color }}
                    >
                      🏆 Max Rank
                    </p>
                  )}
                </div>
              </button>
            );
          })()}

        {/* Game cards */}
        <div className="bg-card rounded-2xl border border-border p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              Available Games
            </p>
            <GameViewToolbar view={gameView} onViewChange={setGameView} search={gameSearch} onSearchChange={setGameSearch} />
          </div>
          {gameView === "box" ? (
          <div className="space-y-6">
          <PortalFavoriteGames view="box" games={PORTAL_GAMES} onOpen={(href) => setLocation(href)} />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Sudoku Card */}
            <div className={`group relative isolate overflow-hidden rounded-2xl border-2 border-primary/55 bg-gradient-to-br from-cyan-100 via-sky-50 to-indigo-100 shadow-xl shadow-primary/20 ring-1 ring-inset ring-white/70 dark:from-cyan-950/80 dark:via-sky-950/75 dark:to-indigo-950/80 dark:ring-white/10 ${matchesGame("sudoku") ? "" : "hidden"}`}>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-cyan-400 via-primary to-indigo-500"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-10 -left-8 h-28 w-28 rounded-full bg-cyan-300/35 blur-2xl dark:bg-cyan-400/15"
              />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-2 -top-3 grid h-32 w-32 rotate-6 grid-cols-3 overflow-hidden rounded-2xl border-2 border-primary/15 bg-white/20 opacity-60 dark:bg-white/5"
            >
              {[5, 2, 8, 1, 7, 3, 9, 4, 6].map((digit, index) => (
                <span
                  key={index}
                  className="flex items-center justify-center border border-primary/10 text-lg font-black text-primary/20"
                >
                  {digit}
                </span>
              ))}
            </div>
              <button
                onClick={() => setLocation("/sudoku")}
                className="relative z-10 w-full text-left p-6 space-y-4 transition-all duration-200 hover:bg-white/20 dark:hover:bg-slate-950/20"
              >
                <div className="flex items-center gap-3">
                  <GameCover game="sudoku" className="h-14 w-14 shrink-0 rounded-xl object-cover" />
                  <div>
                    <h2 className="text-xl font-bold font-serif">Sudoku</h2>
                    <p className="text-xs text-muted-foreground">
                      Numbers · letters · image icons
                    </p>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Fill the grid so every row, column, and box contains each
                  symbol exactly once.
                </p>
                <div className="flex gap-1">
                  <span className="mr-1 inline-flex h-[22px] w-[22px] items-center justify-center rounded bg-primary/10 text-xs font-black text-primary">1</span>
                  <span className="inline-flex h-[22px] w-[22px] items-center justify-center rounded bg-primary/10 text-xs font-black text-primary">A</span>
                  {[1, 2, 3, 4].map((n) => (
                    <div
                      key={n}
                      className="opacity-80 group-hover:opacity-100 transition-opacity"
                    >
                      <ThemeIcon themeId={themeId} value={n} size={22} />
                    </div>
                  ))}
                  <span className="text-muted-foreground/60 text-xs self-end pb-0.5">
                    …
                  </span>
                </div>
              </button>

              {activeGame &&
                (() => {
                  const gs = activeGame.puzzle?.gridSize;
                  const validForMode =
                    gameMode === "children"
                      ? [3, 4, 6].includes(gs!)
                      : gameMode === "adult"
                        ? [9, 16].includes(gs!)
                        : true;
                  return validForMode ? (
                    <button
                      onClick={() =>
                        setLocation(
                          sudokuGamePath(
                            activeGame.puzzle?.gridSize ?? 9,
                            activeGame.puzzle?.difficulty ?? "easy",
                            activeGame.id,
                          ),
                        )
                      }
                      className="mx-6 mb-3 flex items-center gap-2 rounded-lg bg-primary/10 border border-primary/25 px-3 py-2 text-left hover:bg-primary/20 transition-colors w-[calc(100%-3rem)]"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-primary shrink-0" />
                      <span className="text-xs font-semibold text-primary">
                        Resume in progress
                      </span>
                      {activeGame.puzzle && (
                        <span className="text-[10px] text-muted-foreground capitalize ml-auto">
                          {activeGame.puzzle.gridSize}×
                          {activeGame.puzzle.gridSize} ·{" "}
                          {activeGame.puzzle.difficulty}
                        </span>
                      )}
                    </button>
                  ) : null;
                })()}

              <div className="px-6 pb-2">
                <p className="text-[10px] text-muted-foreground mb-2">
                  Tap a size to jump right in
                </p>
                <div
                  className={`grid gap-1.5 ${visibleSudokuSizes.length === 2 ? "grid-cols-2" : "grid-cols-3"}`}
                >
                  {visibleSudokuSizes.map((opt) => (
                    <button
                      key={opt.size}
                      onClick={() => handleQuickStart(opt.size)}
                      disabled={loadingSize !== null}
                      className="flex flex-col items-center justify-center rounded-lg border border-primary/20 bg-primary/5 hover:bg-primary/15 hover:border-primary/40 transition-all py-2 px-1 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed min-h-[52px]"
                    >
                      {loadingSize === opt.size ? (
                        <Loader2 className="w-4 h-4 text-primary animate-spin" />
                      ) : (
                        <>
                          <span className="font-bold text-xs leading-none text-primary">
                            {opt.label}
                          </span>
                          <span className="text-[10px] text-muted-foreground mt-0.5 leading-none">
                            {opt.sublabel}
                          </span>
                        </>
                      )}
                    </button>
                  ))}
                </div>
              </div>
              <div className="px-6 pb-5 pt-1">
                <button
                  onClick={() => setLocation("/sudoku")}
                  className="text-[10px] text-primary/70 hover:text-primary underline underline-offset-2 transition-colors"
                >
                  More options (difficulty, play style) →
                </button>
              </div>
              <FavoriteButton gameId="sudoku" className="absolute right-8 top-3 z-20" />
              <div
                className="absolute top-3 right-3 w-2 h-2 rounded-full bg-green-400"
                title="Available"
              />
            </div>

            {/* Memory Match Card */}
            {(() => {
              return (
                <div className={`group relative isolate overflow-hidden rounded-2xl border-2 border-violet-400/60 bg-gradient-to-br from-fuchsia-100 via-violet-50 to-amber-100 shadow-xl shadow-violet-500/20 ring-1 ring-inset ring-white/70 dark:from-fuchsia-950/75 dark:via-violet-950/80 dark:to-amber-950/60 dark:ring-white/10 ${matchesGame("memory") ? "" : "hidden"}`}>
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-violet-500 via-fuchsia-500 to-amber-400"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-fuchsia-300/35 blur-2xl dark:bg-fuchsia-400/15"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute right-5 top-3 h-28 w-20 rotate-12 rounded-xl border-2 border-violet-300/20 bg-violet-100/30 opacity-50 shadow-sm dark:border-violet-300/10 dark:bg-violet-300/5"
                  >
                    <div className="flex h-full items-center justify-center text-4xl font-black text-violet-700/15 dark:text-violet-200/10">
                      ?
                    </div>
                  </div>
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute right-14 top-6 h-28 w-20 -rotate-6 rounded-xl border-2 border-violet-300/25 bg-violet-50/45 opacity-55 shadow-sm dark:border-violet-300/10 dark:bg-violet-200/5"
                  >
                    <div className="flex h-full items-center justify-center">
                      <Copy className="h-10 w-10 text-violet-700/25 dark:text-violet-200/15" />
                    </div>
                  </div>
                  <button
                    onClick={() => setLocation("/memory/")}
                    className="relative z-10 w-full text-left p-6 space-y-4 transition-all duration-200 hover:bg-white/20 dark:hover:bg-slate-950/20"
                  >
                    <div className="flex items-center gap-3">
                      <GameCover game="memory" className="h-14 w-14 shrink-0 rounded-xl object-cover" />
                      <div>
                        <h2 className="text-xl font-bold font-serif">
                          Memory Match
                        </h2>
                        <p className="text-xs text-muted-foreground">
                          Card matching game
                        </p>
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      Flip cards to find matching pairs. Beat the clock and
                      minimise your flips to maximise your score.
                    </p>
                    <IconSetPreview themeId={themeId} />
                  </button>
                  {memorySession &&
                    (() => {
                      const gs = memorySession.gridSize;
                      const validForMode =
                        gameMode === "children"
                          ? [2, 4].includes(gs)
                          : gameMode === "adult"
                            ? [6, 8].includes(gs)
                            : true;
                      if (!validForMode) return null;
                      const matched = memorySession.cards.filter(
                        (c) => c.matched,
                      ).length;
                      const total = memorySession.cards.length / 2;
                      const sizeLabel =
                        gs === 2
                          ? "2×4"
                          : gs === 4
                            ? "4×4"
                            : gs === 6
                              ? "8×4"
                              : "8×8";
                      return (
                        <button
                          onClick={() => setLocation("/memory/?resume=1")}
                          className="mx-6 mb-3 flex items-center gap-2 rounded-lg bg-violet-500/10 border border-violet-400/25 px-3 py-2 text-left hover:bg-violet-500/20 transition-colors w-[calc(100%-3rem)]"
                        >
                          <RotateCcw className="w-3.5 h-3.5 text-violet-600 shrink-0" />
                          <span className="text-xs font-semibold text-violet-700 dark:text-violet-400">
                            Resume in progress
                          </span>
                          <span className="text-[10px] text-muted-foreground ml-auto">
                            {sizeLabel} · {matched}/{total} pairs
                          </span>
                        </button>
                      );
                    })()}
                  <div className="px-6 pb-5 pt-1">
                    <div className="grid grid-cols-2 gap-2">
                      {visibleMemoryOptions.map((opt) => (
                        <button
                          key={opt.size}
                          onClick={() =>
                            setLocation(`/memory?size=${opt.size}`)
                          }
                          className="flex flex-col items-center justify-center rounded-lg border border-violet-400/20 bg-violet-500/5 hover:bg-violet-500/15 hover:border-violet-400/40 transition-all py-2 px-1 cursor-pointer min-h-[52px]"
                        >
                          <span className="font-bold text-xs leading-none text-violet-600">
                            {opt.label}
                          </span>
                          <span className="mt-0.5 text-[10px] text-muted-foreground leading-none">
                            {opt.sub}
                          </span>
                        </button>
                      ))}
                    </div>
                    <button onClick={() => setLocation("/memory/")} className="mt-3 text-[10px] font-semibold text-violet-600/75 underline underline-offset-2 transition-colors hover:text-violet-600 dark:text-violet-400/75 dark:hover:text-violet-300">More options →</button>
                  </div>
                  <FavoriteButton gameId="memory" className="absolute right-8 top-3 z-20" />
              <div
                    className="absolute top-3 right-3 w-2 h-2 rounded-full bg-green-400"
                    title="Available"
                  />
                </div>
              );
            })()}

            {/* Jigsaw Puzzle Card */}
            <div className={`group relative isolate overflow-hidden rounded-2xl border-2 border-amber-500/60 bg-gradient-to-br from-orange-100 via-amber-50 to-yellow-100 shadow-xl shadow-amber-500/20 ring-1 ring-inset ring-white/70 dark:from-orange-950/75 dark:via-amber-950/80 dark:to-yellow-950/60 dark:ring-white/10 ${matchesGame("jigsaw") ? "" : "hidden"}`}>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-orange-500 via-amber-500 to-yellow-400"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-10 -left-8 h-28 w-28 rounded-full bg-orange-300/35 blur-2xl dark:bg-orange-400/15"
              />
              <div aria-hidden="true" className="pointer-events-none absolute right-4 top-3 flex h-24 w-24 rotate-12 items-center justify-center rounded-2xl border-2 border-amber-500/15 bg-amber-300/10 opacity-70 dark:bg-amber-300/5">
                <Puzzle className="h-16 w-16 text-amber-700/15 dark:text-amber-200/15" />
              </div>
              <button
                onClick={() => setLocation("/jigsaw")}
                className="relative z-10 w-full text-left p-6 space-y-4 transition-all duration-200 hover:bg-white/20 dark:hover:bg-slate-950/20"
              >
                <div className="flex items-center gap-3">
                  <GameCover game="jigsaw" className="h-14 w-14 shrink-0 rounded-xl object-cover" />
                  <div>
                    <h2 className="text-xl font-bold font-serif">Jigsaw Puzzle</h2>
                    <p className="text-xs text-muted-foreground">
                      Picture puzzle
                    </p>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Choose a picture and board size, then assemble the pieces at
                  your own pace.
                </p>
                <IconSetPreview themeId={themeId} />
              </button>
              <div className="px-6 pb-5 pt-1">
                <div className="grid grid-cols-2 gap-1.5">
                  {visibleJigsawSizes.map((size) => (
                    <button
                      key={size}
                      onClick={() => setLocation(`/jigsaw?gridSize=${size}&level=1&imageKey=1&play=1`)}
                      className="flex flex-col items-center justify-center rounded-lg border border-amber-500/20 bg-amber-500/5 hover:bg-amber-500/15 hover:border-amber-500/40 transition-all py-2 px-1 cursor-pointer min-h-[52px]"
                    >
                      <span className="font-bold text-xs leading-none text-amber-600 dark:text-amber-400">
                        {JIGSAW_SIZE_NAMES[size]}
                      </span>
                      <span className="mt-1 text-[10px] leading-none text-muted-foreground">
                        {size * size} pieces
                      </span>
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => setLocation("/jigsaw")}
                  className="text-[10px] text-amber-600/70 hover:text-amber-600 dark:text-amber-400/70 dark:hover:text-amber-400 underline underline-offset-2 transition-colors"
                >
                  More options (level, image) →
                </button>
              </div>
              {canResumeJigsaw && jigsawSession && (
                <button
                  onClick={() => setLocation("/jigsaw?resume=1")}
                  className="mx-6 mb-3 flex items-center gap-2 rounded-lg bg-amber-500/10 border border-amber-400/25 px-3 py-2 text-left hover:bg-amber-500/20 transition-colors w-[calc(100%-3rem)]"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                    Resume in progress
                  </span>
                  <span className="text-[10px] text-muted-foreground ml-auto">
                    {jigsawSession.gridSize}×{jigsawSession.gridSize} · {jigsawSession.moves} moves
                  </span>
                </button>
              )}
              <FavoriteButton gameId="jigsaw" className="absolute right-8 top-3 z-20" />
              <div
                className="absolute top-3 right-3 w-2 h-2 rounded-full bg-green-400"
                title="Available"
              />
            </div>
            <section className={`group relative isolate overflow-hidden rounded-2xl border-2 border-violet-400/60 bg-gradient-to-br from-violet-100 via-fuchsia-50 to-pink-100 text-left shadow-xl shadow-violet-500/20 ring-1 ring-inset ring-white/70 transition hover:border-violet-500/80 dark:from-violet-950/75 dark:via-fuchsia-950/70 dark:to-pink-950/60 dark:ring-white/10 ${matchesGame("word-search") ? "" : "hidden"}`}>
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-violet-500 via-fuchsia-500 to-pink-400" />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-fuchsia-300/35 blur-2xl dark:bg-fuchsia-400/15" />
              <div aria-hidden="true" className="pointer-events-none absolute right-4 top-3 grid h-24 w-24 rotate-6 grid-cols-3 overflow-hidden rounded-xl border border-violet-400/15 bg-white/15 opacity-60 dark:bg-white/5">{"WORDSEARCH".slice(0, 9).split("").map((letter, index) => <span key={index} className="flex items-center justify-center border border-violet-400/10 text-sm font-black text-violet-700/25 dark:text-violet-200/20">{letter}</span>)}</div>
              <button onClick={() => setLocation("/word-search")} className="relative z-10 block w-full space-y-4 p-6 text-left transition-all duration-200 hover:bg-white/20 dark:hover:bg-slate-950/20">
                <div className="flex items-center gap-3"><GameCover game="word-search" className="h-14 w-14 shrink-0 rounded-xl object-cover" /><div><h2 className="font-serif text-xl font-bold">Word Search</h2><p className="text-xs text-muted-foreground">Hidden word puzzle</p></div></div>
                <p className="text-sm leading-relaxed text-muted-foreground">Find themed words hidden across, down, and diagonally. Pick a level to start.</p>
                <IconSetPreview themeId={themeId} />
              </button>
              <div className="relative z-10 px-6 pb-5 pt-1">
                <div className="grid grid-cols-2 gap-2">
                  {visibleWordSearchLevels.map((level) => <button key={level} onClick={() => launchWordSearch(level)} className="flex min-h-[52px] flex-col items-center justify-center rounded-lg border border-violet-400/20 bg-violet-500/5 px-1 py-2 text-center transition-all hover:border-violet-400/40 hover:bg-violet-500/15"><span className="text-xs font-bold leading-none text-violet-600 dark:text-violet-400">{WORD_SEARCH_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{WORD_SEARCH_LEVELS[level].wordCount} words</span></button>)}
                </div>
                <button onClick={() => setLocation("/word-search")} className="mt-3 text-xs font-semibold text-violet-800 underline underline-offset-2 dark:text-violet-200">More options and themes</button>
              </div>
              <FavoriteButton gameId="word-search" className="absolute right-8 top-3 z-20" />
              <div
                className="absolute top-3 right-3 w-2 h-2 rounded-full bg-green-400"
                title="Available"
              />
            </section>
            <section className={`group relative isolate overflow-hidden rounded-2xl border-2 border-emerald-400/60 bg-gradient-to-br from-emerald-100 via-teal-50 to-cyan-100 text-left shadow-xl shadow-emerald-500/20 ring-1 ring-inset ring-white/70 transition hover:border-emerald-500/80 dark:from-emerald-950/75 dark:via-teal-950/70 dark:to-cyan-950/60 dark:ring-white/10 ${matchesGame("minesweeper") ? "" : "hidden"}`}>
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-400" />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-teal-300/35 blur-2xl dark:bg-teal-400/15" />
              <div aria-hidden="true" className="pointer-events-none absolute right-4 top-3 grid h-24 w-24 rotate-6 grid-cols-3 overflow-hidden rounded-xl border border-emerald-400/15 bg-white/15 opacity-60 dark:bg-white/5">{["1", "💣", "1", "", "2", "1", "🚩", "", "3"].map((cell, index) => <span key={index} className="flex items-center justify-center border border-emerald-400/10 text-sm font-black text-emerald-700/25 dark:text-emerald-200/20">{cell}</span>)}</div>
              <button onClick={() => setLocation("/minesweeper")} className="relative z-10 block w-full space-y-4 p-6 text-left transition-all duration-200 hover:bg-white/20 dark:hover:bg-slate-950/20">
                <div className="flex items-center gap-3"><GameCover game="minesweeper" className="h-14 w-14 shrink-0 rounded-xl object-cover" /><div><h2 className="font-serif text-xl font-bold">Minesweeper</h2><p className="text-xs text-muted-foreground">Clear the minefield</p></div></div>
                <p className="text-sm leading-relaxed text-muted-foreground">Reveal every safe cell and dodge the mines. Pick a board size and mine count to start.</p>
              </button>
              <div className="relative z-10 px-6 pb-5 pt-1">
                <div className="grid grid-cols-2 gap-2">
                  {visibleMinesweeperLevels.map((level) => <button key={level} onClick={() => launchMinesweeper(level)} className="flex min-h-[52px] flex-col items-center justify-center rounded-lg border border-emerald-400/20 bg-emerald-500/5 px-1 py-2 text-center transition-all hover:border-emerald-400/40 hover:bg-emerald-500/15"><span className="text-xs font-bold leading-none text-emerald-700 dark:text-emerald-300">{MINESWEEPER_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{MINESWEEPER_LEVELS[level].mines} mines</span></button>)}
                </div>
                <button onClick={() => setLocation("/minesweeper")} className="mt-3 text-xs font-semibold text-emerald-800 underline underline-offset-2 dark:text-emerald-200">More options and themes</button>
              </div>
              <FavoriteButton gameId="minesweeper" className="absolute right-8 top-3 z-20" />
              <div
                className="absolute top-3 right-3 w-2 h-2 rounded-full bg-green-400"
                title="Available"
              />
            </section>
            <section className={`group relative isolate overflow-hidden rounded-2xl border-2 border-sky-400/60 bg-gradient-to-br from-sky-100 via-cyan-50 to-blue-100 text-left shadow-xl shadow-sky-500/20 ring-1 ring-inset ring-white/70 transition hover:border-sky-500/80 dark:from-sky-950/75 dark:via-cyan-950/70 dark:to-blue-950/60 dark:ring-white/10 ${matchesGame("slide-puzzle") ? "" : "hidden"}`}>
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-500 via-cyan-500 to-blue-400" />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-cyan-300/35 blur-2xl dark:bg-cyan-400/15" />
              <div aria-hidden="true" className="pointer-events-none absolute right-4 top-3 grid h-24 w-24 rotate-6 grid-cols-3 overflow-hidden rounded-xl border border-sky-400/15 bg-white/15 opacity-60 dark:bg-white/5">{[1, 2, 3, 4, 0, 5, 7, 8, 6].map((tile, index) => <span key={index} className="flex items-center justify-center border border-sky-400/10 text-sm font-black text-sky-700/25 dark:text-sky-200/20">{tile === 0 ? "·" : tile}</span>)}</div>
              <button onClick={() => setLocation("/slide-puzzle")} className="relative z-10 block w-full space-y-4 p-6 text-left transition-all duration-200 hover:bg-white/20 dark:hover:bg-slate-950/20">
                <div className="flex items-center gap-3"><GameCover game="slide-puzzle" className="h-14 w-14 shrink-0 rounded-xl object-cover" /><div><h2 className="font-serif text-xl font-bold">Slide Puzzle</h2><p className="text-xs text-muted-foreground">Slide tiles into order</p></div></div>
                <p className="text-sm leading-relaxed text-muted-foreground">Slide every tile back into place across four board sizes, with numbers, letters, or pictures. Pick a size to start.</p>
                <IconSetPreview themeId={themeId} />
              </button>
              <div className="relative z-10 px-6 pb-5 pt-1">
                <div className="grid grid-cols-2 gap-2">
                  {visibleSlidePuzzleLevels.map((level) => <button key={level} onClick={() => launchSlidePuzzle(level)} className="flex min-h-[52px] flex-col items-center justify-center rounded-lg border border-sky-400/20 bg-sky-500/5 px-1 py-2 text-center transition-all hover:border-sky-400/40 hover:bg-sky-500/15"><span className="text-xs font-bold leading-none text-sky-700 dark:text-sky-300">{SLIDE_PUZZLE_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{SLIDE_PUZZLE_LEVELS[level].tiles} tiles</span></button>)}
                </div>
                <button onClick={() => setLocation("/slide-puzzle")} className="mt-3 text-xs font-semibold text-sky-800 underline underline-offset-2 dark:text-sky-200">More options and tile styles</button>
              </div>
              <FavoriteButton gameId="slide-puzzle" className="absolute right-8 top-3 z-20" />
              <div
                className="absolute top-3 right-3 w-2 h-2 rounded-full bg-green-400"
                title="Available"
              />
            </section>
            <section className={`group relative isolate overflow-hidden rounded-2xl border-2 border-orange-400/60 bg-gradient-to-br from-orange-100 via-amber-50 to-yellow-100 text-left shadow-xl shadow-orange-500/20 ring-1 ring-inset ring-white/70 transition hover:border-orange-500/80 dark:from-orange-950/75 dark:via-amber-950/70 dark:to-yellow-950/60 dark:ring-white/10 ${matchesGame("game-2048") ? "" : "hidden"}`}>
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-orange-500 via-amber-500 to-yellow-400" />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-amber-300/35 blur-2xl dark:bg-amber-400/15" />
              <div aria-hidden="true" className="pointer-events-none absolute right-4 top-3 grid h-24 w-24 rotate-6 grid-cols-2 gap-1 overflow-hidden rounded-xl border border-orange-400/15 bg-white/15 opacity-60 dark:bg-white/5">{["2", "4", "8", "16", "32", "64", "128", "256", "512"].map((tile, index) => <span key={index} className="flex items-center justify-center border border-orange-400/10 text-sm font-black text-orange-700/25 dark:text-orange-200/20">{tile}</span>)}</div>
              <button onClick={() => setLocation("/game-2048")} className="relative z-10 block w-full space-y-4 p-6 text-left transition-all duration-200 hover:bg-white/20 dark:hover:bg-slate-950/20">
                <div className="flex items-center gap-3"><GameCover game="game-2048" className="h-14 w-14 shrink-0 rounded-xl object-cover" /><div><h2 className="font-serif text-xl font-bold">2048</h2><p className="text-xs text-muted-foreground">Merge tiles, reach the target</p></div></div>
                <p className="text-sm leading-relaxed text-muted-foreground">Slide every tile to merge matching numbers across four board sizes — 3×3 up to 6×6. Reach the target tile before you run out of moves.</p>
              </button>
              <div className="relative z-10 px-6 pb-5 pt-1">
                <div className="grid grid-cols-2 gap-2">
                  {visibleGame2048Levels.map((level) => <button key={level} onClick={() => launchGame2048(level)} className="flex min-h-[52px] flex-col items-center justify-center rounded-lg border border-orange-400/20 bg-orange-500/5 px-1 py-2 text-center transition-all hover:border-orange-400/40 hover:bg-orange-500/15"><span className="text-xs font-bold leading-none text-orange-700 dark:text-orange-300">{GAME_2048_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{GAME_2048_LEVELS[level].size}×{GAME_2048_LEVELS[level].size} · {GAME_2048_LEVELS[level].targetTile}</span></button>)}
                </div>
                <button onClick={() => setLocation("/game-2048")} className="mt-3 text-xs font-semibold text-orange-800 underline underline-offset-2 dark:text-orange-200">More options</button>
              </div>
              <FavoriteButton gameId="game-2048" className="absolute right-8 top-3 z-20" />
              <div
                className="absolute top-3 right-3 w-2 h-2 rounded-full bg-green-400"
                title="Available"
              />
            </section>
            <section className={`group relative isolate overflow-hidden rounded-2xl border-2 border-cyan-400/60 bg-gradient-to-br from-cyan-100 via-sky-50 to-blue-100 text-left shadow-xl shadow-cyan-500/20 ring-1 ring-inset ring-white/70 transition hover:border-cyan-500/80 dark:from-cyan-950/75 dark:via-sky-950/70 dark:to-blue-950/60 dark:ring-white/10 ${matchesGame("jumble") ? "" : "hidden"}`}>
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-cyan-500 via-sky-500 to-blue-400" />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-sky-300/35 blur-2xl dark:bg-sky-400/15" />
              <div aria-hidden="true" className="pointer-events-none absolute right-4 top-3 grid h-24 w-24 rotate-6 grid-cols-3 overflow-hidden rounded-xl border border-cyan-400/15 bg-white/15 opacity-60 dark:bg-white/5">{["T", "A", "C", "E", "P", "O", "H", "S", "R"].map((letter, index) => <span key={index} className="flex items-center justify-center border border-cyan-400/10 text-sm font-black text-cyan-700/25 dark:text-cyan-200/20">{letter}</span>)}</div>
              <button onClick={() => setLocation("/jumble")} className="relative z-10 block w-full space-y-4 p-6 text-left transition-all duration-200 hover:bg-white/20 dark:hover:bg-slate-950/20">
                <div className="flex items-center gap-3"><GameCover game="jumble" className="h-14 w-14 shrink-0 rounded-xl object-cover" /><div><h2 className="font-serif text-xl font-bold">Jumble Words</h2><p className="text-xs text-muted-foreground">Unscramble jumbled letters into words</p></div></div>
                <p className="text-sm leading-relaxed text-muted-foreground">Every round hides real English words behind shuffled letters. Rebuild each word letter by letter — four levels with growing word counts and difficulty.</p>
              </button>
              <div className="relative z-10 px-6 pb-5 pt-1">
                <div className="grid grid-cols-2 gap-2">
                  {visibleJumbleLevels.map((level) => <button key={level} onClick={() => launchJumble(level)} className="flex min-h-[52px] flex-col items-center justify-center rounded-lg border border-cyan-400/20 bg-cyan-500/5 px-1 py-2 text-center transition-all hover:border-cyan-400/40 hover:bg-cyan-500/15"><span className="text-xs font-bold leading-none text-cyan-700 dark:text-cyan-300">{JUMBLE_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{JUMBLE_LEVELS[level].questions} words</span></button>)}
                </div>
                <button onClick={() => setLocation("/jumble")} className="mt-3 text-xs font-semibold text-cyan-800 underline underline-offset-2 dark:text-cyan-200">More options</button>
              </div>
              <FavoriteButton gameId="jumble" className="absolute right-8 top-3 z-20" />
              <div
                className="absolute top-3 right-3 w-2 h-2 rounded-full bg-green-400"
                title="Available"
              />
            </section>
            <section className={`group relative isolate overflow-hidden rounded-2xl border-2 border-green-400/60 bg-gradient-to-br from-green-100 via-emerald-50 to-teal-100 text-left shadow-xl shadow-green-500/20 ring-1 ring-inset ring-white/70 transition hover:border-green-500/80 dark:from-green-950/75 dark:via-emerald-950/70 dark:to-teal-950/60 dark:ring-white/10 ${matchesGame("snake") ? "" : "hidden"}`}>
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-green-500 via-emerald-500 to-teal-400" />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-emerald-300/35 blur-2xl dark:bg-emerald-400/15" />
              <div aria-hidden="true" className="pointer-events-none absolute right-4 top-3 grid h-24 w-24 rotate-6 grid-cols-4 overflow-hidden rounded-xl border border-green-400/15 bg-white/15 opacity-60 dark:bg-white/5">{["·", "·", "●", "·", "·", "·", "●", "·", "·", "·", "●", "·", "·", "·", "·", "·"].map((cell, index) => <span key={index} className={`flex items-center justify-center text-sm font-black ${cell === "●" ? "text-green-700/40 dark:text-green-200/25" : "text-emerald-700/20 dark:text-emerald-200/15"}`}>{cell}</span>)}</div>
              <button onClick={() => setLocation("/snake")} className="relative z-10 block w-full space-y-4 p-6 text-left transition-all duration-200 hover:bg-white/20 dark:hover:bg-slate-950/20">
                <div className="flex items-center gap-3"><GameCover game="snake" className="h-14 w-14 shrink-0 rounded-xl object-cover" /><div><h2 className="font-serif text-xl font-bold">Snake</h2><p className="text-xs text-muted-foreground">Eat food, grow, don&apos;t crash</p></div></div>
                <p className="text-sm leading-relaxed text-muted-foreground">The classic Nokia arcade game — eat as many apples as you can before you hit a wall or your own tail — the run only ends when you crash. Four levels from a calm 12×12 up to a fast 18×18.</p>
              </button>
              <div className="relative z-10 px-6 pb-5 pt-1">
                <div className="grid grid-cols-2 gap-2">
                  {visibleSnakeLevels.map((level) => <button key={level} onClick={() => launchSnake(level)} className="flex min-h-[52px] flex-col items-center justify-center rounded-lg border border-green-400/20 bg-green-500/5 px-1 py-2 text-center transition-all hover:border-green-400/40 hover:bg-green-500/15"><span className="text-xs font-bold leading-none text-green-700 dark:text-green-300">{SNAKE_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{SNAKE_LEVELS[level].gridSize}×{SNAKE_LEVELS[level].gridSize}</span></button>)}
                </div>
                <button onClick={() => setLocation("/snake")} className="mt-3 text-xs font-semibold text-green-800 underline underline-offset-2 dark:text-green-200">More options</button>
              </div>
              <FavoriteButton gameId="snake" className="absolute right-8 top-3 z-20" />
              <div
                className="absolute top-3 right-3 w-2 h-2 rounded-full bg-green-400"
                title="Available"
              />
            </section>
            {/* Maze quick launch */}
            <section className={`group relative isolate overflow-hidden rounded-2xl border-2 border-teal-400/60 bg-gradient-to-br from-teal-100 via-emerald-50 to-cyan-100 text-left shadow-xl shadow-teal-500/20 ring-1 ring-inset ring-white/70 transition hover:border-teal-500/80 dark:from-teal-950/75 dark:via-emerald-950/70 dark:to-cyan-950/60 dark:ring-white/10 ${matchesGame("maze") ? "" : "hidden"}`}>
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-teal-500 via-emerald-500 to-cyan-400" />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-teal-300/35 blur-2xl dark:bg-teal-400/15" />
              <button onClick={() => setLocation("/maze")} className="relative z-10 block w-full space-y-4 p-6 text-left transition-all duration-200 hover:bg-white/20 dark:hover:bg-slate-950/20">
                <div className="flex items-center gap-3"><GameCover game="maze" className="h-14 w-14 shrink-0 rounded-xl object-cover" /><div><h2 className="font-serif text-xl font-bold">Maze</h2><p className="text-xs text-muted-foreground">Find a path through the maze</p></div></div>
                <p className="text-sm leading-relaxed text-muted-foreground">Navigate from start to finish through a freshly generated maze. Four levels grow from a compact 8×8 up to a 16×16 challenge.</p>
              </button>
              <div className="relative z-10 px-6 pb-5 pt-1">
                <div className="grid grid-cols-2 gap-2">
                  {visibleMazeLevels.map((level) => <button key={level} onClick={() => launchMaze(level)} className="flex min-h-[52px] flex-col items-center justify-center rounded-lg border border-teal-400/20 bg-teal-500/5 px-1 py-2 text-center transition-all hover:border-teal-400/40 hover:bg-teal-500/15"><span className="text-xs font-bold leading-none text-teal-700 dark:text-teal-300">{MAZE_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{MAZE_LEVELS[level].size}×{MAZE_LEVELS[level].size}</span></button>)}
                </div>
                <button onClick={() => setLocation("/maze")} className="mt-3 text-xs font-semibold text-teal-800 underline underline-offset-2 dark:text-teal-200">More options</button>
              </div>
              <FavoriteButton gameId="maze" className="absolute right-8 top-3 z-20" />
              <div
                className="absolute top-3 right-3 w-2 h-2 rounded-full bg-teal-400"
                title="Available"
              />
            </section>
            <section className={`group relative isolate overflow-hidden rounded-2xl border-2 border-sky-400/60 bg-gradient-to-br from-sky-100 via-blue-50 to-indigo-100 text-left shadow-xl shadow-sky-500/20 ring-1 ring-inset ring-white/70 transition hover:border-sky-500/80 dark:from-sky-950/75 dark:via-blue-950/70 dark:to-indigo-950/60 dark:ring-white/10 ${matchesGame("pipe-connect") ? "" : "hidden"}`}>
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-500 via-blue-500 to-indigo-400" />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-blue-300/35 blur-2xl dark:bg-blue-400/15" />
              <button onClick={() => setLocation("/pipe-connect")} className="relative z-10 block w-full space-y-4 p-6 text-left transition-all duration-200 hover:bg-white/20 dark:hover:bg-slate-950/20">
                <div className="flex items-center gap-3"><GameCover game="pipe-connect" className="h-14 w-14 shrink-0 rounded-xl object-cover" /><div><h2 className="font-serif text-xl font-bold">Pipe Connect</h2><p className="text-xs text-muted-foreground">Rotate pipes, open the flow</p></div></div>
                <p className="text-sm leading-relaxed text-muted-foreground">The classic Netwalk puzzle — every tile hides a section of pipe. Rotate them one quarter-turn at a time until water runs from the blue inlet to the green outlet. Four boards from a tidy 4×4 up to a tricky 7×7.</p>
              </button>
              <div className="relative z-10 px-6 pb-5 pt-1">
                <div className="grid grid-cols-2 gap-2">
                  {visiblePipeConnectLevels.map((level) => <button key={level} onClick={() => launchPipeConnect(level)} className="flex min-h-[52px] flex-col items-center justify-center rounded-lg border border-sky-400/20 bg-sky-500/5 px-1 py-2 text-center transition-all hover:border-sky-400/40 hover:bg-sky-500/15"><span className="text-xs font-bold leading-none text-sky-700 dark:text-sky-300">{PIPE_CONNECT_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{PIPE_CONNECT_LEVELS[level].size}×{PIPE_CONNECT_LEVELS[level].size}</span></button>)}
                </div>
                <button onClick={() => setLocation("/pipe-connect")} className="mt-3 text-xs font-semibold text-sky-800 underline underline-offset-2 dark:text-sky-200">More options</button>
              </div>
              <FavoriteButton gameId="pipe-connect" className="absolute right-8 top-3 z-20" />
              <div
                className="absolute top-3 right-3 w-2 h-2 rounded-full bg-sky-400"
                title="Available"
              />
            </section>
            {/* Ball Roll quick launch */}
            <section className={`group relative isolate overflow-hidden rounded-2xl border-2 border-blue-400/60 bg-gradient-to-br from-blue-100 via-sky-50 to-cyan-100 text-left shadow-xl shadow-blue-500/20 ring-1 ring-inset ring-white/70 transition hover:border-blue-500/80 dark:from-blue-950/75 dark:via-sky-950/70 dark:to-cyan-950/60 dark:ring-white/10 ${matchesGame("ball-roll") ? "" : "hidden"}`}>
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-blue-500 via-sky-500 to-cyan-400" />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-sky-300/35 blur-2xl dark:bg-sky-400/15" />
              <button onClick={() => setLocation("/ball-roll")} className="relative z-10 block w-full space-y-4 p-6 text-left transition-all duration-200 hover:bg-white/20 dark:hover:bg-slate-950/20">
                <div className="flex items-center gap-3"><GameCover game="ball-roll" className="h-14 w-14 shrink-0 rounded-xl object-cover" /><div><h2 className="font-serif text-xl font-bold">Ball Roll</h2><p className="text-xs text-muted-foreground">Roll the ball to the goal</p></div></div>
                <p className="text-sm leading-relaxed text-muted-foreground">Tilt the board to roll the ball to the goal without dropping it into a hole. Four boards grow from 4×4 up to 10×10.</p>
              </button>
              <div className="relative z-10 px-6 pb-5 pt-1">
                <div className="grid grid-cols-2 gap-2">
                  {visibleBallRollLevels.map((level) => <button key={level} onClick={() => launchBallRoll(level)} className="flex min-h-[52px] flex-col items-center justify-center rounded-lg border border-blue-400/20 bg-blue-500/5 px-1 py-2 text-center transition-all hover:border-blue-400/40 hover:bg-blue-500/15"><span className="text-xs font-bold leading-none text-blue-700 dark:text-blue-300">{BALL_ROLL_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{BALL_ROLL_LEVELS[level].cols}×{BALL_ROLL_LEVELS[level].rows}</span></button>)}
                </div>
                <button onClick={() => setLocation("/ball-roll")} className="mt-3 text-xs font-semibold text-blue-800 underline underline-offset-2 dark:text-blue-200">More options</button>
              </div>
              <FavoriteButton gameId="ball-roll" className="absolute right-8 top-3 z-20" />
              <div
                className="absolute top-3 right-3 w-2 h-2 rounded-full bg-blue-400"
                title="Available"
              />
            </section>
            <section className={`group relative isolate overflow-hidden rounded-2xl border-2 border-sky-400/60 bg-gradient-to-br from-sky-100 via-cyan-50 to-blue-100 text-left shadow-xl shadow-sky-500/20 ring-1 ring-inset ring-white/70 transition hover:border-sky-500/80 dark:from-sky-950/75 dark:via-cyan-950/70 dark:to-blue-950/60 dark:ring-white/10 ${matchesGame("typing-rush") ? "" : "hidden"}`}>
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-500 via-cyan-500 to-blue-400" />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-cyan-300/35 blur-2xl dark:bg-cyan-400/15" />
              <button onClick={() => setLocation("/typing-rush")} className="relative z-10 block w-full space-y-4 p-6 text-left transition-all duration-200 hover:bg-white/20 dark:hover:bg-slate-950/20">
                <div className="flex items-center gap-3"><GameCover game="typing-rush" className="h-14 w-14 shrink-0 rounded-xl object-cover" /><div><h2 className="font-serif text-xl font-bold">Typing Rush</h2><p className="text-xs text-muted-foreground">Timed typing game</p></div></div>
                <p className="text-sm leading-relaxed text-muted-foreground">Type the word or sentence shown before the countdown runs out. Prompts get longer — short words, longer words, then sentences — and you earn points for prompts completed, accuracy, and time saved. Four levels, daily challenges and duels.</p>
              </button>
              <div className="relative z-10 px-6 pb-5 pt-1">
                <div className="grid grid-cols-2 gap-2">
                  {visibleTypingRushLevels.map((level) => <button key={level} onClick={() => launchTypingRush(level)} className="flex min-h-[52px] flex-col items-center justify-center rounded-lg border border-sky-400/20 bg-sky-500/5 px-1 py-2 text-center transition-all hover:border-sky-400/40 hover:bg-sky-500/15"><span className="text-xs font-bold leading-none text-sky-700 dark:text-sky-300">{TYPING_RUSH_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{TYPING_RUSH_LEVELS[level].description}</span></button>)}
                </div>
                <button onClick={() => setLocation("/typing-rush")} className="mt-3 text-xs font-semibold text-sky-800 underline underline-offset-2 dark:text-sky-200">More options</button>
              </div>
              <FavoriteButton gameId="typing-rush" className="absolute right-8 top-3 z-20" />
              <div
                className="absolute top-3 right-3 w-2 h-2 rounded-full bg-sky-400"
                title="Available"
              />
            </section>
            <section className={`group relative isolate overflow-hidden rounded-2xl border-2 border-indigo-400/60 bg-gradient-to-br from-indigo-100 via-violet-50 to-purple-100 text-left shadow-xl shadow-indigo-500/20 ring-1 ring-inset ring-white/70 transition hover:border-indigo-500/80 dark:from-indigo-950/75 dark:via-violet-950/70 dark:to-purple-950/60 dark:ring-white/10 ${matchesGame("maths-operator") ? "" : "hidden"}`}>
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-indigo-500 via-violet-500 to-purple-400" />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-violet-300/35 blur-2xl dark:bg-violet-400/15" />
              <button onClick={() => setLocation("/maths-operator")} className="relative z-10 block w-full space-y-4 p-6 text-left transition-all duration-200 hover:bg-white/20 dark:hover:bg-slate-950/20">
                <div className="flex items-center gap-3"><GameCover game="maths-operator" className="h-14 w-14 shrink-0 rounded-xl object-cover" /><div><h2 className="font-serif text-xl font-bold">Maths Operator</h2><p className="text-xs text-muted-foreground">Find the missing operator</p></div></div>
                <p className="text-sm leading-relaxed text-muted-foreground">Every equation shows two numbers and their answer — but the operator is missing. Pick +, −, × or ÷ to complete it. Easy starts with single-digit sums; Expert throws multi-digit division at you.</p>
              </button>
              <div className="relative z-10 px-6 pb-5 pt-1">
                <div className="grid grid-cols-2 gap-2">
                  {visibleMathsOperatorLevels.map((level) => <button key={level} onClick={() => launchMathsOperator(level)} className="flex min-h-[52px] flex-col items-center justify-center rounded-lg border border-indigo-400/20 bg-indigo-500/5 px-1 py-2 text-center transition-all hover:border-indigo-400/40 hover:bg-indigo-500/15"><span className="text-xs font-bold leading-none text-indigo-700 dark:text-indigo-300">{MATHS_OPERATOR_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{MATHS_OPERATOR_LEVELS[level].questions} questions</span></button>)}
                </div>
                <button onClick={() => setLocation("/maths-operator")} className="mt-3 text-xs font-semibold text-indigo-800 underline underline-offset-2 dark:text-indigo-200">More options</button>
              </div>
              <FavoriteButton gameId="maths-operator" className="absolute right-8 top-3 z-20" />
              <div
                className="absolute top-3 right-3 w-2 h-2 rounded-full bg-indigo-400"
                title="Available"
              />
            </section>
            <section className={`group relative isolate overflow-hidden rounded-2xl border-2 border-indigo-400/60 bg-gradient-to-br from-indigo-100 via-violet-50 to-purple-100 text-left shadow-xl shadow-indigo-500/20 ring-1 ring-inset ring-white/70 transition hover:border-indigo-500/80 dark:from-indigo-950/75 dark:via-violet-950/70 dark:to-purple-950/60 dark:ring-white/10 ${matchesGame("number-sums") ? "" : "hidden"}`}>
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-indigo-500 via-violet-500 to-purple-400" />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-violet-300/35 blur-2xl dark:bg-violet-400/15" />
              <button onClick={() => setLocation("/number-sums")} className="relative z-10 block w-full space-y-4 p-6 text-left transition-all duration-200 hover:bg-white/20 dark:hover:bg-slate-950/20">
                <div className="flex items-center gap-3"><GameCover game="number-sums" className="h-14 w-14 shrink-0 rounded-xl object-cover" /><div><h2 className="font-serif text-xl font-bold">Number Sums</h2><p className="text-xs text-muted-foreground">Hit the target sums</p></div></div>
                <p className="text-sm leading-relaxed text-muted-foreground">A grid of numbers hides a unique solution: tap cells to select them (green, counts toward the sum) or tap again to unselect until every row and column hits its target. Four grid sizes from a quick 4×4 up to a brain-melting 7×7 expert board.</p>
              </button>
              <div className="relative z-10 px-6 pb-5 pt-1">
                <div className="grid grid-cols-2 gap-2">
                  {visibleNumberSumsLevels.map((level) => <button key={level} onClick={() => launchNumberSums(level)} className="flex min-h-[52px] flex-col items-center justify-center rounded-lg border border-indigo-400/20 bg-indigo-500/5 px-1 py-2 text-center transition-all hover:border-indigo-400/40 hover:bg-indigo-500/15"><span className="text-xs font-bold leading-none text-indigo-700 dark:text-indigo-300">{NUMBER_SUMS_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{NUMBER_SUMS_LEVELS[level].size}×{NUMBER_SUMS_LEVELS[level].size} grid</span></button>)}
                </div>
                <button onClick={() => setLocation("/number-sums")} className="mt-3 text-xs font-semibold text-indigo-800 underline underline-offset-2 dark:text-indigo-200">More options</button>
              </div>
              <FavoriteButton gameId="number-sums" className="absolute right-8 top-3 z-20" />
              <div
                className="absolute top-3 right-3 w-2 h-2 rounded-full bg-indigo-400"
                title="Available"
              />
            </section>
            <section className={`group relative isolate overflow-hidden rounded-2xl border-2 border-teal-400/60 bg-gradient-to-br from-teal-100 via-cyan-50 to-emerald-100 text-left shadow-xl shadow-teal-500/20 ring-1 ring-inset ring-white/70 transition hover:border-teal-500/80 dark:from-teal-950/75 dark:via-cyan-950/70 dark:to-emerald-950/60 dark:ring-white/10 ${matchesGame("nonogram") ? "" : "hidden"}`}>
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-teal-500 via-cyan-500 to-emerald-400" />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-cyan-300/35 blur-2xl dark:bg-cyan-400/15" />
              <button onClick={() => setLocation("/nonogram")} className="relative z-10 block w-full space-y-4 p-6 text-left transition-all duration-200 hover:bg-white/20 dark:hover:bg-slate-950/20">
                <div className="flex items-center gap-3"><GameCover game="nonogram" className="h-14 w-14 shrink-0 rounded-xl object-cover" /><div><h2 className="font-serif text-xl font-bold">Nonogram</h2><p className="text-xs text-muted-foreground">Fill the grid, match the clues</p></div></div>
                <p className="text-sm leading-relaxed text-muted-foreground">Numbers beside every row and column list the lengths of its filled runs in order — tap cells to fill or empty them until all the clues line up and a hidden picture emerges. Four grid sizes from a quick 5×5 up to a brain-melting 12×12 expert board.</p>
              </button>
              <div className="relative z-10 px-6 pb-5 pt-1">
                <div className="grid grid-cols-2 gap-2">
                  {visibleNonogramLevels.map((level) => <button key={level} onClick={() => launchNonogram(level)} className="flex min-h-[52px] flex-col items-center justify-center rounded-lg border border-teal-400/20 bg-teal-500/5 px-1 py-2 text-center transition-all hover:border-teal-400/40 hover:bg-teal-500/15"><span className="text-xs font-bold leading-none text-teal-700 dark:text-teal-300">{NONOGRAM_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{NONOGRAM_LEVELS[level].size}×{NONOGRAM_LEVELS[level].size} grid</span></button>)}
                </div>
                <button onClick={() => setLocation("/nonogram")} className="mt-3 text-xs font-semibold text-teal-800 underline underline-offset-2 dark:text-teal-200">More options</button>
              </div>
              <FavoriteButton gameId="nonogram" className="absolute right-8 top-3 z-20" />
              <div
                className="absolute top-3 right-3 w-2 h-2 rounded-full bg-teal-400"
                title="Available"
              />
            </section>
            <section className={`group relative isolate overflow-hidden rounded-2xl border-2 border-purple-400/60 bg-gradient-to-br from-purple-100 via-fuchsia-50 to-pink-100 text-left shadow-xl shadow-purple-500/20 ring-1 ring-inset ring-white/70 transition hover:border-purple-500/80 dark:from-purple-950/75 dark:via-fuchsia-950/70 dark:to-pink-950/60 dark:ring-white/10 ${matchesGame("find-number") ? "" : "hidden"}`}>
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-purple-500 via-fuchsia-500 to-pink-400" />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-fuchsia-300/35 blur-2xl dark:bg-fuchsia-400/15" />
              <button onClick={() => setLocation("/find-number")} className="relative z-10 block w-full space-y-4 p-6 text-left transition-all duration-200 hover:bg-white/20 dark:hover:bg-slate-950/20">
                <div className="flex items-center gap-3"><GameCover game="find-number" className="h-14 w-14 shrink-0 rounded-xl object-cover" /><div><h2 className="font-serif text-xl font-bold">Find the Number</h2><p className="text-xs text-muted-foreground">Find every number in order</p></div></div>
                <p className="text-sm leading-relaxed text-muted-foreground">Numbers from 1 upward are scattered across the grid — tap the next one, then the next, until they're all found. On Hard and Expert the board reshuffles after every pick. Four grid sizes from a quick 4×4 up to a crowded 7×7 expert hunt.</p>
              </button>
              <div className="relative z-10 px-6 pb-5 pt-1">
                <div className="grid grid-cols-2 gap-2">
                  {visibleFindNumberLevels.map((level) => <button key={level} onClick={() => launchFindNumber(level)} className="flex min-h-[52px] flex-col items-center justify-center rounded-lg border border-purple-400/20 bg-purple-500/5 px-1 py-2 text-center transition-all hover:border-purple-400/40 hover:bg-purple-500/15"><span className="text-xs font-bold leading-none text-purple-700 dark:text-purple-300">{FIND_NUMBER_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{FIND_NUMBER_LEVELS[level].size}×{FIND_NUMBER_LEVELS[level].size} · {FIND_NUMBER_LEVELS[level].count} nums</span></button>)}
                </div>
                <button onClick={() => setLocation("/find-number")} className="mt-3 text-xs font-semibold text-purple-800 underline underline-offset-2 dark:text-purple-200">More options</button>
              </div>
              <FavoriteButton gameId="find-number" className="absolute right-8 top-3 z-20" />
              <div
                className="absolute top-3 right-3 w-2 h-2 rounded-full bg-purple-400"
                title="Available"
              />
            </section>
            <section className={`group relative isolate overflow-hidden rounded-2xl border-2 border-rose-400/60 bg-gradient-to-br from-rose-100 via-red-50 to-pink-100 text-left shadow-xl shadow-rose-500/20 ring-1 ring-inset ring-white/70 transition hover:border-rose-500/80 dark:from-rose-950/75 dark:via-red-950/70 dark:to-pink-950/60 dark:ring-white/10 ${matchesGame("solitaire") ? "" : "hidden"}`}>
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-rose-500 via-red-500 to-pink-400" />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-red-300/35 blur-2xl dark:bg-red-400/15" />
              <button onClick={() => setLocation("/solitaire")} className="relative z-10 block w-full space-y-4 p-6 text-left transition-all duration-200 hover:bg-white/20 dark:hover:bg-slate-950/20">
                <div className="flex items-center gap-3"><GameCover game="solitaire" className="h-14 w-14 shrink-0 rounded-xl object-cover" /><div><h2 className="font-serif text-xl font-bold">Solitaire</h2><p className="text-xs text-muted-foreground">Classic Klondike patience</p></div></div>
                <p className="text-sm leading-relaxed text-muted-foreground">The timeless card game — flip through the stock, stack descending alternating colors on the tableau, and build all four foundations from Ace to King. Easy draws 1 with unlimited redeals; Expert draws 3 with just one.</p>
              </button>
              <div className="relative z-10 px-6 pb-5 pt-1">
                <div className="grid grid-cols-2 gap-2">
                  {visibleSolitaireLevels.map((level) => <button key={level} onClick={() => launchSolitaire(level)} className="flex min-h-[52px] flex-col items-center justify-center rounded-lg border border-rose-400/20 bg-rose-500/5 px-1 py-2 text-center transition-all hover:border-rose-400/40 hover:bg-rose-500/15"><span className="text-xs font-bold leading-none text-rose-700 dark:text-rose-300">{SOLITAIRE_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">Draw {SOLITAIRE_LEVELS[level].drawCount}{SOLITAIRE_LEVELS[level].maxRedeals === -1 ? "" : ` · ${SOLITAIRE_LEVELS[level].maxRedeals} redeals`}</span></button>)}
                </div>
                <button onClick={() => setLocation("/solitaire")} className="mt-3 text-xs font-semibold text-rose-800 underline underline-offset-2 dark:text-rose-200">More options</button>
              </div>
              <FavoriteButton gameId="solitaire" className="absolute right-8 top-3 z-20" />
              <div
                className="absolute top-3 right-3 w-2 h-2 rounded-full bg-rose-400"
                title="Available"
              />
            </section>
            <section className={`group relative isolate overflow-hidden rounded-2xl border-2 border-violet-400/60 bg-gradient-to-br from-violet-100 via-purple-50 to-fuchsia-100 text-left shadow-xl shadow-violet-500/20 ring-1 ring-inset ring-white/70 transition hover:border-violet-500/80 dark:from-violet-950/75 dark:via-purple-950/70 dark:to-fuchsia-950/60 dark:ring-white/10 ${matchesGame("spider") ? "" : "hidden"}`}>
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-violet-500 via-purple-500 to-fuchsia-400" />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-purple-300/35 blur-2xl dark:bg-purple-400/15" />
              <button onClick={() => setLocation("/spider")} className="relative z-10 block w-full space-y-4 p-6 text-left transition-all duration-200 hover:bg-white/20 dark:hover:bg-slate-950/20">
                <div className="flex items-center gap-3"><GameCover game="spider" className="h-14 w-14 shrink-0 rounded-xl object-cover" /><div><h2 className="font-serif text-xl font-bold">Spider Solitaire</h2><p className="text-xs text-muted-foreground">Two-deck patience with same-suit runs</p></div></div>
                <p className="text-sm leading-relaxed text-muted-foreground">Ten columns and two decks of cards — build descending same-suit sequences and clear all eight complete King-to-Ace runs. Easy deals a single suit; Expert deepens the tableau and cuts the stock.</p>
              </button>
              <div className="relative z-10 px-6 pb-5 pt-1">
                <div className={`grid gap-2 ${visibleSpiderLevels.length <= 2 ? "grid-cols-2" : "grid-cols-4"}`}>
                  {visibleSpiderLevels.map((level) => <button key={level} onClick={() => launchSpider(level)} className="flex min-h-[52px] flex-col items-center justify-center rounded-lg border border-violet-400/20 bg-violet-500/5 px-1 py-2 text-center transition-all hover:border-violet-400/40 hover:bg-violet-500/15"><span className="text-xs font-bold leading-none text-violet-700 dark:text-violet-300">{SPIDER_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{SPIDER_LEVELS[level].suitCount} suit{SPIDER_LEVELS[level].suitCount === 1 ? "" : "s"} · {SPIDER_LEVELS[level].stockDeals} deals</span></button>)}
                </div>
                <button onClick={() => setLocation("/spider")} className="mt-3 text-xs font-semibold text-violet-800 underline underline-offset-2 dark:text-violet-200">More options</button>
              </div>
              <FavoriteButton gameId="spider" className="absolute right-8 top-3 z-20" />
              <div
                className="absolute top-3 right-3 w-2 h-2 rounded-full bg-violet-400"
                title="Available"
              />
            </section><section className={`group relative isolate overflow-hidden rounded-2xl border-2 border-blue-400/60 bg-gradient-to-br from-blue-100 via-indigo-50 to-sky-100 text-left shadow-xl shadow-blue-500/20 ring-1 ring-inset ring-white/70 transition hover:border-blue-500/80 dark:from-blue-950/75 dark:via-indigo-950/70 dark:to-sky-950/60 dark:ring-white/10 ${matchesGame("freecell") ? "" : "hidden"}`}>
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-sky-400" />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-indigo-300/35 blur-2xl dark:bg-indigo-400/15" />
              <button onClick={() => setLocation("/freecell")} className="relative z-10 block w-full space-y-4 p-6 text-left transition-all duration-200 hover:bg-white/20 dark:hover:bg-slate-950/20">
                <div className="flex items-center gap-3"><GameCover game="freecell" className="h-14 w-14 shrink-0 rounded-xl object-cover" /><div><h2 className="font-serif text-xl font-bold">FreeCell Solitaire</h2><p className="text-xs text-muted-foreground">Park cards, build four foundations</p></div></div>
                <p className="text-sm leading-relaxed text-muted-foreground">One deck dealt face-up across eight columns — park cards in the free cells, weave descending alternating-color stacks, and build all four foundations from Ace to King. Easy gives six free cells; Expert squeezes you down to three.</p>
              </button>
              <div className="relative z-10 px-6 pb-5 pt-1">
                <div className={`grid gap-2 ${visibleFreecellLevels.length <= 2 ? "grid-cols-2" : "grid-cols-4"}`}>
                  {visibleFreecellLevels.map((level) => <button key={level} onClick={() => launchFreecell(level)} className="flex min-h-[52px] flex-col items-center justify-center rounded-lg border border-blue-400/20 bg-blue-500/5 px-1 py-2 text-center transition-all hover:border-blue-400/40 hover:bg-blue-500/15"><span className="text-xs font-bold leading-none text-blue-700 dark:text-blue-300">{FREECELL_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{FREECELL_LEVELS[level].freeCells} free cells</span></button>)}
                </div>
                <button onClick={() => setLocation("/freecell")} className="mt-3 text-xs font-semibold text-blue-800 underline underline-offset-2 dark:text-blue-200">More options</button>
              </div>
              <FavoriteButton gameId="freecell" className="absolute right-8 top-3 z-20" />
              <div
                className="absolute top-3 right-3 w-2 h-2 rounded-full bg-blue-400"
                title="Available"
              />
            </section>
<section className={`group relative isolate overflow-hidden rounded-2xl border-2 border-amber-400/60 bg-gradient-to-br from-amber-100 via-yellow-50 to-orange-100 text-left shadow-xl shadow-amber-500/20 ring-1 ring-inset ring-white/70 transition hover:border-amber-500/80 dark:from-amber-950/75 dark:via-yellow-950/70 dark:to-orange-950/60 dark:ring-white/10 ${matchesGame("pyramid") ? "" : "hidden"}`}>
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-amber-500 via-yellow-500 to-orange-400" />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-amber-300/35 blur-2xl dark:bg-amber-400/15" />
              <button onClick={() => setLocation("/pyramid")} className="relative z-10 block w-full space-y-4 p-6 text-left transition-all duration-200 hover:bg-white/20 dark:hover:bg-slate-950/20">
                <div className="flex items-center gap-3"><GameCover game="pyramid" className="h-14 w-14 shrink-0 rounded-xl object-cover" /><div><h2 className="font-serif text-xl font-bold">Pyramid Solitaire</h2><p className="text-xs text-muted-foreground">Pair to 13, clear the pyramid</p></div></div>
                <p className="text-sm leading-relaxed text-muted-foreground">One deck dealt face-up into a seven-tier pyramid — remove exposed pairs that add to 13, spend your limited stock passes wisely, and clear all 28 cards. Easy flips the stock unlimited times; Expert gives you a single pass.</p>
              </button>
              <div className="relative z-10 px-6 pb-5 pt-1">
                <div className={`grid gap-2 ${visiblePyramidLevels.length <= 2 ? "grid-cols-2" : "grid-cols-4"}`}>
                  {visiblePyramidLevels.map((level) => <button key={level} onClick={() => launchPyramid(level)} className="flex min-h-[52px] flex-col items-center justify-center rounded-lg border border-amber-400/20 bg-amber-500/5 px-1 py-2 text-center transition-all hover:border-amber-400/40 hover:bg-amber-500/15"><span className="text-xs font-bold leading-none text-amber-700 dark:text-amber-300">{PYRAMID_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{PYRAMID_LEVELS[level].maxPasses === -1 ? "Unlimited" : `${PYRAMID_LEVELS[level].maxPasses} passes`}</span></button>)}
                </div>
                <button onClick={() => setLocation("/pyramid")} className="mt-3 text-xs font-semibold text-amber-800 underline underline-offset-2 dark:text-amber-200">More options</button>
              </div>
              <FavoriteButton gameId="pyramid" className="absolute right-8 top-3 z-20" />
              <div
                className="absolute top-3 right-3 w-2 h-2 rounded-full bg-amber-400"
                title="Available"
              />
            </section>
<section className={`group relative isolate overflow-hidden rounded-2xl border-2 border-emerald-400/60 bg-gradient-to-br from-emerald-100 via-yellow-50 to-orange-100 text-left shadow-xl shadow-emerald-500/20 ring-1 ring-inset ring-white/70 transition hover:border-emerald-500/80 dark:from-emerald-950/75 dark:via-yellow-950/70 dark:to-orange-950/60 dark:ring-white/10 ${matchesGame("tripeaks") ? "" : "hidden"}`}>
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-500 via-yellow-500 to-orange-400" />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-emerald-300/35 blur-2xl dark:bg-emerald-400/15" />
              <button onClick={() => setLocation("/tripeaks")} className="relative z-10 block w-full space-y-4 p-6 text-left transition-all duration-200 hover:bg-white/20 dark:hover:bg-slate-950/20">
                <div className="flex items-center gap-3"><GameCover game="tripeaks" className="h-14 w-14 shrink-0 rounded-xl object-cover" /><div><h2 className="font-serif text-xl font-bold">Tripeaks Solitaire</h2><p className="text-xs text-muted-foreground">Pair to 13, clear the tripeaks</p></div></div>
                <p className="text-sm leading-relaxed text-muted-foreground">One deck dealt face-up into a seven-tier tripeaks — remove exposed pairs that add to 13, spend your limited stock passes wisely, and clear all 28 cards. Easy flips the stock unlimited times; Expert gives you a single pass.</p>
              </button>
              <div className="relative z-10 px-6 pb-5 pt-1">
                <div className={`grid gap-2 ${visibleTripeaksLevels.length <= 2 ? "grid-cols-2" : "grid-cols-4"}`}>
                  {visibleTripeaksLevels.map((level) => <button key={level} onClick={() => launchTripeaks(level)} className="flex min-h-[52px] flex-col items-center justify-center rounded-lg border border-emerald-400/20 bg-emerald-500/5 px-1 py-2 text-center transition-all hover:border-emerald-400/40 hover:bg-emerald-500/15"><span className="text-xs font-bold leading-none text-emerald-700 dark:text-emerald-300">{TRIPEAKS_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{TRIPEAKS_LEVELS[level].maxPasses === -1 ? "Unlimited" : `${TRIPEAKS_LEVELS[level].maxPasses} passes`}</span></button>)}
                </div>
                <button onClick={() => setLocation("/tripeaks")} className="mt-3 text-xs font-semibold text-emerald-800 underline underline-offset-2 dark:text-emerald-200">More options</button>
              </div>
              <FavoriteButton gameId="tripeaks" className="absolute right-8 top-3 z-20" />
              <div
                className="absolute top-3 right-3 w-2 h-2 rounded-full bg-emerald-400"
                title="Available"
              />
            </section>
            <section className={`group relative isolate overflow-hidden rounded-2xl border-2 border-sky-400/60 bg-gradient-to-br from-sky-100 via-blue-50 to-cyan-100 text-left shadow-xl shadow-sky-500/20 ring-1 ring-inset ring-white/70 transition hover:border-sky-500/80 dark:from-sky-950/75 dark:via-blue-950/70 dark:to-cyan-950/60 dark:ring-white/10 ${matchesGame("crescent") ? "" : "hidden"}`}>
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-500 via-blue-500 to-cyan-400" />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-sky-300/35 blur-2xl dark:bg-sky-400/15" />
              <button onClick={() => setLocation("/crescent")} className="relative z-10 block w-full space-y-4 p-6 text-left transition-all duration-200 hover:bg-white/20 dark:hover:bg-slate-950/20">
                <div className="flex items-center gap-3"><GameCover game="crescent" className="h-14 w-14 shrink-0 rounded-xl object-cover" /><div><h2 className="font-serif text-xl font-bold">Crescent Solitaire</h2><p className="text-xs text-muted-foreground">Eight foundations, two decks</p></div></div>
                <p className="text-sm leading-relaxed text-muted-foreground">Two decks dealt into sixteen piles in a crescent arc — move top cards to eight foundations or matching piles one rank apart, and spend pile-rotating redeals wisely. Easy shows every card; Expert gives you the classic three redeals.</p>
              </button>
              <div className="relative z-10 px-6 pb-5 pt-1">
                <div className={`grid gap-2 ${visibleCrescentLevels.length <= 2 ? "grid-cols-2" : "grid-cols-4"}`}>
                  {visibleCrescentLevels.map((level) => <button key={level} onClick={() => launchCrescent(level)} className="flex min-h-[52px] flex-col items-center justify-center rounded-lg border border-sky-400/20 bg-sky-500/5 px-1 py-2 text-center transition-all hover:border-sky-400/40 hover:bg-sky-500/15"><span className="text-xs font-bold leading-none text-sky-700 dark:text-sky-300">{CRESCENT_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{`${CRESCENT_LEVELS[level].redeals} redeals`}</span></button>)}
                </div>
                <button onClick={() => setLocation("/crescent")} className="mt-3 text-xs font-semibold text-sky-800 underline underline-offset-2 dark:text-sky-200">More options</button>
              </div>
              <FavoriteButton gameId="crescent" className="absolute right-8 top-3 z-20" />
              <div
                className="absolute top-3 right-3 w-2 h-2 rounded-full bg-sky-400"
                title="Available"
              />
            </section>
            <section className={`group relative isolate overflow-hidden rounded-2xl border-2 border-amber-400/60 bg-gradient-to-br from-amber-100 via-yellow-50 to-orange-100 text-left shadow-xl shadow-amber-500/20 ring-1 ring-inset ring-white/70 transition hover:border-amber-500/80 dark:from-amber-950/75 dark:via-yellow-950/70 dark:to-orange-950/60 dark:ring-white/10 ${matchesGame("light-connect") ? "" : "hidden"}`}>
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-amber-500 via-yellow-500 to-orange-400" />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-yellow-300/35 blur-2xl dark:bg-yellow-400/15" />
              <button onClick={() => setLocation("/light-connect")} className="relative z-10 block w-full space-y-4 p-6 text-left transition-all duration-200 hover:bg-white/20 dark:hover:bg-slate-950/20">
                <div className="flex items-center gap-3"><GameCover game="light-connect" className="h-14 w-14 shrink-0 rounded-xl object-cover" /><div><h2 className="font-serif text-xl font-bold">Light Connect</h2><p className="text-xs text-muted-foreground">Wire it up, light every bulb</p></div></div>
                <p className="text-sm leading-relaxed text-muted-foreground">Power hums at the centre of the board while bulbs wait in the dark. Rotate the wire tiles one quarter-turn at a time until every bulb glows. Four boards from a tidy 4×4 up to a tricky 7×7 with up to five bulbs.</p>
              </button>
              <div className="relative z-10 px-6 pb-5 pt-1">
                <div className="grid grid-cols-2 gap-2">
                  {visibleLightConnectLevels.map((level) => <button key={level} onClick={() => launchLightConnect(level)} className="flex min-h-[52px] flex-col items-center justify-center rounded-lg border border-amber-400/20 bg-amber-500/5 px-1 py-2 text-center transition-all hover:border-amber-400/40 hover:bg-amber-500/15"><span className="text-xs font-bold leading-none text-amber-700 dark:text-amber-300">{LIGHT_CONNECT_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{LIGHT_CONNECT_LEVELS[level].size}×{LIGHT_CONNECT_LEVELS[level].size} · {LIGHT_CONNECT_LEVELS[level].lights}💡</span></button>)}
                </div>
                <button onClick={() => setLocation("/light-connect")} className="mt-3 text-xs font-semibold text-amber-800 underline underline-offset-2 dark:text-amber-200">More options</button>
              </div>
              <FavoriteButton gameId="light-connect" className="absolute right-8 top-3 z-20" />
              <div
                className="absolute top-3 right-3 w-2 h-2 rounded-full bg-amber-400"
                title="Available"
              />
            </section>
            <section className={`group relative isolate overflow-hidden rounded-2xl border-2 border-purple-400/60 bg-gradient-to-br from-purple-100 via-violet-50 to-fuchsia-100 text-left shadow-xl shadow-purple-500/20 ring-1 ring-inset ring-white/70 transition hover:border-purple-500/80 dark:from-purple-950/75 dark:via-violet-950/70 dark:to-fuchsia-950/60 dark:ring-white/10 ${matchesGame("aptitude") ? "" : "hidden"}`}>
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-purple-500 via-violet-500 to-fuchsia-400" />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-violet-300/35 blur-2xl dark:bg-violet-400/15" />
              <button onClick={() => setLocation("/aptitude")} className="relative z-10 block w-full space-y-4 p-6 text-left transition-all duration-200 hover:bg-white/20 dark:hover:bg-slate-950/20">
                <div className="flex items-center gap-3"><GameCover game="aptitude" className="h-14 w-14 shrink-0 rounded-xl object-cover" /><div><h2 className="font-serif text-xl font-bold">Aptitude</h2><p className="text-xs text-muted-foreground">Exam-style brain quiz</p></div></div>
                <p className="text-sm leading-relaxed text-muted-foreground">Competitive-exam questions in a quick round: mental math, number series, analogies, coding-decoding, word problems, and logic puzzles. Four levels from friendly kids&apos; puzzles up to exam-level problems.</p>
              </button>
              <div className="relative z-10 px-6 pb-5 pt-1">
                <div className="grid grid-cols-2 gap-2">
                  {visibleAptitudeLevels.map((level) => <button key={level} onClick={() => launchAptitude(level)} className="flex min-h-[52px] flex-col items-center justify-center rounded-lg border border-purple-400/20 bg-purple-500/5 px-1 py-2 text-center transition-all hover:border-purple-400/40 hover:bg-purple-500/15"><span className="text-xs font-bold leading-none text-purple-700 dark:text-purple-300">{APTITUDE_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{APTITUDE_LEVELS[level].questions} questions</span></button>)}
                </div>
                <button onClick={() => setLocation("/aptitude")} className="mt-3 text-xs font-semibold text-purple-800 underline underline-offset-2 dark:text-purple-200">More options</button>
              </div>
              <FavoriteButton gameId="aptitude" className="absolute right-8 top-3 z-20" />
              <div
                className="absolute top-3 right-3 w-2 h-2 rounded-full bg-purple-400"
                title="Available"
              />
            </section>
            <section className={`group relative isolate overflow-hidden rounded-2xl border-2 border-lime-400/60 bg-gradient-to-br from-lime-100 via-emerald-50 to-green-100 text-left shadow-xl shadow-lime-500/20 ring-1 ring-inset ring-white/70 transition hover:border-lime-500/80 dark:from-lime-950/75 dark:via-emerald-950/70 dark:to-green-950/60 dark:ring-white/10 ${matchesGame("box-push") ? "" : "hidden"}`}>
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-lime-500 via-emerald-500 to-green-400" />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-emerald-300/35 blur-2xl dark:bg-emerald-400/15" />
              <button onClick={() => setLocation("/box-push")} className="relative z-10 block w-full space-y-4 p-6 text-left transition-all duration-200 hover:bg-white/20 dark:hover:bg-slate-950/20">
                <div className="flex items-center gap-3"><GameCover game="box-push" className="h-14 w-14 shrink-0 rounded-xl object-cover" /><div><h2 className="font-serif text-xl font-bold">Box Push</h2><p className="text-xs text-muted-foreground">Warehouse puzzle</p></div></div>
                <p className="text-sm leading-relaxed text-muted-foreground">A Sokoban-style warehouse: push every crate onto its target marker. You can only push, never pull — so every move has to count. Four levels from a roomy 8×8 floor up to a cramped 11×11 expert grid.</p>
              </button>
              <div className="relative z-10 px-6 pb-5 pt-1">
                <div className="grid grid-cols-2 gap-2">
                  {visibleBoxPushLevels.map((level) => <button key={level} onClick={() => launchBoxPush(level)} className="flex min-h-[52px] flex-col items-center justify-center rounded-lg border border-lime-400/20 bg-lime-500/5 px-1 py-2 text-center transition-all hover:border-lime-400/40 hover:bg-lime-500/15"><span className="text-xs font-bold leading-none text-lime-700 dark:text-lime-300">{BOX_PUSH_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{BOX_PUSH_LEVELS[level].boxes} boxes</span></button>)}
                </div>
                <button onClick={() => setLocation("/box-push")} className="mt-3 text-xs font-semibold text-lime-800 underline underline-offset-2 dark:text-lime-200">More options</button>
              </div>
              <FavoriteButton gameId="box-push" className="absolute right-8 top-3 z-20" />
              <div
                className="absolute top-3 right-3 w-2 h-2 rounded-full bg-lime-400"
                title="Available"
              />
            </section>
            <section className={`group relative isolate overflow-hidden rounded-2xl border-2 border-cyan-400/60 bg-gradient-to-br from-cyan-100 via-sky-50 to-blue-100 text-left shadow-xl shadow-cyan-500/20 ring-1 ring-inset ring-white/70 transition hover:border-cyan-500/80 dark:from-cyan-950/75 dark:via-sky-950/70 dark:to-blue-950/60 dark:ring-white/10 ${matchesGame("liquid-tube") ? "" : "hidden"}`}>
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-cyan-500 via-sky-500 to-blue-400" />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-sky-300/35 blur-2xl dark:bg-sky-400/15" />
              <button onClick={() => setLocation("/liquid-tube")} className="relative z-10 block w-full space-y-4 p-6 text-left transition-all duration-200 hover:bg-white/20 dark:hover:bg-slate-950/20">
                <div className="flex items-center gap-3"><GameCover game="liquid-tube" className="h-14 w-14 shrink-0 rounded-xl object-cover" /><div><h2 className="font-serif text-xl font-bold">Liquid Tube</h2><p className="text-xs text-muted-foreground">Water-sort puzzle</p></div></div>
                <p className="text-sm leading-relaxed text-muted-foreground">A classic water-sort challenge: pour colored liquid between tubes, but only onto a matching color or an empty tube. Group every color into its own vessel across four levels from a gentle 3-color board to a brain-melting 6-color expert set.</p>
              </button>
              <div className="relative z-10 px-6 pb-5 pt-1">
                <div className="grid grid-cols-2 gap-2">
                  {visibleLiquidTubeLevels.map((level) => <button key={level} onClick={() => launchLiquidTube(level)} className="flex min-h-[52px] flex-col items-center justify-center rounded-lg border border-cyan-400/20 bg-cyan-500/5 px-1 py-2 text-center transition-all hover:border-cyan-400/40 hover:bg-cyan-500/15"><span className="text-xs font-bold leading-none text-cyan-700 dark:text-cyan-300">{LIQUID_TUBE_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{LIQUID_TUBE_LEVELS[level].colors} colors</span></button>)}
                </div>
                <button onClick={() => setLocation("/liquid-tube")} className="mt-3 text-xs font-semibold text-cyan-800 underline underline-offset-2 dark:text-cyan-200">More options</button>
              </div>
              <FavoriteButton gameId="liquid-tube" className="absolute right-8 top-3 z-20" />
              <div
                className="absolute top-3 right-3 w-2 h-2 rounded-full bg-cyan-400"
                title="Available"
              />
            </section>
            <section className={`group relative isolate overflow-hidden rounded-2xl border-2 border-pink-400/60 bg-gradient-to-br from-pink-100 via-rose-50 to-fuchsia-100 text-left shadow-xl shadow-pink-500/20 ring-1 ring-inset ring-white/70 transition hover:border-pink-500/80 dark:from-pink-950/75 dark:via-rose-950/70 dark:to-fuchsia-950/60 dark:ring-white/10 ${matchesGame("ball-sort") ? "" : "hidden"}`}>
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-pink-500 via-rose-500 to-fuchsia-400" />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-rose-300/35 blur-2xl dark:bg-rose-400/15" />
              <button onClick={() => setLocation("/ball-sort")} className="relative z-10 block w-full space-y-4 p-6 text-left transition-all duration-200 hover:bg-white/20 dark:hover:bg-slate-950/20">
                <div className="flex items-center gap-3"><GameCover game="ball-sort" className="h-14 w-14 shrink-0 rounded-xl object-cover" /><div><h2 className="font-serif text-xl font-bold">Ball Sort</h2><p className="text-xs text-muted-foreground">Ball-sort puzzle</p></div></div>
                <p className="text-sm leading-relaxed text-muted-foreground">The water-sort classic with a twist: colored balls stack inside clear tubes. Move the top run of matching balls onto a tube of the same color or an empty one, and gather every color into its own vessel across four levels.</p>
              </button>
              <div className="relative z-10 px-6 pb-5 pt-1">
                <div className="grid grid-cols-2 gap-2">
                  {visibleBallSortLevels.map((level) => <button key={level} onClick={() => launchBallSort(level)} className="flex min-h-[52px] flex-col items-center justify-center rounded-lg border border-pink-400/20 bg-pink-500/5 px-1 py-2 text-center transition-all hover:border-pink-400/40 hover:bg-pink-500/15"><span className="text-xs font-bold leading-none text-pink-700 dark:text-pink-300">{BALL_SORT_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{BALL_SORT_LEVELS[level].colors} colors · {BALL_SORT_LEVELS[level].tubes} tubes</span></button>)}
                </div>
                <button onClick={() => setLocation("/ball-sort")} className="mt-3 text-xs font-semibold text-pink-800 underline underline-offset-2 dark:text-pink-200">More options</button>
              </div>
              <FavoriteButton gameId="ball-sort" className="absolute right-8 top-3 z-20" />
              <div
                className="absolute top-3 right-3 w-2 h-2 rounded-full bg-pink-400"
                title="Available"
              />
            </section>
            <section className={`group relative isolate overflow-hidden rounded-2xl border-2 border-rose-400/60 bg-gradient-to-br from-rose-100 via-pink-50 to-fuchsia-100 text-left shadow-xl shadow-rose-500/20 ring-1 ring-inset ring-white/70 transition hover:border-rose-500/80 dark:from-rose-950/75 dark:via-pink-950/70 dark:to-fuchsia-950/60 dark:ring-white/10 ${matchesGame("color-loops") ? "" : "hidden"}`}>
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-rose-500 via-pink-500 to-fuchsia-400" />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-pink-300/35 blur-2xl dark:bg-pink-400/15" />
              <button onClick={() => setLocation("/color-loops")} className="relative z-10 block w-full space-y-4 p-6 text-left transition-all duration-200 hover:bg-white/20 dark:hover:bg-slate-950/20">
                <div className="flex items-center gap-3"><GameCover game="color-loops" className="h-14 w-14 shrink-0 rounded-xl object-cover" /><div><h2 className="font-serif text-xl font-bold">Color Loops</h2><p className="text-xs text-muted-foreground">Connect-the-dots puzzle</p></div></div>
                <p className="text-sm leading-relaxed text-muted-foreground">A Flow Free style challenge: drag a path from each colored dot to its twin without crossings — and cover every single cell to win. Four board sizes from a gentle 5×5 three-pair warm-up to a dense 8×8 six-color expert grid.</p>
              </button>
              <div className="relative z-10 px-6 pb-5 pt-1">
                <div className="grid grid-cols-2 gap-2">
                  {visibleColorLoopsLevels.map((level) => <button key={level} onClick={() => launchColorLoops(level)} className="flex min-h-[52px] flex-col items-center justify-center rounded-lg border border-rose-400/20 bg-rose-500/5 px-1 py-2 text-center transition-all hover:border-rose-400/40 hover:bg-rose-500/15"><span className="text-xs font-bold leading-none text-rose-700 dark:text-rose-300">{COLOR_LOOPS_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{COLOR_LOOPS_LEVELS[level].size}×{COLOR_LOOPS_LEVELS[level].size} · {COLOR_LOOPS_LEVELS[level].pairs} pairs</span></button>)}
                </div>
                <button onClick={() => setLocation("/color-loops")} className="mt-3 text-xs font-semibold text-rose-800 underline underline-offset-2 dark:text-rose-200">More options</button>
              </div>
              <FavoriteButton gameId="color-loops" className="absolute right-8 top-3 z-20" />
              <div
                className="absolute top-3 right-3 w-2 h-2 rounded-full bg-rose-400"
                title="Available"
              />
            </section>
            <section className={`group relative isolate overflow-hidden rounded-2xl border-2 border-rose-400/60 bg-gradient-to-br from-rose-100 via-orange-50 to-amber-100 text-left shadow-xl shadow-rose-500/20 ring-1 ring-inset ring-white/70 transition hover:border-rose-500/80 dark:from-rose-950/75 dark:via-orange-950/70 dark:to-amber-950/60 dark:ring-white/10 ${matchesGame("color-balls") ? "" : "hidden"}`}>
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-rose-500 via-orange-400 to-amber-400" />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-orange-300/35 blur-2xl dark:bg-orange-400/15" />
              <button onClick={() => setLocation("/color-balls")} className="relative z-10 block w-full space-y-4 p-6 text-left transition-all duration-200 hover:bg-white/20 dark:hover:bg-slate-950/20">
                <div className="flex items-center gap-3"><GameCover game="color-balls" className="h-14 w-14 shrink-0 rounded-xl object-cover" /><div><h2 className="font-serif text-xl font-bold">Color Balls</h2><p className="text-xs text-muted-foreground">Pop groups puzzle</p></div></div>
                <p className="text-sm leading-relaxed text-muted-foreground">A same-color group puzzle: tap two or more connected balls to pop them. Remaining balls drop down and empty columns slide together until no matching neighbors remain — clear the whole board for the big bonus, from a gentle 8×8 four-color board to a dense 12×14 seven-color expert grid.</p>
              </button>
              <div className="relative z-10 px-6 pb-5 pt-1">
                <div className="grid grid-cols-2 gap-2">
                  {visibleColorBallsLevels.map((level) => <button key={level} onClick={() => launchColorBalls(level)} className="flex min-h-[52px] flex-col items-center justify-center rounded-lg border border-rose-400/20 bg-rose-500/5 px-1 py-2 text-center transition-all hover:border-rose-400/40 hover:bg-rose-500/15"><span className="text-xs font-bold leading-none text-rose-700 dark:text-rose-300">{COLOR_BALLS_LEVELS_BY_ID[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{COLOR_BALLS_LEVELS_BY_ID[level].cols}×{COLOR_BALLS_LEVELS_BY_ID[level].rows} · {COLOR_BALLS_LEVELS_BY_ID[level].colors} colors</span></button>)}
                </div>
                <button onClick={() => setLocation("/color-balls")} className="mt-3 text-xs font-semibold text-rose-800 underline underline-offset-2 dark:text-rose-200">More options</button>
              </div>
              <FavoriteButton gameId="color-balls" className="absolute right-8 top-3 z-20" />
              <div
                className="absolute top-3 right-3 w-2 h-2 rounded-full bg-rose-400"
                title="Available"
              />
            </section>
            <section className={`group relative isolate overflow-hidden rounded-2xl border-2 border-amber-400/60 bg-gradient-to-br from-amber-100 via-orange-50 to-yellow-100 text-left shadow-xl shadow-amber-500/20 ring-1 ring-inset ring-white/70 transition hover:border-amber-500/80 dark:from-amber-950/75 dark:via-orange-950/70 dark:to-yellow-950/60 dark:ring-white/10 ${matchesGame("crossword") ? "" : "hidden"}`}>
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-amber-500 via-orange-500 to-yellow-400" />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-orange-300/35 blur-2xl dark:bg-orange-400/15" />
              <button onClick={() => setLocation("/crossword")} className="relative z-10 block w-full space-y-4 p-6 text-left transition-all duration-200 hover:bg-white/20 dark:hover:bg-slate-950/20">
                <div className="flex items-center gap-3"><GameCover game="crossword" className="h-14 w-14 shrink-0 rounded-xl object-cover" /><div><h2 className="font-serif text-xl font-bold">Crossword</h2><p className="text-xs text-muted-foreground">Word puzzle</p></div></div>
                <p className="text-sm leading-relaxed text-muted-foreground">A classic crossword reimagined: every game generates a fresh numbered grid with intersecting words and clues. Read across left to right and down top to bottom — Hard and Expert also hide right-to-left and bottom-to-top entries. Use hints when a clue stumps you.</p>
              </button>
              <div className="relative z-10 px-6 pb-5 pt-1">
                <div className="grid grid-cols-2 gap-2">
                  {visibleCrosswordLevels.map((level) => <button key={level} onClick={() => launchCrossword(level)} className="flex min-h-[52px] flex-col items-center justify-center rounded-lg border border-amber-400/20 bg-amber-500/5 px-1 py-2 text-center transition-all hover:border-amber-400/40 hover:bg-amber-500/15"><span className="text-xs font-bold leading-none text-amber-700 dark:text-amber-300">{CROSSWORD_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{CROSSWORD_LEVELS[level].size}×{CROSSWORD_LEVELS[level].size} · {CROSSWORD_LEVELS[level].targetWords} words</span></button>)}
                </div>
                <button onClick={() => setLocation("/crossword")} className="mt-3 text-xs font-semibold text-amber-800 underline underline-offset-2 dark:text-amber-200">More options</button>
              </div>
              <FavoriteButton gameId="crossword" className="absolute right-8 top-3 z-20" />
              <div
                className="absolute top-3 right-3 w-2 h-2 rounded-full bg-amber-400"
                title="Available"
              />
            </section>
            <section className={`group relative isolate overflow-hidden rounded-2xl border-2 border-emerald-400/60 bg-gradient-to-br from-emerald-100 via-teal-50 to-cyan-100 text-left shadow-xl shadow-emerald-500/20 ring-1 ring-inset ring-white/70 transition hover:border-emerald-500/80 dark:from-emerald-950/75 dark:via-teal-950/70 dark:to-cyan-950/60 dark:ring-white/10 ${matchesGame("number-search") ? "" : "hidden"}`}>
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-400" />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-teal-300/35 blur-2xl dark:bg-teal-400/15" />
              <div aria-hidden="true" className="pointer-events-none absolute right-4 top-3 grid h-24 w-24 rotate-6 grid-cols-3 overflow-hidden rounded-xl border border-emerald-400/15 bg-white/15 opacity-60 dark:bg-white/5">{["4", "7", "1", "9", "0", "3", "8", "2", "5"].map((digit, index) => <span key={index} className="flex items-center justify-center border border-emerald-400/10 text-sm font-black text-emerald-700/25 dark:text-emerald-200/20">{digit}</span>)}</div>
              <button onClick={() => setLocation("/number-search")} className="relative z-10 block w-full space-y-4 p-6 text-left transition-all duration-200 hover:bg-white/20 dark:hover:bg-slate-950/20">
                <div className="flex items-center gap-3"><GameCover game="number-search" className="h-14 w-14 shrink-0 rounded-xl object-cover" /><div><h2 className="font-serif text-xl font-bold">Number Search</h2><p className="text-xs text-muted-foreground">Hidden sequence puzzle</p></div></div>
                <p className="text-sm leading-relaxed text-muted-foreground">Find hidden number sequences in a 0–9 grid — drag from the first digit to the last to mark each one. Easy and Medium hide sequences left-to-right and top-to-bottom; Hard and Expert use all eight directions. Four levels, daily challenges and duels.</p>
              </button>
              <div className="relative z-10 px-6 pb-5 pt-1">
                <div className="grid grid-cols-2 gap-2">
                  {visibleNumberSearchLevels.map((level) => <button key={level} onClick={() => launchNumberSearch(level)} className="flex min-h-[52px] flex-col items-center justify-center rounded-lg border border-emerald-400/20 bg-emerald-500/5 px-1 py-2 text-center transition-all hover:border-emerald-400/40 hover:bg-emerald-500/15"><span className="text-xs font-bold leading-none text-emerald-700 dark:text-emerald-300">{NUMBER_SEARCH_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{NUMBER_SEARCH_LEVELS[level].size}×{NUMBER_SEARCH_LEVELS[level].size} · {NUMBER_SEARCH_LEVELS[level].sequenceCount} sequences</span></button>)}
                </div>
                <button onClick={() => setLocation("/number-search")} className="mt-3 text-xs font-semibold text-emerald-800 underline underline-offset-2 dark:text-emerald-200">More options</button>
              </div>
              <FavoriteButton gameId="number-search" className="absolute right-8 top-3 z-20" />
              <div
                className="absolute top-3 right-3 w-2 h-2 rounded-full bg-emerald-400"
                title="Available"
              />
            </section>
            <section className={`group relative isolate overflow-hidden rounded-2xl border-2 border-indigo-400/60 bg-gradient-to-br from-indigo-100 via-violet-50 to-fuchsia-100 text-left shadow-xl shadow-indigo-500/20 ring-1 ring-inset ring-white/70 transition hover:border-indigo-500/80 dark:from-indigo-950/75 dark:via-violet-950/70 dark:to-fuchsia-950/60 dark:ring-white/10 ${matchesGame("number-path") ? "" : "hidden"}`}>
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-400" />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-violet-300/35 blur-2xl dark:bg-violet-400/15" />
              <div aria-hidden="true" className="pointer-events-none absolute right-4 top-3 grid h-24 w-24 rotate-6 grid-cols-3 gap-1 overflow-hidden rounded-xl border border-indigo-400/15 bg-white/15 p-1.5 opacity-60 dark:bg-white/5">{[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => <span key={n} className="flex items-center justify-center rounded-full bg-indigo-500/15 text-sm font-black text-indigo-700/35 dark:text-indigo-200/25">{n}</span>)}</div>
              <button onClick={() => setLocation("/number-path")} className="relative z-10 block w-full space-y-4 p-6 text-left transition-all duration-200 hover:bg-white/20 dark:hover:bg-slate-950/20">
                <div className="flex items-center gap-3"><GameCover game="number-path" className="h-14 w-14 shrink-0 rounded-xl object-cover" /><div><h2 className="font-serif text-xl font-bold">Number Path</h2><p className="text-xs text-muted-foreground">Number line puzzle</p></div></div>
                <p className="text-sm leading-relaxed text-muted-foreground">Draw one continuous path that starts on 1, visits every number in order, and covers every cell of the grid exactly once. Click any path cell to cut back and redraw — four levels, daily challenges and duels.</p>
              </button>
              <div className="relative z-10 px-6 pb-5 pt-1">
                <div className="grid grid-cols-2 gap-2">
                  {visibleNumberPathLevels.map((level) => <button key={level} onClick={() => launchNumberPath(level)} className="flex min-h-[52px] flex-col items-center justify-center rounded-lg border border-indigo-400/20 bg-indigo-500/5 px-1 py-2 text-center transition-all hover:border-indigo-400/40 hover:bg-indigo-500/15"><span className="text-xs font-bold leading-none text-indigo-700 dark:text-indigo-300">{NUMBER_PATH_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{NUMBER_PATH_LEVELS[level].description}</span></button>)}
                </div>
                <button onClick={() => setLocation("/number-path")} className="mt-3 text-xs font-semibold text-indigo-800 underline underline-offset-2 dark:text-indigo-200">More options</button>
              </div>
              <FavoriteButton gameId="number-path" className="absolute right-8 top-3 z-20" />
              <div
                className="absolute top-3 right-3 w-2 h-2 rounded-full bg-indigo-400"
                title="Available"
              />
            </section>
            <section className={`group relative isolate overflow-hidden rounded-2xl border-2 border-purple-400/60 bg-gradient-to-br from-purple-100 via-fuchsia-50 to-violet-100 text-left shadow-xl shadow-purple-500/20 ring-1 ring-inset ring-white/70 transition hover:border-purple-500/80 dark:from-purple-950/75 dark:via-fuchsia-950/70 dark:to-violet-950/60 dark:ring-white/10 ${matchesGame("color-connect") ? "" : "hidden"}`}>
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-purple-500 via-fuchsia-500 to-violet-400" />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-fuchsia-300/35 blur-2xl dark:bg-fuchsia-400/15" />
              <div aria-hidden="true" className="pointer-events-none absolute right-4 top-3 grid h-24 w-24 rotate-6 grid-cols-4 gap-1.5 overflow-hidden rounded-xl border border-purple-400/15 bg-white/15 p-2 opacity-60 dark:bg-white/5">{[0, 1, 2, 3, 4, 5, 6, 7].map((n) => <span key={n} className={`rounded-full ${n % 4 === 0 ? "bg-red-500/30" : n % 4 === 1 ? "bg-blue-500/30" : n % 4 === 2 ? "bg-emerald-500/30" : "bg-amber-500/30"}`} />)}</div>
              <button onClick={() => setLocation("/color-connect")} className="relative z-10 block w-full space-y-4 p-6 text-left transition-all duration-200 hover:bg-white/20 dark:hover:bg-slate-950/20">
                <div className="flex items-center gap-3"><GameCover game="color-connect" className="h-14 w-14 shrink-0 rounded-xl object-cover" /><div><h2 className="font-serif text-xl font-bold">Color Connect</h2><p className="text-xs text-muted-foreground">Free-style connect</p></div></div>
                <p className="text-sm leading-relaxed text-muted-foreground">Draw free-style lines between matching colored dots arranged along opposite edges — top and bottom or left and right — without crossing another color line. Four levels grow from 4 to 7 color pairs, with daily challenges and duels.</p>
              </button>
              <div className="relative z-10 px-6 pb-5 pt-1">
                <div className="grid grid-cols-2 gap-2">
                  {visibleColorConnectLevels.map((level) => <button key={level} onClick={() => launchColorConnect(level)} className="flex min-h-[52px] flex-col items-center justify-center rounded-lg border border-purple-400/20 bg-purple-500/5 px-1 py-2 text-center transition-all hover:border-purple-400/40 hover:bg-purple-500/15"><span className="text-xs font-bold leading-none text-purple-700 dark:text-purple-300">{COLOR_CONNECT_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{COLOR_CONNECT_LEVELS[level].description}</span></button>)}
                </div>
                <button onClick={() => setLocation("/color-connect")} className="mt-3 text-xs font-semibold text-purple-800 underline underline-offset-2 dark:text-purple-200">More options</button>
              </div>
              <FavoriteButton gameId="color-connect" className="absolute right-8 top-3 z-20" />
              <div
                className="absolute top-3 right-3 w-2 h-2 rounded-full bg-purple-400"
                title="Available"
              />
            </section>
            <section className={`group relative isolate overflow-hidden rounded-2xl border-2 border-rose-400/60 bg-gradient-to-br from-rose-100 via-pink-50 to-amber-100 text-left shadow-xl shadow-rose-500/20 ring-1 ring-inset ring-white/70 transition hover:border-rose-500/80 dark:from-rose-950/75 dark:via-pink-950/70 dark:to-amber-950/60 dark:ring-white/10 ${matchesGame("mastermind") ? "" : "hidden"}`}>
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-rose-500 via-pink-500 to-amber-400" />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-pink-300/35 blur-2xl dark:bg-pink-400/15" />
              <button onClick={() => setLocation("/mastermind")} className="relative z-10 block w-full space-y-4 p-6 text-left transition-all duration-200 hover:bg-white/20 dark:hover:bg-slate-950/20">
                <div className="flex items-center gap-3"><GameCover game="mastermind" className="h-14 w-14 shrink-0 rounded-xl object-cover" /><div><h2 className="font-serif text-xl font-bold">Mastermind</h2><p className="text-xs text-muted-foreground">Code-breaking puzzle</p></div></div>
                <p className="text-sm leading-relaxed text-muted-foreground">Guess the hidden ordered code and use exact and misplaced feedback to crack it before your tries run out. Choose numbers, colors, letters, or icons — four levels, daily challenges and duels.</p>
              </button>
              <div className="relative z-10 px-6 pb-5 pt-1">
                <div className="grid grid-cols-2 gap-2">
                  {visibleMastermindLevels.map((level) => <button key={level} onClick={() => launchMastermind(level)} className="flex min-h-[52px] flex-col items-center justify-center rounded-lg border border-rose-400/20 bg-rose-500/5 px-1 py-2 text-center transition-all hover:border-rose-400/40 hover:bg-rose-500/15"><span className="text-xs font-bold leading-none text-rose-700 dark:text-rose-300">{MASTERMIND_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{MASTERMIND_LEVELS[level].description}</span></button>)}
                </div>
                <button onClick={() => setLocation("/mastermind")} className="mt-3 text-xs font-semibold text-rose-800 underline underline-offset-2 dark:text-rose-200">More options</button>
              </div>
              <FavoriteButton gameId="mastermind" className="absolute right-8 top-3 z-20" />
              <div
                className="absolute top-3 right-3 w-2 h-2 rounded-full bg-rose-400"
                title="Available"
              />
            </section>
            {/* Shikaku quick launch */}
            <section className={`group relative isolate overflow-hidden rounded-2xl border-2 border-cyan-400/60 bg-gradient-to-br from-cyan-100 via-sky-50 to-blue-100 text-left shadow-xl shadow-cyan-500/20 ring-1 ring-inset ring-white/70 transition hover:border-cyan-500/80 dark:from-cyan-950/75 dark:via-sky-950/70 dark:to-blue-950/60 dark:ring-white/10 ${matchesGame("shikaku") ? "" : "hidden"}`}>
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-cyan-500 via-sky-500 to-blue-400" />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-cyan-300/35 blur-2xl dark:bg-cyan-400/15" />
              <button onClick={() => setLocation("/shikaku")} className="relative z-10 block w-full space-y-4 p-6 text-left transition-all duration-200 hover:bg-white/20 dark:hover:bg-slate-950/20">
                <div className="flex items-center gap-3"><GameCover game="shikaku" className="h-14 w-14 shrink-0 rounded-xl object-cover" /><div><h2 className="font-serif text-xl font-bold">Shikaku</h2><p className="text-xs text-muted-foreground">Tile the grid with numbered rectangles</p></div></div>
                <p className="text-sm leading-relaxed text-muted-foreground">Divide the grid into rectangles so each one contains exactly one number and matches its area. Four grids grow from 5×5 up to 8×8.</p>
              </button>
              <div className="relative z-10 px-6 pb-5 pt-1">
                <div className="grid grid-cols-2 gap-2">
                  {visibleShikakuLevels.map((level) => <button key={level} onClick={() => launchShikaku(level)} className="flex min-h-[52px] flex-col items-center justify-center rounded-lg border border-cyan-400/20 bg-cyan-500/5 px-1 py-2 text-center transition-all hover:border-cyan-400/40 hover:bg-cyan-500/15"><span className="text-xs font-bold leading-none text-cyan-700 dark:text-cyan-300">{SHIKAKU_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{SHIKAKU_LEVELS[level].size}×{SHIKAKU_LEVELS[level].size}</span></button>)}
                </div>
                <button onClick={() => setLocation("/shikaku")} className="mt-3 text-xs font-semibold text-cyan-800 underline underline-offset-2 dark:text-cyan-200">More options</button>
              </div>
              <FavoriteButton gameId="shikaku" className="absolute right-8 top-3 z-20" />
              <div
                className="absolute top-3 right-3 w-2 h-2 rounded-full bg-cyan-400"
                title="Available"
              />
            </section>
            <section className={`group relative isolate overflow-hidden rounded-2xl border-2 border-indigo-400/60 bg-gradient-to-br from-indigo-100 via-violet-50 to-purple-100 text-left shadow-xl shadow-indigo-500/20 ring-1 ring-inset ring-white/70 transition hover:border-indigo-500/80 dark:from-indigo-950/75 dark:via-violet-950/70 dark:to-purple-950/60 dark:ring-white/10 ${matchesGame("tens") ? "" : "hidden"}`}>
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-indigo-500 via-violet-500 to-purple-400" />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-violet-300/35 blur-2xl dark:bg-violet-400/15" />
              <button onClick={() => setLocation("/tens")} className="relative z-10 block w-full space-y-4 p-6 text-left transition-all duration-200 hover:bg-white/20 dark:hover:bg-slate-950/20">
                <div className="flex items-center gap-3"><GameCover game="tens" className="h-14 w-14 shrink-0 rounded-xl object-cover" /><div><h2 className="font-serif text-xl font-bold">Tens</h2><p className="text-xs text-muted-foreground">Make 10 puzzle</p></div></div>
                <p className="text-sm leading-relaxed text-muted-foreground">A number-path puzzle: tap adjacent digits 1–9 to build a continuous chain that totals exactly 10, then watch it clear as tiles fall and empty columns slide together. One shuffle per game rescues a locked board — from a gentle 6×6 grid to a dense 10×12 expert board.</p>
              </button>
              <div className="relative z-10 px-6 pb-5 pt-1">
                <div className="grid grid-cols-2 gap-2">
                  {visibleTensLevels.map((level) => <button key={level} onClick={() => launchTens(level)} className="flex min-h-[52px] flex-col items-center justify-center rounded-lg border border-indigo-400/20 bg-indigo-500/5 px-1 py-2 text-center transition-all hover:border-indigo-400/40 hover:bg-indigo-500/15"><span className="text-xs font-bold leading-none text-indigo-700 dark:text-indigo-300">{TENS_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{TENS_LEVELS[level].cols}×{TENS_LEVELS[level].rows} · numbers 1–9</span></button>)}
                </div>
                <button onClick={() => setLocation("/tens")} className="mt-3 text-xs font-semibold text-indigo-800 underline underline-offset-2 dark:text-indigo-200">More options</button>
              </div>
              <FavoriteButton gameId="tens" className="absolute right-8 top-3 z-20" />
              <div
                className="absolute top-3 right-3 w-2 h-2 rounded-full bg-indigo-400"
                title="Available"
              />
            </section>
            <section className={`group relative isolate overflow-hidden rounded-2xl border-2 border-violet-400/60 bg-gradient-to-br from-violet-100 via-purple-50 to-fuchsia-100 text-left shadow-xl shadow-violet-500/20 ring-1 ring-inset ring-white/70 transition hover:border-violet-500/80 dark:from-violet-950/75 dark:via-purple-950/70 dark:to-fuchsia-950/60 dark:ring-white/10 ${matchesGame("color-fill") ? "" : "hidden"}`}>
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-violet-500 via-purple-500 to-fuchsia-400" />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-purple-300/35 blur-2xl dark:bg-purple-400/15" />
              <button onClick={() => setLocation("/color-fill")} className="relative z-10 block w-full space-y-4 p-6 text-left transition-all duration-200 hover:bg-white/20 dark:hover:bg-slate-950/20">
                <div className="flex items-center gap-3"><GameCover game="color-fill" className="h-14 w-14 shrink-0 rounded-xl object-cover" /><div><h2 className="font-serif text-xl font-bold">Color Fill</h2><p className="text-xs text-muted-foreground">Flood-fill puzzle</p></div></div>
                <p className="text-sm leading-relaxed text-muted-foreground">A region-growing puzzle: every numbered cell seeds a color that must flood exactly that many cells — up, down, left, and right — without exceeding its count. Fill the whole grid to win, from a gentle 5×5 four-color warm-up to a dense 8×8 seven-color expert board.</p>
              </button>
              <div className="relative z-10 px-6 pb-5 pt-1">
                <div className="grid grid-cols-2 gap-2">
                  {visibleColorFillLevels.map((level) => <button key={level} onClick={() => launchColorFill(level)} className="flex min-h-[52px] flex-col items-center justify-center rounded-lg border border-violet-400/20 bg-violet-500/5 px-1 py-2 text-center transition-all hover:border-violet-400/40 hover:bg-violet-500/15"><span className="text-xs font-bold leading-none text-violet-700 dark:text-violet-300">{COLOR_FILL_LEVELS_BY_ID[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{COLOR_FILL_LEVELS_BY_ID[level].size}×{COLOR_FILL_LEVELS_BY_ID[level].size} · {COLOR_FILL_LEVELS_BY_ID[level].colors} colors</span></button>)}
                </div>
                <button onClick={() => setLocation("/color-fill")} className="mt-3 text-xs font-semibold text-violet-800 underline underline-offset-2 dark:text-violet-200">More options</button>
              </div>
              <FavoriteButton gameId="color-fill" className="absolute right-8 top-3 z-20" />
              <div
                className="absolute top-3 right-3 w-2 h-2 rounded-full bg-violet-400"
                title="Available"
              />
            </section>
            <section className={`group relative isolate overflow-hidden rounded-2xl border-2 border-violet-400/60 bg-gradient-to-br from-violet-100 via-purple-50 to-fuchsia-100 text-left shadow-xl shadow-violet-500/20 ring-1 ring-inset ring-white/70 transition hover:border-violet-500/80 dark:from-violet-950/75 dark:via-purple-950/70 dark:to-fuchsia-950/60 dark:ring-white/10 ${matchesGame("ring-sort") ? "" : "hidden"}`}>
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-violet-500 via-purple-500 to-fuchsia-400" />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-purple-300/35 blur-2xl dark:bg-purple-400/15" />
              <button onClick={() => setLocation("/ring-sort")} className="relative z-10 block w-full space-y-4 p-6 text-left transition-all duration-200 hover:bg-white/20 dark:hover:bg-slate-950/20">
                <div className="flex items-center gap-3"><GameCover game="ring-sort" className="h-14 w-14 shrink-0 rounded-xl object-cover" /><div><h2 className="font-serif text-xl font-bold">Ring Sort</h2><p className="text-xs text-muted-foreground">Ring-sort puzzle</p></div></div>
                <p className="text-sm leading-relaxed text-muted-foreground">A classic peg puzzle: slide the top ring of one peg onto another — but only onto a matching color or an empty peg. Gather each color onto its own peg to win. Four board sizes from a gentle three-color starter to a brain-melting six-color expert layout.</p>
              </button>
              <div className="relative z-10 px-6 pb-5 pt-1">
                <div className="grid grid-cols-2 gap-2">
                  {visibleRingSortLevels.map((level) => <button key={level} onClick={() => launchRingSort(level)} className="flex min-h-[52px] flex-col items-center justify-center rounded-lg border border-violet-400/20 bg-violet-500/5 px-1 py-2 text-center transition-all hover:border-violet-400/40 hover:bg-violet-500/15"><span className="text-xs font-bold leading-none text-violet-700 dark:text-violet-300">{RING_SORT_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{RING_SORT_LEVELS[level].colors} colors · {RING_SORT_LEVELS[level].pegs} pegs</span></button>)}
                </div>
                <button onClick={() => setLocation("/ring-sort")} className="mt-3 text-xs font-semibold text-violet-800 underline underline-offset-2 dark:text-violet-200">More options</button>
              </div>
              <FavoriteButton gameId="ring-sort" className="absolute right-8 top-3 z-20" />
              <div
                className="absolute top-3 right-3 w-2 h-2 rounded-full bg-violet-400"
                title="Available"
              />
            </section>
            {BOLT_SORT_VISIBLE && (
            <section className={`group relative isolate overflow-hidden rounded-2xl border-2 border-orange-400/60 bg-gradient-to-br from-orange-100 via-amber-50 to-yellow-100 text-left shadow-xl shadow-orange-500/20 ring-1 ring-inset ring-white/70 transition hover:border-orange-500/80 dark:from-orange-950/75 dark:via-amber-950/70 dark:to-yellow-950/60 dark:ring-white/10 ${matchesGame("bolt-sort") ? "" : "hidden"}`}>
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-orange-500 via-amber-500 to-yellow-400" />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-amber-300/35 blur-2xl dark:bg-amber-400/15" />
              <button onClick={() => setLocation("/bolt-sort")} className="relative z-10 block w-full space-y-4 p-6 text-left transition-all duration-200 hover:bg-white/20 dark:hover:bg-slate-950/20">
                <div className="flex items-center gap-3"><GameCover game="bolt-sort" className="h-14 w-14 shrink-0 rounded-xl object-cover" /><div><h2 className="font-serif text-xl font-bold">Bolt Sort</h2><p className="text-xs text-muted-foreground">Bolt-sort puzzle</p></div></div>
                <p className="text-sm leading-relaxed text-muted-foreground">A workshop peg puzzle: stack colored bolts and nuts onto pegs — but only onto a matching color or an empty peg. Sort every color onto its own peg to win. Four board sizes from a gentle three-color starter to a brain-melting six-color expert layout.</p>
              </button>
              <div className="relative z-10 px-6 pb-5 pt-1">
                <div className="grid grid-cols-2 gap-2">
                  {visibleBoltSortLevels.map((level) => <button key={level} onClick={() => launchBoltSort(level)} className="flex min-h-[52px] flex-col items-center justify-center rounded-lg border border-orange-400/20 bg-orange-500/5 px-1 py-2 text-center transition-all hover:border-orange-400/40 hover:bg-orange-500/15"><span className="text-xs font-bold leading-none text-orange-700 dark:text-orange-300">{BOLT_SORT_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{BOLT_SORT_LEVELS[level].colors} colors · {BOLT_SORT_LEVELS[level].pegs} pegs</span></button>)}
                </div>
                <button onClick={() => setLocation("/bolt-sort")} className="mt-3 text-xs font-semibold text-orange-800 underline underline-offset-2 dark:text-orange-200">More options</button>
              </div>
              <FavoriteButton gameId="bolt-sort" className="absolute right-8 top-3 z-20" />
              <div
                className="absolute top-3 right-3 w-2 h-2 rounded-full bg-orange-400"
                title="Available"
              />
            </section>
            )}
            <section className={`group relative isolate overflow-hidden rounded-2xl border-2 border-red-400/60 bg-gradient-to-br from-red-100 via-rose-50 to-orange-100 text-left shadow-xl shadow-red-500/20 ring-1 ring-inset ring-white/70 transition hover:border-red-500/80 dark:from-red-950/75 dark:via-rose-950/70 dark:to-orange-950/60 dark:ring-white/10 ${matchesGame("traffic-jam") ? "" : "hidden"}`}>
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-red-500 via-rose-500 to-orange-400" />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-rose-300/35 blur-2xl dark:bg-rose-400/15" />
              <button onClick={() => setLocation("/traffic-jam")} className="relative z-10 block w-full space-y-4 p-6 text-left transition-all duration-200 hover:bg-white/20 dark:hover:bg-slate-950/20">
                <div className="flex items-center gap-3"><GameCover game="traffic-jam" className="h-14 w-14 shrink-0 rounded-xl object-cover" /><div><h2 className="font-serif text-xl font-bold">Traffic Jam</h2><p className="text-xs text-muted-foreground">Traffic-jam puzzle</p></div></div>
                <p className="text-sm leading-relaxed text-muted-foreground">A Rush Hour-style parking puzzle: cars are parked bumper-to-bumper and can only slide along their own lane — they never turn. Clear the exit lanes and drive every last vehicle off the board. Four board sizes from a gentle 5×5 starter to a gridlocked 7×7 expert jam.</p>
              </button>
              <div className="relative z-10 px-6 pb-5 pt-1">
                <div className="grid grid-cols-2 gap-2">
                  {visibleTrafficJamLevels.map((level) => <button key={level} onClick={() => launchTrafficJam(level)} className="flex min-h-[52px] flex-col items-center justify-center rounded-lg border border-red-400/20 bg-red-500/5 px-1 py-2 text-center transition-all hover:border-red-400/40 hover:bg-red-500/15"><span className="text-xs font-bold leading-none text-red-700 dark:text-red-300">{TRAFFIC_JAM_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{TRAFFIC_JAM_LEVELS[level].size}×{TRAFFIC_JAM_LEVELS[level].size} · {TRAFFIC_JAM_LEVELS[level].cars} cars</span></button>)}
                </div>
                <button onClick={() => setLocation("/traffic-jam")} className="mt-3 text-xs font-semibold text-red-800 underline underline-offset-2 dark:text-red-200">More options</button>
              </div>
              <FavoriteButton gameId="traffic-jam" className="absolute right-8 top-3 z-20" />
              <div
                className="absolute top-3 right-3 w-2 h-2 rounded-full bg-red-400"
                title="Available"
              />
            </section>
            <section className={`group relative isolate overflow-hidden rounded-2xl border-2 border-orange-400/60 bg-gradient-to-br from-orange-100 via-amber-50 to-orange-100 text-left shadow-xl shadow-orange-500/20 ring-1 ring-inset ring-white/70 transition hover:border-orange-500/80 dark:from-orange-950/75 dark:via-amber-950/70 dark:to-orange-950/60 dark:ring-white/10 ${matchesGame("parking-lot") ? "" : "hidden"}`}>
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-orange-500 via-amber-500 to-orange-400" />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-amber-300/35 blur-2xl dark:bg-amber-400/15" />
              <button onClick={() => setLocation("/parking-lot")} className="relative z-10 block w-full space-y-4 p-6 text-left transition-all duration-200 hover:bg-white/20 dark:hover:bg-slate-950/20">
                <div className="flex items-center gap-3"><GameCover game="parking-lot" className="h-14 w-14 shrink-0 rounded-xl object-cover" /><div><h2 className="font-serif text-xl font-bold">Parking Lot</h2><p className="text-xs text-muted-foreground">Parking-lot puzzle</p></div></div>
                <p className="text-sm leading-relaxed text-muted-foreground">Move buses, trucks, trailers, and cars out of the way so your car can reach the exit gate. Each vehicle can only slide along its own lane or column. Four levels from a gentle 6×6 starter to a packed Expert lot.</p>
              </button>
              <div className="relative z-10 px-6 pb-5 pt-1">
                <div className="grid grid-cols-2 gap-2">
                  {visibleParkingLotLevels.map((level) => <button key={level} onClick={() => launchParkingLot(level)} className="flex min-h-[52px] flex-col items-center justify-center rounded-lg border border-orange-400/20 bg-orange-500/5 px-1 py-2 text-center transition-all hover:border-orange-400/40 hover:bg-orange-500/15"><span className="text-xs font-bold leading-none text-orange-700 dark:text-orange-300">{PARKING_LOT_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{PARKING_LOT_LEVELS[level].size}×{PARKING_LOT_LEVELS[level].size} · {PARKING_LOT_LEVELS[level].vehicles} vehicles</span></button>)}
                </div>
                <button onClick={() => setLocation("/parking-lot")} className="mt-3 text-xs font-semibold text-orange-800 underline underline-offset-2 dark:text-orange-200">More options</button>
              </div>
              <FavoriteButton gameId="parking-lot" className="absolute right-8 top-3 z-20" />
              <div
                className="absolute top-3 right-3 w-2 h-2 rounded-full bg-orange-400"
                title="Available"
              />
            </section>
            <section className={`group relative isolate overflow-hidden rounded-2xl border-2 border-amber-400/60 bg-gradient-to-br from-amber-100 via-orange-50 to-orange-100 text-left shadow-xl shadow-amber-500/20 ring-1 ring-inset ring-white/70 transition hover:border-amber-500/80 dark:from-amber-950/75 dark:via-orange-950/70 dark:to-orange-950/60 dark:ring-white/10 ${matchesGame("animal-escape") ? "" : "hidden"}`}>
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-amber-500 via-orange-500 to-orange-400" />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-amber-300/35 blur-2xl dark:bg-amber-400/15" />
              <button onClick={() => setLocation("/animal-escape")} className="relative z-10 block w-full space-y-4 p-6 text-left transition-all duration-200 hover:bg-white/20 dark:hover:bg-slate-950/20">
                <div className="flex items-center gap-3"><GameCover game="animal-escape" className="h-14 w-14 shrink-0 rounded-xl object-cover" /><div><h2 className="font-serif text-xl font-bold">Animal Escape</h2><p className="text-xs text-muted-foreground">Animal-escape puzzle</p></div></div>
                <p className="text-sm leading-relaxed text-muted-foreground">A pen holds a crowd of one-way animals — each creature wears an arrow showing the only direction it can slide. Clear the lane ahead and one tap sends it out of the pen. Clear every animal to win, from a gentle 5×5 pen with 8 animals up to a 7×7 pen with 20.</p>
              </button>
              <div className="relative z-10 px-6 pb-5 pt-1">
                <div className="grid grid-cols-2 gap-2">
                  {visibleAnimalEscapeLevels.map((level) => <button key={level} onClick={() => launchAnimalEscape(level)} className="flex min-h-[52px] flex-col items-center justify-center rounded-lg border border-amber-400/20 bg-amber-500/5 px-1 py-2 text-center transition-all hover:border-amber-400/40 hover:bg-amber-500/15"><span className="text-xs font-bold leading-none text-amber-700 dark:text-amber-300">{ANIMAL_ESCAPE_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{ANIMAL_ESCAPE_LEVELS[level].size}×{ANIMAL_ESCAPE_LEVELS[level].size} · {ANIMAL_ESCAPE_LEVELS[level].animals} animals</span></button>)}
                </div>
                <button onClick={() => setLocation("/animal-escape")} className="mt-3 text-xs font-semibold text-amber-800 underline underline-offset-2 dark:text-amber-200">More options</button>
              </div>
              <FavoriteButton gameId="animal-escape" className="absolute right-8 top-3 z-20" />
              <div
                className="absolute top-3 right-3 w-2 h-2 rounded-full bg-amber-400"
                title="Available"
              />
            </section>
            <section className={`group relative isolate overflow-hidden rounded-2xl border-2 border-teal-400/60 bg-gradient-to-br from-teal-100 via-cyan-50 to-sky-100 text-left shadow-xl shadow-teal-500/20 ring-1 ring-inset ring-white/70 transition hover:border-teal-500/80 dark:from-teal-950/75 dark:via-cyan-950/70 dark:to-sky-950/60 dark:ring-white/10 ${matchesGame("odd-images") ? "" : "hidden"}`}>
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-teal-500 via-cyan-500 to-sky-400" />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-cyan-300/35 blur-2xl dark:bg-cyan-400/15" />
              <div aria-hidden="true" className="pointer-events-none absolute right-4 top-3 grid h-24 w-24 rotate-6 grid-cols-3 overflow-hidden rounded-xl border border-teal-400/15 bg-white/15 opacity-60 dark:bg-white/5">{["same", "same", "odd", "same", "odd", "same", "same", "same", "same"].map((cell, index) => <span key={index} className={`flex items-center justify-center border border-teal-400/10 text-sm font-black ${cell === "odd" ? "bg-rose-400/25 text-rose-700/35 dark:text-rose-200/25" : "text-teal-700/25 dark:text-teal-200/20"}`}>{cell === "odd" ? "?" : "✓"}</span>)}</div>
              <button onClick={() => setLocation("/odd-images")} className="relative z-10 block w-full space-y-4 p-6 text-left transition-all duration-200 hover:bg-white/20 dark:hover:bg-slate-950/20">
                <div className="flex items-center gap-3"><GameCover game="odd-images" className="h-14 w-14 shrink-0 rounded-xl object-cover" /><div><h2 className="font-serif text-xl font-bold">Odd Images</h2><p className="text-xs text-muted-foreground">Find the different image</p></div></div>
                <p className="text-sm leading-relaxed text-muted-foreground">One image in every grid does not belong. Pick the right tile across four levels with growing grids and question counts.</p>
                <IconSetPreview themeId={themeId} />
              </button>
              <div className="relative z-10 px-6 pb-5 pt-1">
                <div className="grid grid-cols-2 gap-2">
                  {visibleOddImageLevels.map((level) => <button key={level} onClick={() => launchOddImages(level)} className="flex min-h-[52px] flex-col items-center justify-center rounded-lg border border-teal-400/20 bg-teal-500/5 px-1 py-2 text-center transition-all hover:border-teal-400/40 hover:bg-teal-500/15"><span className="text-xs font-bold leading-none text-teal-700 dark:text-teal-300">{ODD_IMAGE_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{ODD_IMAGE_LEVELS[level].gridSize}×{ODD_IMAGE_LEVELS[level].gridSize} · {ODD_IMAGE_LEVELS[level].questions} Qs</span></button>)}
                </div>
                <button onClick={() => setLocation("/odd-images")} className="mt-3 text-xs font-semibold text-teal-800 underline underline-offset-2 dark:text-teal-200">More options</button>
              </div>
              <FavoriteButton gameId="odd-images" className="absolute right-8 top-3 z-20" />
              <div
                className="absolute top-3 right-3 w-2 h-2 rounded-full bg-green-400"
                title="Available"
              />
            </section>
            <section className={`group relative isolate overflow-hidden rounded-2xl border-2 border-fuchsia-400/60 bg-gradient-to-br from-fuchsia-100 via-violet-50 to-purple-100 text-left shadow-xl shadow-fuchsia-500/20 ring-1 ring-inset ring-white/70 transition hover:border-fuchsia-500/80 dark:from-fuchsia-950/75 dark:via-violet-950/70 dark:to-purple-950/60 dark:ring-white/10 ${matchesGame("memory-order") ? "" : "hidden"}`}>
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-fuchsia-500 via-violet-500 to-purple-400" />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-violet-300/35 blur-2xl dark:bg-violet-400/15" />
              <div aria-hidden="true" className="pointer-events-none absolute right-4 top-3 flex h-24 w-24 rotate-6 items-center justify-center gap-1 overflow-hidden rounded-xl border border-fuchsia-400/15 bg-white/15 p-1.5 opacity-60 dark:bg-white/5">{["1", "2", "3", "4", "5"].map((n, index) => <span key={index} className="flex h-8 w-8 items-center justify-center rounded-md border border-fuchsia-400/10 text-xs font-black text-fuchsia-700/35 dark:text-fuchsia-200/25">{n}</span>)}</div>
              <button onClick={() => setLocation("/memory-order")} className="relative z-10 block w-full space-y-4 p-6 text-left transition-all duration-200 hover:bg-white/20 dark:hover:bg-slate-950/20">
                <div className="flex items-center gap-3"><GameCover game="memory-order" className="h-14 w-14 shrink-0 rounded-xl object-cover" /><div><h2 className="font-serif text-xl font-bold">Memory Order</h2><p className="text-xs text-muted-foreground">Watch it, then recall it in order</p></div></div>
                <p className="text-sm leading-relaxed text-muted-foreground">Images flash one by one for a few seconds — then you tap them back in the exact order. Longer sequences and shorter view times on higher levels.</p>
                <IconSetPreview themeId={themeId} />
              </button>
              <div className="relative z-10 px-6 pb-5 pt-1">
                <div className="grid grid-cols-2 gap-2">
                  {visibleMemoryOrderLevels.map((level) => <button key={level} onClick={() => launchMemoryOrder(level)} className="flex min-h-[52px] flex-col items-center justify-center rounded-lg border border-fuchsia-400/20 bg-fuchsia-500/5 px-1 py-2 text-center transition-all hover:border-fuchsia-400/40 hover:bg-fuchsia-500/15"><span className="text-xs font-bold leading-none text-fuchsia-700 dark:text-fuchsia-300">{MEMORY_ORDER_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{MEMORY_ORDER_LEVELS[level].sequenceLength} imgs · {MEMORY_ORDER_LEVELS[level].questions} rounds</span></button>)}
                </div>
                <button onClick={() => setLocation("/memory-order")} className="mt-3 text-xs font-semibold text-fuchsia-800 underline underline-offset-2 dark:text-fuchsia-200">More options</button>
              </div>
              <FavoriteButton gameId="memory-order" className="absolute right-8 top-3 z-20" />
              <div
                className="absolute top-3 right-3 w-2 h-2 rounded-full bg-green-400"
                title="Available"
              />
            </section>
            <section className={`group relative isolate overflow-hidden rounded-2xl border-2 border-emerald-400/60 bg-gradient-to-br from-emerald-100 via-teal-50 to-green-100 text-left shadow-xl shadow-emerald-500/20 ring-1 ring-inset ring-white/70 transition hover:border-emerald-500/80 dark:from-emerald-950/75 dark:via-teal-950/70 dark:to-green-950/60 dark:ring-white/10 ${matchesGame("mahjong") ? "" : "hidden"}`}>
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-500 via-teal-500 to-green-400" />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-teal-300/35 blur-2xl dark:bg-teal-400/15" />
              <div aria-hidden="true" className="pointer-events-none absolute right-4 top-3 grid h-24 w-24 rotate-6 grid-cols-3 gap-1 overflow-hidden rounded-xl border border-emerald-400/15 bg-white/15 p-1.5 opacity-60 dark:bg-white/5">{["一", "二", "三", "四", "五", "六", "七", "八", "九"].map((glyph, index) => <span key={index} className="flex items-center justify-center rounded-md border border-emerald-400/10 text-xs font-black text-emerald-700/35 dark:text-emerald-200/25">{glyph}</span>)}</div>
              <button onClick={() => setLocation("/mahjong")} className="relative z-10 block w-full space-y-4 p-6 text-left transition-all duration-200 hover:bg-white/20 dark:hover:bg-slate-950/20">
                <div className="flex items-center gap-3"><GameCover game="mahjong" className="h-14 w-14 shrink-0 rounded-xl object-cover" /><div><h2 className="font-serif text-xl font-bold">Mahjong Solitaire</h2><p className="text-xs text-muted-foreground">Match free tiles to clear the board</p></div></div>
                <p className="text-sm leading-relaxed text-muted-foreground">A stacked layout of face tiles — only tiles with nothing on top and an open side can be picked. Match identical pairs until the board is clear.</p>
              </button>
              <div className="relative z-10 px-6 pb-5 pt-1">
                <div className="grid grid-cols-2 gap-2">
                  {visibleMahjongLevels.map((level) => <button key={level} onClick={() => launchMahjong(level)} className="flex min-h-[52px] flex-col items-center justify-center rounded-lg border border-emerald-400/20 bg-emerald-500/5 px-1 py-2 text-center transition-all hover:border-emerald-400/40 hover:bg-emerald-500/15"><span className="text-xs font-bold leading-none text-emerald-700 dark:text-emerald-300">{MAHJONG_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{MAHJONG_LEVELS[level].pairCount} pairs</span></button>)}
                </div>
                <button onClick={() => setLocation("/mahjong")} className="mt-3 text-xs font-semibold text-emerald-800 underline underline-offset-2 dark:text-emerald-200">More options</button>
              </div>
              <FavoriteButton gameId="mahjong" className="absolute right-8 top-3 z-20" />
              <div
                className="absolute top-3 right-3 w-2 h-2 rounded-full bg-green-400"
                title="Available"
              />
            </section>
            {RUBIKS_VISIBLE && (
            <section className={`group relative isolate overflow-hidden rounded-2xl border-2 border-rose-400/60 bg-gradient-to-br from-rose-100 via-red-50 to-orange-100 text-left shadow-xl shadow-rose-500/20 ring-1 ring-inset ring-white/70 transition hover:border-rose-500/80 dark:from-rose-950/75 dark:via-red-950/70 dark:to-orange-950/60 dark:ring-white/10 ${matchesGame("rubiks") ? "" : "hidden"}`}>
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-rose-500 via-red-500 to-orange-400" />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-red-300/35 blur-2xl dark:bg-red-400/15" />
              <div aria-hidden="true" className="pointer-events-none absolute right-4 top-3 grid h-24 w-24 rotate-6 grid-cols-2 gap-1 overflow-hidden rounded-xl border border-rose-400/15 bg-white/15 opacity-60 dark:bg-white/5">{["⬜", "🟧", "🟩", "🟦", "⬜", "🟥", "🟨", "🟩", "⬜"].map((sticker, index) => <span key={index} className="flex items-center justify-center rounded-sm border border-rose-400/10 text-sm">{sticker}</span>)}</div>
              <button onClick={() => setLocation("/rubiks")} className="relative z-10 block w-full space-y-4 p-6 text-left transition-all duration-200 hover:bg-white/20 dark:hover:bg-slate-950/20">
                <div className="flex items-center gap-3"><GameCover game="rubiks" className="h-14 w-14 shrink-0 rounded-xl object-cover" /><div><h2 className="font-serif text-xl font-bold">Rubik's Cube</h2><p className="text-xs text-muted-foreground">Twist &amp; solve against the clock</p></div></div>
                <p className="text-sm leading-relaxed text-muted-foreground">Restore every face to a single colour across four puzzles — 2×2, 3×3, Pyraminx, and 4×4. Pick a puzzle to start.</p>
              </button>
              <div className="relative z-10 px-6 pb-5 pt-1">
                <div className="grid grid-cols-2 gap-2">
                  {RUBIKS_LEVELS.map((level) => <button key={level.puzzle} onClick={() => setLocation(`/rubiks?puzzle=${level.puzzle}`)} className="flex min-h-[52px] flex-col items-center justify-center rounded-lg border border-rose-400/20 bg-rose-500/5 px-1 py-2 text-center transition-all hover:border-rose-400/40 hover:bg-rose-500/15"><span className="text-xs font-bold leading-none text-rose-700 dark:text-rose-300">{level.label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{level.name} · {level.puzzle === "pyraminx" ? "Pyramid" : level.puzzle}</span></button>)}
                </div>
                <button onClick={() => setLocation("/rubiks")} className="mt-3 text-xs font-semibold text-rose-800 underline underline-offset-2 dark:text-rose-200">More options and daily challenge</button>
              </div>
              <FavoriteButton gameId="rubiks" className="absolute right-8 top-3 z-20" />
              <div
                className="absolute top-3 right-3 w-2 h-2 rounded-full bg-green-400"
                title="Available"
              />
            </section>
            )}
            {(Object.keys(QUIZ_SUBJECTS) as QuizSubject[]).map((id) => {
              const subject = QUIZ_SUBJECTS[id];
              const levels = visibleQuizLevelsFor(id);
              return (
            <section key={id} className={`group relative isolate overflow-hidden rounded-2xl border-2 bg-gradient-to-br ${subject.gradient} ${subject.gradientDark} text-left shadow-xl ring-1 ring-inset ring-white/70 transition hover:brightness-[1.02] dark:ring-white/10 ${matchesGame(quizGameId(id)) ? "" : "hidden"}`}>
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1" style={{ backgroundColor: subject.theme.hex }} />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full blur-2xl dark:blur-3xl" style={{ backgroundColor: `${subject.theme.hex}59` }} />
              <div aria-hidden="true" className="pointer-events-none absolute right-4 top-3 grid h-24 w-24 rotate-6 grid-cols-2 gap-1 overflow-hidden rounded-xl border bg-white/15 p-1.5 opacity-60 dark:bg-white/5" style={{ borderColor: `${subject.theme.hex}26` }}>{["A", "B", "C", "D", "E", "F", "G", "H"].map((letter) => <span key={letter} className="flex items-center justify-center rounded-md border text-sm font-black" style={{ borderColor: `${subject.theme.hex}1a`, color: `${subject.theme.hex}40` }}>{letter}</span>)}</div>
              <button onClick={() => setLocation(`/quiz/${id}`)} className="relative z-10 block w-full space-y-4 p-6 text-left transition-all duration-200 hover:bg-white/20 dark:hover:bg-slate-950/20">
                <div className="flex items-center gap-3"><GameCover game={quizGameId(id)} className="h-14 w-14 shrink-0 rounded-xl object-cover" /><div><h2 className="font-serif text-xl font-bold">{subject.shortName} Quiz</h2><p className="text-xs text-muted-foreground">{subject.tagline}</p></div></div>
                <p className="text-sm leading-relaxed text-muted-foreground">Timed multiple-choice questions across four levels. Pick a level to start.</p>
              </button>
              <div className="relative z-10 px-6 pb-5 pt-1">
                <div className="grid grid-cols-2 gap-2">
                  {levels.map((level) => <button key={level} onClick={() => launchQuiz(id, level)} className={`flex min-h-[52px] flex-col items-center justify-center rounded-lg border bg-white/60 px-1 py-2 text-center transition-all hover:bg-white dark:bg-slate-950/30 dark:hover:bg-slate-950/50 ${subject.theme.border} ${subject.theme.hover}`}><span className={`text-xs font-bold leading-none ${subject.theme.strong}`}>{subject.levels[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{subject.levels[level].detail.replace("questions", "quiz")}</span></button>)}
                </div>
                <button onClick={() => setLocation(`/quiz/${id}`)} className="mt-3 text-xs font-semibold underline underline-offset-2" style={{ color: subject.theme.hex }}>More options</button>
              </div>
              <FavoriteButton gameId={quizGameId(id)} className="absolute right-8 top-3 z-20" />
              <div
                className="absolute top-3 right-3 w-2 h-2 rounded-full bg-green-400"
                title="Available"
              />
            </section>
              );
            })}
            {extraPortalGames.length > 0 && <div className="col-span-full"><PortalGameEntries view="box" games={extraPortalGames} onOpen={(href) => setLocation(href)} /></div>}
          </div>
          </div>
          ) : (
            <div className="space-y-6">
              <PortalFavoriteGames view={gameView} games={PORTAL_GAMES} onOpen={(href) => setLocation(href)} />
              <PortalGameEntries view={gameView} games={filteredGames} onOpen={(href) => setLocation(href)} />
            </div>
          )}
        </div>

        {/* Daily Challenges (desktop) */}
        <Collapsible
          open={dailyChallengesOpen}
          onOpenChange={setDailyChallengesOpen}
          className="rounded-2xl border-2 border-orange-200/70 bg-gradient-to-r from-orange-50 to-amber-50 p-5 dark:border-orange-800/30 dark:from-orange-950/20 dark:to-amber-950/20"
        >
          <CollapsibleTrigger asChild>
            <button
              type="button"
              aria-expanded={dailyChallengesOpen}
              className="flex w-full items-center gap-2 text-left"
            >
              <Flame className="h-5 w-5 text-orange-500" />
              <span className="font-bold text-foreground">Daily Challenges</span>
              <span className="ml-auto text-xs text-muted-foreground">
                Same puzzle for everyone · Refreshes at 00:00 UTC
              </span>
              <ChevronDown
                aria-hidden="true"
                className={`h-4 w-4 shrink-0 text-orange-400 transition-transform duration-200 ${
                  dailyChallengesOpen ? "rotate-180" : ""
                }`}
              />
              <span className="sr-only">
                {dailyChallengesOpen ? "Collapse" : "Expand"} daily challenges
              </span>
            </button>
          </CollapsibleTrigger>
          <CollapsibleContent className="pt-4">
            <DailyChallengeLinks compact={false} onOpen={setLocation} />
          </CollapsibleContent>
        </Collapsible>

      </div>

      {/* ═══════════════════════════════════════════════════════════
          GAME INFO CARDS — mobile only (descriptions / discovery)
          shown below the quick launch section
          ═══════════════════════════════════════════════════════════ */}
      <div className="md:hidden space-y-6 mt-2">
        {/* Play Brain Games . Online information — combined and collapsed by default */}
        <Collapsible
          open={aboutGamesOpen}
          onOpenChange={setAboutGamesOpen}
          className="rounded-2xl border border-border bg-card p-3"
        >
          <CollapsibleTrigger asChild>
            <button
              type="button"
              aria-expanded={aboutGamesOpen}
              className="w-full flex items-center justify-between gap-3 text-left group"
            >
              <span>
                <span className="block text-base font-serif font-bold tracking-tight leading-tight">
                  Play Brain Games . Online
                </span>
                <span className="text-[11px] leading-tight text-muted-foreground">
                  Puzzle &amp; quiz games, endlessly replayable
                </span>
              </span>
              <ChevronDown
                aria-hidden="true"
                className={`w-4 h-4 text-muted-foreground transition-transform duration-200 ${
                  aboutGamesOpen ? "rotate-180" : ""
                }`}
              />
              <span className="sr-only">
                {aboutGamesOpen ? "Collapse" : "Expand"} Play Brain Games .
                Online information
              </span>
            </button>
          </CollapsibleTrigger>
          <CollapsibleContent className="pt-3">
            <div className="space-y-3">
              {!profileId && isReady && (
                <p className="text-xs text-muted-foreground">
                  <button
                    className="underline underline-offset-2 transition-colors hover:text-foreground"
                    onClick={() => setLocation("/sign-in")}
                  >
                    Sign in
                  </button>{" "}
                  to sync progress across devices
                </p>
              )}
              {PORTAL_GAMES.map((game) => {
                const GameIcon = game.icon;
                return (
                  <button
                    key={game.id}
                    type="button"
                    onClick={() => setLocation(game.href)}
                    className="w-full rounded-2xl border border-border bg-muted p-4 flex gap-3 items-start text-left hover:bg-muted/70 hover:border-primary/40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <GameIcon className={`w-5 h-5 mt-0.5 shrink-0 ${game.color}`} />
                    <div>
                      <p className="font-semibold text-sm">{game.name}</p>
                      <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                        {game.desc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </CollapsibleContent>
        </Collapsible>

      </div>

      <MobileContentDisclosure
        id="portal-game-guidance"
        title="More about Play Brain Games"
        className="mt-3 rounded-2xl border border-border bg-card p-3 md:p-5"
      >
      <section className="space-y-5 text-sm text-muted-foreground leading-relaxed">
        <div>
          <h2 className="text-xl font-serif font-bold text-foreground">
            Choose a puzzle, then adjust the challenge
          </h2>
          <p className="mt-2">
            Play Brain Games . Online brings together games that reward
            different kinds of attention. Sudoku asks you to compare rows,
            columns, and boxes before placing a symbol. Memory Match asks you to
            remember where cards appeared. Jigsaw asks you to rebuild a picture
            piece by piece. Word Search asks you to spot hidden words inside a
            letter grid. Number Search asks you to find hidden sequences of
            digits inside a 0–9 grid. Number Path asks you to connect numbers 1
            to n in order with one continuous path that covers every cell.
            Color Connect asks you to draw free-style non-crossing lines
            between matching colored dots arranged along opposite edges — top
            and bottom or left and right. Mastermind asks
            you to deduce a hidden ordered code from exact and misplaced
            feedback.
            Minesweeper asks you to clear every safe cell without
            touching a mine. Slide Puzzle asks you to slide every tile back
            into order. 2048 asks you to merge numbered tiles into bigger and
            bigger values. Jumble Words asks you to unscramble jumbled letters
            back into real words. Snake asks you to guide the classic snake to
            eat apples for as long as you can before you crash. Maze asks you to
            navigate from the start to the exit. Pipe Connect asks you to rotate
            pipe tiles until water flows from inlet to outlet. Ball Roll asks you
            to rotate pipe tiles to connect the top source to the bottom goal
            so the ball can roll. Maths Operator asks you to pick the missing
            +, −, × or ÷ to complete each equation. Number Sums asks you to pick
            numbers that hit every row and column target. Nonogram asks you to
            fill grid cells to match row and column clues. Find the Number asks
            you to tap scattered numbers in order. Light Connect asks you to
            rotate wire tiles until every bulb glows. Aptitude mixes exam-style
            reasoning questions. Box Push asks you to push crates onto targets.
            Liquid Tube asks you to sort colored liquid between tubes. Ball Sort
            asks you to sort colored balls between tubes. Color Loops asks you
            to connect matching dots without crossings. Color Fill asks you to
            flood regions to their numbered sizes. Color Balls asks you to tap
            groups of matching color balls to pop them. Tens asks you to
            connect adjacent numbers that add up to 10. Crossword asks you to
            fill a numbered crossword grid from across and down clues. Typing
            Rush asks you to type words and sentences before the countdown
            runs out. Shikaku asks you to tile the
            grid with rectangles that match each clue. Ring Sort asks you to
            stack colored rings on matching pegs. Solitaire, Spider Solitaire,
            FreeCell Solitaire, Pyramid Solitaire, Tripeaks Solitaire, and
            Crescent Solitaire each bring their own card rules. Traffic Jam and
            Parking Lot ask you to slide vehicles clear of the exit. Animal
            Escape asks you to slide one-way animals out of the pen. Odd Images
            asks you to find the one picture that does not belong in each grid.
            Memory Order asks you to watch images flash by and tap them back in
            the same order. Mahjong Solitaire asks you to match identical free
            tiles and clear the stacked board. The Science, Maths, and GK
            quizzes ask you to answer timed multiple-choice questions before the
            clock runs out. Every game can be started in a browser without
            creating an account.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <h3 className="font-semibold text-foreground">Choosing a Sudoku board</h3>
            <p className="mt-1">
              Start with a 3×3 Baby, 4×4 Mini, or 6×6 Dual grid if you want fewer
              cells to track. The 9×9 Classic board is the familiar standard,
              while 16×16 Pro gives experienced players a larger symbol set.
              Easy, medium, hard, and expert settings let you change the puzzle
              difficulty separately from its size.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-foreground">A steady Sudoku routine</h3>
            <p className="mt-1">
              Check a row, column, or box with only a few empty cells. List the
              symbols it still needs, then rule out any candidate already used
              by an intersecting group. Place a symbol only when the remaining
              constraints support it; use pencil notes when a cell still has
              several possibilities.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-foreground">Remember card positions</h3>
            <p className="mt-1">
              In Memory Match, turn over two cards at a time. A pair stays
              visible; a mismatch turns face-down again, so remember both
              locations before moving on. A consistent scan—such as working
              across each row—can make it easier to recall where a symbol was
              seen.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-foreground">Rebuild a Jigsaw picture</h3>
            <p className="mt-1">
              Choose from Easy (2×2) to Expert (5×5). Kids mode offers the
              smaller boards, Adult mode the larger ones, and default 4 All
              mode offers every size.
              Drag pieces into empty spaces or tap two pieces to swap them.
              Tap the picture clue to preview the full image for five seconds
              (up to three times per game), and use piece tips to reveal a
              piece&apos;s number. Efficient moves and fewer assists help
              protect your score.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-foreground">Hunt words in the grid</h3>
            <p className="mt-1">
              In Word Search, themed words hide in straight lines across,
              down, and — on Hard and Expert — diagonally, including backwards.
              Press on a word&apos;s first letter and drag to its last to
              reveal it. Four levels range from a quick 6×6 Easy grid to a
              14×14 Expert board, each with its own word theme. Fewer tries and
              hints keep your score high.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-foreground">Find number sequences in the grid</h3>
            <p className="mt-1">
              In Number Search, sequences of digits hide in straight lines
              inside a grid filled with 0–9. Press on the first digit and drag
              to the last to mark each sequence. Easy and Medium run
              left-to-right and top-to-bottom; Hard and Expert hide sequences
              in all eight directions, including backwards and diagonally. Four
              levels grow from a 6×6 Easy grid with five 3-digit sequences to a
              12×12 Expert board with twelve 4–6-digit sequences. Fewer tries
              and hints keep your score high.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-foreground">Connect every number in order</h3>
            <p className="mt-1">
              In Number Path, the grid shows numbered checkpoints 1, 2, 3 and
              so on. Start on 1 and draw one continuous cell-to-cell path that
              visits every number in order and finishes on the last number —
              while covering every empty cell exactly once. Press any cell on
              the path to cut back and redraw. Four levels grow from a 5×5
              Easy board with numbers 1–5 to an 8×8 Expert grid with ten
              numbers. Resets and hints reduce your score.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-foreground">Draw free-style lines between opposite edges</h3>
            <p className="mt-1">
              In Color Connect, matching colored dots sit as pairs on two
              opposite edges of the board — all along the top and bottom, or
              all along the left and right. Press a colored dot and drag a
              freehand line, straight or curved, to its twin without touching
              or crossing another color&apos;s line or dot. Starting again from
              either dot redraws that line. Four levels grow from 4 color pairs
              on Easy to 7 on Expert. Resets and hints reduce your score.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-foreground">Deduce the hidden code</h3>
            <p className="mt-1">
              In Mastermind, a secret ordered code is hidden behind the board.
              Build a row of pegs and submit your guess to learn how many are
              exact matches and how many are misplaced — duplicates count only
              as often as they appear in the secret. Four levels scale from a
              4-peg Easy code with 4 symbols up to a 5-peg Expert code with
              7 symbols, with 12 tries at every level. Play with numbers,
              colors, letters, or icons — icon pegs follow your selected Theme,
              and changing style during a game starts a new game. Fewer tries,
              quicker solves, and hints shape your score.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-foreground">Sweep the minefield safely</h3>
            <p className="mt-1">
              In Minesweeper, every revealed number counts the mines touching
              that cell. Flag the cells you believe are mined, reveal the rest,
              and clear every safe cell to win — hitting three mines ends the
              game. Easy (6×6, 5 mines) and Medium (8×8, 12 mines) suit quick
              rounds, while Hard (12×12, 24 mines) and Expert (14×14, 34 mines)
              reward careful deduction. Click a revealed number with enough
              flags around it to clear its neighbours at once.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-foreground">Slide every tile into place</h3>
            <p className="mt-1">
              In Slide Puzzle, one gap lets you slide neighbouring tiles one
              space at a time until the board reads in order. Boards come in
              2×2, 3×3, 4×4, and 5×5 — the two smaller sizes suit Kids mode,
              the two larger suit Adult mode. Tiles can show numbers, alphabet
              letters, or pictures from the icon themes. Work row by row, use
              the hint only when truly stuck, and finish quickly with few moves
              for the best score.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-foreground">Merge tiles in 2048</h3>
            <p className="mt-1">
              In 2048, slide numbered tiles across the grid to merge matching
              values — every merge builds a bigger number. Boards come in 3×3,
              4×4, 5×5, and 6×6, and each board has its own target tile to
              reach. Finish quickly with efficient moves for the best score.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-foreground">Unscramble words in Jumble</h3>
            <p className="mt-1">
              In Jumble Words, a real English word arrives with its letters
              scrambled — rebuild it letter by letter or type it out. Rounds
              grow from 5 words on Easy to 12 on Expert, with harder vocabulary
              at every level. Stuck on one? Skip it and revisit the skipped
              words before finishing.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-foreground">Steer the classic snake</h3>
            <p className="mt-1">
              In Snake, the snake grows longer every time it eats — steer it to
              each apple without hitting a wall or your own tail — the run ends
              only when you crash. Easy and Medium suit Kids mode with slower
              speeds and smaller grids; Hard and Expert speed things up for
              Adult mode. Survive longer and turn efficiently for the best
              points.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-foreground">Rotate the pipes into place</h3>
            <p className="mt-1">
              In Pipe Connect, every tile hides a section of pipe — tap to
              rotate it 90° until the openings form one continuous line from
              the blue inlet to the green outlet. Easy and Medium suit Kids
              mode with 4×4 and 5×5 boards; Hard and Expert grow to 6×6 and
              7×7 for Adult mode. Fewer turns and faster solves earn more
              points.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-foreground">Find the missing operator</h3>
            <p className="mt-1">
              In Maths Operator, every question shows two numbers and their
              answer — but the operator between them is hidden. Tap +, −, ×
              or ÷ to pick it before moving on; a wrong pick reveals the
              answer. Easy and Medium suit Kids mode with single-digit sums
              and small products; Hard and Expert bring bigger numbers and
              division for Adult mode. Accuracy, speed, and few wrong
              answers earn the most points.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-foreground">Recall the order in Memory Order</h3>
            <p className="mt-1">
              In Memory Order, images flash one by one for a few seconds, then
              you tap them back in the exact order they appeared. Easy and
              Medium suit Kids mode with five and six images shown longer;
              Hard and Expert shorten the view time and add more rounds for
              Adult mode. Memorise the sequence quickly and stay calm for the
              best points.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-foreground">Spot the odd image out</h3>
            <p className="mt-1">
              In Odd Images, one picture in each grid does not belong with the
              others — tap it before the timer runs out. Grids grow from 3×3
              on Easy to 6×6 on Expert, with 5 questions on Easy up to 12 on
              Expert and themed image sets to keep rounds fresh. Easy and
              Medium suit Kids mode; Hard and Expert suit Adult mode. Find
              every odd one out quickly for the best score.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-foreground">Match tiles in Mahjong</h3>
            <p className="mt-1">
              In Mahjong Solitaire, identical face tiles are stacked in layers
              — a tile can be picked only when nothing sits on top of it and
              at least one side is open. Match two free tiles to remove them
              and clear the whole board. Layouts grow from a 52-tile two-layer
              Easy stack to a 216-tile four-layer Expert pyramid, with fewer
              hints on harder levels. Clear the board quickly with few hints
              and undos for the best points.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-foreground">Test yourself in the quizzes</h3>
            <p className="mt-1">
              Science Quiz covers planets, elements, and living things; Maths
              Quiz covers arithmetic, algebra, and shapes; GK Quiz covers
              countries, history, and world facts. Each has four timed levels —
              Easy asks 5 questions in 2 minutes, Medium 8 in 3, Hard 10 in 4,
              and Expert 12 in 5. Points reward accuracy plus a speed bonus for
              finishing under the par time, and every subject has its own daily
              quiz, leaderboard, achievements, and friend challenges.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-foreground">Choose symbols and track progress</h3>
            <p className="mt-1">
              Smaller Sudoku boards also support letter or image-symbol play,
              and Memory Match can use numbers, letters, or themed icons. These
              styles change what you see, not the rules. Guest play is available
              immediately; optional Google sign-in syncs profile progress and
              statistics across devices.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-x-5 gap-y-2 border-t border-border pt-4">
          <Link href="/sudoku" className="font-semibold text-primary underline-offset-2 hover:underline">
            Sudoku setup
          </Link>
          <Link href="/memory/" className="font-semibold text-primary underline-offset-2 hover:underline">
            Memory Match setup
          </Link>
          <Link href="/jigsaw" className="font-semibold text-primary underline-offset-2 hover:underline">
            Jigsaw setup
          </Link>
          <Link href="/word-search" className="font-semibold text-primary underline-offset-2 hover:underline">
            Word Search setup
          </Link>
          <Link href="/minesweeper" className="font-semibold text-primary underline-offset-2 hover:underline">
            Minesweeper setup
          </Link>
          <Link href="/slide-puzzle" className="font-semibold text-primary underline-offset-2 hover:underline">
            Slide Puzzle setup
          </Link>
          <Link href="/game-2048" className="font-semibold text-primary underline-offset-2 hover:underline">
            2048 setup
          </Link>
          <Link href="/jumble" className="font-semibold text-primary underline-offset-2 hover:underline">
            Jumble Words setup
          </Link>
          <Link href="/snake" className="font-semibold text-primary underline-offset-2 hover:underline">
            Snake setup
          </Link>
          <Link href="/maze" className="font-semibold text-primary underline-offset-2 hover:underline">
            Maze setup
          </Link>
          <Link href="/pipe-connect" className="font-semibold text-primary underline-offset-2 hover:underline">
            Pipe Connect setup
          </Link>
          <Link href="/ball-roll" className="font-semibold text-primary underline-offset-2 hover:underline">
            Ball Roll setup
          </Link>
          <Link href="/maths-operator" className="font-semibold text-primary underline-offset-2 hover:underline">
            Maths Operator setup
          </Link>
          <Link href="/light-connect" className="font-semibold text-primary underline-offset-2 hover:underline">
            Light Connect setup
          </Link>
          <Link href="/aptitude" className="font-semibold text-primary underline-offset-2 hover:underline">
            Aptitude setup
          </Link>
          <Link href="/box-push" className="font-semibold text-primary underline-offset-2 hover:underline">
            Box Push setup
          </Link>
          <Link href="/liquid-tube" className="font-semibold text-primary underline-offset-2 hover:underline">
            Liquid Tube setup
          </Link>
          <Link href="/ball-sort" className="font-semibold text-primary underline-offset-2 hover:underline">
            Ball Sort setup
          </Link>
          <Link href="/number-sums" className="font-semibold text-primary underline-offset-2 hover:underline">
            Number Sums setup
          </Link>
          <Link href="/nonogram" className="font-semibold text-primary underline-offset-2 hover:underline">
            Nonogram setup
          </Link>
          <Link href="/find-number" className="font-semibold text-primary underline-offset-2 hover:underline">
            Find the Number setup
          </Link>
          <Link href="/solitaire" className="font-semibold text-primary underline-offset-2 hover:underline">
            Solitaire setup
          </Link>
          <Link href="/spider" className="font-semibold text-primary underline-offset-2 hover:underline">
            Spider Solitaire setup
          </Link>
          <Link href="/freecell" className="font-semibold text-primary underline-offset-2 hover:underline">
            FreeCell Solitaire setup
          </Link>
          <Link href="/pyramid" className="font-semibold text-primary underline-offset-2 hover:underline">
            Pyramid Solitaire setup
          </Link>
          <Link href="/tripeaks" className="font-semibold text-primary underline-offset-2 hover:underline">
            Tripeaks Solitaire setup
          </Link>
          <Link href="/crescent" className="font-semibold text-primary underline-offset-2 hover:underline">
            Crescent Solitaire setup
          </Link>
          <Link href="/color-loops" className="font-semibold text-primary underline-offset-2 hover:underline">
            Color Loops setup
          </Link>
          <Link href="/color-fill" className="font-semibold text-primary underline-offset-2 hover:underline">
            Color Fill setup
          </Link>
          <Link href="/color-balls" className="font-semibold text-primary underline-offset-2 hover:underline">
            Color Balls setup
          </Link>
          <Link href="/tens" className="font-semibold text-primary underline-offset-2 hover:underline">
            Tens setup
          </Link>
          <Link href="/crossword" className="font-semibold text-primary underline-offset-2 hover:underline">
            Crossword setup
          </Link>
          <Link href="/number-search" className="font-semibold text-primary underline-offset-2 hover:underline">
            Number Search setup
          </Link>
          <Link href="/number-path" className="font-semibold text-primary underline-offset-2 hover:underline">
            Number Path setup
          </Link>
          <Link href="/color-connect" className="font-semibold text-primary underline-offset-2 hover:underline">
            Color Connect setup
          </Link>
          <Link href="/mastermind" className="font-semibold text-primary underline-offset-2 hover:underline">
            Mastermind setup
          </Link>
          <Link href="/typing-rush" className="font-semibold text-primary underline-offset-2 hover:underline">
            Typing Rush setup
          </Link>
          <Link href="/shikaku" className="font-semibold text-primary underline-offset-2 hover:underline">
            Shikaku setup
          </Link>
          <Link href="/ring-sort" className="font-semibold text-primary underline-offset-2 hover:underline">
            Ring Sort setup
          </Link>
          {BOLT_SORT_VISIBLE && (
          <Link href="/bolt-sort" className="font-semibold text-primary underline-offset-2 hover:underline">
            Bolt Sort setup
          </Link>
          )}
          <Link href="/traffic-jam" className="font-semibold text-primary underline-offset-2 hover:underline">
            Traffic Jam setup
          </Link>
          <Link href="/parking-lot" className="font-semibold text-primary underline-offset-2 hover:underline">
            Parking Lot setup
          </Link>
          <Link href="/animal-escape" className="font-semibold text-primary underline-offset-2 hover:underline">
            Animal Escape setup
          </Link>
          <Link href="/odd-images" className="font-semibold text-primary underline-offset-2 hover:underline">
            Odd Images setup
          </Link>
          <Link href="/memory-order" className="font-semibold text-primary underline-offset-2 hover:underline">
            Memory Order setup
          </Link>
          <Link href="/mahjong" className="font-semibold text-primary underline-offset-2 hover:underline">
            Mahjong Solitaire setup
          </Link>
          <Link href="/quiz/science" className="font-semibold text-primary underline-offset-2 hover:underline">
            Science Quiz
          </Link>
          <Link href="/quiz/maths" className="font-semibold text-primary underline-offset-2 hover:underline">
            Maths Quiz
          </Link>
          <Link href="/quiz/gk" className="font-semibold text-primary underline-offset-2 hover:underline">
            GK Quiz
          </Link>
          <Link href="/guides/" className="font-semibold text-primary underline-offset-2 hover:underline">
            Read the puzzle guides
          </Link>
          <Link href="/daily-challenge" className="font-semibold text-primary underline-offset-2 hover:underline">
            Try today’s Sudoku challenge
          </Link>
          <Link href="/jigsaw-challenge" className="font-semibold text-primary underline-offset-2 hover:underline">
            Try today’s Jigsaw challenge
          </Link>
          <Link href="/quiz-challenge" className="font-semibold text-primary underline-offset-2 hover:underline">
            Try today’s quiz challenges
          </Link>
          <Link href="/memory-challenge" className="font-semibold text-primary underline-offset-2 hover:underline">
            Try today’s Memory challenge
          </Link>
          <Link href="/word-search-challenge" className="font-semibold text-primary underline-offset-2 hover:underline">
            Try today’s Word Search challenge
          </Link>
          <Link href="/minesweeper-challenge" className="font-semibold text-primary underline-offset-2 hover:underline">
            Try today’s Minesweeper challenge
          </Link>
          <Link href="/slide-puzzle-challenge" className="font-semibold text-primary underline-offset-2 hover:underline">
            Try today’s Slide Puzzle challenge
          </Link>
          <Link href="/game-2048-challenge" className="font-semibold text-primary underline-offset-2 hover:underline">
            Try today’s 2048 challenge
          </Link>
          <Link href="/jumble-challenge" className="font-semibold text-primary underline-offset-2 hover:underline">
            Try today’s Jumble Words challenge
          </Link>
          <Link href="/snake-challenge" className="font-semibold text-primary underline-offset-2 hover:underline">
            Try today’s Snake challenge
          </Link>
          <Link href="/maze-challenge" className="font-semibold text-primary underline-offset-2 hover:underline">
            Try today’s Maze challenge
          </Link>
          <Link href="/pipe-connect-challenge" className="font-semibold text-primary underline-offset-2 hover:underline">
            Try today’s Pipe Connect challenge
          </Link>
          <Link href="/ball-roll-challenge" className="font-semibold text-primary underline-offset-2 hover:underline">
            Try today’s Ball Roll challenge
          </Link>
          <Link href="/maths-operator-challenge" className="font-semibold text-primary underline-offset-2 hover:underline">
            Try today’s Maths Operator challenge
          </Link>
          <Link href="/light-connect-challenge" className="font-semibold text-primary underline-offset-2 hover:underline">
            Try today’s Light Connect challenge
          </Link>
          <Link href="/aptitude-challenge" className="font-semibold text-primary underline-offset-2 hover:underline">
            Try today’s Aptitude challenge
          </Link>
          <Link href="/box-push-challenge" className="font-semibold text-primary underline-offset-2 hover:underline">
            Try today’s Box Push challenge
          </Link>
          <Link href="/liquid-tube-challenge" className="font-semibold text-primary underline-offset-2 hover:underline">
            Try today’s Liquid Tube challenge
          </Link>
          <Link href="/ball-sort-challenge" className="font-semibold text-primary underline-offset-2 hover:underline">
            Try today’s Ball Sort challenge
          </Link>
          <Link href="/number-sums-challenge" className="font-semibold text-primary underline-offset-2 hover:underline">
            Try today’s Number Sums challenge
          </Link>
          <Link href="/nonogram-challenge" className="font-semibold text-primary underline-offset-2 hover:underline">
            Try today’s Nonogram challenge
          </Link>
          <Link href="/find-number-challenge" className="font-semibold text-primary underline-offset-2 hover:underline">
            Try today’s Find the Number challenge
          </Link>
          <Link href="/solitaire-challenge" className="font-semibold text-primary underline-offset-2 hover:underline">
            Try today’s Solitaire challenge
          </Link>
          <Link href="/spider-challenge" className="font-semibold text-primary underline-offset-2 hover:underline">
            Try today’s Spider Solitaire challenge
          </Link>
          <Link href="/freecell-challenge" className="font-semibold text-primary underline-offset-2 hover:underline">
            Try today’s FreeCell Solitaire challenge
          </Link>
          <Link href="/pyramid-challenge" className="font-semibold text-primary underline-offset-2 hover:underline">
            Try today’s Pyramid Solitaire challenge
          </Link>
          <Link href="/tripeaks-challenge" className="font-semibold text-primary underline-offset-2 hover:underline">
            Try today’s Tripeaks Solitaire challenge
          </Link>
          <Link href="/crescent-challenge" className="font-semibold text-primary underline-offset-2 hover:underline">
            Try today’s Crescent Solitaire challenge
          </Link>
          <Link href="/color-loops-challenge" className="font-semibold text-primary underline-offset-2 hover:underline">
            Try today’s Color Loops challenge
          </Link>
          <Link href="/color-fill-challenge" className="font-semibold text-primary underline-offset-2 hover:underline">
            Try today’s Color Fill challenge
          </Link>
          <Link href="/color-balls-challenge" className="font-semibold text-primary underline-offset-2 hover:underline">
            Try today’s Color Balls challenge
          </Link>
          <Link href="/tens-challenge" className="font-semibold text-primary underline-offset-2 hover:underline">
            Try today’s Tens challenge
          </Link>
          <Link href="/crossword-challenge" className="font-semibold text-primary underline-offset-2 hover:underline">
            Try today’s Crossword challenge
          </Link>
          <Link href="/number-search-challenge" className="font-semibold text-primary underline-offset-2 hover:underline">
            Try today’s Number Search challenge
          </Link>
          <Link href="/number-path-challenge" className="font-semibold text-primary underline-offset-2 hover:underline">
            Try today’s Number Path challenge
          </Link>
          <Link href="/color-connect-challenge" className="font-semibold text-primary underline-offset-2 hover:underline">
            Try today’s Color Connect challenge
          </Link>
          <Link href="/mastermind-challenge" className="font-semibold text-primary underline-offset-2 hover:underline">
            Try today’s Mastermind challenge
          </Link>
          <Link href="/typing-rush-challenge" className="font-semibold text-primary underline-offset-2 hover:underline">
            Try today’s Typing Rush challenge
          </Link>
          <Link href="/shikaku-challenge" className="font-semibold text-primary underline-offset-2 hover:underline">
            Try today’s Shikaku challenge
          </Link>
          <Link href="/ring-sort-challenge" className="font-semibold text-primary underline-offset-2 hover:underline">
            Try today’s Ring Sort challenge
          </Link>
          {BOLT_SORT_VISIBLE && (
          <Link href="/bolt-sort-challenge" className="font-semibold text-primary underline-offset-2 hover:underline">
            Try today’s Bolt Sort challenge
          </Link>
          )}
          <Link href="/traffic-jam-challenge" className="font-semibold text-primary underline-offset-2 hover:underline">
            Try today’s Traffic Jam challenge
          </Link>
          <Link href="/parking-lot-challenge" className="font-semibold text-primary underline-offset-2 hover:underline">
            Try today’s Parking Lot challenge
          </Link>
          <Link href="/animal-escape-challenge" className="font-semibold text-primary underline-offset-2 hover:underline">
            Try today’s Animal Escape challenge
          </Link>
          <Link href="/odd-images-challenge" className="font-semibold text-primary underline-offset-2 hover:underline">
            Try today’s Odd Images challenge
          </Link>
          <Link href="/memory-order-challenge" className="font-semibold text-primary underline-offset-2 hover:underline">
            Try today’s Memory Order challenge
          </Link>
          <Link href="/mahjong-challenge" className="font-semibold text-primary underline-offset-2 hover:underline">
            Try today’s Mahjong challenge
          </Link>
        </div>
      </section>
      </MobileContentDisclosure>
    </div>
  );
}

function GameViewToolbar({
  view,
  onViewChange,
  search,
  onSearchChange,
}: {
  view: PortalGameView;
  onViewChange: (view: PortalGameView) => void;
  search: string;
  onSearchChange: (value: string) => void;
}) {
  const views: { id: PortalGameView; label: string; icon: LucideIcon }[] = [
    { id: "list", label: "List view", icon: List },
    { id: "grid", label: "Grid view", icon: LayoutGrid },
    { id: "box", label: "Card view", icon: LayoutDashboard },
  ];
  return (
    <div className="flex items-center gap-2">
      <div className="relative min-w-0 flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          type="search"
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Search games…"
          aria-label="Search games"
          className="h-10 w-full rounded-xl border border-border bg-background pl-9 pr-9 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-primary/60 focus:ring-2 focus:ring-primary/15"
        />
        {search && (
          <button
            type="button"
            onClick={() => onSearchChange("")}
            aria-label="Clear search"
            className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
      <div className="flex shrink-0 items-center rounded-xl border border-border bg-card p-1" role="group" aria-label="Game view">
        {views.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => onViewChange(id)}
            aria-label={label}
            aria-pressed={view === id}
            className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${view === id ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}
          >
            <Icon className="h-4 w-4" />
          </button>
        ))}
      </div>
    </div>
  );
}

function optimalPortalColumns(count: number, max: number): number {
  let best = 2;
  let bestScore = Infinity;
  for (let cols = 2; cols <= max; cols++) {
    const rows = Math.ceil(count / cols);
    const score = (cols * rows - count) * 1000 + rows * 10 + Math.abs(cols - max);
    if (score < bestScore) {
      bestScore = score;
      best = cols;
    }
  }
  return best;
}

const PORTAL_MOBILE_ROW_ITEM_CLASSES: Record<number, string[]> = {
  1: ["col-span-2 col-start-3"],
  2: ["col-span-3 col-start-1", "col-span-3 col-start-4"],
  3: ["col-span-2 col-start-1", "col-span-2 col-start-3", "col-span-2 col-start-5"],
};
const PORTAL_GRID_COLS_BASE: Record<number, string> = {
  1: "grid-cols-1",
  2: "grid-cols-2",
  3: "grid-cols-3",
  4: "grid-cols-4",
  5: "grid-cols-5",
  6: "grid-cols-6",
};
const PORTAL_GRID_COLS_SM: Record<number, string> = {
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-3",
  4: "sm:grid-cols-4",
};
const PORTAL_GRID_COLS_LG: Record<number, string> = {
  2: "lg:grid-cols-2",
  3: "lg:grid-cols-3",
  4: "lg:grid-cols-4",
  5: "lg:grid-cols-5",
};
const PORTAL_GRID_COLS_XL: Record<number, string> = {
  2: "xl:grid-cols-2",
  3: "xl:grid-cols-3",
  4: "xl:grid-cols-4",
  5: "xl:grid-cols-5",
  6: "xl:grid-cols-6",
};

function portalGridClass(count: number, balancedMobileRows: boolean): string {
  if (count <= 1) return "mx-auto w-full max-w-[15rem] grid-cols-1";
  const base = balancedMobileRows ? 6 : optimalPortalColumns(count, 3);
  const sm = optimalPortalColumns(count, 4);
  const lg = optimalPortalColumns(count, 5);
  const xl = optimalPortalColumns(count, 6);
  const classes = [PORTAL_GRID_COLS_BASE[base]];
  if (sm !== base) classes.push(PORTAL_GRID_COLS_SM[sm]);
  if (lg !== sm) classes.push(PORTAL_GRID_COLS_LG[lg]);
  if (xl !== lg) classes.push(PORTAL_GRID_COLS_XL[xl]);
  if (lg <= 2) classes.push("sm:mx-auto", "sm:max-w-xl", "lg:max-w-3xl");
  return classes.join(" ");
}

function PortalGameEntries({
  view,
  games,
  onOpen,
  heading,
}: {
  view: PortalGameView;
  games: PortalGameEntry[];
  onOpen: (href: string) => void;
  heading?: string;
}) {
  if (games.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-card/60 px-4 py-10 text-center">
        <p className="text-sm font-semibold text-foreground">No games match your search</p>
        <p className="mt-1 text-xs text-muted-foreground">Try a different name or clear the search box.</p>
      </div>
    );
  }

  const sections = (
    heading
      ? [{ key: "heading", label: heading, games }]
      : PORTAL_CATEGORY_ORDER
          .map((category) => ({
            key: category,
            label: PORTAL_CATEGORY_LABELS[category],
            games: games.filter((game) => game.category === category),
          }))
          .filter((section) => section.games.length > 0)
  ).sort((a, b) => Number(a.games.length % 3 !== 0) - Number(b.games.length % 3 !== 0));

  if (view === "list") {
    return (
      <div className="space-y-3 md:space-y-4">
        {sections.map(({ key, label, games: sectionGames }) => (
          <div key={key} className="space-y-1.5 md:space-y-2">
            <p className="px-1 text-xs font-bold uppercase tracking-[0.18em] text-card md:text-foreground">
              {key === "heading" && <Star className="mr-1 inline-block h-3.5 w-3.5 -translate-y-px fill-amber-400 text-amber-500" />}
              {label}
            </p>
            {sectionGames.map((game) => (
              <div key={game.id} className="relative">
                <button
                  type="button"
                  onClick={() => onOpen(game.href)}
                  className="flex w-full items-center gap-2.5 rounded-xl border border-border bg-card px-3 py-2 pr-12 text-left transition-all hover:border-primary/40 hover:bg-muted/50 active:scale-[0.99] md:gap-3 md:py-2.5 md:pr-14"
                >
                  <GameCover game={game.id} className="h-9 w-9 rounded-xl bg-white/75 shadow-sm ring-1 ring-black/5 dark:bg-slate-950/50 dark:ring-white/10 md:h-11 md:w-11" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold text-foreground">{game.name}</span>
                    <span className="block truncate text-xs text-muted-foreground">{game.tagline}</span>
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                </button>
                <FavoriteButton gameId={game.id} className="absolute right-8 top-1/2 h-7 w-7 -translate-y-1/2 bg-card md:right-9 md:h-8 md:w-8" />
              </div>
            ))}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {sections.map(({ key, label, games: sectionGames }) => {
        const mobileRowSizes = portalMobileRowSizes(sectionGames.length);
        const useBalancedMobileRows = sectionGames.length % 3 !== 0;
        const renderGameTile = (game: PortalGameEntry, layoutClass = "") => {
          const Icon = game.icon;
          const image = GAME_IMAGES[game.id];
          return (
            <div
              key={game.id}
              className={`group relative isolate ${layoutClass} aspect-square overflow-hidden rounded-2xl border border-border/60 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-lg ${game.gradient}`}
            >
              <button
                type="button"
                onClick={() => onOpen(game.href)}
                aria-label={game.name}
                className="absolute inset-0 z-[5]"
              />
              {image ? (
                <>
                  <img
                    src={image}
                    alt=""
                    aria-hidden="true"
                    className="absolute inset-0 h-full w-full scale-125 object-cover opacity-70 blur-xl"
                  />
                  <img
                    src={image}
                    alt=""
                    loading="lazy"
                    className="absolute inset-0 h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
                  />
                </>
              ) : (
                <span className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-4">
                  <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/75 shadow-sm ring-1 ring-black/5 dark:bg-slate-950/50 dark:ring-white/10">
                    <Icon className={`h-8 w-8 ${game.color}`} />
                  </span>
                  <span className="text-center text-sm font-black leading-tight text-slate-900 dark:text-white">{game.name}</span>
                </span>
              )}
              <FavoriteButton gameId={game.id} className="absolute right-0 top-0 z-10 h-7 w-7 bg-white/70 dark:bg-slate-950/60" />
            </div>
          );
        };
        return (
          <div key={key} className="space-y-2">
            <p className="px-1 text-xs font-bold uppercase tracking-[0.18em] text-card md:text-foreground">
              {key === "heading" && <Star className="mr-1 inline-block h-3.5 w-3.5 -translate-y-px fill-amber-400 text-amber-500" />}
              {label}
            </p>
            <div className={`grid gap-2.5 ${portalGridClass(sectionGames.length, useBalancedMobileRows)}`}>
              {useBalancedMobileRows ? (() => {
                let offset = 0;
                return mobileRowSizes.map((rowSize, rowIndex) => {
                  const rowGames = sectionGames.slice(offset, offset + rowSize);
                  offset += rowSize;
                  return (
                    <div key={rowIndex} className="col-span-full grid grid-cols-6 gap-2.5 md:contents">
                      {rowGames.map((game, itemIndex) => renderGameTile(
                        game,
                        `${PORTAL_MOBILE_ROW_ITEM_CLASSES[rowSize][itemIndex]} md:col-span-1 md:col-start-auto`,
                      ))}
                    </div>
                  );
                });
              })() : sectionGames.map((game) => renderGameTile(game))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function PortalFavoriteGames({
  view,
  games,
  onOpen,
}: {
  view: PortalGameView;
  games: PortalGameEntry[];
  onOpen: (href: string) => void;
}) {
  const { favorites } = useFavorites();
  const favoriteGames = games.filter((game) => favorites.has(game.id));
  if (favoriteGames.length === 0) return null;
  return (
    <div className="space-y-4">
      <PortalGameEntries view={view} games={favoriteGames} onOpen={onOpen} heading="Favorites" />
      <div className="border-t border-border/60" aria-hidden="true" />
    </div>
  );
}

function DailyChallengeLinks({
  compact,
  onOpen,
}: {
  compact: boolean;
  onOpen: (href: string) => void;
}) {
  const challenges = [
    ...DAILY_CHALLENGE_LINKS,
    ...(BOLT_SORT_VISIBLE
      ? [{
          gameId: "bolt-sort",
          name: "Bolt Sort",
          category: "sorting" as const,
          href: "/bolt-sort-challenge",
          description: "One shared bolt puzzle each day",
        }]
      : []),
    ...(RUBIKS_VISIBLE
      ? [{
          gameId: "rubiks",
          name: "Rubik's Cube",
          category: "arcade" as const,
          href: "/rubiks?daily=1",
          description: "One shared scramble each day",
        }]
      : []),
    ...(Object.keys(QUIZ_SUBJECTS) as QuizSubject[]).map((id) => {
      const subject = QUIZ_SUBJECTS[id];
      return {
        gameId: quizGameId(id),
        name: `${subject.shortName} Quiz`,
        category: "quiz" as const,
        href: `/quiz-challenge/${id}`,
        description: `One shared ${subject.shortName.toLowerCase()} quiz each day`,
      };
    }),
  ];
  const groups = GAME_CATEGORY_ORDER.map((category) => ({
    category,
    label: GAME_CATEGORY_LABELS[category],
    challenges: challenges.filter((challenge) => challenge.category === category),
  })).filter((group) => group.challenges.length > 0);

  return (
    <div className="space-y-4">
      {groups.map((group) => (
        <section key={group.category} className="space-y-2">
          <h3 className="px-1 text-[11px] font-bold uppercase tracking-[0.14em] text-orange-800 dark:text-orange-200">
            {group.label}
          </h3>
          <div className={compact ? "space-y-2" : "grid grid-cols-2 gap-3 lg:grid-cols-3"}>
            {group.challenges.map((challenge) => (
              <button
                key={challenge.gameId}
                type="button"
                onClick={() => onOpen(challenge.href)}
                className={`flex w-full items-center gap-3 rounded-xl border border-orange-200 bg-white/60 text-left transition-all hover:bg-white/90 dark:border-orange-800/40 dark:bg-orange-950/30 dark:hover:bg-orange-950/50 ${
                  compact ? "px-3 py-2.5" : "px-4 py-3"
                }`}
              >
                <GameCover game={challenge.gameId} className="h-9 w-9 shrink-0 rounded-lg object-cover" />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">{challenge.name}</span>
                  <span className="block text-xs text-muted-foreground">{challenge.description}</span>
                </span>
                <span className="shrink-0 text-sm text-orange-500" aria-hidden="true">→</span>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
