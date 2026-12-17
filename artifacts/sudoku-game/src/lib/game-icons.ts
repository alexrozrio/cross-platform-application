import {
  Bomb,
  Box,
  Brain,
  Calculator,
  CircleHelp,
  FlaskConical,
  Globe,
  Grid2x2,
  Images,
  Grid3x3,
  LayoutGrid,
  Layers,
  ListOrdered,
  Puzzle,
  Route as RouteIcon,
  WholeWord,
  LetterText,
  type LucideIcon,
} from "lucide-react";
import { Snake as SnakeIcon } from "@/components/snake-icon";
import { PipeConnect as PipeConnectIcon } from "@/components/pipe-connect-icon";
import { MathsOperator as MathsOperatorIcon } from "@/components/maths-operator-icon";
import { LightConnect as LightConnectIcon } from "@/components/light-connect-icon";
import { Aptitude as AptitudeIcon } from "@/components/aptitude-icon";
import { BoxPush as BoxPushIcon } from "@/components/box-push-icon";
import { LiquidTube as LiquidTubeIcon } from "@/components/liquid-tube-icon";
import { BallSort as BallSortIcon } from "@/components/ball-sort-icon";
import { NumberSums as NumberSumsIcon } from "@/components/number-sums-icon";
import { Nonogram as NonogramIcon } from "@/components/nonogram-icon";
import { FindNumber as FindNumberIcon } from "@/components/find-number-icon";
import { Solitaire as SolitaireIcon } from "@/components/solitaire-icon";
import { Spider as SpiderIcon } from "@/components/spider-icon";
import { Freecell as FreecellIcon } from "@/components/freecell-icon";
import { Pyramid as PyramidIcon } from "@/components/pyramid-icon";
import { Tripeaks as TripeaksIcon } from "@/components/tripeaks-icon";
import { Crescent as CrescentIcon } from "@/components/crescent-icon";
import { ColorLoops as ColorLoopsIcon } from "@/components/color-loops-icon";
import { ColorFill as ColorFillIcon } from "@/components/color-fill-icon";
import { ColorBalls as ColorBallsIcon } from "@/components/color-balls-icon";
import { Tens as TensIcon } from "@/components/tens-icon";
import { Shikaku as ShikakuIcon } from "@/components/shikaku-icon";
import { Crossword as CrosswordIcon } from "@/components/crossword-icon";
import { NumberSearch as NumberSearchIcon } from "@/components/number-search-icon";
import { NumberPath as NumberPathIcon } from "@/components/number-path-icon";
import { ColorConnect as ColorConnectIcon } from "@/components/color-connect-icon";
import { Mastermind as MastermindIcon } from "@/components/mastermind-icon";
import { RingSort as RingSortIcon } from "@/components/ring-sort-icon";
import { BoltSort as BoltSortIcon } from "@/components/bolt-sort-icon";
import { TrafficJam as TrafficJamIcon } from "@/components/traffic-jam-icon";
import { ParkingLot as ParkingLotIcon } from "@/components/parking-lot-icon";
import { AnimalEscape as AnimalEscapeIcon } from "@/components/animal-escape-icon";
import { BallRoll as BallRollIcon } from "@/components/ball-roll-icon";
import { TypingRush as TypingRushIcon } from "@/components/typing-rush-icon";

/**
 * Shared game icons used across the app (challenges, leaderboards, home).
 * Keys are game IDs — the three quiz games each get their own icon.
 */
export const GAME_ICONS: Record<string, LucideIcon> = {
  sudoku: Grid3x3,
  memory: Brain,
  jigsaw: Puzzle,
  "word-search": WholeWord,
  minesweeper: Bomb,
  "slide-puzzle": Grid2x2,
  "game-2048": LayoutGrid,
  jumble: LetterText,
  snake: SnakeIcon,
  "pipe-connect": PipeConnectIcon,
  "maths-operator": MathsOperatorIcon,
  "light-connect": LightConnectIcon,
  "ball-roll": BallRollIcon,
  maze: RouteIcon,
  aptitude: AptitudeIcon,
  "box-push": BoxPushIcon,
  "liquid-tube": LiquidTubeIcon,
  "ball-sort": BallSortIcon,
  "number-sums": NumberSumsIcon,
  "nonogram": NonogramIcon,
  "find-number": FindNumberIcon,
  solitaire: SolitaireIcon,
  spider: SpiderIcon,
  freecell: FreecellIcon,
  pyramid: PyramidIcon,
  tripeaks: TripeaksIcon,
  crescent: CrescentIcon,
  "color-loops": ColorLoopsIcon,
  "color-fill": ColorFillIcon,
  "color-balls": ColorBallsIcon,
  "tens": TensIcon,
  "shikaku": ShikakuIcon,
  "crossword": CrosswordIcon,
  "number-search": NumberSearchIcon,
  "number-path": NumberPathIcon,
  "color-connect": ColorConnectIcon,
  "mastermind": MastermindIcon,
  "typing-rush": TypingRushIcon,
  "ring-sort": RingSortIcon,
  "bolt-sort": BoltSortIcon,
  "traffic-jam": TrafficJamIcon,
  "parking-lot": ParkingLotIcon,
  "animal-escape": AnimalEscapeIcon,
  rubiks: Box,
  "science-quiz": FlaskConical,
  "maths-quiz": Calculator,
  "gk-quiz": Globe,
  "odd-images": Images,
  "memory-order": ListOrdered,
  mahjong: Layers,
};

export function gameIcon(id: string | null | undefined): LucideIcon {
  return (id && GAME_ICONS[id]) || CircleHelp;
}

/** Accent text color per game, matching each game's theme across the app. */
export const GAME_ICON_COLORS: Record<string, string> = {
  sudoku: "text-primary",
  memory: "text-indigo-500",
  jigsaw: "text-amber-500",
  "word-search": "text-indigo-600",
  minesweeper: "text-emerald-600",
  "slide-puzzle": "text-sky-600",
  "game-2048": "text-orange-600",
  jumble: "text-cyan-600",
  snake: "text-green-600",
  "pipe-connect": "text-blue-600",
  "maths-operator": "text-indigo-600",
  "light-connect": "text-amber-500",
  "ball-roll": "text-sky-600",
  maze: "text-teal-600",
  aptitude: "text-purple-600",
  "box-push": "text-lime-600",
  "liquid-tube": "text-cyan-600",
  "ball-sort": "text-pink-600",
  "number-sums": "text-indigo-600",
  "nonogram": "text-teal-600",
  "find-number": "text-purple-600",
  solitaire: "text-rose-600",
  spider: "text-violet-600",
  freecell: "text-violet-600",
  pyramid: "text-amber-600",
  tripeaks: "text-emerald-600",
  crescent: "text-sky-600",
  "color-loops": "text-rose-600",
  "color-fill": "text-violet-600",
  "color-balls": "text-rose-600",
  "tens": "text-indigo-600",
  "shikaku": "text-sky-600",
  "crossword": "text-amber-700",
  "number-search": "text-emerald-600",
  "number-path": "text-indigo-600",
  "color-connect": "text-purple-600",
  "mastermind": "text-rose-600",
  "typing-rush": "text-sky-600",
  "ring-sort": "text-indigo-600",
  "bolt-sort": "text-orange-600",
  "traffic-jam": "text-red-600",
  "parking-lot": "text-orange-600",
  "animal-escape": "text-amber-500",
  rubiks: "text-rose-600",
  "science-quiz": "text-indigo-600",
  "maths-quiz": "text-sky-600",
  "gk-quiz": "text-amber-600",
  "odd-images": "text-teal-600",
  "memory-order": "text-fuchsia-600",
  mahjong: "text-emerald-600",
};

export function gameIconColor(id: string | null | undefined): string {
  return (id && GAME_ICON_COLORS[id]) || "text-muted-foreground";
}
