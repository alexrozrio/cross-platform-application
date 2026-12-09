import fs from "node:fs";
import path from "node:path";

const dir = path.resolve(import.meta.dirname, "../src/pages");
const files = fs.readdirSync(dir).filter(
  (f) => f.endsWith("-challenge.tsx") && !["daily-challenge.tsx", "memory-challenge.tsx", "jigsaw-challenge.tsx", "quiz-challenge.tsx"].includes(f),
);

for (const file of files) {
  const fp = path.join(dir, file);
  let src = fs.readFileSync(fp, "utf8");
  const orig = src;
  if (!src.includes("ChallengeDateNav")) {
    src = src.replace(
      'import { Skeleton } from "@/components/ui/skeleton";',
      'import { Skeleton } from "@/components/ui/skeleton";\nimport { ChallengeDateNav } from "@/components/challenge-date-nav";',
    );
    src = src.replace(
      '</button>}</div>',
      '</button>}<ChallengeDateNav value={challengeDate} onChange={setChallengeDate} /></div>',
    );
  }
  if (src !== orig) fs.writeFileSync(fp, src);
  console.log(file, src.includes("ChallengeDateNav") ? "ok" : "FAIL");
}
