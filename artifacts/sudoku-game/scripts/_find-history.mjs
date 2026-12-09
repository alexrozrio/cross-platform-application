import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";

const base = "C:/Users/Alex Rozario/AppData/Roaming";
const apps = ["devin", "Windsurf", "Cursor", "Code"];
const hits = [];
for (const app of apps) {
  const hist = join(base, app, "User", "History");
  if (!existsSync(hist)) continue;
  for (const dir of readdirSync(hist)) {
    const ej = join(hist, dir, "entries.json");
    if (!existsSync(ej)) continue;
    try {
      const meta = JSON.parse(readFileSync(ej, "utf8"));
      if (meta.resource && meta.resource.includes("portal.tsx")) {
        for (const e of meta.entries ?? []) {
          const p = join(hist, dir, e.id);
          if (existsSync(p)) {
            hits.push({ app, dir, id: e.id, ts: e.timestamp, size: statSync(p).size, mtime: statSync(p).mtimeMs, path: p });
          }
        }
      }
    } catch {}
  }
}
hits.sort((a, b) => b.mtime - a.mtime);
for (const h of hits.slice(0, 30)) {
  console.log(new Date(h.mtime).toISOString(), h.app, h.dir, h.id, h.size, "bytes");
}
