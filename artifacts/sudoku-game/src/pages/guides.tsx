import { Link } from "wouter";
import {
  ArrowLeft,
  BookOpen,
  Brain,
  Calculator,
  CalendarCheck,
  FlaskConical,
  Globe,
  Grid2x2,
  Box,
  Grid3x3,
  Images,
  LayoutGrid,
  LetterText,
  ListOrdered,
  Layers,
  Puzzle,
  Rocket,
  Route as RouteIcon,
  Search,
  Bomb,
  Trophy,
  type LucideIcon,
} from "lucide-react";
import { Snake } from "@/components/snake-icon";
import { PipeConnect } from "@/components/pipe-connect-icon";
import { BallRoll } from "@/components/ball-roll-icon";
import { MathsOperator } from "@/components/maths-operator-icon";
import { LightConnect } from "@/components/light-connect-icon";
import { Aptitude } from "@/components/aptitude-icon";
import { BoxPush } from "@/components/box-push-icon";
import { LiquidTube } from "@/components/liquid-tube-icon";
import { BallSort } from "@/components/ball-sort-icon";
import { NumberSums } from "@/components/number-sums-icon";
import { Nonogram } from "@/components/nonogram-icon";
import { FindNumber } from "@/components/find-number-icon";
import { Solitaire } from "@/components/solitaire-icon";
import { Spider } from "@/components/spider-icon";
import { Freecell } from "@/components/freecell-icon";
import { Pyramid } from "@/components/pyramid-icon";
import { Tripeaks } from "@/components/tripeaks-icon";
import { Crescent } from "@/components/crescent-icon";
import { ColorLoops } from "@/components/color-loops-icon";
import { ColorFill } from "@/components/color-fill-icon";
import { ColorBalls } from "@/components/color-balls-icon";
import { Tens } from "@/components/tens-icon";
import { Crossword } from "@/components/crossword-icon";
import { NumberSearch } from "@/components/number-search-icon";
import { NumberPath } from "@/components/number-path-icon";
import { ColorConnect } from "@/components/color-connect-icon";
import { Mastermind } from "@/components/mastermind-icon";
import { TypingRush } from "@/components/typing-rush-icon";
import { Shikaku } from "@/components/shikaku-icon";
import { RingSort } from "@/components/ring-sort-icon";
import { BoltSort } from "@/components/bolt-sort-icon";
import { TrafficJam } from "@/components/traffic-jam-icon";
import { ParkingLot } from "@/components/parking-lot-icon";
import { AnimalEscape } from "@/components/animal-escape-icon";
import { BOLT_SORT_VISIBLE } from "@/lib/bolt-sort";
import { usePageMeta } from "@/components/page-meta";
import { RUBIKS_VISIBLE } from "@/lib/rubiks";

type GuideTheme = {
  section: string;
  icon: string;
  card: string;
  btn: string;
};

const THEMES: Record<string, GuideTheme> = {
  common: {
    section: "border-border",
    icon: "text-primary",
    card: "border-border/70 bg-muted/40",
    btn: "bg-primary text-primary-foreground hover:bg-primary/90",
  },
  sudoku: {
    section: "border-primary/30",
    icon: "text-primary",
    card: "border-primary/25 bg-primary/5",
    btn: "bg-primary text-primary-foreground hover:bg-primary/90",
  },
  memory: {
    section: "border-fuchsia-200/70 dark:border-fuchsia-900/50",
    icon: "text-fuchsia-700 dark:text-fuchsia-300",
    card: "border-fuchsia-200/70 bg-fuchsia-50/60 dark:border-fuchsia-900/50 dark:bg-fuchsia-950/20",
    btn: "bg-fuchsia-700 text-white hover:bg-fuchsia-800",
  },
  jigsaw: {
    section: "border-amber-200/70 dark:border-amber-900/50",
    icon: "text-amber-700 dark:text-amber-300",
    card: "border-amber-200/70 bg-amber-50/60 dark:border-amber-900/50 dark:bg-amber-950/20",
    btn: "bg-amber-700 text-white hover:bg-amber-800",
  },
  "word-search": {
    section: "border-indigo-200/70 dark:border-indigo-900/50",
    icon: "text-indigo-700 dark:text-indigo-300",
    card: "border-indigo-200/70 bg-indigo-50/60 dark:border-indigo-900/50 dark:bg-indigo-950/20",
    btn: "bg-indigo-700 text-white hover:bg-indigo-800",
  },
  minesweeper: {
    section: "border-emerald-200/70 dark:border-emerald-900/50",
    icon: "text-emerald-700 dark:text-emerald-300",
    card: "border-emerald-200/70 bg-emerald-50/60 dark:border-emerald-900/50 dark:bg-emerald-950/20",
    btn: "bg-emerald-700 text-white hover:bg-emerald-800",
  },
  "slide-puzzle": {
    section: "border-sky-200/70 dark:border-sky-900/50",
    icon: "text-sky-700 dark:text-sky-300",
    card: "border-sky-200/70 bg-sky-50/60 dark:border-sky-900/50 dark:bg-sky-950/20",
    btn: "bg-sky-700 text-white hover:bg-sky-800",
  },
  "game-2048": {
    section: "border-orange-200/70 dark:border-orange-900/50",
    icon: "text-orange-700 dark:text-orange-300",
    card: "border-orange-200/70 bg-orange-50/60 dark:border-orange-900/50 dark:bg-orange-950/20",
    btn: "bg-orange-700 text-white hover:bg-orange-800",
  },
  jumble: {
    section: "border-cyan-200/70 dark:border-cyan-900/50",
    icon: "text-cyan-700 dark:text-cyan-300",
    card: "border-cyan-200/70 bg-cyan-50/60 dark:border-cyan-900/50 dark:bg-cyan-950/20",
    btn: "bg-cyan-700 text-white hover:bg-cyan-800",
  },
  snake: {
    section: "border-green-200/70 dark:border-green-900/50",
    icon: "text-green-700 dark:text-green-300",
    card: "border-green-200/70 bg-green-50/60 dark:border-green-900/50 dark:bg-green-950/20",
    btn: "bg-green-700 text-white hover:bg-green-700",
  },
  "pipe-connect": {
    section: "border-sky-200/70 dark:border-sky-900/50",
    icon: "text-sky-700 dark:text-sky-300",
    card: "border-sky-200/70 bg-sky-50/60 dark:border-sky-900/50 dark:bg-sky-950/20",
    btn: "bg-sky-700 text-white hover:bg-sky-800",
  },
  "ball-roll": {
    section: "border-sky-200/70 dark:border-sky-900/50",
    icon: "text-sky-700 dark:text-sky-300",
    card: "border-sky-200/70 bg-sky-50/60 dark:border-sky-900/50 dark:bg-sky-950/20",
    btn: "bg-sky-700 text-white hover:bg-sky-800",
  },
  maze: {
    section: "border-teal-200/70 dark:border-teal-900/50",
    icon: "text-teal-700 dark:text-teal-300",
    card: "border-teal-200/70 bg-teal-50/60 dark:border-teal-900/50 dark:bg-teal-950/20",
    btn: "bg-teal-700 text-white hover:bg-teal-800",
  },
  "maths-operator": {
    section: "border-indigo-200/70 dark:border-indigo-900/50",
    icon: "text-indigo-700 dark:text-indigo-300",
    card: "border-indigo-200/70 bg-indigo-50/60 dark:border-indigo-900/50 dark:bg-indigo-950/20",
    btn: "bg-indigo-700 text-white hover:bg-indigo-800",
  },
  "light-connect": {
    section: "border-amber-200/70 dark:border-amber-900/50",
    icon: "text-amber-700 dark:text-amber-300",
    card: "border-amber-200/70 bg-amber-50/60 dark:border-amber-900/50 dark:bg-amber-950/20",
    btn: "bg-amber-600 text-white hover:bg-amber-700",
  },
  aptitude: {
    section: "border-purple-200/70 dark:border-purple-900/50",
    icon: "text-purple-700 dark:text-purple-300",
    card: "border-purple-200/70 bg-purple-50/60 dark:border-purple-900/50 dark:bg-purple-950/20",
    btn: "bg-purple-700 text-white hover:bg-purple-800",
  },
  "box-push": {
    section: "border-lime-200/70 dark:border-lime-900/50",
    icon: "text-lime-700 dark:text-lime-300",
    card: "border-lime-200/70 bg-lime-50/60 dark:border-lime-900/50 dark:bg-lime-950/20",
    btn: "bg-lime-700 text-white hover:bg-lime-800",
  },
  "liquid-tube": {
    section: "border-cyan-200/70 dark:border-cyan-900/50",
    icon: "text-cyan-700 dark:text-cyan-300",
    card: "border-cyan-200/70 bg-cyan-50/60 dark:border-cyan-900/50 dark:bg-cyan-950/20",
    btn: "bg-cyan-700 text-white hover:bg-cyan-800",
  },
  "ball-sort": {
    section: "border-pink-200/70 dark:border-pink-900/50",
    icon: "text-pink-700 dark:text-pink-300",
    card: "border-pink-200/70 bg-pink-50/60 dark:border-pink-900/50 dark:bg-pink-950/20",
    btn: "bg-pink-700 text-white hover:bg-pink-800",
  },
  "number-sums": {
    section: "border-indigo-200/70 dark:border-indigo-900/50",
    icon: "text-indigo-700 dark:text-indigo-300",
    card: "border-indigo-200/70 bg-indigo-50/60 dark:border-indigo-900/50 dark:bg-indigo-950/20",
    btn: "bg-indigo-700 text-white hover:bg-indigo-800",
  },
  "nonogram": {
    section: "border-teal-200/70 dark:border-teal-900/50",
    icon: "text-teal-700 dark:text-teal-300",
    card: "border-teal-200/70 bg-teal-50/60 dark:border-teal-900/50 dark:bg-teal-950/20",
    btn: "bg-teal-700 text-white hover:bg-teal-800",
  },
  "find-number": {
    section: "border-purple-200/70 dark:border-purple-900/50",
    icon: "text-purple-700 dark:text-purple-300",
    card: "border-purple-200/70 bg-purple-50/60 dark:border-purple-900/50 dark:bg-purple-950/20",
    btn: "bg-purple-700 text-white hover:bg-purple-800",
  },
  "solitaire": {
    section: "border-rose-200/70 dark:border-rose-900/50",
    icon: "text-rose-700 dark:text-rose-300",
    card: "border-rose-200/70 bg-rose-50/60 dark:border-rose-900/50 dark:bg-rose-950/20",
    btn: "bg-rose-700 text-white hover:bg-rose-800",
  },
  "spider": {
    section: "border-violet-200/70 dark:border-violet-900/50",
    icon: "text-violet-700 dark:text-violet-300",
    card: "border-violet-200/70 bg-violet-50/60 dark:border-violet-900/50 dark:bg-violet-950/20",
    btn: "bg-violet-700 text-white hover:bg-violet-800",
  },
  "freecell": {
    section: "border-blue-200/70 dark:border-blue-900/50",
    icon: "text-blue-700 dark:text-blue-300",
    card: "border-blue-200/70 bg-blue-50/60 dark:border-blue-900/50 dark:bg-blue-950/20",
    btn: "bg-blue-700 text-white hover:bg-blue-800",
  },
  "pyramid": {
    section: "border-amber-200/70 dark:border-amber-900/50",
    icon: "text-amber-700 dark:text-amber-300",
    card: "border-amber-200/70 bg-amber-50/60 dark:border-amber-900/50 dark:bg-amber-950/20",
    btn: "bg-amber-700 text-white hover:bg-amber-800",
  },
  "tripeaks": {
    section: "border-emerald-200/70 dark:border-emerald-900/50",
    icon: "text-emerald-700 dark:text-emerald-300",
    card: "border-emerald-200/70 bg-emerald-50/60 dark:border-emerald-900/50 dark:bg-emerald-950/20",
    btn: "bg-emerald-700 text-white hover:bg-emerald-800",
  },
  "crescent": {
    section: "border-sky-200/70 dark:border-sky-900/50",
    icon: "text-sky-700 dark:text-sky-300",
    card: "border-sky-200/70 bg-sky-50/60 dark:border-sky-900/50 dark:bg-sky-950/20",
    btn: "bg-sky-700 text-white hover:bg-sky-800",
  },
  "color-loops": {
    section: "border-rose-200/70 dark:border-rose-900/50",
    icon: "text-rose-700 dark:text-rose-300",
    card: "border-rose-200/70 bg-rose-50/60 dark:border-rose-900/50 dark:bg-rose-950/20",
    btn: "bg-rose-700 text-white hover:bg-rose-800",
  },
  "color-fill": {
    section: "border-violet-200/70 dark:border-violet-900/50",
    icon: "text-violet-700 dark:text-violet-300",
    card: "border-violet-200/70 bg-violet-50/60 dark:border-violet-900/50 dark:bg-violet-950/20",
    btn: "bg-violet-700 text-white hover:bg-violet-800",
  },
  "color-balls": {
    section: "border-rose-200/70 dark:border-rose-900/50",
    icon: "text-rose-700 dark:text-rose-300",
    card: "border-rose-200/70 bg-rose-50/60 dark:border-rose-900/50 dark:bg-rose-950/20",
    btn: "bg-rose-700 text-white hover:bg-rose-800",
  },
  "tens": {
    section: "border-indigo-200/70 dark:border-indigo-900/50",
    icon: "text-indigo-700 dark:text-indigo-300",
    card: "border-indigo-200/70 bg-indigo-50/60 dark:border-indigo-900/50 dark:bg-indigo-950/20",
    btn: "bg-indigo-700 text-white hover:bg-indigo-800",
  },
  "crossword": {
    section: "border-amber-200/70 dark:border-amber-900/50",
    icon: "text-amber-700 dark:text-amber-300",
    card: "border-amber-200/70 bg-amber-50/60 dark:border-amber-900/50 dark:bg-amber-950/20",
    btn: "bg-amber-700 text-white hover:bg-amber-800",
  },
  "number-search": {
    section: "border-emerald-200/70 dark:border-emerald-900/50",
    icon: "text-emerald-700 dark:text-emerald-300",
    card: "border-emerald-200/70 bg-emerald-50/60 dark:border-emerald-900/50 dark:bg-emerald-950/20",
    btn: "bg-emerald-700 text-white hover:bg-emerald-800",
  },
  "number-path": {
    section: "border-indigo-200/70 dark:border-indigo-900/50",
    icon: "text-indigo-700 dark:text-indigo-300",
    card: "border-indigo-200/70 bg-indigo-50/60 dark:border-indigo-900/50 dark:bg-indigo-950/20",
    btn: "bg-indigo-700 text-white hover:bg-indigo-800",
  },
  "color-connect": {
    section: "border-purple-200/70 dark:border-purple-900/50",
    icon: "text-purple-700 dark:text-purple-300",
    card: "border-purple-200/70 bg-purple-50/60 dark:border-purple-900/50 dark:bg-purple-950/20",
    btn: "bg-purple-700 text-white hover:bg-purple-800",
  },
  "mastermind": {
    section: "border-rose-200/70 dark:border-rose-900/50",
    icon: "text-rose-700 dark:text-rose-300",
    card: "border-rose-200/70 bg-rose-50/60 dark:border-rose-900/50 dark:bg-rose-950/20",
    btn: "bg-rose-700 text-white hover:bg-rose-800",
  },
  "typing-rush": {
    section: "border-sky-200/70 dark:border-sky-900/50",
    icon: "text-sky-700 dark:text-sky-300",
    card: "border-sky-200/70 bg-sky-50/60 dark:border-sky-900/50 dark:bg-sky-950/20",
    btn: "bg-sky-700 text-white hover:bg-sky-800",
  },
  "shikaku": {
    section: "border-sky-200/70 dark:border-sky-900/50",
    icon: "text-sky-700 dark:text-sky-300",
    card: "border-sky-200/70 bg-sky-50/60 dark:border-sky-900/50 dark:bg-sky-950/20",
    btn: "bg-sky-700 text-white hover:bg-sky-800",
  },
  "ring-sort": {
    section: "border-violet-200/70 dark:border-violet-900/50",
    icon: "text-violet-700 dark:text-violet-300",
    card: "border-violet-200/70 bg-violet-50/60 dark:border-violet-900/50 dark:bg-violet-950/20",
    btn: "bg-violet-700 text-white hover:bg-violet-800",
  },
  "bolt-sort": {
    section: "border-orange-200/70 dark:border-orange-900/50",
    icon: "text-orange-700 dark:text-orange-300",
    card: "border-orange-200/70 bg-orange-50/60 dark:border-orange-900/50 dark:bg-orange-950/20",
    btn: "bg-orange-700 text-white hover:bg-orange-800",
  },
  "traffic-jam": {
    section: "border-red-200/70 dark:border-red-900/50",
    icon: "text-red-700 dark:text-red-300",
    card: "border-red-200/70 bg-red-50/60 dark:border-red-900/50 dark:bg-red-950/20",
    btn: "bg-red-700 text-white hover:bg-red-800",
  },
  "parking-lot": {
    section: "border-orange-200/70 dark:border-orange-900/50",
    icon: "text-orange-700 dark:text-orange-300",
    card: "border-orange-200/70 bg-orange-50/60 dark:border-orange-900/50 dark:bg-orange-950/20",
    btn: "bg-orange-700 text-white hover:bg-orange-800",
  },
  "animal-escape": {
    section: "border-amber-200/70 dark:border-amber-900/50",
    icon: "text-amber-700 dark:text-amber-300",
    card: "border-amber-200/70 bg-amber-50/60 dark:border-amber-900/50 dark:bg-amber-950/20",
    btn: "bg-amber-700 text-white hover:bg-amber-800",
  },
  "odd-images": {
    section: "border-teal-200/70 dark:border-teal-900/50",
    icon: "text-teal-700 dark:text-teal-300",
    card: "border-teal-200/70 bg-teal-50/60 dark:border-teal-900/50 dark:bg-teal-950/20",
    btn: "bg-teal-700 text-white hover:bg-teal-800",
  },
  "memory-order": {
    section: "border-fuchsia-200/70 dark:border-fuchsia-900/50",
    icon: "text-fuchsia-700 dark:text-fuchsia-300",
    card: "border-fuchsia-200/70 bg-fuchsia-50/60 dark:border-fuchsia-900/50 dark:bg-fuchsia-950/20",
    btn: "bg-fuchsia-700 text-white hover:bg-fuchsia-800",
  },
  mahjong: {
    section: "border-emerald-200/70 dark:border-emerald-900/50",
    icon: "text-emerald-700 dark:text-emerald-300",
    card: "border-emerald-200/70 bg-emerald-50/60 dark:border-emerald-900/50 dark:bg-emerald-950/20",
    btn: "bg-emerald-700 text-white hover:bg-emerald-800",
  },
  rubiks: {
    section: "border-red-200/70 dark:border-red-900/50",
    icon: "text-red-700 dark:text-red-300",
    card: "border-red-200/70 bg-red-50/60 dark:border-red-900/50 dark:bg-red-950/20",
    btn: "bg-red-700 text-white hover:bg-red-800",
  },
  "science-quiz": {
    section: "border-violet-200/70 dark:border-violet-900/50",
    icon: "text-violet-700 dark:text-violet-300",
    card: "border-violet-200/70 bg-violet-50/60 dark:border-violet-900/50 dark:bg-violet-950/20",
    btn: "bg-violet-700 text-white hover:bg-violet-800",
  },
  "maths-quiz": {
    section: "border-orange-200/70 dark:border-orange-900/50",
    icon: "text-orange-700 dark:text-orange-300",
    card: "border-orange-200/70 bg-orange-50/60 dark:border-orange-900/50 dark:bg-orange-950/20",
    btn: "bg-orange-700 text-white hover:bg-orange-800",
  },
  "gk-quiz": {
    section: "border-rose-200/70 dark:border-rose-900/50",
    icon: "text-rose-700 dark:text-rose-300",
    card: "border-rose-200/70 bg-rose-50/60 dark:border-rose-900/50 dark:bg-rose-950/20",
    btn: "bg-rose-700 text-white hover:bg-rose-800",
  },
};

type GuideLink = { href: string; label: string; primary?: boolean };
type GuideCard = { title: string; detail: string };
type GuideArticle = { heading: string; paragraphs: string[] };

function GuideSection({
  id,
  title,
  themeKey,
  icon: Icon,
  intro,
  cards,
  details,
  tips,
  article,
  links,
}: {
  id: string;
  title: string;
  themeKey: keyof typeof THEMES;
  icon: LucideIcon;
  intro: string[];
  cards: GuideCard[];
  details: string;
  tips: string;
  article?: GuideArticle[];
  links: GuideLink[];
}) {
  const theme = THEMES[themeKey];
  return (
    <section
      aria-labelledby={`${id}-guide-title`}
      className={`space-y-4 rounded-2xl border bg-card p-5 sm:p-6 ${theme.section}`}
    >
      <div className={`flex items-center gap-2 ${theme.icon}`}>
        <Icon className="h-5 w-5" />
        <h2 id={`${id}-guide-title`} className="text-xl font-serif font-bold text-foreground">
          {title}
        </h2>
      </div>
      {intro.map((paragraph, i) => (
        <p key={i} className="text-sm leading-relaxed text-muted-foreground">
          {paragraph}
        </p>
      ))}
      <div className="grid gap-3 sm:grid-cols-3">
        {cards.map(({ title: cardTitle, detail }) => (
          <div key={cardTitle} className={`rounded-xl border p-3 ${theme.card}`}>
            <h3 className="text-sm font-semibold text-foreground">{cardTitle}</h3>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{detail}</p>
          </div>
        ))}
      </div>
      <p className="text-sm leading-relaxed text-muted-foreground">{details}</p>
      <p className="text-sm leading-relaxed text-muted-foreground">{tips}</p>
      {article?.map((section) => (
        <div key={section.heading} className="space-y-2 pt-2">
          <h3 className="text-base font-semibold text-foreground">{section.heading}</h3>
          {section.paragraphs.map((paragraph, i) => (
            <p key={i} className="text-sm leading-relaxed text-muted-foreground">{paragraph}</p>
          ))}
        </div>
      ))}
      <div className="flex flex-wrap gap-3">
        {links.map(({ href, label, primary }) => (
          <Link
            key={href + label}
            href={href}
            className={
              primary
                ? `rounded-lg px-4 py-2 font-semibold transition-colors ${theme.btn}`
                : "rounded-lg border border-border bg-background px-4 py-2 font-semibold text-foreground transition-colors hover:bg-muted"
            }
          >
            {label}
          </Link>
        ))}
      </div>
    </section>
  );
}

const QUIZ_LEVEL_CARDS: GuideCard[] = [
  { title: "Easy / Medium", detail: "5 questions in 2 minutes or 8 in 3 — friendlier questions and a gentle way to learn each subject." },
  { title: "Hard", detail: "10 questions in 4 minutes rewards confident recall and quick elimination of wrong options." },
  { title: "Expert", detail: "12 questions in 5 minutes — the biggest point base for the sharpest players." },
];

const QUIZ_SCORING =
  "Ranked points use the shared two-axis curve: the quiz level base is 220 / 416 / 716 / 1,174 across Easy → Expert (level anchor × quiz effort × par-time scale), accuracy sets the efficiency component, and beating par adds a speed bonus worth up to +10%. A fast, accurate run ranks highest. Every completed quiz also awards XP and gems that grow with the level.";

export default function Guides() {
  usePageMeta({
    title: "Game Guides: Every Puzzle Explained | Play Brain Games . Online",
    description:
      "Learn every game — Sudoku, Memory Match, Jigsaw, Word Search, Minesweeper, Slide Puzzle, 2048, Jumble Words, Snake, Maze, Pipe Connect, Ball Roll, Maths Operator, Light Connect, Aptitude, Box Push, Liquid Tube, Ball Sort, Number Sums, Nonogram, Find the Number, Solitaire, Spider Solitaire, FreeCell Solitaire, Pyramid Solitaire, Tripeaks Solitaire, Crescent Solitaire, Color Loops, Color Fill, Color Balls, Tens, Crossword, Number Search, Number Path, Color Connect, Mastermind, Typing Rush, Shikaku, Ring Sort, Traffic Jam, Parking Lot, Animal Escape, Odd Images, Memory Order, Mahjong Solitaire, and Science, Maths & GK quizzes — with practical strategies, history, and tips.",
    path: "/guides",
    type: "article",
  });

  return (
    <div className="mx-auto w-full max-w-3xl lg:max-w-5xl space-y-6 pb-12 animate-in fade-in duration-500">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-sm text-foreground transition-colors hover:bg-muted"
      >
        <ArrowLeft className="h-4 w-4" /> Back home
      </Link>

      <header className="space-y-3 rounded-2xl border border-border bg-card px-5 py-6 sm:px-7">
        <div className="flex items-center gap-2 text-sm font-semibold text-primary">
          <BookOpen className="h-4 w-4" />
          Play guides
        </div>
        <h1 className="text-3xl font-serif font-bold tracking-tight sm:text-4xl">
          Learn the games, then make your next move
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          Play Brain Games . Online is built for short, repeatable puzzle
          sessions. These guides explain the rules, offer practical ways to
          approach each board, and help you choose a comfortable starting point
          without turning practice into a test.
        </p>
        <nav aria-label="Guide sections" className="flex flex-wrap gap-2 pt-1">
          <a href="#getting-started-guide-title" className="rounded-full border border-primary/25 bg-primary/10 px-3 py-1.5 text-sm font-semibold text-primary">Getting started</a>
          <a href="#scoring-rewards-guide-title" className="rounded-full border border-primary/25 bg-primary/10 px-3 py-1.5 text-sm font-semibold text-primary">Scoring &amp; rewards</a>
          <a href="#daily-challenges-guide-title" className="rounded-full border border-primary/25 bg-primary/10 px-3 py-1.5 text-sm font-semibold text-primary">Daily challenges</a>
          <a href="#sudoku-guide-title" className="rounded-full border border-primary/25 bg-primary/10 px-3 py-1.5 text-sm font-semibold text-primary">Sudoku guide</a>
          <a href="#memory-guide-title" className="rounded-full border border-fuchsia-400/30 bg-fuchsia-500/10 px-3 py-1.5 text-sm font-semibold text-fuchsia-700 dark:text-fuchsia-300">Memory Match guide</a>
          <a href="#jigsaw-guide-title" className="rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-1.5 text-sm font-semibold text-amber-800 dark:text-amber-300">Jigsaw guide</a>
          <a href="#word-search-guide-title" className="rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3 py-1.5 text-sm font-semibold text-indigo-700 dark:text-indigo-300">Word Search guide</a>
          <a href="#minesweeper-guide-title" className="rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1.5 text-sm font-semibold text-emerald-700 dark:text-emerald-300">Minesweeper guide</a>
          <a href="#slide-puzzle-guide-title" className="rounded-full border border-sky-400/30 bg-sky-500/10 px-3 py-1.5 text-sm font-semibold text-sky-700 dark:text-sky-300">Slide Puzzle guide</a>
          <a href="#game-2048-guide-title" className="rounded-full border border-orange-400/30 bg-orange-500/10 px-3 py-1.5 text-sm font-semibold text-orange-700 dark:text-orange-300">2048 guide</a>
          <a href="#jumble-guide-title" className="rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3 py-1.5 text-sm font-semibold text-cyan-700 dark:text-cyan-300">Jumble Words guide</a>
          <a href="#snake-guide-title" className="rounded-full border border-green-400/30 bg-green-500/10 px-3 py-1.5 text-sm font-semibold text-green-700 dark:text-green-300">Snake guide</a>
          <a href="#pipe-connect-guide-title" className="rounded-full border border-sky-400/30 bg-sky-500/10 px-3 py-1.5 text-sm font-semibold text-sky-700 dark:text-sky-300">Pipe Connect guide</a>
          <a href="#maze-guide-title" className="rounded-full border border-teal-400/30 bg-teal-500/10 px-3 py-1.5 text-sm font-semibold text-teal-700 dark:text-teal-300">Maze guide</a>
          <a href="#ball-roll-guide-title" className="rounded-full border border-sky-400/30 bg-sky-500/10 px-3 py-1.5 text-sm font-semibold text-sky-700 dark:text-sky-300">Ball Roll guide</a>
          <a href="#maths-operator-guide-title" className="rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3 py-1.5 text-sm font-semibold text-indigo-700 dark:text-indigo-300">Maths Operator guide</a>
          <a href="#light-connect-guide-title" className="rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-1.5 text-sm font-semibold text-amber-700 dark:text-amber-300">Light Connect guide</a>
          <a href="#aptitude-guide-title" className="rounded-full border border-purple-400/30 bg-purple-500/10 px-3 py-1.5 text-sm font-semibold text-purple-700 dark:text-purple-300">Aptitude guide</a>
          <a href="#box-push-guide-title" className="rounded-full border border-lime-400/30 bg-lime-500/10 px-3 py-1.5 text-sm font-semibold text-lime-700 dark:text-lime-300">Box Push guide</a>
          <a href="#liquid-tube-guide-title" className="rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3 py-1.5 text-sm font-semibold text-cyan-700 dark:text-cyan-300">Liquid Tube guide</a>
          <a href="#ball-sort-guide-title" className="rounded-full border border-pink-400/30 bg-pink-500/10 px-3 py-1.5 text-sm font-semibold text-pink-700 dark:text-pink-300">Ball Sort guide</a>
          <a href="#number-sums-guide-title" className="rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3 py-1.5 text-sm font-semibold text-indigo-700 dark:text-indigo-300">Number Sums guide</a>
          <a href="#nonogram-guide-title" className="rounded-full border border-teal-400/30 bg-teal-500/10 px-3 py-1.5 text-sm font-semibold text-teal-700 dark:text-teal-300">Nonogram guide</a>
          <a href="#find-number-guide-title" className="rounded-full border border-purple-400/30 bg-purple-500/10 px-3 py-1.5 text-sm font-semibold text-purple-700 dark:text-purple-300">Find the Number guide</a>
          <a href="#solitaire-guide-title" className="rounded-full border border-rose-400/30 bg-rose-500/10 px-3 py-1.5 text-sm font-semibold text-rose-700 dark:text-rose-300">Solitaire guide</a>
          <a href="#spider-guide-title" className="rounded-full border border-violet-400/30 bg-violet-500/10 px-3 py-1.5 text-sm font-semibold text-violet-700 dark:text-violet-300">Spider Solitaire guide</a>
          <a href="#freecell-guide-title" className="rounded-full border border-blue-400/30 bg-blue-500/10 px-3 py-1.5 text-sm font-semibold text-blue-700 dark:text-blue-300">FreeCell Solitaire guide</a>
          <a href="#pyramid-guide-title" className="rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-1.5 text-sm font-semibold text-amber-700 dark:text-amber-300">Pyramid Solitaire guide</a>
          <a href="#tripeaks-guide-title" className="rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1.5 text-sm font-semibold text-emerald-700 dark:text-emerald-300">Tripeaks Solitaire guide</a>
          <a href="#crescent-guide-title" className="rounded-full border border-sky-400/30 bg-sky-500/10 px-3 py-1.5 text-sm font-semibold text-sky-700 dark:text-sky-300">Crescent Solitaire guide</a>
          <a href="#color-loops-guide-title" className="rounded-full border border-rose-400/30 bg-rose-500/10 px-3 py-1.5 text-sm font-semibold text-rose-700 dark:text-rose-300">Color Loops guide</a>
          <a href="#color-fill-guide-title" className="rounded-full border border-violet-400/30 bg-violet-500/10 px-3 py-1.5 text-sm font-semibold text-violet-700 dark:text-violet-300">Color Fill guide</a>
          <a href="#color-balls-guide-title" className="rounded-full border border-rose-400/30 bg-rose-500/10 px-3 py-1.5 text-sm font-semibold text-rose-700 dark:text-rose-300">Color Balls guide</a>
          <a href="#tens-guide-title" className="rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3 py-1.5 text-sm font-semibold text-indigo-700 dark:text-indigo-300">Tens guide</a>
          <a href="#crossword-guide-title" className="rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-1.5 text-sm font-semibold text-amber-700 dark:text-amber-300">Crossword guide</a>
          <a href="#number-search-guide-title" className="rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1.5 text-sm font-semibold text-emerald-700 dark:text-emerald-300">Number Search guide</a>
          <a href="#number-path-guide-title" className="rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3 py-1.5 text-sm font-semibold text-indigo-700 dark:text-indigo-300">Number Path guide</a>
          <a href="#color-connect-guide-title" className="rounded-full border border-purple-400/30 bg-purple-500/10 px-3 py-1.5 text-sm font-semibold text-purple-700 dark:text-purple-300">Color Connect guide</a>
          <a href="#mastermind-guide-title" className="rounded-full border border-rose-400/30 bg-rose-500/10 px-3 py-1.5 text-sm font-semibold text-rose-700 dark:text-rose-300">Mastermind guide</a>
          <a href="#typing-rush-guide-title" className="rounded-full border border-sky-400/30 bg-sky-500/10 px-3 py-1.5 text-sm font-semibold text-sky-700 dark:text-sky-300">Typing Rush guide</a>
          <a href="#shikaku-guide-title" className="rounded-full border border-sky-400/30 bg-sky-500/10 px-3 py-1.5 text-sm font-semibold text-sky-700 dark:text-sky-300">Shikaku guide</a>
          <a href="#ring-sort-guide-title" className="rounded-full border border-violet-400/30 bg-violet-500/10 px-3 py-1.5 text-sm font-semibold text-violet-700 dark:text-violet-300">Ring Sort guide</a>
          {BOLT_SORT_VISIBLE && (
          <a href="#bolt-sort-guide-title" className="rounded-full border border-orange-400/30 bg-orange-500/10 px-3 py-1.5 text-sm font-semibold text-orange-700 dark:text-orange-300">Bolt Sort guide</a>
          )}
          <a href="#traffic-jam-guide-title" className="rounded-full border border-red-400/30 bg-red-500/10 px-3 py-1.5 text-sm font-semibold text-red-700 dark:text-red-300">Traffic Jam guide</a>
          <a href="#parking-lot-guide-title" className="rounded-full border border-orange-400/30 bg-orange-500/10 px-3 py-1.5 text-sm font-semibold text-orange-700 dark:text-orange-300">Parking Lot guide</a>
          <a href="#animal-escape-guide-title" className="rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-1.5 text-sm font-semibold text-amber-700 dark:text-amber-300">Animal Escape guide</a>
          <a href="#odd-images-guide-title" className="rounded-full border border-teal-400/30 bg-teal-500/10 px-3 py-1.5 text-sm font-semibold text-teal-700 dark:text-teal-300">Odd Images guide</a>
          <a href="#memory-order-guide-title" className="rounded-full border border-fuchsia-400/30 bg-fuchsia-500/10 px-3 py-1.5 text-sm font-semibold text-fuchsia-700 dark:text-fuchsia-300">Memory Order guide</a>
          <a href="#mahjong-guide-title" className="rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1.5 text-sm font-semibold text-emerald-700 dark:text-emerald-300">Mahjong guide</a>
          {RUBIKS_VISIBLE && (
          <a href="#rubiks-guide-title" className="rounded-full border border-red-400/30 bg-red-500/10 px-3 py-1.5 text-sm font-semibold text-red-700 dark:text-red-300">Rubik's Cube guide</a>
          )}
          <a href="#science-quiz-guide-title" className="rounded-full border border-violet-400/30 bg-violet-500/10 px-3 py-1.5 text-sm font-semibold text-violet-700 dark:text-violet-300">Science Quiz guide</a>
          <a href="#maths-quiz-guide-title" className="rounded-full border border-orange-400/30 bg-orange-500/10 px-3 py-1.5 text-sm font-semibold text-orange-700 dark:text-orange-300">Maths Quiz guide</a>
          <a href="#gk-quiz-guide-title" className="rounded-full border border-rose-400/30 bg-rose-500/10 px-3 py-1.5 text-sm font-semibold text-rose-700 dark:text-rose-300">GK Quiz guide</a>
        </nav>
      </header>

      <GuideSection
        id="getting-started"
        title="Getting started guide"
        themeKey="common"
        icon={Rocket}
        intro={[
          "Every game on Play Brain Games . Online can be played instantly as a guest — no account or install needed. Optional Google sign-in creates a profile that syncs your results, statistics, themes, rewards, and streaks across devices.",
          "Your Game Mode — set in your profile — controls which board sizes and difficulty levels each game offers, so the same game can feel completely different for a child and an experienced player.",
        ]}
        cards={[
          { title: "Guest play", detail: "Start any game immediately. Progress is kept in the browser until you sign in." },
          { title: "Starter mode", detail: "Shows only the smaller boards and easier levels — 3×3–6×6 Sudoku, short Memory boards, Easy–Medium Jigsaw, Word Search, Number Search, Number Path, Color Connect, Typing Rush, Mastermind and Minesweeper, Odd Images and Memory Order Easy–Medium, and Easy–Medium quizzes." },
          { title: "Game Master & 4 All", detail: "Game Master mode offers the larger boards and harder levels; the default 4 All mode shows every size and level for every game." },
        ]}
        details="A profile adds saved results, personal bests, game statistics, achievements, avatar themes, and daily streaks. Signing in is always optional — guest play keeps working either way, and the app remembers unfinished rounds so you can pick up where you left off."
        tips="Choose Starter mode if younger players will share the device, or 4 All mode if you want the full range of challenges. You can change the mode any time from your profile."
        links={[
          { href: "/", label: "Play a game", primary: true },
          { href: "/profile", label: "Profile & settings" },
          { href: "/about", label: "About the site" },
        ]}
      />

      <GuideSection
        id="scoring-rewards"
        title="Scoring, XP & gems guide"
        themeKey="common"
        icon={Trophy}
        intro={[
          "Every completed game earns points, and most also award XP and gems. Points are what leaderboards rank; XP builds your overall rank; gems are bonus rewards earned alongside them.",
          "Every ranked game follows one shared curve: a level base derived from the level anchor, the game's effort rating, and its par time, then adjusted by how you played — efficiency, speed, and move economy, with game-specific penalties for hints, mistakes, resets, and more. Faster, cleaner runs score higher.",
        ]}
        cards={[
          { title: "Points", detail: "Ranked scores on the leaderboards follow the shared base-and-performance curve. Speed, accuracy/progress, and move economy raise the score, while game-specific mistakes, hints, resets, and extra moves lower it." },
          { title: "XP", detail: "Earned for completing games at higher difficulties — harder puzzles give more XP and build your overall player rank." },
          { title: "Gems", detail: "Bonus currency awarded with completed games, scaling with the difficulty or board size you chose." },
        ]}
        details="Every ranked game — Sudoku, Memory Match, Jigsaw, Word Search, Minesweeper, Slide Puzzle, 2048, Jumble Words, Snake, Maze, Pipe Connect, Ball Roll, Maths Operator, Light Connect, Aptitude, Box Push, Liquid Tube, Ball Sort, Number Sums, Nonogram, Find the Number, Solitaire, Spider Solitaire, FreeCell Solitaire, Pyramid Solitaire, Tripeaks Solitaire, Crescent Solitaire, Color Loops, Color Fill, Color Balls, Tens, Crossword, Number Search, Number Path, Color Connect, Mastermind, Typing Rush, Shikaku, Ring Sort, Traffic Jam, Parking Lot, Animal Escape, Odd Images, Memory Order, Mahjong Solitaire, and Science, Maths & GK quizzes — uses the same December 2026 scoring curve. The level base is the level anchor (250 / 450 / 750 / 1,200 for Easy → Expert) × the game's effort factor (0.85–1.30) × a par-time scale (0.85–1.15). A winning round scores round(Base × (0.60 + 0.40 × efficiency) × (1 + 0.10 × speedBonus + 0.10 × moveBonus) × penalties), normally 0.60–1.20× Base; an incomplete round earns Base × 0.25 × progress, with a 10-point floor. Quizzes set efficiency from accuracy and add a speed bonus for beating par. Penalties for hints, mistakes, resets, undos, mines, flips, and tips are game-specific rather than one universal percentage, and the expandable 'How points are calculated' panel on the leaderboard page shows each game's breakdown."
        tips="For the best scores, learn each game's penalty rules first — for example, hints reduce points in Jigsaw and Slide Puzzle, and wrong reveals cost you in Minesweeper. Clean, efficient runs always beat frantic ones."
        links={[
          { href: "/leaderboard", label: "View leaderboards", primary: true },
          { href: "/challenges", label: "Friend challenges" },
          { href: "/stats", label: "Your statistics" },
        ]}
      />

      <GuideSection
        id="daily-challenges"
        title="Daily challenges & duels guide"
        themeKey="common"
        icon={CalendarCheck}
        intro={[
          "Every game has a daily challenge: the same puzzle, board, or quiz set is dealt to every player each day, refreshed at 00:00 UTC. It is the fairest way to compare yourself with the whole community.",
          "Leaderboards rank players on weekly, monthly, and all-time boards — per game and across every game combined. Friend challenges let you send a head-to-head duel to another player on any game.",
        ]}
        cards={[
          { title: "Daily challenges", detail: "One shared puzzle or quiz per game per day — every game, from Sudoku and Snake to Traffic Jam and Animal Escape, has its own. Missed a day? Open any game's challenge page and use the date arrows to replay a past daily — it still earns full points and counts on the calendar." },
          { title: "Leaderboards", detail: "Weekly, monthly, and all-time rankings per game plus an all-games board that combines your scores everywhere." },
          { title: "Friend duels", detail: "Challenge another player to the same round on any game — the higher score wins bonus gems." },
        ]}
        details="Daily results feed the daily and all-time leaderboards, and completing challenges in a row builds streaks shown on your profile. Each game's daily challenge page also shows that day's leaderboard so you can see how your run compares in real time. Past dailies can be replayed from the challenge page's date picker or arrows — completions count toward your streak and calendar like any other day. Star any game to pin it to your Favorites row on the home screen (up to 3)."
        tips="Make the dailies part of your routine — they refresh at 00:00 UTC, so an evening run counts for that day. You can also challenge friends directly from the Challenges page to settle rivalries on your favourite game."
        links={[
          { href: "/daily-challenge", label: "Today's challenges", primary: true },
          { href: "/leaderboard", label: "Leaderboards" },
          { href: "/challenges", label: "Challenges" },
        ]}
      />

      <GuideSection
        id="sudoku"
        title="Sudoku guide"
        themeKey="sudoku"
        icon={Grid3x3}
        intro={[
          "Sudoku is a logic puzzle built around three repeating constraints: every row, every column, and every box must contain each symbol once. The clues already on the board give you a starting point; the goal is to place the remaining symbols through deduction rather than guessing.",
          "Choose from five grids — 3×3 Baby, 4×4 Mini, 6×6 Dual, 9×9 Classic, and 16×16 Pro — each with four difficulties from Easy to Expert. Your Game Mode controls which grids are offered: Starter mode has the smaller boards, Game Master mode the larger ones, and the default 4 All mode has all five. Boards can also use numbers, letters, or themed images.",
        ]}
        cards={[
          { title: "3×3 / 4×4 / 6×6", detail: "Baby, Mini, and Dual grids — fewer symbols to track, ideal for learning the deduction pattern." },
          { title: "9×9 Classic", detail: "The familiar Sudoku format; the best starting point for regular practice at any difficulty." },
          { title: "16×16 Pro", detail: "A larger symbol set and a longer concentration challenge for experienced solvers." },
        ]}
        details="Ranked points start from a base derived from the grid size, difficulty, and that grid's par time through the shared anchor × effort × time-scale formula, then follow the common speed/efficiency curve. In Sudoku specifically, each mistake costs 5% (penalty floor 50%) and each hint costs 10% (floor 70%); faster, cleaner solves score higher. Completing a puzzle awards XP by difficulty and gems."
        tips="Scan each row, column, and box for cells where only one symbol fits (a 'naked single'), and look for symbols with only one possible position inside a box (a 'hidden single'). Use candidate notes on harder boards and re-check the constraints before committing — a contradiction usually means a note was missed, not that you should guess. Try the daily challenge to solve the same puzzle as other players."
        article={[
          {
            heading: "A short history of Sudoku",
            paragraphs: [
              "Sudoku's ancestor is a 19th-century puzzle called 'Number Place', invented by a retired US army engineer named Howard Garns and published anonymously in newspapers in the 1970s. The modern name comes from Japanese — 'suu' meaning number and 'doku' meaning single — and the puzzle exploded worldwide in 2005 when New Zealand newspaper The Times ran a feature on it, soon followed by every major puzzle publication.",
              "What makes Sudoku enduring is its elegant constraint: it needs no luck, only logic. Every valid puzzle has exactly one solution reachable by pure deduction, which is why it became a staple of cognitive training research and a daily ritual for millions of players.",
            ],
          },
          {
            heading: "Common mistakes — and how to fix them",
            paragraphs: [
              "The most frequent error is guessing when a contradiction appears. In a well-formed puzzle a contradiction always means an earlier placement was wrong — work backwards through your notes rather than trying another guess. Keeping candidate lists (pencil marks) makes this much easier.",
              "The second mistake is solving too fast on bigger grids. On 9×9 and 16×16 boards, use 'locked candidates' and 'pointing pairs' techniques: if a number in a box can only sit in one row or column, eliminate it from the rest of that row or column. These eliminations unlock cascades of naked and hidden singles.",
            ],
          },
        ]}
        links={[
          { href: "/sudoku", label: "Play Sudoku", primary: true },
          { href: "/daily-challenge", label: "Daily challenge" },
          { href: "/leaderboard/sudoku", label: "Leaderboard", },
        ]}
      />

      <GuideSection
        id="memory"
        title="Memory Match guide"
        themeKey="memory"
        icon={Brain}
        intro={[
          "Memory Match is a concentration game. Cards begin face-down, and you reveal two at a time to find matching pairs. A successful match stays visible; a mismatch turns face-down again, so remembering each card's position and appearance is the heart of the game.",
          "Choose a board from Easy (2×4, 4 pairs) up to Expert (8×8, 32 pairs) and a display style — images, numbers, letters, short words, or Word ↔ Image (one picture card matched to its word) — all using identical matching rules. Your Game Mode controls which board sizes are offered.",
        ]}
        cards={[
          { title: "Easy / Medium", detail: "2×4 and 4×4 boards — 4 to 8 pairs, a short warm-up or a first game that teaches the flip-and-remember rhythm." },
          { title: "Hard", detail: "The 8×4 board has 16 pairs — a longer session where a consistent scan order really pays off." },
          { title: "Expert", detail: "The 8×8 board has 32 pairs — a marathon board for players who enjoy holding a full layout in memory." },
        ]}
        details="The score considers board size, completion time, and number of flips — larger boards provide a bigger challenge, while accurate and efficient play improves your result. Completing a board awards XP and gems."
        tips="Build a mental map: when a card is revealed, note its position before flipping the next. Work through the board in a consistent order, and when you remember both locations of a pair, play them together before exploring further. Balance speed with accuracy — extra flips cost more than a moment of thought. Try the daily challenge to match the same shuffled deck as other players."
        article={[
          {
            heading: "Why concentration games train real skills",
            paragraphs: [
              "Memory Match is one of the oldest cognitive exercises in existence — versions appear in Victorian parlour game books as 'Memory' or 'Pairs'. Neuroscience research on the game shows it exercises both visual-spatial memory (where was that card?) and working memory (what did it look like?), the same systems weakened by normal aging and strengthened by practice.",
              "Unlike passive brain-training apps, Memory Match has a built-in difficulty curve: bigger boards force you to hold more positions simultaneously, which is exactly how memory capacity is trained. Even short sessions of deliberate play — naming positions aloud or mentally 'tagging' cards — measurably improve recall over weeks.",
            ],
          },
          {
            heading: "Choosing your board size",
            paragraphs: [
              "Board size matters more than difficulty labels suggest. A 4×4 board (8 pairs) is genuinely challenging for beginners because every flip is a fresh memory decision with little redundancy. If you find yourself guessing rather than remembering, step down a size — success builds the confidence that makes bigger boards possible.",
              "Once you can clear Expert boards consistently, the real skill becomes speed: experts don't remember more cards, they scan faster and eliminate candidates sooner. Track your flips-per-pair ratio on the results screen — a good player finishes near 1.0 flips per pair.",
            ],
          },
        ]}
        links={[
          { href: "/memory", label: "Play Memory Match", primary: true },
          { href: "/memory-challenge", label: "Daily challenge" },
          { href: "/leaderboard/memory", label: "Leaderboard" },
        ]}
      />

      <GuideSection
        id="jigsaw"
        title="Jigsaw Puzzle guide"
        themeKey="jigsaw"
        icon={Puzzle}
        intro={[
          "Choose an image and a board from Easy (2×2) to Expert (5×5). Your Game Mode controls which sizes are offered: Starter mode has Easy and Medium, Game Master mode has Hard and Expert, and the default 4 All mode has all four sizes. Smaller boards are a good way to learn how the pieces move; larger boards have more pieces to track. Drag a piece into an empty space or tap two pieces to swap them. Each placement or swap uses a move, so look for pieces that clearly belong before moving several around.",
        ]}
        cards={[
          { title: "Board sizes", detail: "Easy (2×2) up to Expert (5×5) — your Game Mode controls which sizes are offered." },
          { title: "Picture clue", detail: "Tap the clue button to preview the full picture for five seconds, up to three times per game." },
          { title: "Piece tips", detail: "Reveal a piece's number to match it to its home — two free tips per game." },
        ]}
        details="Board size sets the base points; finishing under the target time adds a bonus, while extra moves and used assists lower points. Completing a puzzle awards XP and gems based on board size."
        tips="Place obvious corner and edge pieces first, then use colours and image details to group pieces that belong together. Try the daily challenge to solve the same picture as other players, or create a friend challenge to compare results on a shared puzzle."
        article={[
          {
            heading: "What jigsaw puzzles do for your brain",
            paragraphs: [
              "Jigsaw puzzles are one of the most studied leisure activities in cognitive science. Research published in the journal Frontiers in Aging Neuroscience found that frequent puzzlers scored significantly higher on tests of visuospatial cognition — the ability to mentally rotate and assemble shapes — compared to non-puzzlers of the same age.",
              "The mechanism is pattern assembly: your brain constantly compares each piece's edges and colours against the emerging picture, building a mental model of what the completed image looks like. That 'edge matching plus mental preview' loop is precisely the skill that degrades with age and improves with practice.",
            ],
          },
          {
            heading: "A systematic approach to bigger boards",
            paragraphs: [
              "On the larger boards (Hard and Expert), random piece-hunting wastes moves and points. Instead, sort mentally by image region: sky pieces together, foreground together, and within each group look for distinctive features — a face, a sign, a horizon line — that anchors a cluster.",
              "Use the empty spaces as staging areas. Build partial sections near their final position rather than assembling everything in the centre — when a cluster is nearly complete, slide it into place before starting the next. Save your three clue previews for the moments you're truly stuck, and use the piece-number tips to confirm where a difficult piece belongs.",
            ],
          },
        ]}
        links={[
          { href: "/jigsaw", label: "Play Jigsaw", primary: true },
          { href: "/jigsaw-challenge", label: "Daily challenge" },
          { href: "/leaderboard/jigsaw", label: "Leaderboard" },
        ]}
      />

      <GuideSection
        id="word-search"
        title="Word Search guide"
        themeKey="word-search"
        icon={Search}
        intro={[
          "Words hide in straight lines inside a letter grid. Choose a difficulty and a word theme, then press on a word's first letter and drag to its last letter to reveal it. Easy (6×6, 6 words) and Medium (8×8, 8 words) hide words only left-to-right and top-to-bottom; Hard (12×12, 10 words) adds diagonals; Expert (14×14, 12 words) also includes backwards words. Your Game Mode controls which levels are offered: Starter mode has Easy and Medium, Game Master mode has Hard and Expert, and the default 4 All mode has all four.",
        ]}
        cards={[
          { title: "Easy / Medium", detail: "Shorter words in straight horizontal and vertical lines — a gentle way to learn the drag mechanic." },
          { title: "Hard", detail: "A larger 12×12 grid adds diagonal words, so scan corner-to-corner as well as across and down." },
          { title: "Expert", detail: "A 14×14 grid also hides backwards words; check the word list and use a hint if a word stays elusive." },
        ]}
        details="Points are based on the difficulty, your completion time, tries, and hints used — you get up to two hints per game. Finishing awards XP by difficulty and gems for every puzzle completed."
        tips="The side panel lists every word you need to find — cross them off as you reveal them. Scan for uncommon letter pairs and long words first, then work outward from words you have already found. Try the daily challenge to solve the same word puzzle as other players, or create a friend challenge to compare results."
        article={[
          {
            heading: "Where word search came from",
            paragraphs: [
              "Word search puzzles were invented in 1968 by Norman E. Gibat for a puzzle book, and they became a newspaper staple within a few years because they are cheap to produce and endlessly replayable. The format crossed into classrooms as a teaching tool for spelling, vocabulary, and pattern recognition.",
              "The puzzle's hidden depth comes from generation: placing words in a grid without overlap is a constraint-satisfaction problem, and difficulty is tuned by grid size, word count, direction set, and how much 'noise' letters surround the answers.",
            ],
          },
          {
            heading: "Scan techniques that find words faster",
            paragraphs: [
              "Skilled solvers don't scan letter-by-letter — they scan for letter patterns. Look for rare letters (Q, X, Z, J) and uncommon pairs (TH, SH, CH) that anchor a word's middle, then trace outward in both directions. Long words are easier to spot than short ones because they produce more distinctive shapes.",
              "Work systematically: pick a starting row or column and sweep it fully before moving on, so you never re-scan the same cells. On Expert levels where backwards words exist, remember that a word ending on the last row or column can run upward or leftward — check edges carefully.",
            ],
          },
        ]}
        links={[
          { href: "/word-search", label: "Play Word Search", primary: true },
          { href: "/word-search-challenge", label: "Daily challenge" },
          { href: "/leaderboard/word-search", label: "Leaderboard" },
        ]}
      />

      <GuideSection
        id="minesweeper"
        title="Minesweeper guide"
        themeKey="minesweeper"
        icon={Bomb}
        intro={[
          "Every covered cell may hide a mine. Reveal safe cells and read the numbers — each revealed number counts the mines in its eight surrounding cells. A 1 means exactly one neighbour is mined; a 0 means the whole neighbourhood is safe and reveals automatically. Your Game Mode controls which levels are offered, from a 6×6 Easy board to a 14×14 Expert field.",
        ]}
        cards={[
          { title: "Easy / Medium", detail: "Small boards with few mines — learn the number patterns with little pressure." },
          { title: "Hard", detail: "A 12×12 board with 24 mines needs careful chaining of deductions." },
          { title: "Expert", detail: "A 14×14 board with 34 mines rewards systematic flagging and corner-first play." },
        ]}
        details="Points are based on the board difficulty and your completion time, with penalties for hints and wrong reveals — you can afford up to three mistakes per game. Clearing a minefield awards XP by difficulty and gems; only wins score."
        tips="Two rules solve most positions: when a number equals the count of covered neighbours, every covered neighbour is a mine — flag them all; when the flags already satisfy the count, every other neighbour is safe. Switch to flag mode to mark suspects, click a satisfied number to reveal its neighbours in one go, and look for 1-2-1 patterns along walls. Try the daily challenge to clear the same minefield as other players."
        article={[
          {
            heading: "The numbers behind Minesweeper",
            paragraphs: [
              "Minesweeper was created in 1990 by Robert Donner and released with Windows 3.1 — it became one of the most-played computer games ever made and remains a benchmark in game AI research because its perfect-information deduction structure is easy for humans and hard for algorithms alike.",
              "Every number on the board is a constraint equation: 'exactly N of these cells are mines.' Solving the board means combining overlapping constraints until every cell is forced — the same logic used in everything from scheduling to cryptography.",
            ],
          },
          {
            heading: "Endgame and probability",
            paragraphs: [
              "Late in a game, the remaining covered cells usually form small clusters. When no deduction is available, choose the cluster with the lowest mine density — count flags against remaining mines to estimate risk. Chording (clicking a satisfied number) is safe only when you're certain all its neighbours are resolved.",
              "On the bigger boards, flag aggressively early. Unflagged mines make the endgame a guessing game; a board with every mine marked lets you chord through satisfied numbers and clear large safe areas instantly.",
            ],
          },
        ]}
        links={[
          { href: "/minesweeper", label: "Play Minesweeper", primary: true },
          { href: "/minesweeper-challenge", label: "Daily challenge" },
          { href: "/leaderboard/minesweeper", label: "Leaderboard" },
        ]}
      />

      <GuideSection
        id="slide-puzzle"
        title="Slide Puzzle guide"
        themeKey="slide-puzzle"
        icon={Grid2x2}
        intro={[
          "One empty gap lets you slide neighbouring tiles one space at a time until the board reads in order. Choose an Easy (2×2), Medium (3×3), Hard (4×4), or Expert (5×5) board and a tile style — numbers, alphabet letters, or pictures from the icon themes. Changing the style starts a fresh puzzle.",
        ]}
        cards={[
          { title: "Easy / Medium", detail: "2×2 and 3×3 boards — few tiles to track, a gentle way to learn the sliding mechanic." },
          { title: "Hard", detail: "The classic 4×4 15-puzzle: plan a few moves ahead and keep the gap near your target row." },
          { title: "Expert", detail: "The 5×5 board has 24 tiles — a marathon, so work systematically row by row and use hints sparingly." },
        ]}
        details="Points reward finishing under the board's par time with few moves, so a planned solve beats frantic sliding; hints reduce the score. Solving a board awards XP by size and gems. Only wins score."
        tips="Build the solution row by row from the top-left: place tile 1, complete the first row, then move to the next. Keep the gap beside the tiles you are working on, and bring a finished row back only when you must — up to three hints are available per game. Try the daily challenge to race the same scramble as other players."
        article={[
          {
            heading: "Why the 15-puzzle fascinated mathematicians",
            paragraphs: [
              "The sliding puzzle was invented by Noyes Palmer Chapman in 1874 and became a worldwide craze in 1880 when Sam Loyd offered a cash prize for solving an 'impossible' configuration — one that mathematicians later proved could never be solved, because every move preserves the parity of the permutation.",
              "That parity insight matters for players too: roughly half of all random scrambles are mathematically unsolvable. Puzzle generators avoid this by only producing solvable boards — which is why every scramble here can always be completed.",
            ],
          },
          {
            heading: "A row-by-row solving strategy",
            paragraphs: [
              "The most reliable method solves the board like reading a book: place the first row completely, then the second, and so on. To place a tile, bring it to its target row first (using the empty column as a buffer), then shuffle it horizontally into position. The empty space is your only tool — keep it adjacent to whatever you're working on.",
              "The classic mistake is disturbing finished rows. Once a row is complete, avoid sliding through it unless the target tile lives there — plan the approach so the tile enters from the row below or above instead. On the 5×5 Expert board, patience beats speed: every rushed move creates two problems.",
            ],
          },
        ]}
        links={[
          { href: "/slide-puzzle", label: "Play Slide Puzzle", primary: true },
          { href: "/slide-puzzle-challenge", label: "Daily challenge" },
          { href: "/leaderboard/slide-puzzle", label: "Leaderboard" },
        ]}
      />

      <GuideSection
        id="game-2048"
        title="2048 guide"
        themeKey="game-2048"
        icon={LayoutGrid}
        intro={[
          "2048 is a merge puzzle: every move slides all tiles toward one edge, equal tiles merge into their double, and a new tile spawns after each move. Build the highest tile you can before the board fills up. Choose a board size — Easy (3×3), Medium (4×4), Hard (5×5), or Expert (6×6) — where the target tile grows with the board.",
          "Swipe on touch screens, drag with a mouse, use the arrow pad, or press the arrow keys / WASD on a keyboard. Undo is available a limited number of times per game. Reaching the level target wins the game, but you can keep playing to push your highest tile even further.",
        ]}
        cards={[
          { title: "Easy / Medium · Starter", detail: "3×3 and 4×4 boards — fewer tiles to track, ideal for learning merge patterns and corner strategy." },
          { title: "Hard / Expert · Game Master", detail: "5×5 and 6×6 boards are a marathon — they need a clear lane plan and patience to reach the target tile." },
        ]}
        details="Points reward your highest tile combined with speed and move efficiency — big merges and fast finishes earn more. Completing a game awards XP and gems scaled by the board size. Daily challenges give every player the same starting board each day, and friend challenges compare points head-to-head."
        tips="Keep your largest tiles locked in one corner and build a snake pattern along the edges. Never fill your escape lane — always leave at least one row or column open so you can shuffle tiles back into position. On bigger boards, merge small tiles in the middle rows early so they do not crowd your main line. Try the daily challenge to race the same board as other players."
        article={[
          {
            heading: "The story of 2048",
            paragraphs: [
              "2048 was created in a single weekend in March 2014 by Italian developer Gabriele Cirulli as a clone of the older game 2048's ancestor 'Threes'. It went viral within days, was downloaded tens of millions of times, and spawned an entire genre of 'one-more-try' merge puzzles — including countless mobile clones that followed.",
              "The game's deceptive simplicity hides real mathematics: every move is deterministic given the board and spawn sequence, which is why daily challenges and seeded boards produce fair competition — the same start for every player, decided purely by skill.",
            ],
          },
          {
            heading: "Corner strategy explained",
            paragraphs: [
              "The dominant strategy is 'keep your biggest tile in a corner and never let it leave'. Pick a corner — bottom-right is traditional — and treat it as home base for your 2048, 4096, and beyond. All merges should feed tiles toward that corner.",
              "The 'snake' or 'serpentine' pattern extends this: build descending values along one edge, then the next row in reverse, so merges cascade toward the corner like a zipper. The critical rule is preserving your escape lane — at least one empty row or column — because a board with no open lane is a board where every move is forced.",
            ],
          },
        ]}
        links={[
          { href: "/game-2048", label: "Play 2048", primary: true },
          { href: "/game-2048-challenge", label: "Daily challenge" },
          { href: "/leaderboard/game-2048", label: "Leaderboard" },
        ]}
      />

      <GuideSection
        id="jumble"
        title="Jumble Words guide"
        themeKey="jumble"
        icon={LetterText}
        intro={[
          "Jumble Words hides real English words behind shuffled letters. Each round deals a set of jumbled words — tap the letter tiles to build your answer, then press Check. Solve as many as you can before the round ends.",
          "Choose a level — Easy (5 words), Medium (8), Hard (10), or Expert (12). Words get longer and trickier as you climb, and your Game Mode controls which levels are offered. Skipped words can be retried before the round closes.",
        ]}
        cards={[
          { title: "Easy / Medium · Starter", detail: "Short everyday words — great for warming up your anagram eye and building speed." },
          { title: "Hard / Expert · Game Master", detail: "Ten to twelve longer words with trickier letter patterns; planning a few letters ahead pays off." },
        ]}
        details="Points scale with the level base, your accuracy, completion speed, and how few wrong attempts you make — fast, clean rounds earn the most. Completing a round awards XP and gems scaled by level. Daily challenges deal the same word set to every player each day, and friend challenges compare points head-to-head."
        tips="Say the letters out loud or look for common prefixes and suffixes — many jumbles resolve once you spot a likely start. Use the Clear button to rebuild instead of deleting one letter at a time, and don't be afraid to skip a word that won't come; you can retry every skipped word before finishing. Try the daily challenge to race the same word set as other players."
        article={[
          {
            heading: "Anagrams through history",
            paragraphs: [
              "Anagram puzzles are ancient — Greek and Latin poets played with rearranged letters, and Lewis Carroll (himself a skilled anagrammatist who turned 'Alice Pleasance Liddell' into 'Alice's Adventures in Wonderland') published entire books of them. The jumble format popularised by newspapers in the 1950s turned anagrams into a daily habit for millions.",
              "What makes anagrams satisfying is the moment of recognition: the scrambled letters suddenly resolve into a familiar word. That 'aha' is the same cognitive reward that makes crosswords and Sudoku addictive — your brain gets a small dopamine hit for cracking the pattern.",
            ],
          },
          {
            heading: "Spotting word patterns faster",
            paragraphs: [
              "The fastest solvers don't rearrange randomly — they hunt for anchors. Look for rare letters first (Q without U, J, X, Z) and common suffixes (-ING, -TION, -NESS). A jumble containing 'Q' almost always has a U nearby; one with 'C' followed by 'K' probably ends in -CK or -ACK.",
              "Vowel placement is the other key: most English words alternate vowels and consonants, so once you've placed one vowel, the consonant clusters fall into place around it. Say the letters aloud as you tap them — hearing 'C-A-T' is often faster than seeing it.",
            ],
          },
        ]}
        links={[
          { href: "/jumble", label: "Play Jumble Words", primary: true },
          { href: "/jumble-challenge", label: "Daily challenge" },
          { href: "/leaderboard/jumble", label: "Leaderboard" },
        ]}
      />

      <GuideSection
        id="snake"
        title="Snake guide"
        themeKey="snake"
        icon={Snake}
        intro={[
          "Snake is the classic Nokia arcade game reborn in the browser. Steer the snake across the grid to eat apples for as long as you can — every meal makes it longer — and the run only ends when you hit a wall or your own tail.",
          "Choose a level — Easy (12×12), Medium (14×14), Hard (16×16), or Expert (18×18). Levels differ only in grid size and speed; apples are unlimited on every level. Easy and Medium suit Starter mode with slower speeds; Hard and Expert are the fast Game Master challenges. Control it with arrow keys or WASD, swipe on touch screens, or use the on-screen pad.",
        ]}
        cards={[
          { title: "Easy / Medium · Starter", detail: "Smaller grids and gentler speeds — learn to plan turns early and leave room for the tail." },
          { title: "Hard / Expert · Game Master", detail: "Bigger boards at high speed demand constant awareness; every wasted turn costs score." },
        ]}
        details="Points scale with the level base, food eaten, completion speed, and move efficiency — clean, quick runs earn the most. Completing a round awards XP and gems scaled by level. Daily challenges place the same food sequence for every player each day, and friend challenges compare points head-to-head."
        tips="Never turn into your own neck — check the direction behind you before committing. On Expert, hug open space and avoid boxing yourself in; the tail follows your exact path, so a tight corner early becomes a trap later. Plan two moves ahead at high speed. Try the daily challenge to race the same food trail as other players."
        article={[
          {
            heading: "Snake's journey from Nokia to browsers",
            paragraphs: [
              "Snake began as a 1976 arcade game called Blockade, was refined by Nokia in 1997 for the 6110 phone, and became the best-selling mobile game of its era — an estimated 400 million phones shipped with it. Its simplicity (four directions, one growing tail) proved that minimal mechanics produce deep mastery.",
              "The browser version strips away the Nokia nostalgia but keeps the core tension: every apple makes survival harder. That escalating difficulty is why high scores feel earned — you're not just going faster, you're managing a longer and longer tail in the same space.",
            ],
          },
          {
            heading: "Survival techniques at high speed",
            paragraphs: [
              "The golden rule: never let the snake's head enter a region smaller than its tail can escape from. Before every turn, mentally trace where your tail will be in 3-4 moves — if the space ahead is smaller than the tail length, you're already trapped.",
              "On the bigger Expert boards, prefer wide sweeping arcs over tight corners. A snake moving in large circles preserves options; one hugging walls has nowhere to go when the tail catches up. When the board gets crowded, slow down deliberately — speed kills more runs than walls do.",
            ],
          },
        ]}
        links={[
          { href: "/snake", label: "Play Snake", primary: true },
          { href: "/snake-challenge", label: "Daily challenge" },
          { href: "/leaderboard/snake", label: "Leaderboard" },
        ]}
      />

      <GuideSection
        id="pipe-connect"
        title="Pipe Connect guide"
        themeKey="pipe-connect"
        icon={PipeConnect}
        intro={[
          "Pipe Connect is the classic Netwalk puzzle. A grid of pipe tiles sits between fixed inlets and outlets — every tile hides a section of pipe (straight or elbow), and tapping a tile rotates it a quarter-turn. Rotate them until the openings line up into continuous paths and water reaches every outlet. Medium deals two colored flows, Hard three, and Expert four — each color is an independent network that must connect on its own.",
          "Choose a level — Easy (4×4, one flow), Medium (5×5, two flows), Hard (7×7, three flows), or Expert (8×8, four flows). Bigger boards mean more tiles to juggle. Easy and Medium suit Starter mode; Hard and Expert are the Game Master challenges. Tap a tile (or click it) to rotate; the tiles already carrying water glow in each flow's color so you can see your progress.",
        ]}
        cards={[
          { title: "Easy / Medium · Starter", detail: "Small boards are the best place to learn the tile shapes — straights, elbows, and crosses each need the right quarter-turn." },
          { title: "Hard / Expert · Game Master", detail: "Seven-by-seven and eight-by-eight boards juggle three to four colored flows at once; finish one network completely before starting the next." },
        ]}
        details="Points scale with the level base, solve speed against par time, and rotation efficiency — beating par adds a speed bonus and matching the par move count adds the move-efficiency bonus (each worth up to +10% on the unified curve). Solved boards award XP and gems scaled by level. Daily challenges give every player the same pipeline seed, and friend challenges compare points head-to-head."
        tips="Work one color at a time — once a flow is connected, leave it alone and switch to the next inlet. Tiles that can't possibly help (dead branches) are often best left alone. On Expert, sketch each path mentally first: keeping the four flows in separate regions of the board is usually cleanest. Try the daily challenge to race the same pipeline as other players."
        article={[
          {
            heading: "From Netwalk to Pipe Connect",
            paragraphs: [
              "Netwalk shipped with GNOME 2 in 2001 and became the definitive 'rotate the pipes' puzzle — its name is a pun on network and walk, since the goal is literally to walk a path from one socket to another. Variants have appeared in every puzzle collection since, from Windows XP-era downloads to mobile app stores.",
              "What makes it enduring is that the puzzle is always solvable but never obvious: every tile is legal, yet only one arrangement (or a few) connects the endpoints. The solver's skill is reading the pipe shapes and predicting how each quarter-turn changes the network.",
            ],
          },
          {
            heading: "Reading pipe tiles like a plumber",
            paragraphs: [
              "Learn the shapes first: straight (two opposite openings), elbow (two adjacent openings), and end caps. A tile is 'correct' only when its openings face neighbors that also have matching openings — a pipe opening facing a wall or a closed side is a leak.",
              "The efficient solving order is inlet → outlet along the connected frontier. Rotate only tiles adjacent to the live path; everything upstream is already fixed. When you reach a junction, prefer the branch that keeps options open — dead-ending yourself early forces extra rotations later.",
            ],
          },
        ]}
        links={[
          { href: "/pipe-connect", label: "Play Pipe Connect", primary: true },
          { href: "/pipe-connect-challenge", label: "Daily challenge" },
          { href: "/leaderboard/pipe-connect", label: "Leaderboard" },
        ]}
      />


      <GuideSection
        id="maze"
        title="Maze guide"
        themeKey="maze"
        icon={RouteIcon}
        intro={[
          "Maze is a navigation puzzle on a freshly generated grid of walls and open passages. You start in the top-left corner and need to reach the exit in the bottom-right corner. Swipe or drag in a direction to keep moving through open corridors, or use the arrow keys, WASD, or the on-screen directional buttons.",
          "Choose a level — Easy (8×8), Medium (10×10), Hard (12×12), or Expert (16×16). Easy and Medium suit Starter mode; Hard and Expert are the Game Master challenges. Undo a wrong turn, reset the same maze, or use a hint to reveal the solution route.",
        ]}
        cards={[
          { title: "Easy / Medium · Starter", detail: "Smaller boards with short routes — a comfortable way to learn the controls and practice spotting dead ends." },
          { title: "Hard / Expert · Game Master", detail: "Larger mazes with long branching corridors; trace the path ahead and backtrack deliberately instead of wandering." },
        ]}
        details="Points scale with the level base, solve speed against par time, and route efficiency — beating par adds a speed bonus and taking close to the shortest number of moves adds the route-efficiency bonus (each worth up to +10% on the unified curve). Unfinished attempts score a reduced amount. Winning mazes award XP and gems scaled by level. Daily challenges give every player the same seeded maze, and friend challenges compare points head-to-head."
        tips="Keep a consistent wall-following strategy as a fallback, but on larger mazes look for the corridor that moves right and down toward the exit. Use undo to back out of dead ends quickly and save hints for forks that look symmetrical. Favor routes that make progress toward the bottom-right instead of looping back to the top-left."
        article={[
          {
            heading: "Why mazes train planning",
            paragraphs: [
              "A perfect maze is a tree: there is exactly one route between any two cells, so every dead end must be retraced in full. That makes maze solving a practical lesson in search — depth-first exploration eventually works, but reading the walls ahead and avoiding obvious dead ends saves many moves.",
              "Shortest-path efficiency also rewards visualization: before moving, glance at the openings around a junction and pick the branch that continues toward the exit. With practice you learn to recognize common corridor shapes — long straight runs, U-turns, and small loops — that signal a wrong turn early.",
            ],
          },
          {
            heading: "Using hints and undos wisely",
            paragraphs: [
              "Undo steps back one move without restarting the maze, so there is no need to panic at a wrong turn. Reset returns you to the start on the same layout, which is useful when you want a clean run after exploring.",
              "Hints highlight the solution route. Use them sparingly if you are chasing a high score — they are a fair way to learn a tricky layout or finish a daily maze you want to complete.",
            ],
          },
        ]}
        links={[
          { href: "/maze", label: "Play Maze", primary: true },
          { href: "/maze-challenge", label: "Daily challenge" },
          { href: "/leaderboard/maze", label: "Leaderboard" },
        ]}
      />

      <GuideSection
        id="ball-roll"
        title="Ball Roll guide"
        themeKey="ball-roll"
        icon={BallRoll}
        intro={[
          "Ball Roll is a rotate-the-pipes path puzzle with a rolling twist. A source sits at the top of the grid and a goal at the bottom; every tile holds a section of track. Tap or click tiles to rotate them until the track connects the source to the goal so the ball rolls all the way down.",
          "Choose a level — Easy (4×4), Medium (6×6), Hard (8×8), or Expert (10×10). Easy and Medium suit Starter mode; Hard and Expert are the Game Master challenges. Each board is generated as a perfect maze, so there is a single valid connecting route with no spare loops.",
        ]}
        cards={[
          { title: "Easy / Medium · Starter", detail: "Compact 4×4 and 6×6 boards with short routes — ideal for learning how elbows, straights, and junctions rotate." },
          { title: "Hard / Expert · Game Master", detail: "Larger 8×8 and 10×10 grids with longer winding routes; plan the connection from source to goal before rotating." },
        ]}
        details="Points scale with the level base, solve speed against par time, and rotation efficiency compared with the par move count for the board size — fast, clean solves maximize the speed and move-efficiency bonuses (each worth up to +10% on the unified curve). Unfinished attempts with partial progress score a reduced amount. Solving the board awards XP and gems scaled by level. Daily challenges give every player the same seeded board, and friend challenges compare points head-to-head."
        tips="Start at the source and trace the route toward the goal, rotating only the tiles along the connected path. A tile with an opening facing a wall or an unmatched neighbor is a leak — fix those first. Work outward from the source so each newly connected tile extends the route, and avoid spinning tiles you do not need: every extra rotation lowers your move efficiency."
        article={[
          {
            heading: "From pipe puzzles to Ball Roll",
            paragraphs: [
              "Rotating-tile track puzzles build on the same idea as classic pipe-connection games: each tile is a fragment of a network, and the puzzle is solved when one continuous path links the endpoints. Ball Roll keeps the rules simple and asks you to read the track shapes under a gentle timer.",
              "Because the board is generated from a perfect maze, the solved network contains exactly one source-to-goal route. That means every tile on the path must be rotated correctly, while every tile off the path only needs to avoid creating confusion — you never have to guess between alternate solutions.",
            ],
          },
          {
            heading: "Efficiency beats speed alone",
            paragraphs: [
              "Every rotation counts toward your move total. Looking ahead before tapping lets you rotate each tile in the fewest quarter-turns, which keeps you near the par move count and preserves the efficiency bonus.",
              "On larger boards, trace the route mentally first — source to goal — and note which tiles will need elbows versus straights. Once the route is connected, the ball rolls automatically, so your score depends on the path you built and how quickly you built it rather than on manual steering.",
            ],
          },
        ]}
        links={[
          { href: "/ball-roll", label: "Play Ball Roll", primary: true },
          { href: "/ball-roll-challenge", label: "Daily challenge" },
          { href: "/leaderboard/ball-roll", label: "Leaderboard" },
        ]}
      />

      <GuideSection
        id="maths-operator"
        title="Maths Operator guide"
        themeKey="maths-operator"
        icon={MathsOperator}
        intro={[
          "Maths Operator is a mental arithmetic sprint. Every question shows two numbers and their answer — but the operator between them is hidden. Your job is to pick +, −, × or ÷ to make the equation true before moving on.",
          "Choose a level — Easy (10 questions), Medium (12), Hard (15), or Expert (20). Easy uses only + and − with small numbers; Medium adds ×; Hard and Expert bring all four operators with bigger operands, including exact division. Easy and Medium suit Starter mode; Hard and Expert are the Game Master challenges.",
        ]}
        cards={[
          { title: "Easy / Medium · Starter", detail: "Single-digit sums, differences, and small products — quick mental math without pressure." },
          { title: "Hard / Expert · Game Master", detail: "Two- and three-digit operands plus exact division — check each operator against the answer before you tap." },
        ]}
        details="Points scale with the level base, accuracy (correct answers out of the round), a speed bonus for finishing under par time, and a clean-round bonus for few wrong guesses. Rounds award XP and gems scaled by level. Daily challenges give every player the same seeded equations, and friend challenges compare points head-to-head."
        tips="Don't guess randomly — test each operator mentally: does a + b equal the answer? Does a − b? For division questions the dividend is always an exact multiple, so if nothing else fits, ÷ is the answer. On Expert, watch for subtraction traps where a − b looks like a + b at a glance. Try the daily challenge to race the same equations as other players."
        article={[
          {
            heading: "The missing-operator puzzle",
            paragraphs: [
              "Hiding the operator turns ordinary arithmetic into a deduction problem: the answer is given, so you work backwards. '7 ? 5 = 12' could be addition, but '7 ? 5 = 2' could only be subtraction — the puzzle generator only serves questions where exactly one operator produces the shown answer, so there is always a unique correct pick.",
              "This format is a staple of mental-math drills and IQ tests because it exercises inverse reasoning — you can't just compute forward, you have to test hypotheses. It's also why the game stays fair at every level: bigger numbers change the difficulty, not the rules.",
            ],
          },
          {
            heading: "A reliable solving routine",
            paragraphs: [
              "Check the biggest clue first: is the answer larger or smaller than the first number? Larger suggests + or ×; smaller suggests − or ÷. Then compare magnitudes — if the answer is much bigger, multiplication or addition; if it's a clean small quotient, division.",
              "For division, remember the dividend is always an exact multiple of the divisor in these puzzles, so a non-integer result rules ÷ out instantly. Build speed by recognising common products and sums rather than computing every candidate — pattern recognition is what separates Expert players from everyone else.",
            ],
          },
        ]}
        links={[
          { href: "/maths-operator", label: "Play Maths Operator", primary: true },
          { href: "/maths-operator-challenge", label: "Daily challenge" },
          { href: "/leaderboard/maths-operator", label: "Leaderboard" },
        ]}
      />

      <GuideSection
        id="light-connect"
        title="Light Connect guide"
        themeKey="light-connect"
        icon={LightConnect}
        intro={[
          "Light Connect is an electrical twist on the classic wire puzzle. A grid of wire tiles sits around a power source in the center of the board — every tile hides a section of wire, and tapping a tile rotates it a quarter-turn. Rotate them until every bulb on the board glows.",
          "Choose a level — Easy (4×4, 2 bulbs), Medium (5×5, 3 bulbs), Hard (6×6, 4 bulbs), or Expert (7×7, 5 bulbs). Bigger boards mean more wires to juggle. Easy and Medium suit Starter mode; Hard and Expert are the Game Master challenges. Lit bulbs glow gold so you can watch the circuit come alive.",
        ]}
        cards={[
          { title: "Easy / Medium · Starter", detail: "Small boards with a couple of bulbs — learn the wire shapes and grow the lit area one tile at a time." },
          { title: "Hard / Expert · Game Master", detail: "Larger grids with extra branches mean dead ends and loops; plan routes from the center power to each bulb first." },
        ]}
        details="Points scale with the level base, solve speed against par time, and rotation efficiency — beating par adds a speed bonus and matching the par move count adds the move-efficiency bonus (each worth up to +10% on the unified curve). Solved boards award XP and gems scaled by level. Daily challenges give every player the same seeded board, and friend challenges compare points head-to-head."
        tips="Grow the circuit outward from the power source — lit tiles show exactly where electricity reaches, so extend one wire at a time instead of rotating randomly. Bulbs that can't possibly be reached are often best left dark until the path to them opens. On Expert, sketch a route from the center to each bulb before you start turning. Try the daily challenge to race the same board as other players."
        article={[
          {
            heading: "From pipes to power",
            paragraphs: [
              "Light Connect borrows the Netwalk mechanic — rotate wire tiles until openings line up — but changes the goal entirely. Instead of one inlet and one outlet, a single power source sits at the center and several bulbs wait around the edges. Every bulb needs its own path back to the center, which turns one puzzle into several overlapping ones.",
              "That difference matters: a board is only solved when the last bulb lights up, so a circuit that looks great in one corner can still be useless if it never reaches a bulb. The satisfying moment is watching the lit region spread tile by tile until the whole board glows.",
            ],
          },
          {
            heading: "Wiring a board like an electrician",
            paragraphs: [
              "Learn the wire shapes first: straight (two opposite ends), elbow (two adjacent ends), T (three ends), and cross (four ends). A wire is 'connected' only when its openings face neighbors with matching openings — an opening facing a wall or a closed side is a break in the circuit.",
              "Solve outward from the power tile: rotate only wires adjacent to the lit frontier, because everything upstream is already carrying current. When two bulbs share part of a route, wire them in sequence — the first bulb's branch often becomes the second bulb's highway. On Expert, branch wires mean the board has more than one correct-ish layout, so prioritize bulbs that are hardest to reach first.",
            ],
          },
        ]}
        links={[
          { href: "/light-connect", label: "Play Light Connect", primary: true },
          { href: "/light-connect-challenge", label: "Daily challenge" },
          { href: "/leaderboard/light-connect", label: "Leaderboard" },
        ]}
      />

      <GuideSection
        id="aptitude"
        title="Aptitude guide"
        themeKey="aptitude"
        icon={Aptitude}
        intro={[
          "Aptitude is a rapid-fire exam-style quiz. Each round mixes questions from six classic topics — Mental Math, Word Problems, Analogies, Number Series, Coding-Decoding, and Logic — the same mental toolkit used in competitive exams and job placements.",
          "Choose a level — Easy (8 questions), Medium (10), Hard (12), or Expert (15). Easy and Medium suit Starter mode; Hard and Expert are the Game Master challenges. Every question shows a category label so you know what kind of problem you're facing.",
        ]}
        cards={[
          { title: "Easy / Medium · Starter", detail: "Friendly mental math, simple analogies, and short logic puzzles — a gentle way to build exam confidence." },
          { title: "Hard / Expert · Game Master", detail: "Bigger numbers, trickier series, word problems with percentages and ratios, and deeper reasoning questions." },
        ]}
        details="Points scale with the level base, accuracy (correct answers), completion speed against par time, and clean rounds — a wrong guess costs an attempt but doesn't end the round. Solved rounds award XP and gems scaled by level. Daily challenges give every player the same seeded question set, and friend challenges compare points head-to-head."
        tips="Read the category label first — each topic has its own trick. Number series reward spotting the pattern (add, multiply, squares); coding-decoding is almost always a fixed letter shift, so check the example before answering. Eliminate implausible options before committing: a rough estimate usually removes two of four choices. Try the daily challenge to race the same questions as other players."
        article={[
          {
            heading: "What aptitude tests actually measure",
            paragraphs: [
              "Competitive exams — bank PO, SSC, CAT, GRE-style assessments — all draw from the same six topics this game uses. They are not trivia questions; they are speed drills for pattern recognition, estimation, and rule-following under time pressure.",
              "The reason they work as brain training is that each topic isolates one mental skill: mental math tests computation fluency, number series tests pattern detection, analogies test relationship reasoning, coding-decoding tests rule abstraction, word problems test translation of language into math, and logic questions test structured deduction.",
            ],
          },
          {
            heading: "A strategy per topic",
            paragraphs: [
              "For number series, write down the differences between terms before guessing — constant differences mean addition, growing differences mean a changing step, and perfect squares or cubes are common disguises. For coding-decoding, compare the example word letter by letter to find the shift, then apply it mechanically to the target word.",
              "For analogies, name the relationship in plain words first (\"a doctor works in a hospital\" → place of work; \"a seed becomes a tree\" → grows into). The correct answer almost always completes the same relationship for the second pair. For word problems, underline the numbers and the question before computing — most errors come from solving the wrong thing. And for logic, eliminate answers that contradict any given fact rather than hunting for the 'best' one.",
            ],
          },
        ]}
        links={[
          { href: "/aptitude", label: "Play Aptitude", primary: true },
          { href: "/aptitude-challenge", label: "Daily challenge" },
          { href: "/leaderboard/aptitude", label: "Leaderboard" },
        ]}
      />

      <GuideSection
        id="box-push"
        title="Box Push guide"
        themeKey="box-push"
        icon={BoxPush}
        intro={[
          "Box Push is a Sokoban-style warehouse puzzle. You play the keeper: push every crate onto its glowing target marker to clear the floor. The catch — you can only push, never pull — means every move has to be planned before you make it.",
          "Choose a level — Easy (8×8, 2 boxes), Medium (9×9, 3), Hard (10×10, 4), or Expert (11×11, 5). Easy and Medium suit Starter mode; Hard and Expert are the Game Master challenges. Every puzzle is guaranteed solvable, and undo is always one tap away.",
        ]}
        cards={[
          { title: "Easy / Medium · Starter", detail: "Roomy floors with a couple of crates and obvious pushes — learn the push-only rule without pressure." },
          { title: "Hard / Expert · Game Master", detail: "Tighter warehouses with interior walls, corner deadlocks, and routes that demand real planning." },
        ]}
        details="Points scale with the level base, completion speed against par time, and move efficiency — finishing under the par move count earns the efficiency bonus. Solved puzzles award XP and gems scaled by level. Daily challenges give every player the same seeded warehouse puzzle, and friend challenges compare points head-to-head."
        tips="Plan backward from the target: a crate can only be pushed onto a marker if you can stand behind it, so ask 'where do I need to be?' before pushing. Never push a crate into a corner or against a wall unless that wall side is its target — those are deadlocks. Use undo freely; it costs nothing. On bigger boards, clear one crate at a time instead of shuffling the whole floor."
        article={[
          {
            heading: "Why push-only changes everything",
            paragraphs: [
              "Most movement puzzles let you walk anywhere. Sokoban removes that freedom on purpose: a crate moves only when you walk into it from the opposite side, and there is no pulling it back. That single rule turns a warehouse into a planning problem — the order of pushes matters as much as the pushes themselves.",
              "The classic deadlock is the corner: once a crate sits in an inside corner with no target, it can never leave, because you can never get behind it to push it out. Good players scan for these traps before committing, and the game's undo button exists precisely because even experts misjudge a push.",
            ],
          },
          {
            heading: "A reliable solving routine",
            paragraphs: [
              "Start by mapping the floor: find each target, then for each crate ask which direction it must travel. A crate that needs to go left must at some point have open floor to its right — if that space is walled off, the puzzle needs a different order of operations first.",
              "Push the most constrained crate first — the one with the fewest valid routes — while the floor is still open. Crates parked on or near their targets early tend to block the lanes other crates need. When stuck, undo the last few pushes rather than resetting; the solution is usually only a couple of moves away.",
            ],
          },
        ]}
        links={[
          { href: "/box-push", label: "Play Box Push", primary: true },
          { href: "/box-push-challenge", label: "Daily challenge" },
          { href: "/leaderboard/box-push", label: "Leaderboard" },
        ]}
      />

      <GuideSection
        id="liquid-tube"
        title="Liquid Tube guide"
        themeKey="liquid-tube"
        icon={LiquidTube}
        intro={[
          "Liquid Tube is a water-sort puzzle. Colored liquid fills a row of test tubes, and your job is to pour between tubes until every tube holds a single color. Tap a tube to pick it up, then tap another to pour — the liquid only flows onto a matching color or into an empty tube.",
          "Choose a level — Easy (5 tubes, 3 colors), Medium (6 tubes, 4 colors), Hard (7 tubes, 5 colors), or Expert (8 tubes, 6 colors). Easy and Medium suit Starter mode; Hard and Expert are the Game Master challenges. Every puzzle is guaranteed solvable, and undo is always one tap away.",
        ]}
        cards={[
          { title: "Easy / Medium · Starter", detail: "A few colors and spare empty tubes — learn the pour rules and basic sorting strategy." },
          { title: "Hard / Expert · Game Master", detail: "Six colors across eight tubes with tight space — every pour order has to be planned." },
        ]}
        details="Points scale with the level base, completion speed against par time, and pour efficiency — finishing under the par pour count earns the efficiency bonus. Solved puzzles award XP and gems scaled by level. Daily challenges give every player the same seeded tube layout, and friend challenges compare points head-to-head."
        tips="Keep one empty tube in reserve — it is your escape hatch when a pour goes wrong. Pour from the fullest tube first, and always pour the largest possible run so you never split a color across tubes. Before pouring, check that the destination's top color matches (or is empty) — illegal pours are blocked anyway, so plan two or three moves ahead. When a tube is already sorted, leave it alone."
        article={[
          {
            heading: "How the pour rules shape the puzzle",
            paragraphs: [
              "Liquid Tube looks simple — tap two tubes and liquid flows — but the rules are strict: you can only pour onto a matching top color or an empty tube, and only the contiguous run of that color on top moves. That means a tube's contents are a stack, and every pour either extends a color's run or wastes space.",
              "The empty tubes are the puzzle's lifeline. With only one or two spare tubes, wrong pours can trap a color under another with no way to reach it. Experienced players treat empty space as a resource: never fill the last empty tube unless the pour is clearly productive.",
            ],
          },
          {
            heading: "A reliable sorting routine",
            paragraphs: [
              "Scan for 'free' colors first — colors whose tube has nothing mixed in, or colors sitting entirely on top of another tube. Consolidating a color that is already exposed is almost always safe and frees up tubes for harder moves.",
              "Work one color at a time toward its home tube. When you need to move liquid out of the way, pour onto the matching color rather than into an empty tube whenever possible — empty tubes should hold 'buffer' liquid that has no legal destination yet. If you get stuck, undo a few pours; the fix is usually earlier than it looks.",
            ],
          },
        ]}
        links={[
          { href: "/liquid-tube", label: "Play Liquid Tube", primary: true },
          { href: "/liquid-tube-challenge", label: "Daily challenge" },
          { href: "/leaderboard/liquid-tube", label: "Leaderboard" },
        ]}
      />

      <GuideSection
        id="ball-sort"
        title="Ball Sort guide"
        themeKey="ball-sort"
        icon={BallSort}
        intro={[
          "Ball Sort is a water-sort puzzle with balls instead of liquid. Colored balls fill a row of tubes, and your job is to move them between tubes until every tube holds a single color. Tap a tube to pick it up, then tap another to move its top same-color run — balls only land on a matching color or into an empty tube.",
          "Choose a level — Easy (5 tubes, 3 colors), Medium (6 tubes, 4 colors), Hard (7 tubes, 5 colors), or Expert (8 tubes, 6 colors). Easy and Medium suit Starter mode; Hard and Expert are the Game Master challenges. Every puzzle is guaranteed solvable, and undo is always one tap away.",
        ]}
        cards={[
          { title: "Easy / Medium · Starter", detail: "A few colors and spare empty tubes — learn the move rules and basic sorting strategy." },
          { title: "Hard / Expert · Game Master", detail: "Six colors across eight tubes with tight space — every move order has to be planned." },
        ]}
        details="Points scale with the level base, completion speed against par time, and move efficiency — finishing under the par move count earns the efficiency bonus. Solved puzzles award XP and gems scaled by level. Daily challenges give every player the same seeded tube layout, and friend challenges compare points head-to-head."
        tips="Keep one empty tube in reserve — it is your escape hatch when a move goes wrong. Move from the fullest tube first, and always move the largest possible run so you never split a color across tubes. Before moving, check that the destination's top color matches (or is empty) — illegal moves are blocked anyway, so plan two or three moves ahead. When a tube is already sorted, leave it alone."
        article={[
          {
            heading: "How the move rules shape the puzzle",
            paragraphs: [
              "Ball Sort looks simple — tap two tubes and balls jump across — but the rules are strict: you can only move onto a matching top color or an empty tube, and only the contiguous run of that color on top moves. That means a tube's contents are a stack, and every move either extends a color's run or wastes space.",
              "The empty tubes are the puzzle's lifeline. With only one or two spare tubes, wrong moves can trap a color under another with no way to reach it. Experienced players treat empty space as a resource: never fill the last empty tube unless the move is clearly productive.",
            ],
          },
          {
            heading: "A reliable sorting routine",
            paragraphs: [
              "Scan for 'free' colors first — colors whose tube has nothing mixed in, or colors sitting entirely on top of another tube. Consolidating a color that is already exposed is almost always safe and frees up tubes for harder moves.",
              "Work one color at a time toward its home tube. When you need to move balls out of the way, move onto the matching color rather than into an empty tube whenever possible — empty tubes should hold 'buffer' balls that have no legal destination yet. If you get stuck, undo a few moves; the fix is usually earlier than it looks.",
            ],
          },
        ]}
        links={[
          { href: "/ball-sort", label: "Play Ball Sort", primary: true },
          { href: "/ball-sort-challenge", label: "Daily challenge" },
          { href: "/leaderboard/ball-sort", label: "Leaderboard" },
        ]}
      />

      <GuideSection
        id="number-sums"
        title="Number Sums guide"
        themeKey="number-sums"
        icon={NumberSums}
        intro={[
          "Number Sums is a logic and mental-math puzzle. A grid of numbers sits between target clues — one per row on the left and one per column on top. Tap a cell to select it (green, counts toward the sums) or tap again to unselect it.",
          "You win when every row's selected numbers add up to its clue and every column's selected numbers add up to its clue. Every cell holds a number from 1 to 9 — any of them can be selected. Choose a level — Easy (4×4 grid), Medium (5×5), Hard (6×6), or Expert (7×7). Easy and Medium suit Starter mode; Hard and Expert are the Game Master challenges. Every puzzle has a single unique solution and no time limit.",
        ]}
        cards={[
          { title: "Easy / Medium · Starter", detail: "Small grids and small numbers — learn the select/unselect tap and basic sum reasoning." },
          { title: "Hard / Expert · Game Master", detail: "Six- and seven-by-seven grids with bigger numbers — every row and column has to be reasoned out." },
        ]}
        details="Points scale with the level base, completion speed against par time, and tap efficiency — finishing under the par move count earns the efficiency bonus. Solved puzzles award XP and gems scaled by level. Daily challenges give every player the same seeded grid, and friend challenges compare points head-to-head."
        tips="Work from the clues that are hardest to satisfy — a row or column with a very small or very large target limits which cells can be green. Remember green cells count toward BOTH their row and column sums, so a cell that fixes one clue can break another. When stuck, undo a few taps; the contradiction is usually a few moves back."
        article={[
          {
            heading: "Why the clues constrain the grid",
            paragraphs: [
              "Each clue is a budget: the green cells in that row or column must spend exactly that much. A clue of 3 on a row containing 7 and 5 tells you both of those cells must be red — there is no other way to stay under budget. Reading the extreme clues first collapses whole rows or columns before you touch anything else.",
              "Because every cell feeds two budgets at once, the puzzle is really a system of equations. A cell that looks necessary for its row may be impossible because its column is already overspent. The unique-solution guarantee means there is exactly one consistent assignment — your job is to find it without breaking a clue along the way.",
            ],
          },
          {
            heading: "A reliable solving routine",
            paragraphs: [
              "Start with forced cells: any cell bigger than its row or column clue's remaining budget must stay unselected, and a line whose remaining sum equals a single remaining cell's value forces that cell green. Mark those first — they shrink the problem immediately.",
              "Then alternate between rows and columns: find the line where remaining green candidates can only sum to the clue one way, commit to it, and propagate. Whenever a line's remaining sum equals a single remaining cell's value, that cell is forced green. Small grids forgive guessing; big grids punish it — trust the clues, not intuition.",
            ],
          },
        ]}
        links={[
          { href: "/number-sums", label: "Play Number Sums", primary: true },
          { href: "/number-sums-challenge", label: "Daily challenge" },
          { href: "/leaderboard/number-sums", label: "Leaderboard" },
        ]}
      />

      <GuideSection
        id="nonogram"
        title="Nonogram guide"
        themeKey="nonogram"
        icon={Nonogram}
        intro={[
          "Nonogram is a classic picture-logic puzzle. Every row and column is annotated with clues that list the lengths of its filled runs in order — for example, a clue of 3 1 means three filled cells, at least one gap, then one more filled cell.",
          "Tap a cell to fill it or mark it empty until every row and column's runs match its clues exactly. Choose a level — Easy (5×5 grid), Medium (8×8), Hard (10×10), or Expert (12×12). Easy suits Starter mode; the bigger grids are the Game Master challenges. Points reward fast, efficient solves.",
        ]}
        cards={[
          { title: "Easy · Starter", detail: "A 5×5 grid with chunky clues — learn how run-length clues constrain a row." },
          { title: "Medium / Hard / Expert · Game Master", detail: "8×8 up to 12×12 grids — long clue chains and tight overlaps make every deduction count." },
        ]}
        details="Points scale with the level base, completion speed against par time, and tap efficiency — finishing under the par move count earns the efficiency bonus. Solved puzzles award XP and gems scaled by level. Daily challenges give every player the same seeded puzzle, and friend challenges compare points head-to-head."
        tips="Start with the clues that are nearly full — a row whose clue lengths nearly cover the grid leaves almost no room for gaps. Cross off cells that are forced by a column clue, then check which row clues become easier. When a run is ambiguous, mark the cells that can never be filled first — eliminating is often faster than filling."
        article={[
          {
            heading: "Reading run-length clues",
            paragraphs: [
              "A clue like 4 2 on an 8-cell row tells you there is a run of four filled cells, a gap of one or more empty cells, then a run of two. The minimum space that clue needs is 4 + 1 + 2 = 7 cells, so exactly one cell of slack remains — that slack can only go before the first run, between the runs, or after the last run.",
              "When a clue's minimum length equals the row length, the pattern is completely determined. On bigger grids, look for clues whose minimum length is close to the grid size — those lines resolve almost entirely from the clue alone, and their filled cells become anchors for the perpendicular lines.",
            ],
          },
          {
            heading: "A reliable solving routine",
            paragraphs: [
              "Work line by line, but alternate directions: finish reasoning about a row's possible placements, then let those deductions feed the columns. Any cell that is filled in every possible placement of a row must be filled; any cell empty in every placement must be marked empty.",
              "On the 10×10 and 12×12 grids the clues get long — resist the urge to track every run mentally. Focus on the first and last cells of each line and the gaps between runs; the middle usually resolves itself once the edges are pinned down.",
            ],
          },
        ]}
        links={[
          { href: "/nonogram", label: "Play Nonogram", primary: true },
          { href: "/nonogram-challenge", label: "Daily challenge" },
          { href: "/leaderboard/nonogram", label: "Leaderboard" },
        ]}
      />


      <GuideSection
        id="find-number"
        title="Find the Number guide"
        themeKey="find-number"
        icon={FindNumber}
        intro={[
          "Find the Number scatters numbers 1 through N at random across the board. Tap 1 first, then 2, then 3 — keep going until every number is found.",
          "Wrong taps count as mistakes and slow your score. On Hard and Expert the remaining numbers reshuffle to new cells after every correct pick, so you must re-scan the board each step. Choose a level — Easy (6×6, 20 numbers), Medium (7×7, 30), Hard (9×9, 50), or Expert (10×10, 100).",
        ]}
        cards={[
          { title: "Easy / Medium · Starter", detail: "20–30 numbers without reshuffling — learn the scan pattern at your own pace." },
          { title: "Hard / Expert · Game Master", detail: "50–100 numbers that reshuffle after every correct pick — each number is a fresh search." },
        ]}
        details="Points scale with the level base, completion speed against par time, and a clean-tap factor — every wrong tap trims the score. Finishing all numbers awards XP and gems scaled by level. Daily challenges deal the same seeded board (and reshuffle sequence) to every player, and friend challenges compare points head-to-head."
        tips="Scan in rows or a spiral rather than randomly — once you find a number, remember where the next likely spots are. On reshuffle levels, find the smallest visible number fast; the board changes the moment you tap, so hesitation costs time. The banner above the board always shows the next number to find — keep it in mind while you scan."
        article={[
          {
            heading: "Building a scan pattern",
            paragraphs: [
              "The board packs dozens of numbers into a small grid — a consistent scan pattern is the difference between a smooth run and a string of mistakes. Pick a route (left-to-right rows, or a clockwise spiral) and stick to it; returning to the same spots each time trains your eye to spot the next number quickly.",
              "Because numbers 1 through N are unique, you only ever need to find one target at a time. Once you tap a number, immediately look for the next one — do not re-scan cells you have already cleared in your head.",
            ],
          },
          {
            heading: "Surviving the reshuffle",
            paragraphs: [
              "On Hard and Expert, every correct pick moves the remaining numbers to new cells. There is no memorizing positions — instead, after each tap take a beat to re-orient: pick a corner, sweep one row, then sweep the rest. Speed comes from a fast, repeatable sweep, not from guessing.",
              "Wrong taps are doubly costly on reshuffle levels: they add a mistake and burn seconds while the board waits. When unsure between two candidates, prefer the one whose neighbors you have already visually cleared.",
            ],
          },
        ]}
        links={[
          { href: "/find-number", label: "Play Find the Number", primary: true },
          { href: "/find-number-challenge", label: "Daily challenge" },
          { href: "/leaderboard/find-number", label: "Leaderboard" },
        ]}
      />

      <GuideSection
        id="solitaire"
        title="Solitaire guide"
        themeKey="solitaire"
        icon={Solitaire}
        intro={[
          "Solitaire is the classic Klondike card game. The goal is simple: build all four foundations from Ace up to King, one suit per foundation.",
          "Tap the stock to draw cards onto the waste — Easy draws 1 card per click, the other levels draw 3. Tap a card to pick it up, then tap a valid destination to play it. Tableau columns build down in alternating colors and only Kings can fill an empty column.",
        ]}
        cards={[
          { title: "Easy / Medium · Starter", detail: "Draw 1 with unlimited redeals, or Draw 3 with unlimited redeals — learn the rules with room to experiment." },
          { title: "Hard / Expert · Game Master", detail: "Draw 3 with only 3 or even 1 redeals — every pass through the stock counts, so plan ahead." },
        ]}
        details="The move values below are the classic in-game table score shown on the board and end panel — not the ranked leaderboard points. Classic Klondike scoring: moving a card from waste to tableau pays 5, to a foundation pays 10, tableau to tableau pays 5, and tableau to foundation pays 10; each recycle costs 20 and pulling a card back off a foundation costs 15, the table score clamps at zero, and winning adds a +700 table bonus. Ranked points for leaderboards, challenges, and rewards instead use the shared unified curve, with the Solitaire level base around 263 / 493 / 845 / 1,380 (Easy → Expert). Daily challenges deal the same seeded shuffle to every player."
        tips="Always move Aces and Twos to the foundations immediately — they unlock buried cards. Before recycling the stock, scan every tableau column for safe plays; an empty column is precious, so only send a King there when it truly helps. When several moves are possible, prefer ones that flip a face-down card."
        article={[
          {
            heading: "Reading the tableau",
            paragraphs: [
              "Face-down cards are the real puzzle — every card you uncover multiplies your options. Prioritize moves that reveal a hidden card, even over moves that score points. A run of face-up cards can often be moved as a stack, so check whether the bottom card of a sequence fits elsewhere.",
              "Empty tableau columns are your most powerful resource. Keep at least one free unless a King move clearly advances a foundation or flips a card. On Hard and Expert, where redeals are limited, never recycle while a productive move remains.",
            ],
          },
          {
            heading: "When the deal looks stuck",
            paragraphs: [
              "Not every deal is winnable — that's part of Klondike's charm. Before giving up, try the hint button: it highlights a productive move if one exists. Sometimes the winning line requires temporarily moving a card backward from a foundation.",
              "On Draw 1 levels every card passes through the waste, so patience wins. On Draw 3 levels the waste buries cards quickly — watch for sequences where the card you need is only two or three draws away, and time your tableau moves around it.",
            ],
          },
        ]}
        links={[
          { href: "/solitaire", label: "Play Solitaire", primary: true },
          { href: "/solitaire-challenge", label: "Daily challenge" },
          { href: "/leaderboard/solitaire", label: "Leaderboard" },
        ]}
      />

      <GuideSection
        id="spider"
        title="Spider Solitaire guide"
        themeKey="spider"
        icon={Spider}
        intro={[
          "Spider Solitaire is the two-deck patience classic. Ten tableau columns hold 104 cards, and the goal is to clear eight complete same-suit King-to-Ace runs — they collect automatically once all thirteen cards are face up.",
          "Tap a card or stack to pick it up, then tap a destination column to play it. Only same-suit descending sequences move as a unit, and any card can start a new empty column. Tap the stock to deal ten fresh cards — but only when every column has at least one card.",
        ]}
        cards={[
          { title: "Easy / Medium · Starter", detail: "One suit or two suits in play — learn the sequences with room to experiment." },
          { title: "Hard / Expert · Game Master", detail: "Four suits at the deep end; Expert also deepens the tableau and deals only four stock packets." },
        ]}
        details="The move and run values below are the classic in-game table score, separate from the ranked points used by leaderboards and challenges. In classic Spider scoring, every tableau move scores 5 points and each automatically cleared run pays 500 — eight runs clear the board, and winning adds a +700 table bonus. Ranked points use the shared unified curve, with the Spider level base around 356 / 659 / 1,121 / 1,794 (Easy → Expert), so efficient moves and a fast finish move you up the leaderboard. Face-down cards flip automatically when uncovered. Daily challenges deal the same seeded shuffle to every player."
        tips="Empty columns are precious — don't fill one with a random card when a same-suit move is available. On Hard and Expert, plan moves that flip face-down cards early; buried cards decide most games. Keep same-suit runs together whenever possible — mixed sequences are much harder to place."
        article={[
          {
            heading: "Building same-suit sequences",
            paragraphs: [
              "Unlike Klondike, Spider only moves same-suit descending runs — a 9 of hearts can only sit on a 10 of hearts. When suits are mixed in a column, look for the lowest same-suit card you can peel off to start a clean run elsewhere.",
              "Any card can fill an empty column, but sending a low card there often strands it. Prefer Kings or long same-suit tails for empty columns, and never deal the stock while a column sits empty — the deal is blocked until you fill it.",
            ],
          },
          {
            heading: "When the stock runs dry",
            paragraphs: [
              "Each stock packet deals ten cards, one onto each column — plan so no column overflows awkwardly. On Expert there are only four packets, so early moves matter more than on the five-deal levels.",
              "A completed run only collects when all thirteen cards are face up, so a run hiding under face-down cards is not safe yet. Prioritize moves that uncover the bottom of tall columns before chasing points.",
            ],
          },
        ]}
        links={[
          { href: "/spider", label: "Play Spider Solitaire", primary: true },
          { href: "/spider-challenge", label: "Daily challenge" },
          { href: "/leaderboard/spider", label: "Leaderboard" },
        ]}
      />

      <GuideSection
        id="freecell"
        title="FreeCell Solitaire guide"
        themeKey="freecell"
        icon={Freecell}
        intro={[
          "FreeCell Solitaire is the patience classic where every deal is winnable. One deck deals face-up across eight tableau columns, with four foundations to build Ace to King by suit — and a few free cells to park cards in between.",
          "Tap a card to pick it up, then tap a destination — a free cell, a tableau column, or a foundation. Tableau piles build down in rank with alternating colors, and a stack only moves as a unit when your free cells and empty columns give you enough reach.",
        ]}
        cards={[
          { title: "Easy / Medium · Starter", detail: "Six or five free cells — generous parking for learning the ropes." },
          { title: "Hard / Expert · Game Master", detail: "Four or three free cells — every parked card counts and long moves get scarce." },
        ]}
        details="The move values below are the classic in-game table score, not ranked leaderboard points. In classic FreeCell scoring, every move scores 1 point and each card sent to a foundation pays 10 — all 52 cards win the game, and winning adds a +700 table bonus; moving a foundation card back to the tableau costs 15 points. Ranked points use the shared unified curve, with the FreeCell level base around 315 / 583 / 992 / 1,587 (Easy → Expert). Daily challenges deal the same seeded shuffle to every player."
        tips="Free cells are fuel — each empty one doubles how many cards you can move as a stack, so keep them open. Empty columns double it again. Foundations can wait: only send a card up when it's truly stuck, because pulling it back costs points."
        article={[
          {
            heading: "Stretching your reach",
            paragraphs: [
              "A stack of cards moves as one unit only when it's a clean descending alternating-color run — and only if (empty free cells + 1) × 2^(empty columns) is at least as long as the stack. Six free cells and one empty column lets you carry 14 cards; three free cells and none lets you carry 4.",
              "That formula is the whole game. Before a big move, count your free cells and empty columns — and ask whether parking one card temporarily unlocks a much longer carry.",
            ],
          },
          {
            heading: "Playing it safe",
            paragraphs: [
              "Every card is face up, so nothing is hidden — but the order you free cards still matters. Work backwards from the foundations: whichever card blocks the next Ace is the one to chase.",
              "Don't rush cards onto foundations just because they fit. A card on a foundation can come back, but at a 15-point cost — and it often strands the tableau card it was supporting.",
            ],
          },
        ]}
        links={[
          { href: "/freecell", label: "Play FreeCell Solitaire", primary: true },
          { href: "/freecell-challenge", label: "Daily challenge" },
          { href: "/leaderboard/freecell", label: "Leaderboard" },
        ]}
      />

      <GuideSection
        id="pyramid"
        title="Pyramid Solitaire guide"
        themeKey="pyramid"
        icon={Pyramid}
        intro={[
          "Pyramid Solitaire is one of the oldest patience games — a single deck dealt face-up into a seven-tier triangle, with the remaining 24 cards stacked as the stock. Remove exposed pairs whose values add to 13, spend your stock passes carefully, and clear all 28 pyramid cards to win.",
          "Click an exposed pyramid card to pick it up, then click a second card that pairs with it — Ace with Queen, deuce with Jack, and so on. Kings remove themselves alone. The waste top card can pair with any exposed pyramid card, and the stock button draws one card at a time.",
        ]}
        cards={[
          { title: "Easy / Medium · Starter", detail: "Unlimited or five stock passes — room to experiment with the deal." },
          { title: "Hard / Expert · Game Master", detail: "Three or a single pass — every flip of the stock counts." },
        ]}
        details="The pair and recycle values below are the classic in-game table score, separate from ranked points. In classic Pyramid scoring, every pair removed earns 10 points and recycling the stock costs 10 — clearing all 28 pyramid cards wins the game, plus a +700 table bonus. Ranked points use the shared unified curve, with the Pyramid level base around 250 / 468 / 802 / 1,311 (Easy → Expert). Daily challenges deal the same seeded shuffle to every player."
        tips="Work from the bottom row upward — only uncovered cards can be played, so clearing the base is what unlocks the pyramid. Remove exposed Kings immediately, and save the most flexible cards for when the waste turns up a partner."
        article={[
          {
            heading: "Reading the pyramid",
            paragraphs: [
              "A card is exposed when nothing covers it: the entire bottom row always is, and removing the two cards directly below uncovers the card above. Think of the pyramid as a lock that only opens from the base — each pair you clear can cascade new plays upward.",
              "Because all 28 cards are face-up, the puzzle is pure arithmetic and ordering: which pairs to take now, which to save for a waste card that hasn't been drawn yet.",
            ],
          },
          {
            heading: "Managing the stock",
            paragraphs: [
              "Only 24 cards sit in the stock, and each time you flip the waste back over you spend one of your passes — Unlimited on Easy, down to a single pass on Expert. Pair pyramid cards eagerly so you need fewer stock cards overall.",
              "The waste top pairs with any exposed card summing to 13, so when two pyramid pairs are both legal, prefer the line that keeps your most flexible ranks in play.",
            ],
          },
        ]}
        links={[
          { href: "/pyramid", label: "Play Pyramid Solitaire", primary: true },
          { href: "/pyramid-challenge", label: "Daily challenge" },
          { href: "/leaderboard/pyramid", label: "Leaderboard" },
        ]}
      />

      <GuideSection
        id="tripeaks"
        title="Tripeaks Solitaire guide"
        themeKey="tripeaks"
        icon={Tripeaks}
        intro={[
          "TriPeaks Solitaire is the fast cousin of Pyramid — one deck dealt into three overlapping peaks (28 cards), with 23 cards left as the stock. Play exposed tableau cards one rank higher or lower than the waste top, and clear all 28 cards before the stock runs out.",
          "Only the bottom row starts face-up — a card flips over once both cards covering it are cleared. The card you play becomes the new waste top, so every move sets up the next; draw from the stock when no tableau card fits.",
        ]}
        cards={[
          { title: "Easy / Medium · Starter", detail: "Unlimited or five stock passes — room to experiment with the deal." },
          { title: "Hard / Expert · Game Master", detail: "Three or a single pass — every flip of the stock counts." },
        ]}
        details="The card and recycle values below are the classic in-game table score, not the ranked leaderboard score. In classic TriPeaks scoring, every tableau card played earns 10 points and recycling the waste costs 10 — clearing all 28 tripeaks cards wins the game, plus a +700 table bonus. Ranked points use the shared unified curve, with the TriPeaks level base around 224 / 419 / 718 / 1,173 (Easy → Expert). Daily challenges deal the same seeded shuffle to every player."
        tips="Chain plays whenever you can — each card you send to the waste becomes the next target, and long streaks are how you clear a peak without touching the stock. Work the bottom row first to flip the cards above."
        article={[
          {
            heading: "Reading the peaks",
            paragraphs: [
              "The tableau is three peaks of three cards each, sitting on a ten-card bottom row — 28 cards total. A card is face-down until both cards covering it are cleared, so the bottom row is your only starting point.",
              "A card is playable when it is face-up and its rank is exactly one higher or one lower than the waste top — suits never matter, and ranks wrap so an Ace plays on a King and a King on an Ace.",
            ],
          },
          {
            heading: "Managing the stock",
            paragraphs: [
              "Only 23 cards sit in the stock, and each time you flip the waste back over you spend one of your passes — Unlimited on Easy, down to a single pass on Expert. Chain tableau plays eagerly so you need fewer stock cards overall.",
              "Every card you play becomes the new waste top, so the order matters: when several cards are playable, prefer the one that keeps a peak's chain alive or exposes a face-down card above.",
            ],
          },
        ]}
        links={[
          { href: "/tripeaks", label: "Play Tripeaks Solitaire", primary: true },
          { href: "/tripeaks-challenge", label: "Daily challenge" },
          { href: "/leaderboard/tripeaks", label: "Leaderboard" },
        ]}
      />

      <GuideSection
        id="crescent"
        title="Crescent Solitaire guide"
        themeKey="crescent"
        icon={Crescent}
        intro={[
          "Crescent Solitaire is played with two full decks — 96 cards dealt into sixteen tableau piles of six, arranged in a crescent arc, plus eight foundations. Move each pile's top card to a foundation or onto a matching pile one rank away, and clear all 96 cards.",
          "Each suit has two foundations: one builds up from Ace to King, the other down from King to Ace. Tableau builds need the same suit and a rank exactly one step away — Kings wrap to Aces — and empty piles can never be refilled.",
        ]}
        cards={[
          { title: "Easy / Medium · Starter", detail: "All cards face-up or five redeals — room to plan every chain." },
          { title: "Hard / Expert · Game Master", detail: "Hidden cards and four or three redeals — every rotation counts." },
        ]}
        details="The move and redeal values below are the classic in-game table score, separate from ranked points. In classic Crescent scoring, foundation cards earn 10 points, tableau builds earn 5, and each pile-rotating redeal costs 10 — clearing all 96 tableau cards wins the game, plus a +700 table bonus. Ranked points use the shared unified curve, with the Crescent level base around 276 / 518 / 887 / 1,449 (Easy → Expert). Daily challenges deal the same seeded shuffle to every player."
        tips="Send cards to foundations whenever they fit — permanent progress beats tableau shuffling. When stuck, a redeal rotates every pile at once; save them for when no foundation or tableau move exists."
        article={[
          {
            heading: "Reading the crescent",
            paragraphs: [
              "The tableau is sixteen piles of six cards in a crescent arc — 96 cards total, with the remaining eight cards seeding the foundations. On Medium and above only each pile's top card is visible until the cards above it are cleared.",
              "A card can move to a foundation of its suit — up foundations build Ace to King, down foundations King to Ace — or onto another pile whose top card shares its suit and sits one rank away, wrapping K↔A.",
            ],
          },
          {
            heading: "Spending redeals",
            paragraphs: [
              "When no foundation or tableau move exists, a redeal rotates the bottom card of every pile to the top — a completely fresh set of playable cards. Easy allows six, down to the classic three on Expert.",
              "Because empty piles can't be refilled, avoid stripping a pile to zero unless its top card has a clear destination. Foundation transfers between a suit's up and down piles are free points when the ranks line up.",
            ],
          },
        ]}
        links={[
          { href: "/crescent", label: "Play Crescent Solitaire", primary: true },
          { href: "/crescent-challenge", label: "Daily challenge" },
          { href: "/leaderboard/crescent", label: "Leaderboard" },
        ]}
      />

      <GuideSection
        id="color-loops"
        title="Color Loops guide"
        themeKey="color-loops"
        icon={ColorLoops}
        intro={[
          "Color Loops is the Flow Free / Numberlink classic. Colored dot pairs sit on a grid — drag a path from each dot to its twin until every pair is connected and every single cell is filled.",
          "Choose a level — Easy (5×5 board, 3 color pairs), Medium (6×6, 4 pairs), Hard (7×7, 5 pairs), or Expert (8×8, 6 pairs). Easy and Medium suit Starter mode; Hard and Expert are the Game Master challenges. Every board is guaranteed solvable, and undo is always one tap away.",
        ]}
        cards={[
          { title: "Easy / Medium · Starter", detail: "A few color pairs on a small board — learn the path rules and fill-every-cell strategy." },
          { title: "Hard / Expert · Game Master", detail: "Six colors on an 8×8 grid with no room to spare — every path has to be planned." },
        ]}
        details="Points scale with the level base, completion speed against par time, and stroke efficiency — finishing under the par move count earns the efficiency bonus. Solved boards award XP and gems scaled by level. Daily challenges give every player the same seeded board, and friend challenges compare points head-to-head."
        tips="Cover every cell — leaving even one empty cell means you have not won, no matter how many pairs you connected. When a path blocks the only route another color needs, drag from the stuck color instead of starting over. Work one color at a time, keep paths short, and if you corner yourself, undo a few strokes — the fix is usually earlier than it looks."
        article={[
          {
            heading: "Why filling the board is the hard part",
            paragraphs: [
              "Color Loops looks like 'connect the dots', but the real rule is harsher: every cell on the board must be covered by exactly one color's path. A path that snakes the long way around looks impressive and usually strands a lonely cell somewhere — which instantly makes the board unsolvable.",
              "Paths cannot cross, and once a color claims a cell no other color can use it. That makes early paths commitments: the first color you draw quietly decides where every other color must go. Treat the first few strokes as the puzzle's skeleton and the rest as filling the gaps.",
            ],
          },
          {
            heading: "A reliable solving routine",
            paragraphs: [
              "Start with the color pair that has the most constrained route — dots trapped in corners or against walls have only one or two sensible paths. Lock those in first while the board is still open.",
              "Then work inward: connect pairs that sit near each other with short, direct paths, and let the flexible colors weave through whatever space remains. Before finishing a stroke, scan the board for cells no remaining color can still reach — if you see a stranded pocket, backtrack immediately rather than completing the path.",
            ],
          },
        ]}
        links={[
          { href: "/color-loops", label: "Play Color Loops", primary: true },
          { href: "/color-loops-challenge", label: "Daily challenge" },
          { href: "/leaderboard/color-loops", label: "Leaderboard" },
        ]}
      />

      <GuideSection
        id="color-fill"
        title="Color Fill guide"
        themeKey="color-fill"
        icon={ColorFill}
        intro={[
          "Color Fill is a flood-fill region puzzle. Some cells show a number — that number is the exact size of the color region that must grow from that seed cell through empty cells, four directions only.",
          "Choose a level — Easy (5×5 grid, 4 colors), Medium (6×6, 5 colors), Hard (7×7, 6 colors), or Expert (8×8, 7 colors). Easy and Medium suit Starter mode; Hard and Expert are the Game Master challenges. Every board is guaranteed solvable, and undo is always one tap away.",
        ]}
        cards={[
          { title: "Easy / Medium · Starter", detail: "A few colors on a small grid — learn the exact-count rule and plan which region floods first." },
          { title: "Hard / Expert · Game Master", detail: "Seven colors on an 8×8 grid — every pour claims cells other colors might need." },
        ]}
        details="Points scale with the level base, completion speed against par time, and move efficiency — finishing under the par move count earns the efficiency bonus. Solved boards award XP and gems scaled by level. Daily challenges give every player the same seeded board, and friend challenges compare points head-to-head."
        tips="A region can only grow into empty cells next to a cell it already owns — pour from the seed outward, one cell at a time. If a color reaches its number it locks, so never overshoot a count. When two regions compete for the same corridor, fill the tighter one first — a region that can't reach enough empty cells is a dead end. Undo is free, so experiment."
        article={[
          {
            heading: "Why the numbers make it a puzzle",
            paragraphs: [
              "Color Fill looks like a paint bucket, but the numbered cells turn it into a packing problem. Each color must claim exactly its count — no more, no less — and every cell on the board must end up covered. A region that floods too greedily can wall off a neighbor, leaving it unable to reach its target.",
              "Because regions grow only through empty adjacent cells, the order you pour matters as much as where you pour. The last cells on the board are the hardest to reach, so think of the empty spaces as territory each color still needs — and check whether a color can still get there before you spend its neighbors.",
            ],
          },
          {
            heading: "A reliable solving routine",
            paragraphs: [
              "Start with the regions whose seeds sit in tight corners or along edges — they have the fewest directions to grow and the most constrained shapes. Lock those counts in while the board is still open.",
              "Then work the middle outward: grow colors that already have a clear corridor to their count, and leave flexible regions for last. Before each pour, count the empty cells a region can still reach — if it can't reach its remaining target, the board is already lost and you should undo a few moves.",
            ],
          },
        ]}
        links={[
          { href: "/color-fill", label: "Play Color Fill", primary: true },
          { href: "/color-fill-challenge", label: "Daily challenge" },
          { href: "/leaderboard/color-fill", label: "Leaderboard" },
        ]}
      />

      <GuideSection
        id="color-balls"
        title="Color Balls guide"
        themeKey="color-balls"
        icon={ColorBalls}
        intro={[
          "Color Balls is a same-colour group-clearing puzzle. The grid is packed with coloured balls; tap or click a connected group of two or more matching balls — four directions only — to pop it.",
          "Choose a level — Easy (8×8 grid, 4 colors), Medium (10×10, 5 colors), Hard (10×12, 6 colors), or Expert (12×14, 7 colors). Easy and Medium suit Starter mode; Hard and Expert are the Game Master challenges. Every board is seeded and guaranteed to start with moves available, and undo is always one tap away.",
        ]}
        cards={[
          { title: "Easy / Medium · Starter", detail: "A handful of colours on compact grids — learn how falling balls and sliding columns merge groups." },
          { title: "Hard / Expert · Game Master", detail: "Six or seven colours on large grids — every pop must protect merges and avoid stranded singles." },
        ]}
        details="The board keeps a classic group tally — a popped group of n balls adds n × (n − 1) to that local table score, and clearing the whole board adds a completion bonus. Ranked points for leaderboards and challenges instead follow the shared unified curve: the Color Balls level base is around 192 / 374 / 656 / 1,093 (Easy → Expert), with completion progress, speed against par, and move efficiency setting the result; clearing the whole board counts as a win. Solved boards award XP and gems scaled by level. Daily challenges give every player the same seeded board, and friend challenges compare ranked points head-to-head."
        tips="Pop small groups only when they open a bigger merge. Balls above a cleared group fall straight down, and empty columns slide together, so look for pops that bring matching colours side by side. Clearing a full column tightens the board and often joins clusters across the seam. Treat leftover single balls as a warning sign — undo is free, so try another order."
        article={[
          {
            heading: "Why the board keeps changing shape",
            paragraphs: [
              "Color Balls looks simple — find matching colours, pop groups — but the board is never static. Every removal drops the balls above it and closes any column that empties, which reshuffles adjacency across the whole grid. Two clusters that were separated a moment ago can become one large group after a single well-placed pop.",
              "That makes the puzzle about planning merges rather than counting colours. Clearing the largest group on screen is often tempting, yet a smaller pop that drops a matching colour beside its twin can be worth much more. On the board's classic table tally, groups score the ball count times one less, so merging before popping multiplies that local score; ranked points instead follow the shared base-and-efficiency curve.",
            ],
          },
          {
            heading: "A reliable clearing routine",
            paragraphs: [
              "Start by scanning for pairs that can be merged rather than spent. Look underneath larger clusters: clearing the base of a column often lets a colour drop into contact with a group below. Clearing an entire column is especially valuable because the gap closes and pulls its neighbours together.",
              "Keep an eye on singles. A lone ball of a colour surrounded by others can only be removed if the balls around it fall away, so avoid popping groups that isolate one. When no adjacent same-colour pair remains the round ends automatically; clearing the board completely earns the biggest classic table bonus and counts as a win.",
            ],
          },
        ]}
        links={[
          { href: "/color-balls", label: "Play Color Balls", primary: true },
          { href: "/color-balls-challenge", label: "Daily challenge" },
          { href: "/leaderboard/color-balls", label: "Leaderboard" },
        ]}
      />

      <GuideSection
        id="tens"
        title="Tens guide"
        themeKey="tens"
        icon={Tens}
        intro={[
          "Tens is a number-path clearing puzzle. The board is filled with digits 1–9; tap or click adjacent tiles to build a continuous chain whose values add up to exactly 10, and the whole chain clears.",
          "Choose a level — Easy (6×6 grid), Medium (8×8), Hard (10×10), or Expert (10×12). Easy and Medium suit Starter mode; Hard and Expert are the Game Master challenges. Every board is seeded and guaranteed to start with moves available, you get one shuffle per game, and undo is always one tap away.",
        ]}
        cards={[
          { title: "Easy / Medium · Starter", detail: "Small grids with plenty of easy pairs — learn to trace chains and watch tiles fall and columns slide together." },
          { title: "Hard / Expert · Game Master", detail: "Large grids with fewer obvious sums — plan longer chains and save your single shuffle for a locked board." },
        ]}
        details="The board keeps a classic chain tally — each cleared chain of n numbers adds n × 10 to that local table score, and clearing the whole board adds a completion bonus. Ranked points for leaderboards and challenges instead follow the shared unified curve: the Tens level base is around 209 / 408 / 711 / 1,187 (Easy → Expert), and completion progress, speed against par, and move efficiency set the result; clearing the whole board counts as a win. Solved boards award XP and gems scaled by level. Daily challenges give every player the same seeded board, and friend challenges compare ranked points head-to-head."
        tips="Build chains outward from high digits such as 7, 8 and 9 — they need the shortest partners. A chain can bend and curve through adjacent tiles, so look for winding paths rather than straight lines. When tiles fall and empty columns slide, new sums appear across the seam. If no move remains, the shuffle button rearranges the remaining numbers once per game."
        article={[
          {
            heading: "Why making 10 is a planning puzzle",
            paragraphs: [
              "Tens looks like simple addition, but the real constraint is adjacency. Every tile you pick must touch the previous one, so a valid sum depends on how numbers sit on the board, not just their values.",
              "Clearing a chain drops the tiles above it and slides empty columns together, changing which digits are neighbours. A pair that was separated a moment ago can become connected after one well-placed clear, so the order you clear changes the whole board.",
            ],
          },
          {
            heading: "A reliable clearing routine",
            paragraphs: [
              "Start with the highest digits — 9 pairs only with 1, 8 pairs with 2 or 1+1, and 7 needs 3 or 2+1 — and trace outward from them. Clear chains that open access to crowded areas or merge columns, rather than spending the first easy sum you spot.",
              "Avoid leaving isolated single tiles with no matching partner nearby. If no adjacent chain totals 10, use your one shuffle to reroll the remaining numbers and guarantee a fresh move; clearing the final tile earns the biggest classic table completion bonus.",
            ],
          },
        ]}
        links={[
          { href: "/tens", label: "Play Tens", primary: true },
          { href: "/tens-challenge", label: "Daily challenge" },
          { href: "/leaderboard/tens", label: "Leaderboard" },
        ]}
      />

      <GuideSection
        id="crossword"
        title="Crossword guide"
        themeKey="crossword"
        icon={Crossword}
        intro={[
          "Crossword is a word puzzle on a numbered grid. Every playable cell belongs to one across clue and/or one down clue. Type a letter into each square so the words match their clues — numbered squares tell you where each clue starts.",
          "Choose a level — Easy (7×7, 5 words), Medium (9×9, 8 words), Hard (11×11, 11 words), or Expert (13×13, 15 words). Easy and Medium read across left to right and down top to bottom. Hard and Expert also include right-to-left across entries and bottom-to-top down entries, clearly marked with arrows. Every game generates a fresh grid, words, and clues from its seed, and hints are available when a clue stumps you.",
        ]}
        cards={[
          { title: "Easy / Medium · Starter", detail: "Compact grids with shorter words and standard reading directions — learn the numbered grid and crossing clues." },
          { title: "Hard / Expert · Game Master", detail: "Larger grids with longer words and reverse entries hidden among standard ones — check every clue's direction marker." },
        ]}
        details="Points scale with the level base, completion speed against par time, and move efficiency. Filling the whole grid correctly counts as a win and awards XP and gems scaled by level. Partial progress still scores on an early finish, but XP, gems, and achievements need a full solve. Daily challenges give every player the same seeded puzzle, and friend challenges compare points head-to-head."
        tips="Start with clues whose answers you know for sure and anchor them — a confirmed crossing letter narrows the intersecting clue. Check clue direction markers on Hard and Expert: a left arrow (←) or up arrow (↑) means the answer is written in reverse. Use the crossing-cell toggle to switch between across and down words, and remember that a wrong letter can block several words at once."
        article={[
          {
            heading: "How crossword cross-checking works",
            paragraphs: [
              "Every square on a crossword grid is shared between an across word and a down word, so each letter you place is a double constraint. Filling an easy across clue gives you letters for the down clues that cross it, which in turn unlock the across clues further along. That chain reaction is what makes crosswords feel like a logic puzzle rather than a vocabulary test.",
              "Because words intersect, a single uncertain square can hold up two clues at once. If a word looks right but leaves awkward letter patterns in its crossings, check the crossing clue first — a single wrong letter is easier to spot there.",
            ],
          },
          {
            heading: "A reliable solving routine",
            paragraphs: [
              "Sweep the clue list for sure answers and fill those first. Work outward from your confirmed letters: count the squares in a clue and match that length to the reading direction, then test how the crossing letters fit. On Hard and Expert, confirm the direction of each entry before typing so you don't enter a reversed word backwards.",
              "Keep an eye on the progress counter and the active word highlight. If two words start to conflict, undo your last entry or use a hint to reveal a correct letter in the active word. A completed grid with all words correct ends the game and awards full XP and gems.",
            ],
          },
        ]}
        links={[
          { href: "/crossword", label: "Play Crossword", primary: true },
          { href: "/crossword-challenge", label: "Daily challenge" },
          { href: "/leaderboard/crossword", label: "Leaderboard" },
        ]}
      />

      <GuideSection
        id="number-search"
        title="Number Search guide"
        themeKey="number-search"
        icon={NumberSearch}
        intro={[
          "Number Search hides short number sequences inside a grid filled with digits 0–9. Choose a level, then press on a sequence's first digit and drag to its last digit to mark it — the sequences you need appear in the side panel, and every sequence is placed in a straight line.",
          "Choose a level — Easy (6×6, 5 sequences, 3 digits each), Medium (8×8, 7 sequences, 3–4 digits), Hard (10×10, 9 sequences, 4–5 digits), or Expert (12×12, 12 sequences, 4–6 digits). Easy and Medium hide sequences left-to-right and top-to-bottom only; Hard and Expert use all eight directions, including diagonals and reversed sequences. Every game generates a fresh grid and sequences from its seed, with up to two hints per game.",
        ]}
        cards={[
          { title: "Easy / Medium · Starter", detail: "Smaller grids with shorter sequences in standard reading directions — learn the drag mechanic and build scanning habits." },
          { title: "Hard / Expert · Game Master", detail: "Bigger grids with longer sequences hidden in all eight directions — check diagonals and read sequences backwards as well as forwards." },
        ]}
        details="Ranked points follow the shared unified curve: the Number Search level base is around 198 / 387 / 685 / 1,157 (Easy → Expert), with speed and try efficiency each adding up to +10%. Extra selections beyond the expected sequence count cost 2.5% per try (penalty floor 45%), and each hint costs 20% (floor 60%). Completing a puzzle awards XP and gems by level; only a full solve counts as a win."
        tips="The side panel lists every sequence — cross them off as you find them. Scan for the first digit of each remaining sequence, then check the eight directions around it on Hard and Expert. Long sequences are easier to spot because they form a longer unbroken run. Try the daily challenge to find the same grid as other players, or send a friend challenge to compare points head-to-head."
        article={[
          {
            heading: "From word search to number search",
            paragraphs: [
              "Number Search borrows the familiar grid-sweep format of word search and swaps letters for digits. Placing sequences in a digit grid is still a constraint problem — each sequence must fit inside the board without clashing with already-placed digits — but numbers add a useful twist: digits repeat far more often than letters, so local patterns matter less and careful directional scanning matters more.",
              "Difficulty scales along three axes at once: the grid grows from 6×6 to 12×12, the number of hidden sequences rises from 5 to 12, and the allowed directions expand from just right and down to all eight compass directions.",
            ],
          },
          {
            heading: "Scanning techniques that find sequences faster",
            paragraphs: [
              "Work from the sequence list rather than wandering the grid. Take the first digit of a remaining sequence, locate every matching digit on the board, and test each possible direction from there. On Easy and Medium you only need to look right and down; once you reach Hard and Expert, extend the same check in all eight directions.",
              "On the larger boards, sweep in overlapping patches and watch for repeated digits along rows and columns. Use a hint only when a sequence stays hidden — each hint costs points, and each wrong selection adds to the try count, so short accurate drags keep your score high.",
            ],
          },
        ]}
        links={[
          { href: "/number-search", label: "Play Number Search", primary: true },
          { href: "/number-search-challenge", label: "Daily challenge" },
          { href: "/leaderboard/number-search", label: "Leaderboard" },
        ]}
      />

      <GuideSection
        id="number-path"
        title="Number Path guide"
        themeKey="number-path"
        icon={NumberPath}
        intro={[
          "Number Path is a single-line grid puzzle. Each board contains numbered checkpoints from 1 to n — start your path on 1, visit every number in ascending order, and finish on the highest number while stepping through every cell of the grid exactly once.",
          "Choose a level — Easy (5×5, numbers 1–5), Medium (6×6, numbers 1–6), Hard (7×7, numbers 1–8), or Expert (8×8, numbers 1–10). Easy and Medium suit Starter mode; Hard and Expert are the Game Master challenges. Every board is generated from its seed and always has a solution, and you can backtrack at any time.",
        ]}
        cards={[
          { title: "Easy / Medium · Starter", detail: "Smaller grids with fewer checkpoints — learn to plan one continuous line that visits each number in order and fills every cell." },
          { title: "Hard / Expert · Game Master", detail: "Larger grids with more checkpoints and tighter empty-cell routing — watch for cells that would become isolated if you pass them by." },
        ]}
        details="Ranked points follow the shared unified curve: the Number Path level base is around 198 / 387 / 685 / 1,157 (Easy → Expert), with speed and move efficiency each adding up to +10%. A reset beyond the free allowance costs 5% per extra reset (penalty floor 45%), and each hint costs 20% (floor 60%). Completing a puzzle awards XP and gems by level; only a full path that covers every cell counts as a win."
        tips="Start on 1 and look ahead to the next checkpoint before committing. Empty cells must all be covered, so avoid cutting off corners or making narrow pockets you cannot reach later. Tap any cell already on your path to cut back and redraw from there. A hint highlights the next step on the solution path — use it only when a route gets stuck. Try the daily challenge for the same board as other players, or send a friend challenge to compare scores head-to-head."
        article={[
          {
            heading: "One continuous line through every cell",
            paragraphs: [
              "Number Path is a Hamiltonian-path puzzle: you need a single unbroken route through every cell of the grid, with the numbered checkpoints visited in order. The numbers turn a free-form line puzzle into a sequence puzzle — the path must pass through 1 first, then 2, then 3, and so on, ending on the highest number.",
              "Difficulty scales along two axes at once: the grid grows from 5×5 to 8×8, and the number of checkpoints rises from 5 to 10, which forces the line to take longer detours between consecutive numbers.",
            ],
          },
          {
            heading: "Planning routes and backtracking",
            paragraphs: [
              "Look at the next checkpoint and count the cells between them. If a stretch is short, leave enough cells for the rest of the route; if it is long, route through open areas before entering dead ends. Corners and edges are easiest to strand, so sweep through them while you still have space to leave.",
              "Dragging over an earlier cell cuts the path back to that point, and tapping any path cell does the same. Redraw from there without resetting the whole board, and remember that each reset beyond the free allowance reduces your score.",
            ],
          },
        ]}
        links={[
          { href: "/number-path", label: "Play Number Path", primary: true },
          { href: "/number-path-challenge", label: "Daily challenge" },
          { href: "/leaderboard/number-path", label: "Leaderboard" },
        ]}
      />


      <GuideSection
        id="color-connect"
        title="Color Connect guide"
        themeKey="color-connect"
        icon={ColorConnect}
        intro={[
          "Color Connect is a free-style line puzzle. Matching colored dots are arranged in pairs along opposite edges of the board — all down the top and bottom, or all across the left and right. Draw a freehand line between each matching pair without touching or crossing another color's line or dot.",
          "Choose a level — Easy (4 color pairs), Medium (5 pairs), Hard (6 pairs), or Expert (7 pairs). Easy and Medium suit Starter mode; Hard and Expert are the Game Master challenges. Every board is generated from its seed with a guaranteed non-crossing solution, and you can redraw lines freely.",
        ]}
        cards={[
          { title: "Easy / Medium · Starter", detail: "Fewer color pairs on opposite edges — learn to draw each freehand line from one dot to its matching dot without crossing another color." },
          { title: "Hard / Expert · Game Master", detail: "More color pairs and tighter routes through the board — plan curved lines carefully so every later pair still has open space." },
        ]}
        details="Ranked points follow the shared unified curve: the Color Connect level base is around 198 / 387 / 685 / 1,157 (Easy → Expert), with speed and move efficiency each adding up to +10%. A full reset beyond the free allowance costs 5% per extra reset (penalty floor 45%), and each hint costs 20% (floor 60%). Completing a puzzle awards XP and gems by level; a board counts as a win when every matching pair has a freehand line between its two dots."
        tips="Work from the outside pairs inward — colors near the corners or edge ends often have the least room to curve. Colors sit in a different order on each edge, so expect routes to bend around each other. Leave generous space between lines so later pairs can pass through, and keep routes smooth rather than hugging another color. Starting again from either dot redraws that color's line without resetting the board. A hint highlights one valid connecting line when you get stuck. Try the daily challenge for the same board as other players, or send a friend challenge to compare scores head-to-head."
        article={[
          {
            heading: "Free-style lines between opposite edges",
            paragraphs: [
              "Each board places its colored dots in pairs along two opposite edges: either all across the top and bottom, or all down the left and right. A completed line starts on one dot and ends on its matching twin, bending freely anywhere inside the board. Lines never follow cells and do not need to cover the board.",
              "Two different colors can never touch or cross each other, and a line cannot pass through another color's dot. Difficulty rises with the number of color pairs, from 4 on Easy to 7 on Expert, leaving less room to route each new line.",
            ],
          },
          {
            heading: "Planning routes and redrawing",
            paragraphs: [
              "Because colors are shuffled independently on the two edges, matching dots rarely sit straight across from each other. Curve lines around neighboring colors, and when pairs crowd the board, draw short outer pairs first and leave space for longer inner pairs to weave through. Every seed has a verified non-crossing solution.",
              "Start again from either dot of a completed color to redraw that line — the old line is replaced only when the new one reaches its matching dot. Only a full reset clears every line and counts toward the reset penalty beyond the free allowance.",
            ],
          },
        ]}
        links={[
          { href: "/color-connect", label: "Play Color Connect", primary: true },
          { href: "/color-connect-challenge", label: "Daily challenge" },
          { href: "/leaderboard/color-connect", label: "Leaderboard" },
        ]}
      />

      <GuideSection
        id="mastermind"
        title="Mastermind guide"
        themeKey="mastermind"
        icon={Mastermind}
        intro={[
          "Mastermind is a code-breaking deduction puzzle. A secret ordered row of colored pegs is hidden behind the board — build your own row of pegs, submit it as a guess, and learn how many pegs are exact matches and how many are misplaced.",
          "Choose a level — Easy (4 pegs, 4 symbols), Medium (4 pegs, 5 symbols), Hard (5 pegs, 6 symbols), or Expert (5 pegs, 7 symbols). Every level gives 12 tries. Easy and Medium suit Starter mode; Hard and Expert are the Game Master challenges. Play with numbers, colors, letters, or icons — icon pegs use the icon set selected in Theme, and changing the peg style during a game starts a new game.",
        ]}
        cards={[
          { title: "Easy / Medium · Starter", detail: "Four-peg codes with 4–5 symbols and 12 tries — learn to read exact and misplaced feedback with plenty of room to experiment." },
          { title: "Hard / Expert · Game Master", detail: "Five-peg codes with 6–7 symbols and 12 tries — harder to narrow down quickly, rewarding systematic deduction and careful duplicate handling." },
        ]}
        details="Ranked points follow the shared unified curve: the Mastermind level base is around 264 / 499 / 881 / 1,461 (Easy → Expert). Solving in fewer guesses raises the guess/move-efficiency bonus and beating par raises the speed bonus, each worth up to +10%. Each hint reveals one position and costs 20% (penalty floor 40%). Only cracked codes score points, with a 10-point floor for a solve. Completing a code awards XP and gems by level."
        tips="Use a few opening guesses with distinct symbols to discover which symbols belong in the code before repeating any. Exact feedback (green) means the symbol is right and in the right position; misplaced feedback (amber) means the symbol is in the code but in another spot. Duplicates count only as often as they appear in the secret — if a guess repeats a symbol twice and only one copy exists, the second copy shows no match. Lock in exact positions as soon as you find them, then use misplaced counts to work out ordering. Each hint reveals one unrevealed secret position, up to three per game."
        article={[
          {
            heading: "How exact and misplaced feedback works",
            paragraphs: [
              "After each guess, Mastermind first matches every peg that has the same symbol in the same position — these are exact matches. Among the remaining pegs it then counts symbols that appear in the secret but in a different position, limited by how often each symbol occurs in the secret after exact matches are removed. That duplicate handling is what makes the feedback trustworthy even when symbols repeat.",
              "Difficulty scales along two axes at once: the code length grows from 4 to 5 pegs and the available symbols rise from 4 to 7, while every level gives 12 tries — so each level demands a tighter deduction strategy.",
            ],
          },
          {
            heading: "Deduction strategies that crack codes faster",
            paragraphs: [
              "Start with distinct symbols so each feedback peg tells you whether those symbols are in play at all. When exact matches appear, keep those symbols fixed in later guesses to test only the remaining positions. If everything is misplaced, the symbols are right but the order is wrong — rotate them systematically rather than guessing randomly.",
              "Group tests by position: swap two pegs at a time to see whether exact matches increase, and use a fresh symbol only when a position seems impossible to fill with known symbols. On five-peg levels, keeping track of symbol counts matters more than eliminating single pegs. Save hints for the last one or two positions so the score penalty stays small.",
            ],
          },
        ]}
        links={[
          { href: "/mastermind", label: "Play Mastermind", primary: true },
          { href: "/mastermind-challenge", label: "Daily challenge" },
          { href: "/leaderboard/mastermind", label: "Leaderboard" },
        ]}
      />

      <GuideSection
        id="typing-rush"
        title="Typing Rush guide"
        themeKey="typing-rush"
        icon={TypingRush}
        intro={[
          "Typing Rush is a timed typing game. A word or sentence appears on screen and you type it into the box below before the countdown runs out — each prompt you finish clears the board and brings up the next one, and your ranked score is driven by prompts completed, typing accuracy, and seconds saved.",
          "Choose a level — Easy (12 short words, 90 seconds), Medium (14 longer words, 2 minutes), Hard (10 short sentences, 3 minutes), or Expert (10 long sentences, 4 minutes). Easy and Medium suit Starter mode; Hard and Expert are the Game Master challenges. Prompts are generated from the level seed, so daily challenges and friend duels use the same prompts for everyone.",
        ]}
        cards={[
          { title: "Easy / Medium · Starter", detail: "Short words first, then longer words — generous countdowns and forgiving accuracy handling make it easy to build speed and confidence." },
          { title: "Hard / Expert · Game Master", detail: "Short sentences and then long sentences — longer countdowns, bigger point values, and stricter accuracy for practised typists." },
        ]}
        details="Ranked points use the shared unified curve: the Typing Rush level base is around 213 / 396 / 693 / 1,146 (Easy → Expert). Prompts completed and typing accuracy set the efficiency component, while finishing the target prompts with time to spare adds a speed bonus worth up to +10% — the old per-prompt unit points plus one point per character are no longer used. Each time hint costs 10% (penalty floor 70%). Any completed session with a positive result scores at least 10 points. Completing a round awards XP and gems by level."
        tips="Accuracy matters more than raw speed — a mismatch adds a mistake and lowers your accuracy factor, so type at a steady rhythm instead of racing and backspacing. Look one word ahead in sentences so your fingers keep moving. The countdown pauses when you pause the game, and a time hint adds five seconds at the cost of a small score penalty, up to three per round. Skip a prompt only when it is blocking you. Try the daily challenge for the same prompts as other players, or send a friend challenge to compare points head-to-head."
        article={[
          {
            heading: "How the countdown and prompts work",
            paragraphs: [
              "Each round starts with a fixed number of prompts and a countdown timer. The current word or sentence is shown with the characters you have already typed highlighted, and the game compares your input against the prompt as you type. A prompt completes automatically the moment your input matches it exactly — the next prompt appears and the timer keeps running.",
              "Prompts are drawn from level-specific word and sentence banks using a seed, so a daily challenge or friend duel hands every player the same sequence. Easy and Medium use single words, while Hard and Expert use full sentences with punctuation and capitals.",
            ],
          },
          {
            heading: "Scoring, accuracy, and time hints",
            paragraphs: [
              "Ranked scoring no longer adds separate unit points per prompt plus a point per character. Instead, prompts completed and your typing accuracy set the efficiency component of the shared curve, and finishing all target prompts with time remaining adds a speed bonus based on the seconds saved; running out of time ends the round with reduced points for the progress you did make.",
              "Mistakes are counted whenever your input diverges from the prompt, so clean typing is rewarded. Up to three time hints add five seconds each and reduce the score by 10% per hint, with a 70% floor. Progress is saved automatically so you can leave and resume a round later.",
            ],
          },
        ]}
        links={[
          { href: "/typing-rush", label: "Play Typing Rush", primary: true },
          { href: "/typing-rush-challenge", label: "Daily challenge" },
          { href: "/leaderboard/typing-rush", label: "Leaderboard" },
        ]}
      />

      <GuideSection
        id="shikaku"
        title="Shikaku guide"
        themeKey="shikaku"
        icon={Shikaku}
        intro={[
          "Shikaku is a rectangle partition puzzle. The grid contains numbered clue cells — draw rectangles so every rectangle contains exactly one clue and its area equals that number.",
          "Choose a level — Easy (5×5, 4–7 rectangles), Medium (6×6, 6–9), Hard (7×7, 8–12), or Expert (8×8, 10–15). Easy and Medium suit Starter mode; Hard and Expert are the Game Master challenges. Every board is guaranteed solvable, and undo is always one tap away.",
        ]}
        cards={[
          { title: "Easy / Medium · Starter", detail: "A small grid with few clues — learn the area rule and that rectangles must tile the board with no gaps or overlaps." },
          { title: "Hard / Expert · Game Master", detail: "An 8×8 grid with a dozen clues — every rectangle competes for the same cells, so order matters." },
        ]}
        details="Points scale with the level base, completion speed against par time, and move efficiency — finishing under the par rectangle count earns the efficiency bonus. Solved boards award XP and gems scaled by level. Daily challenges give every player the same seeded board, and friend challenges compare points head-to-head."
        tips="Each clue fixes both the area and the rectangle count — a clue of 4 could be 1×4, 2×2, or 4×1, so position decides. Look for clues near corners and edges first: they have the fewest ways to expand. If a region can't reach its required area without overlapping, undo — every rectangle must contain exactly one clue, so placing a second clue inside a rectangle is always wrong."
        article={[
          {
            heading: "Why the clues make it a puzzle",
            paragraphs: [
              "Shikaku looks like drawing boxes, but the numbered clues turn it into an exact-cover problem. Each rectangle's area is fixed by its clue, every rectangle must contain exactly one clue, and the rectangles must tile the entire grid — no overlaps, no gaps. A single wrong rectangle can make the rest of the board unsolvable.",
              "The art is in the ambiguity: a clue of 6 could be a 1×6 strip, a 2×3 block, or an L-free rectangle anywhere on the board. The position of neighboring clues constrains which shapes are even possible, so solving means propagating those constraints until the partition is forced.",
            ],
          },
          {
            heading: "A reliable solving routine",
            paragraphs: [
              "Start with clues in corners and along the edges — they have the fewest directions to grow, so their rectangle shapes are most constrained. A corner clue can only extend right and down; an edge clue is limited to three directions.",
              "Then check area feasibility: for each remaining clue, verify there are enough uncovered cells in its possible region to reach the required area. If a clue's reachable space is smaller than its number, the board is already lost — undo and try a different rectangle. Finish by confirming every cell is covered exactly once.",
            ],
          },
        ]}
        links={[
          { href: "/shikaku", label: "Play Shikaku", primary: true },
          { href: "/shikaku-challenge", label: "Daily challenge" },
          { href: "/leaderboard/shikaku", label: "Leaderboard" },
        ]}
      />

      <GuideSection
        id="ring-sort"
        title="Ring Sort guide"
        themeKey="ring-sort"
        icon={RingSort}
        intro={[
          "Ring Sort is the classic peg puzzle. Colored rings are stacked on vertical pegs — slide the top ring of one peg onto another, but only onto a matching color or an empty peg, until every peg holds a single color.",
          "Choose a level — Easy (5 pegs, 3 colors), Medium (6 pegs, 4 colors), Hard (7 pegs, 5 colors), or Expert (8 pegs, 6 colors). Easy and Medium suit Starter mode; Hard and Expert are the Game Master challenges. Every board is guaranteed solvable, and undo is always one tap away.",
        ]}
        cards={[
          { title: "Easy / Medium · Starter", detail: "A few colors on a small set of pegs — learn the match-or-empty rule and the empty-peg strategy." },
          { title: "Hard / Expert · Game Master", detail: "Six colors on eight pegs with barely any slack — every slide has to be planned two moves deep." },
        ]}
        details="Points scale with the level base, completion speed against par time, and move efficiency — finishing under the par move count earns the efficiency bonus. Solved boards award XP and gems scaled by level. Daily challenges give every player the same seeded board, and friend challenges compare points head-to-head."
        tips="Never bury a color under a different one — once a ring sits on the wrong color, you need an empty peg to dig it out. Keep at least one peg empty whenever possible, and when you must use the last empty peg, move the blocking color somewhere useful rather than randomly. Undo is free, so experiment — but try to see which color needs to surface next before you slide."
        article={[
          {
            heading: "Why the empty pegs matter most",
            paragraphs: [
              "Ring Sort's rule is simple — slide the top ring onto a matching color or an empty peg — but the puzzle lives in the exceptions. Every time you spend an empty peg, you lose your only buffer against a bad position. Two careless slides can leave a color trapped under two others with nowhere to go.",
              "The solved state is easy to picture: each color gathered on its own peg. The hard part is that rings can only move from the top, so a color buried at the bottom of a mixed peg is locked until everything above it moves. Think of each peg as a stack of commitments — the bottom ring is the hardest to free.",
            ],
          },
          {
            heading: "A reliable solving routine",
            paragraphs: [
              "Start by spotting near-solved pegs: a peg that is almost one color needs only its odd rings relocated, so clear those first while the board is still forgiving. Each ring you free is one less thing to juggle later.",
              "When the board gets tangled, work backwards from the goal: pick the color you want to consolidate and ask 'what is sitting on top of it?' Free that blocker first — usually onto a matching color or the emptiest peg available. If you ever fill the last empty peg and still cannot move, undo a few slides; the mistake is almost always in the last two or three moves, not the whole game.",
            ],
          },
        ]}
        links={[
          { href: "/ring-sort", label: "Play Ring Sort", primary: true },
          { href: "/ring-sort-challenge", label: "Daily challenge" },
          { href: "/leaderboard/ring-sort", label: "Leaderboard" },
        ]}
      />

      {BOLT_SORT_VISIBLE && (
      <GuideSection
        id="bolt-sort"
        title="Bolt Sort guide"
        themeKey="bolt-sort"
        icon={BoltSort}
        intro={[
          "Bolt Sort is the workshop cousin of the classic peg puzzle. Colored bolts and nuts are stacked on vertical pegs — slide the top fastener of one peg onto another, but only onto a matching color or an empty peg, until every peg holds a single color.",
          "Choose a level — Easy (5 pegs, 3 colors), Medium (6 pegs, 4 colors), Hard (7 pegs, 5 colors), or Expert (8 pegs, 6 colors). Easy and Medium suit Starter mode; Hard and Expert are the Game Master challenges. Every board is guaranteed solvable, and undo is always one tap away.",
        ]}
        cards={[
          { title: "Easy / Medium · Starter", detail: "A few colors on a small set of pegs — learn the match-or-empty rule and the empty-peg strategy." },
          { title: "Hard / Expert · Game Master", detail: "Six colors on eight pegs with barely any slack — every slide has to be planned two moves deep." },
        ]}
        details="Points scale with the level base, completion speed against par time, and move efficiency — finishing under the par move count earns the efficiency bonus. Solved boards award XP and gems scaled by level. Daily challenges give every player the same seeded board, and friend challenges compare points head-to-head."
        tips="Bolts and nuts alternate up each stack, so the top fastener is not always the one you planned around — check what is threaded on top before you commit. Never bury a color under a different one, keep at least one peg empty whenever possible, and when you must spend the last empty peg, move the blocker somewhere useful. Undo is free, so experiment."
        article={[
          {
            heading: "Fasteners, not rings",
            paragraphs: [
              "Bolt Sort plays exactly like the ring puzzle — same match-or-empty rule, same spare pegs, same 'every peg one color' goal — but the pieces are bolts and nuts stacked on a workshop board. Because fasteners alternate up each peg, the item you lift is rarely the one you expected, which adds a small layer of attention on top of the usual planning.",
              "The strategic core is unchanged: a fastener can only move from the top of its peg, so a color trapped at the bottom of a mixed stack is locked until everything above it clears. Every empty peg is precious — spend one carelessly and a bad position can become unsalvageable.",
            ],
          },
          {
            heading: "A reliable sorting routine",
            paragraphs: [
              "Start with the pegs closest to solved — a stack that is almost one color needs only its odd fasteners relocated, so clear those first while the board is forgiving. Each fastener you free is one less thing to juggle.",
              "When the board tangles, work backwards from the goal: pick the color you want to consolidate and ask what is sitting on top of it. Free that blocker first — usually onto a matching color or the emptiest peg available. If you ever fill the last empty peg and still cannot move, undo a few slides; the mistake is almost always in the last two or three moves, not the whole game.",
            ],
          },
        ]}
        links={[
          { href: "/bolt-sort", label: "Play Bolt Sort", primary: true },
          { href: "/bolt-sort-challenge", label: "Daily challenge" },
          { href: "/leaderboard/bolt-sort", label: "Leaderboard" },
        ]}
      />
      )}

      <GuideSection
        id="traffic-jam"
        title="Traffic Jam guide"
        themeKey="traffic-jam"
        icon={TrafficJam}
        intro={[
          "Traffic Jam is a one-way driving puzzle on a city map. Black roads run through green blocks, and every car wears an arrow — it can only slide the way its arrow points, never backwards. Tap a car and, if the lane ahead is clear all the way to the edge, it drives straight out; otherwise tap a highlighted cell to slide it forward. Clear every car to win.",
          "Choose a level — Easy (6×6, 8 cars), Medium (7×7, 10 cars), Hard (8×8, 13 cars), or Expert (10×10, 16 cars). Easy and Medium suit Starter mode; Hard and Expert are the Game Master challenges. Every board is guaranteed solvable, and undo is always one tap away.",
        ]}
        cards={[
          { title: "Easy / Medium · Starter", detail: "A small lot with a handful of cars — learn the slide-along-lane rule and spot which car blocks the exit." },
          { title: "Hard / Expert · Game Master", detail: "Up to 16 cars weaving through a 10×10 street map — every slide has to be planned several moves deep." },
        ]}
        details="Points scale with the level base, completion speed against par time, and move efficiency — finishing under the par move count earns the efficiency bonus. Cleared lots award XP and gems scaled by level. Daily challenges give every player the same seeded traffic, and friend challenges compare points head-to-head."
        tips="Never park a car sideways across a lane it will need later — a vehicle blocking two exits is the classic deadlock. Work backwards from the exits: figure out which car must leave first, then clear whatever is blocking its lane. If the board looks hopeless, undo a few moves; the mistake is almost always recent, not the whole game."
        article={[
          {
            heading: "Read the lanes before you slide",
            paragraphs: [
              "A car can only move along its own road in the direction of its arrow, so the board is really a set of one-way streets. Before touching anything, scan for the cars whose lane ahead is already clear — those drive out on the first tap, and clearing them shrinks the problem.",
              "The cars that matter most are the blockers: the ones sitting in another car's exit lane. Every puzzle is a dependency chain — car A cannot leave until car B moves, and B cannot move until C does. Find the end of the chain and work backwards.",
            ],
          },
          {
            heading: "A reliable clearing routine",
            paragraphs: [
              "Start by finding cars that can already drive out — a clear lane to the edge means a single tap sends them off the map. Each car that leaves frees the road it was sitting on, which often unblocks two or three others.",
              "When the lot tangles, resist the urge to shuffle randomly. Each slide should have a reason: freeing a lane, repositioning a blocker, or creating space. If you have made several moves without any car getting closer to an exit, undo back to the last position where a car actually left the board or a lane visibly opened — the tangle almost always starts there.",
            ],
          },
        ]}
        links={[
          { href: "/traffic-jam", label: "Play Traffic Jam", primary: true },
          { href: "/traffic-jam-challenge", label: "Daily challenge" },
          { href: "/leaderboard/traffic-jam", label: "Leaderboard" },
        ]}
      />

      <GuideSection
        id="parking-lot"
        title="Parking Lot guide"
        themeKey="parking-lot"
        icon={ParkingLot}
        intro={[
          "Parking Lot is a sliding-block exit puzzle. Your car sits on the middle row of a 6×6 lot and can only leave through the exit on the right edge. Buses, trucks, trailers, and other cars are locked to their lanes — horizontal vehicles slide left and right, vertical vehicles slide up and down — and each one blocks your path until you move it out of the way.",
          "Choose a level — Easy (9 vehicles), Medium (11 vehicles), Hard (12 vehicles), or Expert (13 vehicles). Every level uses a 6×6 lot with a curated, guaranteed-solvable layout. Easy and Medium suit Starter mode; Hard and Expert are the Game Master challenges. Pick your target car emoji on the home screen, and undo is always one tap away.",
        ]}
        cards={[
          { title: "Easy / Medium · Starter", detail: "9–11 vehicles on a 6×6 lot — learn which blockers must move first to open a clear exit lane." },
          { title: "Hard / Expert · Game Master", detail: "12–13 vehicles tightly packed into the same 6×6 lot — the target car only gets out after a carefully ordered chain of moves." },
        ]}
        details="Points scale with the level base, completion speed against par time, and move efficiency against the par move count. Driving your car out through the exit gate awards XP and gems scaled by level. Daily challenges give every player the same seeded lot, and friend challenges compare points head-to-head."
        tips="Start from your target car and trace its lane to the exit — every vehicle sitting in that lane has to move first. Vertical vehicles need free space above or below before they can slide out of the lane, so clear those spaces early. If you get stuck, undo a few moves rather than restarting; deadlocks usually begin with one vehicle parked in a corridor a vertical truck still needs."
        article={[
          {
            heading: "Think in blockers, not moves",
            paragraphs: [
              "The target car can only travel right along its row, so the real puzzle is every vehicle currently sitting in that row. A horizontal bus in the lane can be nudged left or right out of the way, but a vertical truck can only leave the lane if its column has empty cells above or below it — which usually means moving another vehicle first.",
              "Trace the dependency chain from the exit backwards. If a truck blocks your row and cannot move because another car is parked behind it, that second car is your real first move. Solving the chain in order avoids the aimless shuffling that fills the lot's free cells.",
            ],
          },
          {
            heading: "A reliable clearing routine",
            paragraphs: [
              "Before moving anything, scan the target row and list every blocker from the exit back toward your car. Clear the blockers nearest the exit first when possible, because each vehicle that moves out of the row gives the others more room to manoeuvre.",
              "Keep vertical vehicles from sliding into the target row unless they have to — a tall truck parked in that row is much harder to remove later. Every slide costs a move and affects your score, so move with a purpose: free a lane, open space for a truck, or clear the exit path. If the lot jams completely, undo back to the last productive move instead of starting fresh.",
            ],
          },
        ]}
        links={[
          { href: "/parking-lot", label: "Play Parking Lot", primary: true },
          { href: "/parking-lot-challenge", label: "Daily challenge" },
          { href: "/leaderboard/parking-lot", label: "Leaderboard" },
        ]}
      />

      <GuideSection
        id="animal-escape"
        title="Animal Escape guide"
        themeKey="animal-escape"
        icon={AnimalEscape}
        intro={[
          "Animal Escape is a one-way sliding puzzle. Animals are parked on a grid and each wears an arrow — it can only slide in that direction, never backwards or sideways. Tap an animal, then tap a highlighted cell to move it. The moment the lane ahead is clear, a single tap sends the animal straight out of the pen — it does not need to reach the edge first.",
          "Choose a level — Easy (5×5, 8 animals), Medium (6×6, 13 animals), Hard (6×6, 15 animals), or Expert (7×7, 20 animals). Easy and Medium suit Starter mode; Hard and Expert are the Game Master challenges. Every board is guaranteed solvable, and undo is always one tap away.",
        ]}
        cards={[
          { title: "Easy / Medium · Starter", detail: "A small pen with a handful of animals — learn the one-way arrow rule and spot which animal blocks the exit." },
          { title: "Hard / Expert · Game Master", detail: "Up to 20 animals on a 7×7 grid — every slide has to be planned several moves deep." },
        ]}
        details="Points scale with the level base, completion speed against par time, and move efficiency — finishing under the par move count earns the efficiency bonus. Cleared pens award XP and gems scaled by level. Daily challenges give every player the same seeded animals, and friend challenges compare points head-to-head."
        tips="An animal can only ever move toward its arrow, so its escape edge is fixed — plan around that. When the pen tangles, free the animals whose lane is already clear first; each escape shrinks the problem. If a move looks forced, check what it blocks before committing — undo is cheap, a deadlocked pen is not."
        article={[
          {
            heading: "Respect the arrows",
            paragraphs: [
              "Every animal points the only way it can go — there are no sideways shuffles and no reversing. That makes each animal's escape edge fixed: a right-facing arrow can only leave through the right edge. When reading the board, trace each arrow to its edge first, then check whether anything sits in that lane.",
              "Because movement is one-way, an animal can never be repositioned backwards to unblock a lane. Every slide is permanent progress or a carefully chosen reposition — there is no nudge-it-back. Plan the chain of escapes before the first move.",
            ],
          },
          {
            heading: "A reliable freeing routine",
            paragraphs: [
              "Start by finding animals whose escape lane is already clear — they can leave on the very first tap. Each animal that escapes frees the cells it was parked on, which often opens lanes for two or three others.",
              "When the pen tangles, work backwards from the exits: figure out which animal must leave first, then clear whatever is blocking its arrow lane. If you have slid several times without an escape, undo back to the last position where an animal actually got out — the tangle almost always starts there.",
            ],
          },
        ]}
        links={[
          { href: "/animal-escape", label: "Play Animal Escape", primary: true },
          { href: "/animal-escape-challenge", label: "Daily challenge" },
          { href: "/leaderboard/animal-escape", label: "Leaderboard" },
        ]}
      />

      <GuideSection
        id="odd-images"
        title="Odd Images guide"
        themeKey="odd-images"
        icon={Images}
        intro={[
          "Odd Images is a visual spot-the-difference game. Each question shows one grid filled with repeats of the same picture theme, and exactly one tile does not belong. Tap the odd image before moving to the next grid.",
          "Choose from four levels that grow the grid and question count: Easy (3×3, 5 questions), Medium (4×4, 8), Hard (5×5, 10), and Expert (6×6, 12). Your Game Mode controls which levels are offered — Starter mode has Easy and Medium, Game Master mode has Hard and Expert, and the default 4 All mode has all four.",
        ]}
        cards={[
          { title: "Easy / Medium", detail: "Smaller grids with clearly different or recolored odd tiles — a gentle way to learn the scan pattern." },
          { title: "Hard", detail: "A 5×5 grid with 10 questions uses subtler same-image changes like flips, rotations, and missing features." },
          { title: "Expert", detail: "A 6×6 grid with 12 questions is the biggest board and the sharpest test of attention." },
        ]}
        details="Points start from a base set by level and adjust for correct answers and completion time — faster, cleaner runs earn more. Completing a round awards XP and gems that scale with the level. Daily challenges use the same seed for every player, and friend challenges compare points head-to-head."
        tips="Scan row by row or quadrant by quadrant instead of jumping randomly. The odd tile usually differs by color, orientation, or a missing feature — compare suspicious tiles against their neighbours before tapping. Try the daily Odd Images challenge to play the same seed as other players."
        article={[
          {
            heading: "The science of visual attention",
            paragraphs: [
              "Odd Images exploits 'change blindness' — the well-documented tendency to miss differences when attention is divided. Cognitive psychologists use similar tasks to study how the brain filters visual noise, and players who train on them often report improved real-world observation skills.",
              "The difficulty curve mirrors attention research: bigger grids increase the 'set size' your brain must monitor, and subtler changes (rotations, missing details) require focused attention rather than preattentive colour detection. Easy levels can be solved almost without looking; Expert demands deliberate scrutiny.",
            ],
          },
          {
            heading: "Systematic scanning patterns",
            paragraphs: [
              "Random scanning fails on dense grids because your eyes revisit the same areas. Instead, pick a pattern — rows left-to-right, columns top-to-bottom, or a spiral from the centre — and stick to it for every question. Consistency turns a 36-tile search into 6 predictable sweeps.",
              "When you spot a candidate, don't tap immediately: compare it against 2-3 neighbours to confirm the difference is real. False positives (a tile that looks odd due to compression or angle) are the main score-killer on Expert — a second glance costs nothing, a wrong tap does.",
            ],
          },
        ]}
        links={[
          { href: "/odd-images", label: "Play Odd Images", primary: true },
          { href: "/odd-images-challenge", label: "Daily challenge" },
          { href: "/leaderboard/odd-images", label: "Leaderboard" },
        ]}
      />

      <GuideSection
        id="memory-order"
        title="Memory Order guide"
        themeKey="memory-order"
        icon={ListOrdered}
        intro={[
          "Memory Order is a visual memory game. Choose themed images or random colors, numbers, or letters; watch them flash one by one in a fixed order, then tap them back in the exact same order before moving to the next round.",
          "Choose from four levels that grow the sequence and shrink the view time: Easy (4 images, 12s view, 3 rounds), Medium (5 images, 10s, 4), Hard (6 images, 9s, 5), and Expert (8 images, 8s, 6). Your Game Mode controls which levels are offered — Starter mode has Easy and Medium, Game Master mode has Hard and Expert, and the default 4 All mode has all four.",
        ]}
        cards={[
          { title: "Easy / Medium · Starter", detail: "Shorter sequences with longer view times — build the habit of naming each image or color as it appears." },
          { title: "Hard / Expert · Game Master", detail: "Longer sequences and faster flashes demand chunking — group images or colors into memorable pairs or stories." },
        ]}
        details="Points start from a base set by level and adjust for sequences recalled correctly and completion time — faster, cleaner runs earn more. Completing a round awards XP and gems that scale with the level. Daily challenges use the same seed for every player, and friend challenges compare points head-to-head."
        tips="Don't try to memorise positions — focus on the order itself and create a mental story or rhythm ('star, then heart, then leaf'). On Expert, chunk the sequence into pairs as it plays. If you lose the thread, use a free hint to reveal the next correct tile, or watch an ad for another. Try the daily Memory Order challenge to play the same sequence as other players."
        article={[
          {
            heading: "How visual working memory works",
            paragraphs: [
              "Memory Order trains 'serial order memory' — the ability to hold a sequence of items in the exact order they appeared. This is distinct from simple recognition (Memory Match) and is the same faculty chess players use to calculate variations and musicians use to remember melodies.",
              "The challenge scales brutally: each additional item doesn't just add one more thing to remember, it multiplies the possible orderings. Going from 4 items (24 possible orders) to 8 items (40,320 orderings) is why Expert feels exponentially harder, not just a bit harder.",
            ],
          },
          {
            heading: "Chunking: the memory athlete's trick",
            paragraphs: [
              "The single most effective technique is chunking — grouping items into meaningful units. Instead of memorising 'dog, car, star, fish, book, tree', remember 'dog-car' (vehicles), 'star-fish' (sea), 'book-tree' (nature). Each chunk is one memory item, not two.",
              "Another trick is the 'method of loci' — attach each item to a familiar location in your mind (your bedroom, your route to work). As the sequence plays, mentally 'place' each item in its spot; recalling the order becomes a mental walk through familiar space. Even simple verbal rehearsal ('first the dog, then the car') helps on Medium and Hard.",
            ],
          },
        ]}
        links={[
          { href: "/memory-order", label: "Play Memory Order", primary: true },
          { href: "/memory-order-challenge", label: "Daily challenge" },
          { href: "/leaderboard/memory-order", label: "Leaderboard" },
        ]}
      />

      <GuideSection
        id="mahjong"
        title="Mahjong Solitaire guide"
        themeKey="mahjong"
        icon={Layers}
        intro={[
          "Mahjong Solitaire is the classic tile-matching puzzle. A pyramid-style layout of face tiles is stacked in layers — a tile can only be picked when nothing sits on top of it and at least one side is open. Match two identical free tiles to remove them and clear the board.",
          "Choose from four layouts that grow in size and density: Easy (52 tiles, 2 layers, Starter), Medium (100 tiles, 2 layers, Starter), Hard (152 tiles, 3 layers, Game Master), and Expert (216 tiles, 4 layers, Game Master). Your Game Mode controls which levels are offered — Starter mode has Easy and Medium, Game Master mode has Hard and Expert, and the default 4 All mode has all four.",
        ]}
        cards={[
          { title: "Easy / Medium · Starter", detail: "Smaller two-layer layouts with generous hints — learn to spot which tiles are free." },
          { title: "Hard / Expert · Game Master", detail: "Denser multi-layer boards demand planning — clearing the wrong pair can wall off the tiles beneath it." },
        ]}
        details="Points start from a base set by level and adjust for completion and speed — faster clears earn more, while hints and undos reduce efficiency. Each level awards XP and gems that scale with its size. Daily challenges deal the same seeded layout to every player, and friend challenges compare points head-to-head."
        tips="A tile is free when nothing covers it and at least one side neighbour at the same height is gone or absent — edges and layer steps free tiles too. Before matching, scan for faces that only have one remaining pair left; if you pick wrong you can undo, but plan ahead to avoid dead ends. Use one of your two free hints when stuck — after that, watch an ad for another. If the board deadlocks, the first shuffle is free and later shuffles need an ad. Try the daily Mahjong challenge to race the same layout as other players."
        article={[
          {
            heading: "From Chinese dining tables to solitaire",
            paragraphs: [
              "Mahjong tiles date back to 19th-century China, where the game was played by four players with cards or tiles. Mahjong Solitaire — the single-player matching game you play here — emerged in the 1980s as a computer adaptation, stripping the multiplayer game down to its tile-matching core.",
              "The solitaire version became a Windows 98 bundled game and a staple of 'Shanghai'-style mobile apps. Its enduring appeal is the spatial puzzle: unlike a simple pairs game, you must think in three dimensions, tracking which tiles are buried under layers and which sides are blocked.",
            ],
          },
          {
            heading: "Reading the free-tile rule",
            paragraphs: [
              "A tile is free when two conditions are met: nothing sits on top of it (no tile at a higher layer covering the same position), and at least one side is open — meaning the tile to its left OR right at the same height is absent. Tiles on the outer edges are automatically free on one side.",
              "This rule creates the strategic depth: removing a tile can free its neighbours, but removing the wrong pair can bury a face you need. Always check how many copies of each face remain — if only two are left, find them before they become unreachable.",
            ],
          },
        ]}
        links={[
          { href: "/mahjong", label: "Play Mahjong Solitaire", primary: true },
          { href: "/mahjong-challenge", label: "Daily challenge" },
          { href: "/leaderboard/mahjong", label: "Leaderboard" },
        ]}
      />

      {RUBIKS_VISIBLE && (
      <GuideSection
        id="rubiks"
        title="Rubik's Cube guide"
        themeKey="rubiks"
        icon={Box}
        intro={[
          "Rubik's Cube challenges you to restore a scrambled puzzle against the clock. Choose the Pocket Cube (2×2), the classic Rubik's Cube (3×3), the Pyraminx, or the Rubik's Revenge (4×4). Drag on a face to twist a layer, drag the background to rotate the view, or tap a face for a quick turn.",
          "Every solve is timed and counted in moves. Points reward finishing under the puzzle's par time with few moves, and each puzzle awards XP and gems scaled to its difficulty.",
        ]}
        cards={[
          { title: "Pocket Cube (2×2)", detail: "The quickest warm-up — only corners, solved in seconds once you learn the triggers." },
          { title: "Rubik's Cube (3×3)", detail: "The classic 54-sticker puzzle. Learn a beginner method: white cross, corners, then edges." },
          { title: "Pyraminx", detail: "A tetrahedral puzzle — twist the three corner pieces at each vertex back into place." },
          { title: "Rubik's Revenge (4×4)", detail: "The 4×4 has no fixed centres, so pair edges first, then solve it like a 3×3." },
        ]}
        details="Points scale with puzzle size — the 4×4 pays the most — with bonuses for beating par time and penalties for extra moves. XP and gems rise from 2×2 up to 4×4. Only completed solves score."
        tips="Start with the 2×2 to get comfortable with the controls, then move to the 3×3. Rotate the whole cube often so you are never solving blind, and learn one algorithm at a time — the beginner's 'daisy' and 'white cross' steps solve most of a 3×3. Try the daily challenge to race the same scramble as other players, or send a friend a duel from the Challenges page."
        article={[
          {
            heading: "The cube that conquered the world",
            paragraphs: [
              "Erno Rubik invented the cube in 1974 as a teaching tool for spatial reasoning — he expected it to sell a few thousand units. Instead, it became the best-selling puzzle toy in history with over 450 million cubes sold, and 'speedcubing' emerged as a competitive sport with world records under 4 seconds for a 3×3.",
              "The cube's genius is its group theory: exactly 43 quintillion possible states, but only one solved state — and every scramble can be solved in 20 moves or fewer (the 'God's Number' proven by computers in 2010).",
            ],
          },
          {
            heading: "Your learning path: 2×2 to 4×4",
            paragraphs: [
              "The 2×2 Pocket Cube is the perfect warm-up: it has no centres or edges, only corners, and teaches you the fundamental 'trigger' moves that every bigger cube uses. Most people solve it in under a minute within a few sessions.",
              "The 3×3 is where real learning begins — start with the white cross (getting four edge pieces around the white centre), then corners, then the final layer algorithms. The Pyraminx is a gentler alternative with only 4 colours. The 4×4 Revenge adds edge-pairing first, then plays like a 3×3 with slightly different triggers.",
            ],
          },
        ]}
        links={[
          { href: "/rubiks", label: "Play Rubik's Cube", primary: true },
          { href: "/leaderboard/rubiks", label: "Leaderboard" },
        ]}
      />
      )}

      <GuideSection
        id="science-quiz"
        title="Science Quiz guide"
        themeKey="science-quiz"
        icon={FlaskConical}
        intro={[
          "Science Quiz tests planets, elements, animal facts, the human body, and everyday phenomena across four timed levels. Each question offers four options; answer before the timer runs out for the best score.",
          "Easy asks 5 questions in 2 minutes, Medium 8 in 3, Hard 10 in 4, and Expert 12 in 5. Your Game Mode controls which levels are offered — Starter mode has Easy and Medium, Game Master mode has Hard and Expert, and the default 4 All mode has all four.",
        ]}
        cards={QUIZ_LEVEL_CARDS}
        details={QUIZ_SCORING}
        tips="Eliminate obviously wrong options quickly, and make an educated guess rather than leaving questions blank — there is no penalty for a wrong answer beyond losing the points. Watch the units in questions (km vs miles, °C vs °F) and remember that everyday science questions often have a 'most common' answer. Try the daily Science quiz to compare your score with other players."
        article={[
          {
            heading: "Everyday science facts that win quizzes",
            paragraphs: [
              "Quiz questions love 'counterintuitive' facts — the ones that feel wrong but are true. Honey never spoils (edible honey was found in 3,000-year-old Egyptian tombs), a group of flamingos is called a 'flamboyance', and your body contains enough carbon to make thousands of pencils. These are the facts that separate casual players from quiz champions.",
              "For body and health questions, remember approximate values: body temperature ~37°C, heart rate ~60-100 bpm at rest, blood is slightly alkaline (pH ~7.4). For space, know the order of planets and rough distances — Earth is about 150 million km from the Sun, and light takes ~8 minutes to reach us.",
            ],
          },
          {
            heading: "How to use the timer strategically",
            paragraphs: [
              "The Science Quiz timer rewards speed, but rushing costs accuracy — and accuracy matters more than raw speed in the scoring formula. A good strategy is to answer the questions you know instantly, flag the ones you're unsure about, and return to them with remaining time.",
              "On Expert (12 questions in 5 minutes), you have ~25 seconds per question — enough for careful thought but not for second-guessing. Trust your first instinct on science questions; research shows first answers are correct more often than changed ones.",
            ],
          },
        ]}
        links={[
          { href: "/quiz/science", label: "Play Science Quiz", primary: true },
          { href: "/quiz-challenge/science", label: "Daily challenge" },
          { href: "/leaderboard/science-quiz", label: "Leaderboard" },
        ]}
      />

      <GuideSection
        id="maths-quiz"
        title="Maths Quiz guide"
        themeKey="maths-quiz"
        icon={Calculator}
        intro={[
          "Maths Quiz covers arithmetic, fractions, percentages, algebra, geometry, and number patterns across four timed levels. Each question offers four options; answer before the timer runs out for the best score.",
          "Easy asks 5 questions in 2 minutes, Medium 8 in 3, Hard 10 in 4, and Expert 12 in 5. Your Game Mode controls which levels are offered — Starter mode has Easy and Medium, Game Master mode has Hard and Expert, and the default 4 All mode has all four.",
        ]}
        cards={QUIZ_LEVEL_CARDS}
        details={QUIZ_SCORING}
        tips="Estimate before you calculate — many options are close enough that a rough mental check eliminates two answers instantly. Watch for unit conversions and 'which is largest/smallest' wording. On Expert, write the working in your head step by step instead of rushing. Try the daily Maths quiz to compare your score with other players."
        article={[
          {
            heading: "Mental math shortcuts that save seconds",
            paragraphs: [
              "Multiplication by 11 is just doubling plus the original: 11×23 = 23×2 + 23 = 69. Squaring numbers ending in 5 is trivial — 25² = (2×3) followed by 25 = 625. For percentages, 15% of 80 = 10% (8) + 5% (4) = 12.",
              "For division, use factors: instead of 144÷12, compute 144÷4=36 then 36÷3=12. These shortcuts don't just save time — they reduce arithmetic errors, which are the main cause of wrong answers on timed quizzes.",
            ],
          },
          {
            heading: "Reading maths questions carefully",
            paragraphs: [
              "Many wrong answers come from misreading, not miscalculating. Watch for 'not', 'except', 'at least', 'at most' — these flip the meaning entirely. 'What is 20% more than 50?' is 60, but '20% of 50 more than what?' requires solving backwards.",
              "For geometry, sketch the figure mentally even if it's described in words. A triangle's angles sum to 180°, a circle's circumference is π×diameter (~3.14×d), and area of a rectangle is length×width — these three formulas solve most geometry questions.",
            ],
          },
        ]}
        links={[
          { href: "/quiz/maths", label: "Play Maths Quiz", primary: true },
          { href: "/quiz-challenge/maths", label: "Daily challenge" },
          { href: "/leaderboard/maths-quiz", label: "Leaderboard" },
        ]}
      />

      <GuideSection
        id="gk-quiz"
        title="GK Quiz guide"
        themeKey="gk-quiz"
        icon={Globe}
        intro={[
          "GK Quiz covers capitals, currencies, history, awards, sports, and world records across four timed levels. Each question offers four options; answer before the timer runs out for the best score.",
          "Easy asks 5 questions in 2 minutes, Medium 8 in 3, Hard 10 in 4, and Expert 12 in 5. Your Game Mode controls which levels are offered — Starter mode has Easy and Medium, Game Master mode has Hard and Expert, and the default 4 All mode has all four.",
        ]}
        cards={QUIZ_LEVEL_CARDS}
        details={QUIZ_SCORING}
        tips="General knowledge questions reward broad recall: learn capitals with their countries and currencies together, and remember 'firsts' (first person, first country) as a category. Eliminate options that are geographically or historically implausible before guessing. Try the daily GK quiz to compare your score with other players."
        article={[
          {
            heading: "How to build general knowledge systematically",
            paragraphs: [
              "GK isn't about memorising facts — it's about building connected knowledge. Learn capitals with their countries ('Ottawa is Canada's capital'), currencies with their symbols ('¥ is yen/juan'), and awards with their categories ('Nobel Prize has 6 categories'). Connected facts are easier to recall than isolated ones.",
              "Focus on 'firsts' and 'onlys': first person on the Moon (Neil Armstrong), only country crossed by both Equator and Tropic of Capricorn (Brazil), first woman to win an Olympic gold (Charlotte Cooper, 1900). These superlatives appear constantly in quizzes.",
            ],
          },
          {
            heading: "Quiz-day strategies for GK",
            paragraphs: [
              "When unsure, eliminate options that are 'too extreme' — quiz setters often include one obviously wrong answer (a country that doesn't exist, a date centuries off) and three plausible ones. Narrowing to two options doubles your guessing odds.",
              "For sports and current affairs questions, remember that 'most recent' events are favourite topics. Keep a mental list of major 2024-2026 events — Olympic results, World Cup winners, major elections — as these appear in 'who won X' questions.",
            ],
          },
        ]}
        links={[
          { href: "/quiz/gk", label: "Play GK Quiz", primary: true },
          { href: "/quiz-challenge/gk", label: "Daily challenge" },
          { href: "/leaderboard/gk-quiz", label: "Leaderboard" },
        ]}
      />

      <section className="rounded-2xl border border-border bg-card p-5 text-sm leading-relaxed text-muted-foreground sm:p-6">
        <h2 className="text-xl font-serif font-bold text-foreground">
          Keep practicing at your own pace
        </h2>
        <p className="mt-2">
          You can play as a guest, return to an unfinished round, and choose
          another board whenever you want a different level of challenge. An
          optional profile adds saved results, personal statistics, themes,
          rewards, and streaks across devices.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link href="/sudoku" className="rounded-lg bg-primary px-4 py-2 font-semibold text-primary-foreground transition-colors hover:bg-primary/90">Play Sudoku</Link>
          <Link href="/memory" className="rounded-lg border border-border bg-background px-4 py-2 font-semibold text-foreground transition-colors hover:bg-muted">Play Memory Match</Link>
          <Link href="/jigsaw" className="rounded-lg border border-border bg-background px-4 py-2 font-semibold text-foreground transition-colors hover:bg-muted">Play Jigsaw</Link>
          <Link href="/word-search" className="rounded-lg border border-border bg-background px-4 py-2 font-semibold text-foreground transition-colors hover:bg-muted">Play Word Search</Link>
          <Link href="/number-search" className="rounded-lg border border-border bg-background px-4 py-2 font-semibold text-foreground transition-colors hover:bg-muted">Play Number Search</Link>
          <Link href="/number-path" className="rounded-lg border border-border bg-background px-4 py-2 font-semibold text-foreground transition-colors hover:bg-muted">Play Number Path</Link>
          <Link href="/color-connect" className="rounded-lg border border-border bg-background px-4 py-2 font-semibold text-foreground transition-colors hover:bg-muted">Play Color Connect</Link>
          <Link href="/mastermind" className="rounded-lg border border-border bg-background px-4 py-2 font-semibold text-foreground transition-colors hover:bg-muted">Play Mastermind</Link>
          <Link href="/typing-rush" className="rounded-lg border border-border bg-background px-4 py-2 font-semibold text-foreground transition-colors hover:bg-muted">Play Typing Rush</Link>
          <Link href="/minesweeper" className="rounded-lg border border-border bg-background px-4 py-2 font-semibold text-foreground transition-colors hover:bg-muted">Play Minesweeper</Link>
          <Link href="/slide-puzzle" className="rounded-lg border border-border bg-background px-4 py-2 font-semibold text-foreground transition-colors hover:bg-muted">Play Slide Puzzle</Link>
          <Link href="/odd-images" className="rounded-lg border border-border bg-background px-4 py-2 font-semibold text-foreground transition-colors hover:bg-muted">Play Odd Images</Link>
          <Link href="/memory-order" className="rounded-lg border border-border bg-background px-4 py-2 font-semibold text-foreground transition-colors hover:bg-muted">Play Memory Order</Link>
          <Link href="/mahjong" className="rounded-lg border border-border bg-background px-4 py-2 font-semibold text-foreground transition-colors hover:bg-muted">Play Mahjong Solitaire</Link>
          <Link href="/quiz/science" className="rounded-lg border border-border bg-background px-4 py-2 font-semibold text-foreground transition-colors hover:bg-muted">Play Science Quiz</Link>
          <Link href="/quiz/maths" className="rounded-lg border border-border bg-background px-4 py-2 font-semibold text-foreground transition-colors hover:bg-muted">Play Maths Quiz</Link>
          <Link href="/quiz/gk" className="rounded-lg border border-border bg-background px-4 py-2 font-semibold text-foreground transition-colors hover:bg-muted">Play GK Quiz</Link>
          <Link href="/about/" className="rounded-lg border border-border bg-background px-4 py-2 font-semibold text-foreground transition-colors hover:bg-muted">About the site</Link>
        </div>
      </section>
    </div>
  );
}
