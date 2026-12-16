// Crossword — a seeded crisscross word puzzle with clues.
// Easy and Medium fill words left-to-right and top-to-bottom; Hard and Expert
// also include right-to-left and bottom-to-top entries. Every seed produces a
// fresh set of words, clues, and grid layout so each game is different.

export type CrosswordDifficulty = "easy" | "medium" | "hard" | "expert";

export interface CrosswordLevel {
  difficulty: CrosswordDifficulty;
  label: string;
  description: string;
  size: number;
  targetWords: number;
  maxWordLength: number;
  allowReverse: boolean;
  mode: "baby" | "adult";
}

export const CROSSWORD_LEVELS: Record<CrosswordDifficulty, CrosswordLevel> = {
  easy: {
    difficulty: "easy",
    label: "Easy",
    description: "7×7 · 5 words · across & down",
    size: 7,
    targetWords: 5,
    maxWordLength: 5,
    allowReverse: false,
    mode: "baby",
  },
  medium: {
    difficulty: "medium",
    label: "Medium",
    description: "9×9 · 8 words · across & down",
    size: 9,
    targetWords: 8,
    maxWordLength: 6,
    allowReverse: false,
    mode: "baby",
  },
  hard: {
    difficulty: "hard",
    label: "Hard",
    description: "11×11 · 11 words · includes ← ↑",
    size: 11,
    targetWords: 11,
    maxWordLength: 7,
    allowReverse: true,
    mode: "adult",
  },
  expert: {
    difficulty: "expert",
    label: "Expert",
    description: "13×13 · 15 words · includes ← ↑",
    size: 13,
    targetWords: 15,
    maxWordLength: 8,
    allowReverse: true,
    mode: "adult",
  },
};

export const CROSSWORD_DIFFICULTIES = Object.keys(CROSSWORD_LEVELS) as CrosswordDifficulty[];

export function crosswordLevelById(id: string): CrosswordLevel | undefined {
  return CROSSWORD_LEVELS[id as CrosswordDifficulty];
}

export interface CrosswordBankEntry {
  answer: string;
  clue: string;
}

// Curated common words (3–8 letters) with short, unambiguous clues.
export const CROSSWORD_WORD_BANK: readonly CrosswordBankEntry[] = [
  { answer: "CAT", clue: "Small pet that says meow" },
  { answer: "DOG", clue: "Loyal pet that barks" },
  { answer: "LION", clue: "King of the jungle" },
  { answer: "TIGER", clue: "Striped big cat" },
  { answer: "ZEBRA", clue: "Black-and-white striped horse relative" },
  { answer: "PANDA", clue: "Bamboo-eating bear" },
  { answer: "HORSE", clue: "Animal you ride with a saddle" },
  { answer: "SHEEP", clue: "Woolly farm animal" },
  { answer: "CAMEL", clue: "Desert animal with humps" },
  { answer: "KOALA", clue: "Tree-dwelling Australian marsupial" },
  { answer: "OTTER", clue: "Playful river mammal" },
  { answer: "WHALE", clue: "Largest ocean mammal" },
  { answer: "SHARK", clue: "Ocean predator with fins" },
  { answer: "EAGLE", clue: "Sharp-eyed bird of prey" },
  { answer: "OWL", clue: "Night bird that hoots" },
  { answer: "FROG", clue: "Jumping amphibian that croaks" },
  { answer: "BEAR", clue: "Large furry forest mammal" },
  { answer: "WOLF", clue: "Wild member of the dog family" },
  { answer: "FOX", clue: "Clever red-furred animal" },
  { answer: "RABBIT", clue: "Long-eared hopping animal" },
  { answer: "MONKEY", clue: "Playful tree-climbing primate" },
  { answer: "PENGUIN", clue: "Flightless black-and-white seabird" },
  { answer: "DOLPHIN", clue: "Intelligent ocean mammal" },
  { answer: "TURTLE", clue: "Shelled slow-moving reptile" },
  { answer: "RACCOON", clue: "Masked night animal" },
  { answer: "SQUIRREL", clue: "Bushy-tailed nut hoarder" },
  { answer: "GIRAFFE", clue: "Tall spotted African animal" },
  { answer: "ELEPHANT", clue: "Largest land animal" },
  { answer: "SPIDER", clue: "Eight-legged web spinner" },
  { answer: "BEE", clue: "Striped pollinator" },
  { answer: "ANT", clue: "Tiny colony insect" },
  { answer: "SUN", clue: "Bright star in our sky" },
  { answer: "MOON", clue: "Earth's natural satellite" },
  { answer: "STAR", clue: "Twinkling point in the night sky" },
  { answer: "TREE", clue: "Tall plant with branches" },
  { answer: "LEAF", clue: "Green part of a plant" },
  { answer: "RIVER", clue: "Flowing waterway" },
  { answer: "OCEAN", clue: "Vast body of salt water" },
  { answer: "CLOUD", clue: "Fluffy shape in the sky" },
  { answer: "STORM", clue: "Violent weather with strong wind" },
  { answer: "RAIN", clue: "Water falling from clouds" },
  { answer: "SNOW", clue: "Frozen white precipitation" },
  { answer: "WIND", clue: "Moving air" },
  { answer: "ROCK", clue: "Hard natural stone" },
  { answer: "SAND", clue: "Tiny grains on a beach" },
  { answer: "LAKE", clue: "Inland body of water" },
  { answer: "ISLAND", clue: "Land surrounded by water" },
  { answer: "FOREST", clue: "Dense area of trees" },
  { answer: "DESERT", clue: "Dry sandy region" },
  { answer: "FLOWER", clue: "Blooming plant part" },
  { answer: "GARDEN", clue: "Plot for growing plants" },
  { answer: "MOUNTAIN", clue: "High rocky peak" },
  { answer: "VALLEY", clue: "Low land between hills" },
  { answer: "CANYON", clue: "Deep narrow gorge" },
  { answer: "MEADOW", clue: "Grassy field" },
  { answer: "VOLCANO", clue: "Mountain that erupts" },
  { answer: "APPLE", clue: "Crisp red or green fruit" },
  { answer: "BREAD", clue: "Baked staple made from flour" },
  { answer: "CHEESE", clue: "Dairy food made from milk" },
  { answer: "BUTTER", clue: "Yellow spread churned from cream" },
  { answer: "SUGAR", clue: "Sweet white crystals" },
  { answer: "HONEY", clue: "Golden syrup made by bees" },
  { answer: "LEMON", clue: "Sour yellow citrus fruit" },
  { answer: "MANGO", clue: "Sweet tropical fruit" },
  { answer: "PEACH", clue: "Fuzzy stone fruit" },
  { answer: "GRAPE", clue: "Small fruit growing in bunches" },
  { answer: "MELON", clue: "Large juicy fruit with seeds" },
  { answer: "ONION", clue: "Layered vegetable that can make you cry" },
  { answer: "PEPPER", clue: "Spicy seasoning or bell vegetable" },
  { answer: "TOMATO", clue: "Red salad fruit" },
  { answer: "POTATO", clue: "Starchy root vegetable" },
  { answer: "CARROT", clue: "Orange root vegetable" },
  { answer: "COOKIE", clue: "Small sweet baked treat" },
  { answer: "CAKE", clue: "Sweet dessert for celebrations" },
  { answer: "MILK", clue: "White drink from cows" },
  { answer: "RICE", clue: "Grain served as a staple" },
  { answer: "SOUP", clue: "Warm liquid dish" },
  { answer: "PIZZA", clue: "Round dish topped with cheese" },
  { answer: "SALAD", clue: "Cold dish of mixed vegetables" },
  { answer: "NOODLE", clue: "Long thin pasta strand" },
  { answer: "PANCAKE", clue: "Flat breakfast cake" },
  { answer: "BOOK", clue: "Bound pages you read" },
  { answer: "PEN", clue: "Writing instrument with ink" },
  { answer: "DESK", clue: "Table for studying or working" },
  { answer: "CHAIR", clue: "Seat with a back" },
  { answer: "TABLE", clue: "Flat furniture with legs" },
  { answer: "LAMP", clue: "Device that gives light" },
  { answer: "CLOCK", clue: "Device that shows the time" },
  { answer: "PHONE", clue: "Device for calls and messages" },
  { answer: "RADIO", clue: "Device that plays broadcasts" },
  { answer: "TRAIN", clue: "Rail vehicle with cars" },
  { answer: "PLANE", clue: "Aircraft with wings" },
  { answer: "BOAT", clue: "Small watercraft" },
  { answer: "SHIP", clue: "Large ocean vessel" },
  { answer: "CAR", clue: "Road vehicle with four wheels" },
  { answer: "BUS", clue: "Large passenger road vehicle" },
  { answer: "BIKE", clue: "Two-wheeled pedal vehicle" },
  { answer: "ROAD", clue: "Paved route for vehicles" },
  { answer: "BRIDGE", clue: "Structure carrying a route over an obstacle" },
  { answer: "HOUSE", clue: "Building where people live" },
  { answer: "CASTLE", clue: "Fortified stone home" },
  { answer: "WINDOW", clue: "Glass opening in a wall" },
  { answer: "DOOR", clue: "Entrance panel you open" },
  { answer: "GUITAR", clue: "Six-stringed instrument" },
  { answer: "DRUM", clue: "Percussion instrument you hit" },
  { answer: "PIANO", clue: "Keyboard instrument with black and white keys" },
  { answer: "ENGINE", clue: "Machine that powers a vehicle" },
  { answer: "ROCKET", clue: "Vehicle that launches into space" },
  { answer: "ROBOT", clue: "Programmable machine" },
  { answer: "SCHOOL", clue: "Place for learning" },
  { answer: "LIBRARY", clue: "Building full of books to borrow" },
  { answer: "MARKET", clue: "Place to buy and sell goods" },
  { answer: "MUSEUM", clue: "Place displaying art or history" },
  { answer: "THEATER", clue: "Place for plays and shows" },
  { answer: "BEACH", clue: "Sandy shore by the sea" },
  { answer: "PARK", clue: "Green public space" },
  { answer: "SOCCER", clue: "Sport played with a round ball and goals" },
  { answer: "TENNIS", clue: "Racket sport played over a net" },
  { answer: "HOCKEY", clue: "Sport played with sticks and a puck" },
  { answer: "RUN", clue: "Move quickly on foot" },
  { answer: "JUMP", clue: "Spring into the air" },
  { answer: "SWIM", clue: "Move through water" },
  { answer: "RIDE", clue: "Travel on a bike or horse" },
  { answer: "CLIMB", clue: "Go up a height" },
  { answer: "DANCE", clue: "Move rhythmically to music" },
  { answer: "SING", clue: "Make music with your voice" },
  { answer: "PAINT", clue: "Create a picture with colors" },
  { answer: "WRITE", clue: "Put words on paper" },
  { answer: "READ", clue: "Look at and understand text" },
  { answer: "DREAM", clue: "Pictures your mind makes while asleep" },
  { answer: "SMILE", clue: "Happy facial expression" },
  { answer: "LAUGH", clue: "Make sounds of joy" },
  { answer: "THINK", clue: "Use your mind" },
  { answer: "LEARN", clue: "Gain new knowledge" },
  { answer: "TEACH", clue: "Help someone learn" },
  { answer: "BUILD", clue: "Construct something" },
  { answer: "TEACHER", clue: "Person who instructs a class" },
  { answer: "DOCTOR", clue: "Person who treats patients" },
  { answer: "NURSE", clue: "Person who cares for patients" },
  { answer: "PILOT", clue: "Person who flies an aircraft" },
  { answer: "CHEF", clue: "Person who cooks professionally" },
  { answer: "FARMER", clue: "Person who works the land" },
  { answer: "ARTIST", clue: "Person who creates art" },
  { answer: "WRITER", clue: "Person who writes books" },
  { answer: "SINGER", clue: "Person who performs songs" },
  { answer: "DRIVER", clue: "Person who operates a vehicle" },
  { answer: "RED", clue: "Color of fire engines" },
  { answer: "BLUE", clue: "Color of a clear sky" },
  { answer: "GREEN", clue: "Color of grass" },
  { answer: "YELLOW", clue: "Color of sunflowers" },
  { answer: "ORANGE", clue: "Color of carrots and pumpkins" },
  { answer: "PURPLE", clue: "Color made by mixing red and blue" },
  { answer: "PINK", clue: "Pale red color" },
  { answer: "BLACK", clue: "Darkest color" },
  { answer: "WHITE", clue: "Lightest color" },
  { answer: "BROWN", clue: "Color of chocolate" },
  { answer: "SILVER", clue: "Shiny gray metal color" },
  { answer: "GOLDEN", clue: "Shining yellow color" },
  { answer: "HEAD", clue: "Top part of the body" },
  { answer: "HAND", clue: "Body part with five fingers" },
  { answer: "FOOT", clue: "Body part at the end of a leg" },
  { answer: "EYE", clue: "Organ you see with" },
  { answer: "EAR", clue: "Organ you hear with" },
  { answer: "NOSE", clue: "Organ you smell with" },
  { answer: "MOUTH", clue: "Opening used for eating and speaking" },
  { answer: "HEART", clue: "Organ that pumps blood" },
  { answer: "BRAIN", clue: "Organ used for thinking" },
  { answer: "TOOTH", clue: "Hard white part in the mouth" },
  { answer: "SHIRT", clue: "Top garment with sleeves" },
  { answer: "PANTS", clue: "Garment for the legs" },
  { answer: "SHOES", clue: "Footwear" },
  { answer: "HAT", clue: "Head covering" },
  { answer: "COAT", clue: "Warm outer garment" },
  { answer: "SCARF", clue: "Neck wrap for cold weather" },
  { answer: "GLOVES", clue: "Hand coverings" },
  { answer: "SOCKS", clue: "Soft coverings for feet" },
  { answer: "DRESS", clue: "One-piece garment" },
  { answer: "JACKET", clue: "Short coat" },
  { answer: "MORNING", clue: "Early part of the day" },
  { answer: "EVENING", clue: "Late part of the day" },
  { answer: "NIGHT", clue: "Dark time after sunset" },
  { answer: "TODAY", clue: "The present day" },
  { answer: "SEASON", clue: "One of the four parts of the year" },
  { answer: "SUMMER", clue: "Warmest season" },
  { answer: "WINTER", clue: "Coldest season" },
  { answer: "SPRING", clue: "Season after winter" },
  { answer: "AUTUMN", clue: "Season of falling leaves" },
  { answer: "MINUTE", clue: "Unit of time with sixty seconds" },
  { answer: "HOUR", clue: "Unit of time with sixty minutes" },
];

export type CrosswordDirection = "across" | "down";

export interface CrosswordClue {
  id: number;
  number: number;
  answer: string;
  clue: string;
  direction: CrosswordDirection;
  reversed: boolean;
  row: number;
  col: number;
  length: number;
  /** Cell indices in reading order (first letter to last letter). */
  cells: number[];
}

export interface CrosswordPuzzle {
  difficulty: CrosswordDifficulty;
  seed: number;
  size: number;
  /** Size×size solution letters; null marks a blocked cell. */
  cells: (string | null)[];
  clues: CrosswordClue[];
  wordCount: number;
}

export interface CrosswordCellPosition {
  row: number;
  col: number;
}

// Deterministic PRNG so daily challenges and friend duels reproduce.
export function crosswordRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled<T>(items: readonly T[], rng: () => number): T[] {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1)) % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

interface DirectionSpec {
  dr: number;
  dc: number;
  direction: CrosswordDirection;
  reversed: boolean;
}

function directionSpecs(allowReverse: boolean): DirectionSpec[] {
  const specs: DirectionSpec[] = [
    { dr: 0, dc: 1, direction: "across", reversed: false },
    { dr: 1, dc: 0, direction: "down", reversed: false },
  ];
  if (allowReverse) {
    specs.push(
      { dr: 0, dc: -1, direction: "across", reversed: true },
      { dr: -1, dc: 0, direction: "down", reversed: true },
    );
  }
  return specs;
}

interface Placement {
  answer: string;
  clue: string;
  row: number;
  col: number;
  spec: DirectionSpec;
}

function canPlace(
  grid: (string | null)[],
  size: number,
  answer: string,
  row: number,
  col: number,
  spec: DirectionSpec,
  requireCross: boolean,
  sameOrientation: Set<number>,
): number {
  const len = answer.length;
  const endRow = row + spec.dr * (len - 1);
  const endCol = col + spec.dc * (len - 1);
  if (row < 0 || col < 0 || endRow < 0 || endCol < 0 || row >= size || col >= size || endRow >= size || endCol >= size) {
    return -1;
  }
  // The cells before and after the word must stay empty so no accidental runs form.
  const beforeR = row - spec.dr;
  const beforeC = col - spec.dc;
  if (beforeR >= 0 && beforeR < size && beforeC >= 0 && beforeC < size && grid[beforeR * size + beforeC] != null) return -1;
  const afterR = endRow + spec.dr;
  const afterC = endCol + spec.dc;
  if (afterR >= 0 && afterR < size && afterC >= 0 && afterC < size && grid[afterR * size + afterC] != null) return -1;

  let crossings = 0;
  for (let i = 0; i < len; i++) {
    const r = row + spec.dr * i;
    const c = col + spec.dc * i;
    const at = r * size + c;
    const existing = grid[at];
    if (existing != null) {
      if (existing !== answer[i]) return -1;
      // Two words in the same orientation may never share cells (that would
      // create a duplicate, collinear entry).
      if (sameOrientation.has(at)) return -1;
      crossings += 1;
      continue;
    }
    // A new cell may not touch a filled cell sideways, or it would extend an
    // existing perpendicular word that isn't clued through this cell.
    const sideR1 = r - spec.dc;
    const sideC1 = c + spec.dr;
    if (sideR1 >= 0 && sideC1 >= 0 && sideR1 < size && sideC1 < size && grid[sideR1 * size + sideC1] != null) return -1;
    const sideR2 = r + spec.dc;
    const sideC2 = c - spec.dr;
    if (sideR2 >= 0 && sideC2 >= 0 && sideR2 < size && sideC2 < size && grid[sideR2 * size + sideC2] != null) return -1;
  }
  if (requireCross && crossings === 0) return -1;
  return crossings;
}

interface AttemptResult {
  placements: Placement[];
  grid: (string | null)[];
}

function buildAttempt(level: CrosswordLevel, rng: () => number): AttemptResult {
  const size = level.size;
  const specs = directionSpecs(level.allowReverse);
  const pool = CROSSWORD_WORD_BANK.filter((entry) => entry.answer.length <= level.maxWordLength && entry.answer.length <= size);
  const order = shuffled(pool, rng);
  const grid = new Array<string | null>(size * size).fill(null);
  const occupiedAcross = new Set<number>();
  const occupiedDown = new Set<number>();
  const placements: Placement[] = [];
  const used = new Set<string>();

  // Seed the grid with one longer word near the centre.
  const starters = order.filter((entry) => entry.answer.length >= Math.min(4, level.maxWordLength));
  const first = starters.length ? starters[Math.floor(rng() * starters.length) % starters.length] : order[0];
  if (!first) return { placements, grid };
  const firstLen = first.answer.length;
  const firstSpec = rng() < 0.5 ? specs[0] : specs[1];
  let firstRow: number;
  let firstCol: number;
  if (firstSpec.direction === "across") {
    firstRow = Math.floor((size - 1) / 2) + (Math.floor(rng() * 3) - 1);
    firstCol = Math.floor(rng() * (size - firstLen + 1));
  } else {
    firstCol = Math.floor((size - 1) / 2) + (Math.floor(rng() * 3) - 1);
    firstRow = Math.floor(rng() * (size - firstLen + 1));
  }
  firstRow = Math.max(0, Math.min(size - firstLen, firstRow));
  firstCol = Math.max(0, Math.min(size - firstLen, firstCol));
  if (firstSpec.direction === "across") {
    firstRow = Math.max(0, Math.min(size - 1, firstRow));
  } else {
    firstCol = Math.max(0, Math.min(size - 1, firstCol));
  }
  const firstOrientation = firstSpec.direction === "across" ? occupiedAcross : occupiedDown;
  const firstCross = canPlace(grid, size, first.answer, firstRow, firstCol, firstSpec, false, firstOrientation);
  if (firstCross < 0) return { placements, grid };
  for (let i = 0; i < firstLen; i++) {
    const at = (firstRow + firstSpec.dr * i) * size + (firstCol + firstSpec.dc * i);
    grid[at] = first.answer[i];
    firstOrientation.add(at);
  }
  placements.push({ answer: first.answer, clue: first.clue, row: firstRow, col: firstCol, spec: firstSpec });
  used.add(first.answer);

  for (const entry of order) {
    if (placements.length >= level.targetWords) break;
    if (used.has(entry.answer)) continue;
    const filledCells: number[] = [];
    for (let i = 0; i < grid.length; i++) if (grid[i] != null) filledCells.push(i);
    const candidates: { row: number; col: number; spec: DirectionSpec; crossings: number }[] = [];
    for (const index of filledCells) {
      const cellRow = Math.floor(index / size);
      const cellCol = index % size;
      const letter = grid[index];
      for (let i = 0; i < entry.answer.length; i++) {
        if (entry.answer[i] !== letter) continue;
        for (const spec of specs) {
          const startRow = cellRow - spec.dr * i;
          const startCol = cellCol - spec.dc * i;
          const orientation = spec.direction === "across" ? occupiedAcross : occupiedDown;
          const crossings = canPlace(grid, size, entry.answer, startRow, startCol, spec, true, orientation);
          if (crossings > 0) candidates.push({ row: startRow, col: startCol, spec, crossings });
        }
      }
    }
    if (!candidates.length) continue;
    // Prefer placements that connect more letters, with a random tiebreak so
    // layouts still vary between seeds.
    candidates.sort((a, b) => b.crossings - a.crossings);
    const top = candidates.slice(0, Math.min(4, candidates.length));
    const pick = top[Math.floor(rng() * top.length) % top.length];
    for (let i = 0; i < entry.answer.length; i++) {
      const r = pick.row + pick.spec.dr * i;
      const c = pick.col + pick.spec.dc * i;
      const at = r * size + c;
      grid[at] = entry.answer[i];
      (pick.spec.direction === "across" ? occupiedAcross : occupiedDown).add(at);
    }
    placements.push({ answer: entry.answer, clue: entry.clue, row: pick.row, col: pick.col, spec: pick.spec });
    used.add(entry.answer);
  }

  return { placements, grid };
}

function compilePuzzle(
  level: CrosswordLevel,
  seed: number,
  attempt: AttemptResult,
): CrosswordPuzzle {
  const { grid, placements } = attempt;
  const size = level.size;
  const starts = new Map<string, { row: number; col: number }>();
  for (const placement of placements) {
    starts.set(`${placement.row},${placement.col}`, { row: placement.row, col: placement.col });
  }
  const sortedStarts = [...starts.values()].sort((a, b) => a.row - b.row || a.col - b.col);
  const numbers = new Map<string, number>();
  sortedStarts.forEach((start, index) => numbers.set(`${start.row},${start.col}`, index + 1));

  const raw = placements.map((placement) => {
    const cells: number[] = [];
    for (let i = 0; i < placement.answer.length; i++) {
      const r = placement.row + placement.spec.dr * i;
      const c = placement.col + placement.spec.dc * i;
      cells.push(r * size + c);
    }
    return {
      number: numbers.get(`${placement.row},${placement.col}`) ?? 1,
      answer: placement.answer,
      clue: placement.clue,
      direction: placement.spec.direction,
      reversed: placement.spec.reversed,
      row: placement.row,
      col: placement.col,
      length: placement.answer.length,
      cells,
    };
  });
  raw.sort((a, b) => a.number - b.number || (a.direction === "across" ? -1 : 1));
  const clues: CrosswordClue[] = raw.map((clue, index) => ({ ...clue, id: index + 1 }));
  return {
    difficulty: level.difficulty,
    seed,
    size,
    cells: grid,
    clues,
    wordCount: clues.length,
  };
}

export function generateCrossword(difficulty: CrosswordDifficulty, seed: number): CrosswordPuzzle {
  const level = CROSSWORD_LEVELS[difficulty] ?? CROSSWORD_LEVELS.easy;
  let best: AttemptResult | null = null;
  for (let attempt = 0; attempt < 28; attempt++) {
    const rng = crosswordRng((seed + attempt * 104729) >>> 0);
    const candidate = buildAttempt(level, rng);
    if (!best || candidate.placements.length > best.placements.length) best = candidate;
    if (candidate.placements.length >= level.targetWords) {
      best = candidate;
      break;
    }
  }
  const fallback = best ?? buildAttempt(level, crosswordRng(seed >>> 0));
  return compilePuzzle(level, seed, fallback);
}

export function createCrossword(difficulty: CrosswordDifficulty, seed: number): CrosswordPuzzle {
  return generateCrossword(difficulty, seed);
}

export function crosswordTotalCells(puzzle: CrosswordPuzzle): number {
  let count = 0;
  for (const cell of puzzle.cells) if (cell != null) count += 1;
  return count;
}

export function crosswordTotalLetters(puzzle: CrosswordPuzzle): number {
  return puzzle.clues.reduce((sum, clue) => sum + clue.length, 0);
}

export function crosswordCluesForCell(puzzle: CrosswordPuzzle, cellIndex: number): CrosswordClue[] {
  return puzzle.clues.filter((clue) => clue.cells.includes(cellIndex));
}

export function crosswordClueSolved(clue: CrosswordClue, filled: readonly string[]): boolean {
  for (let i = 0; i < clue.cells.length; i++) {
    if ((filled[clue.cells[i]] ?? "").toUpperCase() !== clue.answer[i]) return false;
  }
  return true;
}

export function crosswordSolvedWords(puzzle: CrosswordPuzzle, filled: readonly string[]): number {
  let solved = 0;
  for (const clue of puzzle.clues) if (crosswordClueSolved(clue, filled)) solved += 1;
  return solved;
}

export function crosswordCorrectCells(puzzle: CrosswordPuzzle, filled: readonly string[]): number {
  let correct = 0;
  for (let i = 0; i < puzzle.cells.length; i++) {
    const solution = puzzle.cells[i];
    if (solution != null && (filled[i] ?? "").toUpperCase() === solution) correct += 1;
  }
  return correct;
}

export function crosswordProgress(puzzle: CrosswordPuzzle, filled: readonly string[]): number {
  const total = crosswordTotalCells(puzzle);
  if (total <= 0) return 0;
  return Math.max(0, Math.min(1, crosswordCorrectCells(puzzle, filled) / total));
}

export function crosswordIsSolved(puzzle: CrosswordPuzzle, filled: readonly string[]): boolean {
  const total = crosswordTotalCells(puzzle);
  return total > 0 && crosswordCorrectCells(puzzle, filled) === total;
}

export interface CrosswordHint {
  clueId: number;
  cellIndex: number;
  letter: string;
}

export function crosswordFindHint(
  puzzle: CrosswordPuzzle,
  filled: readonly string[],
  preferredClueId?: number | null,
): CrosswordHint | null {
  const ordered = preferredClueId != null
    ? [
        ...puzzle.clues.filter((clue) => clue.id === preferredClueId),
        ...puzzle.clues.filter((clue) => clue.id !== preferredClueId),
      ]
    : puzzle.clues;
  for (const clue of ordered) {
    for (let i = 0; i < clue.cells.length; i++) {
      const index = clue.cells[i];
      if ((filled[index] ?? "").toUpperCase() !== clue.answer[i]) {
        return { clueId: clue.id, cellIndex: index, letter: clue.answer[i] };
      }
    }
  }
  return null;
}

/** Advance along a word's reading order by `delta` cells, returning -1 at either end. */
export function crosswordStepCell(clue: CrosswordClue, cellIndex: number, delta: number): number {
  const at = clue.cells.indexOf(cellIndex);
  if (at === -1) return -1;
  const next = at + delta;
  if (next < 0 || next >= clue.cells.length) return -1;
  return clue.cells[next];
}

// ─── Points formula (mirrors artifacts/api-server/src/routes/crossword-games.ts)

export const CROSSWORD_BASE_POINTS: Record<CrosswordDifficulty, number> = {
  easy: 300,
  medium: 550,
  hard: 950,
  expert: 1700,
};

export const CROSSWORD_PAR_SECONDS: Record<CrosswordDifficulty, number> = {
  easy: 180,
  medium: 300,
  hard: 480,
  expert: 720,
};

export const CROSSWORD_PAR_MOVES: Record<CrosswordDifficulty, number> = {
  easy: 30,
  medium: 50,
  hard: 70,
  expert: 100,
};

export const CROSSWORD_XP_REWARDS: Record<CrosswordDifficulty, number> = {
  easy: 1,
  medium: 2,
  hard: 3,
  expert: 4,
};

export const CROSSWORD_GEM_REWARDS: Record<CrosswordDifficulty, number> = {
  easy: 1,
  medium: 2,
  hard: 3,
  expert: 5,
};

export function crosswordTimeFactor(difficulty: CrosswordDifficulty, elapsedSeconds: number): number {
  const par = CROSSWORD_PAR_SECONDS[difficulty];
  if (elapsedSeconds <= par) return 1;
  return Math.max(0.5, par / Math.max(1, elapsedSeconds));
}

export function crosswordMoveFactor(difficulty: CrosswordDifficulty, moves: number): number {
  const parMoves = CROSSWORD_PAR_MOVES[difficulty];
  const ratio = Math.min(1.2, parMoves / Math.max(1, moves));
  return 0.6 + 0.4 * Math.min(1, ratio);
}

export function crosswordPoints(
  difficulty: CrosswordDifficulty,
  elapsedSeconds: number,
  moves: number,
  won: boolean,
  progress: number,
): number {
  const raw = CROSSWORD_BASE_POINTS[difficulty] *
    crosswordTimeFactor(difficulty, elapsedSeconds) *
    crosswordMoveFactor(difficulty, moves);
  const progressFactor = won ? 1 : Math.max(0.1, Math.min(1, progress));
  return Math.max(10, Math.round(raw * progressFactor));
}

// ─── Daily / challenge seed helpers ──────────────────────────────────────

export function crosswordDailySeed(dateKey: string, difficulty: CrosswordDifficulty): number {
  let h = 2166136261;
  const s = `crossword:${dateKey}:${difficulty}`;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function crosswordTodayKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
