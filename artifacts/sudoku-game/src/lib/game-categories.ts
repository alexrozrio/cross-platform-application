export type GameCategory = "number" | "word" | "memory" | "tiles" | "sliding" | "connect" | "sorting" | "cards" | "arcade" | "quiz";

export const GAME_CATEGORY_ORDER: GameCategory[] = ["number", "word", "memory", "tiles", "sliding", "connect", "sorting", "cards", "arcade", "quiz"];

export const GAME_CATEGORY_LABELS: Record<GameCategory, string> = {
  number: "Number Games",
  word: "Word Games",
  memory: "Memory & Focus",
  tiles: "Tile Classics",
  sliding: "Sliding Puzzles",
  connect: "Connect & Flow",
  sorting: "Sort & Stack",
  cards: "Card Games",
  arcade: "Arcade Classics",
  quiz: "Quiz & Aptitude",
};

const GAME_CATEGORY_MEMBERS: Record<GameCategory, readonly string[]> = {
  number: ["sudoku", "game-2048", "maths-operator", "number-sums", "nonogram", "find-number", "tens", "number-search", "mastermind"],
  word: ["word-search", "jumble", "crossword", "typing-rush"],
  memory: ["memory", "memory-order", "odd-images"],
  tiles: ["jigsaw", "mahjong"],
  sliding: ["slide-puzzle", "traffic-jam", "parking-lot", "animal-escape"],
  connect: ["pipe-connect", "light-connect", "ball-roll", "color-loops", "color-connect", "color-fill", "color-balls", "shikaku", "number-path"],
  sorting: ["box-push", "liquid-tube", "ball-sort", "ring-sort", "bolt-sort"],
  cards: ["solitaire", "spider", "freecell", "pyramid", "tripeaks", "crescent"],
  arcade: ["minesweeper", "snake", "maze", "rubiks"],
  quiz: ["aptitude", "science-quiz", "maths-quiz", "gk-quiz"],
};

const GAME_TO_CATEGORY = new Map<string, GameCategory>(
  (Object.entries(GAME_CATEGORY_MEMBERS) as [GameCategory, readonly string[]][]).flatMap(
    ([category, ids]) => ids.map((id) => [id, category] as const),
  ),
);

export function gameCategoryFor(id: string): GameCategory | undefined {
  return GAME_TO_CATEGORY.get(id);
}

export function categoryRank(id: string): number {
  const category = gameCategoryFor(id);
  return category ? GAME_CATEGORY_ORDER.indexOf(category) : GAME_CATEGORY_ORDER.length;
}

export function groupGamesByCategory<T extends { id: string }>(games: readonly T[]): { category: GameCategory; games: T[] }[] {
  return GAME_CATEGORY_ORDER
    .map((category) => ({ category, games: games.filter((game) => gameCategoryFor(game.id) === category) }))
    .filter((group) => group.games.length > 0);
}
