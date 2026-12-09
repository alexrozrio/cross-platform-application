const fs = require("fs");
let s = fs.readFileSync("schema/traffic-jam-games.ts", "utf8");
s = s.replace(/TrafficJam/g, "AnimalEscape")
     .replace(/traffic_jam/g, "animal_escape")
     .replace(/traffic-jam/g, "animal-escape")
     .replace(/traffic jam/g, "animal escape")
     .replace(/\bcars\b/g, "animals");
fs.writeFileSync("schema/animal-escape-games.ts", s);
// index export
let idx = fs.readFileSync("schema/index.ts", "utf8");
if (!idx.includes("animal-escape-games")) {
  idx = idx.replace('export * from "./traffic-jam-games";', 'export * from "./traffic-jam-games";\nexport * from "./animal-escape-games";');
  fs.writeFileSync("schema/index.ts", idx);
}
console.log("done");
