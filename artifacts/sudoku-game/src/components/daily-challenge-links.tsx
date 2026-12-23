import { BOLT_SORT_VISIBLE } from "@/lib/bolt-sort";
import { GAME_CATEGORY_LABELS, GAME_CATEGORY_ORDER, type GameCategory } from "@/lib/game-categories";
import { GameCover } from "@/components/game-cover";
import { QUIZ_SUBJECTS, quizGameId, type QuizSubject } from "@/lib/quiz";
import { RUBIKS_VISIBLE } from "@/lib/rubiks";

export interface DailyChallengeLink {
  gameId: string;
  name: string;
  category: GameCategory;
  href: string;
  description: string;
}

export const DAILY_CHALLENGE_LINKS: DailyChallengeLink[] = [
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

export function allDailyChallenges(): DailyChallengeLink[] {
  return [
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
}

export function DailyChallengeLinks({
  compact,
  onOpen,
}: {
  compact: boolean;
  onOpen: (href: string) => void;
}) {
  const groups = GAME_CATEGORY_ORDER.map((category) => ({
    category,
    label: GAME_CATEGORY_LABELS[category],
    challenges: allDailyChallenges().filter((challenge) => challenge.category === category),
  })).filter((group) => group.challenges.length > 0);

  return (
    <div className="space-y-4">
      {groups.map((group) => (
        <section key={group.category} className="space-y-2">
          <h3 className="px-1 text-[11px] font-bold uppercase tracking-[0.14em] text-orange-800 dark:text-orange-200">
            {group.label}
          </h3>
          <div className={compact ? "space-y-2" : "grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"}>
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
