const fs = require("fs");
let s = fs.readFileSync("traffic-jam-stats.ts", "utf8");
s = s.replace(/TrafficJam/g, "AnimalEscape")
     .replace(/traffic-jam/g, "animal-escape")
     .replace(/traffic_jam/g, "animal_escape")
     .replace(/TRAFFIC_JAM/g, "ANIMAL_ESCAPE")
     .replace(/\bcars\b/g, "animals")
     .replace(/Traffic Jam/g, "Animal Escape");
fs.writeFileSync("animal-escape-stats.ts", s);
console.log("written");
