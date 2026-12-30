import glob, re, os

os.chdir("/mnt/d/Project/Cross-Platform-Game/artifacts/sudoku-game/src/pages")

NAMES = {
 'animal-escape':'Animal Escape','aptitude':'Aptitude','ball-roll':'Ball Roll','ball-sort':'Ball Sort',
 'bolt-sort':'Bolt Sort','box-push':'Box Push','color-balls':'Color Balls','color-connect':'Color Connect',
 'color-fill':'Color Fill','color-loops':'Color Loops','crescent':'Crescent Solitaire','crossword':'Crossword',
 'find-number':'Find the Number','freecell':'FreeCell Solitaire','game-2048':'2048','jumble':'Jumble Words',
 'light-connect':'Light Connect','liquid-tube':'Liquid Tube','mahjong':'Mahjong Solitaire','mastermind':'Mastermind',
 'maths-operator':'Maths Operator','maze':'Maze','memory-order':'Memory Order','minesweeper':'Minesweeper',
 'nonogram':'Nonogram','number-path':'Number Path','number-search':'Number Search','number-sums':'Number Sums',
 'odd-images':'Odd Images','parking-lot':'Parking Lot','pipe-connect':'Pipe Connect','pyramid':'Pyramid Solitaire',
 'quiz':'Quiz','ring-sort':'Ring Sort','shikaku':'Shikaku','slide-puzzle':'Slide Puzzle','snake':'Snake',
 'solitaire':'Solitaire','spider':'Spider Solitaire','tens':'Tens','traffic-jam':'Traffic Jam',
 'tripeaks':'Tripeaks Solitaire','typing-rush':'Typing Rush','word-search':'Word Search',
}

NAV_RE = re.compile(r'<div className="flex flex-wrap items-center gap-3">.*?</div>', re.S)

def prune_import(s, names):
    # remove unused icon names from the lucide-react import
    m = re.search(r'import\s*\{([^}]*)\}\s*from\s*["\']lucide-react["\']', s, re.S)
    if not m:
        return s
    specs = [x.strip() for x in m.group(1).split(',') if x.strip()]
    body = s[:m.start(1)] + s[m.end(1):]
    keep = []
    for sp in specs:
        local = sp.split(' as ')[-1].strip()
        if sp in names and not re.search(r'\b' + re.escape(local) + r'\b', body):
            continue  # candidate icon no longer used
        keep.append(sp)
    if len(keep) != len(specs):
        inner = ', '.join(keep)
        s = s[:m.start(1)] + ' ' + inner + ' ' + s[m.end(1):]
    return s

changed, problems = [], []
for f in sorted(glob.glob('*-challenge.tsx')):
    slug = f[:-len('-challenge.tsx')]
    if slug not in NAMES:
        continue
    with open(f, encoding='utf8') as fh:
        s = fh.read()
    navs = NAV_RE.findall(s)
    if not navs:
        problems.append((f, 'no nav')); continue
    # quiz-challenge has two navs; only replace the hub one (first, href="/quiz")
    if slug == 'quiz':
        target = '<ChallengeBreadcrumb gameHref="/quiz" gameName="Quiz" />'
        idx = s.find(navs[0])
        s = s[:idx] + target + s[idx+len(navs[0]):]
    else:
        if len(navs) > 1:
            problems.append((f, f'{len(navs)} navs')); continue
        target = f'<ChallengeBreadcrumb gameHref="/{slug}" gameName="{NAMES[slug]}" />'
        s = NAV_RE.sub(target, s, count=1)
    # add component import after last import line
    if 'challenge-breadcrumb' not in s:
        lines = s.split('\n')
        last_imp = max(i for i, l in enumerate(lines) if l.startswith('import '))
        lines.insert(last_imp + 1, 'import { ChallengeBreadcrumb } from "@/components/challenge-breadcrumb";')
        s = '\n'.join(lines)
    s = prune_import(s, {'Home', 'ArrowLeft', 'CalendarDays'})
    with open(f, 'w', encoding='utf8', newline='') as fh:
        fh.write(s)
    changed.append(f)

print('changed:', len(changed))
print('problems:', problems)
