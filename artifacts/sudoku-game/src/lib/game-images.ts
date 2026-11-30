/**
 * Game cover-art images (WebP) shared across the app.
 * Keys are game IDs — same keys as GAME_ICONS in ./game-icons.
 * Use for larger "cover art" spots (cards, headers, heroes);
 * keep Lucide icons for small functional UI.
 */
export const GAME_IMAGES: Record<string, string> = {
  sudoku: "/images/sudoku.webp",
  memory: "/images/memory_match.webp",
  jigsaw: "/images/jigsaw_puzzle.webp",
  "word-search": "/images/word_search.webp",
  minesweeper: "/images/minesweeper.webp",
  "slide-puzzle": "/images/slide_puzzle.webp",
  "game-2048": "/images/2048.webp",
  jumble: "/images/jumble_words.webp",
  snake: "/images/snake.webp",
  "odd-images": "/images/odd_images.webp",
  "memory-order": "/images/memory_order.webp",
  mahjong: "/images/mahjong_solitaire.webp",
  "science-quiz": "/images/science_quiz.webp",
  "maths-quiz": "/images/maths_quiz.webp",
  "gk-quiz": "/images/gk_quiz.webp",
};

export function gameImage(id: string | null | undefined): string | undefined {
  return id ? GAME_IMAGES[id] : undefined;
}

/** width/height of each illustration — used to size tiles without cropping. */
export const GAME_IMAGE_ASPECT: Record<string, number> = {
  sudoku: 329 / 337,
  memory: 288 / 339,
  jigsaw: 289 / 337,
  "word-search": 307 / 339,
  minesweeper: 301 / 338,
  "slide-puzzle": 328 / 333,
  "game-2048": 284 / 330,
  jumble: 286 / 327,
  snake: 300 / 336,
  "odd-images": 303 / 333,
  "memory-order": 330 / 331,
  mahjong: 282 / 326,
  "science-quiz": 298 / 331,
  "maths-quiz": 301 / 333,
  "gk-quiz": 289 / 332,
};
