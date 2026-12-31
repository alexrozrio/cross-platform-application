// ─── Admin scoring-base catalog ──────────────────────────────────────────────
// Exact base-point rows exposed in Admin and validated by the API. Most games
// have four canonical tiers. Games whose stored tiers are board sizes or puzzle
// ids use those ids as `levelKey`; the canonical tier still drives the default
// anchor/effort/time-scale calculation.

import { getLevelBase, type CanonicalLevel } from "./level-points";

export const SCORING_OVERRIDE_SETTING_KEY = "scoring_base_overrides";

export interface ScoringBaseEntry {
  /** Full override key: `${game}:${levelKey}`. */
  key: string;
  game: string;
  gameLabel: string;
  /** Stored tier/variant id used in the override key. */
  levelKey: string;
  /** Human-readable level/size label. */
  levelLabel: string;
  /** Canonical difficulty anchor used for default calculation. */
  tier: CanonicalLevel;
  parSeconds: number;
  defaultBase: number;
}

const TIER_LABELS: Record<CanonicalLevel, string> = {
  easy: "Easy",
  medium: "Medium",
  hard: "Hard",
  expert: "Expert",
};

type StandardGame = {
  game: string;
  label: string;
  pars: [number, number, number, number];
};

// Par/benchmark seconds in Easy → Expert progression order.
const STANDARD_GAMES: StandardGame[] = [
  { game: "animal-escape", label: "Animal Escape", pars: [120, 240, 420, 600] },
  { game: "aptitude", label: "Aptitude", pars: [120, 200, 320, 460] },
  { game: "ball-roll", label: "Ball Roll", pars: [60, 120, 240, 420] },
  { game: "ball-sort", label: "Ball Sort", pars: [120, 240, 420, 600] },
  { game: "bolt-sort", label: "Bolt Sort", pars: [120, 240, 420, 600] },
  { game: "box-push", label: "Box Push", pars: [120, 240, 420, 600] },
  { game: "color-balls", label: "Color Balls", pars: [150, 300, 480, 720] },
  { game: "color-connect", label: "Color Connect", pars: [120, 240, 420, 720] },
  { game: "color-fill", label: "Color Fill", pars: [120, 240, 420, 600] },
  { game: "color-loops", label: "Color Loops", pars: [120, 240, 420, 600] },
  { game: "crescent", label: "Crescent Solitaire", pars: [600, 900, 1200, 1500] },
  { game: "crossword", label: "Crossword", pars: [180, 300, 480, 720] },
  { game: "find-number", label: "Find the Number", pars: [90, 150, 300, 600] },
  { game: "freecell", label: "FreeCell", pars: [900, 1200, 1500, 1800] },
  { game: "jumble", label: "Jumble Words", pars: [180, 300, 420, 600] },
  { game: "light-connect", label: "Light Connect", pars: [90, 180, 360, 600] },
  { game: "liquid-tube", label: "Liquid Tube", pars: [120, 240, 420, 600] },
  { game: "mahjong", label: "Mahjong", pars: [300, 600, 900, 1500] },
  { game: "mastermind", label: "Mastermind", pars: [120, 180, 300, 420] },
  { game: "maths-operator", label: "Maths Operator", pars: [180, 300, 420, 600] },
  { game: "maze", label: "Maze", pars: [90, 180, 360, 600] },
  { game: "memory-order", label: "Memory Order", pars: [120, 180, 300, 420] },
  { game: "minesweeper", label: "Minesweeper", pars: [90, 180, 360, 600] },
  { game: "nonogram", label: "Nonogram", pars: [240, 400, 600, 900] },
  { game: "number-path", label: "Number Path", pars: [120, 240, 420, 720] },
  { game: "number-search", label: "Number Search", pars: [120, 240, 420, 720] },
  { game: "number-sums", label: "Number Sums", pars: [150, 300, 540, 900] },
  { game: "odd-image", label: "Odd Images", pars: [120, 180, 300, 420] },
  { game: "parking-lot", label: "Parking Lot", pars: [75, 150, 240, 360] },
  { game: "pipe-connect", label: "Pipe Connect", pars: [90, 180, 360, 600] },
  { game: "pyramid", label: "Pyramid Solitaire", pars: [600, 900, 1200, 1500] },
  { game: "quiz", label: "Quiz", pars: [120, 180, 240, 300] },
  { game: "ring-sort", label: "Ring Sort", pars: [120, 240, 420, 600] },
  { game: "shikaku", label: "Shikaku", pars: [120, 240, 420, 600] },
  { game: "snake", label: "Snake", pars: [180, 300, 420, 600] },
  { game: "solitaire", label: "Solitaire", pars: [600, 900, 1200, 1500] },
  { game: "spider", label: "Spider Solitaire", pars: [900, 1200, 1500, 1800] },
  { game: "tens", label: "Tens", pars: [120, 240, 360, 540] },
  { game: "traffic-jam", label: "Traffic Jam", pars: [120, 240, 420, 600] },
  { game: "tripeaks", label: "TriPeaks", pars: [600, 900, 1200, 1500] },
  { game: "typing-rush", label: "Typing Rush", pars: [90, 120, 180, 240] },
  { game: "word-search", label: "Word Search", pars: [120, 240, 420, 720] },
];

type VariantGame = {
  game: string;
  label: string;
  variants: { key: string; label: string; tier: CanonicalLevel; parSeconds: number }[];
};

const VARIANT_GAMES: VariantGame[] = [
  {
    game: "memory",
    label: "Memory Match",
    variants: [
      { key: "2", label: "2×2", tier: "easy", parSeconds: 25 },
      { key: "4", label: "4×4", tier: "medium", parSeconds: 60 },
      { key: "6", label: "6×6", tier: "hard", parSeconds: 120 },
      { key: "8", label: "8×8", tier: "expert", parSeconds: 300 },
    ],
  },
  {
    game: "jigsaw",
    label: "Jigsaw",
    variants: [
      { key: "2", label: "2×2", tier: "easy", parSeconds: 45 },
      { key: "3", label: "3×3", tier: "medium", parSeconds: 90 },
      { key: "4", label: "4×4", tier: "hard", parSeconds: 150 },
      { key: "5", label: "5×5", tier: "expert", parSeconds: 240 },
    ],
  },
  {
    game: "rubiks",
    label: "Rubik's Cube",
    variants: [
      { key: "2x2", label: "2×2", tier: "easy", parSeconds: 60 },
      { key: "3x3", label: "3×3", tier: "medium", parSeconds: 300 },
      { key: "pyraminx", label: "Pyraminx", tier: "hard", parSeconds: 900 },
      { key: "4x4", label: "4×4", tier: "expert", parSeconds: 1800 },
    ],
  },
  {
    game: "slide-puzzle",
    label: "Slide Puzzle",
    variants: [
      { key: "2x2", label: "2×2", tier: "easy", parSeconds: 90 },
      { key: "3x3", label: "3×3", tier: "medium", parSeconds: 300 },
      { key: "4x4", label: "4×4", tier: "hard", parSeconds: 1200 },
      { key: "5x5", label: "5×5", tier: "expert", parSeconds: 2700 },
    ],
  },
  {
    game: "game-2048",
    label: "2048",
    variants: [
      { key: "3x3", label: "3×3", tier: "easy", parSeconds: 600 },
      { key: "4x4", label: "4×4", tier: "medium", parSeconds: 1500 },
      { key: "5x5", label: "5×5", tier: "hard", parSeconds: 2700 },
      { key: "6x6", label: "6×6", tier: "expert", parSeconds: 4500 },
    ],
  },
];

const SUDOKU_GRIDS = [3, 4, 6, 9, 16] as const;
const SUDOKU_PAR: Record<number, number> = { 3: 120, 4: 300, 6: 600, 9: 900, 16: 2700 };
const SUDOKU_TIERS: CanonicalLevel[] = ["easy", "medium", "hard", "expert"];

function standardEntries(): ScoringBaseEntry[] {
  return STANDARD_GAMES.flatMap((g) =>
    (["easy", "medium", "hard", "expert"] as CanonicalLevel[]).map((tier, i) => ({
      key: `${g.game}:${tier}`,
      game: g.game,
      gameLabel: g.label,
      levelKey: tier,
      levelLabel: TIER_LABELS[tier],
      tier,
      parSeconds: g.pars[i],
      defaultBase: getLevelBase(g.game, tier, g.pars[i]),
    })),
  );
}

function variantEntries(): ScoringBaseEntry[] {
  return VARIANT_GAMES.flatMap((g) =>
    g.variants.map((v) => ({
      key: `${g.game}:${v.key}`,
      game: g.game,
      gameLabel: g.label,
      levelKey: v.key,
      levelLabel: v.label,
      tier: v.tier,
      parSeconds: v.parSeconds,
      defaultBase: getLevelBase(g.game, v.tier, v.parSeconds, v.key),
    })),
  );
}

function sudokuEntries(): ScoringBaseEntry[] {
  return SUDOKU_GRIDS.flatMap((grid) =>
    SUDOKU_TIERS.map((tier) => {
      const levelKey = `${grid}:${tier}`;
      const parSeconds = SUDOKU_PAR[grid];
      return {
        key: `sudoku:${levelKey}`,
        game: "sudoku",
        gameLabel: "Sudoku",
        levelKey,
        levelLabel: `${grid}×${grid} · ${TIER_LABELS[tier]}`,
        tier,
        parSeconds,
        defaultBase: getLevelBase("sudoku", tier, parSeconds, levelKey),
      };
    }),
  );
}

export const SCORING_BASE_ENTRIES: ScoringBaseEntry[] = [
  ...standardEntries(),
  ...variantEntries(),
  ...sudokuEntries(),
];

export const SCORING_BASE_ENTRY_MAP: Map<string, ScoringBaseEntry> = new Map(
  SCORING_BASE_ENTRIES.map((entry) => [entry.key, entry]),
);

export const SCORING_GAME_OPTIONS: { game: string; label: string }[] = [
  ...new Map(SCORING_BASE_ENTRIES.map((e) => [e.game, e.gameLabel])).entries(),
].map(([game, label]) => ({ game, label }));
