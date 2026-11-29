import io

p = "src/pages/portal.tsx"
s = io.open(p, encoding="utf-8").read()
orig = s

def rep(old, new, count=1):
    global s
    assert s.count(old) >= 1, "NOT FOUND: " + old[:80]
    s = s.replace(old, new, count)

# 1. imports
rep('  ListOrdered,\n  LayoutGrid,', '  ListOrdered,\n  Layers,\n  LayoutGrid,')
rep('import { MEMORY_ORDER_LEVELS, MEMORY_ORDER_LEVEL_ORDER, type MemoryOrderLevel } from "@/lib/memory-order";',
    'import { MEMORY_ORDER_LEVELS, MEMORY_ORDER_LEVEL_ORDER, type MemoryOrderLevel } from "@/lib/memory-order";\nimport { MAHJONG_LEVELS, MAHJONG_LEVEL_ORDER, type MahjongLevel } from "@/lib/mahjong";')

# 2. FEATURED_GAME_IDS
rep('"odd-images", "memory-order", "science-quiz"', '"odd-images", "memory-order", "mahjong", "science-quiz"')

# 3. PORTAL_GAMES entry after memory-order
rep("""    desc: "Watch images appear one by one, then tap them back in the exact order. Sequence length, view time, and rounds grow from Easy to Expert.",
    keywords: "sequence memory recall order",
  },""",
    """    desc: "Watch images appear one by one, then tap them back in the exact order. Sequence length, view time, and rounds grow from Easy to Expert.",
    keywords: "sequence memory recall order",
  },
  {
    id: "mahjong", name: "Mahjong Solitaire", href: "/mahjong",
    icon: GAME_ICONS["mahjong"], color: gameIconColor("mahjong"), chip: "bg-emerald-100 dark:bg-emerald-950/60",
    gradient: "from-emerald-100 via-teal-50 to-green-100 dark:from-emerald-950/75 dark:via-teal-950/70 dark:to-green-950/60",
    tagline: "Match the free tiles",
    desc: "Clear the stacked tile layout by matching identical free pairs — bigger and denser boards from Easy to Expert.",
    keywords: "tiles match pairs solitaire mahjong",
  },""")

# 4. level filters + launch
rep("""  const launchMemoryOrder = (level: MemoryOrderLevel) =>
    setLocation(`/memory-order?start=1&level=${level}`);""",
    """  const launchMemoryOrder = (level: MemoryOrderLevel) =>
    setLocation(`/memory-order?start=1&level=${level}`);
  const visibleMahjongLevels: MahjongLevel[] = MAHJONG_LEVEL_ORDER.filter((level) =>
    gameMode === "children" ? MAHJONG_LEVELS[level].mode === "baby" : gameMode === "adult" ? MAHJONG_LEVELS[level].mode === "adult" : true,
  );
  const launchMahjong = (level: MahjongLevel) =>
    setLocation(`/mahjong?start=1&level=${level}`);""")

# 5. mobile quick-launch section after memory-order
rep("""        {/* Rubik's Cube quick launch */}""",
    """        {/* Mahjong Solitaire quick launch */}
        <section className={`relative isolate overflow-hidden rounded-2xl border-2 border-emerald-400/60 bg-gradient-to-br from-emerald-100 via-teal-50 to-green-100 p-4 shadow-xl shadow-emerald-500/20 ring-1 ring-inset ring-white/70 dark:from-emerald-950/75 dark:via-teal-950/70 dark:to-green-950/60 dark:ring-white/10 ${matchesGame("mahjong") ? "" : "hidden"}`}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-500 via-teal-500 to-green-400" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-teal-300/35 blur-2xl dark:bg-teal-400/15" />
          <div aria-hidden="true" className="pointer-events-none absolute right-4 top-3 grid h-20 w-20 rotate-6 grid-cols-3 gap-1 overflow-hidden rounded-xl border border-emerald-400/15 bg-white/15 p-1.5 opacity-60 dark:bg-white/5">{["一", "二", "三", "四", "五", "六", "七", "八", "九"].map((glyph, index) => <span key={index} className="flex items-center justify-center rounded-md border border-emerald-400/10 text-[10px] font-black text-emerald-700/35 dark:text-emerald-200/25">{glyph}</span>)}</div>
          <div className="relative z-10 flex items-center justify-between gap-3"><div className="flex items-center gap-2.5"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-md"><Layers className="h-6 w-6" /></div><div><span className="block text-xl font-black leading-tight text-slate-900 dark:text-white">Mahjong Solitaire</span><span className="mt-1 inline-flex w-fit rounded-full bg-white/65 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-700 shadow-sm dark:bg-slate-950/30 dark:text-emerald-300">Match the tiles</span></div></div><button onClick={() => setLocation("/mahjong")} className="rounded-full bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition-colors hover:bg-emerald-700">All options</button></div>
          <p className="relative z-10 text-[11px] font-medium leading-tight text-foreground/80">Match identical free tiles to clear the board.</p>
          <div className={`relative z-10 mt-2 grid gap-1.5 ${visibleMahjongLevels.length <= 2 ? "grid-cols-2" : "grid-cols-4"}`}>
            {visibleMahjongLevels.map((level) => <button key={level} onClick={() => launchMahjong(level)} className="relative z-10 flex min-h-[58px] flex-col items-center justify-center rounded-xl border-2 border-emerald-400/35 bg-white/75 px-1 py-2 shadow-sm transition-all hover:-translate-y-0.5 hover:border-emerald-400/65 hover:bg-white active:translate-y-0 dark:bg-slate-950/35 dark:hover:bg-slate-950/55"><span className="font-black text-sm leading-tight text-emerald-700 dark:text-emerald-300">{MAHJONG_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{MAHJONG_LEVELS[level].detail}</span></button>)}
          </div>
        </section>

        {/* Rubik's Cube quick launch */}""")

# 6. mobile daily-challenge button after memory-order
rep("""              <ListOrdered className="h-5 w-5 shrink-0 text-fuchsia-600" /><div className="min-w-0 flex-1"><p className="text-sm font-semibold">Memory Order</p><p className="text-xs text-muted-foreground">One shared image sequence each day</p></div><span className="shrink-0 text-sm text-fuchsia-500">→</span>
            </button>""",
    """              <ListOrdered className="h-5 w-5 shrink-0 text-fuchsia-600" /><div className="min-w-0 flex-1"><p className="text-sm font-semibold">Memory Order</p><p className="text-xs text-muted-foreground">One shared image sequence each day</p></div><span className="shrink-0 text-sm text-fuchsia-500">→</span>
            </button>
            <button onClick={() => setLocation("/mahjong-challenge")} className="flex w-full items-center gap-3 rounded-xl border border-emerald-200 bg-white/60 px-3 py-2.5 text-left transition-all hover:bg-white/90 dark:bg-emerald-950/20 dark:hover:bg-emerald-950/40">
              <Layers className="h-5 w-5 shrink-0 text-emerald-600" /><div className="min-w-0 flex-1"><p className="text-sm font-semibold">Mahjong Solitaire</p><p className="text-xs text-muted-foreground">One shared tile layout each day</p></div><span className="shrink-0 text-sm text-emerald-500">→</span>
            </button>""")

# 7. desktop featured card after memory-order desktop section
rep("""            {RUBIKS_VISIBLE && (
            <section className={`group relative isolate overflow-hidden rounded-2xl border-2 border-rose-400/60""",
    """            <section className={`group relative isolate overflow-hidden rounded-2xl border-2 border-emerald-400/60 bg-gradient-to-br from-emerald-100 via-teal-50 to-green-100 text-left shadow-xl shadow-emerald-500/20 ring-1 ring-inset ring-white/70 transition hover:border-emerald-500/80 dark:from-emerald-950/75 dark:via-teal-950/70 dark:to-green-950/60 dark:ring-white/10 ${matchesGame("mahjong") ? "" : "hidden"}`}>
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-500 via-teal-500 to-green-400" />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-teal-300/35 blur-2xl dark:bg-teal-400/15" />
              <div aria-hidden="true" className="pointer-events-none absolute right-4 top-3 grid h-24 w-24 rotate-6 grid-cols-3 gap-1 overflow-hidden rounded-xl border border-emerald-400/15 bg-white/15 p-1.5 opacity-60 dark:bg-white/5">{["一", "二", "三", "四", "五", "六", "七", "八", "九"].map((glyph, index) => <span key={index} className="flex items-center justify-center rounded-md border border-emerald-400/10 text-xs font-black text-emerald-700/35 dark:text-emerald-200/25">{glyph}</span>)}</div>
              <button onClick={() => setLocation("/mahjong")} className="relative z-10 block w-full space-y-4 p-6 text-left transition-all duration-200 hover:bg-white/20 dark:hover:bg-slate-950/20">
                <div className="flex items-center gap-3"><span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-emerald-600/10 text-emerald-600 ring-1 ring-emerald-400/20 dark:text-emerald-300"><Layers className="h-8 w-8" /></span><div><h2 className="font-serif text-xl font-bold">Mahjong Solitaire</h2><p className="text-xs text-muted-foreground">Match free tiles to clear the board</p></div></div>
                <p className="text-sm leading-relaxed text-muted-foreground">A stacked layout of face tiles — only tiles with no tile on top or either side can be picked. Match identical pairs until the board is clear.</p>
              </button>
              <div className="relative z-10 px-6 pb-5 pt-1">
                <div className="grid grid-cols-2 gap-2">
                  {visibleMahjongLevels.map((level) => <button key={level} onClick={() => launchMahjong(level)} className="flex min-h-[52px] flex-col items-center justify-center rounded-lg border border-emerald-400/20 bg-emerald-500/5 px-1 py-2 text-center transition-all hover:border-emerald-400/40 hover:bg-emerald-500/15"><span className="text-xs font-bold leading-none text-emerald-700 dark:text-emerald-300">{MAHJONG_LEVELS[level].label}</span><span className="mt-1 text-[10px] leading-none text-muted-foreground">{MAHJONG_LEVELS[level].detail}</span></button>)}
                </div>
                <button onClick={() => setLocation("/mahjong")} className="mt-3 text-xs font-semibold text-emerald-800 underline underline-offset-2 dark:text-emerald-200">More options</button>
              </div>
              <div
                className="absolute top-3 right-3 w-2 h-2 rounded-full bg-green-400"
                title="Available"
              />
            </section>
            {RUBIKS_VISIBLE && (
            <section className={`group relative isolate overflow-hidden rounded-2xl border-2 border-rose-400/60""")

# 8. desktop daily-challenge button
rep("""                <ListOrdered className="h-6 w-6 shrink-0 text-fuchsia-600" /><div className="min-w-0 flex-1"><p className="text-sm font-semibold">Memory Order</p><p className="text-xs text-muted-foreground">One shared image sequence each day</p></div><span className="shrink-0 text-sm text-fuchsia-500">→</span>
              </button>""",
    """                <ListOrdered className="h-6 w-6 shrink-0 text-fuchsia-600" /><div className="min-w-0 flex-1"><p className="text-sm font-semibold">Memory Order</p><p className="text-xs text-muted-foreground">One shared image sequence each day</p></div><span className="shrink-0 text-sm text-fuchsia-500">→</span>
              </button>
              <button onClick={() => setLocation("/mahjong-challenge")} className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-white/60 px-4 py-3 text-left transition-all hover:bg-white/90 dark:bg-emerald-950/20 dark:hover:bg-emerald-950/40">
                <Layers className="h-6 w-6 shrink-0 text-emerald-600" /><div className="min-w-0 flex-1"><p className="text-sm font-semibold">Mahjong Solitaire</p><p className="text-xs text-muted-foreground">One shared tile layout each day</p></div><span className="shrink-0 text-sm text-emerald-500">→</span>
              </button>""")

# 9. footer links
rep("""          <Link href="/memory-order" className="font-semibold text-primary underline-offset-2 hover:underline">
            Memory Order setup
          </Link>""",
    """          <Link href="/memory-order" className="font-semibold text-primary underline-offset-2 hover:underline">
            Memory Order setup
          </Link>
          <Link href="/mahjong" className="font-semibold text-primary underline-offset-2 hover:underline">
            Mahjong Solitaire setup
          </Link>""")
rep("""          <Link href="/memory-order-challenge" className="font-semibold text-primary underline-offset-2 hover:underline">
            Try today’s Memory Order challenge
          </Link>""",
    """          <Link href="/memory-order-challenge" className="font-semibold text-primary underline-offset-2 hover:underline">
            Try today’s Memory Order challenge
          </Link>
          <Link href="/mahjong-challenge" className="font-semibold text-primary underline-offset-2 hover:underline">
            Try today’s Mahjong challenge
          </Link>""")

# 10. count copy
rep("Fourteen puzzle &amp; quiz games, endlessly replayable",
    "Fifteen puzzle &amp; quiz games, endlessly replayable")

io.open(p, "w", encoding="utf-8").write(s)
print("done, delta:", len(s) - len(orig))
