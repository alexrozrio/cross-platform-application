// ─── Extracted pure helpers for Memory Match ─────────────────────────────────
// Shared by the game page and unit tests.

export type GridSize = 2 | 4 | 6 | 8;
export type DisplayMode = 'image' | 'number' | 'alpha' | 'word' | 'word-image';

export interface Card {
  id: number;
  value: number; // 1-based symbol index
  flipped: boolean;
  matched: boolean;
}

function shuffleWith<T>(arr: T[], random: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function shuffle<T>(arr: T[]): T[] {
  return shuffleWith(arr, Math.random);
}

function seededRandom(seed: string | number): () => number {
  const text = String(seed);
  let h = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getPairs(gridSize: GridSize): number {
  if (gridSize === 2) return 4;  // 2×4  = 8 cards  = 4 pairs
  if (gridSize === 4) return 8;  // 4×4  = 16 cards = 8 pairs
  if (gridSize === 6) return 16; // 8×4 = 32 cards = 16 pairs
  return 32;                     // 8×8  = 64 cards = 32 pairs
}

export function buildDeck(gridSize: GridSize, seed?: string | number): Card[] {
  const pairs = getPairs(gridSize);
  const values = Array.from({ length: pairs }, (_, i) => i + 1);
  const doubled = [...values, ...values];
  const ordered = seed === undefined ? shuffle(doubled) : shuffleWith(doubled, seededRandom(seed));
  return ordered.map((value, id) => ({ id, value, flipped: false, matched: false }));
}

export function formatTime(s: number): string {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${sec.toString().padStart(2, '0')}`;
}

export const ALPHA_LABELS: string[] = [
  'A','B','C','D','E','F','G','H','I','J','K','L','M',
  'N','O','P','Q','R','S','T','U','V','W','X','Y','Z',
  'a','b','c','d','e','f',
];

export const WORD_LABELS: string[] = [
  'sun', 'cat', 'dog', 'fox', 'owl', 'bee', 'ant', 'cow',
  'pig', 'hen', 'bat', 'cup', 'key', 'map', 'box', 'hat',
  'bed', 'pen', 'bus', 'car', 'ship', 'star', 'moon', 'tree',
  'leaf', 'fish', 'bird', 'frog', 'cake', 'bell', 'drum', 'kite',
];

export interface WordImagePicture {
  word: string;
  emoji: string;
  themeId: string;
  value: number;
}

// Dedicated 32-picture set for Word ↔ Image: each image has one unique short
// 2–5 letter word that fits the smallest card.
export const WORD_IMAGE_PICTURES: WordImagePicture[] = [
  { word: 'car',   emoji: '🚗', themeId: 'vehicles', value: 1 },
  { word: 'bus',   emoji: '🚌', themeId: 'vehicles', value: 2 },
  { word: 'medic', emoji: '🚑', themeId: 'vehicles', value: 3 },
  { word: 'fire',  emoji: '🚒', themeId: 'vehicles', value: 4 },
  { word: 'moto',  emoji: '🏍️', themeId: 'vehicles', value: 5 },
  { word: 'bike',  emoji: '🚲', themeId: 'vehicles', value: 6 },
  { word: 'train', emoji: '🚂', themeId: 'vehicles', value: 7 },
  { word: 'plane', emoji: '✈️', themeId: 'vehicles', value: 8 },
  { word: 'ship',  emoji: '🚢', themeId: 'vehicles', value: 9 },
  { word: 'canoe', emoji: '🛶', themeId: 'vehicles', value: 10 },
  { word: 'dozer', emoji: '🚜', themeId: 'vehicles', value: 13 },
  { word: 'cop',   emoji: '🚓', themeId: 'vehicles', value: 14 },
  { word: 'truck', emoji: '🚛', themeId: 'vehicles', value: 15 },
  { word: 'scoot', emoji: '🛵', themeId: 'vehicles', value: 17 },
  { word: 'quad',  emoji: '🏍️', themeId: 'vehicles', value: 18 },
  { word: 'heli',  emoji: '🚁', themeId: 'vehicles', value: 21 },
  { word: 'ufo',   emoji: '🛸', themeId: 'vehicles', value: 23 },
  { word: 'sail',  emoji: '⛵', themeId: 'vehicles', value: 24 },
  { word: 'jet',   emoji: '🚤', themeId: 'vehicles', value: 25 },
  { word: 'yacht', emoji: '🛥️', themeId: 'vehicles', value: 27 },
  { word: 'golf',  emoji: '🚙', themeId: 'vehicles', value: 28 },
  { word: 'limo',  emoji: '🚙', themeId: 'vehicles', value: 32 },
  { word: 'lion',  emoji: '🦁', themeId: 'jungle', value: 1 },
  { word: 'tiger', emoji: '🐅', themeId: 'jungle', value: 5 },
  { word: 'zebra', emoji: '🦓', themeId: 'jungle', value: 6 },
  { word: 'panda', emoji: '🐼', themeId: 'jungle', value: 7 },
  { word: 'rhino', emoji: '🦏', themeId: 'jungle', value: 9 },
  { word: 'bear',  emoji: '🐻', themeId: 'jungle', value: 10 },
  { word: 'fox',   emoji: '🦊', themeId: 'jungle', value: 13 },
  { word: 'wolf',  emoji: '🐺', themeId: 'jungle', value: 14 },
  { word: 'koala', emoji: '🐨', themeId: 'jungle', value: 18 },
  { word: 'frog',  emoji: '🐸', themeId: 'jungle', value: 32 },
];

export function getWordImagePicture(value: number): WordImagePicture {
  return WORD_IMAGE_PICTURES[(value - 1) % WORD_IMAGE_PICTURES.length];
}

export function getCardLabel(value: number, mode: DisplayMode): string {
  if (mode === 'number') return String(value);
  if (mode === 'alpha') return ALPHA_LABELS[value - 1] ?? String(value);
  if (mode === 'word') return WORD_LABELS[value - 1] ?? String(value);
  if (mode === 'word-image') return WORD_IMAGE_PICTURES[value - 1]?.word ?? String(value);
  return '';
}
