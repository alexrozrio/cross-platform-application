import { MobileContentDisclosure } from "@/components/mobile-content-disclosure";
import guides1 from "@/lib/game-guides-1.json";
import guides2 from "@/lib/game-guides-2.json";
import guides3 from "@/lib/game-guides-3.json";
import guides4 from "@/lib/game-guides-4.json";

type GuideSection = [string, string[]];
type GuideEntry = {
  sections: GuideSection[];
  faq?: [string, string][];
};

const GAME_GUIDES: Record<string, GuideEntry> = {
  ...(guides1 as unknown as Record<string, GuideEntry>),
  ...(guides2 as unknown as Record<string, GuideEntry>),
  ...(guides3 as unknown as Record<string, GuideEntry>),
  ...(guides4 as unknown as Record<string, GuideEntry>),
};

const GAME_LABELS: Record<string, string> = {
  "/sudoku": "Sudoku",
  "/memory": "Memory Match",
  "/nonogram": "Nonogram",
  "/shikaku": "Shikaku",
  "/number-sums": "Number Sums",
  "/color-loops": "Color Loops",
  "/color-fill": "Color Fill",
  "/color-balls": "Color Balls",
  "/tens": "Tens",
  "/crossword": "Crossword",
  "/number-search": "Number Search",
  "/number-path": "Number Path",
  "/color-connect": "Color Connect",
  "/mastermind": "Mastermind",
  "/typing-rush": "Typing Rush",
  "/find-number": "Find the Number",
  "/odd-images": "Odd Images",
  "/memory-order": "Memory Order",
  "/jigsaw": "Jigsaw",
  "/word-search": "Word Search",
  "/jumble": "Jumble Words",
  "/quiz/science": "Science Quiz",
  "/quiz/maths": "Maths Quiz",
  "/quiz/gk": "GK Quiz",
  "/maths-operator": "Maths Operator",
  "/aptitude": "Aptitude",
  "/light-connect": "Light Connect",
  "/pipe-connect": "Pipe Connect",
  "/minesweeper": "Minesweeper",
  "/slide-puzzle": "Slide Puzzle",
  "/game-2048": "2048",
  "/snake": "Snake",
  "/maze": "Maze",
  "/ball-roll": "Ball Roll",
  "/box-push": "Box Push",
  "/liquid-tube": "Liquid Tube",
  "/ball-sort": "Ball Sort",
  "/ring-sort": "Ring Sort",
  "/bolt-sort": "Bolt Sort",
  "/rubiks": "Rubik's Cube",
  "/solitaire": "Solitaire",
  "/spider": "Spider Solitaire",
  "/freecell": "FreeCell Solitaire",
  "/pyramid": "Pyramid Solitaire",
  "/tripeaks": "TriPeaks Solitaire",
  "/crescent": "Crescent Solitaire",
  "/mahjong": "Mahjong Solitaire",
  "/traffic-jam": "Traffic Jam",
  "/parking-lot": "Parking Lot",
  "/animal-escape": "Animal Escape",
};

const ACTIVE_GAME_PARAMS = [
  "play",
  "start",
  "resume",
  "gameId",
  "challengeId",
  "dailyDate",
  "seed",
  "difficulty",
  "level",
  "mode",
  "puzzle",
];

export function GameLandingGuide({
  location,
  search,
}: {
  location: string;
  search: string;
}) {
  const [rawPath, queryFromLocation] = location.split("?");
  const path = rawPath !== "/" ? rawPath.replace(/\/+$/, "") : "/";
  const query = queryFromLocation ?? search ?? "";
  const params = new URLSearchParams(query);
  const isActiveGame = ACTIVE_GAME_PARAMS.some((key) => params.has(key));
  const entry = isActiveGame ? undefined : GAME_GUIDES[path];
  if (!entry) return null;

  const label = GAME_LABELS[path] ?? "Game";
  const slug = path.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "");

  return (
    <div className="mx-auto mt-4 w-full max-w-4xl">
      <MobileContentDisclosure
        id={`game-guide-${slug}`}
        title={`More ${label} strategy and FAQ`}
        className="rounded-2xl border border-border bg-card p-5 sm:p-6"
      >
        <section className="space-y-5">
          <h2 className="font-serif text-xl font-bold text-foreground">
            {label} strategy guide
          </h2>
          <div className="grid gap-5 sm:grid-cols-2">
            {entry.sections.map(([heading, paragraphs]) => (
              <article key={heading} className="space-y-2">
                <h3 className="text-base font-semibold text-foreground">
                  {heading}
                </h3>
                {paragraphs.map((paragraph, index) => (
                  <p
                    key={index}
                    className="text-sm leading-relaxed text-muted-foreground"
                  >
                    {paragraph}
                  </p>
                ))}
              </article>
            ))}
          </div>
          {entry.faq?.length ? (
            <div className="border-t border-border pt-4">
              <h3 className="text-base font-semibold text-foreground">
                Frequently asked questions
              </h3>
              <dl className="mt-3 space-y-3">
                {entry.faq.map(([question, answer]) => (
                  <div key={question}>
                    <dt className="text-sm font-semibold text-foreground">
                      {question}
                    </dt>
                    <dd className="mt-1 text-sm leading-relaxed text-muted-foreground">
                      {answer}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          ) : null}
        </section>
      </MobileContentDisclosure>
    </div>
  );
}
