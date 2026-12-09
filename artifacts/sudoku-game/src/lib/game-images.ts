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
  "pipe-connect": "/images/pipe_connect.webp",
  "maths-operator": "/images/maths_operator.webp",
  "light-connect": "/images/light_connect.webp",
  aptitude: "/images/aptitude.webp",
  "box-push": "/images/box_push.webp",
  "liquid-tube": "/images/liquid_tube.webp",
  "color-loops": "/images/color_loops.webp",
  "ring-sort": "/images/ring_sort.webp",
  "bolt-sort": "/images/bolt_sort.webp",
  "traffic-jam": "/images/traffic_jam.webp",
  "animal-escape": "/images/animal_escape.webp",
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
  sudoku: 640 / 640,
  memory: 625 / 640,
  jigsaw: 625 / 640,
  "word-search": 622 / 640,
  minesweeper: 634 / 640,
  "slide-puzzle": 640 / 622,
  "game-2048": 624 / 622,
  jumble: 627 / 623,
  snake: 619 / 620,
  "pipe-connect": 640 / 628,
  "maths-operator": 622 / 629,
  "light-connect": 627 / 626,
  aptitude: 622 / 629,
  "box-push": 631 / 629,
  "liquid-tube": 640 / 640,
  "color-loops": 623 / 640,
  "ring-sort": 626 / 640,
  "bolt-sort": 300 / 336,
  "traffic-jam": 620 / 640,
  "animal-escape": 631 / 640,
  "odd-images": 631 / 622,
  "memory-order": 640 / 627,
  mahjong: 621 / 628,
  "science-quiz": 618 / 625,
  "maths-quiz": 632 / 626,
  "gk-quiz": 625 / 625,
};
