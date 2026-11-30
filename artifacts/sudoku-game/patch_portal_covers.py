import re, sys

path = "src/pages/portal.tsx"
src = open(path, encoding="utf-8").read()
orig = src

COVER = '<GameCover game="{gid}" className="{cls}" />'

# ---------- 1. Daily challenge rows ----------
# Map challenge path -> game id
path_to_game = {
    "/daily-challenge": "sudoku",
    "/memory-challenge/": "memory",
    "/jigsaw-challenge": "jigsaw",
    "/word-search-challenge": "word-search",
    "/minesweeper-challenge": "minesweeper",
    "/slide-puzzle-challenge": "slide-puzzle",
    "/game-2048-challenge": "game-2048",
    "/jumble-challenge": "jumble",
    "/snake-challenge": "snake",
    "/odd-images-challenge": "odd-images",
    "/memory-order-challenge": "memory-order",
    "/mahjong-challenge": "mahjong",
    "/rubiks?daily=1": "rubiks",
}

# For each challenge button, replace the first icon-ish element after the
# setLocation with a GameCover thumbnail.
count_daily = 0
for route, gid in path_to_game.items():
    needle = f'setLocation("{route}")'
    start = 0
    while True:
        i = src.find(needle, start)
        if i == -1:
            break
        # search window: from i to next '</button>' or +1200 chars
        end = src.find("</button>", i)
        window_end = end if end != -1 else i + 1500
        window = src[i:window_end]
        # candidate icon patterns inside window
        patterns = [
            r'<span className="shrink-0 text-(?:lg|2xl) leading-none">[^<]*</span>',
            r'<[A-Z][A-Za-z0-9]* className="h-[56] w-[56] shrink-0 text-[a-z]+-[0-9]+" />',
            r'<[A-Z][A-Za-z0-9]* className="h-[56] w-[56] shrink-0[^"]*" />\s*\n',
        ]
        replaced = False
        for pat in patterns:
            m = re.search(pat, window)
            if m:
                cover = COVER.format(gid=gid, cls="h-9 w-9 shrink-0 rounded-lg object-cover")
                src = src[:i] + window[:m.start()] + cover + window[m.end():] + src[window_end:]
                count_daily += 1
                replaced = True
                break
        if not replaced:
            print(f"WARN: no icon found for {route} near index {i}")
        start = i + len(needle)

# Quiz daily rows: {subject.emoji} spans inside quiz-challenge buttons
quiz_daily_pat = re.compile(
    r'(<button key=\{id\} onClick=\{\(\) => setLocation\(`/quiz-challenge/\$\{id\}`\)\}[^>]*>\s*)'
    r'<span className="shrink-0 text-(?:lg|2xl) leading-none">\{subject\.emoji\}</span>'
)
def quiz_daily_repl(m):
    return m.group(1) + '<GameCover game={quizGameId(id)} className="h-9 w-9 shrink-0 rounded-lg object-cover" />'
src, n = quiz_daily_pat.subn(quiz_daily_repl, src)
count_daily += n
print(f"daily rows replaced: {count_daily} (+{n} quiz)")

# ---------- 2. Box-view game chips ----------
# Identify game by scanning forward for the game display name.
names = [
    ("Sudoku", "sudoku"),
    ("Memory Match", "memory"),
    ("Jigsaw Puzzle", "jigsaw"),
    ("Word Search", "word-search"),
    ("Minesweeper", "minesweeper"),
    ("Slide Puzzle", "slide-puzzle"),
    (">2048<", "game-2048"),
    ("Jumble Words", "jumble"),
    ("Snake", "snake"),
    ("Odd Images", "odd-images"),
    ("Memory Order", "memory-order"),
    ("Mahjong Solitaire", "mahjong"),
    ("Rubik&#x27;s Cube", "rubiks"),
    ("Rubik's Cube", "rubiks"),
    ("{subject.shortName} Quiz", "QUIZ"),
]

# chip patterns: h-10 (mobile) and h-14 (desktop), icon inside
def find_game(after_text):
    best = None
    bestpos = len(after_text) + 1
    for marker, gid in names:
        p = after_text.find(marker)
        if p != -1 and p < bestpos:
            bestpos = p
            best = gid
    return best

# Generic chip: div/span with h-10|h-14 w-10|h-14 containing a Lucide icon or emoji
chip_pat = re.compile(
    r'<(div|span) className="([^"]*(?:h-(?:10|14)[^"]*?w-(?:10|14)|w-(?:10|14)[^"]*?h-(?:10|14))[^"]*)">'
    r'\s*(?:<[A-Z][A-Za-z0-9]* className="[^"]*" />|\{subject\.emoji\}|[^<]{1,8})'
    r'\s*</\1>',
    re.DOTALL,
)

count_box = 0
def box_repl(m):
    global count_box
    whole = m.group(0)
    # determine size
    size = "h-10 w-10" if "h-10 w-10" in whole else "h-14 w-14"
    # find game by scanning forward from match position — need position; use m.string? we iterate manually instead
    return whole  # placeholder

# Manual iteration to allow forward scan
out = []
pos = 0
while True:
    m = chip_pat.search(src, pos)
    if not m:
        out.append(src[pos:])
        break
    whole = m.group(0)
    # skip chips already handled / not game chips: require icon or emoji inside
    if "GameCover" in whole:
        out.append(src[pos:m.end()])
        pos = m.end()
        continue
    after = src[m.end():m.end()+3000]
    gid = find_game(after)
    if gid is None:
        out.append(src[pos:m.end()])
        pos = m.end()
        continue
    size = "h-10 w-10" if "h-10 w-10" in m.group(2) else "h-14 w-14"
    if gid == "QUIZ":
        cover = f'<GameCover game={{quizGameId(id)}} className="{size} shrink-0 rounded-xl object-cover" />'
    else:
        cover = COVER.format(gid=gid, cls=f"{size} shrink-0 rounded-xl object-cover")
    out.append(src[pos:m.start()])
    out.append(cover)
    count_box += 1
    pos = m.end()
src = "".join(out)
print(f"box chips replaced: {count_box}")

open(path, "w", encoding="utf-8").write(src)
print("done, delta:", len(src) - len(orig))
