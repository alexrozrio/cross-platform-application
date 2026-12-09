// One-off: replace per-game header banners with <GamePageHeader />.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const DIR = new URL("../src/pages/", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");

const FILES = [
  "animal-escape.tsx", "color-loops.tsx", "liquid-tube.tsx",
  "ring-sort.tsx", "traffic-jam.tsx", "word-search.tsx",
];

const STRUCT = new Set([
  "relative", "isolate", "mb-3", "sm:mb-4", "flex", "items-center",
  "justify-between", "gap-3", "overflow-hidden", "rounded-2xl", "border-2",
  "px-3", "py-2", "shadow-lg", "sm:px-4", "sm:py-3",
]);

for (const file of FILES) {
  const path = join(DIR, file);
  let src = readFileSync(path, "utf8");

  const bannerRe = /<div className="([^"]*relative isolate[^"]*justify-between[^"]*)">/;
  const m = src.match(bannerRe);
  if (!m) { console.log(`SKIP ${file}: no banner`); continue; }
  const start = m.index;

  const soundIdx = src.indexOf('aria-label={sounds.enabled ? "Mute sounds"', start);
  if (soundIdx === -1) { console.log(`SKIP ${file}: no sound btn`); continue; }
  const btnEnd = src.indexOf("</Button>", soundIdx);
  const divEnd = src.indexOf("</div>", btnEnd);
  if (btnEnd === -1 || divEnd === -1) { console.log(`SKIP ${file}: bad end`); continue; }
  const end = divEnd + "</div>".length;

  const banner = src.slice(start, end);

  const cls = banner.match(/className="([^"]+)"/)?.[1] ?? "";
  const colorCls = cls.split(/\s+/).filter((t) => !STRUCT.has(t)).join(" ");

  const onClick = banner.match(/<Button variant="ghost" size="sm"[^>]*onClick=\{([^}]+)\}/)?.[1]?.trim();
  const backLabel = banner.match(/(?:\/>|<\/span>)\s*(?:\{([^}]+)\}|([A-Za-z]+))\s*<\/Button>/)?.slice(1).find(Boolean)?.trim();
  const h1 = banner.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1]?.trim();
  const p = banner.match(/<p className="hidden text-xs[^>]*>([\s\S]*?)<\/p>/)?.[1]?.trim();
  const gid = banner.match(/FavoriteButton gameId=\{?["']([^"'}]+)["']\}?/)?.[1];

  if (!onClick || !backLabel || h1 === undefined || !gid) {
    console.log(`SKIP ${file}: extract fail`, { onClick, backLabel, h1, gid });
    continue;
  }

  const replacement =
    `<GamePageHeader\n` +
    `      title={${h1}}\n` +
    (p ? `      subtitle={${p}}\n` : "") +
    `      backLabel={${backLabel}}\n` +
    `      onBack={() => (${onClick})}\n` +
    `      gameId={"${gid}"}\n` +
    `      className="${colorCls}"\n` +
    `    />`;

  src = src.slice(0, start) + replacement + src.slice(end);

  // add import after the mobile-content-disclosure or favorite-button import
  if (!src.includes("game-page-header")) {
    if (src.includes('from "@/components/favorite-button"')) {
      src = src.replace(/(import \{ FavoriteButton \} from "@\/components\/favorite-button";)/,
        `$1\nimport { GamePageHeader } from "@/components/game-page-header";`);
    } else if (src.includes("from '@/components/favorite-button'")) {
      src = src.replace(/(import \{ FavoriteButton \} from '@\/components\/favorite-button';)/,
        `$1\nimport { GamePageHeader } from '@/components/game-page-header';`);
    } else {
      console.log(`WARN ${file}: no FavoriteButton import to anchor`);
    }
  }

  writeFileSync(path, src);
  console.log(`OK ${file}  title=${h1.slice(0, 40)}  gid=${gid}`);
}
