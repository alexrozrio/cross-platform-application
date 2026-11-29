import io

p = "src/pages/profile.tsx"
s = io.open(p, encoding="utf-8").read()
orig = s

def rep(old, new, count=1):
    global s
    assert s.count(old) >= 1, "NOT FOUND: " + old[:80]
    s = s.replace(old, new, count)

# 1. imports
rep('import { MEMORY_ORDER_LEVELS, MEMORY_ORDER_LEVEL_ORDER } from "@/lib/memory-order";',
    'import { MEMORY_ORDER_LEVELS, MEMORY_ORDER_LEVEL_ORDER } from "@/lib/memory-order";\nimport { MAHJONG_LEVELS, MAHJONG_LEVEL_ORDER } from "@/lib/mahjong";')
rep('import { getMemoryOrderHistory, summarizeMemoryOrderStats, MEMORY_ORDER_STATS_UPDATED } from "@/lib/memory-order-stats";',
    'import { getMemoryOrderHistory, summarizeMemoryOrderStats, MEMORY_ORDER_STATS_UPDATED } from "@/lib/memory-order-stats";\nimport { getMahjongHistory, summarizeMahjongStats, MAHJONG_STATS_UPDATED } from "@/lib/mahjong-stats";')

# 2. AchievementsCard union + isMahjong flag + colors
rep('"snake" | "odd-images" | "memory-order" | "science-quiz"',
    '"snake" | "odd-images" | "memory-order" | "mahjong" | "science-quiz"')
rep('  const isMemoryOrder = game === "memory-order";',
    '  const isMemoryOrder = game === "memory-order";\n  const isMahjong = game === "mahjong";')
rep('isMemoryOrder ? "border-fuchsia-200/70 dark:border-fuchsia-800/40" : quizTheme ? quizTheme.border',
    'isMemoryOrder ? "border-fuchsia-200/70 dark:border-fuchsia-800/40" : isMahjong ? "border-emerald-200/70 dark:border-emerald-800/40" : quizTheme ? quizTheme.border')
rep('isMemoryOrder ? "text-fuchsia-600" : quizTheme ? quizTheme.text',
    'isMemoryOrder ? "text-fuchsia-600" : isMahjong ? "text-emerald-600" : quizTheme ? quizTheme.text')
rep('isMemoryOrder ? "text-fuchsia-700 dark:text-fuchsia-300" : quizTheme ? quizTheme.strong',
    'isMemoryOrder ? "text-fuchsia-700 dark:text-fuchsia-300" : isMahjong ? "text-emerald-700 dark:text-emerald-300" : quizTheme ? quizTheme.strong')

# 3. GameTab union
rep('type GameTab = "sudoku" | "memory" | "jigsaw" | "word-search" | "minesweeper" | "slide-puzzle" | "game-2048" | "jumble" | "snake" | "odd-images" | "memory-order" | "rubiks" | QuizGameId;',
    'type GameTab = "sudoku" | "memory" | "jigsaw" | "word-search" | "minesweeper" | "slide-puzzle" | "game-2048" | "jumble" | "snake" | "odd-images" | "memory-order" | "mahjong" | "rubiks" | QuizGameId;')

# 4. stats panel components — insert after MemoryOrderStatsPanel, before QuizStatsPanel
rep("function QuizStatsPanel({ profileId, subjectId }: { profileId: number | null; subjectId: QuizSubject }) {",
    '''function MahjongDailyCalendar({ profileId }: { profileId: number }) {
  const now = new Date();
  const utcYear = now.getUTCFullYear();
  const utcMonth = now.getUTCMonth();
  const [viewYear, setViewYear] = useState(utcYear);
  const [viewMonth, setViewMonth] = useState(utcMonth);
  const month = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
  const { data } = useQuery({
    queryKey: [`/api/mahjong-games/daily-challenge/history/${profileId}`, month],
    queryFn: () => customFetch<{ month: string; completedDates: string[] }>(`/api/mahjong-games/daily-challenge/history/${profileId}?month=${month}`),
    enabled: Boolean(profileId),
  });
  const completed = new Set(data?.completedDates ?? []);
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
  const startWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
  const today = now.toISOString().slice(0, 10);
  const previous = () => viewMonth === 0 ? (setViewYear((year) => year - 1), setViewMonth(11)) : setViewMonth((monthIndex) => monthIndex - 1);
  const next = () => viewMonth === 11 ? (setViewYear((year) => year + 1), setViewMonth(0)) : setViewMonth((monthIndex) => monthIndex + 1);
  const prevDisabled = viewYear < utcYear - 1 || (viewYear === utcYear - 1 && viewMonth <= utcMonth);
  const nextDisabled = viewYear === utcYear && viewMonth >= utcMonth;
  return <Card className="border-emerald-200/60 shadow-sm dark:border-emerald-800/40">
    <CardHeader className="pb-2"><div className="flex items-center justify-between gap-2"><CardTitle className="flex items-center gap-2 text-base"><Layers className="h-4 w-4 text-emerald-600" /> Daily Mahjong</CardTitle><Link href="/mahjong-challenge" className="whitespace-nowrap text-xs text-emerald-600 underline underline-offset-2">Play today →</Link></div></CardHeader>
    <CardContent className="space-y-3"><div className="flex items-center justify-between"><button onClick={previous} disabled={prevDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button><p className="text-sm font-semibold">{MONTH_NAMES[viewMonth]} {viewYear}</p><button onClick={next} disabled={nextDisabled} className="rounded p-1 hover:bg-muted disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button></div>
      <div className="grid grid-cols-7 gap-1">{WEEKDAYS.map((day) => <div key={day} className="py-1 text-center text-[10px] font-semibold text-muted-foreground">{day}</div>)}{Array.from({ length: startWeekday }, (_, index) => <div key={`empty-${index}`} />)}{Array.from({ length: daysInMonth }, (_, index) => { const day = index + 1; const date = `${month}-${String(day).padStart(2, "0")}`; const done = completed.has(date); const isToday = date === today; const future = date > today; return <div key={day} title={done ? `Completed ${date}` : undefined} className={`aspect-square flex items-center justify-center rounded-full text-xs font-semibold ${done ? "bg-emerald-500 text-white" : isToday ? "ring-2 ring-emerald-400" : future ? "text-muted-foreground/40" : "text-muted-foreground"}`}>{done ? "🀄" : day}</div>; })}</div>
      <p className="text-center text-[11px] text-muted-foreground">{completed.size} day{completed.size !== 1 ? "s" : ""} completed this month</p>
    </CardContent>
  </Card>;
}

function MahjongStatsPanel({ profileId }: { profileId: number | null }) {
  const [history, setHistory] = useState(() => getMahjongHistory(profileId));
  useEffect(() => {
    const refresh = (event?: Event) => {
      const changedProfileId = (event as CustomEvent<number | null> | undefined)?.detail;
      if (changedProfileId === undefined || changedProfileId === (profileId ?? null)) setHistory(getMahjongHistory(profileId));
    };
    window.addEventListener(MAHJONG_STATS_UPDATED, refresh);
    return () => window.removeEventListener(MAHJONG_STATS_UPDATED, refresh);
  }, [profileId]);

  const stats = summarizeMahjongStats(history);
  const fastest = Object.values(stats.bestTimes).length ? Math.min(...Object.values(stats.bestTimes) as number[]) : null;
  const format = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {profileId && <MahjongDailyCalendar profileId={profileId} />}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Card className="border-emerald-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-emerald-100 p-2.5 text-emerald-700"><Layers className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Boards cleared</p><p className="text-2xl font-bold">{stats.totalGames}</p></CardContent></Card>
        <Card className="border-emerald-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-blue-100 p-2.5 text-blue-700"><Target className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Pairs matched</p><p className="text-2xl font-bold">{stats.totalPairs}</p></CardContent></Card>
        <Card className="border-emerald-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-blue-100 p-2.5 text-blue-700"><Clock className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Average time</p><p className="text-2xl font-bold">{stats.totalGames ? format(stats.averageTime) : "—"}</p></CardContent></Card>
        <Card className="border-emerald-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Trophy className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Fastest clear</p><p className="text-2xl font-bold">{fastest === null ? "—" : format(fastest)}</p></CardContent></Card>
        <Card className="border-emerald-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-orange-100 p-2.5 text-orange-700"><Flame className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Current day streak</p><p className="text-2xl font-bold">{stats.currentStreak}</p></CardContent></Card>
        <Card className="border-emerald-100"><CardContent className="flex flex-col items-center gap-2 p-4 text-center"><div className="rounded-full bg-amber-100 p-2.5 text-amber-700"><Trophy className="h-5 w-5" /></div><p className="text-xs text-muted-foreground">Best day streak</p><p className="text-2xl font-bold">{stats.bestStreak}</p></CardContent></Card>
      </div>

      <Card className="overflow-hidden border-emerald-200/60 dark:border-emerald-800/40">
        <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><Clock className="h-4 w-4 text-emerald-600" />Best times by level</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {MAHJONG_LEVEL_ORDER.map((level) => <div key={level} className="flex items-center justify-between gap-3 rounded-lg border bg-background px-3 py-2.5"><span className="font-medium">{MAHJONG_LEVELS[level].label} · {MAHJONG_LEVELS[level].detail}</span><span className="shrink-0 font-mono font-bold text-emerald-700 dark:text-emerald-300">{stats.bestTimes[level] === undefined ? "—" : format(stats.bestTimes[level]!)}</span></div>)}
        </CardContent>
      </Card>

      <Card className="overflow-hidden border-emerald-200/60 dark:border-emerald-800/40">
        <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><Target className="h-4 w-4 text-emerald-600" />Best pairs by level</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {MAHJONG_LEVEL_ORDER.map((level) => <div key={level} className="flex items-center justify-between gap-3 rounded-lg border bg-background px-3 py-2.5"><span className="font-medium">{MAHJONG_LEVELS[level].label}</span><span className="shrink-0 font-mono font-bold text-emerald-700 dark:text-emerald-300">{stats.bestPairs[level] === undefined ? "—" : `${stats.bestPairs[level]}/${MAHJONG_LEVELS[level].pairCount}`}</span></div>)}
        </CardContent>
      </Card>

      {profileId && <AchievementsCard profileId={profileId} game="mahjong" />}
    </div>
  );
}

function QuizStatsPanel({ profileId, subjectId }: { profileId: number | null; subjectId: QuizSubject }) {''')

# 5. tabParam handling
rep('tabParam === "odd-images" || tabParam === "memory-order" || tabParam === "sudoku"',
    'tabParam === "odd-images" || tabParam === "memory-order" || tabParam === "mahjong" || tabParam === "sudoku"')
rep('    else if (tabParam === "memory-order") setGameTab("memory-order");',
    '    else if (tabParam === "memory-order") setGameTab("memory-order");\n    else if (tabParam === "mahjong") setGameTab("mahjong");')

# 6. tab list entry
rep('                  ["memory-order", "Memory Order"],\n                  ["rubiks", "Rubik\'s Cube"],',
    '                  ["memory-order", "Memory Order"],\n                  ["mahjong", "Mahjong Solitaire"],\n                  ["rubiks", "Rubik\'s Cube"],')

# 7. content
rep('''          {!statsLoading && gameTab === "memory-order" && (
            <MemoryOrderStatsPanel profileId={profileId} />
          )}''',
    '''          {!statsLoading && gameTab === "memory-order" && (
            <MemoryOrderStatsPanel profileId={profileId} />
          )}
          {!statsLoading && gameTab === "mahjong" && (
            <MahjongStatsPanel profileId={profileId} />
          )}''')

io.open(p, "w", encoding="utf-8").write(s)
print("done, delta:", len(s) - len(orig))
