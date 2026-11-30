import re

path = "src/pages/leaderboard.tsx"
src = open(path, encoding="utf-8").read()

# dot-access variants: GAME_ICONS.xxx  ->  GameCover
pat = re.compile(
    r'\{\(\(\) => \{ const Icon = GAME_ICONS\.([A-Za-z0-9_-]+); return <Icon className="h-5 w-5 ([^"]+)" />; \}\)\(\)\}'
)
def repl(m):
    return '<GameCover game="%s" className="h-7 w-7 rounded-lg object-cover ring-1 ring-black/5 dark:ring-white/10" />' % m.group(1)
src, n = pat.subn(repl, src)
print("dot cardtitle:", n)

# quiz cardtitle with template-literal className
pat2 = re.compile(
    r'\{\(\(\) => \{ const Icon = GAME_ICONS\[quizGameId\(subjectId\)\]; return <Icon className=\{`[^`]+`\} />; \}\)\(\)\}'
)
src, n2 = pat2.subn('<GameCover game={quizGameId(subjectId)} className="h-7 w-7 rounded-lg object-cover ring-1 ring-black/5 dark:ring-white/10" />', src)
print("quiz cardtitle:", n2)

if "components/game-cover" not in src:
    lines = src.split("\n")
    idx = max(i for i, l in enumerate(lines[:80]) if l.startswith("import ") or l.startswith("} from"))
    lines.insert(idx + 1, 'import { GameCover } from "@/components/game-cover";')
    src = "\n".join(lines)

open(path, "w", encoding="utf-8").write(src)
print("GameCover count:", src.count("GameCover"))
