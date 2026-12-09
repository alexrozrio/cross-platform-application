import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const DIR = new URL("../src/pages/", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");

const UNUSED = {
  "animal-escape": ["ArrowLeft", "Volume2", "VolumeX", "FavoriteButton"],
  "aptitude": ["ArrowLeft", "Volume2", "VolumeX", "FavoriteButton"],
  "box-push": ["Volume2", "VolumeX", "FavoriteButton"],
  "color-loops": ["ArrowLeft", "Volume2", "VolumeX", "FavoriteButton"],
  "game-2048": ["Volume2", "VolumeX", "FavoriteButton"],
  "jumble": ["Volume2", "VolumeX", "FavoriteButton"],
  "light-connect": ["ArrowLeft", "Volume2", "VolumeX", "FavoriteButton"],
  "liquid-tube": ["ArrowLeft", "Volume2", "VolumeX", "FavoriteButton"],
  "mahjong": ["ArrowLeft", "Volume2", "VolumeX"],
  "maths-operator": ["ArrowLeft", "Volume2", "VolumeX", "FavoriteButton"],
  "minesweeper": ["ArrowLeft", "Volume2", "VolumeX", "FavoriteButton"],
  "odd-images": ["ArrowLeft", "Volume2", "VolumeX"],
  "pipe-connect": ["ArrowLeft", "Volume2", "VolumeX", "FavoriteButton"],
  "ring-sort": ["ArrowLeft", "Volume2", "VolumeX", "FavoriteButton"],
  "slide-puzzle": ["ArrowLeft", "Volume2", "VolumeX", "FavoriteButton"],
  "snake": ["Volume2", "VolumeX", "FavoriteButton"],
  "traffic-jam": ["ArrowLeft", "Volume2", "VolumeX", "FavoriteButton"],
  "word-search": ["ArrowLeft", "Volume2", "VolumeX", "FavoriteButton"],
  "jigsaw": ["Button"],
  "bolt-sort": ["ArrowLeft", "Volume2", "VolumeX", "FavoriteButton"],
};

for (const [f, ids] of Object.entries(UNUSED)) {
  const path = join(DIR, f + ".tsx");
  let src = readFileSync(path, "utf8");
  const remove = new Set(ids);

  src = src.replace(/import\s*(?:type\s*)?\{([^}]*)\}\s*from\s*(["'])([^"']+)\2;?/g,
    (m, names, q, mod) => {
      const parts = names.split(",").map((s) => s.trim()).filter(Boolean);
      const kept = parts.filter((t) => !remove.has(t.replace(/^type\s+/, "")));
      if (kept.length === parts.length) return m;
      if (!kept.length) return "";
      return `import { ${kept.join(", ")} } from ${q}${mod}${q};`;
    });

  // collapse any doubled blank lines left behind and tidy "  ;" leftovers
  src = src.replace(/\n{3,}/g, "\n\n").replace(/^;\s*$/gm, "");
  writeFileSync(path, src);
  console.log("cleaned", f);
}
