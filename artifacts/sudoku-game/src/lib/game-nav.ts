import {
  GAME_CATEGORY_LABELS,
  GAME_CATEGORY_ORDER,
  gameCategoryFor,
  type GameCategory,
} from "@/lib/game-categories";
import { BOLT_SORT_VISIBLE } from "@/lib/bolt-sort";
import { RUBIKS_VISIBLE } from "@/lib/rubiks";

export interface GameNavItem {
  id: string;
  name: string;
  href: string;
}

// Lightweight catalog for navigation surfaces (left rail, etc.). Keep in
// sync with PORTAL_GAMES in pages/portal.tsx — ids must match
// GAME_CATEGORY_MEMBERS in lib/game-categories.ts.
export const GAME_NAV_ITEMS: GameNavItem[] = [
  { id: "sudoku", name: "Sudoku", href: "/sudoku" },
  { id: "memory", name: "Memory Match", href: "/memory/" },
  { id: "jigsaw", name: "Jigsaw Puzzle", href: "/jigsaw" },
  { id: "word-search", name: "Word Search", href: "/word-search" },
  { id: "minesweeper", name: "Minesweeper", href: "/minesweeper" },
  { id: "slide-puzzle", name: "Slide Puzzle", href: "/slide-puzzle" },
  { id: "game-2048", name: "2048", href: "/game-2048" },
  { id: "jumble", name: "Jumble Words", href: "/jumble" },
  { id: "snake", name: "Snake", href: "/snake" },
  { id: "maze", name: "Maze", href: "/maze" },
  { id: "pipe-connect", name: "Pipe Connect", href: "/pipe-connect" },
  { id: "maths-operator", name: "Maths Operator", href: "/maths-operator" },
  { id: "number-sums", name: "Number Sums", href: "/number-sums" },
  { id: "nonogram", name: "Nonogram", href: "/nonogram" },
  { id: "find-number", name: "Find the Number", href: "/find-number" },
  { id: "solitaire", name: "Solitaire", href: "/solitaire" },
  { id: "spider", name: "Spider Solitaire", href: "/spider" },
  { id: "freecell", name: "FreeCell Solitaire", href: "/freecell" },
  { id: "pyramid", name: "Pyramid Solitaire", href: "/pyramid" },
  { id: "tripeaks", name: "Tripeaks Solitaire", href: "/tripeaks" },
  { id: "crescent", name: "Crescent Solitaire", href: "/crescent" },
  { id: "light-connect", name: "Light Connect", href: "/light-connect" },
  { id: "ball-roll", name: "Ball Roll", href: "/ball-roll" },
  { id: "aptitude", name: "Aptitude", href: "/aptitude" },
  { id: "box-push", name: "Box Push", href: "/box-push" },
  { id: "liquid-tube", name: "Liquid Tube", href: "/liquid-tube" },
  { id: "ball-sort", name: "Ball Sort", href: "/ball-sort" },
  { id: "color-loops", name: "Color Loops", href: "/color-loops" },
  { id: "color-fill", name: "Color Fill", href: "/color-fill" },
  { id: "color-balls", name: "Color Balls", href: "/color-balls" },
  { id: "tens", name: "Tens", href: "/tens" },
  { id: "shikaku", name: "Shikaku", href: "/shikaku" },
  { id: "crossword", name: "Crossword", href: "/crossword" },
  { id: "number-search", name: "Number Search", href: "/number-search" },
  { id: "number-path", name: "Number Path", href: "/number-path" },
  { id: "color-connect", name: "Color Connect", href: "/color-connect" },
  { id: "mastermind", name: "Mastermind", href: "/mastermind" },
  { id: "typing-rush", name: "Typing Rush", href: "/typing-rush" },
  { id: "ring-sort", name: "Ring Sort", href: "/ring-sort" },
  { id: "bolt-sort", name: "Bolt Sort", href: "/bolt-sort" },
  { id: "traffic-jam", name: "Traffic Jam", href: "/traffic-jam" },
  { id: "parking-lot", name: "Parking Lot", href: "/parking-lot" },
  { id: "animal-escape", name: "Animal Escape", href: "/animal-escape" },
  { id: "odd-images", name: "Odd Images", href: "/odd-images" },
  { id: "memory-order", name: "Memory Order", href: "/memory-order" },
  { id: "mahjong", name: "Mahjong Solitaire", href: "/mahjong" },
  { id: "rubiks", name: "Rubik's Cube", href: "/rubiks" },
  { id: "science-quiz", name: "Science Quiz", href: "/quiz/science" },
  { id: "maths-quiz", name: "Maths Quiz", href: "/quiz/maths" },
  { id: "gk-quiz", name: "GK Quiz", href: "/quiz/gk" },
];

export interface GameNavGroup {
  category: GameCategory;
  label: string;
  games: GameNavItem[];
}

export function gameNavGroups(): GameNavGroup[] {
  return GAME_CATEGORY_ORDER
    .map((category) => ({
      category,
      label: GAME_CATEGORY_LABELS[category],
      games: GAME_NAV_ITEMS.filter(
        (game) =>
          gameCategoryFor(game.id) === category &&
          (RUBIKS_VISIBLE || game.id !== "rubiks") &&
          (BOLT_SORT_VISIBLE || game.id !== "bolt-sort"),
      ),
    }))
    .filter((group) => group.games.length > 0);
}

export function isGameNavActive(href: string, location: string): boolean {
  const base = href.replace(/\/+$/, "");
  return (
    location === base ||
    location.startsWith(`${base}/`) ||
    location.startsWith(`${base}?`)
  );
}
