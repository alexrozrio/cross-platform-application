// Metadata for resolving share-link ("open") challenges of every game type.
// Keys are the `type` values returned by GET /api/invite/:token — they match
// the API route prefixes (note: "odd-image" singular vs the "odd-images"
// frontend game type).

export interface InviteRecord {
  id: number;
  type?: string;
  status: string;
  shareToken?: string | null;
  challengerId: number;
  challengedId: number | null;
  challengerUsername?: string;
  challengerAvatar?: string | null;
  challengerXp?: number;
  challengedUsername?: string | null;
  challengerGameId?: number | null;
  challengedGameId?: number | null;
  winnerId?: number | null;
  createdAt?: string;
  expiresAt?: string | null;
  // Game config fields (shape varies per game)
  difficulty?: string;
  level?: string | number;
  gridSize?: number;
  seed?: number;
  theme?: string;
  subject?: string;
  puzzle?: string;
  tileStyle?: string;
  themeId?: string | null;
  imageKey?: number;
  foods?: number;
  questions?: number;
  [key: string]: unknown;
}

export interface InviteGameMeta {
  name: string;
  /** API path prefix for the challenge collection, e.g. "/snake-challenges". */
  apiPath: string;
  /** HTTP method for the respond endpoint (jigsaw uses POST, others PATCH). */
  respondMethod: "PATCH" | "POST";
  /** Play URL for the user who just accepted (gameId = their new game). */
  playUrl: (c: InviteRecord, gameId: number) => string;
  /** Short setting chips shown on the invite card. */
  chips: (c: InviteRecord) => string[];
}

const enc = encodeURIComponent;

function difficultyPlayUrl(slug: string) {
  return (c: InviteRecord, gameId: number) =>
    `/${slug}?play=1&challengeId=${c.id}&gameId=${gameId}&difficulty=${c.difficulty ?? "easy"}&seed=${c.seed ?? ""}`;
}

function levelThemePlayUrl(slug: string) {
  return (c: InviteRecord, gameId: number) =>
    `/${slug}?play=1&challengeId=${c.id}&gameId=${gameId}&level=${c.level ?? "easy"}&theme=${enc(String(c.theme ?? "shapes"))}&seed=${c.seed ?? ""}`;
}

const capitalize = (v: unknown) => String(v ?? "").replace(/(^|\s|-)(\w)/g, (m) => m.toUpperCase());

function difficultyChips(c: InviteRecord): string[] {
  return c.difficulty ? [capitalize(c.difficulty)] : [];
}

function levelChips(c: InviteRecord): string[] {
  return c.level != null ? [capitalize(c.level)] : [];
}

export const INVITE_GAME_META: Record<string, InviteGameMeta> = {
  sudoku: {
    name: "Sudoku",
    apiPath: "/challenges",
    respondMethod: "PATCH",
    playUrl: (c, gameId) => `/game/${gameId}`,
    chips: (c) => [...difficultyChips(c), c.gridSize ? `${c.gridSize}×${c.gridSize}` : ""].filter(Boolean),
  },
  memory: {
    name: "Memory Match",
    apiPath: "/memory-duels",
    respondMethod: "PATCH",
    playUrl: (c, gameId) => `/memory?duelGameId=${gameId}&gridSize=${c.gridSize ?? 4}`,
    chips: (c) => (c.gridSize ? [`${c.gridSize}×${c.gridSize}`] : []),
  },
  jigsaw: {
    name: "Jigsaw",
    apiPath: "/jigsaw-challenges",
    respondMethod: "POST",
    playUrl: (c, gameId) =>
      `/jigsaw?gridSize=${c.gridSize ?? 2}&level=${c.level ?? 2}&imageKey=${c.imageKey ?? 1}&gameId=${gameId}&challengeId=${c.id}&shareToken=${c.shareToken ?? ""}`,
    chips: (c) => [c.gridSize ? `${c.gridSize}×${c.gridSize}` : "", c.imageKey != null ? `Picture #${c.imageKey}` : ""].filter(Boolean),
  },
  snake: { name: "Snake", apiPath: "/snake-challenges", respondMethod: "PATCH", playUrl: difficultyPlayUrl("snake"), chips: difficultyChips },
  aptitude: { name: "Aptitude", apiPath: "/aptitude-challenges", respondMethod: "PATCH", playUrl: difficultyPlayUrl("aptitude"), chips: difficultyChips },
  jumble: { name: "Jumble Words", apiPath: "/jumble-challenges", respondMethod: "PATCH", playUrl: difficultyPlayUrl("jumble"), chips: difficultyChips },
  "maths-operator": { name: "Maths Operator", apiPath: "/maths-operator-challenges", respondMethod: "PATCH", playUrl: difficultyPlayUrl("maths-operator"), chips: difficultyChips },
  "traffic-jam": { name: "Traffic Jam", apiPath: "/traffic-jam-challenges", respondMethod: "PATCH", playUrl: difficultyPlayUrl("traffic-jam"), chips: difficultyChips },
  "parking-lot": { name: "Parking Lot", apiPath: "/parking-lot-challenges", respondMethod: "PATCH", playUrl: difficultyPlayUrl("parking-lot"), chips: difficultyChips },
  "animal-escape": { name: "Animal Escape", apiPath: "/animal-escape-challenges", respondMethod: "PATCH", playUrl: difficultyPlayUrl("animal-escape"), chips: difficultyChips },
  "game-2048": { name: "2048", apiPath: "/game-2048-challenges", respondMethod: "PATCH", playUrl: difficultyPlayUrl("game-2048"), chips: difficultyChips },
  "pipe-connect": { name: "Pipe Connect", apiPath: "/pipe-connect-challenges", respondMethod: "PATCH", playUrl: difficultyPlayUrl("pipe-connect"), chips: difficultyChips },
  "ball-roll": { name: "Ball Roll", apiPath: "/ball-roll-challenges", respondMethod: "PATCH", playUrl: difficultyPlayUrl("ball-roll"), chips: difficultyChips },
  maze: { name: "Maze", apiPath: "/maze-challenges", respondMethod: "PATCH", playUrl: difficultyPlayUrl("maze"), chips: difficultyChips },
  "light-connect": { name: "Light Connect", apiPath: "/light-connect-challenges", respondMethod: "PATCH", playUrl: difficultyPlayUrl("light-connect"), chips: difficultyChips },
  "box-push": { name: "Box Push", apiPath: "/box-push-challenges", respondMethod: "PATCH", playUrl: difficultyPlayUrl("box-push"), chips: difficultyChips },
  "liquid-tube": { name: "Liquid Tube", apiPath: "/liquid-tube-challenges", respondMethod: "PATCH", playUrl: difficultyPlayUrl("liquid-tube"), chips: difficultyChips },
  "ball-sort": { name: "Ball Sort", apiPath: "/ball-sort-challenges", respondMethod: "PATCH", playUrl: difficultyPlayUrl("ball-sort"), chips: difficultyChips },
  "number-sums": { name: "Number Sums", apiPath: "/number-sums-challenges", respondMethod: "PATCH", playUrl: difficultyPlayUrl("number-sums"), chips: difficultyChips },
  "nonogram": { name: "Nonogram", apiPath: "/nonogram-challenges", respondMethod: "PATCH", playUrl: difficultyPlayUrl("nonogram"), chips: difficultyChips },
  "find-number": { name: "Find the Number", apiPath: "/find-number-challenges", respondMethod: "PATCH", playUrl: difficultyPlayUrl("find-number"), chips: difficultyChips },
  solitaire: { name: "Solitaire", apiPath: "/solitaire-challenges", respondMethod: "PATCH", playUrl: difficultyPlayUrl("solitaire"), chips: difficultyChips },
  spider: { name: "Spider Solitaire", apiPath: "/spider-challenges", respondMethod: "PATCH", playUrl: difficultyPlayUrl("spider"), chips: difficultyChips },
  freecell: { name: "FreeCell Solitaire", apiPath: "/freecell-challenges", respondMethod: "PATCH", playUrl: difficultyPlayUrl("freecell"), chips: difficultyChips },
  pyramid: { name: "Pyramid Solitaire", apiPath: "/pyramid-challenges", respondMethod: "PATCH", playUrl: difficultyPlayUrl("pyramid"), chips: difficultyChips },
  tripeaks: { name: "Tripeaks Solitaire", apiPath: "/tripeaks-challenges", respondMethod: "PATCH", playUrl: difficultyPlayUrl("tripeaks"), chips: difficultyChips },
  crescent: { name: "Crescent Solitaire", apiPath: "/crescent-challenges", respondMethod: "PATCH", playUrl: difficultyPlayUrl("crescent"), chips: difficultyChips },
  "color-loops": { name: "Color Loops", apiPath: "/color-loops-challenges", respondMethod: "PATCH", playUrl: difficultyPlayUrl("color-loops"), chips: difficultyChips },
  "color-fill": { name: "Color Fill", apiPath: "/color-fill-challenges", respondMethod: "PATCH", playUrl: difficultyPlayUrl("color-fill"), chips: difficultyChips },
  "color-balls": { name: "Color Balls", apiPath: "/color-balls-challenges", respondMethod: "PATCH", playUrl: difficultyPlayUrl("color-balls"), chips: difficultyChips },
  "tens": { name: "Tens", apiPath: "/tens-challenges", respondMethod: "PATCH", playUrl: difficultyPlayUrl("tens"), chips: difficultyChips },
  "shikaku": { name: "Shikaku", apiPath: "/shikaku-challenges", respondMethod: "PATCH", playUrl: difficultyPlayUrl("shikaku"), chips: difficultyChips },
  "crossword": { name: "Crossword", apiPath: "/crossword-challenges", respondMethod: "PATCH", playUrl: difficultyPlayUrl("crossword"), chips: difficultyChips },
  "number-search": { name: "Number Search", apiPath: "/number-search-challenges", respondMethod: "PATCH", playUrl: difficultyPlayUrl("number-search"), chips: difficultyChips },
  "number-path": { name: "Number Path", apiPath: "/number-path-challenges", respondMethod: "PATCH", playUrl: difficultyPlayUrl("number-path"), chips: difficultyChips },
  "color-connect": { name: "Color Connect", apiPath: "/color-connect-challenges", respondMethod: "PATCH", playUrl: difficultyPlayUrl("color-connect"), chips: difficultyChips },
  "mastermind": { name: "Mastermind", apiPath: "/mastermind-challenges", respondMethod: "PATCH", playUrl: difficultyPlayUrl("mastermind"), chips: difficultyChips },
  "typing-rush": { name: "Typing Rush", apiPath: "/typing-rush-challenges", respondMethod: "PATCH", playUrl: difficultyPlayUrl("typing-rush"), chips: difficultyChips },
  "ring-sort": { name: "Ring Sort", apiPath: "/ring-sort-challenges", respondMethod: "PATCH", playUrl: difficultyPlayUrl("ring-sort"), chips: difficultyChips },
  "bolt-sort": { name: "Bolt Sort", apiPath: "/bolt-sort-challenges", respondMethod: "PATCH", playUrl: difficultyPlayUrl("bolt-sort"), chips: difficultyChips },
  "word-search": {
    name: "Word Search",
    apiPath: "/word-search-challenges",
    respondMethod: "PATCH",
    playUrl: (c, gameId) =>
      `/word-search?start=1&gameId=${gameId}&challengeId=${c.id}&difficulty=${c.difficulty ?? "beginner"}&theme=${enc(String(c.theme ?? "animals"))}&seed=${c.seed ?? ""}`,
    chips: (c) => [...difficultyChips(c), c.theme ? capitalize(c.theme) : ""].filter(Boolean),
  },
  minesweeper: {
    name: "Minesweeper",
    apiPath: "/minesweeper-challenges",
    respondMethod: "PATCH",
    playUrl: (c, gameId) =>
      `/minesweeper?start=1&gameId=${gameId}&challengeId=${c.id}&difficulty=${c.difficulty ?? "beginner"}&seed=${c.seed ?? ""}`,
    chips: difficultyChips,
  },
  "slide-puzzle": {
    name: "Slide Puzzle",
    apiPath: "/slide-puzzle-challenges",
    respondMethod: "PATCH",
    playUrl: (c, gameId) => {
      const theme = c.themeId ? `&theme=${enc(String(c.themeId))}` : "";
      return `/slide-puzzle?play=1&challengeId=${c.id}&gameId=${gameId}&difficulty=${c.difficulty ?? "3x3"}&style=${c.tileStyle ?? "numbers"}${theme}&seed=${c.seed ?? ""}`;
    },
    chips: (c) => [...difficultyChips(c), c.tileStyle ? capitalize(c.tileStyle) : ""].filter(Boolean),
  },
  mahjong: {
    name: "Mahjong Solitaire",
    apiPath: "/mahjong-challenges",
    respondMethod: "PATCH",
    playUrl: (c, gameId) => `/mahjong?play=1&challengeId=${c.id}&gameId=${gameId}&level=${c.level ?? "easy"}&seed=${c.seed ?? ""}`,
    chips: levelChips,
  },
  "odd-image": {
    name: "Odd Images",
    apiPath: "/odd-image-challenges",
    respondMethod: "PATCH",
    playUrl: levelThemePlayUrl("odd-images"),
    chips: (c) => [...levelChips(c), c.theme ? capitalize(c.theme) : ""].filter(Boolean),
  },
  "memory-order": {
    name: "Memory Order",
    apiPath: "/memory-order-challenges",
    respondMethod: "PATCH",
    playUrl: levelThemePlayUrl("memory-order"),
    chips: (c) => [...levelChips(c), c.theme ? capitalize(c.theme) : ""].filter(Boolean),
  },
  rubiks: {
    name: "Rubik's Cube",
    apiPath: "/rubiks-challenges",
    respondMethod: "PATCH",
    playUrl: (c) => `/rubiks?challengeId=${c.id}`,
    chips: (c) => (c.puzzle ? [capitalize(c.puzzle)] : []),
  },
  quiz: {
    name: "Quiz",
    apiPath: "/quiz-challenges",
    respondMethod: "PATCH",
    playUrl: (c, gameId) =>
      `/quiz/${c.subject ?? "science"}?play=1&challengeId=${c.id}&gameId=${gameId}&level=${c.level ?? "easy"}&seed=${c.seed ?? ""}`,
    chips: (c) => [...levelChips(c), c.subject ? capitalize(c.subject) : ""].filter(Boolean),
  },
};

export function inviteGameMeta(type: string | undefined): InviteGameMeta | undefined {
  return type ? INVITE_GAME_META[type] : undefined;
}

// Builds the POST body for sending a fresh (targeted) challenge that mirrors
// an expired invite's settings. Returns null for unknown types.
export function reChallengePayload(
  type: string,
  c: InviteRecord,
  challengerId: number,
  challengedId: number,
): Record<string, unknown> | null {
  const base = { challengerId, challengedId };
  switch (type) {
    case "sudoku":
      return { ...base, difficulty: c.difficulty ?? "medium", gridSize: c.gridSize ?? 9 };
    case "memory":
      return { ...base, gridSize: c.gridSize ?? 4 };
    case "jigsaw":
      return { ...base, gridSize: c.gridSize ?? 2, level: c.level ?? 2, imageKey: c.imageKey ?? 1 };
    case "word-search":
      return { ...base, difficulty: c.difficulty ?? "beginner", theme: c.theme ?? "animals" };
    case "number-search":
      return { ...base, difficulty: c.difficulty ?? "easy" };
    case "number-path":
      return { ...base, difficulty: c.difficulty ?? "easy" };
    case "color-connect":
      return { ...base, difficulty: c.difficulty ?? "easy" };
    case "mastermind":
      return { ...base, difficulty: c.difficulty ?? "easy" };
    case "typing-rush":
      return { ...base, difficulty: c.difficulty ?? "easy" };
    case "minesweeper":
      return { ...base, difficulty: c.difficulty ?? "beginner" };
    case "slide-puzzle":
      return {
        ...base,
        difficulty: c.difficulty ?? "3x3",
        tileStyle: c.tileStyle ?? "numbers",
        themeId: c.tileStyle === "icons" ? c.themeId ?? "shapes" : null,
      };
    case "mahjong":
      return { ...base, level: c.level ?? "easy" };
    case "odd-image":
      return { ...base, level: c.level ?? "easy", theme: c.theme ?? "shapes" };
    case "memory-order":
      return { ...base, level: c.level ?? "easy", theme: c.theme ?? "shapes" };
    case "rubiks":
      return { ...base, puzzle: c.puzzle ?? "3x3" };
    case "quiz":
      return { ...base, subject: c.subject ?? "science", level: c.level ?? "easy" };
    default: {
      const meta = INVITE_GAME_META[type];
      if (!meta) return null;
      return { ...base, difficulty: c.difficulty ?? "easy" };
    }
  }
}

// Short human description of an invite's settings, e.g. for share text.
export function inviteShareText(type: string, c: InviteRecord, challengerUsername: string): string {
  const meta = INVITE_GAME_META[type];
  const gameName = meta?.name ?? "game";
  const chips = meta?.chips(c) ?? [];
  const settings = chips.length ? ` (${chips.join(" · ")})` : "";
  return `${challengerUsername} challenges you to a ${gameName}${settings}! Beat their score to win gems`;
}
