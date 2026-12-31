import React from "react";
import { useLocation } from "wouter";
import { ArrowLeft, Hash, Type, Palette, Trophy, Flame, BarChart2, Gem, Grid3x3, Brain, Puzzle, Search, Sparkles, Bomb, Grid2x2, Images, ListOrdered, FlaskConical, Timer, Swords, LetterText, Layers, Car, PawPrint, Route as RouteIcon } from "lucide-react";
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
import { Card, CardContent } from "@/components/ui/card";
import { usePageMeta } from "@/components/page-meta";
import { getLegalReturnPath } from "@/lib/legal-navigation";

const SUDOKU_FEATURES = [
  { icon: Hash, label: "Multiple grid sizes", desc: "3×3, 4×4, 9×9, and 16×16 puzzles for every skill level." },
  { icon: Type, label: "Play with letters", desc: "Swap numbers for coloured letters — a fun visual twist on the classic." },
  { icon: Palette, label: "Image themes", desc: "Replace symbols with themed icons: animals, food, space, and more." },
  { icon: Flame, label: "Daily challenge", desc: "One shared puzzle per day — compete with everyone on the same grid." },
];

const MEMORY_FEATURES = [
  { icon: Grid3x3, label: "Multiple grid sizes", desc: "From 2×4 (4 pairs) up to 8×8 (32 pairs) — quick rounds or long challenges." },
  { icon: Brain, label: "Numbers, letters, or images", desc: "Match numbered cards, letters, or themed picture pairs." },
  { icon: Palette, label: "Image themes", desc: "The same themed icon sets from Sudoku carry over to Memory Match." },
];

const JIGSAW_FEATURES = [
  { icon: Puzzle, label: "Flexible puzzle grids", desc: "Starter mode offers 2×2 and 3×3, Game Master mode offers 4×4 and 5×5, and default 4 All mode offers every size." },
  { icon: Sparkles, label: "Picture clue and piece tips", desc: "Tap the clue button to preview the full image for 5 seconds (up to three times per game), and use piece tips to reveal a piece's number — there is a single assist mode." },
  { icon: Flame, label: "Daily and friend challenges", desc: "Try the shared daily picture or invite a friend to solve the same puzzle." },
  { icon: Gem, label: "Points, XP, and gems", desc: "Earn points based on grid size, time, moves, and tips, with XP and gems for completing puzzles." },
];

const WORD_SEARCH_FEATURES = [
  { icon: Search, label: "Four difficulty levels", desc: "From a quick 6×6 Easy grid to a 14×14 Expert board with diagonals and backwards words." },
  { icon: Palette, label: "Themed word lists", desc: "Animals, food, space, ocean, and icon-set themes give every puzzle a fresh word list." },
  { icon: Flame, label: "Daily and friend challenges", desc: "Solve the same shared daily puzzle or challenge a friend to beat your score." },
  { icon: Gem, label: "Points, XP, and gems", desc: "Earn points based on difficulty, time, tries, and hints, with XP and gems for completing puzzles." },
];

const MINESWEEPER_FEATURES = [
  { icon: Bomb, label: "Four board sizes", desc: "From a gentle 6×6 Easy board with 5 mines up to a 14×14 Expert field with 34." },
  { icon: Search, label: "Numbers and flags", desc: "Each revealed number counts neighbouring mines — flag the suspects and clear every safe cell." },
  { icon: Flame, label: "Daily challenge", desc: "One shared minefield per day — compare your sweep with everyone else." },
  { icon: Gem, label: "Points, XP, and gems", desc: "Earn points for clearing the field cleanly and quickly, with up to three mistakes and two hints." },
];

const SLIDE_PUZZLE_FEATURES = [
  { icon: Grid2x2, label: "Four board sizes", desc: "Easy and Medium warm-ups up to the demanding Hard and Expert boards." },
  { icon: Type, label: "Three tile styles", desc: "Numbers, alphabet letters, or picture tiles from the icon themes." },
  { icon: Flame, label: "Daily challenge", desc: "Solve the same scrambled board as every other player each day." },
  { icon: Gem, label: "Points, XP, and gems", desc: "Points reward few moves and fast solves against each board's par target." },
];

const GAME_2048_FEATURES = [
  { icon: Grid3x3, label: "Four board sizes", desc: "Starter mode gets the 3×3 and 4×4 boards; Game Master mode unlocks the demanding 5×5 and 6×6." },
  { icon: Trophy, label: "Chase the target tile", desc: "Reach 256 on 3×3 up to 2048 on the larger boards — then keep merging for a higher max tile." },
  { icon: Flame, label: "Daily challenge", desc: "One shared seed each day — every player gets the same opening tiles." },
  { icon: Gem, label: "Points, XP, and gems", desc: "Points reward your max tile, fast finishes, and efficient moves." },
];

const JUMBLE_FEATURES = [
  { icon: LetterText, label: "Four levels, growing rounds", desc: "Starter mode deals 5–8 everyday words; Game Master mode steps up to 10–12 harder ones." },
  { icon: Type, label: "Unscramble the letters", desc: "Jumbled letters hide a real English word — rebuild it letter by letter or type it out." },
  { icon: Flame, label: "Daily and friend challenges", desc: "Solve the same shared word set each day or challenge a friend head-to-head." },
  { icon: Gem, label: "Points, XP, and gems", desc: "Points reward accuracy, speed, and fewer wrong attempts." },
];

const SNAKE_FEATURES = [
  { icon: Snake, label: "Four levels, growing speed", desc: "Starter mode gets the calm 12×12 and 14×14 boards; Game Master mode speeds up on 16×16 and 18×18." },
  { icon: Trophy, label: "Eat and grow", desc: "The classic Nokia snake — every piece of food makes you longer, and your own tail becomes the danger." },
  { icon: Flame, label: "Daily and friend challenges", desc: "Race the same seeded food trail each day or challenge a friend head-to-head." },
  { icon: Gem, label: "Points, XP, and gems", desc: "Points reward food eaten, fast finishes, and efficient turns." },
];

const PIPE_CONNECT_FEATURES = [
  { icon: Grid3x3, label: "Four board sizes", desc: "Starter mode gets the calm 4×4 and 5×5 boards; Game Master mode steps up to 6×6 and 7×7." },
  { icon: Puzzle, label: "Rotate to connect", desc: "Every tile hides a section of pipe — tap to turn it until water flows from every colored inlet to its outlet." },
  { icon: Flame, label: "Daily and friend challenges", desc: "Solve the same seeded pipeline each day or challenge a friend head-to-head." },
  { icon: Gem, label: "Points, XP, and gems", desc: "Points reward fast solves and efficient rotations — fewer wasted turns, bigger score." },
];

const BALL_ROLL_FEATURES = [
  { icon: Grid3x3, label: "Four board sizes", desc: "Easy 4×4 and Medium 6×6 suit Starter mode; Hard 8×8 and Expert 10×10 are the Game Master challenges." },
  { icon: Puzzle, label: "Rotate to connect the path", desc: "Every tile hides a section of track — rotate it until a continuous route connects the top source to the bottom goal." },
  { icon: Flame, label: "Daily and friend challenges", desc: "Play the same seeded board each day or challenge a friend head-to-head." },
  { icon: Gem, label: "Points, XP, and gems", desc: "Points reward fast solves and efficient rotations — fewer wasted turns, bigger score." },
];

const MAZE_FEATURES = [
  { icon: Grid3x3, label: "Four board sizes", desc: "Easy 8×8 and Medium 10×10 suit Starter mode; Hard 12×12 and Expert 16×16 are the Game Master challenges." },
  { icon: Puzzle, label: "Navigate from start to exit", desc: "Move from the green start to the red exit by swiping or dragging through corridors, or with arrow keys, WASD, and on-screen controls — undo, reset, and hints help when stuck." },
  { icon: Flame, label: "Daily and friend challenges", desc: "Explore the same seeded maze each day or challenge a friend head-to-head." },
  { icon: Gem, label: "Points, XP, and gems", desc: "Points reward fast solves and efficient routes close to the shortest path." },
];

const MATHS_OPERATOR_FEATURES = [
  { icon: Grid3x3, label: "Four question sets", desc: "Starter mode gets the calm 10- and 12-question rounds; Game Master mode jumps to 15 and 20." },
  { icon: Puzzle, label: "Find the missing operator", desc: "Every equation hides its +, −, × or ÷ — pick the one that makes the answer true." },
  { icon: Flame, label: "Daily and friend challenges", desc: "Solve the same seeded equations each day or challenge a friend head-to-head." },
  { icon: Gem, label: "Points, XP, and gems", desc: "Points reward accuracy, speed, and clean rounds with few wrong guesses." },
];

const LIGHT_CONNECT_FEATURES = [
  { icon: Grid3x3, label: "Four board sizes", desc: "Starter mode gets the calm 4×4 and 5×5 boards; Game Master mode steps up to 6×6 and 7×7." },
  { icon: Puzzle, label: "Light every bulb", desc: "A power source sits at the center — rotate wire tiles until electricity reaches every bulb." },
  { icon: Flame, label: "Daily and friend challenges", desc: "Solve the same seeded board each day or challenge a friend head-to-head." },
  { icon: Gem, label: "Points, XP, and gems", desc: "Points reward fast solves and efficient rotations — fewer wasted turns, bigger score." },
];

const APTITUDE_FEATURES = [
  { icon: Grid3x3, label: "Six aptitude topics", desc: "Mental math, word problems, analogies, number series, coding-decoding, and logic questions mixed into every round." },
  { icon: Puzzle, label: "Four difficulty levels", desc: "Starter mode gets the gentle 8- and 10-question rounds; Game Master mode tackles 12 and 15 exam-style problems." },
  { icon: Flame, label: "Daily and friend challenges", desc: "Solve the same seeded question set each day or challenge a friend head-to-head." },
  { icon: Gem, label: "Points, XP, and gems", desc: "Points reward accuracy, speed, and clean rounds with few wrong guesses." },
];

const BOX_PUSH_FEATURES = [
  { icon: Grid3x3, label: "Push, never pull", desc: "You can only shove crates forward — every push has to count, and deadlocks are real." },
  { icon: Puzzle, label: "Four warehouse sizes", desc: "Starter mode gets roomy 8×8 and 9×9 floors; Game Master mode tackles 10×10 and 11×11 expert grids." },
  { icon: Flame, label: "Daily and friend challenges", desc: "Solve the same seeded warehouse puzzle each day or challenge a friend head-to-head." },
  { icon: Gem, label: "Points, XP, and gems", desc: "Points reward fast solves and efficient moves — fewer wasted steps, bigger score." },
];

const LIQUID_TUBE_FEATURES = [
  { icon: Grid3x3, label: "Pour like water", desc: "Tap a tube, then another, to pour its top color — matching colors stack, empties make room." },
  { icon: Puzzle, label: "Four sorting sizes", desc: "Starter mode sorts 3–4 colors; Game Master mode tackles 5–6 colors across up to 8 tubes." },
  { icon: Flame, label: "Daily and friend challenges", desc: "Sort the same seeded tubes each day or challenge a friend head-to-head." },
  { icon: Gem, label: "Points, XP, and gems", desc: "Points reward fast solves and efficient pours — fewer wasted moves, bigger score." },
];

const BALL_SORT_FEATURES = [
  { icon: Grid3x3, label: "Move balls, match colors", desc: "Tap a tube, then another, to move its top same-color run — matching colors stack, empties make room." },
  { icon: Puzzle, label: "Four sorting sizes", desc: "Starter mode sorts 3–4 colors; Game Master mode tackles 5–6 colors across up to 8 tubes." },
  { icon: Flame, label: "Daily and friend challenges", desc: "Sort the same seeded tubes each day or challenge a friend head-to-head." },
  { icon: Gem, label: "Points, XP, and gems", desc: "Points reward fast solves and efficient moves — fewer wasted moves, bigger score." },
];

const NUMBER_SUMS_FEATURES = [
  { icon: Grid3x3, label: "Mark cells, match sums", desc: "Tap a cell to select it or tap again to unselect — every row and column must hit its target sum." },
  { icon: Puzzle, label: "Four grid sizes", desc: "Starter mode solves 4×4–5×5 grids; Game Master mode tackles 6×6–7×7 grids with bigger numbers." },
  { icon: Flame, label: "Daily and friend challenges", desc: "Solve the same seeded grid each day or challenge a friend head-to-head." },
  { icon: Gem, label: "Points, XP, and gems", desc: "Points reward fast solves and efficient taps — fewer wasted clicks, bigger score." },
];

const NONOGRAM_FEATURES = [
  { icon: Grid3x3, label: "Fill cells, match clues", desc: "Row and column clues list the lengths of filled runs — tap cells to fill or empty them until every clue matches." },
  { icon: Puzzle, label: "Four grid sizes", desc: "Easy is a 5×5 grid; Medium 8×8, Hard 10×10, and Expert 12×12 scale the deduction challenge." },
  { icon: Flame, label: "Daily and friend challenges", desc: "Solve the same seeded puzzle each day or challenge a friend head-to-head." },
  { icon: Gem, label: "Points, XP, and gems", desc: "Points reward fast solves and efficient taps — fewer wasted moves, bigger score." },
];

const FIND_NUMBER_FEATURES = [
  { icon: Grid3x3, label: "Numbers in order", desc: "Numbers 1 through N are scattered randomly — tap them in ascending order, 1 first, all the way to N." },
  { icon: Puzzle, label: "Four board sizes", desc: "Easy is a 6×6 board with 20 numbers; Medium 7×7 with 30, Hard 9×9 with 50, Expert 10×10 with 100." },
  { icon: Flame, label: "Daily and friend challenges", desc: "Play the same seeded board each day or challenge a friend head-to-head." },
  { icon: Gem, label: "Points, XP, and gems", desc: "Points reward fast, clean runs — wrong taps cost you, and Hard/Expert reshuffle after every pick." },
];

const SOLITAIRE_FEATURES = [
  { icon: Grid3x3, label: "Classic Klondike rules", desc: "Build all four foundations from Ace to King — stock, waste, tableau, and foundations play exactly like the card game you know." },
  { icon: Puzzle, label: "Four difficulty levels", desc: "Easy draws 1 with unlimited redeals; Expert draws 3 with a single redeal — pick your challenge." },
  { icon: Flame, label: "Daily and friend challenges", desc: "Play the same seeded deal each day or challenge a friend head-to-head." },
  { icon: Gem, label: "Points, XP, and gems", desc: "The classic table score rewards smart moves and a win bonus; leaderboard and challenge points use the unified level scoring model." },
];

const SPIDER_FEATURES = [
  { icon: Grid3x3, label: "Ten columns, eight runs", desc: "Build same-suit descending sequences across ten tableau columns and clear eight complete King-to-Ace runs." },
  { icon: Puzzle, label: "Four difficulty levels", desc: "Easy deals a single suit; Medium two, Hard four — Expert deepens the tableau and cuts the stock." },
  { icon: Flame, label: "Daily and friend challenges", desc: "Play the same seeded deal each day or challenge a friend head-to-head." },
  { icon: Gem, label: "Points, XP, and gems", desc: "The classic table score pays for moves and cleared runs, with a win bonus; leaderboard and challenge points use the unified level scoring model." },
];

const FREECELL_FEATURES = [
  { icon: Grid3x3, label: "Every card face up", desc: "One deck across eight columns — nothing hidden, so every game is pure planning." },
  { icon: Puzzle, label: "Four free-cell levels", desc: "Easy parks six cards, Medium five, Hard four — Expert squeezes you down to three." },
  { icon: Flame, label: "Daily and friend challenges", desc: "Play the same seeded deal each day or challenge a friend head-to-head." },
  { icon: Gem, label: "Points, XP, and gems", desc: "The classic table score pays for moves and foundation cards, with a win bonus for all 52; leaderboard and challenge points use the unified level scoring model." },
];

const PYRAMID_FEATURES = [
  { icon: Grid3x3, label: "28 cards, all face-up", desc: "One deck dealt into a seven-tier pyramid — nothing hidden, every pair a planning puzzle." },
  { icon: Puzzle, label: "Four pass counts", desc: "Easy flips the stock unlimited times; Medium five passes, Hard three, Expert a single pass." },
  { icon: Flame, label: "Daily and friend challenges", desc: "Play the same seeded deal each day or challenge a friend head-to-head." },
  { icon: Gem, label: "Points, XP, and gems", desc: "The classic table score pays for each pair removed and a bonus for clearing all 28 pyramid cards; leaderboard and challenge points use the unified level scoring model." },
];

const TRIPEAKS_FEATURES = [
  { icon: Grid3x3, label: "28 cards in three peaks", desc: "One deck dealt into three overlapping peaks — clear the bottom row to flip the cards above." },
  { icon: Puzzle, label: "Four pass counts", desc: "Easy flips the stock unlimited times; Medium five passes, Hard three, Expert a single pass." },
  { icon: Flame, label: "Daily and friend challenges", desc: "Play the same seeded deal each day or challenge a friend head-to-head." },
  { icon: Gem, label: "Points, XP, and gems", desc: "The classic table score pays for each card played and a bonus for clearing all 28 tripeaks cards; leaderboard and challenge points use the unified level scoring model." },
];

const CRESCENT_FEATURES = [
  { icon: Grid3x3, label: "Two decks, sixteen piles", desc: "96 cards dealt into a crescent arc of piles with eight foundations — one up and one down per suit." },
  { icon: Puzzle, label: "Four redeal counts", desc: "Easy shows every card with six redeals; Medium five, Hard four, Expert the classic three." },
  { icon: Flame, label: "Daily and friend challenges", desc: "Play the same seeded deal each day or challenge a friend head-to-head." },
  { icon: Gem, label: "Points, XP, and gems", desc: "The classic table score pays most for foundation cards and a bonus for clearing all 96 tableau cards; leaderboard and challenge points use the unified level scoring model." },
];

const COLOR_LOOPS_FEATURES = [
  { icon: Grid3x3, label: "Drag to connect", desc: "Draw a path from each colored dot to its twin — no crossings, and every cell must be filled." },
  { icon: Puzzle, label: "Four board sizes", desc: "Starter mode connects 3–4 pairs; Game Master mode tackles 5–6 pairs on boards up to 8×8." },
  { icon: Flame, label: "Daily and friend challenges", desc: "Connect the same seeded board each day or challenge a friend head-to-head." },
  { icon: Gem, label: "Points, XP, and gems", desc: "Points reward fast solves and efficient strokes — fewer redraws, bigger score." },
];

const COLOR_BALLS_FEATURES = [
  { icon: Grid3x3, label: "Pop same-color groups", desc: "Tap a connected group of two or more matching balls to clear it — four directions only." },
  { icon: Puzzle, label: "Four grid sizes", desc: "Starter mode plays 8×8–10×10 with 4–5 colors; Game Master mode tackles 6–7 colors up to 12×14." },
  { icon: Flame, label: "Daily and friend challenges", desc: "Play the same seeded board each day or challenge a friend head-to-head." },
  { icon: Gem, label: "Points, XP, and gems", desc: "Bigger groups score quadratically — clear the whole board for a large completion bonus." },
];

const TENS_FEATURES = [
  { icon: Grid3x3, label: "Connect numbers that total 10", desc: "Tap adjacent digits 1–9 to build a continuous chain that adds up to exactly 10, then watch it clear. One shuffle per game rescues a locked board." },
  { icon: Puzzle, label: "Four grid sizes", desc: "Starter mode plays 6×6–8×8 grids; Game Master mode tackles 10×10–10×12 boards with fewer easy pairs." },
  { icon: Flame, label: "Daily and friend challenges", desc: "Play the same seeded board each day or challenge a friend head-to-head." },
  { icon: Gem, label: "Points, XP, and gems", desc: "Each cleared chain scores length × 10, and clearing the whole board adds a large completion bonus." },
];

const CROSSWORD_FEATURES = [
  { icon: Grid3x3, label: "Fresh crossword every game", desc: "Each game generates intersecting words, numbered squares, and clues from its seed — no two boards repeat." },
  { icon: Puzzle, label: "Four levels & directions", desc: "Starter mode plays 7×7–9×9 grids; Game Master mode tackles 11×11–13×13 with reverse right-to-left and bottom-to-top entries." },
  { icon: Flame, label: "Daily and friend challenges", desc: "Solve the same seeded crossword each day or challenge a friend head-to-head with identical clues." },
  { icon: Gem, label: "Points, XP, and gems", desc: "Points reward fast, efficient solves — finish the whole grid for XP, gems, and achievements." },
];

const NUMBER_SEARCH_FEATURES = [
  { icon: Grid3x3, label: "Four difficulty levels", desc: "Grow from a 6×6 Easy grid with 5 sequences to a 12×12 Expert board with 12 sequences of up to 6 digits." },
  { icon: Search, label: "Drag to mark sequences", desc: "Drag from the first digit to the last — Easy and Medium hide sequences left-to-right and top-to-bottom, Hard and Expert use all eight directions." },
  { icon: Flame, label: "Daily and friend challenges", desc: "Find the same seeded grid each day or challenge a friend head-to-head with identical sequences." },
  { icon: Gem, label: "Points, XP, and gems", desc: "Points reward fast solves, fewer tries, and fewer hints, with XP and gems for completing puzzles." },
];

const NUMBER_PATH_FEATURES = [
  { icon: Grid3x3, label: "Four difficulty levels", desc: "Grow from a 5×5 Easy grid with numbers 1–5 to an 8×8 Expert board with ten numbers." },
  { icon: RouteIcon, label: "One line, every cell", desc: "Drag a single continuous path that visits checkpoints in order and covers the whole board exactly once." },
  { icon: Flame, label: "Daily and friend challenges", desc: "Solve the same seeded grid each day or challenge a friend head-to-head on identical boards." },
  { icon: Gem, label: "Points, XP, and gems", desc: "Points reward fast solves, fewer resets, and fewer hints, with XP and gems for completing puzzles." },
];

const COLOR_CONNECT_FEATURES = [
  { icon: Grid3x3, label: "Four difficulty levels", desc: "Grow from 4 color pairs on Easy to 7 color pairs on Expert." },
  { icon: RouteIcon, label: "Free-style non-crossing lines", desc: "Draw freehand lines between matching colored dots on opposite edges without touching or crossing another color line or dot." },
  { icon: Flame, label: "Daily and friend challenges", desc: "Solve the same seeded board each day or challenge a friend head-to-head on identical layouts." },
  { icon: Gem, label: "Points, XP, and gems", desc: "Points reward fast solves, fewer resets, and fewer hints, with XP and gems for completing puzzles." },
];

const MASTERMIND_FEATURES = [
  { icon: Grid3x3, label: "Four difficulty levels", desc: "Scale from a 4-peg Easy code with 4 symbols to a 5-peg Expert code with 7 symbols — every level gives 12 tries." },
  { icon: Puzzle, label: "Four peg styles", desc: "Play the same deductive puzzle with numbers, colors, letters, or icons — icons follow the icon set selected in Theme, and changing style starts a new game." },
  { icon: Flame, label: "Daily and friend challenges", desc: "Crack the same seeded secret code each day or challenge a friend head-to-head on the identical code." },
  { icon: Gem, label: "Points, XP, and gems", desc: "Points reward fewer guesses, faster solves, and fewer hints, with XP and gems for cracking codes." },
];

const TYPING_RUSH_FEATURES = [
  { icon: Grid3x3, label: "Four difficulty levels", desc: "Grow from 12 short words in 90 seconds on Easy to 10 long sentences in 4 minutes on Expert." },
  { icon: Puzzle, label: "Type before the timer runs out", desc: "Each prompt completes the moment your input matches — prompts get longer as you level up." },
  { icon: Flame, label: "Daily and friend challenges", desc: "Type the same seeded prompts each day or challenge a friend head-to-head on identical words and sentences." },
  { icon: Gem, label: "Points, XP, and gems", desc: "Points reward prompts completed, correct characters, accuracy, and time saved — hints cost a small slice." },
];

const COLOR_FILL_FEATURES = [
  { icon: Grid3x3, label: "Flood to the exact count", desc: "Each numbered seed grows its color four directions only — claim precisely that many cells." },
  { icon: Puzzle, label: "Four grid sizes", desc: "Starter mode floods 4–5 colors on 5×5–6×6 grids; Game Master mode tackles 6–7 colors up to 8×8." },
  { icon: Flame, label: "Daily and friend challenges", desc: "Fill the same seeded grid each day or challenge a friend head-to-head." },
  { icon: Gem, label: "Points, XP, and gems", desc: "Points reward fast fills and efficient pours — fewer wasted moves, bigger score." },
];

const SHIKAKU_FEATURES = [
  { icon: Grid3x3, label: "Draw rectangles to the clue", desc: "Drag corner to corner — each rectangle must contain exactly one number and match its area." },
  { icon: Puzzle, label: "Four grid sizes", desc: "Starter mode partitions 5×5–6×6 grids; Game Master mode tackles 7×7–8×8 with more rectangles." },
  { icon: Flame, label: "Daily and friend challenges", desc: "Partition the same seeded grid each day or challenge a friend head-to-head." },
  { icon: Gem, label: "Points, XP, and gems", desc: "Points reward fast solves and clean partitions — fewer misplaced rectangles, bigger score." },
];

const RING_SORT_FEATURES = [
  { icon: Grid3x3, label: "Slide rings, match colors", desc: "Move the top ring of one peg onto another — only onto a matching color or an empty peg." },
  { icon: Puzzle, label: "Four board sizes", desc: "Starter mode sorts 3–4 colors; Game Master mode tackles 5–6 colors across up to 8 pegs." },
  { icon: Flame, label: "Daily and friend challenges", desc: "Sort the same seeded pegs each day or challenge a friend head-to-head." },
  { icon: Gem, label: "Points, XP, and gems", desc: "Points reward fast solves and efficient moves — fewer wasted slides, bigger score." },
];

const BOLT_SORT_FEATURES = [
  { icon: Grid3x3, label: "Stack bolts, match colors", desc: "Move the top bolt or nut of one peg onto another — only onto a matching color or an empty peg." },
  { icon: Puzzle, label: "Four board sizes", desc: "Starter mode sorts 3–4 colors; Game Master mode tackles 5–6 colors across up to 8 pegs." },
  { icon: Flame, label: "Daily and friend challenges", desc: "Sort the same seeded pegs each day or challenge a friend head-to-head." },
  { icon: Gem, label: "Points, XP, and gems", desc: "Points reward fast solves and efficient moves — fewer wasted slides, bigger score." },
];

const TRAFFIC_JAM_FEATURES = [
  { icon: Car, label: "Slide cars, clear the lot", desc: "Tap a car, then tap a highlighted cell — every vehicle slides along its own lane until it exits the board." },
  { icon: Puzzle, label: "Four board sizes", desc: "Starter mode clears a 6×6 map with 8 cars; Game Master mode tackles up to 10×10 with 16." },
  { icon: Flame, label: "Daily and friend challenges", desc: "Untangle the same seeded traffic each day or challenge a friend head-to-head." },
  { icon: Gem, label: "Points, XP, and gems", desc: "Points reward fast clears and few moves — plan the order and every car drives out." },
];

const PARKING_LOT_FEATURES = [
  { icon: Car, label: "Free your car from the lot", desc: "Move buses, trucks, trailers, and cars along their lanes to open a path so your car can drive out through the exit." },
  { icon: Puzzle, label: "Four levels on a 6×6 lot", desc: "Easy to Expert adds more vehicles (9 to 13) and longer move chains — pick your target car emoji and start solving." },
  { icon: Flame, label: "Daily and friend challenges", desc: "Tackle the same seeded parking lot each day or challenge a friend head-to-head." },
  { icon: Gem, label: "Points, XP, and gems", desc: "Points reward fast exits against par time and efficient moves — fewer wasted slides, bigger score." },
];

const ANIMAL_ESCAPE_FEATURES = [
  { icon: PawPrint, label: "Guide animals to freedom", desc: "Each animal points the only way it can go — slide it along its arrow and it escapes the moment its lane is clear." },
  { icon: Puzzle, label: "Four board sizes", desc: "Starter mode frees 8 animals on a 5×5 pen; Game Master mode tackles up to 20 on a 7×7." },
  { icon: Flame, label: "Daily and friend challenges", desc: "Free the same seeded animals each day or challenge a friend head-to-head." },
  { icon: Gem, label: "Points, XP, and gems", desc: "Points reward fast escapes and few moves — plan the order and every animal gets out." },
];

const ODD_IMAGE_FEATURES = [
  { icon: Images, label: "Four grid sizes", desc: "From a quick 3×3 Easy board to a demanding 6×6 Expert grid." },
  { icon: Search, label: "Spot the odd one", desc: "Each grid repeats one picture theme — find the single tile that does not belong." },
  { icon: Flame, label: "Daily and friend challenges", desc: "Play the shared daily seed or challenge a friend to the same round." },
  { icon: Gem, label: "Points, XP, and gems", desc: "Earn points based on level, correct answers, and time, with XP and gems for completing rounds." },
];

const MEMORY_ORDER_FEATURES = [
  { icon: ListOrdered, label: "Growing sequences", desc: "From 4 images on Easy to 8 on Expert, with shorter view times as the level rises." },
  { icon: Brain, label: "Watch, then recall", desc: "Images flash one by one in order — tap them back in the exact same sequence." },
  { icon: Flame, label: "Daily and friend challenges", desc: "Memorise the same shared sequence each day or challenge a friend head-to-head." },
  { icon: Gem, label: "Points, XP, and gems", desc: "Points reward correct sequences, fast finishes, and clean runs." },
];

const MAHJONG_FEATURES = [
  { icon: Layers, label: "Four stacked layouts", desc: "From a quick 52-tile two-layer board to a dense four-layer Expert pyramid." },
  { icon: Brain, label: "Match free tiles", desc: "Only uncovered tiles with free sides can be picked — match identical pairs to clear the board." },
  { icon: Flame, label: "Daily and friend challenges", desc: "Race the same seeded layout each day or challenge a friend head-to-head." },
  { icon: Gem, label: "Points, XP, and gems", desc: "Points reward fast clears and efficient play — hints and undos cost efficiency." },
];

const QUIZ_FEATURES = [
  { icon: FlaskConical, label: "Science, Maths & GK", desc: "Three separate quiz games covering planets and elements, numbers and shapes, and world facts." },
  { icon: Timer, label: "Four timed levels", desc: "Easy (5 questions) through Expert (12 questions) — answer fast and accurately for bonus points." },
  { icon: Flame, label: "Daily challenge", desc: "Each subject has a shared daily quiz with identical questions for every player." },
  { icon: Swords, label: "Friend challenges", desc: "Challenge another player head-to-head on the same quiz questions." },
];

const SHARED_FEATURES = [
  { icon: Trophy, label: "Leaderboards & badges", desc: "Weekly and monthly tournaments, all-time scores, and shareable winner badges." },
  { icon: BarChart2, label: "Personal stats", desc: "Track your win rate, average time, and progress across difficulties." },
  { icon: Gem, label: "Gem rewards", desc: "Earn in-game rewards from puzzle completions, plus daily login bonuses." },
];

export default function About() {
  usePageMeta({
      title: "About Play Brain Games . Online | Free Puzzle & Quiz Games",
    description:
        "Learn how Play Brain Games combines Sudoku, Memory Match, Jigsaw, Word Search, Minesweeper, Slide Puzzle, 2048, Jumble Words, Snake, Maze, Pipe Connect, Ball Roll, Maths Operator, Light Connect, Aptitude, Box Push, Liquid Tube, Ball Sort, Number Sums, Nonogram, Find the Number, Solitaire, Spider Solitaire, FreeCell Solitaire, Pyramid Solitaire, Tripeaks Solitaire, Crescent Solitaire, Color Loops, Color Fill, Color Balls, Tens, Crossword, Number Search, Number Path, Color Connect, Mastermind, Typing Rush, Shikaku, Ring Sort, Traffic Jam, Parking Lot, Animal Escape, Odd Images, Memory Order, Mahjong Solitaire, and Science, Maths & GK quizzes with daily challenges, guest play, synced progress, and player support.",
    path: "/about",
  });
  const [, setLocation] = useLocation();
  const returnTo = getLegalReturnPath(window.location.search);

  return (
    <div className="max-w-2xl md:max-w-3xl lg:max-w-5xl mx-auto w-full space-y-8 animate-in fade-in duration-500 pb-12">
      <button
        onClick={() => setLocation(returnTo)}
        className="flex items-center gap-1.5 text-sm text-foreground bg-card border border-border rounded-lg px-3 py-1.5 hover:bg-muted transition-colors"
      >
        <ArrowLeft className="w-4 h-4" /> Back
      </button>

      <div className="bg-card rounded-2xl px-5 py-4 border border-border">
        <h1 className="text-3xl font-serif font-bold tracking-tight">About</h1>
        <p className="text-muted-foreground mt-1">
          Brain games, reimagined for everyone.
        </p>
      </div>

      <div className="space-y-4 text-sm text-muted-foreground leading-relaxed bg-card rounded-2xl border border-border px-5 py-4">
        <p>
          Play Brain Games . Online is a general-audience, family-friendly collection of Sudoku, Memory Match, Jigsaw, Word Search, Minesweeper, Slide Puzzle, 2048, Jumble Words, Snake, Maze, Pipe Connect, Ball Roll, Maths Operator, Light Connect, Aptitude, Box Push, Liquid Tube, Ball Sort, Number Sums, Nonogram, Find the Number, Solitaire, Spider Solitaire, FreeCell Solitaire, Pyramid Solitaire, Tripeaks Solitaire, Crescent Solitaire, Color Loops, Color Fill, Color Balls, Tens, Crossword, Number Search, Number Path, Color Connect, Mastermind, Typing Rush, Shikaku, Ring Sort, Traffic Jam, Parking Lot, Animal Escape, Odd Images, Memory Order, Mahjong Solitaire, and Science, Maths & GK quizzes. It is designed for everyone from first-time players to seasoned experts, with optional child-friendly modes for younger family members. We believe a great puzzle game should be beautiful, fast, and endlessly replayable.
        </p>
        <p>
          In Sudoku, beyond the standard 9×9, we support child-friendly Baby and Mini grids as well as pro-level 16×16 boards that will challenge experienced players. You can play with numbers, letters, or swappable image themes — keeping every session feeling fresh.
        </p>
        <p>
          In Memory Match, flip cards to find matching pairs across grids from a quick 2×4 warm-up to a demanding 8×8 marathon — with number, letter, short-word, and Word ↔ Image modes, plus the same image themes carried over from Sudoku.
        </p>
        <p>
          In Jigsaw, rebuild themed pictures on boards from Easy (2×2) to Expert (5×5). Starter mode offers the smaller boards, Game Master mode the larger ones, and default 4 All mode offers all four. Use the picture clue to preview the full image for 5 seconds (up to three times per game) and piece tips to reveal a piece's number — there is a single assist mode. Earn points based on grid size, time, moves, and tips, or invite a friend to solve the same picture; completions award XP and gems by board size.
        </p>
        <p>
          In Word Search, find themed words hidden in a letter grid across four
          levels. Easy and Medium hide words left-to-right and top-to-bottom;
          Hard adds diagonals and Expert adds backwards words too. Drag from a
          word&apos;s first letter to its last to reveal it, use up to two hints
          per game, and earn points based on difficulty, time, tries, and hints.
        </p>
        <p>
          In Number Search, find hidden sequences of digits inside a 0–9 grid
          across four levels. Easy and Medium hide sequences left-to-right and
          top-to-bottom; Hard and Expert use all eight directions, including
          diagonals and backwards sequences. Drag from the first digit to the
          last to mark each sequence, use up to two hints per game, and earn
          points based on difficulty, time, tries, and hints.
        </p>
        <p>
          In Number Path, draw one continuous line from 1 to the last number
          that visits every checkpoint in order and covers every cell of the
          grid. Boards grow from a 5×5 Easy grid with numbers 1–5 to an 8×8
          Expert board with ten numbers. Tap any path cell to cut back and
          redraw, use hints when stuck, and earn points based on difficulty,
          speed, resets, and hints.
        </p>
        <p>
          In Color Connect, matching colored dots sit in pairs along opposite
          edges of the board — top and bottom, or left and right. Draw free-style
          lines between matching dots without touching or crossing another
          color&apos;s line or dot. Levels grow from 4 color pairs on Easy to 7
          on Expert. Draw and redraw lines freely, use hints when stuck, and earn
          points based on difficulty, speed, resets, and hints.
        </p>
        <p>
          In Mastermind, a secret ordered code of pegs is hidden behind the
          board. Build a row and submit your guess to learn how many pegs are
          exact matches (same symbol in the same position) and how many are
          misplaced (present in the code but in a different position).
          Duplicate symbols are counted fairly against the secret. Play with
          numbers, colors, letters, or icons across four levels that grow from
          4 pegs and 4 symbols on Easy to 5 pegs and 7 symbols on Expert, with
          12 tries at every level; icon pegs use the icon set selected in Theme.
          Score points from fewer guesses, speed, and hints.
        </p>
        <p>
          In Typing Rush, a word or sentence appears above a typing box and a
          countdown timer starts as you type. Finish the prompt to move on,
          and earn points for prompts completed, correct characters, accuracy,
          and time saved. Four levels grow from short words on Easy and longer
          words on Medium to short sentences on Hard and long sentences on
          Expert, with daily challenges, friend duels, and time hints that add
          five seconds at a small score cost.
        </p>
        <p>
          In Minesweeper, reveal safe cells and read the numbers — each counts
          the mines touching that cell — to deduce where the mines hide. Boards
          run from a 6×6 Easy field to a 14×14 Expert one, with up to three
          mistakes and two hints per game.
        </p>
        <p>
          In Slide Puzzle, slide tiles one space at a time through the single
          gap until the board reads in order. Choose from Easy (2×2) to Expert (5×5) boards and
          number, alphabet, or picture tiles; points reward fast, efficient
          solves against each board&apos;s par target.
        </p>
        <p>
          In 2048, slide numbered tiles across the grid to merge matching
          values — every merge builds a bigger number. Boards run from a quick
          3×3 Easy to a demanding 6×6 Expert, and each board has its own target
          tile to reach. Points reward the highest tile you achieve, fast
          finishes, and efficient moves.
        </p>
        <p>
          In Jumble Words, a real English word arrives with its letters
          scrambled — rearrange them back into the hidden word. Rounds grow
          from 5 words on Easy to 12 on Expert, with harder vocabulary as the
          level rises, and skipped words can be revisited before finishing.
          Points reward accuracy, speed, and clean attempts.
        </p>
        <p>
          In Snake, steer the classic Nokia snake across the grid to eat apples
          for as long as you can — every meal makes it longer, and the run
          only ends when you crash. Boards run from a calm 12×12 Easy to a
          fast 18×18 Expert, with Starter and Game Master modes controlling which
          speeds are offered. Points reward apples eaten, fast finishes,
          and efficient turns.
        </p>
        <p>
          In Pipe Connect, every tile on the board hides a section of pipe.
          Tap a tile to rotate it a quarter-turn at a time until the openings
          form continuous lines from each colored inlet to its outlet —
          the classic Netwalk puzzle, with up to four simultaneous flows on
          Expert. Boards run from a tidy 4×4 Easy to a tricky 8×8 Expert,
          with Starter and Game Master modes controlling which sizes are offered.
          Points reward fast solves and efficient rotations.
        </p>
        <p>
          In Maze, start in the green top-left corner and find the route to the
          red exit in the bottom-right corner. Swipe or drag in a direction to keep
          moving through open corridors, or use the arrow keys, WASD, or the
          on-screen controls across boards from a compact 8×8 Easy to a
          16×16 Expert, with Starter and Game Master modes controlling which sizes are
          offered. Undo a wrong turn, reset
          the maze, or use a hint to highlight the solution route. Points
          reward fast solves and efficient routes, and the daily challenge
          gives every player the same seeded maze.
        </p>
        <p>
          In Ball Roll, rotate track tiles until a continuous path connects the
          source at the top to the goal at the bottom so the ball rolls through
          the board. Boards grow from 4×4 Easy to 10×10 Expert with Starter and
          Game Master modes, and each board is generated as a perfect maze with a
          single valid route. Points reward fast solves and efficient
          rotations, and the daily challenge gives everyone the same seeded
          board.
        </p>
        <p>
          In Light Connect, a power source sits at the center of the board
          surrounded by wire tiles and a handful of light bulbs. Tap a tile to
          rotate it a quarter-turn at a time until every bulb glows — the same
          satisfying Netwalk-style wiring puzzle, but with several circuits
          branching out from the center. Boards run from a tidy 4×4 Easy with
          2 bulbs to a tricky 7×7 Expert with 5, and Starter and Game Master modes
          control which sizes are offered. Points reward fast solves and
          efficient rotations.
        </p>
        <p>
          In Aptitude, each round mixes classic exam-style questions —
          mental math, word problems, analogies, number series,
          coding-decoding, and logic puzzles — the same mental toolkit used
          in competitive exams and job placements. Four levels run from
          friendly kids&apos; puzzles up to challenging Game Master problems, with
          Starter and Game Master modes controlling which are offered. Points reward
          accuracy, speed, and clean rounds.
        </p>
        <p>
          In Box Push, you play a warehouse keeper pushing crates onto target
          markers — a Sokoban-style puzzle where you can only push, never
          pull, so every move has to be planned. Four levels run from a roomy
          8×8 Easy floor up to a cramped 11×11 Expert warehouse, with Starter
          and Game Master modes controlling which are offered. Points reward fast
          solves and efficient move counts.
        </p>
        <p>
          In Liquid Tube, colored liquid fills a row of test tubes — pour
          between tubes to gather each color into a single tube until the
          board is sorted. You can only pour onto a matching color or an
          empty tube, so planning the pour order is everything. Four levels
          run from a friendly 5-tube Easy sort up to a tricky 8-tube Expert
          puzzle, with Starter and Game Master modes controlling which are offered.
          Points reward fast solves and efficient pour counts.
        </p>
        <p>
          In Color Loops, pairs of colored dots sit on a grid — drag a path
          from each dot to its twin without crossings, and cover every cell
          to win. It is the Flow Free / Numberlink classic: easy looks
          trivial until the last lonely cell strands your whole board. Four
          levels run from a gentle 5×5 three-pair board up to a dense 8×8
          six-color expert grid, with Starter and Game Master modes controlling
          which are offered. Points reward fast solves and efficient
          stroke counts.
        </p>
        <p>
          In Ring Sort, colored rings are stacked on vertical pegs — slide
          the top ring of one peg onto another, but only onto a matching
          color or an empty peg, until every peg holds a single color. It is
          the classic ring-sort puzzle: one careless move can bury a color
          under another, and the spare empty pegs are your only escape.
          Four levels run from a gentle 3-color five-peg board up to a
          brain-melting 6-color eight-peg expert layout, with Starter and
          Game Master modes controlling which are offered. Points reward fast
          solves and efficient move counts.
        </p>
                {BOLT_SORT_VISIBLE && (
<p>
          In Bolt Sort, colored bolts and nuts are stacked on workshop pegs —
          slide the top fastener of one peg onto another, but only onto a
          matching color or an empty peg, until every peg holds a single
          color. It is the same peg-sort family as Ring Sort with a hardware
          twist: bolts and nuts alternate up each stack, so every lift has to
          be planned around what is threaded on top. Four levels run from a
          gentle 3-color five-peg board up to a brain-melting 6-color
          eight-peg expert layout, with Starter and Game Master modes controlling
          which are offered. Points reward fast solves and efficient move
          counts.
        </p>
        )}
        <p>
          In Traffic Jam, a city map mixes black roads with green blocks —
          every car wears an arrow and can only slide the way it points,
          never backwards. When the lane ahead is clear a single tap sends
          the car off the map; otherwise it slides forward into empty
          cells. Clear every vehicle to win. The trick is the order: move
          the right blocker first and the whole line of traffic unjams.
          Four levels run from a gentle 6×6 map with 8 cars up to a
          brain-melting 10×10 map with 16, with Starter and Game Master modes
          controlling which are offered. Points reward fast clears and
          efficient move counts.
        </p>
        <p>
          In Parking Lot, your car waits on the middle row of a 6×6 lot and
          can only leave through the exit on the right edge. Buses, trucks,
          trailers, and other cars are locked to their lanes — horizontal
          vehicles slide left and right, vertical vehicles slide up and down —
          and each one stays in the way until you move it. Slide the blockers
          aside to open a clear lane and drive your car out. Four levels run
          from 9 vehicles on Easy up to 13 on Expert, all on the same 6×6
          lot with Starter and Game Master modes controlling which are offered. Pick
          your target car emoji on the home screen, and every layout is
          guaranteed solvable. Points reward fast exits and efficient moves.
        </p>
        <p>
          In Animal Escape, a pen holds a crowd of one-way animals — each
          creature wears an arrow showing the only direction it can slide.
          Animals only move toward their arrow, and the moment the lane ahead
          is clear a single tap sends them out of the pen — no need to reach
          the edge first. Clear every animal to win. The trick is the order:
          move the right blocker first and the whole pen empties. Four levels
          run from a gentle 5×5 pen with 8 animals up to a brain-melting 7×7
          pen with 20, with Starter and Game Master modes controlling which are
          offered. Points reward fast escapes and efficient move counts.
        </p>
        <p>
          In Odd Images, each grid repeats one picture theme and hides a single
          tile that does not belong. Easy uses a clearly different image,
          Medium recolors the odd tile, and Hard/Expert add subtler changes like
          flips, rotations, or missing features. Choose from Easy (3×3, 5
          questions) to Expert (6×6, 12 questions); points reward correct
          answers and fast completion.
        </p>
        <p>
          In Memory Order, images flash one by one in a fixed order for a few
          seconds — then you tap them back in the exact same sequence. Sequences
          grow from 4 images on Easy to 8 on Expert while the view time shrinks,
          and Starter and Game Master modes control which levels are offered. Points
          reward sequences recalled correctly and fast, clean finishes.
        </p>
        <p>
          In Mahjong Solitaire, a pyramid of face tiles is stacked in layers —
          a tile can be picked only when nothing sits on top of it and at
          least one side is open. Match two identical free tiles to
          remove them and clear the board. Layouts grow from a 52-tile
          two-layer Easy board (Starter) to a dense four-layer Expert pyramid
          (Game Master), and points reward fast, efficient clears.
        </p>
        <p>
          The Science, Maths, and GK quizzes are timed multiple-choice games
          with four levels — Easy asks 5 questions, Expert asks 12 — covering
          planets and elements, numbers and shapes, and world facts. Each has
          its own daily challenge, leaderboard, achievements, and friend
          duels.
        </p>
      </div>

      <div className="space-y-3 bg-card rounded-2xl border border-border px-5 py-4">
        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
          <Hash className="w-4 h-4 text-primary" /> Sudoku
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SUDOKU_FEATURES.map(({ icon: Icon, label, desc }) => (
            <Card key={label} className="border-border/60">
              <CardContent className="pt-4 pb-4 flex gap-3 items-start">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div className="space-y-3 bg-card rounded-2xl border border-border px-5 py-4">
        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
          <Puzzle className="w-4 h-4 text-primary" /> Jigsaw
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {JIGSAW_FEATURES.map(({ icon: Icon, label, desc }) => (
            <Card key={label} className="border-border/60">
              <CardContent className="pt-4 pb-4 flex gap-3 items-start">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div className="space-y-3 bg-card rounded-2xl border border-border px-5 py-4">
        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
          <Brain className="w-4 h-4 text-primary" /> Memory Match
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {MEMORY_FEATURES.map(({ icon: Icon, label, desc }) => (
            <Card key={label} className="border-border/60">
              <CardContent className="pt-4 pb-4 flex gap-3 items-start">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div className="space-y-3 bg-card rounded-2xl border border-border px-5 py-4">
        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
          <Search className="w-4 h-4 text-primary" /> Word Search
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {WORD_SEARCH_FEATURES.map(({ icon: Icon, label, desc }) => (
            <Card key={label} className="border-border/60">
              <CardContent className="pt-4 pb-4 flex gap-3 items-start">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div className="space-y-3 bg-card rounded-2xl border border-border px-5 py-4">
        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
          <Bomb className="w-4 h-4 text-primary" /> Minesweeper
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {MINESWEEPER_FEATURES.map(({ icon: Icon, label, desc }) => (
            <Card key={label} className="border-border/60">
              <CardContent className="pt-4 pb-4 flex gap-3 items-start">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div className="space-y-3 bg-card rounded-2xl border border-border px-5 py-4">
        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
          <Grid2x2 className="w-4 h-4 text-primary" /> Slide Puzzle
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SLIDE_PUZZLE_FEATURES.map(({ icon: Icon, label, desc }) => (
            <Card key={label} className="border-border/60">
              <CardContent className="pt-4 pb-4 flex gap-3 items-start">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div className="space-y-3 bg-card rounded-2xl border border-border px-5 py-4">
        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
          <Grid3x3 className="w-4 h-4 text-primary" /> 2048
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {GAME_2048_FEATURES.map(({ icon: Icon, label, desc }) => (
            <Card key={label} className="border-border/60">
              <CardContent className="pt-4 pb-4 flex gap-3 items-start">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div className="space-y-3 bg-card rounded-2xl border border-border px-5 py-4">
        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
          <LetterText className="w-4 h-4 text-primary" /> Jumble Words
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {JUMBLE_FEATURES.map(({ icon: Icon, label, desc }) => (
            <Card key={label} className="border-border/60">
              <CardContent className="pt-4 pb-4 flex gap-3 items-start">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div className="space-y-3 bg-card rounded-2xl border border-border px-5 py-4">
        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
          <Snake className="w-4 h-4 text-primary" /> Snake
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SNAKE_FEATURES.map(({ icon: Icon, label, desc }) => (
            <Card key={label} className="border-border/60">
              <CardContent className="pt-4 pb-4 flex gap-3 items-start">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div className="space-y-3 bg-card rounded-2xl border border-border px-5 py-4">
        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
          <PipeConnect className="w-4 h-4 text-primary" /> Pipe Connect
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {PIPE_CONNECT_FEATURES.map(({ icon: Icon, label, desc }) => (
            <Card key={label} className="border-border/60">
              <CardContent className="pt-4 pb-4 flex gap-3 items-start">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div className="space-y-3 bg-card rounded-2xl border border-border px-5 py-4">
        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
          <RouteIcon className="w-4 h-4 text-primary" /> Maze
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {MAZE_FEATURES.map(({ icon: Icon, label, desc }) => (
            <Card key={label} className="border-border/60">
              <CardContent className="pt-4 pb-4 flex gap-3 items-start">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div className="space-y-3 bg-card rounded-2xl border border-border px-5 py-4">
        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
          <BallRoll className="w-4 h-4 text-primary" /> Ball Roll
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {BALL_ROLL_FEATURES.map(({ icon: Icon, label, desc }) => (
            <Card key={label} className="border-border/60">
              <CardContent className="pt-4 pb-4 flex gap-3 items-start">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div className="space-y-3 bg-card rounded-2xl border border-border px-5 py-4">
        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
          <MathsOperator className="w-4 h-4 text-primary" /> Maths Operator
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {MATHS_OPERATOR_FEATURES.map(({ icon: Icon, label, desc }) => (
            <Card key={label} className="border-border/60">
              <CardContent className="pt-4 pb-4 flex gap-3 items-start">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div className="space-y-3 bg-card rounded-2xl border border-border px-5 py-4">
        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
          <LightConnect className="w-4 h-4 text-primary" /> Light Connect
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {LIGHT_CONNECT_FEATURES.map(({ icon: Icon, label, desc }) => (
            <Card key={label} className="border-border/60">
              <CardContent className="pt-4 pb-4 flex gap-3 items-start">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div className="space-y-3 bg-card rounded-2xl border border-border px-5 py-4">
        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
          <Aptitude className="w-4 h-4 text-primary" /> Aptitude
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {APTITUDE_FEATURES.map(({ icon: Icon, label, desc }) => (
            <Card key={label} className="border-border/60">
              <CardContent className="pt-4 pb-4 flex gap-3 items-start">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div className="space-y-3 bg-card rounded-2xl border border-border px-5 py-4">
        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
          <BoxPush className="w-4 h-4 text-primary" /> Box Push
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {BOX_PUSH_FEATURES.map(({ icon: Icon, label, desc }) => (
            <Card key={label} className="border-border/60">
              <CardContent className="pt-4 pb-4 flex gap-3 items-start">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div className="space-y-3 bg-card rounded-2xl border border-border px-5 py-4">
        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
          <LiquidTube className="w-4 h-4 text-primary" /> Liquid Tube
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {LIQUID_TUBE_FEATURES.map(({ icon: Icon, label, desc }) => (
            <Card key={label} className="border-border/60">
              <CardContent className="pt-4 pb-4 flex gap-3 items-start">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div className="space-y-3 bg-card rounded-2xl border border-border px-5 py-4">
        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
          <BallSort className="w-4 h-4 text-primary" /> Ball Sort
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {BALL_SORT_FEATURES.map(({ icon: Icon, label, desc }) => (
            <Card key={label} className="border-border/60">
              <CardContent className="pt-4 pb-4 flex gap-3 items-start">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div className="space-y-3 bg-card rounded-2xl border border-border px-5 py-4">
        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
          <NumberSums className="w-4 h-4 text-primary" /> Number Sums
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {NUMBER_SUMS_FEATURES.map(({ icon: Icon, label, desc }) => (
            <Card key={label} className="border-border/60">
              <CardContent className="pt-4 pb-4 flex gap-3 items-start">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div className="space-y-3 bg-card rounded-2xl border border-border px-5 py-4">
        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
          <Nonogram className="w-4 h-4 text-primary" /> Nonogram
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {NONOGRAM_FEATURES.map(({ icon: Icon, label, desc }) => (
            <Card key={label} className="border-border/60">
              <CardContent className="pt-4 pb-4 flex gap-3 items-start">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div className="space-y-3 bg-card rounded-2xl border border-border px-5 py-4">
        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
          <FindNumber className="w-4 h-4 text-primary" /> Find the Number
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {FIND_NUMBER_FEATURES.map(({ icon: Icon, label, desc }) => (
            <Card key={label} className="border-border/60">
              <CardContent className="pt-4 pb-4 flex gap-3 items-start">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div className="space-y-3 bg-card rounded-2xl border border-border px-5 py-4">
        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
          <Solitaire className="w-4 h-4 text-primary" /> Solitaire
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SOLITAIRE_FEATURES.map(({ icon: Icon, label, desc }) => (
            <Card key={label} className="border-border/60">
              <CardContent className="pt-4 pb-4 flex gap-3 items-start">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div className="space-y-3 bg-card rounded-2xl border border-border px-5 py-4">
        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
          <Spider className="w-4 h-4 text-primary" /> Spider Solitaire
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SPIDER_FEATURES.map(({ icon: Icon, label, desc }) => (
            <Card key={label} className="border-border/60">
              <CardContent className="pt-4 pb-4 flex gap-3 items-start">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div className="space-y-3 bg-card rounded-2xl border border-border px-5 py-4">
        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
          <Freecell className="w-4 h-4 text-primary" /> FreeCell Solitaire
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {FREECELL_FEATURES.map(({ icon: Icon, label, desc }) => (
            <Card key={label} className="border-border/60">
              <CardContent className="pt-4 pb-4 flex gap-3 items-start">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

            <div className="space-y-3 bg-card rounded-2xl border border-border px-5 py-4">
        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
          <Pyramid className="w-4 h-4 text-primary" /> Pyramid Solitaire
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {PYRAMID_FEATURES.map(({ icon: Icon, label, desc }) => (
            <Card key={label} className="border-border/60">
              <CardContent className="pt-4 pb-4 flex gap-3 items-start">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

            <div className="space-y-3 bg-card rounded-2xl border border-border px-5 py-4">
        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
          <Tripeaks className="w-4 h-4 text-primary" /> Tripeaks Solitaire
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {TRIPEAKS_FEATURES.map(({ icon: Icon, label, desc }) => (
            <Card key={label} className="border-border/60">
              <CardContent className="pt-4 pb-4 flex gap-3 items-start">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

<div className="space-y-3 bg-card rounded-2xl border border-border px-5 py-4">
        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
          <Crescent className="w-4 h-4 text-primary" /> Crescent Solitaire
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {CRESCENT_FEATURES.map(({ icon: Icon, label, desc }) => (
            <Card key={label} className="border-border/60">
              <CardContent className="pt-4 pb-4 flex gap-3 items-start">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

<div className="space-y-3 bg-card rounded-2xl border border-border px-5 py-4">
        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
          <ColorLoops className="w-4 h-4 text-primary" /> Color Loops
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {COLOR_LOOPS_FEATURES.map(({ icon: Icon, label, desc }) => (
            <Card key={label} className="border-border/60">
              <CardContent className="pt-4 pb-4 flex gap-3 items-start">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="font-semibold text-sm">{label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

<div className="space-y-3 bg-card rounded-2xl border border-border px-5 py-4">
        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
          <ColorFill className="w-4 h-4 text-primary" /> Color Fill
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {COLOR_FILL_FEATURES.map(({ icon: Icon, label, desc }) => (
            <Card key={label} className="border-border/60">
              <CardContent className="pt-4 pb-4 flex gap-3 items-start">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div className="space-y-3 bg-card rounded-2xl border border-border px-5 py-4">
        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
          <ColorBalls className="w-4 h-4 text-primary" /> Color Balls
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {COLOR_BALLS_FEATURES.map(({ icon: Icon, label, desc }) => (
            <Card key={label} className="border-border/60">
              <CardContent className="pt-4 pb-4 flex gap-3 items-start">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div className="space-y-3 bg-card rounded-2xl border border-border px-5 py-4">
        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
          <Tens className="w-4 h-4 text-primary" /> Tens
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {TENS_FEATURES.map(({ icon: Icon, label, desc }) => (
            <Card key={label} className="border-border/60">
              <CardContent className="pt-4 pb-4 flex gap-3 items-start">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div className="space-y-3 bg-card rounded-2xl border border-border px-5 py-4">
        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
          <Crossword className="w-4 h-4 text-primary" /> Crossword
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {CROSSWORD_FEATURES.map(({ icon: Icon, label, desc }) => (
            <Card key={label} className="border-border/60">
              <CardContent className="pt-4 pb-4 flex gap-3 items-start">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div className="space-y-3 bg-card rounded-2xl border border-border px-5 py-4">
        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
          <NumberSearch className="w-4 h-4 text-primary" /> Number Search
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {NUMBER_SEARCH_FEATURES.map(({ icon: Icon, label, desc }) => (
            <Card key={label} className="border-border/60">
              <CardContent className="pt-4 pb-4 flex gap-3 items-start">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div className="space-y-3 bg-card rounded-2xl border border-border px-5 py-4">
        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
          <Mastermind className="w-4 h-4 text-primary" /> Mastermind
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {MASTERMIND_FEATURES.map(({ icon: Icon, label, desc }) => (
            <Card key={label} className="border-border/60">
              <CardContent className="pt-4 pb-4 flex gap-3 items-start">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div className="space-y-3 bg-card rounded-2xl border border-border px-5 py-4">
        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
          <TypingRush className="w-4 h-4 text-primary" /> Typing Rush
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {TYPING_RUSH_FEATURES.map(({ icon: Icon, label, desc }) => (
            <Card key={label} className="border-border/60">
              <CardContent className="pt-4 pb-4 flex gap-3 items-start">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div className="space-y-3 bg-card rounded-2xl border border-border px-5 py-4">
        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
          <NumberPath className="w-4 h-4 text-primary" /> Number Path
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {NUMBER_PATH_FEATURES.map(({ icon: Icon, label, desc }) => (
            <Card key={label} className="border-border/60">
              <CardContent className="pt-4 pb-4 flex gap-3 items-start">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div className="space-y-3 bg-card rounded-2xl border border-border px-5 py-4">
        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
          <ColorConnect className="w-4 h-4 text-primary" /> Color Connect
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {COLOR_CONNECT_FEATURES.map(({ icon: Icon, label, desc }) => (
            <Card key={label} className="border-border/60">
              <CardContent className="pt-4 pb-4 flex gap-3 items-start">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div className="space-y-3 bg-card rounded-2xl border border-border px-5 py-4">
        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
          <Shikaku className="w-4 h-4 text-primary" /> Shikaku
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SHIKAKU_FEATURES.map(({ icon: Icon, label, desc }) => (
            <Card key={label} className="border-border/60">
              <CardContent className="pt-4 pb-4 flex gap-3 items-start">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div className="space-y-3 bg-card rounded-2xl border border-border px-5 py-4">
        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
          <RingSort className="w-4 h-4 text-primary" /> Ring Sort
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {RING_SORT_FEATURES.map(({ icon: Icon, label, desc }) => (
            <Card key={label} className="border-border/60">
              <CardContent className="pt-4 pb-4 flex gap-3 items-start">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

            {BOLT_SORT_VISIBLE && (
<div className="space-y-3 bg-card rounded-2xl border border-border px-5 py-4">
        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
          <BoltSort className="w-4 h-4 text-primary" /> Bolt Sort
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {BOLT_SORT_FEATURES.map(({ icon: Icon, label, desc }) => (
            <Card key={label} className="border-border/60">
              <CardContent className="pt-4 pb-4 flex gap-3 items-start">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

            )}

<div className="space-y-3 bg-card rounded-2xl border border-border px-5 py-4">
        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
          <TrafficJam className="w-4 h-4 text-primary" /> Traffic Jam
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {TRAFFIC_JAM_FEATURES.map(({ icon: Icon, label, desc }) => (
            <Card key={label} className="border-border/60">
              <CardContent className="pt-4 pb-4 flex gap-3 items-start">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

<div className="space-y-3 bg-card rounded-2xl border border-border px-5 py-4">
        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
          <ParkingLot className="w-4 h-4 text-primary" /> Parking Lot
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {PARKING_LOT_FEATURES.map(({ icon: Icon, label, desc }) => (
            <Card key={label} className="border-border/60">
              <CardContent className="pt-4 pb-4 flex gap-3 items-start">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

<div className="space-y-3 bg-card rounded-2xl border border-border px-5 py-4">
        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
          <AnimalEscape className="w-4 h-4 text-primary" /> Animal Escape
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ANIMAL_ESCAPE_FEATURES.map(({ icon: Icon, label, desc }) => (
            <Card key={label} className="border-border/60">
              <CardContent className="pt-4 pb-4 flex gap-3 items-start">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

<div className="space-y-3 bg-card rounded-2xl border border-border px-5 py-4">
        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
          <Images className="w-4 h-4 text-primary" /> Odd Images
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ODD_IMAGE_FEATURES.map(({ icon: Icon, label, desc }) => (
            <Card key={label} className="border-border/60">
              <CardContent className="pt-4 pb-4 flex gap-3 items-start">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div className="space-y-3 bg-card rounded-2xl border border-border px-5 py-4">
        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
          <ListOrdered className="w-4 h-4 text-primary" /> Memory Order
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {MEMORY_ORDER_FEATURES.map(({ icon: Icon, label, desc }) => (
            <Card key={label} className="border-border/60">
              <CardContent className="pt-4 pb-4 flex gap-3 items-start">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div className="space-y-3 bg-card rounded-2xl border border-border px-5 py-4">
        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
          <Layers className="w-4 h-4 text-primary" /> Mahjong Solitaire
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {MAHJONG_FEATURES.map(({ icon: Icon, label, desc }) => (
            <Card key={label} className="border-border/60">
              <CardContent className="pt-4 pb-4 flex gap-3 items-start">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div className="space-y-3 bg-card rounded-2xl border border-border px-5 py-4">
        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
          <FlaskConical className="w-4 h-4 text-primary" /> Science, Maths &amp; GK Quizzes
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {QUIZ_FEATURES.map(({ icon: Icon, label, desc }) => (
            <Card key={label} className="border-border/60">
              <CardContent className="pt-4 pb-4 flex gap-3 items-start">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div className="space-y-3 bg-card rounded-2xl border border-border px-5 py-4">
        <h2 className="text-base font-semibold text-foreground">Across all games</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SHARED_FEATURES.map(({ icon: Icon, label, desc }) => (
            <Card key={label} className="border-border/60">
              <CardContent className="pt-4 pb-4 flex gap-3 items-start">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <section className="space-y-3 text-sm text-muted-foreground leading-relaxed bg-card rounded-2xl border border-border px-5 py-4">
        <h2 className="text-base font-semibold text-foreground">Play first; create an account only if you want synced progress</h2>
        <p>
          Guest play lets you start a puzzle without signing in. Google sign-in
          is optional and connects your profile so statistics, achievements,
          streaks, and saved progress can follow you across devices. A profile
          is not needed to learn the rules or try a board.
        </p>
        <p>
          The Privacy Policy explains the information used for accounts and
          game progress. If you later want to remove an account, the account
          deletion page describes the available steps.
        </p>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          <a className="font-medium text-foreground underline underline-offset-2" href="/privacy/">
            Privacy Policy
          </a>
          <a className="font-medium text-foreground underline underline-offset-2" href="/account-deletion/">
            Account deletion
          </a>
        </div>
      </section>

      <section className="space-y-3 text-sm text-muted-foreground leading-relaxed bg-card rounded-2xl border border-border px-5 py-4">
        <h2 className="text-base font-semibold text-foreground">Daily practice and comparisons</h2>
        <p>
          The daily Sudoku challenge gives players the same 9×9 medium puzzle
          for that day, so completion time and mistakes can be compared on the
          same board. Every other game has a shared daily challenge too —
          Memory Match offers daily and weekly challenges, Jigsaw and Word
          Search share a daily puzzle plus friend challenges, Mastermind posts
          a shared daily secret code, Typing Rush shares the same prompts each
          day, Minesweeper,
          Slide Puzzle, 2048, Jumble Words, Snake, Maze, Pipe Connect, Ball Roll, Maths Operator, Light Connect, Aptitude, Box Push, Liquid Tube, Ball Sort, Number Sums, Nonogram, Find the Number, Solitaire, Spider Solitaire, FreeCell Solitaire, Pyramid Solitaire, Tripeaks Solitaire, Crescent Solitaire, Color Loops, Color Fill, Color Balls, Tens, Crossword, Number Search, Number Path, Color Connect, Mastermind, Typing Rush, Shikaku, Ring Sort, Traffic Jam, Parking Lot, Animal Escape, Odd Images, Memory Order, and Mahjong Solitaire each have a daily
          board, grid, or word set, and the Science, Maths &amp; GK quizzes
          each post a shared daily quiz. Weekly,
          monthly, and all-time
          leaderboards show recorded game results for players who choose to
          take part.
        </p>
        <p>
          These features are optional. You can use the game pages for a quiet
          solo session, read the puzzle guides for step-by-step strategies, or
          visit the leaderboards to compare results.
        </p>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          <a className="font-medium text-foreground underline underline-offset-2" href="/guides/">
            Puzzle guides
          </a>
          <a className="font-medium text-foreground underline underline-offset-2" href="/leaderboard/">
            Leaderboards
          </a>
        </div>
      </section>

      <div className="text-sm text-muted-foreground bg-card rounded-2xl border border-border px-5 py-4">
        <h2 className="text-base font-semibold text-foreground mb-1">Get in touch</h2>
        <p>
          Feedback, bug reports, or just want to say hi?{" "}
          <a className="text-foreground font-medium underline underline-offset-2" href="mailto:help@playbraingames.online">help@playbraingames.online</a>
          {" "}or use the{" "}
          <a className="text-foreground font-medium underline underline-offset-2" href="/contact/">contact page</a>.
        </p>
      </div>
    </div>
  );
}
