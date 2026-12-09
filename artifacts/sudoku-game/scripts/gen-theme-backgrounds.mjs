// Generates game-themed background images for every colour theme.
// Output: public/backgrounds/{themeId}.webp (1920x1080) — auto-detected by
// use-theme-bg.ts (priority: custom upload > /backgrounds file > Unsplash).
// Run: node scripts/gen-theme-backgrounds.mjs
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';

const require = createRequire(import.meta.url);
const sharp = require('../../../node_modules/.pnpm/sharp@0.35.6_@types+node@25.9.5/node_modules/sharp');

const OUT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../public/backgrounds');
const W = 1920, H = 1080;

// ── seeded PRNG ──────────────────────────────────────────────────────────────
function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = (rnd, arr) => arr[Math.floor(rnd() * arr.length)];

// ── motif library: each returns inner SVG for a 24x24 box, fill = currentColor ──
const M = {
  star: (c) => `<path d="M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.2 5.9 20.6l1.4-6.8L2.2 9.1l6.9-.8z" fill="${c}"/>`,
  sparkle: (c) => `<path d="M12 1l1.8 7.2L21 10l-7.2 1.8L12 19l-1.8-7.2L3 10l7.2-1.8z" fill="${c}"/>`,
  puzzle: (c) => `<path d="M10 3h4v3a2 2 0 104 0V3h2a2 2 0 012 2v4h-3a2 2 0 100 4h3v4a2 2 0 01-2 2h-4v-3a2 2 0 10-4 0v3H6a2 2 0 01-2-2v-4h3a2 2 0 100-4H4V5a2 2 0 012-2h4z" fill="${c}"/>`,
  die: (c) => `<rect x="4" y="4" width="16" height="16" rx="4" fill="none" stroke="${c}" stroke-width="1.6"/><circle cx="9" cy="9" r="1.5" fill="${c}"/><circle cx="15" cy="9" r="1.5" fill="${c}"/><circle cx="12" cy="12" r="1.5" fill="${c}"/><circle cx="9" cy="15" r="1.5" fill="${c}"/><circle cx="15" cy="15" r="1.5" fill="${c}"/>`,
  trophy: (c) => `<path d="M7 3h10v2h3a1 1 0 011 1v1a5 5 0 01-5 5h-.4A6 6 0 0113 14.9V17h3v2H8v-2h3v-2.1A6 6 0 018.4 12H8a5 5 0 01-5-5V6a1 1 0 011-1h3V3zm-1 4H5v1a3 3 0 003 3V7zm12 0v4a3 3 0 003-3V7h-3z" fill="${c}"/>`,
  gamepad: (c) => `<rect x="2" y="7" width="20" height="11" rx="5.5" fill="none" stroke="${c}" stroke-width="1.8"/><path d="M7 11v4M5 13h4" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/><circle cx="15.5" cy="11.5" r="1.3" fill="${c}"/><circle cx="18" cy="14" r="1.3" fill="${c}"/>`,
  card: (c) => `<rect x="5" y="3" width="14" height="18" rx="2" fill="none" stroke="${c}" stroke-width="1.6"/><path d="M12 8c-1.8-2-4.5-2.2-6-1 1.2 1.8 3.2 2.4 6 1zm0 0c1.8-2 4.5-2.2 6-1-1.2 1.8-3.2 2.4-6 1z" fill="${c}"/>`,
  gem: (c) => `<path d="M7 4h10l4 5-9 11L3 9l4-5zm2 0v5h6V4M3 9h18M9 9l3 11 3-11" fill="none" stroke="${c}" stroke-width="1.5" stroke-linejoin="round"/>`,
  hex: (c) => `<path d="M12 2l8.7 5v10L12 22l-8.7-5V7L12 2z" fill="none" stroke="${c}" stroke-width="1.6"/>`,
  wave: (c) => `<path d="M2 9c2.5-3 5-3 7.5 0s5 3 7.5 0 5-3 5 0v6c-2.5-3-5-3-7.5 0s-5 3-7.5 0-5-3-5 0V9z" fill="${c}" opacity=".8"/>`,
  bubble: (c) => `<circle cx="12" cy="12" r="8" fill="none" stroke="${c}" stroke-width="1.5"/><circle cx="9" cy="9" r="2" fill="${c}" opacity=".5"/>`,
  fish: (c) => `<path d="M3 12c3-4 7-6 11-6 3 0 6 2 7 6-1 4-4 6-7 6-4 0-8-2-11-6zm11-2a2 2 0 100 4 2 2 0 000-4z" fill="${c}"/>`,
  tree: (c) => `<path d="M12 3l5 8h-3l4 6H6l4-6H7l5-8z" fill="${c}"/><rect x="11" y="17" width="2" height="4" fill="${c}"/>`,
  maze: (c) => `<path d="M4 4h16v4h-4v4h4v4h-4v4H4v-4h4v-4H4V8h4V4z" fill="none" stroke="${c}" stroke-width="1.5"/>`,
  moon: (c) => `<path d="M20 14.5A8.5 8.5 0 019.5 4 8.5 8.5 0 1020 14.5z" fill="${c}"/>`,
  bolt: (c) => `<path d="M13 2L5 13h5l-1 9 8-11h-5l1-9z" fill="${c}"/>`,
  coin: (c) => `<circle cx="12" cy="12" r="9" fill="none" stroke="${c}" stroke-width="1.8"/><path d="M12 7v10M9 9.5c0-1 1.3-1.8 3-1.8s3 .8 3 1.8-1.3 1.7-3 1.8-3 .8-3 1.8 1.3 1.8 3 1.8 3-.8 3-1.8" fill="none" stroke="${c}" stroke-width="1.4"/>`,
  target: (c) => `<circle cx="12" cy="12" r="9" fill="none" stroke="${c}" stroke-width="1.6"/><circle cx="12" cy="12" r="5" fill="none" stroke="${c}" stroke-width="1.6"/><circle cx="12" cy="12" r="1.6" fill="${c}"/>`,
  snowflake: (c) => `<g stroke="${c}" stroke-width="1.5" stroke-linecap="round"><path d="M12 3v18M4 7.5l16 9M20 7.5l-16 9"/><path d="M12 6l-2-2m2 2l2-2M12 18l-2 2m2-2l2 2M6.5 9L4 8m2.5 1L4 12m13-3L20 8m-2.5 1L20 12M6.5 15L4 16m2.5-1L4 12m13 3L20 16m-2.5-1L20 12"/></g>`,
  crystal: (c) => `<path d="M12 2l6 7-6 13L6 9l6-7zm0 0v20M6 9h12" fill="none" stroke="${c}" stroke-width="1.4" stroke-linejoin="round"/>`,
  card2: (c) => `<rect x="4" y="6" width="16" height="13" rx="2" transform="rotate(-8 12 12)" fill="none" stroke="${c}" stroke-width="1.6"/><rect x="7" y="4" width="16" height="13" rx="2" transform="rotate(6 15 10)" fill="${c}" opacity=".35"/>`,
  die2: (c) => `<rect x="4" y="4" width="16" height="16" rx="4" fill="${c}" opacity=".25"/><circle cx="9" cy="9" r="1.6" fill="${c}"/><circle cx="15" cy="15" r="1.6" fill="${c}"/>`,
  crown: (c) => `<path d="M4 18l-1-9 5 4 4-7 4 7 5-4-1 9H4zm0 2h16v1H4v-1z" fill="${c}"/>`,
  ghost: (c) => `<path d="M5 21V11a7 7 0 0114 0v10l-2.5-2-2.3 2-2.2-2-2.2 2-2.3-2L5 21z" fill="${c}"/><circle cx="9.5" cy="11" r="1.4" fill="#000" opacity=".35"/><circle cx="14.5" cy="11" r="1.4" fill="#000" opacity=".35"/>`,
  rocket: (c) => `<path d="M12 2c3 2 5 6 5 10l-3 4H10l-3-4c0-4 2-8 5-10zm0 6a2 2 0 100 4 2 2 0 000-4zM9 18l-2 3m8-3l2 3" fill="none" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/>`,
  shield: (c) => `<path d="M12 2l8 3v6c0 5-3.5 8.5-8 11-4.5-2.5-8-6-8-11V5l8-3z" fill="none" stroke="${c}" stroke-width="1.7"/><path d="M12 6l4 1.5v3c0 2.5-1.8 4.5-4 5.5-2.2-1-4-3-4-5.5v-3L12 6z" fill="${c}" opacity=".4"/>`,
  web: (c) => `<g fill="none" stroke="${c}" stroke-width="1.3"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6.5"/><circle cx="12" cy="12" r="3"/><path d="M12 2v20M2 12h20M4.7 4.7l14.6 14.6M19.3 4.7L4.7 19.3"/></g>`,
  bat: (c) => `<path d="M12 8c-1-2-3-3-5-3-1 0-2 .3-3 .8C2 7 1 9 1 11c0 1 .4 2 1 2.6C.6 14.6 0 15.6 0 16.8 0 19 2 21 5 21c2.5 0 4.5-1.5 5.5-3.5h3C14.5 19.5 16.5 21 19 21c3 0 5-2 5-4.2 0-1.2-.6-2.2-1-3.2.6-.6 1-1.6 1-2.6 0-2-1-4-3-5.2C18 5.3 17 5 16 5c-2 0-4 1-4 3z" fill="${c}"/>`,
  pin: (c) => `<path d="M12 21s-7-6.1-7-11a7 7 0 0114 0c0 4.9-7 11-7 11zm0-9a2.5 2.5 0 100-5 2.5 2.5 0 000 5z" fill="${c}"/>`,
  butterfly: (c) => `<path d="M11 8C8 4 4 4 3 7c-1 2.5 1 5 4 5H9l-1 6h3l1-6h1l1 6h3l-1-6h2c3 0 5-2.5 4-5-1-3-5-3-8 1z" fill="${c}"/>`,
  sun: (c) => `<circle cx="12" cy="12" r="5" fill="${c}"/><g stroke="${c}" stroke-width="1.6" stroke-linecap="round"><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.5 4.5l2 2M17.5 17.5l2 2M19.5 4.5l-2 2M6.5 17.5l-2 2"/></g>`,
  zzz: (c) => `<path d="M5 5h6l-6 6h6M15 5h5v5h-5zM15 13h5v5h-5z" fill="none" stroke="${c}" stroke-width="1.8" stroke-linejoin="round"/>`,
  shell: (c) => `<path d="M12 4c4 0 7 3 7 7 0 5-3 9-7 9s-7-4-7-9c0-4 3-7 7-7zm0 0v15M12 4L7 8m5-4l5 4M7 8c-1 3 0 7 2 9m6-9c1 3 0 7-2 9" fill="none" stroke="${c}" stroke-width="1.4"/>`,
  pine: (c) => `<path d="M12 2l4 6h-2l3 5H7l3-5H8l4-6zm0 13v7" fill="none" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/>`,
  aurora: (c1, c2) => `<path d="M2 14c4-6 8 6 12 0s8 6 8 0" fill="none" stroke="${c1}" stroke-width="3" opacity=".6" stroke-linecap="round"/><path d="M2 18c4-6 8 6 12 0s8 6 8 0" fill="none" stroke="${c2}" stroke-width="2.4" opacity=".5" stroke-linecap="round"/>`,
  circuit: (c) => `<g fill="none" stroke="${c}" stroke-width="1.5"><path d="M4 4h8v6h8M4 20h10v-8M20 12v8h-6"/><circle cx="4" cy="4" r="1.6" fill="${c}"/><circle cx="20" cy="12" r="1.6" fill="${c}"/><circle cx="14" cy="20" r="1.6" fill="${c}"/></g>`,
  jelly: (c) => `<path d="M5 10a7 5 0 0114 0v2H5v-2zm0 2c-1.5 1-2 3-1 4M12 17v3m0 0l-2-2m2 2l2-2" fill="none" stroke="${c}" stroke-width="1.6" stroke-linecap="round"/><path d="M8 5c0-1.5 1.8-1.5 1.8-3M12 5c0-1.5 1.8-1.5 1.8-3M16 5c0-1.5 1.8-1.5 1.8-3" stroke="${c}" stroke-width="1.4" fill="none"/>`,
  numtile: (c, d) => `<rect x="3" y="3" width="18" height="18" rx="3" fill="none" stroke="${c}" stroke-width="1.5"/><text x="12" y="16.5" font-size="11" font-family="Arial,sans-serif" font-weight="bold" fill="${c}" text-anchor="middle">${d}</text>`,
  check: (c) => `<path d="M4 12.5l5 5L20 6.5" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`,
  letterS: (c) => `<text x="12" y="17" font-size="15" font-family="Arial Black,Arial,sans-serif" font-weight="900" fill="${c}" text-anchor="middle">S</text>`,

  // ── chess ──
  pawn: (c) => `<circle cx="12" cy="6.5" r="3.4" fill="${c}"/><path d="M9.5 21v-4.2c0-1.1.7-2 1.7-2.4V10h1.6v4.4c1 .4 1.7 1.3 1.7 2.4V21h-5z" fill="${c}"/><rect x="7.5" y="21" width="9" height="1.6" rx=".8" fill="${c}"/>`,
  rook: (c) => `<path d="M6 21V9h3V6h1.5V4h3v2H15v3h3v12H6zm2-2h8V11H8v8z" fill="${c}"/>`,
  knight: (c) => `<path d="M7 21v-6.5c0-1 .6-1.9 1.5-2.4V8l3-4.5L14.5 8v4.1c.9.5 1.5 1.4 1.5 2.4V21h-9zm2-2h5v-6.5c0-.6-.4-1.1-1-1.3V9.8l-1.5-2-1.5 2v1.4c-.6.2-1 .7-1 1.3V19z" fill="${c}"/>`,
  bishop: (c) => `<path d="M12 3c1.8 0 3 1.3 3 3 0 1-.5 1.8-1.2 2.4C15 9.3 16 10.6 16 12.2V21H8v-8.8c0-1.6 1-2.9 2.2-3.8C9.5 7.8 9 7 9 6c0-1.7 1.2-3 3-3zm-1 18v-6h2v6h-2z" fill="${c}"/>`,
  queen: (c) => `<path d="M9 10l1-4 2 3 2-5 2 5 1-3 1 4-2 2v9H9v-9l-2-2zm1 11v-2h4v2H10z" fill="${c}"/>`,
  king: (c) => `<path d="M12 3v4m0-4l-2 2m2-2l2 2M9 9h6l1 3v9H8v-9l1-3zm1 12v-4h4v4h-4z" fill="none" stroke="${c}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>`,

  // ── cards & dice family ──
  domino: (c) => `<rect x="4" y="5" width="16" height="14" rx="3" fill="none" stroke="${c}" stroke-width="1.6"/><path d="M12 5v14" stroke="${c}" stroke-width="1.6"/><circle cx="8" cy="9" r="1.4" fill="${c}"/><circle cx="16" cy="15" r="1.4" fill="${c}"/><circle cx="8" cy="15" r="1.4" fill="${c}"/>`,
  mahjong: (c) => `<rect x="6" y="3" width="12" height="18" rx="2.5" fill="none" stroke="${c}" stroke-width="1.5"/><circle cx="12" cy="12" r="3.2" fill="none" stroke="${c}" stroke-width="1.4"/><path d="M12 9v6M9 12h6" stroke="${c}" stroke-width="1.2"/>`,
  spade: (c) => `<path d="M12 3c-3 3.5-6 6-6 9a3.4 3.4 0 006.8.6A3.4 3.4 0 0018 12c0-3-3-5.5-6-9z" fill="${c}"/><rect x="10.6" y="15.5" width="2.8" height="2.4" fill="${c}"/><rect x="9.4" y="18.6" width="5.2" height="1.8" rx=".9" fill="${c}"/>`,
  club: (c) => `<circle cx="12" cy="7.5" r="3" fill="${c}"/><circle cx="7.5" cy="13" r="3" fill="${c}"/><circle cx="16.5" cy="13" r="3" fill="${c}"/><path d="M12 11l-1.8 7.5h3.6L12 11zm-2.6 9.5h5.2v1.8H9.4v-1.8z" fill="${c}"/>`,
  diamondSuit: (c) => `<path d="M12 3l6 8-6 10-6-10 6-8zm0 5l-3 4 3 5 3-5-3-4z" fill="${c}"/>`,
  heart: (c) => `<path d="M12 20.5C6 15.5 3 12.2 3 8.9 3 6 5.2 4 8 4c1.7 0 3.3.9 4 2.3C12.7 4.9 14.3 4 16 4c2.8 0 5 2 5 4.9 0 3.3-3 6.6-9 11.6z" fill="${c}"/>`,
  eightBall: (c) => `<circle cx="12" cy="12" r="9" fill="${c}"/><circle cx="12" cy="12" r="9" fill="none" stroke="${c}" stroke-width="1.4" opacity=".5"/><text x="12" y="16.5" font-size="12" font-family="Arial Black,Arial,sans-serif" font-weight="900" fill="#000" text-anchor="middle" opacity=".55">8</text>`,

  // ── sports balls ──
  soccer: (c) => `<circle cx="12" cy="12" r="9" fill="none" stroke="${c}" stroke-width="1.6"/><path d="M12 8l3.5 2.5v5L12 18l-3.5-2.5v-5L12 8zm0 0v10M8.5 10.5l7 5M15.5 10.5l-7 5" fill="none" stroke="${c}" stroke-width="1.2"/>`,
  basketball: (c) => `<circle cx="12" cy="12" r="9" fill="none" stroke="${c}" stroke-width="1.6"/><path d="M3 12h18M12 3c-2.5 2.5-2.5 15.5 0 18M12 3c2.5 2.5 2.5 15.5 0 18" fill="none" stroke="${c}" stroke-width="1.2"/>`,
  tennis: (c) => `<circle cx="12" cy="12" r="9" fill="${c}" opacity=".2"/><circle cx="12" cy="12" r="9" fill="none" stroke="${c}" stroke-width="1.6"/><path d="M5 7c4 3 10 3 14 0M5 17c4-3 10-3 14 0" fill="none" stroke="${c}" stroke-width="1.3"/>`,
  bowling: (c) => `<path d="M12 3c3 0 4.5 2 4.5 4.5 0 1.5-.7 2.8-1.7 3.7.8.5 1.3 1.3 1.5 2.2.4 1.8-.8 3.6-2.8 4.1V21h-3v-3.5c-2-.5-3.2-2.3-2.8-4.1.2-.9.7-1.7 1.5-2.2-1-0.9-1.7-2.2-1.7-3.7C7.5 5 9 3 12 3z" fill="${c}"/>`,
  dart: (c) => `<path d="M4 20L18 6m0 0l3-3m-3 3l-3-1m3 1l1-3" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M18 6l2.5-2.5L21 6l-1.5 2.5L18 6z" fill="${c}"/>`,

  // ── toys & arcade ──
  joystick: (c) => `<circle cx="12" cy="14" r="8" fill="none" stroke="${c}" stroke-width="1.7"/><path d="M12 14V7" stroke="${c}" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="5.5" r="2.6" fill="${c}"/>`,
  dpad: (c) => `<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6V3z" fill="${c}"/>`,
  keyboard: (c) => `<rect x="3" y="7" width="18" height="11" rx="2" fill="none" stroke="${c}" stroke-width="1.5"/><path d="M6 10h1.5M9.5 10h1.5M13 10h1.5M16.5 10H18M6 13h12M6 16h12" stroke="${c}" stroke-width="1.2" stroke-linecap="round"/>`,
  cursor: (c) => `<path d="M5 3l14 8-6.5 1.5L10 19 5 3z" fill="${c}"/>`,
  balloon: (c) => `<ellipse cx="12" cy="9" rx="6.5" ry="7.5" fill="${c}"/><path d="M12 16.5l-1.2 2h2.4L12 16.5z" fill="${c}"/><path d="M12 18.5c-1 2 1 3.5 0 5.5" fill="none" stroke="${c}" stroke-width="1.3"/>`,
  kite: (c) => `<path d="M12 3l7 7-7 11L5 10l7-7zm0 0v18M5 10h14" fill="none" stroke="${c}" stroke-width="1.5" stroke-linejoin="round"/><path d="M12 21c-2 1-4 1-6 .5M12 21c2 1 4 1 6 .5" fill="none" stroke="${c}" stroke-width="1.2"/>`,
  medal: (c) => `<path d="M8 3l-2.5 7h4L8 3zm8 0l2.5 7h-4L16 3z" fill="${c}"/><circle cx="12" cy="14.5" r="5.5" fill="none" stroke="${c}" stroke-width="1.8"/><path d="M12 12l.9 1.8 2 .3-1.4 1.4.3 2-1.8-1-1.8 1 .3-2-1.4-1.4 2-.3.9-1.8z" fill="${c}"/>`,
  ribbon: (c) => `<path d="M7 4h10v3H7V4zm0 13h10v3H7v-3zM12 7c-3 0-5 2.5-5 5s2 5 5 5 5-2.5 5-5-2-5-5-5z" fill="${c}"/>`,
  wand: (c) => `<path d="M4 20L15 9" stroke="${c}" stroke-width="2" stroke-linecap="round"/><path d="M17 3l.9 2.1L20 6l-2.1.9L17 9l-.9-2.1L14 6l2.1-.9L17 3zm5 5l.7 1.6 1.6.7-1.6.7-.7 1.6-.7-1.6-1.6-.7 1.6-.7.7-1.6z" fill="${c}"/>`,
  topHat: (c) => `<rect x="6" y="4" width="12" height="11" rx="1" fill="${c}"/><rect x="4" y="15" width="16" height="3.4" rx="1.7" fill="${c}"/><rect x="6" y="12" width="12" height="2" fill="${c}" opacity=".5"/>`,
  confetti: (c) => `<g fill="${c}"><rect x="5" y="6" width="3" height="6" rx="1" transform="rotate(20 6 9)"/><rect x="15" y="4" width="3" height="7" rx="1" transform="rotate(-25 16 7)"/><circle cx="9" cy="15" r="1.8"/><circle cx="17" cy="14" r="1.8"/><rect x="11" y="17" width="4" height="2" rx="1" transform="rotate(45 13 18)"/></g>`,
  partyHat: (c) => `<path d="M12 3L5 19h14L12 3zm0 0l-3 5m3-5l3 5" fill="${c}"/><circle cx="12" cy="3.4" r="1.6" fill="${c}"/>`,
  pinball: (c) => `<circle cx="12" cy="12" r="9" fill="none" stroke="${c}" stroke-width="1.7"/><path d="M12 7v10M7 12h10" stroke="${c}" stroke-width="1.4"/><circle cx="12" cy="12" r="2" fill="${c}"/>`,

  // ── music & art ──
  musicNote: (c) => `<path d="M9 18V6l10-2v11" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/><ellipse cx="7" cy="18" rx="2.6" ry="2" fill="${c}"/><ellipse cx="17" cy="15" rx="2.6" ry="2" fill="${c}"/>`,
  headphones: (c) => `<path d="M4 14v-2a8 8 0 0116 0v2" fill="none" stroke="${c}" stroke-width="1.8"/><rect x="3" y="13" width="4.5" height="7" rx="2" fill="${c}"/><rect x="16.5" y="13" width="4.5" height="7" rx="2" fill="${c}"/>`,
  eqBars: (c) => `<g fill="${c}"><rect x="4" y="10" width="3" height="8" rx="1.5"/><rect x="9" y="6" width="3" height="12" rx="1.5"/><rect x="14" y="9" width="3" height="9" rx="1.5"/><rect x="19" y="4" width="3" height="14" rx="1.5" transform="translate(-2 0)"/></g>`,
  camera: (c) => `<rect x="3" y="7" width="18" height="13" rx="2.5" fill="none" stroke="${c}" stroke-width="1.6"/><circle cx="12" cy="13.5" r="4" fill="none" stroke="${c}" stroke-width="1.6"/><path d="M8.5 7l1.5-2.5h4L15.5 7" fill="none" stroke="${c}" stroke-width="1.5"/>`,
  palette: (c) => `<path d="M12 3a9 9 0 100 18c1.5 0 2-1 1.5-2-.5-1.2.3-2 1.7-2H17a5 5 0 005-5c0-5-4.5-9-10-9z" fill="none" stroke="${c}" stroke-width="1.5"/><circle cx="8" cy="10" r="1.4" fill="${c}"/><circle cx="12" cy="7.5" r="1.4" fill="${c}"/><circle cx="16" cy="10" r="1.4" fill="${c}"/>`,
  pencil: (c) => `<path d="M4 20l1-4L14.5 6.5a2 2 0 012.8 0l.7.7a2 2 0 010 2.8L8.5 19.5l-4.5.5zm9-11.5l2 2" fill="none" stroke="${c}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M14.5 6.5l2.8-2.8 2.2 2.2-2.8 2.8-2.2-2.2z" fill="${c}"/>`,
  quill: (c) => `<path d="M20 4c-6 0-11 4-13 10l-3 6 6-3c6-2 10-7 10-13z" fill="none" stroke="${c}" stroke-width="1.5" stroke-linejoin="round"/><path d="M7 17L17 7M10 14l3 3" stroke="${c}" stroke-width="1.2"/>`,
  glasses: (c) => `<circle cx="7.5" cy="13" r="3.8" fill="none" stroke="${c}" stroke-width="1.5"/><circle cx="16.5" cy="13" r="3.8" fill="none" stroke="${c}" stroke-width="1.5"/><path d="M11.3 12.5h1.4M3.7 12L2 9m20 3l1.7-3" stroke="${c}" stroke-width="1.5" fill="none" stroke-linecap="round"/>`,

  // ── office & learning ──
  book: (c) => `<path d="M4 5.5A2.5 2.5 0 016.5 3H20v15H6.5A2.5 2.5 0 004 20.5v-15z" fill="none" stroke="${c}" stroke-width="1.5"/><path d="M4 18.5A2.5 2.5 0 016.5 16H20" fill="none" stroke="${c}" stroke-width="1.5"/><path d="M8 7.5h8M8 10.5h5" stroke="${c}" stroke-width="1.3" stroke-linecap="round"/>`,
  scroll: (c) => `<rect x="5" y="6" width="14" height="12" rx="2" fill="none" stroke="${c}" stroke-width="1.5"/><path d="M8 10h8M8 13h8M8 16h5" stroke="${c}" stroke-width="1.2" stroke-linecap="round"/><circle cx="5" cy="12" r="1.6" fill="${c}"/><circle cx="19" cy="12" r="1.6" fill="${c}"/>`,
  gradCap: (c) => `<path d="M12 5L2 10l10 5 10-5-10-5z" fill="${c}"/><path d="M6 12v4.5c0 1.5 2.7 3 6 3s6-1.5 6-3V12" fill="none" stroke="${c}" stroke-width="1.5"/><path d="M21 10v5" stroke="${c}" stroke-width="1.4"/><circle cx="21" cy="16.5" r="1.4" fill="${c}"/>`,
  calculator: (c) => `<rect x="6" y="3" width="12" height="18" rx="2" fill="none" stroke="${c}" stroke-width="1.5"/><rect x="8.5" y="5.5" width="7" height="3" rx=".8" fill="${c}" opacity=".4"/><g fill="${c}"><circle cx="9" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="15" r="1"/><circle cx="12" cy="15" r="1"/><circle cx="15" cy="15" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="12" cy="18" r="1"/><rect x="14" y="17" width="2.4" height="4" rx="1"/></g>`,
  abacus: (c) => `<rect x="3" y="4" width="18" height="16" rx="2" fill="none" stroke="${c}" stroke-width="1.5"/><path d="M5 9h14M5 13h14M5 17h14" stroke="${c}" stroke-width="1.1"/><g fill="${c}"><circle cx="7" cy="7" r="1.2"/><circle cx="11" cy="11" r="1.2"/><circle cx="16" cy="15" r="1.2"/><circle cx="9" cy="15" r="1.2"/><circle cx="14" cy="7" r="1.2"/><circle cx="18" cy="11" r="1.2"/></g>`,
  ruler: (c) => `<rect x="3" y="9" width="18" height="7" rx="1" transform="rotate(-45 12 12)" fill="none" stroke="${c}" stroke-width="1.4"/><path d="M8 8l1.5 3M12 6l1.5 3M16 4l1.5 3" stroke="${c}" stroke-width="1.3"/>`,
  protractor: (c) => `<path d="M4 19a8 8 0 0116 0" fill="none" stroke="${c}" stroke-width="1.6"/><path d="M12 19L7 10m5 9l5-9" stroke="${c}" stroke-width="1.3"/><path d="M6 15l1.2-1M18 15l-1.2-1M12 11V8" stroke="${c}" stroke-width="1.1"/>`,
  globe: (c) => `<circle cx="12" cy="12" r="9" fill="none" stroke="${c}" stroke-width="1.5"/><path d="M3 12h18M12 3c-2.5 2.5-2.5 15.5 0 18M12 3c2.5 2.5 2.5 15.5 0 18" fill="none" stroke="${c}" stroke-width="1.1"/>`,
  compass: (c) => `<circle cx="12" cy="12" r="9" fill="none" stroke="${c}" stroke-width="1.5"/><path d="M15.5 8.5l-2 5-5 2 2-5 5-2z" fill="${c}"/><circle cx="12" cy="12" r="1.2" fill="${c}"/>`,
  binoculars: (c) => `<rect x="3" y="8" width="7" height="10" rx="2" fill="none" stroke="${c}" stroke-width="1.5"/><rect x="14" y="8" width="7" height="10" rx="2" fill="none" stroke="${c}" stroke-width="1.5"/><path d="M10 11h4M12 8V5h3" stroke="${c}" stroke-width="1.5" fill="none"/>`,
  telescope: (c) => `<path d="M4 15L14 8l2-3 3 1-2 3-9 6H4z" fill="${c}"/><path d="M6 18l3-3m-1 6l-3-1" stroke="${c}" stroke-width="1.5" stroke-linecap="round"/>`,
  magnifier: (c) => `<circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="${c}" stroke-width="1.8"/><path d="M15.5 15.5L21 21" stroke="${c}" stroke-width="2.4" stroke-linecap="round"/>`,
  map: (c) => `<path d="M4 6l5-2 6 2 5-2v14l-5 2-6-2-5 2V6zm5-2v14m6-12v14" fill="none" stroke="${c}" stroke-width="1.5" stroke-linejoin="round"/><path d="M9 12c1.5-1 3 1 4.5 0s3 1 4.5 0" fill="none" stroke="${c}" stroke-width="1.2" stroke-dasharray="2 2"/>`,
  pushpin: (c) => `<circle cx="12" cy="8" r="4.5" fill="${c}"/><path d="M12 12.5v7" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/><path d="M9.5 19.5l2.5 2.5 2.5-2.5" fill="none" stroke="${c}" stroke-width="1.4"/>`,
  ticket: (c) => `<path d="M4 8a2 2 0 012-2h12a2 2 0 012 2v2a2 2 0 000 4v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2a2 2 0 000-4V8z" fill="none" stroke="${c}" stroke-width="1.5"/><path d="M14 8v2m0 4v2" stroke="${c}" stroke-width="1.4" stroke-dasharray="1.5 1.5"/>`,
  badge: (c) => `<circle cx="12" cy="10" r="5.5" fill="none" stroke="${c}" stroke-width="1.6"/><path d="M12 13l1 2.5h-2L12 13zm-4 4l-1.5 5 5.5-2.5L12 17l5.5 2.5L16 17" fill="${c}"/>`,
  fingerprint: (c) => `<g fill="none" stroke="${c}" stroke-width="1.4"><path d="M6 8a9 9 0 0112 0M4.5 12a12 12 0 0115 0M3 16a15 15 0 0118 0"/><path d="M8.5 6.5a6.5 6.5 0 017 0M6.5 10.5a9.5 9.5 0 0111 0M5 14.5a12.5 12.5 0 0114 0"/></g>`,
  qrCode: (c) => `<rect x="4" y="4" width="16" height="16" rx="2" fill="none" stroke="${c}" stroke-width="1.5"/><g fill="${c}"><rect x="6.5" y="6.5" width="3" height="3"/><rect x="14.5" y="6.5" width="3" height="3"/><rect x="6.5" y="14.5" width="3" height="3"/><rect x="10.5" y="10.5" width="1.6" height="1.6"/><rect x="13.5" y="10.5" width="1.6" height="1.6"/><rect x="10.5" y="13.5" width="1.6" height="1.6"/><rect x="13.5" y="13.5" width="1.6" height="1.6"/><rect x="17" y="10.5" width="1.6" height="1.6"/><rect x="10.5" y="17" width="1.6" height="1.6"/></g>`,
  barcode: (c) => `<rect x="4" y="7" width="16" height="11" rx="1" fill="none" stroke="${c}" stroke-width="1.3"/><g fill="${c}"><rect x="6" y="9" width="1" height="7"/><rect x="8" y="9" width="2" height="7"/><rect x="11" y="9" width="1" height="7"/><rect x="13" y="9" width="1.6" height="7"/><rect x="15.5" y="9" width="1" height="7"/><rect x="17.5" y="9" width="2" height="7"/></g>`,

  // ── tech ──
  cpu: (c) => `<rect x="7" y="7" width="10" height="10" rx="1.5" fill="none" stroke="${c}" stroke-width="1.6"/><rect x="10" y="10" width="4" height="4" fill="${c}"/><g stroke="${c}" stroke-width="1.4"><path d="M9 7V4M12 7V4M15 7V4M9 20v-3M12 20v-3M15 20v-3M7 9H4M7 12H4M7 15H4M20 9h-3M20 12h-3M20 15h-3"/></g>`,
  usb: (c) => `<path d="M12 3v7m0 0l-3 3v6h6v-6l-3-3zm-5 9l-2 2v3h2v-2m10-3l2 2v3h-2v-2" fill="none" stroke="${c}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>`,
  monitor: (c) => `<rect x="3" y="4" width="18" height="12" rx="2" fill="none" stroke="${c}" stroke-width="1.6"/><path d="M9 20h6M12 16v4" stroke="${c}" stroke-width="1.6" stroke-linecap="round"/><path d="M7 9l3 2-3 2M12 12h4" stroke="${c}" stroke-width="1.3" stroke-linecap="round"/>`,
  laptop: (c) => `<rect x="5" y="4" width="14" height="10" rx="1.5" fill="none" stroke="${c}" stroke-width="1.5"/><path d="M3 17h18l-1.5 2h-15L3 17z" fill="${c}"/>`,
  phone: (c) => `<rect x="7" y="3" width="10" height="18" rx="2.5" fill="none" stroke="${c}" stroke-width="1.6"/><path d="M11 6h2" stroke="${c}" stroke-width="1.5" stroke-linecap="round"/><circle cx="12" cy="18" r="1" fill="${c}"/>`,
  smartwatch: (c) => `<rect x="8" y="7" width="8" height="11" rx="2.5" fill="none" stroke="${c}" stroke-width="1.5"/><rect x="9" y="3" width="6" height="4" rx="1" fill="none" stroke="${c}" stroke-width="1.3"/><rect x="9" y="17" width="6" height="4" rx="1" fill="none" stroke="${c}" stroke-width="1.3"/><path d="M10.5 10.5h3M12 9v3" stroke="${c}" stroke-width="1.2"/>`,
  vinyl: (c) => `<circle cx="12" cy="12" r="9" fill="none" stroke="${c}" stroke-width="1.5"/><circle cx="12" cy="12" r="6" fill="none" stroke="${c}" stroke-width="1" opacity=".6"/><circle cx="12" cy="12" r="2.5" fill="${c}"/><circle cx="12" cy="12" r=".8" fill="${c}" opacity=".4"/>`,
  gameCart: (c) => `<rect x="5" y="4" width="14" height="16" rx="2" fill="none" stroke="${c}" stroke-width="1.5"/><rect x="8" y="7" width="8" height="5" rx="1" fill="${c}" opacity=".4"/><path d="M8 16h8" stroke="${c}" stroke-width="1.3" stroke-linecap="round"/>`,
  satellite: (c) => `<rect x="9" y="9" width="6" height="6" rx="1" fill="${c}"/><path d="M3 12h6M15 12h6M12 3v6M12 15v6" stroke="${c}" stroke-width="1.6"/><path d="M18 4a7 7 0 010 5" fill="none" stroke="${c}" stroke-width="1.3"/>`,
  comet: (c) => `<circle cx="16" cy="8" r="4" fill="${c}"/><path d="M13 11L4 20M15 13l-6 6M17 15l-4 4" stroke="${c}" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>`,
  portal: (c) => `<ellipse cx="12" cy="12" rx="9" ry="5.5" fill="none" stroke="${c}" stroke-width="1.6" transform="rotate(-25 12 12)"/><ellipse cx="12" cy="12" rx="5.5" ry="3" fill="${c}" opacity=".35" transform="rotate(-25 12 12)"/>`,
  atom: (c) => `<circle cx="12" cy="12" r="1.8" fill="${c}"/><ellipse cx="12" cy="12" rx="9" ry="3.5" fill="none" stroke="${c}" stroke-width="1.3"/><ellipse cx="12" cy="12" rx="9" ry="3.5" fill="none" stroke="${c}" stroke-width="1.3" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="9" ry="3.5" fill="none" stroke="${c}" stroke-width="1.3" transform="rotate(120 12 12)"/>`,
  gear: (c) => `<g fill="${c}"><circle cx="12" cy="12" r="3.2"/><rect x="10.8" y="2.5" width="2.4" height="3.6" rx="1"/><rect x="10.8" y="17.9" width="2.4" height="3.6" rx="1"/><rect x="2.5" y="10.8" width="3.6" height="2.4" rx="1"/><rect x="17.9" y="10.8" width="3.6" height="2.4" rx="1"/><rect x="5.2" y="5.2" width="3" height="2.2" rx="1" transform="rotate(45 6.7 6.3)"/><rect x="15.8" y="16.6" width="3" height="2.2" rx="1" transform="rotate(45 17.3 17.7)"/><rect x="18.8" y="5.2" width="3" height="2.2" rx="1" transform="rotate(-45 20.3 6.3)"/><rect x="2.2" y="16.6" width="3" height="2.2" rx="1" transform="rotate(-45 3.7 17.7)"/></g>`,
  battery: (c) => `<rect x="3" y="8" width="15" height="9" rx="2" fill="none" stroke="${c}" stroke-width="1.5"/><rect x="18" y="10.5" width="2.5" height="4" rx="1" fill="${c}"/><rect x="5.5" y="10.5" width="7" height="4" rx="1" fill="${c}" opacity=".5"/>`,
  plug: (c) => `<path d="M9 3v4M15 3v4M7 7h10v4a5 5 0 01-10 0V7z" fill="none" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/><path d="M12 16v4" stroke="${c}" stroke-width="1.6" stroke-linecap="round"/>`,
  robot: (c) => `<rect x="6" y="9" width="12" height="10" rx="2.5" fill="none" stroke="${c}" stroke-width="1.5"/><path d="M12 9V5" stroke="${c}" stroke-width="1.5"/><circle cx="12" cy="3.8" r="1.4" fill="${c}"/><circle cx="9.5" cy="13" r="1.2" fill="${c}"/><circle cx="14.5" cy="13" r="1.2" fill="${c}"/><path d="M9.5 16.5h5" stroke="${c}" stroke-width="1.3" stroke-linecap="round"/>`,
  alien: (c) => `<ellipse cx="12" cy="13" rx="7" ry="8" fill="none" stroke="${c}" stroke-width="1.6"/><ellipse cx="9.3" cy="11.5" rx="1.5" ry="2.4" fill="${c}"/><ellipse cx="14.7" cy="11.5" rx="1.5" ry="2.4" fill="${c}"/><path d="M9 17.5c1 .8 2 1.2 3 1.2s2-.4 3-1.2" fill="none" stroke="${c}" stroke-width="1.2"/>`,

  // ── nature & travel extras ──
  leaf: (c) => `<path d="M5 19C5 10 11 4 20 4c0 9-6 15-15 15zm0 0c3-5 7-9 12-11" fill="none" stroke="${c}" stroke-width="1.6" stroke-linecap="round"/>`,
  flower: (c) => `<g fill="${c}"><circle cx="12" cy="7" r="2.6"/><circle cx="16.3" cy="10.8" r="2.6"/><circle cx="14.5" cy="15.5" r="2.6"/><circle cx="9.5" cy="15.5" r="2.6"/><circle cx="7.7" cy="10.8" r="2.6"/><circle cx="12" cy="11.8" r="2.6" opacity=".55"/></g>`,
  rainbow: (c) => `<path d="M4 18a8 8 0 0116 0" fill="none" stroke="${c}" stroke-width="2.4"/><path d="M7 18a5 5 0 0110 0" fill="none" stroke="${c}" stroke-width="2.4" opacity=".6"/><path d="M10 18a2 2 0 014 0" fill="none" stroke="${c}" stroke-width="2.4" opacity=".35"/>`,
  cloud: (c) => `<path d="M7 18a4 4 0 01-.6-7.95A5.5 5.5 0 0117 8.5 4.5 4.5 0 0117.5 18H7z" fill="${c}"/>`,
  umbrella: (c) => `<path d="M12 3a8.5 8.5 0 017.5 12.5H4.5A8.5 8.5 0 0112 3z" fill="none" stroke="${c}" stroke-width="1.6"/><path d="M12 3v16a2.5 2.5 0 005 0" fill="none" stroke="${c}" stroke-width="1.6" stroke-linecap="round"/><path d="M10 15.5h4" stroke="${c}" stroke-width="1.3"/>`,
  anchor: (c) => `<circle cx="12" cy="5" r="2" fill="none" stroke="${c}" stroke-width="1.6"/><path d="M12 7v13m0 0c-4 0-6.5-2.5-6.5-6M12 20c4 0 6.5-2.5 6.5-6M5.5 11H3m16.5 0H18" fill="none" stroke="${c}" stroke-width="1.7" stroke-linecap="round"/>`,
  sailboat: (c) => `<path d="M4 15h16l-2 4H6l-2-4z" fill="${c}"/><path d="M12 3v9M12 5l6 7H12" fill="none" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/>`,
  car: (c) => `<path d="M4 15l1.5-5A2 2 0 017.4 9h9.2a2 2 0 011.9 1l1.5 5" fill="none" stroke="${c}" stroke-width="1.5"/><path d="M3 15h18v4h-3v-2H6v2H3v-4z" fill="${c}"/><circle cx="8" cy="19" r="1.6" fill="${c}"/><circle cx="16" cy="19" r="1.6" fill="${c}"/>`,
  bicycle: (c) => `<circle cx="6.5" cy="17" r="3.5" fill="none" stroke="${c}" stroke-width="1.5"/><circle cx="17.5" cy="17" r="3.5" fill="none" stroke="${c}" stroke-width="1.5"/><path d="M6.5 17l3.5-8h4l3.5 8M10 9l3.5 8M13.5 9H17" fill="none" stroke="${c}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>`,
  plane: (c) => `<path d="M21 4L3 11l7 2 2 7 3-4 5 3-1-15z" fill="${c}"/>`,
  helicopter: (c) => `<ellipse cx="12" cy="13" rx="7" ry="4" fill="none" stroke="${c}" stroke-width="1.5"/><path d="M12 9V5M8 5h8" stroke="${c}" stroke-width="1.5" stroke-linecap="round"/><path d="M5 13l-2-1m16 1l2-1" stroke="${c}" stroke-width="1.4" stroke-linecap="round"/>`,
  hotAirBalloon: (c) => `<path d="M12 3c4 0 7 3 7 7 0 5-3 8-7 8s-7-3-7-8c0-4 3-7 7-7z" fill="none" stroke="${c}" stroke-width="1.5"/><path d="M9 8c1-1.5 2-2 3-2s2 .5 3 2" fill="none" stroke="${c}" stroke-width="1.1"/><rect x="10" y="18" width="4" height="3" rx=".8" fill="${c}"/><path d="M12 16v2" stroke="${c}" stroke-width="1.2"/>`,
  ferrisWheel: (c) => `<circle cx="12" cy="10" r="8" fill="none" stroke="${c}" stroke-width="1.4"/><path d="M12 2v16M4 10h16M6.5 4.5l11 11m0-11l-11 11" stroke="${c}" stroke-width="1.1"/><path d="M9 21h6M12 18v3" stroke="${c}" stroke-width="1.6" stroke-linecap="round"/>`,
  tent: (c) => `<path d="M12 4L3 19h18L12 4zm0 0v15M12 4l-4 6m4-6l4 6" fill="none" stroke="${c}" stroke-width="1.5" stroke-linejoin="round"/>`,
  campfire: (c) => `<path d="M12 3c2 2 3 4 3 6 2-1 3-1 4 0-1 2-3 3-4 3 .5 1.5 2 2 3 3-2 1-4 .5-5-1-1 1.5-3 2-5 1 1-1 2.5-1.5 3-3-1 0-3-1-4-3 1-1 2 0 4 0 0-2 1-4 3-6z" fill="${c}"/><path d="M8 21h8M6 18l12-6M18 18L6 12" stroke="${c}" stroke-width="1.6" stroke-linecap="round"/>`,
  lantern: (c) => `<rect x="8" y="8" width="8" height="11" rx="1.5" fill="none" stroke="${c}" stroke-width="1.5"/><path d="M10 8V5h4v3M12 5V3" stroke="${c}" stroke-width="1.4" fill="none"/><path d="M10.5 11h3M10.5 14h3" stroke="${c}" stroke-width="1.1"/>`,
  mountain: (c) => `<path d="M3 19L9 8l3 5 3-7 6 13H3z" fill="none" stroke="${c}" stroke-width="1.5" stroke-linejoin="round"/><path d="M8 19l1-2m7 2l-1-2" stroke="${c}" stroke-width="1.2"/>`,
  volcano: (c) => `<path d="M5 20L12 7l7 13H5zm7-13c0-1.5 1-2.5 2-3m-4 1c0-1.5-1-2.5-2-3" fill="none" stroke="${c}" stroke-width="1.5" stroke-linejoin="round"/><circle cx="15" cy="3.5" r="1" fill="${c}"/><circle cx="8" cy="4.5" r=".8" fill="${c}"/>`,
  bridge: (c) => `<path d="M3 17c3-6 15-6 18 0" fill="none" stroke="${c}" stroke-width="1.7"/><path d="M3 17v3m18-3v3M7 13v4m5-5v5m5-4v4" stroke="${c}" stroke-width="1.3"/>`,
  castle: (c) => `<path d="M5 21V9h3V6h2v3h4V6h2v3h3v12H5zm2-2h10v-7H7v7z" fill="none" stroke="${c}" stroke-width="1.4" stroke-linejoin="round"/><path d="M12 12v4m-2-2h4" stroke="${c}" stroke-width="1.2"/>`,
  pyramid: (c) => `<path d="M3 18L12 5l9 13H3zm4 0l5-7 5 7" fill="none" stroke="${c}" stroke-width="1.5" stroke-linejoin="round"/>`,
  fountain: (c) => `<path d="M4 15h16v3H4v-3zm4-8c0-2 1.5-3 2-4m4 4c0-2 1.5-3 2-4M12 7V4" fill="none" stroke="${c}" stroke-width="1.5" stroke-linecap="round"/><ellipse cx="12" cy="19" rx="8" ry="1.6" fill="none" stroke="${c}" stroke-width="1.3"/>`,
  dumbbell: (c) => `<path d="M7 9v6M4.5 10.5v3M17 9v6m2.5-1.5v3M7 12h10" stroke="${c}" stroke-width="2.2" stroke-linecap="round" fill="none"/>`,
  bonsai: (c) => `<path d="M6 20h12l-1-4H7l-1 4zm3-4c-2-1-3-3-2-5 2 1 4 1 6 0 2 1 4 1 6 0 1 2 0 4-2 5" fill="none" stroke="${c}" stroke-width="1.4" stroke-linejoin="round"/>`,
  origami: (c) => `<path d="M12 3l9 9-9 9-9-9 9-9zm0 0v18M12 3L6 12m6-9l6 9" fill="none" stroke="${c}" stroke-width="1.4" stroke-linejoin="round"/>`,
  paperPlane: (c) => `<path d="M3 11l18-8-6 18-4-7-8-3z" fill="${c}"/>`,
  pool: (c) => `<rect x="3" y="9" width="18" height="10" rx="2" fill="none" stroke="${c}" stroke-width="1.5"/><path d="M6 13c1.5-1.2 3-1.2 4.5 0s3 1.2 4.5 0 3-1.2 3 0M9 17h6" fill="none" stroke="${c}" stroke-width="1.2"/>`,

  // ── fantasy & creatures ──
  potion: (c) => `<path d="M10 3h4v3l2 4v8a2 2 0 01-2 2h-4a2 2 0 01-2-2v-8l2-4V3z" fill="none" stroke="${c}" stroke-width="1.5"/><rect x="9" y="2" width="6" height="2" rx="1" fill="${c}"/><path d="M8.5 14h7l-1 5h-5l-1-5z" fill="${c}" opacity=".4"/>`,
  dragon: (c) => `<path d="M4 17c1-4 4-7 8-7 1-2 3-3 5-3l-1 2c2-1 4-1 5 0-1 1-2 1-3 1 1 1 1 2 0 3-2 0-4-1-5-2-3 1-5 3-6 6H4z" fill="${c}"/><circle cx="16" cy="8.5" r=".9" fill="${c}"/>`,
  phoenix: (c) => `<path d="M12 3c1 3-1 5-3 6 3 0 5 2 5 5-2-1-3-3-3-5 2 1 4 1 5-1-2-1-3-3-4-5z" fill="${c}"/><path d="M9 20c1-2 2-3 3-3s2 1 3 3" fill="none" stroke="${c}" stroke-width="1.5"/>`,
  fairy: (c) => `<path d="M12 4l1.5 4L18 9l-4.5 1L12 14l-1.5-4L6 9l4.5-1L12 4z" fill="${c}"/><ellipse cx="7" cy="14" rx="3" ry="1.6" fill="${c}" opacity=".5" transform="rotate(-30 7 14)"/><ellipse cx="17" cy="14" rx="3" ry="1.6" fill="${c}" opacity=".5" transform="rotate(30 17 14)"/>`,
  wizard: (c) => `<path d="M8 20L9.5 9 15 12l-1.5 8H8z" fill="${c}"/><ellipse cx="12" cy="8.5" rx="6" ry="1.8" fill="${c}"/><path d="M12 3l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8.8-2z" fill="${c}"/>`,
  genieLamp: (c) => `<path d="M8 4h8v4c0 1-1 2-2 2h-4c-1 0-2-1-2-2V4z" fill="none" stroke="${c}" stroke-width="1.5"/><path d="M6 11h12v3a6 4 0 01-12 0v-3z" fill="${c}"/><circle cx="12" cy="8" r="1" fill="${c}"/>`,
  treasure: (c) => `<rect x="4" y="10" width="16" height="9" rx="1.5" fill="none" stroke="${c}" stroke-width="1.5"/><path d="M4 10c0-4 3.5-6 8-6s8 2 8 6" fill="none" stroke="${c}" stroke-width="1.5"/><rect x="11" y="12" width="2" height="4" fill="${c}"/><circle cx="8" cy="14.5" r="1" fill="${c}"/><circle cx="16" cy="14.5" r="1" fill="${c}"/>`,
  key2: (c) => `<circle cx="8" cy="8" r="4" fill="none" stroke="${c}" stroke-width="1.7"/><path d="M10.8 10.8L20 20m-3-3l2.5-2.5M14 17l2-2" stroke="${c}" stroke-width="1.7" stroke-linecap="round"/>`,
  lock2: (c) => `<rect x="6" y="10" width="12" height="10" rx="2" fill="${c}"/><path d="M9 10V7a3 3 0 016 0v3" fill="none" stroke="${c}" stroke-width="1.8"/><circle cx="12" cy="15" r="1.6" fill="#000" opacity=".3"/>`,
  sword: (c) => `<path d="M5 19L17 7m0 0l2-4 1 1-1 4-2 2m-2-2l-2 2-8 8" fill="none" stroke="${c}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M14 10l2 2" stroke="${c}" stroke-width="2.4"/>`,
  axe: (c) => `<path d="M6 20L14 8" stroke="${c}" stroke-width="2" stroke-linecap="round"/><path d="M13 4c3 0 6 1.5 7 5-2.5 1-5.5.5-7-1 1.5-1.5 2-3.5 0-4z" fill="${c}"/>`,
  bowArrow: (c) => `<path d="M6 4c6 4 6 12 0 16" fill="none" stroke="${c}" stroke-width="1.7"/><path d="M6 4v16M6 12h15m-4-4 4 4-4 4" stroke="${c}" stroke-width="1.4" fill="none" stroke-linecap="round"/>`,
  hourglass: (c) => `<path d="M7 4h10M7 20h10M8 4c0 5 3 6 4 8-1 2-4 3-4 8m8-16c0 5-3 6-4 8 1 2 4 3 4 8" fill="none" stroke="${c}" stroke-width="1.5" stroke-linejoin="round"/>`,
  stopwatch: (c) => `<circle cx="12" cy="13" r="7" fill="none" stroke="${c}" stroke-width="1.6"/><path d="M12 13V9m0 0l-2-1m2 1l2-1M10 3h4M12 3v3" stroke="${c}" stroke-width="1.4" fill="none" stroke-linecap="round"/><circle cx="12" cy="13" r="1" fill="${c}"/>`,
  flag: (c) => `<path d="M6 21V4" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/><path d="M6 5h11l-2.5 3.5L17 12H6" fill="${c}"/>`,
  crown2: (c) => `<path d="M4 18l-1.2-9L8 12l4-7 4 7 5.2-3L20 18H4zm0 1.5h16" fill="none" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/>`,
  gem2: (c) => `<path d="M7 4h10l4 5-9 11L3 9l4-5z" fill="${c}" opacity=".3"/><path d="M7 4h10l4 5-9 11L3 9l4-5zm2 0l3 5 2-5m-5 0l-3 5-2-5M3 9h18M9 9l3 11 3-11" fill="none" stroke="${c}" stroke-width="1.4"/>`,

  // ── symbols & doodles ──
  plus: (c) => `<path d="M12 5v14M5 12h14" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`,
  hash: (c) => `<path d="M9 4L7 20M17 4l-2 16M4 9h17M3 15h17" stroke="${c}" stroke-width="2" stroke-linecap="round"/>`,
  infinity: (c) => `<path d="M7 12c0-3 2.5-5 5-5s5 2 5 5-2.5 5-5 5-5-2-5-5zm0 0c0-3-2.5-5-5-5s-5 2-5 5 2.5 5 5 5 5-2 5-5z" fill="none" stroke="${c}" stroke-width="1.7"/>`,
  arrows4: (c) => `<path d="M12 4v16M4 12h16M12 4l-2.5 2.5M12 4l2.5 2.5M12 20l-2.5-2.5M12 20l2.5-2.5M4 12l2.5-2.5M4 12l2.5 2.5M20 12l-2.5-2.5M20 12l-2.5 2.5" stroke="${c}" stroke-width="1.7" fill="none" stroke-linecap="round"/>`,
  pct: (c) => `<text x="12" y="16" font-size="13" font-family="Arial Black,Arial,sans-serif" font-weight="900" fill="${c}" text-anchor="middle">%</text>`,
  at: (c) => `<text x="12" y="16" font-size="13" font-family="Arial Black,Arial,sans-serif" font-weight="900" fill="${c}" text-anchor="middle">@</text>`,
  amp: (c) => `<text x="12" y="16" font-size="13" font-family="Arial Black,Arial,sans-serif" font-weight="900" fill="${c}" text-anchor="middle">&amp;</text>`,
  dollar: (c) => `<text x="12" y="16" font-size="13" font-family="Arial Black,Arial,sans-serif" font-weight="900" fill="${c}" text-anchor="middle">$</text>`,
  euro: (c) => `<text x="12" y="16" font-size="13" font-family="Arial Black,Arial,sans-serif" font-weight="900" fill="${c}" text-anchor="middle">€</text>`,
  star6: (c) => `<path d="M12 2l2.5 6.5L21 9l-5 4.5 1.5 7L12 17l-5.5 3.5L8 13.5 3 9l6.5-.5L12 2z" fill="${c}"/>`,
  pentagon: (c) => `<path d="M12 3l8 6-3 9H7l-3-9 8-6z" fill="none" stroke="${c}" stroke-width="1.7" stroke-linejoin="round"/>`,
  spiral: (c) => `<path d="M12 12c0-1 .8-1.5 1.5-1.5s1.5.8 1 1.7c-.8 1.5-3 2-4.5.8-2-1.6-1.8-4.8.8-6 3 1.6 4.2 5.4 1.8 7.8-3 3-8.2 1.6-9.8-2C1 8.5 4 3.5 9.5 3c4.5-.4 8.5 3 8.5 7.5" fill="none" stroke="${c}" stroke-width="1.5" stroke-linecap="round"/>`,
  lightning2: (c) => `<path d="M13 2L5 13h5l-1 9 8-11h-5l1-9z" fill="${c}"/>`,
  drop: (c) => `<path d="M12 3c3.5 4.5 6 7.5 6 10.5a6 6 0 01-12 0C6 10.5 8.5 7.5 12 3z" fill="none" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/>`,
  flame: (c) => `<path d="M12 3c1 3-1 4.5-2.5 6C8 10.5 7 12 7 14a5 5 0 0010 0c0-1.5-.5-2.8-1.3-4-.3 1-1 1.8-2 2 .5-2-.5-6-1.7-9z" fill="${c}"/>`,
  magnet: (c) => `<path d="M6 4v7a6 6 0 0012 0V4h-4v7a2 2 0 01-4 0V4H6z" fill="none" stroke="${c}" stroke-width="1.7"/><path d="M6 4h4v5H6zM14 4h4v5h-4z" fill="${c}" opacity=".45"/>`,
  flask: (c) => `<path d="M10 3h4M11 3v6l-5 9a2 2 0 002 3h8a2 2 0 002-3l-5-9V3" fill="none" stroke="${c}" stroke-width="1.5" stroke-linejoin="round"/><path d="M8 15h8l-1.2 2.5H9.2L8 15z" fill="${c}" opacity=".4"/>`,
  beaker: (c) => `<path d="M8 4h8M9 4v5l-3 9a2 2 0 002 3h8a2 2 0 002-3l-3-9V4" fill="none" stroke="${c}" stroke-width="1.5" stroke-linejoin="round"/><path d="M7.5 14h9" stroke="${c}" stroke-width="1.3"/>`,
  testTube: (c) => `<path d="M9 3h6v4l2 12a2 2 0 01-2 2H9a2 2 0 01-2-2l2-12V3z" fill="none" stroke="${c}" stroke-width="1.5"/><path d="M8 14h8l-.8 5H8.8L8 14z" fill="${c}" opacity=".4"/>`,
  prism: (c) => `<path d="M12 4L4 19h16L12 4zm0 0v15M12 4L8 19m4-15l4 15" fill="none" stroke="${c}" stroke-width="1.4" stroke-linejoin="round"/><path d="M2 19h20" stroke="${c}" stroke-width="1.6"/>`,
  mirror: (c) => `<ellipse cx="12" cy="10" rx="6" ry="7" fill="none" stroke="${c}" stroke-width="1.5"/><path d="M12 17v4m-3 2h6" stroke="${c}" stroke-width="1.5" stroke-linecap="round"/>`,
  door: (c) => `<rect x="7" y="3" width="10" height="18" rx="1" fill="none" stroke="${c}" stroke-width="1.5"/><circle cx="14.5" cy="12" r="1" fill="${c}"/><path d="M9 6h4M9 9h4" stroke="${c}" stroke-width="1" opacity=".5"/>`,
  gate: (c) => `<path d="M4 21V9m16 12V9M4 9c0-3 3-5 8-5s8 2 8 5" fill="none" stroke="${c}" stroke-width="1.5"/><path d="M8 21v-8m4 8v-8m4 8v-8" stroke="${c}" stroke-width="1.2"/>`,
  fence: (c) => `<path d="M3 20V9m4 11V9m4 11V9m4 11V9m4 11V9M2 13h20M2 17h20" stroke="${c}" stroke-width="1.4" stroke-linecap="round" fill="none"/>`,
  brick: (c) => `<g fill="none" stroke="${c}" stroke-width="1.2"><rect x="3" y="4" width="8" height="4"/><rect x="13" y="4" width="8" height="4"/><rect x="8" y="9" width="8" height="4"/><rect x="3" y="14" width="8" height="4"/><rect x="13" y="14" width="8" height="4"/></g>`,
  stone: (c) => `<path d="M6 5l6-2 6 2 4 7-3 8-7 3-7-3-3-8 4-7z" fill="none" stroke="${c}" stroke-width="1.5" stroke-linejoin="round"/>`,
  tower: (c) => `<rect x="8" y="6" width="8" height="15" fill="none" stroke="${c}" stroke-width="1.5"/><path d="M8 6l4-3 4 3M10 10h4M10 13h4M10 16h4" stroke="${c}" stroke-width="1.2" fill="none"/><path d="M12 3v3" stroke="${c}" stroke-width="1.3"/>`,
  swing: (c) => `<path d="M4 4h16M6 4v16m12-16v16M4 20h16" fill="none" stroke="${c}" stroke-width="1.4"/><path d="M8 10h8v3H8z" fill="${c}"/>`,
  bonsai2: (c) => `<path d="M5 20h14v-2H5v2zm2-2c0-5 3-8 7-8s7 3 7 8" fill="none" stroke="${c}" stroke-width="1.4"/><path d="M12 10V6m0 0c-2-1-4-1-5 1m5-1c2-1 4-1 5 1" fill="none" stroke="${c}" stroke-width="1.3"/>`,
  crane: (c) => `<path d="M4 16l6-8 4 3 6-7v12H4z" fill="none" stroke="${c}" stroke-width="1.5" stroke-linejoin="round"/><path d="M14 8l4-3m-4 3l-1-4" stroke="${c}" stroke-width="1.2"/>`,
  puppet: (c) => `<circle cx="12" cy="5" r="2.5" fill="${c}"/><path d="M12 8v6m0 0l-4 7m4-7l4 7M12 9l-5 3m5-3l5 3" fill="none" stroke="${c}" stroke-width="1.5" stroke-linecap="round"/>`,
  clown: (c) => `<circle cx="12" cy="12" r="8" fill="none" stroke="${c}" stroke-width="1.5"/><circle cx="9" cy="10" r="1" fill="${c}"/><circle cx="15" cy="10" r="1" fill="${c}"/><circle cx="12" cy="14" r="1.8" fill="${c}"/><path d="M6 6c2-2 4-2 6 0m0 0c2-2 4-2 6 0" fill="none" stroke="${c}" stroke-width="1.3"/>`,
  gift2: (c) => `<rect x="5" y="10" width="14" height="10" rx="1" fill="none" stroke="${c}" stroke-width="1.5"/><path d="M5 14h14M12 10v10M12 10c-3 0-5-1.5-5-3s2-2.5 3-1.5S12 10 12 10zm0 0c3 0 5-1.5 5-3s-2-2.5-3-1.5S12 10 12 10z" fill="none" stroke="${c}" stroke-width="1.4"/>`,
  envelope: (c) => `<rect x="3" y="6" width="18" height="13" rx="1.5" fill="none" stroke="${c}" stroke-width="1.5"/><path d="M3.5 7l8.5 6 8.5-6" fill="none" stroke="${c}" stroke-width="1.4" stroke-linejoin="round"/>`,
  package2: (c) => `<rect x="4" y="7" width="16" height="13" rx="1" fill="none" stroke="${c}" stroke-width="1.5"/><path d="M4 11h16M12 7v13M12 7l-5 4m5-4l5 4" stroke="${c}" stroke-width="1.3" fill="none"/>`,
  basket: (c) => `<path d="M4 10h16l-1.5 10h-13L4 10z" fill="none" stroke="${c}" stroke-width="1.5"/><path d="M4 10c0-4 3.5-6 8-6s8 2 8 6" fill="none" stroke="${c}" stroke-width="1.5"/><path d="M8 14h8M9 17h6" stroke="${c}" stroke-width="1.1"/>`,
  pot: (c) => `<path d="M6 10h12v6a5 5 0 01-5 5h-2a5 5 0 01-5-5v-6z" fill="none" stroke="${c}" stroke-width="1.5"/><path d="M4 10c0-2 1.5-3 2.5-3M20 10c0-2-1.5-3-2.5-3" fill="none" stroke="${c}" stroke-width="1.4"/>`,
  mug: (c) => `<path d="M5 5h11v11a2 2 0 01-2 2H7a2 2 0 01-2-2V5z" fill="none" stroke="${c}" stroke-width="1.5"/><path d="M16 8h2a2.5 2.5 0 010 5h-2" fill="none" stroke="${c}" stroke-width="1.5"/><path d="M8 3v3m3-3v3" stroke="${c}" stroke-width="1.3" stroke-linecap="round"/>`,
  bottle: (c) => `<path d="M10 3h4v4l1.5 3V19a2 2 0 01-2 2h-3a2 2 0 01-2-2v-9L10 7V3z" fill="none" stroke="${c}" stroke-width="1.5" stroke-linejoin="round"/><path d="M8.5 14h7" stroke="${c}" stroke-width="1.2"/>`,
  remote: (c) => `<rect x="7" y="3" width="10" height="18" rx="3" fill="none" stroke="${c}" stroke-width="1.5"/><circle cx="12" cy="7" r="1.2" fill="${c}"/><rect x="10" y="11" width="4" height="1.6" rx=".8" fill="${c}"/><rect x="10" y="14" width="4" height="1.6" rx=".8" fill="${c}"/>`,
  stylus: (c) => `<path d="M14 4L20 10 10 20l-4-1 1-4L14 4z" fill="none" stroke="${c}" stroke-width="1.5" stroke-linejoin="round"/><path d="M14 4l2-2 4 4-2 2" fill="${c}"/>`,
  eraser: (c) => `<rect x="5" y="9" width="14" height="8" rx="1.5" transform="rotate(-15 12 13)" fill="none" stroke="${c}" stroke-width="1.5"/><path d="M5 9l4-4h6l-4 4" fill="${c}" opacity=".4"/>`,
  paperclip: (c) => `<path d="M15 7l-5.5 5.5a3 3 0 004.2 4.2L19 11a4.5 4.5 0 00-6.4-6.4L7.6 9.6a6 6 0 008.5 8.5L19 14" fill="none" stroke="${c}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>`,
  pencil2: (c) => `<path d="M4 20l1-4L14.5 6.5a2 2 0 012.8 0l.7.7a2 2 0 010 2.8L8.5 19.5l-4.5.5zm9-11.5l2 2" fill="none" stroke="${c}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,
  bulb: (c) => `<path d="M12 3a6 6 0 00-3.5 10.9c.8.6 1.5 1.4 1.5 2.6h4c0-1.2.7-2 1.5-2.6A6 6 0 0012 3z" fill="none" stroke="${c}" stroke-width="1.5"/><path d="M10 19h4M10.5 21h3" stroke="${c}" stroke-width="1.4" stroke-linecap="round"/><path d="M9.5 6.5l5 4M14.5 6.5l-5 4" stroke="${c}" stroke-width="1" opacity=".5"/>`,
  target2: (c) => `<circle cx="12" cy="12" r="9" fill="none" stroke="${c}" stroke-width="1.5"/><circle cx="12" cy="12" r="5.5" fill="none" stroke="${c}" stroke-width="1.5"/><circle cx="12" cy="12" r="2" fill="${c}"/>`,
  maze2: (c) => `<path d="M5 5h14v4h-4v4h4v4H9v-4H5V5z" fill="none" stroke="${c}" stroke-width="1.5" stroke-linejoin="round"/>`,
  link: (c) => `<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1.2 1.2M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1.2-1.2" fill="none" stroke="${c}" stroke-width="1.7" stroke-linecap="round"/>`,
  unlink: (c) => `<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1.2 1.2M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1.2-1.2" fill="none" stroke="${c}" stroke-width="1.7" stroke-linecap="round"/><path d="M4 4l16 16" stroke="${c}" stroke-width="1.7" stroke-linecap="round"/>`,
  search: (c) => `<circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="${c}" stroke-width="1.8"/><path d="M15.5 15.5L21 21" stroke="${c}" stroke-width="2.4" stroke-linecap="round"/>`,
  refresh: (c) => `<path d="M20 12a8 8 0 11-2.3-5.6M20 4v4h-4" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`,
  shuffle: (c) => `<path d="M4 7h4l8 10h4m0 0l-2-2m2 2l-2 2M4 17h4l2-2.5m4-3L16 7h4m0 0l-2-2m2 2l-2 2" fill="none" stroke="${c}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`,
  settings: (c) => `<circle cx="12" cy="12" r="3" fill="none" stroke="${c}" stroke-width="1.6"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M4.9 4.9l2.1 2.1m10 10l2.1 2.1m0-14.2l-2.1 2.1m-10 10l-2.1 2.1" stroke="${c}" stroke-width="1.6" stroke-linecap="round"/>`,
  user: (c) => `<circle cx="12" cy="8" r="4" fill="none" stroke="${c}" stroke-width="1.6"/><path d="M4 21c0-4 3.5-6.5 8-6.5s8 2.5 8 6.5" fill="none" stroke="${c}" stroke-width="1.6" stroke-linecap="round"/>`,
  users: (c) => `<circle cx="9" cy="8" r="3.2" fill="none" stroke="${c}" stroke-width="1.5"/><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5" fill="none" stroke="${c}" stroke-width="1.5" stroke-linecap="round"/><circle cx="16.5" cy="9" r="2.5" fill="none" stroke="${c}" stroke-width="1.4"/><path d="M16 14.8c2.8.3 5 2.2 5 5.2" fill="none" stroke="${c}" stroke-width="1.4" stroke-linecap="round"/>`,
  trophy2: (c) => `<path d="M7 4h10v4a5 5 0 01-10 0V4z" fill="none" stroke="${c}" stroke-width="1.6"/><path d="M7 6H4a3 3 0 003 4M17 6h3a3 3 0 01-3 4M12 13v4m-4 3h8m-6-3h4" fill="none" stroke="${c}" stroke-width="1.5" stroke-linecap="round"/>`,
  medal2: (c) => `<circle cx="12" cy="14" r="5" fill="${c}"/><path d="M9 9L7 3h4l1 4 1-4h4l-2 6" fill="none" stroke="${c}" stroke-width="1.4" stroke-linejoin="round"/><path d="M10.5 13.5l1 1 2-2" fill="none" stroke="#000" stroke-width="1.2" opacity=".4"/>`,
  star4: (c) => `<path d="M12 4l1.8 5.2L19 11l-5.2 1.8L12 18l-1.8-5.2L5 11l5.2-1.8L12 4z" fill="${c}"/>`,
  moon2: (c) => `<path d="M20 13.5A8.5 8.5 0 0110.5 4 8.5 8.5 0 1020 13.5z" fill="none" stroke="${c}" stroke-width="1.7"/>`,
  cloud2: (c) => `<path d="M7 18a4 4 0 01-.6-7.95A5.5 5.5 0 0117 8.5 4.5 4.5 0 0117.5 18H7z" fill="none" stroke="${c}" stroke-width="1.6"/>`,
  snow2: (c) => `<g fill="${c}"><circle cx="12" cy="5" r="1.5"/><circle cx="12" cy="19" r="1.5"/><circle cx="5" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/><circle cx="7" cy="7" r="1.5"/><circle cx="17" cy="7" r="1.5"/><circle cx="7" cy="17" r="1.5"/><circle cx="17" cy="17" r="1.5"/></g>`,
  fire2: (c) => `<path d="M12 3c1 3-1 4.5-2.5 6C8 10.5 7 12 7 14a5 5 0 0010 0c0-1.5-.5-2.8-1.3-4-.3 1-1 1.8-2 2 .5-2-.5-6-1.7-9z" fill="none" stroke="${c}" stroke-width="1.6"/>`,
  zap: (c) => `<path d="M13 2L5 13h5l-1 9 8-11h-5l1-9z" fill="${c}"/>`,
};

// ── theme configs ────────────────────────────────────────────────────────────
// motif entries: [name, weight, extra?] — weight = relative frequency
const THEMES = [
  { id: 'light',     bg: '#f8f6f0', p: '#4a6585', a: '#e8e4da', light: true,  motifs: [['numtile',5,'3'],['numtile',5,'7'],['puzzle',3],['star',2],['check',1]] },
  { id: 'dark',      bg: '#1a1f2e', p: '#8fa8d8', a: '#2a3045', light: false, motifs: [['star',4],['die',3],['moon',2],['gamepad',2],['sparkle',2]] },
  { id: 'ocean',     bg: '#eef7fb', p: '#2e8a91', a: '#cce9f0', light: true,  motifs: [['wave',5],['bubble',4],['fish',3],['shell',2],['star',1]] },
  { id: 'forest',    bg: '#f2f8f2', p: '#2e6b40', a: '#cce5cc', light: true,  motifs: [['tree',4],['puzzle',3],['maze',2],['butterfly',2],['check',1]] },
  { id: 'sunset',    bg: '#fdf6f0', p: '#b84e20', a: '#f0d8c4', light: true,  motifs: [['sun',3],['trophy',4],['star',4],['gamepad',2]] },
  { id: 'rose',      bg: '#fdf5f7', p: '#a3254e', a: '#f0d0da', light: true,  motifs: [['puzzle',5],['gem',2],['star',3],['butterfly',1]] },
  { id: 'emerald',   bg: '#f0fdf4', p: '#059669', a: '#d1fae5', light: true,  motifs: [['gem',5],['hex',3],['sparkle',3],['star',2]] },
  { id: 'slate',     bg: '#f8fafc', p: '#475569', a: '#e2e8f0', light: true,  motifs: [['hex',4],['numtile',3,'1'],['star',2],['die',2]] },
  { id: 'lavender',  bg: '#f5f0ff', p: '#7c3aed', a: '#ede9fe', light: true,  motifs: [['sparkle',5],['star',4],['moon',2],['gem',2]] },
  { id: 'amber',     bg: '#fffbeb', p: '#d97706', a: '#fef3c7', light: true,  motifs: [['coin',5],['star',4],['bolt',3],['trophy',2]] },
  { id: 'teal',      bg: '#f0fdfa', p: '#0d9488', a: '#ccfbf1', light: true,  motifs: [['wave',5],['bubble',4],['fish',3],['sparkle',1]] },
  { id: 'crimson',   bg: '#fff5f5', p: '#dc2626', a: '#fee2e2', light: true,  motifs: [['target',5],['gem',3],['bolt',3],['star',2]] },
  { id: 'coral',     bg: '#fff7f5', p: '#e05a4e', a: '#ffd5d0', light: true,  motifs: [['fish',5],['wave',4],['shell',3],['star',1]] },
  { id: 'arctic',    bg: '#f0f8ff', p: '#2563eb', a: '#dbeafe', light: true,  motifs: [['snowflake',5],['crystal',4],['star',3],['gem',1]] },
  { id: 'mocha',     bg: '#faf8f5', p: '#78503a', a: '#e8ddd5', light: true,  motifs: [['die',5],['card',4],['coin',3],['star',1]] },
  { id: 'nordic',    bg: '#f0f4fa', p: '#2248a0', a: '#d0ddf5', light: true,  motifs: [['aurora',4],['pine',3],['snowflake',3],['star',2]] },
  { id: 'midnight',  bg: '#0f0b1a', p: '#a78bfa', a: '#2a1f40', light: false, motifs: [['moon',3],['star',5],['zzz',3],['sparkle',2]] },
  { id: 'neon',      bg: '#0a0e10', p: '#39ff88', a: '#0a2e1a', light: false, motifs: [['bolt',4],['hex',4],['gamepad',3],['star',2],['numtile',1,'7']] },
  { id: 'cyberpunk', bg: '#0e0815', p: '#ff4fa0', a: '#2a0830', light: false, motifs: [['circuit',5],['star',3],['bolt',2],['hex',2]] },
  { id: 'deepsea',   bg: '#060f1a', p: '#4dd8e6', a: '#082030', light: false, motifs: [['jelly',4],['bubble',5],['fish',3],['star',1]] },
  { id: 'obsidian',  bg: '#0f0c08', p: '#e6c25a', a: '#251e10', light: false, motifs: [['coin',5],['gem',4],['crown',3],['star',2]] },
  { id: 'mint',      bg: '#f0fdf8', p: '#1a7a5e', a: '#ccfaee', light: true,  motifs: [['puzzle',4],['check',4],['hex',2],['star',1]] },
  { id: 'peach',     bg: '#fff7f0', p: '#d4620a', a: '#ffdcc2', light: true,  motifs: [['sun',3],['star',5],['puzzle',2],['butterfly',1]] },
  { id: 'wine',      bg: '#fdf0f8', p: '#8b1a54', a: '#f5d0e8', light: true,  motifs: [['card',5],['gem',3],['star',3],['coin',1]] },
  { id: 'superman',  bg: '#e8f4ff', p: '#1a3a8f', a: '#bbdefb', light: true,  motifs: [['shield',5],['letterS',4],['star',4],['bolt',2]] },
  { id: 'spiderman', bg: '#fff0f0', p: '#b71c1c', a: '#ffcdd2', light: true,  motifs: [['web',5],['star',2],['bolt',1]] },
  { id: 'batman',    bg: '#111108', p: '#f9ca24', a: '#2a2808', light: false, motifs: [['bat',5],['crown',2],['star',2],['moon',1]] },
  { id: 'dora',      bg: '#fdf0ff', p: '#9b27af', a: '#f3d0ff', light: true,  motifs: [['star',5],['pin',4],['butterfly',3],['puzzle',1]] },
];

// Shared game-doodle pool mixed into every theme — puzzle & game iconography.
const COMMON_MOTIFS = [
  'puzzle', 'die', 'trophy', 'gamepad', 'card', 'gem', 'star', 'sparkle', 'coin',
  'target', 'pawn', 'rook', 'knight', 'bishop', 'queen', 'king', 'domino',
  'mahjong', 'spade', 'club', 'diamondSuit', 'heart', 'eightBall', 'soccer',
  'basketball', 'tennis', 'bowling', 'joystick', 'dpad', 'keyboard', 'cursor',
  'balloon', 'kite', 'medal', 'wand', 'topHat', 'musicNote', 'headphones',
  'camera', 'palette', 'pencil', 'book', 'scroll', 'gradCap', 'calculator',
  'globe', 'compass', 'magnifier', 'pushpin', 'ticket', 'badge', 'fingerprint',
  'cpu', 'monitor', 'vinyl', 'gameCart', 'satellite', 'comet', 'portal', 'atom',
  'gear', 'battery', 'robot', 'alien', 'potion', 'key2', 'lock2', 'sword',
  'axe', 'bowArrow', 'hourglass', 'stopwatch', 'flag', 'crown2', 'plus', 'hash',
  'infinity', 'arrows4', 'pct', 'star6', 'pentagon', 'spiral', 'drop', 'flame',
  'magnet', 'flask', 'prism', 'maze2', 'link', 'search', 'refresh', 'shuffle',
  'settings', 'user', 'trophy2', 'star4', 'bulb', 'treasure', 'rainbow',
];

// weighted motif picker — theme signature motifs + shared game doodles
function motifPool(theme) {
  const pool = [];
  for (const [name, w, extra] of theme.motifs) {
    for (let i = 0; i < w; i++) pool.push([name, extra]);
  }
  for (const name of COMMON_MOTIFS) pool.push([name, undefined]);
  return pool;
}

function mix(hexA, hexB, t) {
  const a = parseInt(hexA.slice(1), 16), b = parseInt(hexB.slice(1), 16);
  const r = Math.round(((a >> 16) & 255) * (1 - t) + ((b >> 16) & 255) * t);
  const g = Math.round(((a >> 8) & 255) * (1 - t) + ((b >> 8) & 255) * t);
  const bl = Math.round((a & 255) * (1 - t) + (b & 255) * t);
  return `#${((r << 16) | (g << 8) | bl).toString(16).padStart(6, '0')}`;
}
const shade = (hex, amt) => mix(hex, amt >= 0 ? '#ffffff' : '#000000', Math.abs(amt) / 255);

function buildSvg(theme) {
  const rnd = mulberry32(theme.id.split('').reduce((s, ch) => s + ch.charCodeAt(0), 0));
  const pool = motifPool(theme);

  // Opposite-luminance background: light themes get a deep tinted dark,
  // dark themes get a soft tinted light — so theme-coloured cards pop.
  const bgBase = theme.light ? mix(theme.p, '#0d1017', 0.9) : mix(theme.a, '#eef1f6', 0.92);
  const bg2 = theme.light ? mix(theme.p, '#0d1017', 0.82) : mix(theme.p, '#eef1f6', 0.85);
  const accTint = theme.light ? mix(theme.p, '#8fa3c8', 0.5) : mix(theme.a, theme.p, 0.4);
  // Motif colours: lightened primaries on dark bg, saturated primaries on light bg
  const motifCol = theme.light ? theme.p : shade(theme.p, 120);
  const motifCol2 = theme.light ? theme.a : shade(theme.a, 80);

  let parts = [];
  parts.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`);
  parts.push(`<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${bgBase}"/><stop offset="1" stop-color="${bg2}"/></linearGradient>`);
  parts.push(`<radialGradient id="glow" cx="0.5" cy="0.42" r="0.75"><stop offset="0" stop-color="${accTint}" stop-opacity="0.30"/><stop offset="1" stop-color="${accTint}" stop-opacity="0"/></radialGradient></defs>`);
  parts.push(`<rect width="${W}" height="${H}" fill="url(#bg)"/>`);
  parts.push(`<rect width="${W}" height="${H}" fill="url(#glow)"/>`);

  // faint dot texture
  parts.push(`<pattern id="dots" width="56" height="56" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="1.6" fill="${motifCol}" opacity="0.08"/></pattern>`);
  parts.push(`<rect width="${W}" height="${H}" fill="url(#dots)"/>`);

  // scattered motifs
  const count = theme.light ? 90 : 80;
  for (let i = 0; i < count; i++) {
    const [name, extra] = pick(rnd, pool);
    const x = 40 + rnd() * (W - 80);
    const y = 40 + rnd() * (H - 80);
    const size = 34 + rnd() * 90;
    const rot = Math.floor(rnd() * 360);
    const op = theme.light ? 0.10 + rnd() * 0.12 : 0.10 + rnd() * 0.14;
    const col = rnd() < 0.72 ? motifCol : motifCol2;
    const inner = name === 'aurora'
      ? M.aurora(motifCol, motifCol2)
      : name === 'numtile' ? M.numtile(col, extra ?? String(1 + Math.floor(rnd() * 9)))
      : M[name](col);
    parts.push(`<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) rotate(${rot}) scale(${(size / 24).toFixed(2)})" opacity="${op.toFixed(2)}">${inner}</g>`);
  }

  // a few larger watermark motifs near center
  for (let i = 0; i < 3; i++) {
    const [name, extra] = pick(rnd, pool);
    const x = W / 2 + (rnd() - 0.5) * W * 0.45;
    const y = H / 2 + (rnd() - 0.5) * H * 0.45;
    const size = 150 + rnd() * 130;
    const col = motifCol;
    const inner = name === 'numtile' ? M.numtile(col, extra ?? '5') : name === 'aurora' ? M.aurora(col, motifCol2) : M[name](col);
    parts.push(`<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) scale(${(size / 24).toFixed(2)})" opacity="${(theme.light ? 0.07 : 0.09).toFixed(2)}">${inner}</g>`);
  }

  parts.push('</svg>');
  return parts.join('');
}

(async () => {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  for (const t of THEMES) {
    const svg = buildSvg(t);
    const out = path.join(OUT_DIR, `${t.id}.webp`);
    await sharp(Buffer.from(svg), { density: 96 }).webp({ quality: 82 }).toFile(out);
    const meta = await sharp(out).metadata();
    console.log(`${t.id}.webp  ${meta.width}x${meta.height}  ${(fs.statSync(out).size / 1024).toFixed(0)}KB`);
  }
  console.log('done');
})().catch((e) => { console.error(e); process.exit(1); });
