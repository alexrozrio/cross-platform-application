import { Link } from "wouter";
import { ArrowLeft, BookOpen } from "lucide-react";
import { usePageMeta } from "@/components/page-meta";

interface Article {
  slug: string;
  title: string;
  description: string;
  minutes: number;
  body: { heading?: string; paragraphs: string[] }[];
}

const ARTICLES: Article[] = [
  {
    slug: "how-to-get-better-at-puzzle-games",
    title: "How to Actually Get Better at Puzzle Games",
    description: "The training habits that improve puzzle performance faster than raw playtime — pattern recognition, deliberate practice, and knowing when to walk away.",
    minutes: 6,
    body: [
      {
        paragraphs: [
          "Most players improve at puzzle games by playing more. That works — up to a point. Past the beginner stage, raw repetition mostly reinforces the same habits. The players who keep climbing are the ones who practise deliberately: they isolate one skill, drill it, and then return to full games.",
          "Deliberate practice sounds boring, but it is simple. Pick one technique — say, reading Nonogram clues or planning three moves ahead in Box Push — and spend ten minutes on puzzles chosen specifically to exercise it. When it feels automatic, move to the next skill.",
        ],
      },
      {
        heading: "Pattern recognition beats speed",
        paragraphs: [
          "In almost every puzzle on this site, the winning skill is recognising a pattern, not reacting faster. Minesweeper numbers, Sudoku candidates, Ball Sort colour chains — experts see the pattern instantly because they have seen it hundreds of times. Every game you play is pattern exposure; play a variety rather than grinding one title.",
          "When you lose or stall, ask what pattern you missed instead of replaying immediately. One minute of honest review is worth ten minutes of another attempt.",
        ],
      },
      {
        heading: "Manage your mental energy",
        paragraphs: [
          "Puzzle performance degrades sharply when you are tired or tilted. A string of mistakes usually means fatigue, not lack of skill — the fix is a break, not more effort. Set a session length, take real breaks, and treat daily challenges as a warm-up rather than a test.",
          "Track your best scores over weeks, not days. Daily variance is huge; weekly trends are what actually show improvement.",
        ],
      },
    ],
  },
  {
    slug: "memory-techniques-for-card-and-tile-games",
    title: "Memory Techniques for Card and Tile Games",
    description: "Chunking, spatial anchoring, and verbal rehearsal — practical memory methods for Memory Match, Memory Order, and Mahjong solitaire.",
    minutes: 5,
    body: [
      {
        paragraphs: [
          "Memory games feel like raw recall, but the top players are not born with better memories — they use techniques. The single most effective one is chunking: instead of memorising twelve individual card positions, group them into three clusters of four and remember each cluster as a picture.",
          "Spatial anchoring is the second tool. Fix a mental grid over the board — 'top-left corner', 'centre-right' — and attach each item to a location rather than a sequence. Locations are easier to recall than lists because the brain stores space natively.",
        ],
      },
      {
        heading: "Verbal rehearsal for sequences",
        paragraphs: [
          "For sequence games like Memory Order, subvocalise the pattern as you watch: 'left, up, right, down'. Turning visual information into words gives it a second encoding pathway — if the visual memory fades, the verbal one often survives.",
          "Rehearse during the gap between rounds. Five seconds of silent repetition beats one extra round of exposure almost every time.",
        ],
      },
    ],
  },
  {
    slug: "logic-puzzle-solving-methodology",
    title: "A Reliable Method for Logic Puzzles",
    description: "How to approach Nonogram, Sudoku, and Number Sums systematically — constraint propagation and why guessing is the enemy of speed.",
    minutes: 7,
    body: [
      {
        paragraphs: [
          "Logic puzzles share one underlying mechanic: constraints. Every clue, number, or rule eliminates possibilities. Solving fast is not about thinking harder — it is about applying the most restrictive constraint first and letting the deductions cascade.",
          "In Nonogram, that means starting with clues whose minimum length nearly fills the line — a 7-length clue on an 8-cell row has only two possible placements. In Number Sums, it means intersecting row and column clues, which give you two equations for one cell.",
        ],
      },
      {
        heading: "Why guessing costs more than it saves",
        paragraphs: [
          "A guess feels like progress, but it usually creates a branch you must later unpick — and unpicking is slower than the deduction you skipped. Train yourself to ask 'what is forced?' before 'what might work?'. If nothing is forced, widen your search to the next-most-constrained line rather than guessing in place.",
          "Mark eliminations as you go. A cell proven empty is as valuable as a cell proven filled — it shrinks every remaining clue.",
        ],
      },
      {
        heading: "Building speed without mistakes",
        paragraphs: [
          "Speed in logic puzzles comes from eliminating the need to re-scan. Keep a consistent work order — always start from the same corner, always check the same clue types first — so your eyes find the next deduction automatically.",
          "On timed modes, finish the easy deductions before attempting hard ones. A partially-complete accurate board outscores a fast guess that needs undoing.",
        ],
      },
    ],
  },
  {
    slug: "spatial-reasoning-and-tiling-puzzles",
    title: "Spatial Reasoning for Tiling and Sorting Puzzles",
    description: "Mental rotation and forward planning for Slide Puzzle, 2048, Ring Sort, and traffic-style puzzles.",
    minutes: 5,
    body: [
      {
        paragraphs: [
          "Spatial puzzles reward a skill most people never practise: rotating objects in their head before touching them. In Slide Puzzle, visualising the tile's path two moves ahead prevents the classic mistake of pushing a tile away from its goal.",
          "In sorting puzzles like Ring Sort and Bolt Sort, the equivalent skill is planning backwards from the goal state. Ask 'what must be true before the last move?' and work your way back — the correct opening move usually reveals itself.",
        ],
      },
      {
        heading: "The empty-space resource",
        paragraphs: [
          "In sliding and sorting puzzles, empty space is the only resource that lets you reorder things. Wasting it — filling the last gap with a tile that does not need to move — is the most common way players lose winnable positions. Treat empty cells and empty pegs like money: spend them only when the return is clear.",
          "When a board looks deadlocked, the answer is almost always 'I spent my empty space badly', not 'the puzzle is impossible'. Undo and look for the move that wasted it.",
        ],
      },
    ],
  },
  {
    slug: "speed-vs-accuracy-in-timed-games",
    title: "Speed vs Accuracy: Scoring Timed Games",
    description: "How points, par times, and mistake penalties actually work — and why a slightly slower clean run often beats a fast sloppy one.",
    minutes: 5,
    body: [
      {
        paragraphs: [
          "Every timed game on this site uses a variant of the same formula: a level base multiplied by a time factor and an accuracy factor. Understanding the trade-off is the difference between chasing leaderboards and actually climbing them.",
          "The time factor rewards finishing under par — but it decays gently. The accuracy factor is harsher: a single wrong tap or misplaced move can erase several seconds of speed advantage. On most games, the optimal strategy is 'fast but never sloppy', not 'as fast as possible'.",
        ],
      },
      {
        heading: "Reading the par time correctly",
        paragraphs: [
          "Par time is not the expected finishing time — it is the threshold for full marks. Finishing at 90% of par usually still scores well; finishing at 60% of par with three mistakes often scores worse. Use par as a pace target, not a deadline.",
          "Daily challenges are the best place to calibrate: everyone gets the same deal, so your time and score are directly comparable to the leaderboard.",
        ],
      },
    ],
  },
  {
    slug: "daily-challenge-habits",
    title: "Making the Most of Daily Challenges",
    description: "Why the daily puzzle is the best training tool on the site — consistency, comparable scores, and streak building.",
    minutes: 4,
    body: [
      {
        paragraphs: [
          "Each game offers a daily challenge: the same seeded puzzle for every player, refreshed at 00:00 UTC. It is the single most useful feature on the site for improvement, because it removes the variable of puzzle difficulty.",
          "When the puzzle is identical for everyone, your score reflects only your skill that day — no lucky deals, no memorised layouts. Track your daily scores over weeks and the trend line becomes a clean measure of progress.",
        ],
      },
      {
        heading: "Streaks and consistency",
        paragraphs: [
          "Daily streaks reward showing up, not perfection. A modest score every day builds more long-term skill than a heroic session once a week — spaced practice is how memory and pattern recognition actually consolidate.",
          "Play the daily challenge early if you are fresh, or save it for your best focus window. Either way, one clean attempt beats three frustrated retries.",
        ],
      },
    ],
  },
  {
    slug: "managing-undo-and-hints",
    title: "When to Use Undo and Hints (and When Not To)",
    description: "Undo and hints are tools, not crutches — how to use them without hurting your score or your learning.",
    minutes: 4,
    body: [
      {
        paragraphs: [
          "Undo exists in most games here, and on several it is unlimited. The temptation is to treat it as free insurance — make a move, check, undo if wrong. Resist it. Every undo costs score on timed games and, more importantly, skips the moment of learning.",
          "The right moment for undo is when you realise a move was wrong *because of new information* — a reshuffle revealed a cell, a later clue contradicted an earlier assumption. Undoing a move you simply didn't like is practice avoidance.",
        ],
      },
      {
        heading: "Hints as a teaching tool",
        paragraphs: [
          "Hints typically cost points or are limited per game. Use them at decision points, not at the start — a hint that reveals the *next* deduction teaches you what to look for, while a hint that solves the whole board teaches nothing.",
          "If you find yourself hinting every game, the level is too hard. Drop a difficulty and rebuild the pattern library; you will progress faster than grinding Expert with hints.",
        ],
      },
    ],
  },
];

export default function Articles() {
  usePageMeta({
    title: "Puzzle Strategy Articles | Play Brain Games . Online",
    description:
      "Long-form strategy guides for puzzle games — memory techniques, logic puzzle methodology, spatial reasoning, scoring strategy, and daily challenge habits.",
    path: "/articles",
  });

  return (
    <div className="mx-auto w-full max-w-3xl lg:max-w-4xl space-y-6 px-4 pt-4 pb-6 sm:px-6">
      <Link href="/" className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-sm text-foreground transition-colors hover:bg-muted">
        <ArrowLeft className="h-4 w-4" /> Home
      </Link>

      <header className="rounded-2xl border border-border bg-card px-5 py-6 sm:px-7">
        <p className="flex items-center gap-2 text-sm font-semibold text-primary">
          <BookOpen className="h-4 w-4" /> Strategy Articles
        </p>
        <h1 className="mt-2 font-serif text-3xl font-bold tracking-tight sm:text-4xl">
          Play better, not just longer
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          Long-form guides on the skills behind the games — memory, logic, spatial reasoning,
          scoring strategy, and the habits that make daily practice actually stick.
        </p>
      </header>

      {ARTICLES.map((article, index) => (
        <article key={article.slug} className="rounded-2xl border border-border bg-card px-5 py-6 sm:px-7">
          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            Article {index + 1} · {article.minutes} min read
          </p>
          <h2 className="mt-1 font-serif text-2xl font-bold tracking-tight">{article.title}</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{article.description}</p>
          <div className="mt-4 space-y-4">
            {article.body.map((section, i) => (
              <div key={i}>
                {section.heading && (
                  <h3 className="text-base font-semibold text-foreground">{section.heading}</h3>
                )}
                {section.paragraphs.map((paragraph, j) => (
                  <p key={j} className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {paragraph}
                  </p>
                ))}
              </div>
            ))}
          </div>
        </article>
      ))}

      <section className="rounded-2xl border border-border bg-card px-5 py-5 text-center">
        <p className="text-sm font-semibold text-foreground">Ready to practise?</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Every technique in these articles shows up in the daily challenges — same puzzle for
          everyone, fresh every day.
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-sm">
          <Link href="/daily-challenge" className="font-semibold text-primary underline-offset-2 hover:underline">
            Today&apos;s challenges
          </Link>
          <span className="text-border">·</span>
          <Link href="/guides" className="font-semibold text-primary underline-offset-2 hover:underline">
            Game guides
          </Link>
          <span className="text-border">·</span>
          <Link href="/leaderboard" className="font-semibold text-primary underline-offset-2 hover:underline">
            Leaderboards
          </Link>
        </div>
      </section>
    </div>
  );
}
