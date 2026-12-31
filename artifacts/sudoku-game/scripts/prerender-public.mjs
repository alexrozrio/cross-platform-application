import { mkdir, readFile, writeFile } from "node:fs/promises";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer as createViteServer } from "vite";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const artifactDirectory = path.resolve(scriptDirectory, "..");
const outputDirectory = path.join(artifactDirectory, "dist", "public");
const sourcePath = path.join(outputDirectory, "index.html");
const siteUrl = "https://playbraingames.online";
const siteName = "Play Brain Games . Online";
const openGraphImage = `${siteUrl}/opengraph.jpg`;
const articleEntries = JSON.parse(
  readFileSync(path.join(artifactDirectory, "src", "lib", "articles-data.json"), "utf8"),
);
const gameGuideEntries = Object.assign(
  {},
  ...[1, 2, 3, 4].map((part) =>
    JSON.parse(
      readFileSync(
        path.join(artifactDirectory, "src", "lib", `game-guides-${part}.json`),
        "utf8",
      ),
    ),
  ),
);

const SUDOKU_BOOKMARK_GRIDS = [
  { slug: "baby", size: "3×3", label: "Baby", detail: "a compact 3×3 grid with only a few symbols — a gentle introduction to Sudoku logic" },
  { slug: "mini", size: "4×4", label: "Mini", detail: "a 4×4 grid with sixteen cells and a small symbol set that is easy to scan" },
  { slug: "dual", size: "6×6", label: "Dual", detail: "a 6×6 grid with thirty-six cells and more candidates to track than the small boards" },
  { slug: "classic", size: "9×9", label: "Classic", detail: "the familiar 9×9 grid with eighty-one cells and nine symbols" },
  { slug: "pro", size: "16×16", label: "Pro", detail: "a demanding 16×16 grid with 256 cells and sixteen symbols for experienced players" },
];

const SUDOKU_BOOKMARK_LEVELS = [
  { slug: "easy", label: "Easy", detail: "comes with plenty of starting clues, so you can learn the row, column, and box constraints without much backtracking" },
  { slug: "medium", label: "Medium", detail: "balances starting clues and empty cells, so you will need candidate notes and a repeatable solving loop" },
  { slug: "hard", label: "Hard", detail: "removes more starting clues, so expect longer candidate chains and deeper eliminations" },
  { slug: "expert", label: "Expert", detail: "has the fewest starting clues — plan ahead, keep notes, and be ready to revisit earlier candidates" },
];

const sudokuBookmarkPages = SUDOKU_BOOKMARK_GRIDS.flatMap((grid) =>
  SUDOKU_BOOKMARK_LEVELS.map((level) => ({
    route: `/sudoku/${grid.slug}/${level.slug}`,
    title: `${level.label} ${grid.size} Sudoku Puzzle – Play Free Online | Play Brain Games . Online`,
    description: `Play a free ${level.label.toLowerCase()} ${grid.size} Sudoku puzzle online. ${grid.label} grid: ${grid.detail}. Guest play, pencil notes, and daily challenges included.`,
    heading: `${level.label} ${grid.size} Sudoku`,
    intro: `This ${grid.size} ${level.label.toLowerCase()} Sudoku puzzle uses ${grid.detail} and ${level.detail}. Every symbol must appear once in each row, column, and marked box.`,
    sections: [
      ["How to approach this puzzle", `Start with the groups that have the fewest empty cells. List the missing symbols, then check each empty cell against its row, column, and box. Place a symbol only when one candidate remains, then scan those groups again for the next single.`],
      ["What to expect at ${level.label.toLowerCase()} difficulty", `${level.detail}. Use pencil notes to record candidates and remove them as nearby placements rule them out.`],
      ["Play as a guest or save progress", "You can start this puzzle without an account. Optional Google sign-in connects your results, stats, and streaks to a profile across devices."],
    ],
    links: [
      ["/sudoku", "Choose any Sudoku grid and difficulty"],
      ["/guides", "Read the Sudoku solving guide"],
      ["/daily-challenge", "Solve today's shared Sudoku"],
      ["/leaderboard/sudoku/", "View the Sudoku leaderboard"],
    ],
    schemaType: "WebApplication",
  })),
);

const MEMORY_BOOKMARK_LEVELS = [
  { slug: "beginner", board: "2×4", pairs: 4, detail: "a compact board with only four pairs — a gentle warm-up for learning card positions" },
  { slug: "easy", board: "4×4", pairs: 8, detail: "a 4×4 board with eight pairs that balances recall and speed" },
  { slug: "medium", board: "8×4", pairs: 16, detail: "an 8×4 board with sixteen pairs for players ready to track more card locations" },
  { slug: "hard", board: "8×8", pairs: 32, detail: "a full 8×8 board with thirty-two pairs for the biggest Memory Match challenge" },
];

const memoryBookmarkPages = MEMORY_BOOKMARK_LEVELS.map((level) => ({
  route: `/memory/${level.slug}`,
  title: `Play Memory Match ${level.board} Online Free | ${level.pairs} Pairs`,
  description: `Play a free Memory Match ${level.board} puzzle with ${level.pairs} pairs. Flip two cards at a time, remember positions, and finish with fewer flips.`,
  heading: `Memory Match ${level.board}`,
  intro: `This ${level.board} Memory Match board has ${level.pairs} pairs — ${level.detail}. Every round is shuffled, so the goal is to build a reliable location map as you flip cards.`,
  sections: [
    ["How to play this board", "Cards start face-down. Reveal two cards on each turn: a matching pair stays visible, while a mismatch turns face-down again after a short pause. Clear every pair to finish the round."],
    ["A repeatable recall routine", "Scan the board in a consistent order and remember both the symbol and the position of every revealed card. When you see one card again, use the earlier position to complete the pair instead of guessing."],
    ["Track flips and time", "The game records completion time and total flips. Fewer flips and a faster finish produce a better score, and completed rounds can feed challenges and leaderboards."],
    ["Play as a guest or save progress", "You can start this board without an account. Optional Google sign-in connects your results, stats, and streaks to a profile across devices."],
  ],
  links: [
    ["/memory", "Choose any Memory Match board"],
    ["/memory-challenge", "Try a memory challenge"],
    ["/leaderboard/memory/", "View the Memory Match leaderboard"],
    ["/guides", "Read the Memory Match guide"],
  ],
  schemaType: "WebApplication",
}));

const QUIZ_DAILY_CHALLENGE_SUBJECTS = [
  { slug: "science", name: "Science Quiz", leaderboard: "science-quiz" },
  { slug: "maths", name: "Maths Quiz", leaderboard: "maths-quiz" },
  { slug: "gk", name: "GK Quiz", leaderboard: "gk-quiz" },
];

const quizDailyChallengePages = QUIZ_DAILY_CHALLENGE_SUBJECTS.map((subject) => ({
  route: `/quiz-challenge/${subject.slug}`,
  title: `Daily ${subject.name} Challenge | Play Brain Games . Online`,
  description: `Play today's shared ${subject.name} daily challenge. Everyone gets the same questions and level each day — compare your score on the leaderboard.`,
  heading: `Daily ${subject.name}`,
  intro: `Today's shared ${subject.name} gives every player the same questions and difficulty level, refreshed at 00:00 UTC.`,
  sections: [
    ["One shared quiz each day", `The daily ${subject.name} challenge refreshes at 00:00 UTC so players can compare results on the same questions.`],
    ["Score by accuracy and speed", "Points combine the level base with your accuracy and a speed bonus, so a fast, clean run ranks highest."],
    ["Compare with other players", `Each ${subject.name} has its own daily leaderboard and all-time board, plus head-to-head quiz challenges against friends.`],
    ["Play as a guest or sign in", "Guest play is available immediately. Sign in when you want streaks and progress to sync across devices."],
  ],
  links: [
    [`/quiz/${subject.slug}`, `Play the ${subject.name}`],
    ["/quiz-challenge", "Choose another daily quiz"],
    [`/leaderboard/${subject.leaderboard}/`, `View the ${subject.name} leaderboard`],
    ["/challenges", "Challenge another player"],
  ],
  schemaType: "WebApplication",
}));

const articlePages = articleEntries.map((article) => ({
  route: `/articles/${article.slug}`,
  title: `${article.title} | ${siteName}`,
  description: article.description,
  heading: article.title,
  metaLine: `By ${article.author} · Updated ${article.updated} · ${article.minutes} min read`,
  intro: article.description,
  sections: article.body.map((section) => [
    section.heading ?? "",
    Array.isArray(section.paragraphs) ? section.paragraphs : [section.paragraphs],
  ]),
  links: [
    ...article.related.map((link) => [link.href, link.label]),
    ["/articles", "All strategy articles"],
    ["/guides", "Game guides"],
  ],
  schemaType: "Article",
}));

const publicPages = [
  {
    route: "/",
    title: "Free Puzzle & Quiz Games Online | Play Brain Games . Online",
    description:
      "Play free browser games: Sudoku, Memory Match, Jigsaw, Word Search, Minesweeper, Slide Puzzle, 2048, Jumble Words, Snake, Maze, Pipe Connect, Ball Roll, Maths Operator, Light Connect, Aptitude, Box Push, Liquid Tube, Ball Sort, Number Sums, Nonogram, Find the Number, Solitaire, Spider Solitaire, FreeCell Solitaire, Pyramid Solitaire, Tripeaks Solitaire, Crescent Solitaire, Color Loops, Color Fill, Color Balls, Tens, Crossword, Number Search, Number Path, Color Connect, Mastermind, Typing Rush, Shikaku, Ring Sort, Traffic Jam, Parking Lot, Animal Escape, Odd Images, Memory Order, Mahjong Solitaire, and Science, Maths & GK quizzes — with daily challenges, leaderboards, and guest play.",
    heading: "Free Puzzle & Quiz Games Online",
    intro:
      "Every kind of puzzle, one place: logic puzzles, word and picture games, minefields, sliding tiles, tile-merging, anagram words, classic snake, pipe-connecting, power-the-bulbs wire puzzles, missing-operator maths, spot-the-difference grids, image-sequence memory, and timed quizzes. Every game can be started as a guest, with daily challenges and leaderboards to compare scores.",
    sections: [
      ["Sudoku for logic", "Baby 3×3 through Pro 16×16 grids in easy, medium, hard, and expert. Each symbol must fit its row, column, and marked box — use candidate notes and a repeatable solving loop."],
      ["Memory Match for recall", "2×4 to 8×8 boards with image, number, letter, word, or word-and-picture cards. Turn over two cards at a time and build a location map as you play."],
      ["Jigsaw for pictures", "Rebuild themed pictures on 2×2 to 5×5 boards across Kids, Adult, and All modes. Tap the clue button to preview the full image for 5 seconds (up to three times per game) and use piece tips when stuck; points depend on size, time, moves, and tips."],
      ["Word Search for words", "Themed word lists hide in letter grids — Easy and Medium go across and down, Hard adds diagonals, and Expert includes backwards words."],
      ["Number Search for hidden digits", "Sequences of digits hide in 0–9 grids — Easy and Medium go left to right and top to bottom, while Hard and Expert use all eight directions, including diagonals and reversed sequences."],
      ["Number Path for number routing", "Draw one continuous path from 1 to the last number that visits checkpoints in order and covers every cell of the grid — boards grow from 5×5 with numbers 1–5 to 8×8 with ten numbers."],
      ["Color Connect for color linking", "Draw free-style non-crossing lines between matching colored dots arranged along opposite edges — top and bottom, or left and right — with levels growing from 4 to 7 color pairs."],
      ["Mastermind for code breaking", "Deduce a hidden ordered code from exact and misplaced feedback — four levels from 4 pegs and 4 symbols to 5 pegs and 7 symbols, shown as numbers, colors, letters, or icons."],
      ["Typing Rush for typing speed", "Type words and sentences before the countdown runs out — four levels from short words in 90 seconds to long sentences in 4 minutes, scoring prompts, accuracy, and time saved."],
      ["Minesweeper for nerves of steel", "Clear the minefield on 6×6 to 14×14 boards from Easy to Expert. Numbers show adjacent mines; you get up to three mistakes and two hints."],
      ["Slide Puzzle for tile sliding", "Arrange numbered, alphabet, or picture tiles in order on 2×2 to 5×5 boards. Points reward fast, efficient solves with few hints."],
      ["2048 for tile merging", "Slide and merge numbered tiles on 3×3 to 6×6 boards. Points reward a high max tile, fast finishes, and efficient moves."],
      ["Jumble Words for anagrams", "Unscramble jumbled English letters into real words across four levels. Points reward accuracy, speed, and few wrong attempts — skipped words can be retried."],
      ["Snake for the classic chase", "Steer the Nokia-style snake to eat apples for as long as you can — four grid sizes from 12×12 to 18×18 with Kids and Adult modes."],
      ["Maze for pathfinding", "Navigate from the green start to the red exit with arrow keys, WASD, or on-screen controls across 8×8 to 20×20 mazes — with undo, reset, hints, and a shared daily maze."],
      ["Ball Roll for rotating tracks", "Rotate track tiles until a continuous route connects the top source to the bottom goal on 4×4 to 10×10 boards. Each perfect-maze board has one valid route, and points reward fast, efficient rotations."],
      ["Pipe Connect for pipe puzzles", "Rotate pipe tiles until water flows from inlet to outlet — the classic Netwalk puzzle on boards from 4×4 to 7×7."],
      ["Maths Operator for mental math", "Every equation hides its +, −, × or ÷ — pick the operator that makes the answer true across four question levels."],
      ["More logic and spatial puzzles", "Light Connect rotates wires to light every bulb; Aptitude tests pattern and reasoning questions; Box Push solves Sokoban-style crate puzzles; Liquid Tube pours coloured liquids; Ball Sort and Ring Sort arrange colours on pegs; Color Loops draws matching paths; Color Fill floods numbered regions; Shikaku partitions grids into exact-area rectangles; Trail puzzles Traffic Jam, Parking Lot, and Animal Escape slide vehicles or animals out of the board."],
      ["Numbers, words, and hidden pictures", "Number Sums combines arithmetic with selection; Nonogram reveals pixel pictures from row and column clues; Find the Number is a timed visual search across number grids; Odd Images spots the one different picture; Memory Order repeats a flashed image sequence."],
      ["Card and tile classics", "Play classic Solitaire (Klondike), Spider Solitaire, FreeCell Solitaire, Pyramid Solitaire, Tripeaks Solitaire, and Crescent Solitaire, plus Mahjong Solitaire — each with four difficulty levels, daily deals or layouts, and friend challenges."],
      ["Odd Images for visual scans", "Each round fills a grid with the same picture theme and hides one odd image. Easy through Expert scales the grid from 3×3 to 6×6 and increases the number of questions."],
      ["Memory Order for visual memory", "Images flash one by one in a fixed order for a few seconds — then you tap them back in the same sequence. Easy through Expert grows the sequence and shortens the view time."],
      ["Science, Maths & GK quizzes", "Timed multiple-choice quizzes with four levels — Easy (5 questions) up to Expert (12 questions). Answer quickly and accurately to maximise points, XP, and gems."],
      ["Daily challenges for everyone", "Every game has a shared daily challenge that refreshes each day, so you can compare your score with other players on the same puzzle."],
      ["Play as a guest or keep progress in a profile", "You can start any game without an account. Optional Google sign-in connects game statistics, achievements, and streaks to a profile so progress can sync across devices."],
    ],
    links: [
      ["/sudoku", "Play Sudoku online"],
      ["/memory", "Play Memory Match online"],
      ["/jigsaw", "Play Jigsaw online"],
      ["/word-search", "Play Word Search online"],
      ["/minesweeper", "Play Minesweeper online"],
      ["/slide-puzzle", "Play Slide Puzzle online"],
      ["/game-2048", "Play 2048 online"],
      ["/jumble", "Play Jumble Words online"],
      ["/snake", "Play Snake online"],
      ["/maze", "Play Maze online"],
      ["/pipe-connect", "Play Pipe Connect online"],
      ["/ball-roll", "Play Ball Roll online"],
      ["/maths-operator", "Play Maths Operator online"],
      ["/light-connect", "Play Light Connect online"],
      ["/aptitude", "Play Aptitude online"],
      ["/box-push", "Play Box Push online"],
      ["/liquid-tube", "Play Liquid Tube online"],
      ["/ball-sort", "Play Ball Sort online"],
      ["/number-sums", "Play Number Sums online"],
      ["/nonogram", "Play Nonogram online"],
      ["/find-number", "Play Find the Number online"],
      ["/solitaire", "Play Solitaire online"],
      ["/spider", "Play Spider Solitaire online"],
      ["/freecell", "Play FreeCell Solitaire online"],
      ["/pyramid", "Play Pyramid Solitaire online"],
      ["/tripeaks", "Play Tripeaks Solitaire online"],
      ["/crescent", "Play Crescent Solitaire online"],
      ["/color-loops", "Play Color Loops online"],
      ["/color-fill", "Play Color Fill online"],
      ["/color-balls", "Play Color Balls online"],
      ["/tens", "Play Tens online"],
      ["/crossword", "Play Crossword online"],
      ["/number-search", "Play Number Search online"],
      ["/number-path", "Play Number Path online"],
      ["/color-connect", "Play Color Connect online"],
      ["/mastermind", "Play Mastermind online"],
      ["/typing-rush", "Play Typing Rush online"],
      ["/shikaku", "Play Shikaku online"],
      ["/ring-sort", "Play Ring Sort online"],
      ["/bolt-sort", "Play Bolt Sort online"],
      ["/traffic-jam", "Play Traffic Jam online"],
      ["/parking-lot", "Play Parking Lot online"],
      ["/animal-escape", "Play Animal Escape online"],
      ["/odd-images", "Play Odd Images online"],
      ["/memory-order", "Play Memory Order online"],
      ["/mahjong", "Play Mahjong Solitaire online"],
      ["/quiz/science", "Play the Science Quiz"],
      ["/quiz/maths", "Play the Maths Quiz"],
      ["/quiz/gk", "Play the GK Quiz"],
      ["/themes", "Browse game themes"],
      ["/guides", "Read the puzzle guides"],
      ["/articles", "Read strategy articles"],
      ["/about", "Learn how the games work"],
    ],
    faq: [
      [
        "What games can I play on Play Brain Games . Online?",
        "Sudoku on grids from 3×3 to 16×16, Memory Match, Jigsaw picture puzzles, Word Search, Minesweeper, Slide Puzzle, 2048, Jumble Words, Snake, Maze, Pipe Connect, Ball Roll, Maths Operator, Light Connect, Aptitude, Box Push, Liquid Tube, Ball Sort, Number Sums, Nonogram, Find the Number, Solitaire, Spider Solitaire, FreeCell Solitaire, Pyramid Solitaire, Tripeaks Solitaire, Crescent Solitaire, Color Loops, Color Fill, Color Balls, Tens, Crossword, Number Search, Number Path, Color Connect, Mastermind, Typing Rush, Shikaku, Ring Sort, Traffic Jam, Parking Lot, Animal Escape, Odd Images, Memory Order, Mahjong Solitaire, and Science, Maths, and GK quizzes. Every game is free to play in the browser with no download required.",
      ],
      [
        "Is Play Brain Games . Online free?",
        "Yes. Every game is completely free with no account or download needed. Optional advertising supports the site, and an Android app is also available on Google Play.",
      ],
      [
        "Do I need to create an account?",
        "No. You can play every game instantly as a guest — progress is saved on your device automatically. Signing in with Google is optional and syncs your stats, achievements, and streaks across devices.",
      ],
      [
        "Does Play Brain Games . Online work on mobile?",
        "Yes. The site is fully responsive and works in any mobile browser. There is also a free Android app on Google Play with the same games.",
      ],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/jigsaw",
    title: "Jigsaw Picture Puzzles Online | Play Brain Games . Online",
    description:
      "Rebuild themed pictures on 2×2, 3×3, 4×4, and 5×5 Jigsaw boards. Points account for board size, time, moves, and tips; wins award XP and gems, and the picture clue previews the full image for 5 seconds (max three uses per game).",
    heading: "Jigsaw Picture Puzzles Online",
    intro:
      "Choose a picture and board size, then place each piece. Use the picture clue to preview the full image for 5 seconds (up to three times per game) and piece tips when stuck. Complete today's shared puzzle or invite a friend to solve the same image.",
    sections: [
      ["Choose a board for your experience", "Kids mode offers 2×2 and 3×3 boards. Adult mode offers 4×4 and 5×5 boards. Default 4 All mode includes all four sizes. Larger boards have more pieces and earn higher base points."],
      ["Earn points from size and time", "Board size sets base points. Time adds a capped bonus, while extra moves and used tips reduce the score."],
      ["Play together or on your own", "Try the daily Jigsaw challenge to share the same board with everyone, or create a friend challenge and compare results after both players finish."],
      ["Jigsaw strategy tips", "Sort edges first, then work inward by colour or pattern. On photo puzzles, find high-contrast landmarks and build outward. Rotating pieces mentally before placing saves time."],
      ["Picture clue and piece tips", "Jigsaw has a single assist mode. Tap the clue button to open the reference image for 5 seconds — it closes automatically and can be used up to three times per game. Piece tips reveal a piece's number when you are stuck."],
    ],
    faq: [
      ["Is the jigsaw puzzle free?", "Yes — every image pack, grid size, and the clue and piece-tip tools are free to play."],
      ["How many jigsaw pieces are there?", "Piece counts scale with the chosen grid — smaller grids suit quick sessions, larger grids reward patience with bigger XP rewards."],
      ["Can I play my own images?", "The game offers curated image themes; check the puzzle picker for the current selection."],
      ["Does jigsaw have daily challenges?", "Yes — a daily seeded puzzle is available to all players, with a shared leaderboard."],
    ],
    links: [
      ["/jigsaw-challenge", "Play today's Jigsaw challenge"],
      ["/jigsaw-challenges", "Open your Jigsaw challenges"],
      ["/leaderboard/jigsaw/", "View all-time Jigsaw scores"],
      ["/guides", "Read the puzzle guides"],
    ],
    schemaType: "Game",
  },
  {
    route: "/jigsaw-challenge",
    title: "Daily Jigsaw Puzzle Challenge | Play Brain Games . Online",
    description:
      "Play today's shared Jigsaw picture puzzle, earn points for size, time, moves, and tips, and compare your result on the daily leaderboard.",
    heading: "Daily Jigsaw Puzzle Challenge",
    intro:
      "Everyone gets the same picture puzzle today. Complete it to post a score, then compare your time and points with other players.",
    sections: [
      ["One shared board each day", "The daily challenge uses the same board size and picture for every player on that date, with the single assist mode available."],
      ["Score by size and time", "Larger boards earn more base points. Finishing faster than the target time adds a speed bonus, while extra moves and hints reduce the score."],
    ],
    links: [
      ["/jigsaw", "Choose another Jigsaw puzzle"],
      ["/leaderboard/jigsaw/", "View all-time Jigsaw scores"],
    ],
    schemaType: "WebPage",
  },
  {
    route: "/themes",
    title: "Game Themes | Play Brain Games . Online",
    description:
      "Personalise your games with curated colour palettes, system-provided backgrounds, fonts, and image-symbol sets. Preview styles and unlock selected themes with gems.",
    heading: "Game Themes",
    intro:
      "Choose a curated colour palette, switch on a system-provided background, and explore font and image-symbol options used across the games.",
    sections: [
      [
        "Curated colour palettes",
        "Choose Classic, Dark, Forest, or another available colour theme. The selected palette changes the look of the app without changing puzzle rules.",
      ],
      [
        "System-provided backgrounds",
        "Turn the background image for the selected theme on or off. Your choice is saved to your profile and appears behind games.",
      ],
      [
        "Fonts and image-symbol sets",
        "Adjust text styles and browse themed image icons used in Sudoku and Memory Match, plus themed pictures for Jigsaw. Preview available choices before selecting one.",
      ],
      [
        "Unlockable options",
        "Some themes can be unlocked with in-game gems. Classic, Dark, and Forest colour themes are free.",
      ],
    ],
    links: [
      ["/sudoku", "Play Sudoku with a new theme"],
      ["/memory", "Use themes in Memory Match"],
      ["/jigsaw", "Use pictures in Jigsaw"],
      ["/guides", "Read the puzzle guides"],
    ],
    schemaType: "CollectionPage",
  },
  {
    route: "/guides",
    title: "Game Guides: Every Puzzle Explained | Play Brain Games . Online",
    description:
      "Learn every game — Sudoku, Memory Match, Jigsaw, Word Search, Minesweeper, Slide Puzzle, 2048, Jumble Words, Snake, Maze, Pipe Connect, Ball Roll, Maths Operator, Light Connect, Aptitude, Box Push, Liquid Tube, Ball Sort, Number Sums, Nonogram, Find the Number, Solitaire, Spider Solitaire, FreeCell Solitaire, Pyramid Solitaire, Tripeaks Solitaire, Crescent Solitaire, Color Loops, Color Fill, Color Balls, Tens, Crossword, Number Search, Number Path, Color Connect, Mastermind, Typing Rush, Shikaku, Ring Sort, Traffic Jam, Parking Lot, Animal Escape, Odd Images, Memory Order, Mahjong Solitaire, and Science, Maths & GK quizzes — with practical strategies, history, and tips.",
    heading: "Game Guides",
    intro:
      "Use these practical guides to learn the rules, work through a sample move, and choose a board that fits your experience — covering every game on Play Brain Games . Online.",
    sections: [
      [
        "Sudoku rules: row, column, and box",
        "Each symbol must appear once in every row, column, and marked box. A symbol missing from a row may still be blocked from a particular cell by its column or box, so check all three groups before placing it. On smaller grids the symbol set and box shape change, but the same elimination method applies.",
      ],
      [
        "A repeatable Sudoku solving loop",
        "Scan a row, column, or box and list the symbols it is missing. For each empty cell, rule out symbols already present in its row, column, or box. Place a symbol only when one candidate remains; when several remain, record notes and continue elsewhere. After every placement, update the affected groups and scan them again for a new single.",
      ],
      [
        "Worked example: a 4×4 placement",
        "Starting board, with a dot for the empty cell: 1 2 | 3 4; 3 4 | 1 .; 2 1 | 4 3; 4 3 | 2 1. Row 2 is missing 2. Column 4 is also missing 2, and the top-right 2×2 box needs 2 as well. All three constraints agree: place 2 in row 2, column 4, then re-check that row, column, and box.",
      ],
      [
        "Choosing a Sudoku grid",
        "A 3×3 or 4×4 board keeps the symbol set small for a first try. A 6×6 board adds more candidates while staying compact. The 9×9 grid is the familiar standard format, while 16×16 uses a larger symbol set and takes more concentration. Choose a size that lets you reason comfortably rather than rushing.",
      ],
      [
        "Memory Match rules",
        "Cards start face-down. Reveal two cards on each turn: a matching pair stays visible, while a mismatch turns face-down again. The goal is to remember both what you saw and where it appeared. Each new board is shuffled, so a remembered position only applies to that round.",
      ],
      [
        "A reliable Memory Match routine",
        "Work through the board in a consistent order instead of flipping randomly. Notice the location of every revealed card, and keep both positions in mind after a mismatch. When you know where both cards in a pair are, match them before searching for more. Building a reliable map first can prevent extra flips; speed can improve as the layout becomes familiar.",
      ],
      [
        "Memory Match board sizes",
        "The 2×4 board has 4 pairs for a short warm-up. A 4×4 board has 8 pairs, an 8×4 board has 16, and an 8×8 board has 32. Larger boards require you to retain more card locations. Images, numbers, letters, short words, and Word ↔ Image pairs use the same matching rules, so choose the display style that is easiest for you to scan.",
      ],
      [
        "Sample Memory Match sequence",
        "Suppose row 1, column 1 shows a star and row 1, column 2 shows a moon. They do not match, so both turn face-down. Later, row 2, column 1 reveals a star: pair it with the remembered star at row 1, column 1. Keep the moon's position in mind for when its partner appears. These positions are examples only; each round shuffles its own board.",
      ],
      [
        "Jigsaw picture puzzles",
        "Rebuild themed pictures on 2×2 to 5×5 grids: Kids mode has 2×2 and 3×3, Adult mode has 4×4 and 5×5, and default 4 All mode has all four. Jigsaw has a single assist mode: tap the clue button to preview the reference image for 5 seconds (up to three times per game), and use piece tips to reveal a piece's number when stuck. Solve the shared daily puzzle or challenge a friend. Points depend on grid size, time, moves, and tips; completions also award XP and gems by grid size.",
      ],
      [
        "Word Search strategy",
        "Words run in straight lines — across, down, and on higher levels diagonally or backwards. Scan for rare letters first, then extend the line in both directions. Each game allows up to two hints.",
      ],
      [
        "Minesweeper reading patterns",
        "A revealed number counts the mines in its eight neighbours. When a number equals the count of covered neighbours, every covered neighbour is a mine — flag them all. When the flags already satisfy the count, every other neighbour is safe to reveal.",
      ],
      [
        "Slide Puzzle technique",
        "Work row by row from the top-left: place tile 1, then complete the first row, then the next. Keep the blank space near the tiles you're working on, and use the hint button when a row looks stuck.",
      ],
      [
        "Odd Images scanning strategy",
        "Compare tiles in rows or quadrants instead of jumping randomly. The odd image usually differs by colour, orientation, or a missing feature, so check suspicious tiles against their neighbours before tapping.",
      ],
      [
        "Memory Order recall strategy",
        "Name each image out loud or in your head as it flashes, and link the sequence into a short story or rhythm. Chunk long sequences into pairs, and don't rely on tile positions — focus on the order itself.",
      ],
      [
        "Quiz strategy",
        "In the Science, Maths & GK quizzes, points combine accuracy with speed. Eliminate obviously wrong options quickly, guess rather than skip when unsure, and finish under the par time for the speed bonus.",
      ],
      [
        "Play as a guest or save progress",
        "You can start a puzzle without creating an account. Guest play is useful for a quick session; signing in is optional and lets the site associate completed results, rewards, and personal progress with your profile across devices.",
      ],
    ],
    faq: [
      ["Do the guides cover every game?", "Yes — every game on the site has a guide covering the rules, a sample strategy, difficulty levels, and scoring."],
      ["Are the guides free?", "Yes — all guides are free to read without an account."]
    ],
    links: [
      ["/sudoku", "Start a Sudoku puzzle"],
      ["/memory", "Start a Memory Match game"],
      ["/jigsaw", "Play a Jigsaw picture puzzle"],
      ["/word-search", "Play Word Search"],
      ["/minesweeper", "Play Minesweeper"],
      ["/slide-puzzle", "Play Slide Puzzle"],
      ["/game-2048", "Play 2048"],
      ["/game-2048-challenge", "Try the 2048 daily challenge"],
      ["/jumble", "Play Jumble Words"],
      ["/jumble-challenge", "Try the Jumble Words daily challenge"],
      ["/snake", "Play Snake"],
      ["/snake-challenge", "Try the Snake daily challenge"],
      ["/pipe-connect", "Play Pipe Connect"],
      ["/pipe-connect-challenge", "Try the Pipe Connect daily challenge"],
      ["/maze", "Play Maze"],
      ["/maze-challenge", "Try the Maze daily challenge"],
      ["/ball-roll", "Play Ball Roll"],
      ["/ball-roll-challenge", "Try the Ball Roll daily challenge"],
      ["/maths-operator", "Play Maths Operator"],
      ["/maths-operator-challenge", "Try the Maths Operator daily challenge"],
      ["/light-connect", "Play Light Connect"],
      ["/light-connect-challenge", "Try the Light Connect daily challenge"],
      ["/aptitude", "Play Aptitude"],
      ["/aptitude-challenge", "Try the Aptitude daily challenge"],
      ["/box-push", "Play Box Push"],
      ["/box-push-challenge", "Try the Box Push daily challenge"],
      ["/liquid-tube", "Play Liquid Tube"],
      ["/liquid-tube-challenge", "Try the Liquid Tube daily challenge"],
      ["/ball-sort", "Play Ball Sort"],
      ["/ball-sort-challenge", "Try the Ball Sort daily challenge"],
      ["/number-sums", "Play Number Sums"],
      ["/number-sums-challenge", "Try the Number Sums daily challenge"],
      ["/nonogram", "Play Nonogram"],
      ["/nonogram-challenge", "Try the Nonogram daily challenge"],
      ["/find-number", "Play Find the Number"],
      ["/find-number-challenge", "Try the Find the Number daily challenge"],
      ["/solitaire", "Play Solitaire"],
      ["/solitaire-challenge", "Try the Solitaire daily challenge"],
      ["/spider", "Play Spider Solitaire"],
      ["/spider-challenge", "Try the Spider Solitaire daily challenge"],
      ["/freecell", "Play FreeCell Solitaire"],
      ["/freecell-challenge", "Try the FreeCell Solitaire daily challenge"],
      ["/pyramid", "Play Pyramid Solitaire"],
      ["/pyramid-challenge", "Try the Pyramid Solitaire daily challenge"],
      ["/tripeaks", "Play Tripeaks Solitaire"],
      ["/tripeaks-challenge", "Try the Tripeaks Solitaire daily challenge"],
      ["/crescent", "Play Crescent Solitaire"],
      ["/crescent-challenge", "Try the Crescent Solitaire daily challenge"],
      ["/color-loops", "Play Color Loops"],
      ["/color-loops-challenge", "Try the Color Loops daily challenge"],
      ["/color-fill", "Play Color Fill"],
      ["/color-fill-challenge", "Try the Color Fill daily challenge"],
      ["/color-balls", "Play Color Balls"],
      ["/color-balls-challenge", "Try the Color Balls daily challenge"],
      ["/tens", "Play Tens"],
      ["/tens-challenge", "Try the Tens daily challenge"],
      ["/crossword", "Play Crossword"],
      ["/crossword-challenge", "Try the Crossword daily challenge"],
      ["/number-search", "Play Number Search"],
      ["/number-search-challenge", "Try the Number Search daily challenge"],
      ["/number-path", "Play Number Path"],
      ["/number-path-challenge", "Try the Number Path daily challenge"],
      ["/color-connect", "Play Color Connect"],
      ["/color-connect-challenge", "Try the Color Connect daily challenge"],
      ["/mastermind", "Play Mastermind"],
      ["/mastermind-challenge", "Try the Mastermind daily challenge"],
      ["/typing-rush", "Play Typing Rush"],
      ["/typing-rush-challenge", "Try the Typing Rush daily challenge"],
      ["/shikaku", "Play Shikaku"],
      ["/shikaku-challenge", "Try the Shikaku daily challenge"],
      ["/ring-sort", "Play Ring Sort"],
      ["/ring-sort-challenge", "Try the Ring Sort daily challenge"],
      ["/bolt-sort", "Play Bolt Sort"],
      ["/bolt-sort-challenge", "Try the Bolt Sort daily challenge"],
      ["/traffic-jam", "Play Traffic Jam"],
      ["/traffic-jam-challenge", "Try the Traffic Jam daily challenge"],
      ["/parking-lot", "Play Parking Lot"],
      ["/parking-lot-challenge", "Try the Parking Lot daily challenge"],
      ["/animal-escape", "Play Animal Escape"],
      ["/animal-escape-challenge", "Try the Animal Escape daily challenge"],
      ["/odd-images", "Play Odd Images"],
      ["/odd-images-challenge", "Try the Odd Images daily challenge"],
      ["/memory-order", "Play Memory Order"],
      ["/memory-order-challenge", "Try the Memory Order daily challenge"],
      ["/mahjong", "Play Mahjong Solitaire"],
      ["/mahjong-challenge", "Try the Mahjong daily challenge"],
      ["/quiz/science", "Play the quizzes"],
      ["/daily-challenge", "Try the daily challenge"],
    ],
    schemaType: "Article",
  },
  {
    route: "/articles",
    title: "Puzzle Strategy Articles | Play Brain Games . Online",
    description:
      "Long-form puzzle strategy guides — memory techniques for card and tile games, logic puzzle methodology, spatial reasoning, scoring strategy, daily challenge habits, and when to use undo and hints.",
    heading: "Puzzle Strategy Articles",
    intro:
      "In-depth guides on the skills behind the games — not just how to play, but how to improve. Each article focuses on one transferable technique you can practise across the whole library.",
    sections: [
      ["How to actually get better at puzzle games", "Deliberate practice beats raw playtime: isolate one technique, drill it on puzzles chosen to exercise it, then return to full games. Pattern recognition — not speed — is what separates improving players from plateaued ones."],
      ["Memory techniques for card and tile games", "Chunking, spatial anchoring, and verbal rehearsal turn raw recall into a trainable skill. Group cards into clusters, fix them to mental grid locations, and subvocalise sequences to create a second memory pathway."],
      ["A reliable method for logic puzzles", "Logic puzzles are constraint problems — apply the most restrictive constraint first and let deductions cascade. In Nonogram, start with clues that nearly fill their line; in Number Sums, intersect row and column clues. Guessing costs more than it saves."],
      ["Spatial reasoning for tiling and sorting puzzles", "Mental rotation and backward planning from the goal state solve Slide Puzzle, 2048, and sorting games. Empty space is the only resource that lets you reorder tiles — spend it deliberately."],
      ["Speed vs accuracy in timed games", "Points combine a level base with time and accuracy factors. The accuracy factor is harsher — a clean slightly-slower run usually outscores a fast sloppy one. Use par time as a pace target, not a deadline."],
      ["Daily challenges and undo strategy", "The daily challenge removes puzzle-deal luck — same seed for everyone, so scores reflect pure skill. Track daily scores weekly for a clean progress trend. Use undo for new information, not discomfort, and hints at decision points rather than whole-board solves."],
    ],
    faq: [
      ["Are these articles free?", "Yes — every strategy article is free to read, no account required."],
      ["Do the techniques apply to all games?", "Most do — memory chunking helps Memory Match and Memory Order, constraint-first thinking helps Nonogram and Sudoku, and empty-space planning helps every sorting puzzle."],
      ["How often are new articles added?", "New strategy guides are added as the game library grows. The game guides page covers rules and tips for every individual game."],
    ],
    links: [
      ["/guides", "Read the game guides"],
      ["/daily-challenge", "Try today's daily challenges"],
      ["/leaderboard", "View the leaderboards"],
      ["/about", "About Play Brain Games"],
    ],
    schemaType: "Article",
  },
  {
    route: "/sudoku",
    title: "Play Sudoku Online Free | Easy to Expert Puzzles",
    description:
      "Play free online Sudoku from 3×3 to 16×16. Learn a row, column, and box solving routine, use candidate notes, and play as a guest.",
    heading: "Play Sudoku Online Free",
    intro:
      "Choose a grid and difficulty, then use the same logic on every board: each symbol must fit its row, column, and marked box. Guest play is available without an account.",
    sections: [
      ["What makes a placement valid", "Each symbol must appear once in every row, column, and marked box. Before filling a cell, check all three groups; a symbol missing from a row may still be ruled out by its column or box."],
      ["Start where the choices are fewest", "Look for a row, column, or box with only a few empty cells. List its missing symbols, then test each empty cell against its intersecting groups. A cell with one remaining candidate is a supported move; after placing it, scan those groups again."],
      ["Use candidate notes deliberately", "When several symbols still fit, record the possibilities in pencil mode instead of guessing. As other cells are solved, update the notes. A candidate can be removed when the same symbol is placed elsewhere in its row, column, or box."],
      ["Choose board size before difficulty", "3×3 Baby, 4×4 Mini, and 6×6 Dual boards use fewer cells. 9×9 Classic is the standard layout, and 16×16 Pro uses a larger symbol set. If a puzzle feels crowded, reduce the grid or difficulty rather than rushing."],
      ["Number, letter, and image-symbol play", "The smaller grids also support letter or image-symbol modes. These display options change the symbols you enter, not the Sudoku constraints. Every row, column, and marked box still needs one of each symbol."],
      ["Compare practice on the daily board", "The daily challenge uses the same 9×9 medium puzzle for everyone that day. You can compare completion time and mistakes on an identical board, then return to a regular puzzle when you want to choose a different size or difficulty."],
      ["Sudoku notation and candidates", "Each cell holds a digit 1–9. Candidates are the small pencil marks showing which digits could still fit a cell — they are the fastest way to spot naked singles, hidden singles, and locked candidates without guessing."],
      ["Common Sudoku techniques", "Start with singles, then look for naked pairs and triples, pointing pairs, and box-line reduction. On harder grids, X-wings and coloring chains resolve the last few cells. Practise one technique at a time until it becomes automatic."],
    ],
    faq: [
      ["Is Sudoku free to play?", "Yes — every grid size and difficulty is free, including daily challenges and friend duels. Guest play needs no account."],
      ["Which Sudoku grid should I start with?", "Beginner grids (4×4 and 6×6) teach the logic patterns quickly. Move to 9×9 Classic once you can reliably spot singles and pairs."],
      ["How do Sudoku hints work?", "Hints reveal a safe digit for the next cell, either directly or by highlighting candidates. Use them when a grid stalls rather than guessing — a wrong digit costs points."],
      ["Can I challenge friends at Sudoku?", "Yes. Send a head-to-head challenge from the Challenges page; both players solve the same seeded puzzle and compare points."],
    ],
    links: [
      ["/guides", "Learn Sudoku strategies"],
      ["/themes", "Explore Sudoku themes"],
      ["/daily-challenge", "Solve today's Sudoku challenge"],
      ["/leaderboard/sudoku/", "View the Sudoku leaderboard"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/memory",
    title: "Play Memory Match Online Free | All Difficulty Levels",
    description:
      "Play Memory Match with image, number, letter, word, or word-and-picture cards. Learn a repeatable recall strategy and choose a 2×4, 4×4, 8×4, or 8×8 board.",
    heading: "Play Memory Match Online Free",
    intro:
      "All cards start face-down. Reveal two on each move and remember their positions; a matching pair stays visible, while a mismatch turns back over after a short pause.",
    sections: [
      ["Build a location map", "Scan in a consistent order, such as left to right across each row. When two cards do not match, remember both locations. If you see one of those symbols again, use the earlier position to complete the pair instead of making a random guess."],
      ["Select a board for the time you have", "The 2×4 Easy board contains 4 pairs, 4×4 Medium has 8, 8×4 Hard has 16, and 8×8 Expert has 32. Begin with fewer pairs while learning the routine, then expand the board when you want to track more positions."],
      ["Use the card style that is easiest to scan", "Choose numbers, letters, short words, themed image symbols, or Word ↔ Image, where one card shows a picture and its partner shows the matching word. The display can change between sessions, but a match is always two cards with the same value."],
      ["Understand flips, time, and results", "The game records how long the round takes and how many flips you make. Faster completion and fewer flips contribute to a higher score. You can replay a board to practise remembering positions more efficiently."],
      ["Play as a guest or sync your results", "You can start a round without signing in. Optional Google sign-in connects your results and profile statistics across devices. Daily and weekly challenges provide another way to practise the same kind of recall."],
    ],
    faq: [
      ["Is Memory Match free?", "Yes — all grid sizes are free to play, with daily challenges and friend duels included."],
      ["How can I improve my memory score?", "Use a fixed scan pattern, remember positions in pairs rather than single cards, and avoid random flips — each flip costs moves and time."],
      ["Do I need an account to play?", "No. Memory Match works fully as a guest; signing in syncs stats, streaks, and badges across devices."],
      ["What do stars or levels mean?", "Completed games award XP and gems scaled by grid size, feeding your profile level and unlockable badges."],
    ],
    links: [
      ["/memory/beginner", "2×4 board · 4 pairs"],
      ["/memory/easy", "4×4 board · 8 pairs"],
      ["/memory/medium", "8×4 board · 16 pairs"],
      ["/memory/hard", "8×8 board · 32 pairs"],
      ["/guides", "Read the Memory Match guide"],
      ["/themes", "Browse card themes"],
      ["/memory-challenge", "Try a memory challenge"],
      ["/leaderboard/memory/", "View the Memory Match leaderboard"],
      ["/about", "Learn about Play Brain Games"],
    ],
    schemaType: "WebApplication",
  },
  ...memoryBookmarkPages,
  {
    route: "/memory-challenge",
    title: "Memory Match Challenges | Play Brain Games . Online",
    description:
      "Take on daily and weekly Memory Match challenges, improve your recall, and compare results on Play Brain Games . Online.",
    heading: "Daily & Weekly Memory Match Challenges",
    intro:
      "Take on daily and weekly Memory Match challenges, practise your recall, and compare your results with other players.",
    sections: [
      ["Daily and weekly challenges", "Choose a shared Memory Match challenge and work through the card pairs at your own pace."],
      ["Compare challenge results", "Review completion times, flips, and scores on the challenge leaderboards."],
      ["Keep practising", "Play regular Memory Match boards to build recall, or return to the challenges to track your progress."],
      ["Memory match techniques", "Flip cards in consistent rows rather than randomly, and verbalise positions ('top-left, third card'). Chunking — grouping cards into remembered clusters — dramatically improves recall on larger grids."],
      ["How grid size affects difficulty", "More pairs mean more cards and a longer session, but also more chances to build spatial memory. Kids mode offers smaller boards; Adult mode scales up to the largest grids."],
    ],
    links: [
      ["/memory", "Play Memory Match"],
      ["/leaderboard/memory/", "View the Memory Match leaderboard"],
      ["/guides", "Read the Memory Match guide"],
    ],
    schemaType: "CollectionPage",
  },
  {
    route: "/daily-challenge",
    title: "Daily Sudoku Challenge | Play Today's Puzzle Online",
    description:
      "Solve today's shared 9×9 Sudoku challenge, compare your time and mistakes, and build a daily solving streak with other players.",
    heading: "Daily Sudoku Challenge",
    intro:
      "Everyone gets the same 9×9 Medium Sudoku puzzle each day. Solve it, compare your time and mistakes, and return tomorrow to build a streak.",
    sections: [
      ["One shared puzzle each day", "The daily Sudoku challenge refreshes at 00:00 UTC so players can compare results on the same board."],
      ["Compare your result", "See today's completion leaderboard and use your time and mistake count as a simple practice benchmark."],
      ["Play as a guest or sign in", "Guest play is available immediately. Sign in when you want streaks and progress to sync across devices."],
    ],
    links: [
      ["/sudoku", "Play more Sudoku puzzles"],
      ["/leaderboard", "See all-time leaderboards"],
      ["/guides", "Improve with Sudoku tips"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/leaderboard",
    title: "All Games Leaderboard | Play Brain Games . Online",
    description:
      "Compare scores across every game — Sudoku, Memory Match, Jigsaw, Word Search, Minesweeper, Slide Puzzle, 2048, Jumble Words, Snake, Maze, Pipe Connect, Ball Roll, Maths Operator, Light Connect, Aptitude, Box Push, Liquid Tube, Ball Sort, Number Sums, Nonogram, Find the Number, Solitaire, Spider Solitaire, FreeCell Solitaire, Pyramid Solitaire, Tripeaks Solitaire, Crescent Solitaire, Color Loops, Color Fill, Color Balls, Tens, Crossword, Number Search, Number Path, Color Connect, Mastermind, Typing Rush, Shikaku, Ring Sort, Traffic Jam, Parking Lot, Animal Escape, Odd Images, Memory Order, Mahjong Solitaire, and Science, Maths & GK quizzes — on weekly, monthly, and all-time boards.",
    heading: "All Games Leaderboard",
    intro:
      "Compare combined points across every game — puzzles, word games, quizzes, and more — on weekly tournaments, monthly tournaments, and all-time rankings.",
    sections: [
      ["Weekly and monthly tournaments", "Follow changing tournament standings and compete for a place near the top."],
      ["All-time combined scores", "Completed games from every title — Sudoku, Memory Match, Jigsaw, Word Search, Minesweeper, Slide Puzzle, 2048, Jumble Words, Snake, Maze, Pipe Connect, Ball Roll, Maths Operator, Light Connect, Aptitude, Box Push, Liquid Tube, Ball Sort, Number Sums, Nonogram, Find the Number, Solitaire, Spider Solitaire, FreeCell Solitaire, Pyramid Solitaire, Tripeaks Solitaire, Crescent Solitaire, Color Loops, Color Fill, Color Balls, Tens, Crossword, Number Search, Number Path, Color Connect, Mastermind, Typing Rush, Shikaku, Ring Sort, Traffic Jam, Parking Lot, Animal Escape, Odd Images, Memory Order, Mahjong Solitaire, and Science, Maths & GK quizzes — contribute points to the all-games ranking."],
      ["Game-specific leaderboards", "Open separate all-time boards to compare scores for any individual game."],
    ],
    links: [
      ["/leaderboard/sudoku/", "View all-time Sudoku scores"],
      ["/leaderboard/memory/", "View all-time Memory Match scores"],
      ["/leaderboard/jigsaw/", "View all-time Jigsaw scores"],
      ["/leaderboard/word-search/", "View all-time Word Search scores"],
      ["/leaderboard/minesweeper/", "View all-time Minesweeper scores"],
      ["/leaderboard/slide-puzzle/", "View all-time Slide Puzzle scores"],
      ["/leaderboard/game-2048/", "View all-time 2048 scores"],
      ["/leaderboard/jumble/", "View all-time Jumble Words scores"],
      ["/leaderboard/snake/", "View all-time Snake scores"],
      ["/leaderboard/maze/", "View all-time Maze scores"],
      ["/leaderboard/pipe-connect/", "View all-time Pipe Connect scores"],
      ["/leaderboard/ball-roll/", "View all-time Ball Roll scores"],
      ["/leaderboard/maths-operator/", "View all-time Maths Operator scores"],
      ["/leaderboard/light-connect/", "View all-time Light Connect scores"],
      ["/leaderboard/aptitude/", "View all-time Aptitude scores"],
      ["/leaderboard/box-push/", "View all-time Box Push scores"],
      ["/leaderboard/liquid-tube/", "View all-time Liquid Tube scores"],
      ["/leaderboard/ball-sort/", "View all-time Ball Sort scores"],
      ["/leaderboard/number-sums/", "View all-time Number Sums scores"],
      ["/leaderboard/nonogram/", "View all-time Nonogram scores"],
      ["/leaderboard/find-number/", "View all-time Find the Number scores"],
      ["/leaderboard/solitaire/", "View all-time Solitaire scores"],
      ["/leaderboard/spider/", "View all-time Spider Solitaire scores"],
      ["/leaderboard/freecell/", "View all-time FreeCell Solitaire scores"],
      ["/leaderboard/pyramid/", "View all-time Pyramid Solitaire scores"],
      ["/leaderboard/tripeaks/", "View all-time Tripeaks Solitaire scores"],
      ["/leaderboard/crescent/", "View all-time Crescent Solitaire scores"],
      ["/leaderboard/color-loops/", "View all-time Color Loops scores"],
      ["/leaderboard/color-fill/", "View all-time Color Fill scores"],
      ["/leaderboard/color-balls/", "View all-time Color Balls scores"],
      ["/leaderboard/tens/", "View all-time Tens scores"],
      ["/leaderboard/crossword/", "View all-time Crossword scores"],
      ["/leaderboard/number-search/", "View all-time Number Search scores"],
      ["/leaderboard/number-path/", "View all-time Number Path scores"],
      ["/leaderboard/color-connect/", "View all-time Color Connect scores"],
      ["/leaderboard/mastermind/", "View all-time Mastermind scores"],
      ["/leaderboard/typing-rush/", "View all-time Typing Rush scores"],
      ["/leaderboard/shikaku/", "View all-time Shikaku scores"],
      ["/leaderboard/ring-sort/", "View all-time Ring Sort scores"],
      ["/leaderboard/bolt-sort/", "View all-time Bolt Sort scores"],
      ["/leaderboard/traffic-jam/", "View all-time Traffic Jam scores"],
      ["/leaderboard/parking-lot/", "View all-time Parking Lot scores"],
      ["/leaderboard/animal-escape/", "View all-time Animal Escape scores"],
      ["/leaderboard/odd-images/", "View all-time Odd Images scores"],
      ["/leaderboard/memory-order/", "View all-time Memory Order scores"],
      ["/leaderboard/mahjong/", "View all-time Mahjong Solitaire scores"],
      ["/leaderboard/science-quiz/", "View Science Quiz scores"],
      ["/leaderboard/maths-quiz/", "View Maths Quiz scores"],
      ["/leaderboard/gk-quiz/", "View GK Quiz scores"],
      ["/sudoku/", "Play Sudoku for leaderboard points"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "CollectionPage",
  },
  {
    route: "/leaderboard/sudoku",
    title: "Sudoku Leaderboard | Play Brain Games . Online",
    description:
      "Compare all-time Sudoku points across 3×3, 4×4, 6×6, 9×9, and 16×16 grids.",
    heading: "Sudoku Leaderboard",
    intro:
      "See the players with the highest combined points across completed Sudoku games of every grid size.",
    sections: [
      ["Scores across every grid", "Points from completed 3×3, 4×4, 6×6, 9×9, and 16×16 Sudoku games count toward this all-time board."],
      ["Compare all games", "The all-games leaderboard also includes every other game's scores from weekly, monthly, and all-time results."],
    ],
    links: [
      ["/leaderboard/", "View the all-games leaderboard"],
      ["/leaderboard/memory/", "View the Memory Match leaderboard"],
      ["/leaderboard/jigsaw/", "View the Jigsaw leaderboard"],
      ["/sudoku/", "Play Sudoku"],
    ],
    schemaType: "CollectionPage",
  },
  {
    route: "/leaderboard/memory",
    title: "Memory Match Leaderboard | Play Brain Games . Online",
    description:
      "Compare all-time Memory Match scores across Easy, Medium, Hard, and Expert levels.",
    heading: "Memory Match Leaderboard",
    intro:
      "See the players with the highest combined points across completed Memory Match games of every level.",
    sections: [
      ["Scores across every level", "Points from completed Easy, Medium, Hard, and Expert games count toward this all-time board."],
      ["Compare all games", "The all-games leaderboard also includes every other game's scores from weekly, monthly, and all-time results."],
    ],
    links: [
      ["/leaderboard/", "View the all-games leaderboard"],
      ["/leaderboard/sudoku/", "View the Sudoku leaderboard"],
      ["/memory/", "Play Memory Match"],
    ],
    schemaType: "CollectionPage",
  },
  {
    route: "/challenges",
    title: "Game Challenges & Duels | Play Brain Games . Online",
    description:
      "Create and join challenges for any of the games — Sudoku, Memory Match, Jigsaw, Word Search, Minesweeper, Slide Puzzle, 2048, Jumble Words, Snake, Maze, Pipe Connect, Ball Roll, Maths Operator, Light Connect, Aptitude, Box Push, Liquid Tube, Ball Sort, Number Sums, Nonogram, Find the Number, Solitaire, Spider Solitaire, FreeCell Solitaire, Pyramid Solitaire, Tripeaks Solitaire, Crescent Solitaire, Color Loops, Color Fill, Color Balls, Tens, Crossword, Number Search, Number Path, Color Connect, Mastermind, Typing Rush, Shikaku, Ring Sort, Traffic Jam, Parking Lot, Animal Escape, Odd Images, Memory Order, Mahjong Solitaire, and the quizzes — compare scores, and compete with friends.",
    heading: "Game Challenges & Duels",
    intro:
      "Create a head-to-head challenge in any game. Share an invitation link, complete the same round, and compare results.",
    sections: [
      ["What challenges are", "Challenges let two players compete on the same puzzle, board, or quiz. Each player completes a round, then the higher score wins bonus gems."],
      ["Every game supported", "Duels are available for every game — Sudoku, Memory Match, Jigsaw, Word Search, Minesweeper, Slide Puzzle, 2048, Jumble Words, Snake, Maze, Pipe Connect, Ball Roll, Maths Operator, Light Connect, Aptitude, Box Push, Liquid Tube, Ball Sort, Number Sums, Nonogram, Find the Number, Solitaire, Spider Solitaire, FreeCell Solitaire, Pyramid Solitaire, Tripeaks Solitaire, Crescent Solitaire, Color Loops, Color Fill, Color Balls, Tens, Crossword, Number Search, Number Path, Color Connect, Mastermind, Typing Rush, Shikaku, Ring Sort, Traffic Jam, Parking Lot, Animal Escape, Odd Images, Memory Order, Mahjong Solitaire, and Science, Maths & GK quizzes."],
      ["How invitations work", "Create a challenge and share the invitation link with a friend. They can open the link and accept the duel without signing in."],
      ["How scoring works", "Scores reward speed and difficulty while accounting for mistakes, hints, or extra moves. The winner earns gems; ties reward both players."],
    ],
    faq: [
      ["How do friend challenges work?", "Send a challenge to another player — you both solve the same seeded game and compare points head-to-head. Challenges appear under Pending until accepted."],
      ["What happens if a challenge expires?", "Pending challenges expire automatically after their time limit; completed ones record the winner and points for both players."],
      ["Can I challenge players I don't know?", "Challenges are sent to specific players or shared via invite links that friends can open directly."]
    ],
    links: [
      ["/sudoku", "Practice Sudoku first"],
      ["/memory", "Practice Memory Match first"],
      ["/about", "Learn about Play Brain Games"],
    ],
    schemaType: "CollectionPage",
  },
  {
    route: "/daily-challenges",
    title: "Daily Challenges — One Puzzle per Game | Play Brain Games . Online",
    description:
      "Play today's shared daily challenge in every game — Sudoku, Memory Match, Jigsaw, Word Search, Minesweeper, Slide Puzzle, 2048, Jumble Words, Snake, card games, quizzes, and more. One puzzle per game, refreshed at 00:00 UTC.",
    heading: "Daily Challenges",
    intro:
      "Every game has a shared daily challenge that refreshes at 00:00 UTC — the same puzzle for everyone, so you can compare your score on the leaderboard.",
    sections: [
      ["How daily challenges work", "Each day every game deals one shared puzzle, board, or question set. Complete it, check your score on that game's leaderboard, and come back tomorrow for a fresh one."],
      ["Every game included", "Daily challenges cover the full catalogue — Sudoku, Memory Match, Jigsaw, Word Search, Number Search, Minesweeper, Slide Puzzle, 2048, Jumble Words, Snake, Maze, Pipe Connect, Ball Roll, Maths Operator, Light Connect, Aptitude, Box Push, Liquid Tube, Ball Sort, Number Sums, Nonogram, Find the Number, Solitaire, Spider, FreeCell, Pyramid, Tripeaks, Crescent, Color Loops, Color Fill, Color Balls, Tens, Crossword, Number Path, Color Connect, Mastermind, Typing Rush, Shikaku, Ring Sort, Bolt Sort, Traffic Jam, Parking Lot, Animal Escape, Odd Images, Memory Order, Mahjong Solitaire, Rubik's Cube, and the Science, Maths & GK quizzes."],
      ["Compare with other players", "Daily scores feed each game's leaderboard, so you can see how your time and accuracy stack up against everyone who played the same puzzle."],
    ],
    faq: [
      ["When do daily challenges refresh?", "Daily challenges refresh at 00:00 UTC — everyone gets the same puzzle for that day."],
      ["Do I need an account to play daily challenges?", "No — you can play every daily challenge as a guest. Signing in connects your scores and streaks across devices."],
    ],
    links: [
      ["/", "Browse all games"],
      ["/leaderboard", "View the leaderboards"],
      ["/challenges", "Challenge a friend"],
    ],
    schemaType: "CollectionPage",
  },
  {
    route: "/about",
    title: "About Play Brain Games . Online | Free Puzzle & Quiz Games",
    description:
      "Learn about Sudoku, Memory Match, Jigsaw, Word Search, Minesweeper, Slide Puzzle, 2048, Jumble Words, Snake, Maze, Pipe Connect, Ball Roll, Maths Operator, Light Connect, Aptitude, Box Push, Liquid Tube, Ball Sort, Number Sums, Nonogram, Find the Number, Solitaire, Spider Solitaire, FreeCell Solitaire, Pyramid Solitaire, Tripeaks Solitaire, Crescent Solitaire, Color Loops, Color Fill, Color Balls, Tens, Crossword, Number Search, Number Path, Color Connect, Mastermind, Typing Rush, Shikaku, Ring Sort, Traffic Jam, Parking Lot, Animal Escape, Odd Images, Memory Order, Mahjong Solitaire, and Science, Maths & GK quizzes — board choices, daily challenges, guest play, and saved progress.",
    heading: "About Play Brain Games . Online",
    intro:
      "Play Brain Games . Online brings together puzzle and quiz formats with adjustable boards, practical guides, daily challenges, and guest play.",
    sections: [
      ["Many games, many kinds of play", "Sudoku is a logic puzzle; Memory Match is a recall game; Jigsaw rebuilds a picture with a 5-second clue preview; Word Search hides themed words; Number Search hides number sequences in digit grids; Number Path draws one continuous line through every cell visiting numbers in order; Color Connect links matching colored dots along opposite edges with free-style non-crossing lines; Mastermind asks you to deduce a hidden ordered code from exact and misplaced feedback; Minesweeper tests deduction under pressure; Slide Puzzle orders shuffled tiles; 2048 merges numbered tiles; Jumble Words unscrambles anagrams; Snake tests reflexes and planning; Maze tests route planning; Pipe Connect and Ball Roll test rotating tracks; Maths Operator, Number Sums, and Nonogram combine arithmetic and deduction; Find the Number is a timed visual search; Light Connect, Color Loops, Color Connect, Color Fill, Color Balls, Tens, and Shikaku are logic puzzles; Crossword fills a numbered grid from across and down clues; Typing Rush scores typed words and sentences against a countdown; Aptitude, Box Push, Liquid Tube, Ball Sort, Ring Sort, Traffic Jam, Parking Lot, and Animal Escape each add their own twist; Odd Images tests visual scanning; Memory Order tests visual sequence memory; Solitaire, Spider Solitaire, FreeCell Solitaire, Pyramid Solitaire, Tripeaks Solitaire, and Crescent Solitaire join Mahjong Solitaire as card and tile classics; and the Science, Maths & GK quizzes test knowledge against the clock."],
      ["Board and level choices for every experience", "Sudoku ranges from 3×3 to 16×16 grids; Memory Match has 2×4 through 8×8 boards; Jigsaw offers 2×2 to 5×5 pictures; Word Search scales from 6×6 to 14×14; Number Search scales from 6×6 to 12×12; Number Path scales from 5×5 to 8×8; Color Connect scales from 4 to 7 color pairs on opposite-edge layouts; Mastermind runs from 4 pegs with 4 symbols up to 5 pegs with 7 symbols, with 12 tries at every level; Minesweeper runs 6×6 to 14×14; Slide Puzzle goes 2×2 to 5×5; 2048 runs 3×3 to 6×6 boards; Jumble Words deals 5 to 12 words per round; Snake runs 12×12 to 18×18 boards; Maze runs 8×8 to 20×20 boards; Pipe Connect and Light Connect run 4×4 to 7×7 boards; Ball Roll runs 4×4 to 10×10 boards; Odd Images runs 3×3 to 6×6 grids; Memory Order shows 4 to 8 images per sequence; and every game from Easy to Expert — plus each quiz — has four difficulty levels."],
      ["Progress is optional", "Start as a guest without signing in. Google sign-in connects profile statistics, achievements, and streaks so progress can sync across devices. The games remain available without a profile."],
      ["Daily practice and shared results", "Every game has a daily challenge that refreshes each day, plus head-to-head challenges against friends. Leaderboards cover every game across weekly, monthly, and all-time boards."],
      ["Privacy and account control", "The Privacy Policy describes how account and game-progress information is used. The account deletion page explains how to request removal of an account and associated server data."],
    ],
    links: [
      ["/sudoku", "Play Sudoku"],
      ["/memory", "Play Memory Match"],
      ["/jigsaw", "Play Jigsaw"],
      ["/word-search", "Play Word Search"],
      ["/minesweeper", "Play Minesweeper"],
      ["/slide-puzzle", "Play Slide Puzzle"],
      ["/game-2048", "Play 2048"],
      ["/jumble", "Play Jumble Words"],
      ["/snake", "Play Snake"],
      ["/maze", "Play Maze"],
      ["/ball-roll", "Play Ball Roll"],
      ["/pipe-connect", "Play Pipe Connect"],
      ["/maths-operator", "Play Maths Operator"],
      ["/light-connect", "Play Light Connect"],
      ["/aptitude", "Play Aptitude"],
      ["/box-push", "Play Box Push"],
      ["/liquid-tube", "Play Liquid Tube"],
      ["/ball-sort", "Play Ball Sort"],
      ["/number-sums", "Play Number Sums"],
      ["/nonogram", "Play Nonogram"],
      ["/find-number", "Play Find the Number"],
      ["/solitaire", "Play Solitaire"],
      ["/spider", "Play Spider Solitaire"],
      ["/freecell", "Play FreeCell Solitaire"],
      ["/pyramid", "Play Pyramid Solitaire"],
      ["/tripeaks", "Play Tripeaks Solitaire"],
      ["/crescent", "Play Crescent Solitaire"],
      ["/color-loops", "Play Color Loops"],
      ["/color-fill", "Play Color Fill"],
      ["/color-balls", "Play Color Balls"],
      ["/tens", "Play Tens"],
      ["/crossword", "Play Crossword"],
      ["/number-search", "Play Number Search"],
      ["/number-path", "Play Number Path"],
      ["/color-connect", "Play Color Connect"],
      ["/mastermind", "Play Mastermind"],
      ["/typing-rush", "Play Typing Rush"],
      ["/shikaku", "Play Shikaku"],
      ["/ring-sort", "Play Ring Sort"],
      ["/bolt-sort", "Play Bolt Sort"],
      ["/traffic-jam", "Play Traffic Jam"],
      ["/parking-lot", "Play Parking Lot"],
      ["/animal-escape", "Play Animal Escape"],
      ["/odd-images", "Play Odd Images"],
      ["/memory-order", "Play Memory Order"],
      ["/mahjong", "Play Mahjong Solitaire"],
      ["/quiz/science", "Play the quizzes"],
      ["/guides", "Read the puzzle guides"],
      ["/account-deletion", "Account deletion"],
      ["/privacy", "Read the privacy policy"],
    ],
    faq: [
      [
        "What is Play Brain Games . Online?",
        "A free browser-based puzzle site with Sudoku, Memory Match, Jigsaw, Word Search, Minesweeper, Slide Puzzle, 2048, Jumble Words, Snake, Maze, Pipe Connect, Ball Roll, Maths Operator, Light Connect, Aptitude, Box Push, Liquid Tube, Ball Sort, Number Sums, Nonogram, Find the Number, Solitaire, Spider Solitaire, FreeCell Solitaire, Pyramid Solitaire, Tripeaks Solitaire, Crescent Solitaire, Color Loops, Color Fill, Color Balls, Tens, Crossword, Number Search, Number Path, Color Connect, Mastermind, Typing Rush, Shikaku, Ring Sort, Traffic Jam, Parking Lot, Animal Escape, Odd Images, Memory Order, Mahjong Solitaire, and Science, Maths & GK quizzes — plus daily challenges, leaderboards, and achievements.",
      ],
      [
        "Is Play Brain Games . Online safe for children?",
        "Yes. The site is family-friendly with optional child-friendly game modes that offer smaller, simpler boards. Guest play works without any account.",
      ],
      [
        "How do daily challenges work?",
        "Every game has a daily challenge that refreshes each day with a shared puzzle. Compare your score and time with other players on the daily and all-time leaderboards, and challenge friends head-to-head.",
      ],
    ],
    schemaType: "AboutPage",
  },
  {
    route: "/contact",
    title: "Contact Us | Play Brain Games . Online",
    description:
      "Contact the Play Brain Games . Online team for support, feedback, bug reports, privacy questions, or account deletion help.",
    heading: "Contact Us",
    intro:
      "Have a question, found a bug, or want to share feedback about the games? Email the team and include the game name and the device or browser you were using when relevant.",
    sections: [
      ["General questions and feedback", "Email help@playbraingames.online for gameplay questions, bug reports, feedback, or suggestions. We read every message and usually reply within a few business days."],
      ["Privacy and account requests", "Email support@playbraingames.online for privacy questions or help with account deletion. You can also use the account deletion page for steps to remove your account and associated data."],
      ["Business and content enquiries", "Email info@playbraingames.online for partnerships, press, or content corrections."],
    ],
    links: [
      ["/about", "About Play Brain Games"],
      ["/guides", "Game guides"],
      ["/articles", "Strategy articles"],
      ["/privacy", "Privacy Policy"],
      ["/account-deletion", "Account deletion"],
    ],
    schemaType: "ContactPage",
  },
  {
    route: "/profile",
    title: "Your Profile | Play Brain Games . Online",
    description:
      "View your Play Brain Games profile, game statistics, achievements, and progress.",
    heading: "Your Profile",
    intro:
      "Your profile shows your game statistics, achievements, streaks, and saved progress. Sign in with Google to sync progress across devices, or play as a guest without an account.",
    sections: [
      ["Progress and statistics", "Completed games, scores, and achievements are recorded so you can track your practice across the games you play."],
      ["Optional Google sign-in", "Guest play works without an account. Signing in connects your stats, badges, and streaks across devices."],
    ],
    links: [
      ["/", "Return to the games"],
      ["/guides", "Read the game guides"],
      ["/privacy", "Privacy Policy"],
    ],
    schemaType: "WebPage",
  },
  {
    route: "/privacy",
    title: "Privacy Policy | Play Brain Games . Online",
    description:
      "Read how Play Brain Games . Online handles guest play, Google sign-in, game progress, analytics consent, advertising choices, and children's privacy.",
    heading: "Privacy Policy",
    intro:
      "This policy explains what information Play Brain Games . Online uses for guest play, sign-in, saved game progress, analytics consent, and family-friendly features.",
    sections: [
      ["Information and game progress", "Guest play uses a browser identifier, while signed-in play can store profile details, puzzle attempts, scores, settings, and badges."],
      ["Analytics and cookies", "Analytics is disabled unless you allow it in the privacy choices dialog. Local storage supports preferences and offline game progress."],
      ["Children's privacy", "The service is general-audience and family-friendly. Child-friendly game modes do not require a child to provide direct contact information."],
    ],
    links: [
      ["/terms", "Read the terms of service"],
      ["/about", "Learn about the games"],
      ["/", "Return to the games"],
    ],
    schemaType: "WebPage",
  },
  {
    route: "/account-deletion",
    title: "Delete Your Account and Data | Play Brain Games . Online",
    description:
      "Request deletion of your Play Brain Games account and associated game and profile data.",
    heading: "Delete Your Account and Data",
    intro:
      "You can permanently delete your Play Brain Games account and associated server data from the app's Account page. Sign in to the account you want deleted, then confirm the deletion request.",
    sections: [
      ["What will be deleted", "Your account identity, profile, game history, statistics, badges, and related challenge records will be removed from our servers."],
      ["Local app data", "The deletion flow clears local app data on the device used to submit the request. Clear app storage on any other devices to remove locally saved copies there."],
      ["Can't sign in?", "Email support@playbraingames.online with an account deletion request. We may need to verify account ownership before processing it."],
    ],
    links: [
      ["/privacy", "Read the Privacy Policy"],
      ["/profile", "Open the Account page"],
    ],
    schemaType: "WebPage",
  },
  {
    route: "/terms",
    title: "Terms of Service | Play Brain Games . Online",
    description:
      "Read the terms for using Play Brain Games . Online, including guest play, accounts, family-friendly use, acceptable behavior, and game content.",
    heading: "Terms of Service",
    intro:
      "These terms describe the rules for using Play Brain Games . Online, including its Sudoku, Memory Match, Jigsaw, Word Search, Minesweeper, Slide Puzzle, 2048, Jumble Words, Snake, Maze, Pipe Connect, Ball Roll, Maths Operator, Light Connect, Aptitude, Box Push, Liquid Tube, Ball Sort, Number Sums, Nonogram, Find the Number, Solitaire, Spider Solitaire, FreeCell Solitaire, Pyramid Solitaire, Tripeaks Solitaire, Crescent Solitaire, Color Loops, Color Fill, Color Balls, Tens, Crossword, Number Search, Number Path, Color Connect, Mastermind, Typing Rush, Shikaku, Ring Sort, Traffic Jam, Parking Lot, Animal Escape, Odd Images, Memory Order, Mahjong Solitaire, and Science, Maths & GK quizzes, accounts, challenges, and virtual rewards.",
    sections: [
      ["Using the service", "By using the games, you agree to these terms. The service is general-audience and family-friendly, with optional child-friendly modes."],
      ["Fair play", "Do not use bots or automated tools to manipulate scores, disrupt the service, impersonate another user, or violate applicable laws."],
      ["Virtual items and game content", "Gems have no real-world monetary value. Puzzles, boards, themes, graphics, and code are owned by or licensed to the service."],
    ],
    links: [
      ["/privacy", "Read the privacy policy"],
      ["/about", "Learn about the games"],
      ["/", "Return to the games"],
    ],
    schemaType: "WebPage",
  },
  {
    route: "/word-search",
    title: "Word Search Puzzles Online Free | Play Brain Games . Online",
    description:
      "Play free Word Search puzzles with four difficulties, themed word lists, daily challenges, and friend duels. Find every hidden word online.",
    heading: "Word Search Puzzles Online",
    intro:
      "Words hide in straight lines inside a letter grid — across, down, and on harder levels diagonally and backwards. Pick a theme and difficulty, then drag from a word's first letter to its last.",
    sections: [
      ["Four difficulty levels", "Easy (6×6, 6 words) and Medium (8×8, 8 words) hide words only left-to-right and top-to-bottom. Hard (12×12, 10 words) adds diagonals, and Expert (14×14, 12 words) also includes backwards words."],
      ["Themed word lists", "Animals, food, space, ocean, and icon-set themes each have their own word list, so every puzzle feels different even at the same difficulty."],
      ["How scoring works", "Points reflect the difficulty, your completion time, how many tries it took, and hints used. You get up to two hints per game, and finishing awards XP and gems."],
      ["Daily and friend challenges", "The daily Word Search challenge gives everyone the same shared puzzle each day. You can also challenge a friend to compare scores on the same words."],
      ["Play as a guest or save progress", "Start a puzzle without an account. Optional Google sign-in connects your results, stats, and streaks to a profile across devices."],
      ["Word search solving tips", "Scan diagonally as well as horizontally and vertically — most players miss diagonal words. Look for rare letters first (Q, Z, X) since they anchor longer words. Circle found words immediately to avoid re-scanning."],
      ["Themes and difficulty", "Word lists are themed (animals, food, travel and more) and grid sizes grow with difficulty. Longer words hide in plain sight — check backwards and diagonally too."],
    ],
    faq: [
      ["Is Word Search free?", "Yes — all themes, grid sizes, and difficulties are free, including the daily challenge."],
      ["Do words appear backwards?", "Yes — words can run in any direction, including backwards and diagonally. Always check every direction from a rare letter."],
      ["How is Word Search scored?", "Points reward speed and accuracy — finding all words quickly with few wrong taps scores highest."],
    ],
    links: [
      ["/word-search-challenge", "Play today's Word Search challenge"],
      ["/leaderboard/word-search/", "View the Word Search leaderboard"],
      ["/guides", "Read the puzzle guides"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/word-search-challenge",
    title: "Daily Word Search Challenge | Play Brain Games . Online",
    description:
      "Play today's shared Word Search puzzle, earn points for speed and accuracy, and compare your score on the daily leaderboard.",
    heading: "Daily Word Search Challenge",
    intro:
      "Everyone gets the same themed word puzzle each day, refreshed at 00:00 UTC. Find every hidden word and post your score.",
    sections: [
      ["One shared puzzle each day", "The daily Word Search challenge uses the same grid, theme, and word list for every player on that date."],
      ["Score by speed and accuracy", "Points reflect the difficulty, completion time, tries, and hints used, so a clean fast run ranks higher."],
      ["Compare with other players", "The daily leaderboard shows completion times and points, and you can return tomorrow to build a streak."],
    ],
    links: [
      ["/word-search", "Play Word Search puzzles"],
      ["/leaderboard/word-search/", "View the Word Search leaderboard"],
      ["/guides", "Read the Word Search guide"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/jigsaw-challenges",
    title: "Jigsaw Friend Challenges | Play Brain Games . Online",
    description:
      "Create a Jigsaw picture challenge, share an invite link, and compare completion points with a friend on the same puzzle.",
    heading: "Jigsaw Friend Challenges",
    intro:
      "Pick a picture and board size, then send a friend an invite link. Whoever finishes with more points wins bonus gems.",
    sections: [
      ["How friend challenges work", "Create a challenge for a specific friend or share an open invite link. Both players solve the same picture puzzle, then results are compared."],
      ["What decides the winner", "Points are based on board size, completion time, moves, and tips used. The higher score earns 10 bonus gems; a tie rewards both players."],
      ["Challenge history", "Your pending, active, and completed Jigsaw challenges are listed here so you can accept, decline, or replay them."],
    ],
    links: [
      ["/jigsaw", "Play a Jigsaw puzzle"],
      ["/jigsaw-challenge", "Try today's daily Jigsaw"],
      ["/leaderboard/jigsaw/", "View the Jigsaw leaderboard"],
      ["/challenges", "See all game challenges"],
    ],
    schemaType: "CollectionPage",
  },
  {
    route: "/leaderboard/jigsaw",
    title: "Jigsaw Leaderboard | Play Brain Games . Online",
    description:
      "Compare all-time Jigsaw puzzle scores across 2×2, 3×3, 4×4, and 5×5 boards.",
    heading: "Jigsaw Leaderboard",
    intro:
      "See the players with the highest combined points across completed Jigsaw picture puzzles of every board size.",
    sections: [
      ["Scores across every board", "Points from completed 2×2, 3×3, 4×4, and 5×5 Jigsaw puzzles count toward this all-time board."],
      ["Compare all games", "The all-games leaderboard also includes every other game's scores from weekly, monthly, and all-time results."],
    ],
    links: [
      ["/leaderboard/", "View the all-games leaderboard"],
      ["/leaderboard/sudoku/", "View the Sudoku leaderboard"],
      ["/jigsaw", "Play a Jigsaw puzzle"],
    ],
    schemaType: "CollectionPage",
  },
  {
    route: "/leaderboard/word-search",
    title: "Word Search Leaderboard | Play Brain Games . Online",
    description:
      "Compare all-time Word Search scores across Easy, Medium, Hard, and Expert difficulties and every theme.",
    heading: "Word Search Leaderboard",
    intro:
      "See the players with the highest combined points across completed Word Search games of every difficulty.",
    sections: [
      ["Scores across every difficulty", "Points from completed Easy, Medium, Hard, and Expert Word Search games count toward this all-time board."],
      ["Compare all games", "The all-games leaderboard also includes every other game's scores from weekly, monthly, and all-time results."],
    ],
    links: [
      ["/leaderboard/", "View the all-games leaderboard"],
      ["/leaderboard/jigsaw/", "View the Jigsaw leaderboard"],
      ["/word-search", "Play Word Search"],
    ],
    schemaType: "CollectionPage",
  },
  {
    route: "/minesweeper",
    title: "Minesweeper Online Free | Clear the Minefield",
    description:
      "Play free Minesweeper online with Easy, Medium, Hard, and Expert boards. Read the numbers, flag the mines, and clear the field before three mistakes.",
    heading: "Minesweeper Online Free",
    intro:
      "A mine hides under every covered cell. Reveal safe squares and use the numbers — each shows how many mines touch that cell — to work out where the mines are before you hit one.",
    sections: [
      ["Four board sizes", "Easy is a gentle 6×6 board with 5 mines, Medium is 8×8 with 12, Hard is 12×12 with 24, and Expert is 14×14 with 34 mines for experienced players."],
      ["How the numbers work", "Each revealed number counts the mines in the eight surrounding cells. A 1 means exactly one neighbour is a mine; a 0 means the whole neighbourhood is safe and reveals automatically."],
      ["Flag suspicious mines", "Switch to flag mode to mark cells you believe contain mines. Flags help you keep track, but the real skill is reading the number patterns."],
      ["Mistakes and hints", "You can afford up to three wrong reveals per game, and two hints that highlight a safe cell. Finishing with fewer mistakes and hints scores higher."],
      ["Daily challenge and leaderboards", "The daily Minesweeper challenge gives everyone the same minefield each day. Completed games earn points, XP, and gems, and feed the Minesweeper leaderboard."],
      ["Play as a guest or save progress", "Start a game without an account. Optional Google sign-in connects your results, stats, and streaks to a profile across devices."],
      ["Minesweeper number patterns", "Learn the classic patterns: a 1-2-1 row means the middle cell is safe, and adjacent clues sharing cells often reveal forced mines. Chord (clicking a satisfied number) to clear neighbours quickly."],
      ["Flagging strategy", "Flag only when confident — flags are a memory aid, not a requirement. On Expert boards, pattern recognition matters more than clicking every cell."],
    ],
    faq: [
      ["Is Minesweeper free?", "Yes — all board sizes are free, plus a daily challenge and friend duels."],
      ["How many mistakes can I make?", "Each game allows up to three wrong reveals. Hints highlight a safe cell when you're stuck."],
      ["What board size should beginners pick?", "Start with Easy (6×6, 5 mines) to learn the number patterns, then move up as your flagging and chording improve."],
    ],
    links: [
      ["/minesweeper-challenge", "Play today's Minesweeper challenge"],
      ["/leaderboard/minesweeper/", "View the Minesweeper leaderboard"],
      ["/guides", "Read the puzzle guides"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/minesweeper-challenge",
    title: "Daily Minesweeper Challenge | Play Brain Games . Online",
    description:
      "Play today's shared Minesweeper minefield, clear it with as few mistakes as possible, and compare your score on the daily leaderboard.",
    heading: "Daily Minesweeper Challenge",
    intro:
      "Everyone gets the same minefield each day, refreshed at 00:00 UTC. Clear every safe cell and post your score.",
    sections: [
      ["One shared minefield each day", "The daily Minesweeper challenge uses the same board and mine placement for every player on that date."],
      ["Score by mistakes and time", "Points reflect how cleanly and quickly you clear the field — fewer mistakes and hints mean a higher score."],
      ["Compare with other players", "The daily leaderboard shows completion times and points so you can benchmark your sweep."],
    ],
    links: [
      ["/minesweeper", "Play Minesweeper puzzles"],
      ["/leaderboard/minesweeper/", "View the Minesweeper leaderboard"],
      ["/guides", "Read the puzzle guides"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/slide-puzzle",
    title: "Slide Puzzle Online Free | 15-Puzzle & More",
    description:
      "Play free Slide Puzzles online with 2×2 to 5×5 boards and number, alphabet, or picture tiles. Slide tiles into order and beat the par time.",
    heading: "Slide Puzzle Online Free",
    intro:
      "One empty space, a grid of tiles, and one goal: slide the tiles until they sit in order. Choose your board size and tile style, then race the par time.",
    sections: [
      ["Four board sizes", "2×2 (3 tiles) is a warm-up, 3×3 (8 tiles) is the classic, 4×4 (15 tiles) is the famous 15-puzzle, and 5×5 (24 tiles) is a serious challenge."],
      ["Tile styles", "Play with numbers, letters of the alphabet, or picture tiles that use your selected image theme. Changing the style starts a fresh puzzle."],
      ["How scoring works", "Points reward a low move count and fast completion relative to the board's par moves and par time. Up to three hints are available per game."],
      ["Daily challenge and leaderboards", "The daily Slide Puzzle challenge gives everyone the same scrambled board each day. Completed games earn points, XP, and gems and feed the Slide Puzzle leaderboard."],
      ["Play as a guest or save progress", "Start a puzzle without an account. Optional Google sign-in connects your results, stats, and streaks to a profile across devices."],
      ["Slide puzzle solving techniques", "Solve row by row from a corner, parking the solved strip and working the next. Rotating the board mentally helps — sometimes solving from a different corner is easier. Use undo to recover from bad moves."],
      ["Tile styles", "Tiles can show numbers, letters, or pictures from icon themes — picture mode can make patterns easier to read than numbers."],
    ],
    faq: [
      ["Is Slide Puzzle free?", "Yes — all board sizes and tile styles are free to play."],
      ["What is the hardest Slide Puzzle level?", "Expert is the 5×5 board — the classic 15-puzzle. Plan several moves ahead and keep the empty space near your target row."],
      ["Can I undo moves?", "Yes — unlimited undo is available, plus reset to restart the same shuffle."],
    ],
    links: [
      ["/slide-puzzle-challenge", "Play today's Slide Puzzle challenge"],
      ["/leaderboard/slide-puzzle/", "View the Slide Puzzle leaderboard"],
      ["/themes", "Browse picture themes"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/slide-puzzle-challenge",
    title: "Daily Slide Puzzle Challenge | Play Brain Games . Online",
    description:
      "Solve today's shared Slide Puzzle board, finish in as few moves and as little time as possible, and compare your score.",
    heading: "Daily Slide Puzzle Challenge",
    intro:
      "Everyone gets the same scrambled board each day, refreshed at 00:00 UTC. Slide the tiles into order and post your score.",
    sections: [
      ["One shared board each day", "The daily Slide Puzzle challenge uses the same board size, scramble, and tile style for every player on that date."],
      ["Score by moves and time", "Points reward efficient solves — fewer moves and a faster finish than the par target score higher."],
      ["Compare with other players", "The daily leaderboard shows completion times and points so you can benchmark your sliding."],
    ],
    links: [
      ["/slide-puzzle", "Play Slide Puzzles"],
      ["/leaderboard/slide-puzzle/", "View the Slide Puzzle leaderboard"],
      ["/guides", "Read the puzzle guides"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/game-2048",
    title: "Play 2048 Online Free | Merge Tiles on 3×3 to 6×6",
    description:
      "Play free 2048 online with 3×3, 4×4, 5×5, and 6×6 boards. Slide and merge numbered tiles, reach the target tile, and climb the leaderboard.",
    heading: "Play 2048 Online Free",
    intro:
      "Every move slides all tiles toward one edge and equal tiles merge into their double. Build the highest tile you can before the board fills up.",
    sections: [
      ["Four board sizes", "3×3 (Easy) is a quick warm-up, 4×4 (Medium) is the classic board, 5×5 (Hard) is a marathon, and 6×6 (Expert) gives you room to plan long-term."],
      ["How scoring works", "Points reward your highest tile combined with speed and move efficiency — bigger merges and faster finishes earn more. Completing a game awards XP and gems scaled by board size."],
      ["Daily challenge and duels", "The daily 2048 challenge gives everyone the same starting board each day, and you can challenge friends to beat your score head-to-head."],
      ["Play as a guest or save progress", "Start a game without an account. Optional Google sign-in connects your results, stats, and streaks to a profile across devices."],
      ["2048 strategy basics", "Keep your largest tile in a corner and build a snake pattern along the edges. Never move away from your corner unless forced. Merge small tiles early and avoid scattering your big tiles."],
      ["When to use undo", "Undo is available — use it when a swipe strands a high tile. On larger boards (5×5, 6×6) the extra space rewards careful planning over speed."],
    ],
    faq: [
      ["Is 2048 free?", "Yes — all board sizes are free, with daily challenges and friend challenges."],
      ["What is the target tile?", "The target grows with board size — bigger boards aim for higher tiles and pay more points."],
      ["How do I get a high score?", "Corner strategy plus patience: never chase merges in the middle, and keep one escape row and column open."],
    ],
    links: [
      ["/game-2048-challenge", "Play today's 2048 challenge"],
      ["/leaderboard/game-2048/", "View the 2048 leaderboard"],
      ["/guides", "Read the 2048 guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/game-2048-challenge",
    title: "Daily 2048 Challenge | Play Brain Games . Online",
    description:
      "Play today's shared 2048 board, reach the highest tile you can, and compare your score with every other player on the daily leaderboard.",
    heading: "Daily 2048 Challenge",
    intro:
      "Everyone gets the same starting board each day, refreshed at 00:00 UTC. Merge tiles, reach the target, and post your score.",
    sections: [
      ["One shared board each day", "The daily 2048 challenge uses the same board size and starting tiles for every player on that date."],
      ["Score by tile and speed", "Points reward your highest tile plus fast, efficient play, so a big merge streak ranks higher."],
      ["Compare with other players", "The daily leaderboard shows scores and completion times so you can benchmark your merging."],
    ],
    links: [
      ["/game-2048", "Play 2048"],
      ["/leaderboard/game-2048/", "View the 2048 leaderboard"],
      ["/guides", "Read the 2048 guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/jumble",
    title: "Play Jumble Words Online Free | Unscramble Words Across 4 Levels",
    description:
      "Play free Jumble Words online. Unscramble jumbled English letters into real words across Easy, Medium, Hard, and Expert levels — with daily challenges and duels.",
    heading: "Play Jumble Words Online Free",
    intro:
      "Every round hides real English words behind shuffled letters. Tap the tiles to rebuild each word, then check your answer before moving on.",
    sections: [
      ["Four levels of vocabulary", "Easy deals 5 short everyday words, Medium 8, Hard 10 medium-length words, and Expert 12 long vocabulary words — your Game Mode controls which levels appear."],
      ["Retry skipped words", "Stuck on a scramble? Skip it and keep going — every skipped word can be retried before the round closes, so nothing is lost."],
      ["How scoring works", "Points scale with the level base, your accuracy, completion speed, and how few wrong attempts you make. Completing a round awards XP and gems scaled by level."],
      ["Daily challenge and duels", "The daily Jumble Words challenge gives everyone the same word set each day, and you can challenge friends to beat your score head-to-head."],
      ["Jumble word techniques", "Look for common prefixes and suffixes first (-ing, -tion, un-, re-). vowels anchor most English words — try placing A, E, I, O, U early. Use the hint tiles to reveal letters when stuck."],
      ["Puzzle variety", "Jumbles come from themed word packs with increasing scramble difficulty. Shorter words are quickest; longer ones reward systematic letter placement."],
    ],
    faq: [
      ["Is Jumble Words free?", "Yes — all word packs and difficulties are free to play."],
      ["How do hints work in Jumble?", "Hints reveal letters of the target word, narrowing the search — use them when a scramble stalls."],
    ],
    links: [
      ["/jumble-challenge", "Play today's Jumble Words challenge"],
      ["/leaderboard/jumble/", "View the Jumble Words leaderboard"],
      ["/guides", "Read the Jumble Words guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/jumble-challenge",
    title: "Daily Jumble Words Challenge | Play Brain Games . Online",
    description:
      "Play today's shared Jumble Words round — the same word set for every player — and compare your score on the daily leaderboard.",
    heading: "Daily Jumble Words Challenge",
    intro:
      "Everyone gets the same jumbled word set each day, refreshed at 00:00 UTC. Unscramble every word and post your score.",
    sections: [
      ["One shared word set each day", "The daily Jumble Words challenge deals the same words and scramble to every player on that date."],
      ["Score by accuracy and speed", "Points reward correct answers, fast finishes, and few wrong attempts, so a clean run ranks higher."],
      ["Compare with other players", "The daily leaderboard shows scores and completion times so you can benchmark your anagram skills."],
    ],
    links: [
      ["/jumble", "Play Jumble Words"],
      ["/leaderboard/jumble/", "View the Jumble Words leaderboard"],
      ["/guides", "Read the Jumble Words guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/snake",
    title: "Play Snake Online Free | Classic Nokia Snake Across 4 Levels",
    description:
      "Play free Snake online. Steer the classic Nokia-style snake to eat apples for as long as you can across Easy, Medium, Hard, and Expert levels — with daily challenges and duels.",
    heading: "Play Snake Online Free",
    intro:
      "Every apple makes the snake longer. Guide it across the grid without hitting a wall or your own tail — the run only ends when you crash.",
    sections: [
      ["Four levels of speed and size", "Easy runs a calm 12×12 board, Medium a 14×14, Hard a fast 16×16, and Expert an 18×18 — apples are unlimited on every level, and your Game Mode controls which levels appear."],
      ["Keyboard, swipe, or on-screen pad", "Arrow keys or WASD on desktop, swipe on touch screens, or the on-screen direction pad — pick whichever feels natural."],
      ["How scoring works", "Points scale with the level base, apples eaten, survival speed, and turn efficiency. Finishing a run awards XP and gems scaled by level."],
      ["Daily challenge and duels", "The daily Snake challenge gives everyone the same food sequence each day, and you can challenge friends to beat your score head-to-head."],
      ["Snake survival tips", "Plan your route before moving — the snake can't stop. Keep the tail path open so you never trap yourself. On faster speeds, shorter safe loops beat risky shortcuts."],
      ["Speed and scoring", "Food grows the snake and score; speed levels increase as you eat. Longer survival and higher scores feed the leaderboard."],
    ],
    faq: [
      ["Is Snake free?", "Yes — all speed levels are free, plus daily challenges."],
      ["How do I get a high Snake score?", "Stay in open space, avoid hugging walls, and never let the tail get boxed in — survival time is the main score driver."],
    ],
    links: [
      ["/snake-challenge", "Play today's Snake challenge"],
      ["/leaderboard/snake/", "View the Snake leaderboard"],
      ["/guides", "Read the Snake guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/snake-challenge",
    title: "Daily Snake Challenge | Play Brain Games . Online",
    description:
      "Play today's shared Snake round — the same food sequence for every player — and compare your score on the daily leaderboard.",
    heading: "Daily Snake Challenge",
    intro:
      "Everyone gets the same food sequence each day, refreshed at 00:00 UTC. Eat as many as you can and post your score.",
    sections: [
      ["One shared food trail each day", "The daily Snake challenge places the same food sequence for every player on that date."],
      ["Score by food and speed", "Points reward food eaten, fast finishes, and few wasted turns, so a clean run ranks higher."],
      ["Compare with other players", "The daily leaderboard shows scores and completion times so you can benchmark your reflexes."],
    ],
    links: [
      ["/snake", "Play Snake"],
      ["/leaderboard/snake/", "View the Snake leaderboard"],
      ["/guides", "Read the Snake guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/pipe-connect",
    title: "Play Pipe Connect Online Free | Rotate Pipes to Connect Inlet to Outlet",
    description:
      "Play free Pipe Connect online — the classic Netwalk puzzle. Rotate pipe tiles until water flows from the inlet to the outlet across Easy, Medium, Hard, and Expert boards, with daily challenges and duels.",
    heading: "Play Pipe Connect Online Free",
    intro:
      "Every tile hides a section of pipe. Tap to rotate it a quarter-turn at a time until the openings form one continuous line from inlet to outlet.",
    sections: [
      ["Four board sizes", "Easy runs a tidy 4×4 board, Medium a 5×5, Hard a 6×6, and Expert a tricky 7×7 — your Game Mode controls which levels appear."],
      ["Rotate, don't rearrange", "Tiles never move — only their orientation changes. Straights, elbows, and crosses each need the right quarter-turn."],
      ["How scoring works", "Points scale with the level base, solve speed against par time, and rotation efficiency. Solved boards award XP and gems scaled by level."],
      ["Daily challenge and duels", "The daily Pipe Connect challenge gives everyone the same pipeline seed each day, and you can challenge friends to beat your score head-to-head."],
      ["Pipe Connect basics", "Rotate pipe pieces to connect the network from source to every outlet. Start from the source and work outward — connected segments glow, showing your progress."],
      ["Planning ahead", "Before rotating, trace the path each pipe needs. Dead ends waste moves; look for pieces that can serve two connections at once."],
    ],
    faq: [
      ["Is Pipe Connect free?", "Yes — all levels are free, with daily challenges and duels."],
      ["What do the colored pipes mean?", "Each pipe carries a resource type; connect matching endpoints so every outlet receives its colour."],
    ],
    links: [
      ["/pipe-connect-challenge", "Play today's Pipe Connect challenge"],
      ["/leaderboard/pipe-connect/", "View the Pipe Connect leaderboard"],
      ["/guides", "Read the Pipe Connect guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/pipe-connect-challenge",
    title: "Daily Pipe Connect Challenge | Play Brain Games . Online",
    description:
      "Play today's shared Pipe Connect board — the same pipeline for every player — and compare your score on the daily leaderboard.",
    heading: "Daily Pipe Connect Challenge",
    intro:
      "Everyone gets the same pipeline seed each day, refreshed at 00:00 UTC. Connect the inlet to the outlet and post your score.",
    sections: [
      ["One shared pipeline each day", "The daily Pipe Connect challenge gives every player the same board layout and tile rotations."],
      ["Score by speed and efficiency", "Points reward fast solves and few wasted rotations, so a clean run ranks higher."],
      ["Compare with other players", "The daily leaderboard shows scores and completion times so you can benchmark your pipe skills."],
    ],
    links: [
      ["/pipe-connect", "Play Pipe Connect"],
      ["/leaderboard/pipe-connect/", "View the Pipe Connect leaderboard"],
      ["/guides", "Read the Pipe Connect guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/odd-images",
    title: "Odd Images Game Online Free | Spot the Different Picture",
    description:
      "Play free Odd Images puzzles online. Find the one different image in grids from 3×3 to 6×6 across Easy, Medium, Hard, and Expert levels.",
    heading: "Odd Images Game Online Free",
    intro:
      "Every round shows a grid filled with matching images and exactly one odd image. Tap the different picture to move to the next question.",
    sections: [
      ["Four levels that scale", "Easy uses a 3×3 grid with 5 questions, Medium a 4×4 grid with 8 questions, Hard a 5×5 grid with 10 questions, and Expert a 6×6 grid with 12 questions."],
      ["How scoring works", "Points combine the level base with your accuracy and a speed bonus for finishing under the par time. Every correct pick counts toward your score."],
      ["Resume a puzzle later", "An unfinished Odd Images round is saved in your browser, so you can resume where you left off or start a fresh grid set."],
      ["Play as a guest or save progress", "Start a puzzle without an account. Optional Google sign-in connects your results, stats, and streaks to a profile across devices."],
      ["Odd image spotting", "The odd one out usually differs in one attribute — colour, orientation, size, or detail. Scan systematically row by row and compare each tile against its neighbours rather than the whole grid at once."],
      ["Pace vs accuracy", "Larger grids reward a steady rhythm. When stuck, re-check tiles that share attributes — the odd one often shares everything except one subtle feature."],
    ],
    faq: [
      ["Is Odd Images free?", "Yes — all levels are free to play."],
      ["How are Odd Images scored?", "Points reward speed and correct picks — wrong taps cost time and points."],
    ],
    links: [
      ["/leaderboard/odd-images/", "View the Odd Images leaderboard"],
      ["/odd-images-challenge", "Play today's Odd Images challenge"],
      ["/themes", "Browse picture themes"],
      ["/guides", "Read the Odd Images guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/odd-images-challenge",
    title: "Daily Odd Images Challenge | Play Brain Games . Online",
    description:
      "Play today's shared Odd Images puzzle, find the odd image in the same grid as every player, and compare your score on the daily leaderboard.",
    heading: "Daily Odd Images Challenge",
    intro:
      "Everyone gets the same image grid and level each day, refreshed at 00:00 UTC. Find every odd image and post your score.",
    sections: [
      ["One shared grid each day", "The daily Odd Images challenge uses the same level, picture theme, grid size, and seed for every player on that date."],
      ["Score by accuracy and speed", "Points reward correct picks and a faster finish relative to the level's par time, so clean scanning ranks higher."],
      ["Compare with other players", "The daily leaderboard shows completion times and points, and you can return tomorrow to build a streak."],
    ],
    links: [
      ["/odd-images", "Play Odd Images puzzles"],
      ["/leaderboard/odd-images/", "View the Odd Images leaderboard"],
      ["/guides", "Read the Odd Images guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/memory-order",
    title: "Memory Order Game Online Free | Recall the Image Sequence",
    description:
      "Play free Memory Order puzzles online. Choose themed images or random colors, numbers, or letters, watch them flash in order, then tap them back in the same sequence across Easy, Medium, Hard, and Expert levels.",
    heading: "Memory Order Game Online Free",
    intro:
      "Choose themed images or random colors, numbers, or letters. Each round flashes the sequence one by one for a few seconds — then the tiles shuffle and you tap them back in the exact order you saw.",
    sections: [
      ["Four levels that scale", "Easy shows 4 images for 12 seconds over 3 rounds, Medium 5 images for 10 seconds over 4, Hard 6 images for 9 seconds over 5, and Expert 8 images for 8 seconds over 6."],
      ["How scoring works", "Points combine the level base with correct sequences and a speed bonus for finishing under the par time. Hints are available if you lose the thread."],
      ["Daily and friend challenges", "The daily Memory Order challenge deals the same sequence to every player each day. You can also challenge a friend head-to-head."],
      ["Play as a guest or save progress", "Start a round without an account. Optional Google sign-in connects your results, stats, and streaks to a profile across devices."],
      ["Memory order techniques", "Watch the sequence twice before repeating — chunk long sequences into groups of three or four. Subvocalise the pattern ('left, up, right') to anchor it in memory."],
      ["Sequence length", "Sequences grow longer with level. The key skill is rehearsal — repeat the pattern mentally while it plays."],
    ],
    faq: [
      ["Is Memory Order free?", "Yes — all sequence lengths are free to play."],
      ["How can I remember longer sequences?", "Chunk the pattern into small groups and attach a verbal or visual cue to each chunk — pure rote repetition fades quickly."],
    ],
    links: [
      ["/leaderboard/memory-order/", "View the Memory Order leaderboard"],
      ["/memory-order-challenge", "Play today's Memory Order challenge"],
      ["/themes", "Browse picture themes"],
      ["/guides", "Read the Memory Order guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/memory-order-challenge",
    title: "Daily Memory Order Challenge | Play Brain Games . Online",
    description:
      "Play today's shared Memory Order sequence — the same images in the same order for every player — and compare your score on the daily leaderboard.",
    heading: "Daily Memory Order Challenge",
    intro:
      "Everyone memorises the same image sequence each day, refreshed at 00:00 UTC. Recall it perfectly and post your score.",
    sections: [
      ["One shared sequence each day", "The daily Memory Order challenge uses the same level, theme, sequence, and seed for every player on that date."],
      ["Score by accuracy and speed", "Points reward correct sequences and a faster finish relative to the level's par time, so clean recall ranks higher."],
      ["Compare with other players", "The daily leaderboard shows completion times and points, and you can return tomorrow to build a streak."],
    ],
    links: [
      ["/memory-order", "Play Memory Order"],
      ["/leaderboard/memory-order/", "View the Memory Order leaderboard"],
      ["/guides", "Read the Memory Order guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/mahjong",
    title: "Mahjong Solitaire Online Free | Match the Tiles",
    description:
      "Play free Mahjong Solitaire online. Clear stacked tile layouts by matching identical free pairs across Easy, Medium, Hard, and Expert levels — with daily challenges, duels, and leaderboards.",
    heading: "Mahjong Solitaire Online Free",
    intro:
      "A pyramid of face tiles is stacked in layers. A tile can be picked only when nothing sits on top of it and neither side neighbour is still in play — match two identical free tiles to remove them and clear the board.",
    sections: [
      ["Four layouts that scale", "Easy deals a 48-tile two-layer board (Kids), Medium and Hard add a third layer, and Expert stacks five layers of 180 tiles (Adult). Hints are limited per level."],
      ["How scoring works", "Points start from a level base and adjust for completion and speed — faster clears earn more, while hints and undos reduce efficiency. XP and gems scale with the level."],
      ["Daily and friend challenges", "The daily Mahjong challenge deals the same seeded layout to every player each day. You can also challenge a friend head-to-head on the same board."],
      ["Play as a guest or save progress", "Start a round without an account. Optional Google sign-in connects your results, stats, and streaks to a profile across devices."],
      ["Mahjong solitaire tips", "Always check for free pairs before moving tiles — removing the wrong pair can deadlock the board. Tiles slide left or up only when space allows, so plan removals that open new lanes."],
      ["Layout and levels", "Layouts grow in complexity across levels. Undo is available when a deal looks unwinnable — use it rather than restarting."],
    ],
    faq: [
      ["Is Mahjong free?", "Yes — all layouts and levels are free, with daily challenges."],
      ["What are free pairs?", "Identical tiles are only removable when nothing blocks them — a tile is free when its left and top sides are open."],
    ],
    links: [
      ["/leaderboard/mahjong/", "View the Mahjong leaderboard"],
      ["/mahjong-challenge", "Play today's Mahjong challenge"],
      ["/guides", "Read the Mahjong guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/mahjong-challenge",
    title: "Daily Mahjong Solitaire Challenge | Play Brain Games . Online",
    description:
      "Play today's shared Mahjong Solitaire layout — the same seeded tile arrangement for every player — and compare your score on the daily leaderboard.",
    heading: "Daily Mahjong Solitaire Challenge",
    intro:
      "Everyone clears the same seeded tile layout each day, refreshed at 00:00 UTC. Clear it faster and cleaner to post your score.",
    sections: [
      ["One shared layout each day", "The daily Mahjong challenge uses the same level and seed for every player on that date."],
      ["Score by speed and efficiency", "Points reward fast clears, and using fewer hints and undos keeps your efficiency bonus high."],
      ["Compare with other players", "The daily leaderboard shows completion times and points, and you can return tomorrow to build a streak."],
    ],
    links: [
      ["/mahjong", "Play Mahjong Solitaire"],
      ["/leaderboard/mahjong/", "View the Mahjong leaderboard"],
      ["/guides", "Read the Mahjong guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/quiz/science",
    title: "Science Quiz Online Free | Timed Trivia Questions",
    description:
      "Play the free Science Quiz with four levels — Easy (5 questions) to Expert (12 questions). Timed multiple-choice trivia on planets, elements, biology, and physics.",
    heading: "Science Quiz Online Free",
    intro:
      "Test your science knowledge with timed multiple-choice questions across four levels. Answer quickly and accurately to maximise points, XP, and gems.",
    sections: [
      ["Four levels of difficulty", "Easy asks 5 questions in 2 minutes, Medium 8 in 3 minutes, Hard 10 in 4 minutes, and Expert 12 in 5 minutes. Higher levels have bigger point bases."],
      ["How scoring works", "Points combine a level base with your accuracy and a speed bonus for finishing under the par time. Every correct answer counts; skipped questions score nothing."],
      ["What you'll be asked", "Questions cover chemistry, biology, physics, astronomy, and earth science — from everyday facts to expert-level detail."],
      ["Daily challenge and leaderboards", "The daily Science Quiz gives everyone the same questions each day. Completed games feed the Science Quiz leaderboard."],
      ["Play as a guest or save progress", "Start a quiz without an account. Optional Google sign-in connects your results, stats, and streaks to a profile across devices."],
    ],
    faq: [
      ["Is the Science Quiz free?", "Yes — all quiz levels are free to play."],
      ["What topics does the Science Quiz cover?", "Physics, chemistry, biology, and general science facts across multiple difficulty levels."],
    ],
    links: [
      ["/quiz-challenge/science", "Play today's Science quiz challenge"],
      ["/leaderboard/science-quiz/", "View the Science Quiz leaderboard"],
      ["/quiz/maths", "Try the Maths Quiz"],
      ["/quiz/gk", "Try the GK Quiz"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/quiz/maths",
    title: "Maths Quiz Online Free | Timed Mental Maths",
    description:
      "Play the free Maths Quiz with four levels — Easy (5 questions) to Expert (12 questions). Timed arithmetic, algebra, geometry, and number-pattern questions.",
    heading: "Maths Quiz Online Free",
    intro:
      "Sharpen your mental maths with timed multiple-choice questions across four levels. Fast, accurate answers earn the most points.",
    sections: [
      ["Four levels of difficulty", "Easy asks 5 questions in 2 minutes, Medium 8 in 3 minutes, Hard 10 in 4 minutes, and Expert 12 in 5 minutes. Higher levels have bigger point bases."],
      ["How scoring works", "Points combine a level base with your accuracy and a speed bonus for finishing under the par time."],
      ["What you'll be asked", "Questions range from basic arithmetic and times tables through percentages, algebra, and geometry to quadratics, logarithms, and probability."],
      ["Daily challenge and leaderboards", "The daily Maths Quiz gives everyone the same questions each day. Completed games feed the Maths Quiz leaderboard."],
      ["Play as a guest or save progress", "Start a quiz without an account. Optional Google sign-in connects your results, stats, and streaks to a profile across devices."],
    ],
    faq: [
      ["Is the Maths Quiz free?", "Yes — all quiz levels are free to play."],
      ["What does the Maths Quiz cover?", "Arithmetic, fractions, percentages, and problem-solving questions across difficulty levels."],
    ],
    links: [
      ["/quiz-challenge/maths", "Play today's Maths quiz challenge"],
      ["/leaderboard/maths-quiz/", "View the Maths Quiz leaderboard"],
      ["/quiz/science", "Try the Science Quiz"],
      ["/quiz/gk", "Try the GK Quiz"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/quiz/gk",
    title: "GK Quiz Online Free | General Knowledge Trivia",
    description:
      "Play the free General Knowledge Quiz with four levels — Easy (5 questions) to Expert (12 questions). Timed trivia on countries, history, sports, and world facts.",
    heading: "GK Quiz Online Free",
    intro:
      "How much do you know about the world? Take the timed General Knowledge Quiz across four levels and test yourself against the clock.",
    sections: [
      ["Four levels of difficulty", "Easy asks 5 questions in 2 minutes, Medium 8 in 3 minutes, Hard 10 in 4 minutes, and Expert 12 in 5 minutes. Higher levels have bigger point bases."],
      ["How scoring works", "Points combine a level base with your accuracy and a speed bonus for finishing under the par time."],
      ["What you'll be asked", "Questions cover capitals, currencies, history, sports, science, and world records — from common facts to expert-level trivia."],
      ["Daily challenge and leaderboards", "The daily GK Quiz gives everyone the same questions each day. Completed games feed the GK Quiz leaderboard."],
      ["Play as a guest or save progress", "Start a quiz without an account. Optional Google sign-in connects your results, stats, and streaks to a profile across devices."],
    ],
    faq: [
      ["Is the GK Quiz free?", "Yes — all quiz levels are free to play."],
      ["What does the GK Quiz cover?", "General knowledge — history, geography, sports, and current affairs across difficulty levels."],
    ],
    links: [
      ["/quiz-challenge/gk", "Play today's GK quiz challenge"],
      ["/leaderboard/gk-quiz/", "View the GK Quiz leaderboard"],
      ["/quiz/science", "Try the Science Quiz"],
      ["/quiz/maths", "Try the Maths Quiz"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/quiz-challenge",
    title: "Daily Quiz Challenges | Science, Maths & GK | Play Brain Games . Online",
    description:
      "Play today's shared Science, Maths, and GK quizzes. Everyone gets the same questions and level each day — compare your score on the leaderboard.",
    heading: "Daily Quiz Challenges",
    intro:
      "Three daily quizzes — Science, Maths, and GK — each give every player the same questions and difficulty level each day, refreshed at 00:00 UTC.",
    sections: [
      ["One shared quiz per subject", "Each day picks a fixed level and question set per subject, so every player answers identical questions."],
      ["Score by accuracy and speed", "Points combine the level base with your accuracy and a speed bonus, so a fast, clean run ranks highest."],
      ["Compare with other players", "Each subject has its own daily leaderboard and all-time board, plus head-to-head quiz challenges against friends."],
    ],
    links: [
      ["/quiz-challenge/science", "Daily Science Quiz challenge"],
      ["/quiz-challenge/maths", "Daily Maths Quiz challenge"],
      ["/quiz-challenge/gk", "Daily GK Quiz challenge"],
      ["/quiz/science", "Play the Science Quiz"],
      ["/quiz/maths", "Play the Maths Quiz"],
      ["/quiz/gk", "Play the GK Quiz"],
      ["/leaderboard", "View the leaderboards"],
    ],
    schemaType: "WebApplication",
  },
  ...quizDailyChallengePages,
  {
    route: "/leaderboard/minesweeper",
    title: "Minesweeper Leaderboard | Play Brain Games . Online",
    description:
      "Compare all-time Minesweeper scores across Easy, Medium, Hard, and Expert boards.",
    heading: "Minesweeper Leaderboard",
    intro:
      "See the players with the highest combined points across completed Minesweeper games of every board size.",
    sections: [
      ["Scores across every board", "Points from completed Easy, Medium, Hard, and Expert games count toward this all-time board."],
      ["Compare all games", "The all-games leaderboard also includes every other game's scores from weekly, monthly, and all-time results."],
    ],
    links: [
      ["/leaderboard/", "View the all-games leaderboard"],
      ["/minesweeper", "Play Minesweeper"],
      ["/minesweeper-challenge", "Try today's challenge"],
    ],
    schemaType: "CollectionPage",
  },
  {
    route: "/leaderboard/slide-puzzle",
    title: "Slide Puzzle Leaderboard | Play Brain Games . Online",
    description:
      "Compare all-time Slide Puzzle scores across 2×2, 3×3, 4×4, and 5×5 boards.",
    heading: "Slide Puzzle Leaderboard",
    intro:
      "See the players with the highest combined points across completed Slide Puzzle games of every board size.",
    sections: [
      ["Scores across every board", "Points from completed 2×2, 3×3, 4×4, and 5×5 games count toward this all-time board."],
      ["Compare all games", "The all-games leaderboard also includes every other game's scores from weekly, monthly, and all-time results."],
    ],
    links: [
      ["/leaderboard/", "View the all-games leaderboard"],
      ["/slide-puzzle", "Play Slide Puzzle"],
      ["/slide-puzzle-challenge", "Try today's challenge"],
    ],
    schemaType: "CollectionPage",
  },
  {
    route: "/leaderboard/game-2048",
    title: "2048 Leaderboard | Play Brain Games . Online",
    description:
      "Compare all-time 2048 scores across 3×3, 4×4, 5×5, and 6×6 boards.",
    heading: "2048 Leaderboard",
    intro:
      "See the players with the highest combined points across completed 2048 games of every board size.",
    sections: [
      ["Scores across every board", "Points from completed 3×3, 4×4, 5×5, and 6×6 games count toward this all-time board."],
      ["Compare all games", "The all-games leaderboard also includes every other game's scores from weekly, monthly, and all-time results."],
    ],
    links: [
      ["/leaderboard/", "View the all-games leaderboard"],
      ["/game-2048", "Play 2048"],
      ["/game-2048-challenge", "Try today's challenge"],
    ],
    schemaType: "CollectionPage",
  },
  {
    route: "/leaderboard/jumble",
    title: "Jumble Words Leaderboard | Play Brain Games . Online",
    description:
      "Compare all-time Jumble Words scores across Easy, Medium, Hard, and Expert levels.",
    heading: "Jumble Words Leaderboard",
    intro:
      "See the players with the highest combined points across completed Jumble Words rounds of every level.",
    sections: [
      ["Scores across every level", "Points from completed Easy, Medium, Hard, and Expert rounds count toward this all-time board."],
      ["Compare all games", "The all-games leaderboard also includes every other game's scores from weekly, monthly, and all-time results."],
    ],
    links: [
      ["/leaderboard/", "View the all-games leaderboard"],
      ["/jumble", "Play Jumble Words"],
      ["/jumble-challenge", "Try today's challenge"],
    ],
    schemaType: "CollectionPage",
  },
  {
    route: "/leaderboard/snake",
    title: "Snake Leaderboard | Play Brain Games . Online",
    description:
      "Compare all-time Snake scores across Easy, Medium, Hard, and Expert levels.",
    heading: "Snake Leaderboard",
    intro:
      "See the players with the highest combined points across completed Snake rounds of every level.",
    sections: [
      ["Scores across every level", "Points from completed Easy, Medium, Hard, and Expert rounds count toward this all-time board."],
      ["Compare all games", "The all-games leaderboard also includes every other game's scores from weekly, monthly, and all-time results."],
    ],
    links: [
      ["/leaderboard/", "View the all-games leaderboard"],
      ["/snake", "Play Snake"],
      ["/snake-challenge", "Try today's challenge"],
    ],
    schemaType: "CollectionPage",
  },
  {
    route: "/leaderboard/pipe-connect",
    title: "Pipe Connect Leaderboard | Play Brain Games . Online",
    description:
      "Compare all-time Pipe Connect scores across Easy, Medium, Hard, and Expert levels.",
    heading: "Pipe Connect Leaderboard",
    intro:
      "See the players with the highest combined points across completed Pipe Connect boards of every level.",
    sections: [
      ["Scores across every level", "Points from completed Easy, Medium, Hard, and Expert boards count toward this all-time board."],
      ["Compare all games", "The all-games leaderboard also includes every other game's scores from weekly, monthly, and all-time results."],
    ],
    links: [
      ["/pipe-connect", "Play Pipe Connect"],
      ["/pipe-connect-challenge", "Try today's challenge"],
    ],
    schemaType: "CollectionPage",
  },
  {
    route: "/maths-operator",
    title: "Play Maths Operator Online Free | Find the Missing Operator",
    description:
      "Play free Maths Operator online — every equation shows two numbers and the answer but hides the operator. Pick +, −, × or ÷ across Easy, Medium, Hard, and Expert rounds, with daily challenges and duels.",
    heading: "Play Maths Operator Online Free",
    intro:
      "Every question shows an equation like 7 ? 5 = 12 — the operator is missing. Pick +, −, × or ÷ to make it true before moving to the next question.",
    sections: [
      ["Four question levels", "Easy runs 10 questions with only + and −, Medium 12 with small multiplication, Hard 15 with all four operators, and Expert 20 with bigger numbers — your Game Mode controls which levels appear."],
      ["One correct operator", "Every question is built so exactly one operator produces the shown answer, so there is always a unique correct pick."],
      ["How scoring works", "Points scale with the level base, accuracy, a speed bonus against par time, and a clean-round bonus for few wrong guesses. Rounds award XP and gems scaled by level."],
      ["Daily challenge and duels", "The daily Maths Operator challenge gives everyone the same seeded equations each day, and you can challenge friends to beat your score head-to-head."],
      ["Maths operator tactics", "Look for equations that can be balanced by one move. Prioritise rows and columns close to a solution — nearly-correct lines often resolve with a single swap."],
      ["Number sense", "Mental arithmetic shortcuts (making tens, halving) speed up evaluation. On harder grids, check all four directions before committing a move."],
    ],
    faq: [
      ["Is Maths Operator free?", "Yes — all difficulties are free, with daily challenges and duels."],
      ["How is Maths Operator scored?", "Points reward speed and move efficiency — solving with fewer swaps scores higher."],
    ],
    links: [
      ["/maths-operator-challenge", "Play today's Maths Operator challenge"],
      ["/leaderboard/maths-operator/", "View the Maths Operator leaderboard"],
      ["/guides", "Read the Maths Operator guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/maths-operator-challenge",
    title: "Daily Maths Operator Challenge | Play Brain Games . Online",
    description:
      "Play today's shared Maths Operator round — the same hidden-operator equations for every player — and compare your score on the daily leaderboard.",
    heading: "Daily Maths Operator Challenge",
    intro:
      "Everyone gets the same seeded equations each day, refreshed at 00:00 UTC. Find every missing operator and post your score.",
    sections: [
      ["One shared set of equations each day", "The daily Maths Operator challenge gives every player the same questions."],
      ["Score by accuracy and speed", "Points reward correct answers, fast finishes, and clean rounds with few wrong guesses."],
      ["Compare with other players", "The daily leaderboard shows scores so you can benchmark your mental math."],
    ],
    links: [
      ["/maths-operator", "Play Maths Operator"],
      ["/leaderboard/maths-operator/", "View the Maths Operator leaderboard"],
      ["/guides", "Read the Maths Operator guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/leaderboard/maths-operator",
    title: "Maths Operator Leaderboard | Play Brain Games . Online",
    description:
      "Compare all-time Maths Operator scores across Easy, Medium, Hard, and Expert levels.",
    heading: "Maths Operator Leaderboard",
    intro:
      "See the players with the highest combined points across completed Maths Operator rounds of every level.",
    sections: [
      ["Scores across every level", "Points from completed Easy, Medium, Hard, and Expert rounds count toward this all-time board."],
      ["Compare all games", "The all-games leaderboard also includes every other game's scores from weekly, monthly, and all-time results."],
    ],
    links: [
      ["/leaderboard/", "View the all-games leaderboard"],
      ["/maths-operator", "Play Maths Operator"],
      ["/maths-operator-challenge", "Try today's challenge"],
    ],
    schemaType: "CollectionPage",
  },
  {
    route: "/light-connect",
    title: "Play Light Connect Online Free | Rotate Wires to Light Every Bulb",
    description:
      "Play free Light Connect online — rotate wire tiles around a central power source until every bulb on the board glows. Easy, Medium, Hard, and Expert boards, daily challenges, and duels.",
    heading: "Play Light Connect Online Free",
    intro:
      "A power source sits at the center of the board. Rotate each wire tile a quarter-turn at a time until electricity reaches every bulb.",
    sections: [
      ["Four board sizes", "Easy runs a tidy 4×4 board with 2 bulbs, Medium a 5×5 with 3, Hard a 6×6 with 4, and Expert a tricky 7×7 with 5 — your Game Mode controls which levels appear."],
      ["One power source, many bulbs", "Unlike a single pipe path, every bulb needs its own route back to the center — plan the circuits before you start turning."],
      ["How scoring works", "Points scale with the level base, solve speed against par time, and rotation efficiency. Solved boards award XP and gems scaled by level."],
      ["Daily challenge and duels", "The daily Light Connect challenge gives everyone the same seeded board each day, and you can challenge friends to beat your score head-to-head."],
      ["Light Connect strategy", "Connect all bulbs with minimal wire length. Work from the edges inward and avoid crossing paths — plan the route before placing each segment."],
      ["Efficiency scoring", "Shorter total wire and fewer moves earn more points. Preview routes where possible before committing tiles."],
    ],
    faq: [
      ["Is Light Connect free?", "Yes — all levels are free, with daily challenges."],
      ["What is the goal in Light Connect?", "Link every bulb on the grid using the fewest tiles and shortest paths possible."],
    ],
    links: [
      ["/light-connect-challenge", "Play today's Light Connect challenge"],
      ["/leaderboard/light-connect/", "View the Light Connect leaderboard"],
      ["/guides", "Read the Light Connect guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/light-connect-challenge",
    title: "Daily Light Connect Challenge | Play Brain Games . Online",
    description:
      "Play today's shared Light Connect board — the same wire layout and bulbs for every player — and compare your score on the daily leaderboard.",
    heading: "Daily Light Connect Challenge",
    intro:
      "Everyone gets the same seeded board each day, refreshed at 00:00 UTC. Light every bulb and post your score.",
    sections: [
      ["One shared board each day", "The daily Light Connect challenge gives every player the same wires and bulb placement."],
      ["Score by speed and efficiency", "Points reward fast solves and few wasted rotations, so a clean run ranks higher."],
      ["Compare with other players", "The daily leaderboard shows scores and completion times so you can benchmark your wiring skills."],
    ],
    links: [
      ["/light-connect", "Play Light Connect"],
      ["/leaderboard/light-connect/", "View the Light Connect leaderboard"],
      ["/guides", "Read the Light Connect guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/leaderboard/light-connect",
    title: "Light Connect Leaderboard | Play Brain Games . Online",
    description:
      "Compare all-time Light Connect scores across Easy, Medium, Hard, and Expert levels.",
    heading: "Light Connect Leaderboard",
    intro:
      "See the players with the highest combined points across completed Light Connect boards of every level.",
    sections: [
      ["Scores across every level", "Points from completed Easy, Medium, Hard, and Expert boards count toward this all-time board."],
      ["Compare all games", "The all-games leaderboard also includes every other game's scores from weekly, monthly, and all-time results."],
    ],
    links: [
      ["/leaderboard/", "View the all-games leaderboard"],
      ["/light-connect", "Play Light Connect"],
      ["/light-connect-challenge", "Try today's challenge"],
    ],
    schemaType: "CollectionPage",
  },
  {
    route: "/aptitude",
    title: "Play Aptitude Quiz Online Free | Mental Math, Series & Logic",
    description:
      "Play free Aptitude online — a rapid-fire exam-style quiz mixing mental math, word problems, analogies, number series, coding-decoding, and logic. Easy, Medium, Hard, and Expert levels, daily challenges, and duels.",
    heading: "Play Aptitude Quiz Online Free",
    intro:
      "Each round mixes questions from six classic aptitude topics — the same mental toolkit used in competitive exams and job placements.",
    sections: [
      ["Four levels, growing difficulty", "Easy runs 8 questions, Medium 10, Hard 12, and Expert 15 — your Game Mode controls which levels appear."],
      ["Six question topics", "Mental Math, Word Problems, Analogies, Number Series, Coding-Decoding, and Logic — every question is labeled with its category."],
      ["How scoring works", "Points scale with the level base, accuracy, and completion speed against par time. Clean rounds award XP and gems scaled by level."],
      ["Daily challenge and duels", "The daily Aptitude challenge gives everyone the same seeded question set each day, and you can challenge friends to beat your score head-to-head."],
      ["Aptitude practice", "These puzzles test reasoning patterns — series, analogies, and logic grids. Look for the rule governing each sequence before testing options; the first plausible answer is often a distractor."],
      ["Time management", "Work systematically: identify the pattern type first, then apply it. Flag uncertain items and return rather than stalling."],
    ],
    faq: [
      ["Is Aptitude free?", "Yes — all puzzle packs are free to play."],
      ["What kinds of aptitude puzzles are there?", "Number series, verbal analogies, logic grids, and pattern recognition — each pack focuses on a reasoning skill."],
    ],
    links: [
      ["/aptitude-challenge", "Play today's Aptitude challenge"],
      ["/leaderboard/aptitude/", "View the Aptitude leaderboard"],
      ["/guides", "Read the Aptitude guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/aptitude-challenge",
    title: "Daily Aptitude Challenge | Play Brain Games . Online",
    description:
      "Play today's shared Aptitude quiz — the same seeded questions for every player — and compare your score on the daily leaderboard.",
    heading: "Daily Aptitude Challenge",
    intro:
      "Everyone gets the same seeded question set each day, refreshed at 00:00 UTC. Answer as many as you can and post your score.",
    sections: [
      ["One shared quiz each day", "The daily Aptitude challenge gives every player the same questions in the same order."],
      ["Score by accuracy and speed", "Points reward correct answers and fast completion, so a clean run ranks higher."],
      ["Compare with other players", "The daily leaderboard shows scores and completion times so you can benchmark your exam skills."],
    ],
    links: [
      ["/aptitude", "Play Aptitude"],
      ["/leaderboard/aptitude/", "View the Aptitude leaderboard"],
      ["/guides", "Read the Aptitude guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/leaderboard/aptitude",
    title: "Aptitude Leaderboard | Play Brain Games . Online",
    description:
      "Compare all-time Aptitude scores across Easy, Medium, Hard, and Expert levels.",
    heading: "Aptitude Leaderboard",
    intro:
      "See the players with the highest combined points across completed Aptitude rounds of every level.",
    sections: [
      ["Scores across every level", "Points from completed Easy, Medium, Hard, and Expert rounds count toward this all-time board."],
      ["Compare all games", "The all-games leaderboard also includes every other game's scores from weekly, monthly, and all-time results."],
    ],
    links: [
      ["/leaderboard/", "View the all-games leaderboard"],
      ["/aptitude", "Play Aptitude"],
      ["/aptitude-challenge", "Try today's challenge"],
    ],
    schemaType: "CollectionPage",
  },
  {
    route: "/box-push",
    title: "Play Box Push Online Free | Sokoban-Style Warehouse Puzzle",
    description:
      "Play free Box Push online — a Sokoban-style warehouse puzzle. Push every crate onto its target marker; you can only push, never pull. Easy, Medium, Hard, and Expert levels, daily challenges, and duels.",
    heading: "Play Box Push Online Free",
    intro:
      "A warehouse keeper pushes crates onto glowing target markers — plan every push carefully, because crates can only be pushed, never pulled.",
    sections: [
      ["Four levels, growing difficulty", "Easy runs an 8×8 floor with 2 boxes, Medium 9×9 with 3, Hard 10×10 with 4, and Expert 11×11 with 5 — your Game Mode controls which levels appear."],
      ["Push-only mechanics", "You can shove crates forward but never pull them back, so every push has to be planned — corner deadlocks are real."],
      ["How scoring works", "Points scale with the level base, completion speed against par time, and move efficiency under the par move count. Solved puzzles award XP and gems scaled by level."],
      ["Daily challenge and duels", "The daily Box Push challenge gives everyone the same seeded warehouse puzzle each day, and you can challenge friends to beat your score head-to-head."],
      ["Box Push tactics", "Plan pushes backwards from the goal — every push is permanent, so count moves before committing. Use walls to your advantage: a box against a wall can only be pushed one way."],
      ["Deadlock avoidance", "Never push a box into a corner it can't leave. If a level looks unsolvable, undo early — restart costs less than a long dead end."],
    ],
    faq: [
      ["Is Box Push free?", "Yes — all levels are free, with daily challenges."],
      ["What is the goal in Box Push?", "Push every crate onto its marked target tile using the minimum number of pushes."],
    ],
    links: [
      ["/box-push-challenge", "Play today's Box Push challenge"],
      ["/leaderboard/box-push/", "View the Box Push leaderboard"],
      ["/guides", "Read the Box Push guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/box-push-challenge",
    title: "Daily Box Push Challenge | Play Brain Games . Online",
    description:
      "Play today's shared Box Push warehouse puzzle — the same seeded layout for every player — and compare your score on the daily leaderboard.",
    heading: "Daily Box Push Challenge",
    intro:
      "Everyone gets the same seeded warehouse puzzle each day, refreshed at 00:00 UTC. Push every crate home and post your score.",
    sections: [
      ["One shared puzzle each day", "The daily Box Push challenge gives every player the same warehouse layout and crate placement."],
      ["Score by speed and efficiency", "Points reward fast completion and a low move count, so a clean solve ranks higher."],
      ["Compare with other players", "The daily leaderboard shows scores and completion times so you can benchmark your warehouse skills."],
    ],
    links: [
      ["/box-push", "Play Box Push"],
      ["/leaderboard/box-push/", "View the Box Push leaderboard"],
      ["/guides", "Read the Box Push guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/leaderboard/box-push",
    title: "Box Push Leaderboard | Play Brain Games . Online",
    description:
      "Compare all-time Box Push scores across Easy, Medium, Hard, and Expert levels.",
    heading: "Box Push Leaderboard",
    intro:
      "See the players with the highest combined points across completed Box Push puzzles of every level.",
    sections: [
      ["Scores across every level", "Points from completed Easy, Medium, Hard, and Expert puzzles count toward this all-time board."],
      ["Compare all games", "The all-games leaderboard also includes every other game's scores from weekly, monthly, and all-time results."],
    ],
    links: [
      ["/leaderboard/", "View the all-games leaderboard"],
      ["/box-push", "Play Box Push"],
      ["/box-push-challenge", "Try today's challenge"],
    ],
    schemaType: "CollectionPage",
  },
  {
    route: "/liquid-tube",
    title: "Play Liquid Tube Online Free | Water Sort Puzzle",
    description:
      "Play free Liquid Tube online — a water-sort puzzle. Pour colored liquid between test tubes until every tube holds a single color. Easy, Medium, Hard, and Expert levels, daily challenges, and duels.",
    heading: "Play Liquid Tube Online Free",
    intro:
      "Colored liquid fills a row of test tubes — pour between them until each tube holds a single color. Plan your pours carefully; matching colors and empty tubes are your only tools.",
    sections: [
      ["Four levels, growing difficulty", "Easy sorts 3 colors across 5 tubes, Medium 4 across 6, Hard 5 across 7, and Expert 6 across 8 — your Game Mode controls which levels appear."],
      ["Pour-only mechanics", "You can only pour onto a matching top color or an empty tube, and only the contiguous run on top moves — every pour order matters."],
      ["How scoring works", "Points scale with the level base, completion speed against par time, and pour efficiency under the par pour count. Solved puzzles award XP and gems scaled by level."],
      ["Daily challenge and duels", "The daily Liquid Tube challenge gives everyone the same seeded tube layout each day, and you can challenge friends to beat your score head-to-head."],
      ["Liquid Tube solving", "Treat each tube as a stack — pour only when the top colours match or the destination has room. Empty tubes are precious: never waste one on a partial pour."],
      ["Colour grouping", "Group same-coloured segments together early. Longer tubes need planning — a wrong pour can bury a needed colour under others."],
    ],
    faq: [
      ["Is Liquid Tube free?", "Yes — all levels are free, with daily challenges and duels."],
      ["What is the goal in Liquid Tube?", "Sort every coloured segment into its own tube so each tube holds a single colour."],
    ],
    links: [
      ["/liquid-tube-challenge", "Play today's Liquid Tube challenge"],
      ["/leaderboard/liquid-tube/", "View the Liquid Tube leaderboard"],
      ["/guides", "Read the Liquid Tube guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/liquid-tube-challenge",
    title: "Daily Liquid Tube Challenge | Play Brain Games . Online",
    description:
      "Play today's shared Liquid Tube puzzle — the same seeded tubes for every player — and compare your score on the daily leaderboard.",
    heading: "Daily Liquid Tube Challenge",
    intro:
      "Everyone gets the same seeded tube layout each day, refreshed at 00:00 UTC. Sort every color into its own tube and post your score.",
    sections: [
      ["One shared puzzle each day", "The daily Liquid Tube challenge gives every player the same tube layout and color mix."],
      ["Score by speed and efficiency", "Points reward fast completion and a low pour count, so a clean solve ranks higher."],
      ["Compare with other players", "The daily leaderboard shows scores and completion times so you can benchmark your sorting skills."],
    ],
    links: [
      ["/liquid-tube", "Play Liquid Tube"],
      ["/leaderboard/liquid-tube/", "View the Liquid Tube leaderboard"],
      ["/guides", "Read the Liquid Tube guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/leaderboard/liquid-tube",
    title: "Liquid Tube Leaderboard | Play Brain Games . Online",
    description:
      "Compare all-time Liquid Tube scores across Easy, Medium, Hard, and Expert levels.",
    heading: "Liquid Tube Leaderboard",
    intro:
      "See the players with the highest combined points across completed Liquid Tube puzzles of every level.",
    sections: [
      ["Scores across every level", "Points from completed Easy, Medium, Hard, and Expert puzzles count toward this all-time board."],
      ["Compare all games", "The all-games leaderboard also includes every other game's scores from weekly, monthly, and all-time results."],
    ],
    links: [
      ["/leaderboard/", "View the all-games leaderboard"],
      ["/liquid-tube", "Play Liquid Tube"],
      ["/liquid-tube-challenge", "Try today's challenge"],
    ],
    schemaType: "CollectionPage",
  },
  {
    route: "/ball-sort",
    title: "Play Ball Sort Online Free | Ball Sort Puzzle",
    description:
      "Play free Ball Sort online — a water-sort puzzle with balls. Move colored balls between test tubes until every tube holds a single color. Easy, Medium, Hard, and Expert levels, daily challenges, and duels.",
    heading: "Play Ball Sort Online Free",
    intro:
      "Colored balls fill a row of test tubes — move them between tubes until each tube holds a single color. Plan your moves carefully; matching colors and empty tubes are your only tools.",
    sections: [
      ["Four levels, growing difficulty", "Easy sorts 3 colors across 5 tubes, Medium 4 across 6, Hard 5 across 7, and Expert 6 across 8 — your Game Mode controls which levels appear."],
      ["Move-only mechanics", "You can only move onto a matching top color or an empty tube, and only the contiguous run on top moves — every move order matters."],
      ["How scoring works", "Points scale with the level base, completion speed against par time, and move efficiency under the par move count. Solved puzzles award XP and gems scaled by level."],
      ["Daily challenge and duels", "The daily Ball Sort challenge gives everyone the same seeded tube layout each day, and you can challenge friends to beat your score head-to-head."],
      ["Ball Sort strategy", "Empty tubes are your main resource — never pour a single ball into an empty tube unless it starts a useful chain. Group matching colours together before moving to the next tube."],
      ["Undo wisely", "Undo is unlimited — use it freely when a sequence looks wrong. On harder levels, one misplaced ball can cost many moves to fix."],
    ],
    faq: [
      ["Is Ball Sort free?", "Yes — all levels are free, with daily challenges."],
      ["What is the goal in Ball Sort?", "Pour balls between tubes until every tube contains only one colour."],
    ],
    links: [
      ["/ball-sort-challenge", "Play today's Ball Sort challenge"],
      ["/leaderboard/ball-sort/", "View the Ball Sort leaderboard"],
      ["/guides", "Read the Ball Sort guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/ball-sort-challenge",
    title: "Daily Ball Sort Challenge | Play Brain Games . Online",
    description:
      "Play today's shared Ball Sort puzzle — the same seeded tubes for every player — and compare your score on the daily leaderboard.",
    heading: "Daily Ball Sort Challenge",
    intro:
      "Everyone gets the same seeded tube layout each day, refreshed at 00:00 UTC. Sort every color into its own tube and post your score.",
    sections: [
      ["One shared puzzle each day", "The daily Ball Sort challenge gives every player the same tube layout and color mix."],
      ["Score by speed and efficiency", "Points reward fast completion and a low move count, so a clean solve ranks higher."],
      ["Compare with other players", "The daily leaderboard shows scores and completion times so you can benchmark your sorting skills."],
    ],
    links: [
      ["/ball-sort", "Play Ball Sort"],
      ["/leaderboard/ball-sort/", "View the Ball Sort leaderboard"],
      ["/guides", "Read the Ball Sort guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/leaderboard/ball-sort",
    title: "Ball Sort Leaderboard | Play Brain Games . Online",
    description:
      "Compare all-time Ball Sort scores across Easy, Medium, Hard, and Expert levels.",
    heading: "Ball Sort Leaderboard",
    intro:
      "See the players with the highest combined points across completed Ball Sort puzzles of every level.",
    sections: [
      ["Scores across every level", "Points from completed Easy, Medium, Hard, and Expert puzzles count toward this all-time board."],
      ["Compare all games", "The all-games leaderboard also includes every other game's scores from weekly, monthly, and all-time results."],
    ],
    links: [
      ["/leaderboard/", "View the all-games leaderboard"],
      ["/ball-sort", "Play Ball Sort"],
      ["/ball-sort-challenge", "Try today's challenge"],
    ],
    schemaType: "CollectionPage",
  },

  {
    route: "/number-sums",
    title: "Play Number Sums Online Free | Number Sums Puzzle",
    description:
      "Play free Number Sums online — a logic and mental-math puzzle. Mark grid cells green or red so every row and column hits its target sum. Easy, Medium, Hard, and Expert levels, daily challenges, and duels.",
    heading: "Play Number Sums Online Free",
    intro:
      "A grid of numbers sits between target clues on the left and top. Tap each cell to select it (green, counts toward the sums) or tap again to unselect it — every row and column must hit its sum exactly.",
    sections: [
      ["Four levels, growing difficulty", "Easy is a 4×4 grid, Medium 5×5, Hard 6×6, and Expert 7×7 — your Game Mode controls which levels appear."],
      ["Select and unselect", "Every cell holds a number from 1 to 9 — tap to select it green so it counts toward its row and column sums, tap again to unselect it."],
      ["How scoring works", "Points scale with the level base, completion speed against par time, and tap efficiency under the par move count. Solved puzzles award XP and gems scaled by level."],
      ["Daily challenge and duels", "The daily Number Sums challenge gives everyone the same seeded grid each day, and you can challenge friends to beat your score head-to-head."],
      ["Number Sums approach", "Each row and column clue tells you the sum of selected cells. Start with extreme clues — a clue near the minimum or maximum constrains the grid heavily and often forces early picks."],
      ["Deduction order", "Cross-reference row and column sums: a cell counted by both a row and a column clue gives you two equations. Solve those intersections first."],
    ],
    faq: [
      ["Is Number Sums free?", "Yes — all grid sizes are free, with daily challenges and duels."],
      ["How do I solve Number Sums grids?", "Select cells so every row and column totals its clue. Intersecting clues are the fastest way to pin down forced cells."],
    ],
    links: [
      ["/number-sums-challenge", "Play today's Number Sums challenge"],
      ["/leaderboard/number-sums/", "View the Number Sums leaderboard"],
      ["/guides", "Read the Number Sums guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/number-sums-challenge",
    title: "Daily Number Sums Challenge | Play Brain Games . Online",
    description:
      "Play today's shared Number Sums puzzle — the same seeded grid for every player — and compare your score on the daily leaderboard.",
    heading: "Daily Number Sums Challenge",
    intro:
      "Everyone gets the same seeded number grid each day, refreshed at 00:00 UTC. Mark cells so every row and column hits its clue and post your score.",
    sections: [
      ["One shared puzzle each day", "The daily Number Sums challenge gives every player the same number grid and clues."],
      ["Score by speed and efficiency", "Points reward fast completion and a low tap count, so a clean solve ranks higher."],
      ["Compare with other players", "The daily leaderboard shows scores and completion times so you can benchmark your logic skills."],
    ],
    links: [
      ["/number-sums", "Play Number Sums"],
      ["/leaderboard/number-sums/", "View the Number Sums leaderboard"],
      ["/guides", "Read the Number Sums guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/leaderboard/number-sums",
    title: "Number Sums Leaderboard | Play Brain Games . Online",
    description:
      "Compare all-time Number Sums scores across Easy, Medium, Hard, and Expert levels.",
    heading: "Number Sums Leaderboard",
    intro:
      "See the players with the highest combined points across completed Number Sums puzzles of every level.",
    sections: [
      ["Scores across every level", "Points from completed Easy, Medium, Hard, and Expert puzzles count toward this all-time board."],
      ["Compare all games", "The all-games leaderboard also includes every other game's scores from weekly, monthly, and all-time results."],
    ],
    links: [
      ["/leaderboard/", "View the all-games leaderboard"],
      ["/number-sums", "Play Number Sums"],
      ["/number-sums-challenge", "Try today's challenge"],
    ],
    schemaType: "CollectionPage",
  },
  {
    route: "/nonogram",
    title: "Play Nonogram Online Free | Picross Puzzle",
    description:
      "Play free Nonogram online — a classic picross logic puzzle. Fill cells so the run-length clues on each row and column match. Easy, Medium, Hard, and Expert levels, daily challenges, and duels.",
    heading: "Play Nonogram Online Free",
    intro:
      "Numbers beside each row and column tell you the lengths of the filled runs in order. Tap a cell to fill it or mark it empty until every clue is satisfied.",
    sections: [
      ["Four levels, growing grids", "Easy is a 5×5 grid, Medium 10×10, Hard 15×15, and Expert 20×20 — your Game Mode controls which levels appear."],
      ["Clues, not colors", "Each clue lists the run lengths of filled cells in that row or column, separated by at least one empty cell. Fill cells until the runs match every clue exactly."],
      ["How scoring works", "Points scale with the level base, completion speed against par time, and tap efficiency under the par move count. Solved puzzles award XP and gems scaled by level."],
      ["Daily challenge and duels", "The daily Nonogram challenge gives everyone the same seeded puzzle each day, and you can challenge friends to beat your score head-to-head."],
      ["Nonogram clue reading", "A clue like 3 1 means a run of three filled cells, at least one gap, then one more. When a clue's minimum length nearly fills the line, the pattern is almost determined — start there."],
      ["Solving routine", "Alternate rows and columns: deductions on one line feed the perpendicular lines. Mark cells that can never be filled — eliminating is often faster than filling."],
    ],
    faq: [
      ["Is Nonogram free?", "Yes — all grid sizes are free, with daily challenges and duels."],
      ["What grid sizes does Nonogram have?", "Easy is 5×5, Medium 10×10, Hard 15×15, and Expert 20×20 — Easy suits Kids mode, larger grids are Adult challenges."],
      ["How is Nonogram scored?", "Points reward fast solves and efficient taps — finishing under par time and par moves earns the best score."],
    ],
    links: [
      ["/nonogram-challenge", "Play today's Nonogram challenge"],
      ["/leaderboard/nonogram/", "View the Nonogram leaderboard"],
      ["/guides", "Read the Nonogram guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/nonogram-challenge",
    title: "Daily Nonogram Challenge | Play Brain Games . Online",
    description:
      "Play today's shared Nonogram puzzle — the same seeded grid for every player — and compare your score on the daily leaderboard.",
    heading: "Daily Nonogram Challenge",
    intro:
      "Everyone gets the same seeded Nonogram puzzle each day, refreshed at 00:00 UTC. Fill the cells to match every clue and post your score.",
    sections: [
      ["One shared puzzle each day", "The daily Nonogram challenge gives every player the same grid and clues."],
      ["Score by speed and efficiency", "Points reward fast completion and a low tap count, so a clean solve ranks higher."],
      ["Compare with other players", "The daily leaderboard shows scores and completion times so you can benchmark your logic skills."],
    ],
    links: [
      ["/nonogram", "Play Nonogram"],
      ["/leaderboard/nonogram/", "View the Nonogram leaderboard"],
      ["/guides", "Read the Nonogram guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/leaderboard/nonogram",
    title: "Nonogram Leaderboard | Play Brain Games . Online",
    description:
      "Compare all-time Nonogram scores across Easy, Medium, Hard, and Expert levels.",
    heading: "Nonogram Leaderboard",
    intro:
      "See the players with the highest combined points across completed Nonogram puzzles of every level.",
    sections: [
      ["Scores across every level", "Points from completed Easy, Medium, Hard, and Expert puzzles count toward this all-time board."],
      ["Compare all games", "The all-games leaderboard also includes every other game's scores from weekly, monthly, and all-time results."],
    ],
    links: [
      ["/leaderboard/", "View the all-games leaderboard"],
      ["/nonogram", "Play Nonogram"],
      ["/nonogram-challenge", "Try today's challenge"],
    ],
    schemaType: "CollectionPage",
  },
  {
    route: "/find-number",
    title: "Play Find the Number Online Free | Number Hunt",
    description:
      "Play free Find the Number online — numbers 1 through N are scattered across the board; tap them in ascending order before your attention drifts. Easy, Medium, Hard, and Expert levels, daily challenges, and duels.",
    heading: "Play Find the Number Online Free",
    intro:
      "Numbers 1 through N are scattered at random across the grid. Tap 1 first, then 2, then 3 — keep going until every number is found. The banner above the board always shows your next target.",
    sections: [
      ["Four levels, more numbers", "Easy is a 6×6 board with 20 numbers, Medium 7×7 with 30, Hard 9×9 with 50, and Expert 10×10 with 100 — your Game Mode controls which levels appear."],
      ["Reshuffle on Hard and Expert", "On the harder levels the remaining numbers move to new cells after every correct pick, so you must re-scan the board each step — there is no memorizing positions."],
      ["How scoring works", "Points scale with the level base, completion speed against par time, and a clean-tap factor — every wrong tap trims the score. Finished boards award XP and gems scaled by level."],
      ["Daily challenge and duels", "The daily Find the Number challenge deals the same seeded board (and reshuffle sequence) to every player each day, and you can challenge friends to beat your score head-to-head."],
      ["Number hunt techniques", "Use a consistent scan pattern — rows, columns, or a spiral — so your eyes learn where to look next. On reshuffle levels, re-orient quickly after each pick: find a corner, sweep one row, then the rest."],
      ["Reshuffle levels", "On Hard and Expert the remaining numbers move after every correct tap. Speed comes from a fast, repeatable sweep, not guessing — wrong taps cost both time and points."],
    ],
    faq: [
      ["Is Find the Number free?", "Yes — all board sizes are free, with daily challenges and duels."],
      ["What are the Find the Number levels?", "Easy 6×6 with 20 numbers, Medium 7×7 with 30, Hard 9×9 with 50, Expert 10×10 with 100 — Hard and Expert reshuffle after every pick."],
      ["Does the game highlight the next number?", "No — the banner above the board shows which number to find, but locating it on the grid is the challenge. A hint can pinpoint it when you're stuck."],
    ],
    links: [
      ["/find-number-challenge", "Play today's Find the Number challenge"],
      ["/leaderboard/find-number/", "View the Find the Number leaderboard"],
      ["/guides", "Read the Find the Number guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/find-number-challenge",
    title: "Daily Find the Number Challenge | Play Brain Games . Online",
    description:
      "Play today's shared Find the Number board — the same seeded layout and reshuffle sequence for every player — and compare your score on the daily leaderboard.",
    heading: "Daily Find the Number Challenge",
    intro:
      "Everyone gets the same seeded number board each day, refreshed at 00:00 UTC. Find every number in order and post your score.",
    sections: [
      ["One shared board each day", "The daily Find the Number challenge deals every player the same numbers in the same cells."],
      ["Score by speed and accuracy", "Points reward fast completion and few mistakes — a clean sweep ranks higher."],
      ["Compare with other players", "The daily leaderboard shows scores and completion times so you can benchmark your number-hunt skills."],
    ],
    links: [
      ["/find-number", "Play Find the Number"],
      ["/leaderboard/find-number/", "View the Find the Number leaderboard"],
      ["/guides", "Read the Find the Number guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/leaderboard/find-number",
    title: "Find the Number Leaderboard | Play Brain Games . Online",
    description:
      "Compare all-time Find the Number scores across Easy, Medium, Hard, and Expert levels.",
    heading: "Find the Number Leaderboard",
    intro:
      "See the players with the highest combined points across completed Find the Number boards of every level.",
    sections: [
      ["Scores across every level", "Points from completed Easy, Medium, Hard, and Expert boards count toward this all-time board."],
      ["Compare all games", "The all-games leaderboard also includes every other game's scores from weekly, monthly, and all-time results."],
    ],
    links: [
      ["/leaderboard/", "View the all-games leaderboard"],
      ["/find-number", "Play Find the Number"],
      ["/find-number-challenge", "Try today's challenge"],
    ],
    schemaType: "CollectionPage",
  },
  {
    route: "/solitaire",
    title: "Play Solitaire Online Free | Classic Klondike",
    description:
      "Play free Solitaire online — the classic Klondike card game. Draw from the stock, build tableau stacks, and race all four foundations from Ace to King. Easy, Medium, Hard, and Expert levels, daily challenges, and duels.",
    heading: "Play Solitaire Online Free",
    intro:
      "Tap the stock to draw cards onto the waste, move cards between tableau columns and foundations, and clear all four suits from Ace to King to win.",
    sections: [
      ["Four levels of patience", "Easy draws 1 card with unlimited redeals, Medium draws 3 unlimited, Hard draws 3 with 3 redeals, and Expert draws 3 with a single redeal — your Game Mode controls which levels appear."],
      ["Classic Klondike rules", "Tableau columns build down in alternating colors and only Kings fill empty columns. Foundations each take one suit from Ace to King."],
      ["How scoring works", "The move values below are the classic in-game table score, separate from the ranked points used by leaderboards and challenges. Classic Klondike table scoring: waste to tableau pays 5, to foundation pays 10, tableau moves pay 5–10, each recycle costs 20, pulling a card off a foundation costs 15, the table score clamps at zero, and every win adds a +700 table bonus. Ranked points use the shared unified curve, with the Solitaire level base around 263 / 493 / 845 / 1,380 (Easy → Expert)."],
      ["Daily challenge and duels", "The daily Solitaire challenge deals the same seeded shuffle to every player each day, and you can challenge friends to beat your score head-to-head."],
      ["Klondike solitaire strategy", "Move Aces and Twos to foundations immediately, preserve empty columns for Kings, and prefer moves that flip face-down cards. Before recycling the stock, scan every column for safe plays."],
      ["Draw-1 vs Draw-3", "Draw 1 gives more passes through the stock; Draw 3 is faster but hides cards longer. Unlimited redeals on Easy/Medium, limited on Hard/Expert."],
    ],
    faq: [
      ["Is Solitaire free?", "Yes — all difficulty levels are free, with daily challenges and duels."],
      ["What are the Solitaire levels?", "Easy and Medium draw 1 card with unlimited redeals; Hard and Expert draw 3 with 3 or 1 redeals."],
      ["Can I undo in Solitaire?", "Yes — unlimited undo is available, plus a waste recycle when redeals remain."],
    ],
    links: [
      ["/solitaire-challenge", "Play today's Solitaire challenge"],
      ["/leaderboard/solitaire/", "View the Solitaire leaderboard"],
      ["/guides", "Read the Solitaire guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/solitaire-challenge",
    title: "Daily Solitaire Challenge | Play Brain Games . Online",
    description:
      "Play today's shared Solitaire deal — the same seeded shuffle for every player — and compare your score on the daily leaderboard.",
    heading: "Daily Solitaire Challenge",
    intro:
      "Everyone gets the same seeded card deal each day, refreshed at 00:00 UTC. Play it out and post your score.",
    sections: [
      ["One shared deal each day", "The daily Solitaire challenge deals every player the same shuffled cards."],
      ["Score by smart moves", "Classic Klondike points reward efficient play — fewer wasteful moves and more foundation builds mean a higher score."],
      ["Compare with other players", "The daily leaderboard shows scores and completion times so you can benchmark your patience."],
    ],
    links: [
      ["/solitaire", "Play Solitaire"],
      ["/leaderboard/solitaire/", "View the Solitaire leaderboard"],
      ["/guides", "Read the Solitaire guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/leaderboard/solitaire",
    title: "Solitaire Leaderboard | Play Brain Games . Online",
    description:
      "Compare all-time Solitaire scores across Easy, Medium, Hard, and Expert levels.",
    heading: "Solitaire Leaderboard",
    intro:
      "See the players with the highest combined points across completed Solitaire games of every level.",
    sections: [
      ["Scores across every level", "Points from completed Easy, Medium, Hard, and Expert games count toward this all-time board."],
      ["Compare all games", "The all-games leaderboard also includes every other game's scores from weekly, monthly, and all-time results."],
    ],
    links: [
      ["/leaderboard/", "View the all-games leaderboard"],
      ["/solitaire", "Play Solitaire"],
      ["/solitaire-challenge", "Try today's challenge"],
    ],
    schemaType: "CollectionPage",
  },
  {
    route: "/spider",
    title: "Play Spider Solitaire Online Free | Two-Deck Patience",
    description:
      "Play free Spider Solitaire online — the classic two-deck patience game. Build same-suit descending sequences across ten columns and clear eight complete runs. Easy, Medium, Hard, and Expert levels, daily challenges, and duels.",
    heading: "Play Spider Solitaire Online Free",
    intro:
      "Tap a card or stack to pick it up, play it onto a matching same-suit sequence in another column, and deal fresh cards from the stock to uncover all eight foundations.",
    sections: [
      ["Four levels of patience", "Easy deals a single suit, Medium two suits, Hard four suits with five stock deals, and Expert deepens the tableau with only four stock deals — your Game Mode controls which levels appear."],
      ["Spider rules", "Only same-suit descending sequences move as a unit, any card can fill an empty column, and complete King-to-Ace runs collect automatically once every card is face up."],
      ["How scoring works", "The move and run values are the classic in-game table score, not ranked leaderboard points. Every tableau move earns 5 table points and each cleared run pays 500, with a +700 table bonus on a win — finish fast for a bigger table score. Ranked points use the shared unified curve, with the Spider level base around 356 / 659 / 1,121 / 1,794 (Easy → Expert)."],
      ["Daily challenge and duels", "The daily Spider Solitaire challenge deals the same seeded shuffle to every player each day, and you can challenge friends to beat your score head-to-head."],
      ["Spider solitaire strategy", "Build same-suit sequences from King down and clear complete K→A runs. Empty columns are precious — only send a King there when it advances a run or flips a card. Plan stack moves before committing."],
      ["Suit counts matter", "Easy deals one suit, Medium two, Hard four — more suits means longer sequences and tighter planning."],
    ],
    faq: [
      ["Is Spider Solitaire free?", "Yes — all difficulty levels are free, with daily challenges and duels."],
      ["How do Spider runs work?", "A complete King-to-Ace sequence of one suit clears automatically for points. Partial sequences move as stacks only when suits align."],
    ],
    links: [
      ["/spider-challenge", "Play today's Spider challenge"],
      ["/leaderboard/spider/", "View the Spider Solitaire leaderboard"],
      ["/guides", "Read the Spider Solitaire guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/spider-challenge",
    title: "Daily Spider Solitaire Challenge | Play Brain Games . Online",
    description:
      "Play today's shared Spider Solitaire deal — the same seeded shuffle for every player — and compare your score on the daily leaderboard.",
    heading: "Daily Spider Solitaire Challenge",
    intro:
      "Everyone gets the same seeded card deal each day, refreshed at 00:00 UTC. Play it out and post your score.",
    sections: [
      ["One shared deal each day", "The daily Spider Solitaire challenge deals every player the same shuffled cards."],
      ["Score by smart moves", "Every tableau move and cleared run scores points — efficient play and quick finishes climb the board."],
      ["Compare with other players", "The daily leaderboard shows scores and completion times so you can benchmark your patience."],
    ],
    links: [
      ["/spider", "Play Spider Solitaire"],
      ["/leaderboard/spider/", "View the Spider Solitaire leaderboard"],
      ["/guides", "Read the Spider Solitaire guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/leaderboard/spider",
    title: "Spider Solitaire Leaderboard | Play Brain Games . Online",
    description:
      "Compare all-time Spider Solitaire scores across Easy, Medium, Hard, and Expert levels.",
    heading: "Spider Solitaire Leaderboard",
    intro:
      "See the players with the highest combined points across completed Spider Solitaire games of every level.",
    sections: [
      ["Scores across every level", "Points from completed Easy, Medium, Hard, and Expert games count toward this all-time board."],
      ["Compare all games", "The all-games leaderboard also includes every other game's scores from weekly, monthly, and all-time results."],
    ],
    links: [
      ["/leaderboard/", "View the all-games leaderboard"],
      ["/spider", "Play Spider Solitaire"],
      ["/spider-challenge", "Try today's challenge"],
    ],
    schemaType: "CollectionPage",
  },
  {
    route: "/freecell",
    title: "Play FreeCell Solitaire Online Free | Classic Card Game",
    description:
      "Play free FreeCell Solitaire online — the classic patience game where every deal is winnable. Park cards in free cells, build descending alternating-color stacks, and fill all four foundations Ace to King. Four free-cell difficulties, daily challenges, and duels.",
    heading: "Play FreeCell Solitaire Online Free",
    intro:
      "Tap a card to pick it up, then tap a destination — a free cell, a tableau column, or a foundation. Every card is face up, so every game is pure planning.",
    sections: [
      ["Four free-cell levels", "Easy parks six cards, Medium five, Hard four, and Expert squeezes you down to three — fewer free cells means shorter moves and tighter puzzles."],
      ["FreeCell rules", "Tableau piles build down in rank with alternating colors. A stack moves as one unit only when it's a clean run and your free cells plus empty columns give you enough reach."],
      ["How scoring works", "The move and foundation values are the classic in-game table score, separate from ranked points. Every move earns 1 table point and each card sent to a foundation pays 10 — all 52 cards win the game, with a +700 table bonus on top. Ranked points use the shared unified curve, with the FreeCell level base around 315 / 583 / 992 / 1,587 (Easy → Expert)."],
      ["Daily challenge and duels", "The daily FreeCell Solitaire challenge deals the same seeded shuffle to every player each day, and you can challenge friends to beat your score head-to-head."],
      ["FreeCell strategy", "Every card is face-up — the game is pure planning. Use free cells to temporarily park cards, and remember the supermove rule: (empty cells + 1) × 2^(empty columns) cards can move as one stack."],
      ["Free-cell budgeting", "Easy gives 6 free cells, Expert only 3. Treat free cells as a scarce resource — park cards that unblock the most tableau moves."],
    ],
    faq: [
      ["Is FreeCell free?", "Yes — all free-cell counts are free, with daily challenges and duels."],
      ["What are the FreeCell levels?", "Easy 6 free cells, Medium 5, Hard 4, Expert 3 — fewer cells means tighter planning."],
      ["Does FreeCell have an auto-complete?", "Yes — once the endgame is clear, Auto-complete finishes the foundations for you."],
    ],
    links: [
      ["/freecell-challenge", "Play today's FreeCell challenge"],
      ["/leaderboard/freecell/", "View the FreeCell Solitaire leaderboard"],
      ["/guides", "Read the FreeCell Solitaire guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/freecell-challenge",
    title: "Daily FreeCell Solitaire Challenge | Play Brain Games . Online",
    description:
      "Play today's shared FreeCell Solitaire deal — the same seeded shuffle for every player — and compare your score on the daily leaderboard.",
    heading: "Daily FreeCell Solitaire Challenge",
    intro:
      "Everyone gets the same seeded card deal each day, refreshed at 00:00 UTC. Play it out and post your score.",
    sections: [
      ["One shared deal each day", "The daily FreeCell Solitaire challenge deals every player the same shuffled cards."],
      ["Score by smart moves", "Every move and foundation card scores points — efficient play and quick finishes climb the board."],
      ["Compare with other players", "The daily leaderboard shows scores and completion times so you can benchmark your patience."],
    ],
    links: [
      ["/freecell", "Play FreeCell Solitaire"],
      ["/leaderboard/freecell/", "View the FreeCell Solitaire leaderboard"],
      ["/guides", "Read the FreeCell Solitaire guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/leaderboard/freecell",
    title: "FreeCell Solitaire Leaderboard | Play Brain Games . Online",
    description:
      "Compare all-time FreeCell Solitaire scores across Easy, Medium, Hard, and Expert levels.",
    heading: "FreeCell Solitaire Leaderboard",
    intro:
      "See the players with the highest combined points across completed FreeCell Solitaire games of every level.",
    sections: [
      ["Scores across every level", "Points from completed Easy, Medium, Hard, and Expert games count toward this all-time board."],
      ["Compare all games", "The all-games leaderboard also includes every other game's scores from weekly, monthly, and all-time results."],
    ],
    links: [
      ["/leaderboard/", "View the all-games leaderboard"],
      ["/freecell", "Play FreeCell Solitaire"],
      ["/freecell-challenge", "Try today's challenge"],
    ],
    schemaType: "CollectionPage",
  },
  {
    route: "/pyramid",
    title: "Play Pyramid Solitaire Online Free | Classic Card Game",
    description:
      "Play free Pyramid Solitaire online — the classic patience game where you pair exposed cards that add to 13 and clear a 28-card pyramid before the stock runs out. Four stock-pass difficulties, daily challenges, and duels.",
    heading: "Play Pyramid Solitaire Online Free",
    intro:
      "Click an exposed pyramid card to pick it up, then click a second exposed card that pairs with it — Ace with Queen, deuce with Jack, and so on. Kings remove themselves alone.",
    sections: [
      ["Four stock-pass levels", "Easy flips the stock unlimited times, Medium allows five passes, Hard three, and Expert a single pass — fewer passes means every draw counts."],
      ["Pyramid rules", "All 28 pyramid cards are face-up in a seven-tier triangle. A card is playable once nothing covers it, and only exposed cards can be removed."],
      ["How scoring works", "The pair and recycle values are the classic in-game table score, not the ranked score. Every pair removed earns 10 table points and recycling the waste costs 10 — clearing all 28 cards wins the game, with a +700 table bonus on top. Ranked points use the shared unified curve, with the Pyramid level base around 250 / 468 / 802 / 1,311 (Easy → Expert)."],
      ["Daily challenge and duels", "The daily Pyramid Solitaire challenge deals the same seeded shuffle to every player each day, and you can challenge friends to beat your score head-to-head."],
      ["Pyramid solitaire strategy", "All 28 cards are face-up — every exposed pair summing to 13 is a candidate. Prioritise removals that unblock the most covered cards, and check whether a waste card pairs with an exposed pyramid card before recycling."],
      ["Pass management", "Easy flips the stock unlimited times; Medium 5 passes, Hard 3, Expert 1. Never recycle while a productive pair remains."],
    ],
    faq: [
      ["Is Pyramid Solitaire free?", "Yes — all pass counts are free, with daily challenges and duels."],
      ["What are the Pyramid levels?", "Easy unlimited passes, Medium 5, Hard 3, Expert 1 — fewer passes means every stock card counts."],
      ["How do pyramid pairs work?", "Two exposed cards summing to 13 are removed; a King counts as 13 on its own."],
    ],
    links: [
      ["/pyramid-challenge", "Play today's Pyramid challenge"],
      ["/leaderboard/pyramid/", "View the Pyramid Solitaire leaderboard"],
      ["/guides", "Read the Pyramid Solitaire guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/pyramid-challenge",
    title: "Daily Pyramid Solitaire Challenge | Play Brain Games . Online",
    description:
      "Play today's shared Pyramid Solitaire deal — the same seeded pyramid and stock for every player — and compare your score on the daily leaderboard.",
    heading: "Daily Pyramid Solitaire Challenge",
    intro:
      "Everyone gets the same seeded pyramid deal each day, refreshed at 00:00 UTC. Play it out and post your score.",
    sections: [
      ["One shared deal each day", "The daily Pyramid Solitaire challenge deals every player the same pyramid and stock."],
      ["Score by smart pairs", "Every removed pair and waste King scores points — efficient planning climbs the board."],
      ["Compare with other players", "The daily leaderboard shows scores and completion times so you can benchmark your patience."],
    ],
    links: [
      ["/pyramid", "Play Pyramid Solitaire"],
      ["/leaderboard/pyramid/", "View the Pyramid Solitaire leaderboard"],
      ["/guides", "Read the Pyramid Solitaire guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/leaderboard/pyramid",
    title: "Pyramid Solitaire Leaderboard | Play Brain Games . Online",
    description:
      "Compare all-time Pyramid Solitaire scores across Easy, Medium, Hard, and Expert levels.",
    heading: "Pyramid Solitaire Leaderboard",
    intro:
      "See the players with the highest combined points across completed Pyramid Solitaire games of every level.",
    sections: [
      ["Scores across every level", "Points from completed Easy, Medium, Hard, and Expert games count toward this all-time board."],
      ["Compare all games", "The all-games leaderboard also includes every other game's scores from weekly, monthly, and all-time results."],
    ],
    links: [
      ["/leaderboard/", "View the all-games leaderboard"],
      ["/pyramid", "Play Pyramid Solitaire"],
      ["/pyramid-challenge", "Try today's challenge"],
    ],
    schemaType: "CollectionPage",
  },
  {
    route: "/tripeaks",
    title: "Play Tripeaks Solitaire Online Free | Classic Card Game",
    description:
      "Play free TriPeaks Solitaire online — the classic patience game where you play exposed cards one rank higher or lower than the waste and clear a 28-card three-peak tableau before the stock runs out. Four stock-pass difficulties, daily challenges, and duels.",
    heading: "Play Tripeaks Solitaire Online Free",
    intro:
      "Click an exposed tableau card one rank higher or lower than the waste top — suits never matter and ranks wrap A to K. The card you play becomes the new waste top, so every move sets up the next.",
    sections: [
      ["Four stock-pass levels", "Easy flips the stock unlimited times, Medium allows five passes, Hard three, and Expert a single pass — fewer passes means every draw counts."],
      ["TriPeaks rules", "All 28 tableau cards start in three peaks — only the bottom row is face-up, and a card flips once both cards covering it are cleared. A card is playable when its rank is exactly one off the waste top."],
      ["How scoring works", "The card and recycle values are the classic in-game table score, separate from ranked leaderboard points. Every tableau card played earns 10 table points and recycling the waste costs 10 — clearing all 28 cards wins the game, with a +700 table bonus on top. Ranked points use the shared unified curve, with the TriPeaks level base around 224 / 419 / 718 / 1,173 (Easy → Expert)."],
      ["Daily challenge and duels", "The daily Tripeaks Solitaire challenge deals the same seeded shuffle to every player each day, and you can challenge friends to beat your score head-to-head."],
      ["TriPeaks strategy", "Clear the bottom row first to flip covered cards, and keep the waste flexible — ranks one higher or lower than the waste top are playable. Saving a useful card for later often beats playing it immediately."],
      ["Pass management", "Easy flips unlimited times; Medium 5, Hard 3, Expert 1. Check every playable tableau card before recycling the waste."],
    ],
    faq: [
      ["Is TriPeaks free?", "Yes — all pass counts are free, with daily challenges and duels."],
      ["What are the TriPeaks levels?", "Easy unlimited passes, Medium 5, Hard 3, Expert 1."],
      ["How do TriPeaks cards match?", "Play any exposed card one rank higher or lower than the waste top — suits don't matter and A wraps to K."],
    ],
    links: [
      ["/tripeaks-challenge", "Play today's Tripeaks challenge"],
      ["/leaderboard/tripeaks/", "View the Tripeaks Solitaire leaderboard"],
      ["/guides", "Read the Tripeaks Solitaire guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/tripeaks-challenge",
    title: "Daily Tripeaks Solitaire Challenge | Play Brain Games . Online",
    description:
      "Play today's shared Tripeaks Solitaire deal — the same seeded peaks and stock for every player — and compare your score on the daily leaderboard.",
    heading: "Daily Tripeaks Solitaire Challenge",
    intro:
      "Everyone gets the same seeded Tripeaks deal each day, refreshed at 00:00 UTC. Play it out and post your score.",
    sections: [
      ["One shared deal each day", "The daily Tripeaks Solitaire challenge deals every player the same peaks and stock."],
      ["Score by smart chains", "Every played card and waste recycle scores points — efficient chaining climbs the board."],
      ["Compare with other players", "The daily leaderboard shows scores and completion times so you can benchmark your patience."],
    ],
    links: [
      ["/tripeaks", "Play Tripeaks Solitaire"],
      ["/leaderboard/tripeaks/", "View the Tripeaks Solitaire leaderboard"],
      ["/guides", "Read the Tripeaks Solitaire guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/leaderboard/tripeaks",
    title: "Tripeaks Solitaire Leaderboard | Play Brain Games . Online",
    description:
      "Compare all-time Tripeaks Solitaire scores across Easy, Medium, Hard, and Expert levels.",
    heading: "Tripeaks Solitaire Leaderboard",
    intro:
      "See the players with the highest combined points across completed Tripeaks Solitaire games of every level.",
    sections: [
      ["Scores across every level", "Points from completed Easy, Medium, Hard, and Expert games count toward this all-time board."],
      ["Compare all games", "The all-games leaderboard also includes every other game's scores from weekly, monthly, and all-time results."],
    ],
    links: [
      ["/leaderboard/", "View the all-games leaderboard"],
      ["/tripeaks", "Play Tripeaks Solitaire"],
      ["/tripeaks-challenge", "Try today's challenge"],
    ],
    schemaType: "CollectionPage",
  },
  {
    route: "/crescent",
    title: "Play Crescent Solitaire Online Free | Classic Card Game",
    description:
      "Play free Crescent Solitaire online — the classic two-deck patience game with sixteen tableau piles in a crescent arc, eight foundations, and limited redeals that rotate every pile. Four difficulty levels, daily challenges, and duels.",
    heading: "Play Crescent Solitaire Online Free",
    intro:
      "Move a single card between sixteen tableau piles and eight foundations — in-suit neighbors exactly one rank apart, with K wrapping to A. Every foundation builds up or down by suit.",
    sections: [
      ["Four redeal levels", "Easy shows every card face-up with six redeals, Medium five, Hard four, and Expert the classic three — fewer redeals means every rotation counts."],
      ["Crescent rules", "Two decks deal 96 cards into sixteen piles of six arranged in a crescent arc, plus eight foundations — one up and one down per suit. Cards move only as single cards onto in-suit neighbors one rank apart, and K wraps to A."],
      ["How scoring works", "The foundation, tableau, and redeal values are the classic in-game table score, not ranked points. Foundation moves earn the most table points, tableau moves score a little, and each redeal costs points — clearing all 96 tableau cards wins the game, with a +700 table bonus on top. Ranked points use the shared unified curve, with the Crescent level base around 276 / 518 / 887 / 1,449 (Easy → Expert)."],
      ["Daily challenge and duels", "The daily Crescent Solitaire challenge deals the same seeded crescent to every player each day, and you can challenge friends to beat your score head-to-head."],
      ["Crescent solitaire strategy", "Single-card moves only, so every foundation card must travel through the tableau legally. Use the redeal rotation to bring buried cards forward — with fewer redeals, plan each rotation carefully."],
      ["Foundation transfers", "Cards can move between a suit's up and down foundations when they meet — watch for chances to consolidate suits."],
    ],
    faq: [
      ["Is Crescent Solitaire free?", "Yes — all redeal counts are free, with daily challenges and duels."],
      ["What are the Crescent levels?", "Easy face-up with 6 redeals, Medium 5, Hard 4, Expert the classic 3."],
      ["How does the Crescent redeal work?", "Each redeal rotates every tableau pile's bottom card to the top — limited uses, so spend them when piles are stuck."],
    ],
    links: [
      ["/crescent-challenge", "Play today's Crescent challenge"],
      ["/leaderboard/crescent/", "View the Crescent Solitaire leaderboard"],
      ["/guides", "Read the Crescent Solitaire guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/crescent-challenge",
    title: "Daily Crescent Solitaire Challenge | Play Brain Games . Online",
    description:
      "Play today's shared Crescent Solitaire deal — the same seeded piles and foundations for every player — and compare your score on the daily leaderboard.",
    heading: "Daily Crescent Solitaire Challenge",
    intro:
      "Everyone gets the same seeded Crescent deal each day, refreshed at 00:00 UTC. Play it out and post your score.",
    sections: [
      ["One shared deal each day", "The daily Crescent Solitaire challenge deals every player the same tableau and foundations."],
      ["Score by smart chains", "Foundation moves and tableau moves both score points while redeals cost points — efficient play climbs the board."],
      ["Compare with other players", "The daily leaderboard shows scores and completion times so you can benchmark your patience."],
    ],
    links: [
      ["/crescent", "Play Crescent Solitaire"],
      ["/leaderboard/crescent/", "View the Crescent Solitaire leaderboard"],
      ["/guides", "Read the Crescent Solitaire guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/leaderboard/crescent",
    title: "Crescent Solitaire Leaderboard | Play Brain Games . Online",
    description:
      "Compare all-time Crescent Solitaire scores across Easy, Medium, Hard, and Expert levels.",
    heading: "Crescent Solitaire Leaderboard",
    intro:
      "See the players with the highest combined points across completed Crescent Solitaire games of every level.",
    sections: [
      ["Scores across every level", "Points from completed Easy, Medium, Hard, and Expert games count toward this all-time board."],
      ["Compare all games", "The all-games leaderboard also includes every other game's scores from weekly, monthly, and all-time results."],
    ],
    links: [
      ["/leaderboard/", "View the all-games leaderboard"],
      ["/crescent", "Play Crescent Solitaire"],
      ["/crescent-challenge", "Try today's challenge"],
    ],
    schemaType: "CollectionPage",
  },
  {
    route: "/color-loops",
    title: "Play Color Loops Online Free | Flow Connect Puzzle",
    description:
      "Play free Color Loops online — a Flow Free style puzzle. Connect each pair of colored dots with a path and fill every cell. Easy, Medium, Hard, and Expert levels, daily challenges, and duels.",
    heading: "Play Color Loops Online Free",
    intro:
      "Pairs of colored dots sit on a grid — drag a path from each dot to its twin until every pair is connected and every cell is filled. No crossings allowed.",
    sections: [
      ["Four levels, growing difficulty", "Easy connects 3 color pairs on a 5×5 board, Medium 4 pairs on 6×6, Hard 5 pairs on 7×7, and Expert 6 pairs on 8×8 — your Game Mode controls which levels appear."],
      ["Drag-to-connect mechanics", "Draw a path from each colored dot to its twin — paths cannot cross, and every cell on the board must be covered to win."],
      ["How scoring works", "Points scale with the level base, completion speed against par time, and stroke efficiency under the par move count. Solved boards award XP and gems scaled by level."],
      ["Daily challenge and duels", "The daily Color Loops challenge gives everyone the same seeded board each day, and you can challenge friends to beat your score head-to-head."],
      ["Color Loops technique", "Connect each colour pair without crossings and fill every cell. Start with constrained pairs — dots near edges or corners have fewer route options and should be solved first."],
      ["Fill efficiency", "Every cell must be covered, so paths must interlock perfectly. Sketch routes mentally before dragging — a wrong path often means restarting the board."],
    ],
    faq: [
      ["Is Color Loops free?", "Yes — all levels are free, with daily challenges and duels."],
      ["What are the Color Loops levels?", "Easy connects 3 pairs on 5×5, Medium 4 on 6×6, Hard 5 on 7×7, Expert 6 on 8×8."],
    ],
    links: [
      ["/color-loops-challenge", "Play today's Color Loops challenge"],
      ["/leaderboard/color-loops/", "View the Color Loops leaderboard"],
      ["/guides", "Read the Color Loops guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/color-loops-challenge",
    title: "Daily Color Loops Challenge | Play Brain Games . Online",
    description:
      "Play today's shared Color Loops board — the same seeded puzzle for every player — and compare your score on the daily leaderboard.",
    heading: "Daily Color Loops Challenge",
    intro:
      "Everyone gets the same seeded board each day, refreshed at 00:00 UTC. Connect every color pair and fill every cell to post your score.",
    sections: [
      ["One shared board each day", "The daily Color Loops challenge gives every player the same dots, grid, and color pairs."],
      ["Score by speed and efficiency", "Points reward fast completion and a low stroke count, so a clean solve ranks higher."],
      ["Compare with other players", "The daily leaderboard shows scores and completion times so you can benchmark your path planning."],
    ],
    links: [
      ["/color-loops", "Play Color Loops"],
      ["/leaderboard/color-loops/", "View the Color Loops leaderboard"],
      ["/guides", "Read the Color Loops guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/leaderboard/color-loops",
    title: "Color Loops Leaderboard | Play Brain Games . Online",
    description:
      "Compare all-time Color Loops scores across Easy, Medium, Hard, and Expert levels.",
    heading: "Color Loops Leaderboard",
    intro:
      "See the players with the highest combined points across completed Color Loops boards of every level.",
    sections: [
      ["Scores across every level", "Points from completed Easy, Medium, Hard, and Expert boards count toward this all-time board."],
      ["Compare all games", "The all-games leaderboard also includes every other game's scores from weekly, monthly, and all-time results."],
    ],
    links: [
      ["/leaderboard/", "View the all-games leaderboard"],
      ["/color-loops", "Play Color Loops"],
      ["/color-loops-challenge", "Try today's challenge"],
    ],
    schemaType: "CollectionPage",
  },
  {
    route: "/color-fill",
    title: "Play Color Fill Online Free | Flood-Fill Region Puzzle",
    description:
      "Play free Color Fill online — a flood-fill region puzzle. Grow each numbered color region to its exact size until the whole grid is covered. Easy, Medium, Hard, and Expert levels, daily challenges, and duels.",
    heading: "Play Color Fill Online Free",
    intro:
      "Numbered cells define how many squares each color must claim — grow every region four directions only until the entire grid is flooded with no gaps or overlaps.",
    sections: [
      ["Four levels, growing difficulty", "Easy floods 4 colors on a 5×5 grid, Medium 5 colors on 6×6, Hard 6 colors on 7×7, and Expert 7 colors on 8×8 — your Game Mode controls which levels appear."],
      ["Exact-count flood mechanics", "Each seed cell shows its region's target size. Regions grow only into empty adjacent cells, so every pour is a commitment — overshooting a count locks the color in place."],
      ["How scoring works", "Points scale with the level base, completion speed against par time, and move efficiency under the par move count. Solved boards award XP and gems scaled by level."],
      ["Daily challenge and duels", "The daily Color Fill challenge gives everyone the same seeded grid each day, and you can challenge friends to beat your score head-to-head."],
      ["Color Fill technique", "Fill constrained regions first — seeds near corners and edges have fewer directions to grow. Check that every color can still reach enough empty cells before you spend the cells next to it."],
      ["Planning the flood order", "Because regions compete for the same empty cells, the order you pour matters as much as where. A color that can't reach its remaining target means the board is already lost — undo and try a different route."],
    ],
    faq: [
      ["Is Color Fill free?", "Yes — all levels are free, with daily challenges and duels."],
      ["What are the Color Fill levels?", "Easy floods 4 colors on 5×5, Medium 5 on 6×6, Hard 6 on 7×7, Expert 7 on 8×8."],
    ],
    links: [
      ["/color-fill-challenge", "Play today's Color Fill challenge"],
      ["/leaderboard/color-fill/", "View the Color Fill leaderboard"],
      ["/guides", "Read the Color Fill guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/color-fill-challenge",
    title: "Daily Color Fill Challenge | Play Brain Games . Online",
    description:
      "Play today's shared Color Fill grid — the same seeded puzzle for every player — and compare your score on the daily leaderboard.",
    heading: "Daily Color Fill Challenge",
    intro:
      "Everyone gets the same seeded grid each day, refreshed at 00:00 UTC. Flood every region to its exact count to post your score.",
    sections: [
      ["One shared grid each day", "The daily Color Fill challenge gives every player the same seeds, grid, and color counts."],
      ["Score by speed and efficiency", "Points reward fast completion and a low move count, so a clean solve ranks higher."],
      ["Compare with other players", "The daily leaderboard shows scores and completion times so you can benchmark your flood planning."],
    ],
    links: [
      ["/color-fill", "Play Color Fill"],
      ["/leaderboard/color-fill/", "View the Color Fill leaderboard"],
      ["/guides", "Read the Color Fill guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/leaderboard/color-fill",
    title: "Color Fill Leaderboard | Play Brain Games . Online",
    description:
      "Compare all-time Color Fill scores across Easy, Medium, Hard, and Expert levels.",
    heading: "Color Fill Leaderboard",
    intro:
      "See the players with the highest combined points across completed Color Fill grids of every level.",
    sections: [
      ["Scores across every level", "Points from completed Easy, Medium, Hard, and Expert grids count toward this all-time board."],
      ["Compare all games", "The all-games leaderboard also includes every other game's scores from weekly, monthly, and all-time results."],
    ],
    links: [
      ["/leaderboard/", "View the all-games leaderboard"],
      ["/color-fill", "Play Color Fill"],
      ["/color-fill-challenge", "Try today's challenge"],
    ],
    schemaType: "CollectionPage",
  },
  {
    route: "/color-balls",
    title: "Play Color Balls Online Free | Pop Same-Color Group Puzzle",
    description:
      "Play free Color Balls online — a same-color group puzzle. Tap groups of two or more matching balls to pop them; remaining balls fall and columns slide together until no moves remain. Easy, Medium, Hard, and Expert levels, daily challenges, and duels.",
    heading: "Play Color Balls Online Free",
    intro:
      "Tap any connected group of two or more matching color balls to pop it. Balls above fall down, empty columns slide together, and the round ends when no adjacent matching pair remains — clear the whole grid for the largest classic table bonus.",
    sections: [
      ["Four levels, growing difficulty", "Easy plays 8×8 grids with 4 colors, Medium 10×10 with 5 colors, Hard 10×12 with 6 colors, and Expert 12×14 with 7 colors — your Game Mode controls which levels appear."],
      ["Same-color group clearing", "Groups connect in four directions only and must contain at least two balls. Clearing a group drops the balls above it and compacts empty columns toward the left, so the board constantly reshapes."],
      ["How scoring works", "On the board's classic table tally, each popped group of n balls scores n × (n − 1), so merging before popping pays far more; clearing the entire board adds a 1,000–3,000 table-score completion bonus. That table score is separate from ranked points, which follow the shared unified curve — the Color Balls level base is around 192 / 374 / 656 / 1,093 (Easy → Expert), with progress, speed, and move efficiency setting the result — plus XP and gems scaled by level."],
      ["Daily challenge and duels", "The daily Color Balls challenge gives everyone the same seeded board each day, and you can challenge friends to beat your score head-to-head."],
      ["Color Balls technique", "Look for pops that merge two clusters of the same color, especially by clearing a full column or the balls beneath a column. Treat leftover single balls as a warning sign and use the free undo to test alternatives."],
      ["Planning big groups", "On the classic table tally, groups score quadratically, so a group of eight is worth much more than two groups of four. Work from the bottom of the board where possible, keep colours connected toward the centre, and avoid splitting a large cluster with a careless pop."],
    ],
    faq: [
      ["Is Color Balls free?", "Yes — all levels are free, with daily challenges and duels."],
      ["What are the Color Balls levels?", "Easy is 8×8 with 4 colors, Medium 10×10 with 5 colors, Hard 10×12 with 6 colors, and Expert 12×14 with 7 colors."],
    ],
    links: [
      ["/color-balls-challenge", "Play today's Color Balls challenge"],
      ["/leaderboard/color-balls/", "View the Color Balls leaderboard"],
      ["/guides", "Read the Color Balls guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/tens",
    title: "Play Tens Online Free | Make 10 Number Path Puzzle",
    description:
      "Play free Tens online — a number-path puzzle. Connect adjacent numbers 1–9 that add up to 10 to clear them; tiles fall and columns slide together, with one shuffle per game. Easy, Medium, Hard, and Expert levels, daily challenges, and duels.",
    heading: "Play Tens Online Free",
    intro:
      "Connect adjacent numbers 1–9 to form a continuous path that totals exactly 10 and clear it. Tiles above fall down, empty columns slide together, and one shuffle per game rescues a locked board — clear the whole grid for the largest classic table bonus.",
    sections: [
      ["Four levels, growing difficulty", "Easy plays 6×6 grids, Medium 8×8, Hard 10×10, and Expert 10×12, all filled with digits 1–9 — your Game Mode controls which levels appear."],
      ["Make 10 from adjacent tiles", "Tap orthogonally adjacent tiles to build a chain whose values add to exactly 10. Clearing a chain drops the tiles above it and compacts empty columns toward the left, so the board constantly reshapes."],
      ["How scoring works", "On the board's classic table tally, each cleared chain of n numbers scores n × 10, so longer chains pay more; clearing the entire board adds a 1,000–3,000 table-score completion bonus. That table score is separate from ranked points, which follow the shared unified curve — the Tens level base is around 209 / 408 / 711 / 1,187 (Easy → Expert), with progress, speed, and move efficiency setting the result — plus XP and gems scaled by level."],
      ["Daily challenge and duels", "The daily Tens challenge gives everyone the same seeded board each day, and you can challenge friends to beat your score head-to-head."],
      ["One shuffle per game", "When no adjacent chain totals 10, use the shuffle button to rearrange and reroll the remaining numbers once per game — it guarantees a fresh move while at least two tiles remain."],
      ["Tens technique", "Start from high digits such as 7, 8, and 9 and trace outward — 9 needs only a 1, while 8 pairs with 2 or 1+1. Clear chains that open crowded areas or merge columns, and save your shuffle for a truly locked board."],
    ],
    faq: [
      ["Is Tens free?", "Yes — all levels are free, with daily challenges and duels."],
      ["What are the Tens levels?", "Easy is 6×6, Medium 8×8, Hard 10×10, and Expert 10×12, all using numbers 1–9."],
      ["What does the shuffle button do?", "Once per game, it rearranges and rerolls the remaining tiles and guarantees a valid sum-of-10 chain whenever at least two tiles remain."],
    ],
    links: [
      ["/tens-challenge", "Play today's Tens challenge"],
      ["/leaderboard/tens/", "View the Tens leaderboard"],
      ["/guides", "Read the Tens guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/color-balls-challenge",
    title: "Daily Color Balls Challenge | Play Brain Games . Online",
    description:
      "Play today's shared Color Balls board — the same seeded puzzle for every player — and compare your score on the daily leaderboard.",
    heading: "Daily Color Balls Challenge",
    intro:
      "Everyone gets the same seeded Color Balls grid each day, refreshed at 00:00 UTC. Pop same-color groups and clear as much of the board as you can to post your score.",
    sections: [
      ["One shared board each day", "The daily Color Balls challenge gives every player the same grid, colors, and seed."],
      ["Score by groups and efficiency", "Points reward large merged groups, fast completion, and a low move count, so a clean clear ranks higher."],
      ["Compare with other players", "The daily leaderboard shows scores and completion times so you can benchmark your group planning."],
    ],
    links: [
      ["/color-balls", "Play Color Balls"],
      ["/leaderboard/color-balls/", "View the Color Balls leaderboard"],
      ["/guides", "Read the Color Balls guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/tens-challenge",
    title: "Daily Tens Challenge | Play Brain Games . Online",
    description:
      "Play today's shared Tens board — the same seeded sum-of-10 puzzle for every player — and compare your score on the daily leaderboard.",
    heading: "Daily Tens Challenge",
    intro:
      "Everyone gets the same seeded Tens grid each day, refreshed at 00:00 UTC. Connect adjacent numbers that sum to 10 and clear as much of the board as you can to post your score.",
    sections: [
      ["One shared board each day", "The daily Tens challenge gives every player the same grid, digits, and seed."],
      ["Score by chains and efficiency", "Points reward long chains, fast clears, and a low move count, so a clean path ranks higher."],
      ["Compare with other players", "The daily leaderboard shows scores and completion times so you can benchmark your path planning."],
    ],
    links: [
      ["/tens", "Play Tens"],
      ["/leaderboard/tens/", "View the Tens leaderboard"],
      ["/guides", "Read the Tens guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/leaderboard/color-balls",
    title: "Color Balls Leaderboard | Play Brain Games . Online",
    description:
      "Compare all-time Color Balls points across Easy, Medium, Hard, and Expert levels.",
    heading: "Color Balls Leaderboard",
    intro:
      "See the players with the highest combined points across completed Color Balls boards of every level.",
    sections: [
      ["Scores across every level", "Points from completed Easy, Medium, Hard, and Expert boards count toward this all-time board."],
      ["Compare all games", "The all-games leaderboard also includes every other game's scores from weekly, monthly, and all-time results."],
    ],
    links: [
      ["/leaderboard/", "View the all-games leaderboard"],
      ["/color-balls", "Play Color Balls"],
      ["/color-balls-challenge", "Try today's challenge"],
    ],
    schemaType: "CollectionPage",
  },
  {
    route: "/leaderboard/tens",
    title: "Tens Leaderboard | Play Brain Games . Online",
    description:
      "Compare all-time Tens points across Easy, Medium, Hard, and Expert levels.",
    heading: "Tens Leaderboard",
    intro:
      "See the players with the highest combined points across completed Tens boards of every level.",
    sections: [
      ["Scores across every level", "Points from completed Easy, Medium, Hard, and Expert boards count toward this all-time board."],
      ["Compare all games", "The all-games leaderboard also includes every other game's scores from weekly, monthly, and all-time results."],
    ],
    links: [
      ["/leaderboard/", "View the all-games leaderboard"],
      ["/tens", "Play Tens"],
      ["/tens-challenge", "Try today's challenge"],
    ],
    schemaType: "CollectionPage",
  },
  {
    route: "/crossword",
    title: "Play Crossword Online Free | Word Puzzle Game",
    description:
      "Play free Crossword online — a fresh numbered crossword every game with across and down clues, reverse entries on Hard and Expert, hints, four levels, daily challenges, and duels.",
    heading: "Play Crossword Online Free",
    intro:
      "Fill a numbered crossword grid from across and down clues. Every game generates new intersecting words and clues from its seed — Easy and Medium read left to right and top to bottom, while Hard and Expert also include right-to-left and bottom-to-top entries.",
    sections: [
      ["Four levels and directions", "Easy plays a 7×7 grid with 5 words, Medium 9×9 with 8 words, Hard 11×11 with 11 words, and Expert 13×13 with 15 words. Hard and Expert add reverse across and down entries marked with arrows."],
      ["A new puzzle every game", "Standard games generate a fresh layout, word set, and clue list from a random seed, so every board is different. Numbered squares show where each clue begins, and crossing letters link across and down answers."],
      ["How scoring works", "Points scale with the level base, completion speed against par time, and move efficiency. Full solves count as a win and award XP and gems scaled by level; partial progress still scores on an early finish."],
      ["Daily challenge and duels", "The daily Crossword challenge gives everyone the same seeded puzzle each day and ranks scores on the daily leaderboard. Friend challenges use the same grid and clues for both players."],
      ["Hints, undo, and controls", "Use hints when a clue stumps you to reveal one correct letter, undo individual entries, and switch between across and down words by tapping a crossing cell. Type with a keyboard or the on-screen controls."],
      ["Crossword technique", "Start with clues you know for certain and build outward from their crossing letters. Check direction markers on Hard and Expert before typing, and count the squares to match each answer's length."],
    ],
    faq: [
      ["Is Crossword free?", "Yes — all four levels are free, with daily challenges and duels."],
      ["What are the Crossword levels?", "Easy is 7×7 with 5 words, Medium 9×9 with 8 words, Hard 11×11 with 11 words, and Expert 13×13 with 15 words. Hard and Expert include reverse entries."],
      ["Does every game have different clues?", "Yes. Each Standard game generates a fresh grid, words, and clues. Daily challenges and friend challenges share the same puzzle for fairness."],
    ],
    links: [
      ["/crossword-challenge", "Play today's Crossword challenge"],
      ["/leaderboard/crossword/", "View the Crossword leaderboard"],
      ["/guides", "Read the Crossword guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/crossword-challenge",
    title: "Daily Crossword Challenge | Play Brain Games . Online",
    description:
      "Play today's shared Crossword puzzle — the same seeded grid, words, and clues for every player — and compare your score on the daily leaderboard.",
    heading: "Daily Crossword Challenge",
    intro:
      "Everyone gets the same seeded Crossword grid each day, refreshed at 00:00 UTC. Fill the numbered squares from the across and down clues and post your best score.",
    sections: [
      ["One shared puzzle each day", "The daily Crossword challenge gives every player the same grid, word set, clues, and seed."],
      ["Score by speed and efficiency", "Points reward fast solves and a low move count, so a clean fill ranks higher."],
      ["Compare with other players", "The daily leaderboard shows scores and completion times so you can compare your solving."],
    ],
    links: [
      ["/crossword", "Play Crossword"],
      ["/leaderboard/crossword/", "View the Crossword leaderboard"],
      ["/guides", "Read the Crossword guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/leaderboard/crossword",
    title: "Crossword Leaderboard | Play Brain Games . Online",
    description:
      "Compare all-time Crossword points across Easy, Medium, Hard, and Expert levels.",
    heading: "Crossword Leaderboard",
    intro:
      "See the players with the highest combined points across completed Crossword puzzles of every level.",
    sections: [
      ["Scores across every level", "Points from completed Easy, Medium, Hard, and Expert puzzles count toward this all-time board."],
      ["Compare all games", "The all-games leaderboard also includes every other game's scores from weekly, monthly, and all-time results."],
    ],
    links: [
      ["/leaderboard/", "View the all-games leaderboard"],
      ["/crossword", "Play Crossword"],
      ["/crossword-challenge", "Try today's challenge"],
    ],
    schemaType: "CollectionPage",
  },
  {
    route: "/number-search",
    title: "Play Number Search Online Free | Hidden Number Sequence Puzzle",
    description:
      "Play free Number Search online — hunt hidden sequences of digits in a 0–9 grid across four levels, drag to mark each sequence, use hints, daily challenges, and duels.",
    heading: "Play Number Search Online Free",
    intro:
      "Find hidden sequences of digits inside a grid filled with numbers 0–9. Press on the first digit of a sequence and drag to its last digit to mark it — Easy and Medium run left to right and top to bottom, while Hard and Expert use all eight directions, including diagonals and reversed sequences.",
    sections: [
      ["Four levels and directions", "Easy is a 6×6 grid with 5 three-digit sequences, Medium 8×8 with 7 sequences of 3–4 digits, Hard 10×10 with 9 sequences of 4–5 digits in all eight directions, and Expert 12×12 with 12 sequences of 4–6 digits in all eight directions."],
      ["A new puzzle every game", "Every Standard game generates a fresh digit grid and sequence set from its seed. The side panel lists every sequence to find, and each sequence sits in a straight line."],
      ["How scoring works", "Ranked points follow the shared unified curve: the Number Search level base is around 198 / 387 / 685 / 1,157 (Easy → Expert), with speed and try efficiency each adding up to +10%. Each extra selection beyond the sequence count costs 2.5% (penalty floor 45%), and each hint costs 20% (floor 60%). Full solves award XP and gems by level."],
      ["Hints and controls", "Drag from the first digit to the last digit to mark a sequence. Each game allows up to two hints, and wrong selections add to the try count."],
      ["Daily challenge and duels", "The daily Number Search challenge gives everyone the same seeded grid and sequence list each day and ranks scores on the daily leaderboard. Friend challenges use the same puzzle for both players."],
      ["Number Search technique", "Work from the sequence list: locate the first digit, then check each allowed direction around it. On Hard and Expert remember to check diagonals and read sequences backwards as well as forwards."],
    ],
    faq: [
      ["Is Number Search free?", "Yes — all four levels are free, with daily challenges and duels."],
      ["What are the Number Search levels?", "Easy is 6×6 with 5 three-digit sequences, Medium 8×8 with 7 sequences of 3–4 digits, Hard 10×10 with 9 sequences of 4–5 digits, and Expert 12×12 with 12 sequences of 4–6 digits. Easy and Medium restrict sequences to standard reading directions; Hard and Expert use all eight directions."],
      ["Do all games have the same number sequences?", "No. Each Standard game generates a fresh grid and sequence set. Daily challenges and friend challenges share the same puzzle for fairness."],
    ],
    links: [
      ["/number-search-challenge", "Play today's Number Search challenge"],
      ["/leaderboard/number-search/", "View the Number Search leaderboard"],
      ["/guides", "Read the Number Search guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/number-search-challenge",
    title: "Daily Number Search Challenge | Play Brain Games . Online",
    description:
      "Play today's shared Number Search puzzle — the same seeded digit grid and sequences for every player — and compare your score on the daily leaderboard.",
    heading: "Daily Number Search Challenge",
    intro:
      "Everyone gets the same seeded Number Search grid and sequence list each day, refreshed at 00:00 UTC. Find every hidden sequence and post your best score.",
    sections: [
      ["One shared puzzle each day", "The daily Number Search challenge gives every player the same digit grid, sequence list, and seed."],
      ["Score by speed and accuracy", "Points reward fast solves, fewer extra tries, and fewer hints, so a clean run ranks higher."],
      ["Compare with other players", "The daily leaderboard shows scores and completion times so you can compare your solving."],
    ],
    links: [
      ["/number-search", "Play Number Search"],
      ["/leaderboard/number-search/", "View the Number Search leaderboard"],
      ["/guides", "Read the Number Search guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/leaderboard/number-search",
    title: "Number Search Leaderboard | Play Brain Games . Online",
    description:
      "Compare all-time Number Search points across Easy, Medium, Hard, and Expert levels.",
    heading: "Number Search Leaderboard",
    intro:
      "See the players with the highest combined points across completed Number Search puzzles of every level.",
    sections: [
      ["Scores across every level", "Points from completed Easy, Medium, Hard, and Expert puzzles count toward this all-time board."],
      ["Compare all games", "The all-games leaderboard also includes every other game's scores from weekly, monthly, and all-time results."],
    ],
    links: [
      ["/leaderboard/", "View the all-games leaderboard"],
      ["/number-search", "Play Number Search"],
      ["/number-search-challenge", "Try today's challenge"],
    ],
    schemaType: "CollectionPage",
  },
  {
    route: "/number-path",
    title: "Play Number Path Online Free | Connect Numbers 1 to N Puzzle",
    description:
      "Play free Number Path online — draw one continuous path from 1 to the last number across four levels, cover every cell, use hints, daily challenges, and duels.",
    heading: "Play Number Path Online Free",
    intro:
      "Draw a single continuous path that starts on 1, visits every numbered checkpoint in ascending order, and covers every cell of the grid exactly once. Tap any path cell to cut back and redraw, use up to two hints when stuck, and finish on the last number to win.",
    sections: [
      ["Four levels from 5×5 to 8×8", "Easy is a 5×5 grid with numbers 1–5, Medium 6×6 with numbers 1–6, Hard 7×7 with numbers 1–8, and Expert 8×8 with numbers 1–10. Easy and Medium suit Kids mode; Hard and Expert are the Adult challenges."],
      ["One line covers the whole board", "Every cell must belong to the path exactly once. The path starts on 1, enters each checkpoint in order, and only enters the final number after every cell has been covered."],
      ["Backtrack and redraw", "Tap any cell already on your path to cut the line back to that point, or drag backwards over earlier cells to undo. Resets clear the whole path and cost 5% each beyond the free allowance (floor 45%)."],
      ["How scoring works", "Ranked points follow the shared unified curve: the Number Path level base is around 198 / 387 / 685 / 1,157 (Easy → Expert), with speed and move efficiency each adding up to +10%. Each hint costs 20% (floor 60%), and every completed puzzle awards XP and gems by level."],
      ["Daily challenge and duels", "The daily Number Path challenge gives everyone the same seeded grid and checkpoints each day and ranks scores on the daily leaderboard. Friend challenges use the same puzzle and solution for both players."],
      ["Number Path technique", "Plan ahead from the next checkpoint and sweep through corners and edges early so you do not strand a cell. Each board always has a guaranteed solution from its seed."],
    ],
    faq: [
      ["Is Number Path free?", "Yes — all four levels are free, with daily challenges and duels."],
      ["What are the Number Path levels?", "Easy is 5×5 with numbers 1–5, Medium 6×6 with numbers 1–6, Hard 7×7 with numbers 1–8, and Expert 8×8 with numbers 1–10."],
      ["Can I visit numbers out of order?", "No. The path must reach 1 first, then 2, then 3, and so on, ending on the highest number with every cell of the grid covered exactly once."],
    ],
    links: [
      ["/number-path-challenge", "Play today's Number Path challenge"],
      ["/leaderboard/number-path/", "View the Number Path leaderboard"],
      ["/guides", "Read the Number Path guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/number-path-challenge",
    title: "Daily Number Path Challenge | Play Brain Games . Online",
    description:
      "Play today's shared Number Path puzzle — the same seeded grid and numbered checkpoints for every player — and compare your score on the daily leaderboard.",
    heading: "Daily Number Path Challenge",
    intro:
      "Everyone gets the same seeded Number Path grid each day, refreshed at 00:00 UTC. Draw one continuous path from 1 to the last number that covers every cell and post your best score.",
    sections: [
      ["One shared puzzle each day", "The daily Number Path challenge gives every player the same grid, checkpoint layout, and seed."],
      ["Score by speed and accuracy", "Points reward fast solves, fewer resets, and fewer hints, so a clean run ranks higher."],
      ["Compare with other players", "The daily leaderboard shows scores and completion times so you can compare your solving."],
    ],
    links: [
      ["/number-path", "Play Number Path"],
      ["/leaderboard/number-path/", "View the Number Path leaderboard"],
      ["/guides", "Read the Number Path guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/leaderboard/number-path",
    title: "Number Path Leaderboard | Play Brain Games . Online",
    description:
      "Compare all-time Number Path points across Easy, Medium, Hard, and Expert levels.",
    heading: "Number Path Leaderboard",
    intro:
      "See the players with the highest combined points across completed Number Path puzzles of every level.",
    sections: [
      ["Scores across every level", "Points from completed Easy, Medium, Hard, and Expert puzzles count toward this all-time board."],
      ["Compare all games", "The all-games leaderboard also includes every other game's scores from weekly, monthly, and all-time results."],
    ],
    links: [
      ["/leaderboard/", "View the all-games leaderboard"],
      ["/number-path", "Play Number Path"],
      ["/number-path-challenge", "Try today's challenge"],
    ],
    schemaType: "CollectionPage",
  },

  {
    route: "/color-connect",
    title: "Play Color Connect Online Free | Link Matching Colors Puzzle",
    description:
      "Play free Color Connect online — draw free-style non-crossing lines between matching colored dots along opposite edges, top/bottom or left/right. Easy, Medium, Hard, and Expert levels, daily challenges, and duels.",
    heading: "Play Color Connect Online Free",
    intro:
      "Each board places matching colored dots in pairs along opposite edges — all across the top and bottom, or all down the left and right. Draw a freehand line between each matching pair without touching or crossing another color's line or dot, and a board is complete when every pair is connected. Redraw lines freely and use up to two hints when stuck.",
    sections: [
      ["Four levels with growing color pairs", "Easy has 4 color pairs, Medium 5, Hard 6, and Expert 7. Easy and Medium suit Kids mode; Hard and Expert are the Adult challenges."],
      ["Free-style lines on opposite edges", "Press any colored dot and drag a freehand line — straight or curved — to its matching twin. Lines do not follow grid cells and do not need to cover the board; they only cannot touch or cross another color's line or pass through another color's dot."],
      ["Redraw without resetting", "Start again from either dot of a completed color to redraw that line; the old line is replaced when the new one reaches its matching dot. Only a full reset clears every line and costs 5% each beyond the free allowance (floor 45%)."],
      ["How scoring works", "Ranked points follow the shared unified curve: the Color Connect level base is around 198 / 387 / 685 / 1,157 (Easy → Expert), with speed and move efficiency each adding up to +10%. Each hint costs 20% (floor 60%), and every completed puzzle awards XP and gems by level."],
      ["Daily challenge and duels", "The daily Color Connect challenge gives everyone the same seeded board each day and ranks scores on the daily leaderboard. Friend challenges use the same layout and seed for both players."],
      ["Color Connect technique", "Work from outer pairs inward — colors near the ends of the edges usually have the least room to curve. Leave open space for longer inner pairs, and keep lines smooth rather than hugging another color. Every board always has a non-crossing solution from its seed."],
    ],
    faq: [
      ["Is Color Connect free?", "Yes — all four levels are free, with daily challenges and duels."],
      ["What are the Color Connect levels?", "Easy has 4 color pairs, Medium 5, Hard 6, and Expert 7."],
      ["Where are the colored dots placed?", "On opposite edges of the board — either all across the top and bottom, or all down the left and right. Each color has one dot on each edge."],
      ["Can two color lines cross?", "No. Lines are free-style and do not need to follow cells or cover the board, but a line cannot touch or cross another color's line or pass through another color's dot."],
    ],
    links: [
      ["/color-connect-challenge", "Play today's Color Connect challenge"],
      ["/leaderboard/color-connect/", "View the Color Connect leaderboard"],
      ["/guides", "Read the Color Connect guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/color-connect-challenge",
    title: "Daily Color Connect Challenge | Play Brain Games . Online",
    description:
      "Play today's shared Color Connect puzzle — the same seeded layout and color pairs for every player — and compare your score on the daily leaderboard.",
    heading: "Daily Color Connect Challenge",
    intro:
      "Everyone gets the same seeded Color Connect board each day, refreshed at 00:00 UTC. Draw a free-style line between every matching color pair without crossing another color's line, then post your best score.",
    sections: [
      ["One shared puzzle each day", "The daily Color Connect challenge gives every player the same opposite-edge layout, dot positions, color pairs, and seed."],
      ["Score by speed and accuracy", "Points reward fast solves, fewer resets, and fewer hints, so a clean run ranks higher."],
      ["Compare with other players", "The daily leaderboard shows scores and completion times so you can compare your path planning."],
    ],
    links: [
      ["/color-connect", "Play Color Connect"],
      ["/leaderboard/color-connect/", "View the Color Connect leaderboard"],
      ["/guides", "Read the Color Connect guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/leaderboard/color-connect",
    title: "Color Connect Leaderboard | Play Brain Games . Online",
    description:
      "Compare all-time Color Connect points across Easy, Medium, Hard, and Expert levels — free-style opposite-edge line puzzles with 4 to 7 color pairs.",
    heading: "Color Connect Leaderboard",
    intro:
      "See the players with the highest combined points across completed Color Connect puzzles of every level, from 4 color pairs on Easy up to 7 on Expert.",
    sections: [
      ["Scores across every level", "Points from completed Easy, Medium, Hard, and Expert puzzles count toward this all-time board."],
      ["Compare all games", "The all-games leaderboard also includes every other game's scores from weekly, monthly, and all-time results."],
    ],
    links: [
      ["/leaderboard/", "View the all-games leaderboard"],
      ["/color-connect", "Play Color Connect"],
      ["/color-connect-challenge", "Try today's challenge"],
    ],
    schemaType: "CollectionPage",
  },
  {
    route: "/mastermind",
    title: "Play Mastermind Online Free | Crack the Hidden Code Puzzle",
    description:
      "Play free Mastermind online — deduce a hidden ordered code from exact and misplaced feedback across four levels, in numbers, colors, letters, or icons, with hints, daily challenges, and duels.",
    heading: "Play Mastermind Online Free",
    intro:
      "Guess the secret ordered code one row at a time. Every guess tells you how many pegs are exactly right and how many more are right but in the wrong position. Use that feedback to narrow the code before your tries run out, switch between number, color, letter, and icon symbols (icon pegs follow the icon set selected in Theme), and use up to three hints when stuck.",
    sections: [
      ["Four levels from 4 to 5 pegs", "Easy uses 4 pegs and 4 symbols; Medium uses 4 pegs and 5 symbols; Hard uses 5 pegs and 6 symbols; Expert uses 5 pegs and 7 symbols. Every level gives 12 tries. Easy and Medium suit Kids mode; Hard and Expert are the Adult challenges."],
      ["Exact and misplaced feedback", "Each guess is scored twice: exact pegs are the right symbol in the right position, and misplaced pegs are the right symbol in the wrong position. Duplicate symbols in the secret and guess are counted carefully so each peg is matched at most once."],
      ["Four symbol styles", "Play with numbers, colors, letters, or icons. Icon pegs use the icon set selected in Theme, and changing style during a game starts a new game."],
      ["Hints and scoring", "Each hint reveals one secret position and costs 20% of the ranked score (floor 40%). Ranked points follow the shared unified curve: the Mastermind level base is around 264 / 499 / 881 / 1,461 (Easy → Expert), and solving with fewer guesses or beating par each adds up to +10%. Only solved codes earn points, XP, and gems."],
      ["Daily challenge and duels", "The daily Mastermind challenge gives everyone the same seeded code and symbol set each day and ranks scores on the daily leaderboard. Friend challenges use the same code for both players."],
      ["Mastermind technique", "Open with distinct symbols to learn which ones are in the code, then place them by comparing exact counts across rows. When a repeat is possible, test one symbol twice to confirm whether duplicates are present."],
    ],
    faq: [
      ["Is Mastermind free?", "Yes — all four levels, all four symbol styles, daily challenges, and duels are free."],
      ["What are the Mastermind levels?", "Easy is 4 pegs with 4 symbols, Medium is 4 pegs with 5 symbols, Hard is 5 pegs with 6 symbols, and Expert is 5 pegs with 7 symbols. Every level gives 12 tries."],
      ["What do the feedback dots mean?", "Exact feedback means the symbol is correct and in the right position. Misplaced feedback means the symbol is in the secret code but in a different position."],
      ["How are duplicate symbols counted?", "Each guess peg is matched once. Exact matches are counted first, then remaining guess pegs are compared against remaining unmatched secret pegs for misplaced matches."],
    ],
    links: [
      ["/mastermind-challenge", "Play today's Mastermind challenge"],
      ["/leaderboard/mastermind/", "View the Mastermind leaderboard"],
      ["/guides", "Read the Mastermind guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/mastermind-challenge",
    title: "Daily Mastermind Challenge | Play Brain Games . Online",
    description:
      "Play today's shared Mastermind code — the same secret code and symbol set for every player — and compare your score on the daily leaderboard.",
    heading: "Daily Mastermind Challenge",
    intro:
      "Everyone gets the same secret code each day, refreshed at 00:00 UTC. Crack it in as few tries and as little time as you can and post your best score.",
    sections: [
      ["One shared code each day", "The daily Mastermind challenge gives every player the same secret code, symbol count, and seed."],
      ["Score by tries and speed", "Points reward solving with tries to spare and finishing under par time, while hints reduce the score."],
      ["Compare with other players", "The daily leaderboard shows scores and completion times so you can compare your deduction."],
    ],
    links: [
      ["/mastermind", "Play Mastermind"],
      ["/leaderboard/mastermind/", "View the Mastermind leaderboard"],
      ["/guides", "Read the Mastermind guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/leaderboard/mastermind",
    title: "Mastermind Leaderboard | Play Brain Games . Online",
    description:
      "Compare all-time Mastermind points across Easy, Medium, Hard, and Expert levels.",
    heading: "Mastermind Leaderboard",
    intro:
      "See the players with the highest combined points across solved Mastermind codes of every level.",
    sections: [
      ["Scores across every level", "Points from solved Easy, Medium, Hard, and Expert codes count toward this all-time board."],
      ["Compare all games", "The all-games leaderboard also includes every other game's scores from weekly, monthly, and all-time results."],
    ],
    links: [
      ["/leaderboard/", "View the all-games leaderboard"],
      ["/mastermind", "Play Mastermind"],
      ["/mastermind-challenge", "Try today's challenge"],
    ],
    schemaType: "CollectionPage",
  },
  {
    route: "/typing-rush",
    title: "Play Typing Rush Online Free | Timed Typing Game",
    description:
      "Play free Typing Rush online — type words and sentences before the countdown runs out across four levels, with hints, daily challenges, and friend duels.",
    heading: "Play Typing Rush Online Free",
    intro:
      "Type each word or sentence before the countdown runs out. Prompts get longer as you level up — short words, longer words, short sentences, then long sentences — and your ranked score is driven by prompts completed, typing accuracy, and time saved.",
    sections: [
      ["Four levels from words to sentences", "Easy gives 12 short words in 90 seconds; Medium 14 longer words in 2 minutes; Hard 10 short sentences in 3 minutes; Expert 10 long sentences in 4 minutes. Easy and Medium suit Kids mode; Hard and Expert are the Adult challenges."],
      ["Countdown timer and prompts", "The current prompt is shown with your typed characters highlighted and completes automatically when your input matches exactly. The countdown pauses when you pause the game, and progress saves automatically so you can resume later."],
      ["Scoring, accuracy, and hints", "Ranked points use the shared unified curve: the Typing Rush level base is around 213 / 396 / 693 / 1,146 (Easy → Expert). Prompts completed and typing accuracy set the efficiency component, and finishing all target prompts with time saved adds a speed bonus of up to +10% — the old per-prompt unit points plus one point per character are no longer used. Each of up to three time hints adds 5 seconds at a 10% score cost (penalty floor 70%)."],
      ["Daily challenge and duels", "The daily Typing Rush challenge gives everyone the same seeded prompts each day and ranks scores on the daily leaderboard. Friend challenges use the same prompts for both players."],
      ["Typing technique", "Type at a steady rhythm instead of racing and backspacing — every mismatched keystroke lowers your accuracy factor. Look one word ahead in sentences so your fingers keep moving smoothly."],
    ],
    faq: [
      ["Is Typing Rush free?", "Yes — all four levels, daily challenges, and duels are free."],
      ["What are the Typing Rush levels?", "Easy is 12 short words in 90 seconds, Medium is 14 longer words in 2 minutes, Hard is 10 short sentences in 3 minutes, and Expert is 10 long sentences in 4 minutes."],
      ["How are points calculated?", "Ranked points follow the shared unified curve: prompts completed and accuracy set efficiency, saved time adds a speed bonus, and the level base runs from about 213 (Easy) to 1,263 (Expert). The old unit-points-per-prompt plus one-point-per-character formula is retired."],
    ],
    links: [
      ["/typing-rush-challenge", "Play today's Typing Rush challenge"],
      ["/leaderboard/typing-rush/", "View the Typing Rush leaderboard"],
      ["/guides", "Read the Typing Rush guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/typing-rush-challenge",
    title: "Daily Typing Rush Challenge | Play Brain Games . Online",
    description:
      "Play today's shared Typing Rush challenge — the same typing prompts for every player — and compare your score on the daily leaderboard.",
    heading: "Daily Typing Rush Challenge",
    intro:
      "Everyone types the same shared prompts each day, refreshed at 00:00 UTC. Finish as many prompts as you can before the countdown ends and post your best score.",
    sections: [
      ["One shared set of prompts each day", "The daily Typing Rush challenge gives every player the same prompts, difficulty, and seed."],
      ["Type cleanly for the best score", "Ranked points reward prompts completed, typing accuracy, and time saved on the shared scoring curve."],
      ["Compare with other players", "The daily leaderboard shows scores and completion times so you can compare your typing speed."],
    ],
    links: [
      ["/typing-rush", "Play Typing Rush"],
      ["/leaderboard/typing-rush/", "View the Typing Rush leaderboard"],
      ["/guides", "Read the Typing Rush guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/leaderboard/typing-rush",
    title: "Typing Rush Leaderboard | Play Brain Games . Online",
    description:
      "Compare all-time Typing Rush points across Easy, Medium, Hard, and Expert levels.",
    heading: "Typing Rush Leaderboard",
    intro:
      "See the players with the highest combined points across completed Typing Rush rounds of every level.",
    sections: [
      ["Scores across every level", "Points from completed Easy, Medium, Hard, and Expert rounds count toward this all-time board."],
      ["Compare all games", "The all-games leaderboard also includes every other game's scores from weekly, monthly, and all-time results."],
    ],
    links: [
      ["/leaderboard/", "View the all-games leaderboard"],
      ["/typing-rush", "Play Typing Rush"],
      ["/typing-rush-challenge", "Try today's challenge"],
    ],
    schemaType: "CollectionPage",
  },
  {
    route: "/maze",
    title: "Play Maze Online Free | Find the Exit",
    description:
      "Navigate a freshly generated maze from the green start to the red exit. Play four difficulty levels with keyboard or on-screen controls, undo, hints, daily challenges, and leaderboards.",
    heading: "Play Maze Online Free",
    intro:
      "Find your way through a generated maze. Move from the green starting cell to the red exit using the arrow keys, WASD, or the on-screen controls.",
    sections: [
      ["Four levels, growing boards", "Choose Easy 8×8, Medium 12×12, Hard 16×16, or Expert 20×20 mazes. Game Mode controls which levels are available."],
      ["Navigate and plan", "Open passages connect every maze cell. Undo a move, reset the same maze, or use a hint to highlight the solution route."],
      ["How scoring works", "Points reward faster completion and efficient routes. Completed wins can earn profile XP and gems."],
      ["Daily shared maze", "The daily challenge gives everyone the same seeded maze for that UTC day and includes its own leaderboard."],
      ["Play as a guest or save progress", "Start without an account. Optional sign-in connects your results, stats, and rewards to your profile."],
    ],
    links: [
      ["/maze-challenge", "Play today's Maze challenge"],
      ["/leaderboard/maze/", "View the Maze leaderboard"],
      ["/guides", "Read the puzzle guides"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/maze-challenge",
    title: "Daily Maze Challenge | Play Brain Games . Online",
    description:
      "Navigate today's shared Maze — the same seeded layout for every player — and compare your score on the daily leaderboard.",
    heading: "Daily Maze Challenge",
    intro:
      "Everyone gets the same generated maze each UTC day. Find the route from the green start to the red exit and compare your completion with other players.",
    sections: [
      ["One shared maze each day", "The daily Maze challenge uses a stable seed so every player gets the same layout for that date."],
      ["Score by speed and efficiency", "Faster completions and shorter routes earn more points. Finishing the maze also earns profile rewards."],
      ["Replay past daily mazes", "Choose a previous date to replay its shared maze and compare results on that day's leaderboard."],
    ],
    links: [
      ["/maze", "Play Maze"],
      ["/leaderboard/maze/", "View the Maze leaderboard"],
      ["/guides", "Read the puzzle guides"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/leaderboard/maze",
    title: "Maze Leaderboard | Play Brain Games . Online",
    description:
      "Compare all-time Maze points across Easy, Medium, Hard, and Expert levels.",
    heading: "Maze Leaderboard",
    intro:
      "See the players with the highest points across completed mazes of every level.",
    sections: [
      ["Scores across every level", "Completed wins rank by points, which reward fast and efficient routes."],
      ["Compare daily results", "Each daily Maze challenge also has a leaderboard for that day's shared layout."],
    ],
    links: [
      ["/leaderboard/", "View the all-games leaderboard"],
      ["/maze", "Play Maze"],
      ["/maze-challenge", "Try today's Maze challenge"],
    ],
    schemaType: "CollectionPage",
  },
  {
    route: "/ball-roll",
    title: "Play Ball Roll Online Free | Rotate Tracks and Roll",
    description:
      "Play free Ball Roll online — a rotating-track path puzzle. Turn tiles until a continuous route connects the top source to the bottom goal. Easy 4×4 to Expert 10×10 boards with daily challenges, duels, and leaderboards.",
    heading: "Play Ball Roll Online Free",
    intro:
      "A source sits at the top of the board and a goal at the bottom, with track tiles in between. Rotate tiles until the track forms one continuous path so the ball rolls all the way down.",
    sections: [
      ["Four levels, growing boards", "Choose Easy 4×4, Medium 6×6, Hard 8×8, or Expert 10×10. Easy and Medium suit Kids mode; Hard and Expert are the Adult challenges."],
      ["Rotate to connect source and goal", "Tap or click a tile to rotate it a quarter-turn. Each board is generated as a perfect maze, so the solved network has a single valid route from source to goal."],
      ["How scoring works", "Points scale with the level base, solve speed against par time, and rotation efficiency against the board's par move count. Solved boards award XP and gems scaled by level."],
      ["Daily challenge and duels", "The daily Ball Roll challenge gives everyone the same seeded board each day, and you can challenge friends to beat your score head-to-head."],
      ["Ball Roll tips", "Start at the source and work outward along the connected path. Fix openings that face walls or unmatched neighbours first, and avoid rotating tiles you do not need — every extra turn lowers your efficiency."],
    ],
    links: [
      ["/ball-roll-challenge", "Play today's Ball Roll challenge"],
      ["/leaderboard/ball-roll/", "View the Ball Roll leaderboard"],
      ["/guides", "Read the Ball Roll guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/ball-roll-challenge",
    title: "Daily Ball Roll Challenge | Play Brain Games . Online",
    description:
      "Play today's shared Ball Roll board — the same seeded track puzzle for every player — and compare your score on the daily leaderboard.",
    heading: "Daily Ball Roll Challenge",
    intro:
      "Everyone gets the same Ball Roll seed each day, refreshed at 00:00 UTC. Rotate the tiles to connect source to goal and post your score.",
    sections: [
      ["One shared board each day", "The daily Ball Roll challenge gives every player the same track layout and tile orientations."],
      ["Score by speed and efficiency", "Points reward fast solves and efficient rotations, so a clean run ranks higher."],
      ["Replay past daily boards", "Choose a previous date to replay its shared board and compare results on that day's leaderboard."],
    ],
    links: [
      ["/ball-roll", "Play Ball Roll"],
      ["/leaderboard/ball-roll/", "View the Ball Roll leaderboard"],
      ["/guides", "Read the Ball Roll guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/leaderboard/ball-roll",
    title: "Ball Roll Leaderboard | Play Brain Games . Online",
    description:
      "Compare all-time Ball Roll points across Easy, Medium, Hard, and Expert levels.",
    heading: "Ball Roll Leaderboard",
    intro:
      "See the players with the highest points across completed Ball Roll boards of every level.",
    sections: [
      ["Scores across every level", "Completed wins rank by points, which reward fast solves and efficient rotations."],
      ["Compare daily results", "Each daily Ball Roll challenge also has a leaderboard for that day's shared board."],
    ],
    links: [
      ["/leaderboard/", "View the all-games leaderboard"],
      ["/ball-roll", "Play Ball Roll"],
      ["/ball-roll-challenge", "Try today's Ball Roll challenge"],
    ],
    schemaType: "CollectionPage",
  },
  {
    route: "/shikaku",
    title: "Play Shikaku Online Free | Rectangle Partition Puzzle",
    description:
      "Play free Shikaku online — a rectangle partition puzzle. Draw rectangles so each numbered clue's area matches and the whole grid is tiled with no gaps or overlaps. Easy, Medium, Hard, and Expert levels, daily challenges, and duels.",
    heading: "Play Shikaku Online Free",
    intro:
      "Numbered clue cells fix each rectangle's area — drag corner to corner to partition the entire grid so every rectangle holds exactly one clue and matches its number.",
    sections: [
      ["Four levels, growing difficulty", "Easy partitions a 5×5 grid with 4–7 rectangles, Medium 6×6 with 6–9, Hard 7×7 with 8–12, and Expert 8×8 with 10–15 — your Game Mode controls which levels appear."],
      ["Exact-area rectangle mechanics", "Each clue shows the area its rectangle must cover. Rectangles must tile the board — no overlaps, no gaps — and each must contain exactly one clue."],
      ["How scoring works", "Points scale with the level base, completion speed against par time, and move efficiency under the par rectangle count. Solved boards award XP and gems scaled by level."],
      ["Daily challenge and duels", "The daily Shikaku challenge gives everyone the same seeded board each day, and you can challenge friends to beat your score head-to-head."],
      ["Shikaku technique", "Corner and edge clues have the fewest ways to grow, so solve them first. Check that every remaining clue can still reach its required area before committing a rectangle."],
      ["Reading the constraints", "A clue of 6 could be 1×6, 2×3, or 3×2 — neighboring clues decide which shapes are possible. Propagate those constraints and the partition becomes forced."],
    ],
    faq: [
      ["Is Shikaku free?", "Yes — all levels are free, with daily challenges and duels."],
      ["What are the Shikaku levels?", "Easy partitions 5×5 with 4–7 rectangles, Medium 6×6 with 6–9, Hard 7×7 with 8–12, Expert 8×8 with 10–15."],
    ],
    links: [
      ["/shikaku-challenge", "Play today's Shikaku challenge"],
      ["/leaderboard/shikaku/", "View the Shikaku leaderboard"],
      ["/guides", "Read the Shikaku guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/shikaku-challenge",
    title: "Daily Shikaku Challenge | Play Brain Games . Online",
    description:
      "Play today's shared Shikaku board — the same seeded puzzle for every player — and compare your score on the daily leaderboard.",
    heading: "Daily Shikaku Challenge",
    intro:
      "Everyone gets the same seeded grid each day, refreshed at 00:00 UTC. Partition the grid into clue-matching rectangles to post your score.",
    sections: [
      ["One shared board each day", "The daily Shikaku challenge gives every player the same clues, grid, and rectangle count."],
      ["Score by speed and efficiency", "Points reward fast completion and a low rectangle count, so a clean solve ranks higher."],
      ["Compare with other players", "The daily leaderboard shows scores and completion times so you can benchmark your partition planning."],
    ],
    links: [
      ["/shikaku", "Play Shikaku"],
      ["/leaderboard/shikaku/", "View the Shikaku leaderboard"],
      ["/guides", "Read the Shikaku guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/leaderboard/shikaku",
    title: "Shikaku Leaderboard | Play Brain Games . Online",
    description:
      "Compare all-time Shikaku scores across Easy, Medium, Hard, and Expert levels.",
    heading: "Shikaku Leaderboard",
    intro:
      "See the players with the highest combined points across completed Shikaku boards of every level.",
    sections: [
      ["Scores across every level", "Points from completed Easy, Medium, Hard, and Expert boards count toward this all-time board."],
      ["Compare all games", "The all-games leaderboard also includes every other game's scores from weekly, monthly, and all-time results."],
    ],
    links: [
      ["/leaderboard/", "View the all-games leaderboard"],
      ["/shikaku", "Play Shikaku"],
      ["/shikaku-challenge", "Try today's challenge"],
    ],
    schemaType: "CollectionPage",
  },
  {
    route: "/ring-sort",
    title: "Play Ring Sort Online Free | Peg Puzzle",
    description:
      "Play free Ring Sort online — the classic peg puzzle. Slide the top ring of one peg onto another, matching colors or using empty pegs, until every peg holds a single color. Easy, Medium, Hard, and Expert levels, daily challenges, and duels.",
    heading: "Play Ring Sort Online Free",
    intro:
      "Colored rings are stacked on vertical pegs — move the top ring of one peg onto another, but only onto a matching color or an empty peg, until every peg holds a single color.",
    sections: [
      ["Four levels, growing difficulty", "Easy sorts 3 colors on 5 pegs, Medium 4 colors on 6 pegs, Hard 5 colors on 7 pegs, and Expert 6 colors on 8 pegs — your Game Mode controls which levels appear."],
      ["Match-or-empty mechanics", "Only the top ring of a peg can move, and it lands only on a matching color or an empty peg — plan which color surfaces next."],
      ["How scoring works", "Points scale with the level base, completion speed against par time, and move efficiency under the par move count. Solved boards award XP and gems scaled by level."],
      ["Daily challenge and duels", "The daily Ring Sort challenge gives everyone the same seeded board each day, and you can challenge friends to beat your score head-to-head."],
      ["Ring Sort strategy", "Move rings between pegs to group colours. Plan several moves ahead — each move is permanent, and the goal state needs every peg holding a single colour."],
      ["Empty peg usage", "An empty peg is your only way to reorder rings. Use it to stage a sequence, never as permanent storage."],
    ],
    faq: [
      ["Is Ring Sort free?", "Yes — all levels are free, with daily challenges."],
      ["What is the goal in Ring Sort?", "Sort all rings so each peg contains only one colour."],
    ],
    links: [
      ["/ring-sort-challenge", "Play today's Ring Sort challenge"],
      ["/leaderboard/ring-sort/", "View the Ring Sort leaderboard"],
      ["/guides", "Read the Ring Sort guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/ring-sort-challenge",
    title: "Daily Ring Sort Challenge | Play Brain Games . Online",
    description:
      "Play today's shared Ring Sort board — the same seeded puzzle for every player — and compare your score on the daily leaderboard.",
    heading: "Daily Ring Sort Challenge",
    intro:
      "Everyone gets the same seeded pegs each day, refreshed at 00:00 UTC. Sort every color onto its own peg to post your score.",
    sections: [
      ["One shared board each day", "The daily Ring Sort challenge gives every player the same rings, pegs, and colors."],
      ["Score by speed and efficiency", "Points reward fast completion and a low move count, so a clean solve ranks higher."],
      ["Compare with other players", "The daily leaderboard shows scores and completion times so you can benchmark your sorting plan."],
    ],
    links: [
      ["/ring-sort", "Play Ring Sort"],
      ["/leaderboard/ring-sort/", "View the Ring Sort leaderboard"],
      ["/guides", "Read the Ring Sort guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/leaderboard/ring-sort",
    title: "Ring Sort Leaderboard | Play Brain Games . Online",
    description:
      "Compare all-time Ring Sort scores across Easy, Medium, Hard, and Expert levels.",
    heading: "Ring Sort Leaderboard",
    intro:
      "See the players with the highest combined points across completed Ring Sort boards of every level.",
    sections: [
      ["Scores across every level", "Points from completed Easy, Medium, Hard, and Expert boards count toward this all-time board."],
      ["Compare all games", "The all-games leaderboard also includes every other game's scores from weekly, monthly, and all-time results."],
    ],
    links: [
      ["/leaderboard/", "View the all-games leaderboard"],
      ["/ring-sort", "Play Ring Sort"],
      ["/ring-sort-challenge", "Try today's challenge"],
    ],
    schemaType: "CollectionPage",
  },
  {
    route: "/bolt-sort",
    title: "Play Bolt Sort Online Free | Peg Puzzle",
    description:
      "Play free Bolt Sort online — the workshop peg puzzle. Stack colored bolts and nuts on pegs, matching colors or using empty pegs, until every peg holds a single color. Easy, Medium, Hard, and Expert levels, daily challenges, and duels.",
    heading: "Play Bolt Sort Online Free",
    intro:
      "Colored bolts and nuts are stacked on workshop pegs — move the top fastener of one peg onto another, but only onto a matching color or an empty peg, until every peg holds a single color.",
    sections: [
      ["Four levels, growing difficulty", "Easy sorts 3 colors on 5 pegs, Medium 4 colors on 6 pegs, Hard 5 colors on 7 pegs, and Expert 6 colors on 8 pegs — your Game Mode controls which levels appear."],
      ["Match-or-empty mechanics", "Only the top bolt or nut of a peg can move, and it lands only on a matching color or an empty peg — plan which color surfaces next."],
      ["How scoring works", "Points scale with the level base, completion speed against par time, and move efficiency under the par move count. Solved boards award XP and gems scaled by level."],
      ["Daily challenge and duels", "The daily Bolt Sort challenge gives everyone the same seeded board each day, and you can challenge friends to beat your score head-to-head."],
      ["Bolt Sort tactics", "Sort bolts by size or type onto the correct pegs. Move the most-constrained bolts first — pieces with few legal destinations limit your options if left too long."],
      ["Undo and planning", "Unlimited undo lets you experiment safely. On larger boards, sketch the target arrangement before moving anything."],
    ],
    faq: [
      ["Is Bolt Sort free?", "Yes — all levels are free, with daily challenges."],
      ["What is the goal in Bolt Sort?", "Place every bolt onto its matching peg or slot until the board is sorted."],
    ],
    links: [
      ["/bolt-sort-challenge", "Play today's Bolt Sort challenge"],
      ["/leaderboard/bolt-sort/", "View the Bolt Sort leaderboard"],
      ["/guides", "Read the Bolt Sort guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/bolt-sort-challenge",
    title: "Daily Bolt Sort Challenge | Play Brain Games . Online",
    description:
      "Play today's shared Bolt Sort board — the same seeded puzzle for every player — and compare your score on the daily leaderboard.",
    heading: "Daily Bolt Sort Challenge",
    intro:
      "Everyone gets the same seeded pegs each day, refreshed at 00:00 UTC. Sort every color onto its own peg to post your score.",
    sections: [
      ["One shared board each day", "The daily Bolt Sort challenge gives every player the same bolts, nuts, pegs, and colors."],
      ["Score by speed and efficiency", "Points reward fast completion and a low move count, so a clean solve ranks higher."],
      ["Compare with other players", "The daily leaderboard shows scores and completion times so you can benchmark your sorting plan."],
    ],
    links: [
      ["/bolt-sort", "Play Bolt Sort"],
      ["/leaderboard/bolt-sort/", "View the Bolt Sort leaderboard"],
      ["/guides", "Read the Bolt Sort guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/leaderboard/bolt-sort",
    title: "Bolt Sort Leaderboard | Play Brain Games . Online",
    description:
      "Compare all-time Bolt Sort scores across Easy, Medium, Hard, and Expert levels.",
    heading: "Bolt Sort Leaderboard",
    intro:
      "See the players with the highest combined points across completed Bolt Sort boards of every level.",
    sections: [
      ["Scores across every level", "Points from completed Easy, Medium, Hard, and Expert boards count toward this all-time board."],
      ["Compare all games", "The all-games leaderboard also includes every other game's scores from weekly, monthly, and all-time results."],
    ],
    links: [
      ["/leaderboard/", "View the all-games leaderboard"],
      ["/bolt-sort", "Play Bolt Sort"],
      ["/bolt-sort-challenge", "Try today's challenge"],
    ],
    schemaType: "CollectionPage",
  },
  {
    route: "/traffic-jam",
    title: "Play Traffic Jam Online Free | Rush Hour Puzzle",
    description:
      "Play free Traffic Jam online — the Rush Hour-style puzzle. Slide cars along their lanes and drive every vehicle off the board. Easy, Medium, Hard, and Expert levels, daily challenges, and duels.",
    heading: "Play Traffic Jam Online Free",
    intro:
      "A packed parking lot blocks every exit — slide cars forward or back along their own lane, but only into empty cells, and only the car at the front of a lane can drive off the board. Clear every vehicle to win.",
    sections: [
      ["Four levels, growing difficulty", "Easy clears 8 cars on a 6×6 map, Medium 10 cars on 7×7, Hard 13 cars on 8×8, and Expert 16 cars on 10×10 — your Game Mode controls which levels appear."],
      ["Slide-along-lane mechanics", "Cars move only along their own row or column and only into empty cells — find the right order and the whole lot unjams."],
      ["How scoring works", "Points scale with the level base, completion speed against par time, and move efficiency under the par move count. Cleared lots award XP and gems scaled by level."],
      ["Daily challenge and duels", "The daily Traffic Jam challenge gives everyone the same seeded traffic each day, and you can challenge friends to beat your score head-to-head."],
      ["Traffic Jam strategy", "The exit is the goal — clear cars blocking the target vehicle first. Work backwards: identify which cars must move to free your path, then clear them in order."],
      ["Minimal moves", "Every move counts toward your score. Before moving a car, check whether it actually advances the target's path — decorative moves waste your budget."],
    ],
    faq: [
      ["Is Traffic Jam free?", "Yes — all levels are free, with daily challenges."],
      ["What is the goal in Traffic Jam?", "Slide cars out of the jammed grid so the highlighted vehicle can exit."],
    ],
    links: [
      ["/traffic-jam-challenge", "Play today's Traffic Jam challenge"],
      ["/leaderboard/traffic-jam/", "View the Traffic Jam leaderboard"],
      ["/guides", "Read the Traffic Jam guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/traffic-jam-challenge",
    title: "Daily Traffic Jam Challenge | Play Brain Games . Online",
    description:
      "Play today's shared Traffic Jam board — the same seeded traffic for every player — and compare your score on the daily leaderboard.",
    heading: "Daily Traffic Jam Challenge",
    intro:
      "Everyone gets the same seeded parking lot each day, refreshed at 00:00 UTC. Clear every car off the board to post your score.",
    sections: [
      ["One shared lot each day", "The daily Traffic Jam challenge gives every player the same grid, cars, and lanes."],
      ["Score by speed and efficiency", "Points reward fast completion and a low move count, so a clean clear ranks higher."],
      ["Compare with other players", "The daily leaderboard shows scores and completion times so you can benchmark your route."],
    ],
    links: [
      ["/traffic-jam", "Play Traffic Jam"],
      ["/leaderboard/traffic-jam/", "View the Traffic Jam leaderboard"],
      ["/guides", "Read the Traffic Jam guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/leaderboard/traffic-jam",
    title: "Traffic Jam Leaderboard | Play Brain Games . Online",
    description:
      "Compare all-time Traffic Jam scores across Easy, Medium, Hard, and Expert levels.",
    heading: "Traffic Jam Leaderboard",
    intro:
      "See the players with the highest combined points across completed Traffic Jam boards of every level.",
    sections: [
      ["Scores across every level", "Points from completed Easy, Medium, Hard, and Expert boards count toward this all-time board."],
      ["Compare all games", "The all-games leaderboard also includes every other game's scores from weekly, monthly, and all-time results."],
    ],
    links: [
      ["/leaderboard/", "View the all-games leaderboard"],
      ["/traffic-jam", "Play Traffic Jam"],
      ["/traffic-jam-challenge", "Try today's challenge"],
    ],
    schemaType: "CollectionPage",
  },
  {
    route: "/parking-lot",
    title: "Play Parking Lot Online Free | Car Exit Puzzle",
    description:
      "Play free Parking Lot online — slide buses, trucks, trailers, and cars along their lanes to clear a path and drive your target car out through the exit. Easy, Medium, Hard, and Expert levels, daily challenges, and duels.",
    heading: "Play Parking Lot Online Free",
    intro:
      "Your car is boxed in on a crowded 6×6 lot. Buses, trucks, trailers, and other cars are locked to their lanes — horizontal vehicles slide left and right, vertical vehicles slide up and down. Move the blockers aside, open a clear lane, and drive your car out through the exit on the right edge.",
    sections: [
      ["Four levels, growing difficulty", "All four levels use a 6×6 lot: Easy packs 9 vehicles, Medium 11, Hard 12, and Expert 13 — your Game Mode controls which levels appear. Pick your target car emoji on the home screen."],
      ["Lane-locked sliding mechanics", "Each vehicle only moves along its own row or column and occupies its exact cells — plan which blockers must move first to open the exit lane."],
      ["How scoring works", "Points scale with the level base, completion speed against par time, and move efficiency under the par move count. Escaping the lot awards XP and gems scaled by level."],
      ["Daily challenge and duels", "The daily Parking Lot challenge gives everyone the same seeded lot each day, and you can challenge friends to beat your score head-to-head."],
      ["Parking Lot strategy", "Trace your target car's row to the exit — every vehicle in that lane has to move first. Vertical trucks need empty cells above or below before they can leave the row, so clear that space early."],
    ],
    faq: [
      ["Is Parking Lot free?", "Yes — all levels are free, with daily challenges."],
      ["What is the goal in Parking Lot?", "Move the buses, trucks, trailers, and cars blocking your car, then drive your target car out through the exit on the right."],
    ],
    links: [
      ["/parking-lot-challenge", "Play today's Parking Lot challenge"],
      ["/leaderboard/parking-lot/", "View the Parking Lot leaderboard"],
      ["/guides", "Read the Parking Lot guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/parking-lot-challenge",
    title: "Daily Parking Lot Challenge | Play Brain Games . Online",
    description:
      "Play today's shared Parking Lot board — the same seeded lot for every player — and compare your score on the daily leaderboard.",
    heading: "Daily Parking Lot Challenge",
    intro:
      "Everyone gets the same seeded parking lot each day, refreshed at 00:00 UTC. Move the blockers aside and drive your target car out to post your score.",
    sections: [
      ["One shared lot each day", "The daily Parking Lot challenge gives every player the same grid, vehicles, and exit row."],
      ["Score by speed and efficiency", "Points reward fast escapes and a low move count, so a clean solve ranks higher."],
      ["Compare with other players", "The daily leaderboard shows scores and completion times so you can benchmark your route."],
    ],
    links: [
      ["/parking-lot", "Play Parking Lot"],
      ["/leaderboard/parking-lot/", "View the Parking Lot leaderboard"],
      ["/guides", "Read the Parking Lot guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/leaderboard/parking-lot",
    title: "Parking Lot Leaderboard | Play Brain Games . Online",
    description:
      "Compare all-time Parking Lot scores across Easy, Medium, Hard, and Expert levels.",
    heading: "Parking Lot Leaderboard",
    intro:
      "See the players with the highest combined points across completed Parking Lot boards of every level.",
    sections: [
      ["Scores across every level", "Points from completed Easy, Medium, Hard, and Expert boards count toward this all-time board."],
      ["Compare all games", "The all-games leaderboard also includes every other game's scores from weekly, monthly, and all-time results."],
    ],
    links: [
      ["/leaderboard/", "View the all-games leaderboard"],
      ["/parking-lot", "Play Parking Lot"],
      ["/parking-lot-challenge", "Try today's challenge"],
    ],
    schemaType: "CollectionPage",
  },
  {
    route: "/animal-escape",
    title: "Play Animal Escape Online Free | One-Way Puzzle",
    description:
      "Play free Animal Escape online — the one-way sliding puzzle. Each animal moves only toward its arrow and escapes the moment its lane is clear. Easy, Medium, Hard, and Expert levels, daily challenges, and duels.",
    heading: "Play Animal Escape Online Free",
    intro:
      "A pen holds a crowd of one-way animals — each wears an arrow showing the only direction it can slide. Animals only move toward their arrow, and the moment the lane ahead is clear a single tap sends them out. Clear every animal to win.",
    sections: [
      ["Four levels, growing difficulty", "Easy frees 8 animals on a 5×5 pen, Medium 13 animals on 6×6, Hard 15 animals on 6×6, and Expert 20 animals on 7×7 — your Game Mode controls which levels appear."],
      ["One-way movement", "Animals slide only toward their arrow and can never reverse — plan the escape chain before the first move."],
      ["How scoring works", "Points scale with the level base, completion speed against par time, and move efficiency under the par move count. Cleared pens award XP and gems scaled by level."],
      ["Daily challenge and duels", "The daily Animal Escape challenge gives everyone the same seeded animals each day, and you can challenge friends to beat your score head-to-head."],
      ["Animal Escape planning", "Free the animals by clearing paths to the exits. Remove blockers closest to exits first — animals can't pass through occupied tiles, so order matters more than speed."],
      ["Undo freely", "Undo is unlimited — experiment with removal orders without penalty. On crowded boards, sketch the dependency chain before committing."],
    ],
    faq: [
      ["Is Animal Escape free?", "Yes — all levels are free, with daily challenges and duels."],
      ["What is the goal in Animal Escape?", "Clear enough tiles so every animal can reach its exit."],
    ],
    links: [
      ["/animal-escape-challenge", "Play today's Animal Escape challenge"],
      ["/leaderboard/animal-escape/", "View the Animal Escape leaderboard"],
      ["/guides", "Read the Animal Escape guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/animal-escape-challenge",
    title: "Daily Animal Escape Challenge | Play Brain Games . Online",
    description:
      "Play today's shared Animal Escape pen — the same seeded animals for every player — and compare your score on the daily leaderboard.",
    heading: "Daily Animal Escape Challenge",
    intro:
      "Everyone gets the same seeded pen each day, refreshed at 00:00 UTC. Free every animal to post your score.",
    sections: [
      ["One shared pen each day", "The daily Animal Escape challenge gives every player the same grid, animals, and arrows."],
      ["Score by speed and efficiency", "Points reward fast completion and a low move count, so a clean escape ranks higher."],
      ["Compare with other players", "The daily leaderboard shows scores and completion times so you can benchmark your route."],
    ],
    links: [
      ["/animal-escape", "Play Animal Escape"],
      ["/leaderboard/animal-escape/", "View the Animal Escape leaderboard"],
      ["/guides", "Read the Animal Escape guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/leaderboard/animal-escape",
    title: "Animal Escape Leaderboard | Play Brain Games . Online",
    description:
      "Compare all-time Animal Escape scores across Easy, Medium, Hard, and Expert levels.",
    heading: "Animal Escape Leaderboard",
    intro:
      "See the players with the highest combined points across completed Animal Escape pens of every level.",
    sections: [
      ["Scores across every level", "Points from completed Easy, Medium, Hard, and Expert pens count toward this all-time board."],
      ["Compare all games", "The all-games leaderboard also includes every other game's scores from weekly, monthly, and all-time results."],
    ],
    links: [
      ["/leaderboard/", "View the all-games leaderboard"],
      ["/animal-escape", "Play Animal Escape"],
      ["/animal-escape-challenge", "Try today's challenge"],
    ],
    schemaType: "CollectionPage",
  },
  {
    route: "/leaderboard/odd-images",
    title: "Odd Images Leaderboard | Play Brain Games . Online",
    description:
      "Compare all-time Odd Images scores across Easy, Medium, Hard, and Expert levels.",
    heading: "Odd Images Leaderboard",
    intro:
      "See the players with the highest combined points across completed Odd Images games of every level.",
    sections: [
      ["Scores across every level", "Points from completed Easy, Medium, Hard, and Expert rounds count toward this all-time board."],
      ["Compare all games", "The all-games leaderboard also includes every other game's scores from weekly, monthly, and all-time results."],
    ],
    links: [
      ["/leaderboard/", "View the all-games leaderboard"],
      ["/odd-images", "Play Odd Images"],
      ["/themes", "Browse picture themes"],
    ],
    schemaType: "CollectionPage",
  },
  {
    route: "/leaderboard/memory-order",
    title: "Memory Order Leaderboard | Play Brain Games . Online",
    description:
      "Compare all-time Memory Order scores across Easy, Medium, Hard, and Expert levels.",
    heading: "Memory Order Leaderboard",
    intro:
      "See the players with the highest combined points across completed Memory Order games of every level.",
    sections: [
      ["Scores across every level", "Points from completed Easy, Medium, Hard, and Expert rounds count toward this all-time board."],
      ["Compare all games", "The all-games leaderboard also includes every other game's scores from weekly, monthly, and all-time results."],
    ],
    links: [
      ["/leaderboard/", "View the all-games leaderboard"],
      ["/memory-order", "Play Memory Order"],
      ["/memory-order-challenge", "Try today's challenge"],
    ],
    schemaType: "CollectionPage",
  },
  {
    route: "/leaderboard/mahjong",
    title: "Mahjong Solitaire Leaderboard | Play Brain Games . Online",
    description:
      "Compare all-time Mahjong Solitaire scores across Easy, Medium, Hard, and Expert layouts.",
    heading: "Mahjong Solitaire Leaderboard",
    intro:
      "See the players with the highest combined points across completed Mahjong Solitaire games of every level.",
    sections: [
      ["Scores across every layout", "Points from completed Easy, Medium, Hard, and Expert boards count toward this all-time board."],
      ["Compare all games", "The all-games leaderboard also includes every other game's scores from weekly, monthly, and all-time results."],
    ],
    links: [
      ["/leaderboard/", "View the all-games leaderboard"],
      ["/mahjong", "Play Mahjong Solitaire"],
      ["/mahjong-challenge", "Try today's challenge"],
    ],
    schemaType: "CollectionPage",
  },
  {
    route: "/rubiks",
    title: "Play Rubik's Cube Online Free | 2x2, 3x3, Pyraminx & 4x4",
    description:
      "Solve the Rubik's Cube, Pocket Cube (2x2), Pyraminx, and Rubik's Revenge (4x4) online. Timed solves, move counts, daily challenges, and duels.",
    heading: "Rubik's Cube Online Free",
    intro:
      "Twist the layers, restore the colours, and beat the clock. Choose your puzzle, scramble, and start solving - points reward fast, efficient solves.",
    sections: [
      ["Four puzzles", "The Pocket Cube (2x2) is a quick warm-up, the classic Rubik's Cube (3x3) is the original, the Pyraminx is a tetrahedral twist, and the Rubik's Revenge (4x4) doubles the layers."],
      ["How scoring works", "Points scale with puzzle size and reward finishing under the par time with few moves. Every solve earns XP and gems."],
      ["Daily challenge and duels", "A new puzzle drops daily at 00:00 UTC for everyone to race, and you can challenge friends to solve the same scramble from the Challenges page."],
      ["Play as a guest or save progress", "Start solving without an account. Optional Google sign-in connects your results, stats, and streaks to a profile across devices."],
      ["Rubik's Cube basics", "Learn one algorithm at a time — the cross, then the white corners, then middle edges, then the yellow face. Finger tricks (flicking, not grabbing) dramatically improve speed."],
      ["Speedcubing path", "Once you can solve consistently, drill algorithms slowly until they're muscle memory, then add a timer. The 2×2 and Pyraminx are gentler on-ramps to the 3×3 and 4×4."],
    ],
    faq: [
      ["Is the Rubik's Cube game free?", "Yes — the 2×2, 3×3, Pyraminx, and 4×4 are all free to play."],
      ["Which puzzle should beginners start with?", "The Pocket Cube (2×2) teaches layer-by-layer thinking with fewer pieces; the Pyraminx is even simpler. Move to the 3×3 once you're comfortable."],
      ["How is Rubik's Cube scored?", "Points scale with puzzle size — the 4×4 pays the most — with bonuses for beating par time and penalties for extra moves."],
    ],
    links: [
      ["/leaderboard/rubiks/", "View the Rubik's Cube leaderboard"],
      ["/challenges", "Challenge another player"],
      ["/guides", "Read the puzzle guides"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/leaderboard/rubiks",
    title: "Rubik's Cube Leaderboard | Play Brain Games . Online",
    description:
      "Compare all-time Rubik's Cube points across 2x2, 3x3, Pyraminx, and 4x4 puzzles.",
    heading: "Rubik's Cube Leaderboard",
    intro:
      "See the players with the highest combined points across completed Rubik's Cube games of every puzzle type.",
    sections: [
      ["Scores across every puzzle", "Points from completed 2x2, 3x3, Pyraminx, and 4x4 solves count toward this all-time board."],
      ["Compare all games", "The all-games leaderboard also includes every other game's scores from weekly, monthly, and all-time results."],
    ],
    links: [
      ["/leaderboard/", "View the all-games leaderboard"],
      ["/rubiks", "Play Rubik's Cube"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "CollectionPage",
  },
  {
    route: "/leaderboard/science-quiz",
    title: "Science Quiz Leaderboard | Play Brain Games . Online",
    description:
      "Compare all-time Science Quiz scores across Easy, Medium, Hard, and Expert levels.",
    heading: "Science Quiz Leaderboard",
    intro:
      "See the players with the highest combined points across completed Science Quiz games of every level.",
    sections: [
      ["Scores across every level", "Points from completed Easy, Medium, Hard, and Expert quizzes count toward this all-time board."],
      ["Compare all games", "The all-games leaderboard also includes every other game's scores from weekly, monthly, and all-time results."],
    ],
    links: [
      ["/leaderboard/", "View the all-games leaderboard"],
      ["/quiz/science", "Play the Science Quiz"],
      ["/quiz/maths", "Try the Maths Quiz"],
      ["/quiz/gk", "Try the GK Quiz"],
    ],
    schemaType: "CollectionPage",
  },
  {
    route: "/leaderboard/maths-quiz",
    title: "Maths Quiz Leaderboard | Play Brain Games . Online",
    description:
      "Compare all-time Maths Quiz scores across Easy, Medium, Hard, and Expert levels.",
    heading: "Maths Quiz Leaderboard",
    intro:
      "See the players with the highest combined points across completed Maths Quiz games of every level.",
    sections: [
      ["Scores across every level", "Points from completed Easy, Medium, Hard, and Expert quizzes count toward this all-time board."],
      ["Compare all games", "The all-games leaderboard also includes every other game's scores from weekly, monthly, and all-time results."],
    ],
    links: [
      ["/leaderboard/", "View the all-games leaderboard"],
      ["/quiz/maths", "Play the Maths Quiz"],
      ["/quiz/science", "Try the Science Quiz"],
      ["/quiz/gk", "Try the GK Quiz"],
    ],
    schemaType: "CollectionPage",
  },
  {
    route: "/leaderboard/gk-quiz",
    title: "GK Quiz Leaderboard | Play Brain Games . Online",
    description:
      "Compare all-time GK Quiz scores across Easy, Medium, Hard, and Expert levels.",
    heading: "GK Quiz Leaderboard",
    intro:
      "See the players with the highest combined points across completed GK Quiz games of every level.",
    sections: [
      ["Scores across every level", "Points from completed Easy, Medium, Hard, and Expert quizzes count toward this all-time board."],
      ["Compare all games", "The all-games leaderboard also includes every other game's scores from weekly, monthly, and all-time results."],
    ],
    links: [
      ["/leaderboard/", "View the all-games leaderboard"],
      ["/quiz/gk", "Play the GK Quiz"],
      ["/quiz/science", "Try the Science Quiz"],
      ["/quiz/maths", "Try the Maths Quiz"],
    ],
    schemaType: "CollectionPage",
  },
  ...articlePages,
  ...sudokuBookmarkPages,
];

for (const page of publicPages) {
  const extra = gameGuideEntries[page.route];
  if (!extra) continue;
  page.sections = [...(page.sections ?? []), ...(extra.sections ?? [])];
  if (extra.faq?.length) {
    page.faq = [...(page.faq ?? []), ...extra.faq];
  }
}

function isIndexableRoute(route) {
  const normalized = route === "/" ? "/" : route.replace(/\/+$/, "");
  if (normalized === "/leaderboard" || normalized.startsWith("/leaderboard/")) return false;
  if (
    [
      "/daily-challenge",
      "/daily-challenges",
      "/themes",
      "/challenges",
      "/jigsaw-challenges",
      "/account-deletion",
      "/profile",
      "/admin",
    ].includes(normalized)
  ) {
    return false;
  }
  if (/\/[^/]*-challenge(?:\/|$)/.test(normalized)) return false;
  if (/^\/sudoku\/[^/]+\/[^/]+$/.test(normalized)) return false;
  if (/^\/memory\/[^/]+$/.test(normalized)) return false;
  return true;
}

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function replaceOnce(source, pattern, replacement, label) {
  if (!pattern.test(source)) {
    throw new Error(`Could not find ${label} in the Vite output`);
  }
  return source.replace(pattern, replacement);
}

function replaceMeta(source, attribute, key, content) {
  const keyPattern = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const tagPattern = new RegExp(
    `<meta(?=[^>]*\\b${attribute}="${keyPattern}"(?=\\s|\\/?>))[^>]*>`,
    "i",
  );
  const tag = source.match(tagPattern)?.[0];
  if (!tag) throw new Error(`Could not find ${attribute}=${key} in the Vite output`);

  const contentPattern = /content="[^"]*"/i;
  if (!contentPattern.test(tag)) {
    throw new Error(`Meta tag ${attribute}=${key} has no content attribute`);
  }
  const updatedTag = tag.replace(contentPattern, `content="${escapeHtml(content)}"`);
  return source.replace(tagPattern, updatedTag);
}

function buildStructuredData(page, url) {
  const main = {
    "@context": "https://schema.org",
    "@type": page.schemaType,
    name: page.heading,
    headline: page.heading,
    url,
    description: page.description,
    inLanguage: "en",
    ...(page.schemaType === "WebApplication"
      ? {
          applicationCategory: "GameApplication",
          operatingSystem: "Web",
          isAccessibleForFree: true,
        }
      : {}),
    ...(page.schemaType === "Article"
      ? { author: { "@type": "Organization", name: siteName } }
      : {}),
  };
  if (!page.faq?.length) return JSON.stringify(main);
  return JSON.stringify([
    main,
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: page.faq.map(([question, answer]) => ({
        "@type": "Question",
        name: question,
        acceptedAnswer: { "@type": "Answer", text: answer },
      })),
    },
  ]);
}

function buildStaticContent(page) {
  if (page.bodyHtml) {
    return `${page.bodyHtml}<noscript><p>JavaScript is required to play the games and use interactive features.</p></noscript>`;
  }
  const sections = page.sections
    .map(([heading, text]) => {
      const paragraphs = Array.isArray(text) ? text : [text];
      const headingHtml = heading
        ? `\n          <h2 class="text-lg font-semibold text-foreground">${escapeHtml(heading)}</h2>`
        : "";
      const paragraphsHtml = paragraphs
        .map(
          (paragraph) =>
            `\n          <p class="mt-2 text-sm leading-relaxed text-muted-foreground">${escapeHtml(paragraph)}</p>`,
        )
        .join("");
      return `
        <section class="rounded-2xl border border-border bg-card p-5">${headingHtml}${paragraphsHtml}
        </section>`;
    })
    .join("");
  const links = page.links
    .map(
      ([href, label]) => {
        const publicHref = href === "/" || href.endsWith("/") ? href : `${href}/`;
        return `<a class="font-semibold text-primary underline-offset-2 hover:underline" href="${publicHref}">${escapeHtml(label)}</a>`;
      },
    )
    .join('<span aria-hidden="true" class="text-muted-foreground">·</span>');
  const faq = page.faq?.length
    ? `
      <section class="rounded-2xl border border-border bg-card px-5 py-5 sm:px-7" aria-label="Frequently asked questions">
        <h2 class="text-lg font-semibold text-foreground">Frequently asked questions</h2>
        <div class="mt-4 space-y-4">
          ${page.faq
            .map(
              ([question, answer]) => `
            <div>
              <h3 class="text-sm font-semibold text-foreground">${escapeHtml(question)}</h3>
              <p class="mt-1 text-sm leading-relaxed text-muted-foreground">${escapeHtml(answer)}</p>
            </div>`,
            )
            .join("")}
        </div>
      </section>`
    : "";
  const cta = page.cta
    ? `
      <section class="rounded-2xl border border-primary/25 bg-primary/5 px-5 py-5 text-center">
        <h2 class="text-lg font-semibold text-foreground">Ready to challenge someone?</h2>
        <p class="mt-2 text-sm text-muted-foreground">${escapeHtml(page.cta.description)}</p>
        <a class="mt-4 inline-flex rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground" href="${page.cta.href}">${escapeHtml(page.cta.label)}</a>
      </section>`
    : "";
  const metaLine = page.metaLine
    ? `\n        <p class="mt-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground">${escapeHtml(page.metaLine)}</p>`
    : "";

  return `
    <main class="mx-auto w-full max-w-3xl space-y-5 px-4 py-6 sm:px-6" aria-label="${escapeHtml(page.heading)}">
      <header class="rounded-2xl border border-border bg-card px-5 py-6 sm:px-7">
        <p class="text-sm font-semibold text-primary">${escapeHtml(siteName)}</p>
        <h1 class="mt-2 text-3xl font-serif font-bold tracking-tight sm:text-4xl">${escapeHtml(page.heading)}</h1>${metaLine}
        <p class="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">${escapeHtml(page.intro)}</p>
      </header>
      <div class="grid gap-4 sm:grid-cols-2">${sections}</div>
      ${faq}
      ${cta}
      <nav class="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-border bg-card px-5 py-4 text-sm" aria-label="Related pages">
        ${links}
      </nav>
    </main>`;
}

async function renderGuidesStaticHtml() {
  const previousLocation = globalThis.location;
  globalThis.location = { pathname: "/guides", search: "", href: `${siteUrl}/guides/` };
  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: "custom",
    logLevel: "error",
  });
  try {
    const guidesModule = await vite.ssrLoadModule("/src/pages/guides.tsx");
    return renderToStaticMarkup(React.createElement(guidesModule.default));
  } finally {
    await vite.close();
    if (previousLocation === undefined) {
      delete globalThis.location;
    } else {
      globalThis.location = previousLocation;
    }
  }
}

async function prerender() {
  let template = await readFile(sourcePath, "utf8");
  const guidesPage = publicPages.find((page) => page.route === "/guides");
  if (guidesPage) {
    guidesPage.bodyHtml = await renderGuidesStaticHtml();
  }
  const indexablePages = publicPages.filter((page) => isIndexableRoute(page.route));

  for (const page of publicPages) {
    const publicRoute =
      page.route === "/" || page.route.endsWith("/") ? page.route : `${page.route}/`;
    const url = `${siteUrl}${publicRoute}`;
    const indexable = isIndexableRoute(page.route);
    let html = template;
    html = replaceOnce(html, /<title>[^<]*<\/title>/i, `<title>${escapeHtml(page.title)}</title>`, "title");
    html = replaceMeta(html, "name", "description", page.description);
    html = replaceMeta(html, "name", "robots", indexable ? "index, follow" : "noindex, follow");
    html = replaceMeta(html, "property", "og:title", page.title);
    html = replaceMeta(html, "property", "og:description", page.description);
    html = replaceMeta(html, "property", "og:type", page.schemaType === "Article" ? "article" : "website");
    html = replaceMeta(html, "property", "og:url", url);
    html = replaceMeta(html, "name", "twitter:title", page.title);
    html = replaceMeta(html, "name", "twitter:description", page.description);
    html = replaceOnce(
      html,
      /<link rel="canonical" href="[^"]*"\s*\/>/i,
      `<link rel="canonical" href="${url}" />`,
      "canonical link",
    );
    html = replaceOnce(
      html,
      /<script type="application\/ld\+json">[\s\S]*?<\/script>/i,
      `<script type="application/ld+json">${buildStructuredData(page, url)}</script>`,
      "structured data",
    );
    html = replaceOnce(
      html,
      /<div id="root"><\/div>/i,
      `<div id="root">${buildStaticContent(page)}<noscript><p>JavaScript is required to play the games and use interactive features.</p></noscript></div>`,
      "root mount",
    );

    const outputPath =
      page.route === "/"
        ? sourcePath
        : path.join(outputDirectory, page.route.slice(1), "index.html");
    await mkdir(path.dirname(outputPath), { recursive: true });
    await writeFile(outputPath, html);
  }

  const lastmod = new Date().toISOString().slice(0, 10);
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${indexablePages
  .map((page) => {
    const publicRoute =
      page.route === "/" || page.route.endsWith("/") ? page.route : `${page.route}/`;
    return `  <url>\n    <loc>${siteUrl}${publicRoute}</loc>\n    <lastmod>${lastmod}</lastmod>\n  </url>`;
  })
  .join("\n")}
</urlset>
`;
  await writeFile(path.join(outputDirectory, "sitemap.xml"), sitemap);

  console.log(
    `Prerendered ${publicPages.length} routes (${indexablePages.length} indexable in sitemap, ${publicPages.length - indexablePages.length} noindex) to ${outputDirectory}`,
  );
}

await prerender();
