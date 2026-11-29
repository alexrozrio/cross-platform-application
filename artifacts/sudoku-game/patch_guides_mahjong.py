import io

p = "src/pages/guides.tsx"
s = io.open(p, encoding="utf-8").read()
orig = s

def rep(old, new, count=1):
    global s
    assert s.count(old) >= 1, "NOT FOUND: " + old[:80]
    s = s.replace(old, new, count)

# 1. lucide import
rep("  ListOrdered,\n  Puzzle,", "  ListOrdered,\n  Layers,\n  Puzzle,")

# 2. theme entry after memory-order
rep("""  "memory-order": {
    section: "border-fuchsia-200/70 dark:border-fuchsia-900/50",
    icon: "text-fuchsia-700 dark:text-fuchsia-300",
    card: "border-fuchsia-200/70 bg-fuchsia-50/60 dark:border-fuchsia-900/50 dark:bg-fuchsia-950/20",
    btn: "bg-fuchsia-700 text-white hover:bg-fuchsia-800",
  },""",
    """  "memory-order": {
    section: "border-fuchsia-200/70 dark:border-fuchsia-900/50",
    icon: "text-fuchsia-700 dark:text-fuchsia-300",
    card: "border-fuchsia-200/70 bg-fuchsia-50/60 dark:border-fuchsia-900/50 dark:bg-fuchsia-950/20",
    btn: "bg-fuchsia-700 text-white hover:bg-fuchsia-800",
  },
  mahjong: {
    section: "border-emerald-200/70 dark:border-emerald-900/50",
    icon: "text-emerald-700 dark:text-emerald-300",
    card: "border-emerald-200/70 bg-emerald-50/60 dark:border-emerald-900/50 dark:bg-emerald-950/20",
    btn: "bg-emerald-700 text-white hover:bg-emerald-800",
  },""")

# 3. nav pill
rep('          <a href="#memory-order-guide-title" className="rounded-full border border-fuchsia-400/30 bg-fuchsia-500/10 px-3 py-1.5 text-sm font-semibold text-fuchsia-700 dark:text-fuchsia-300">Memory Order guide</a>',
    '          <a href="#memory-order-guide-title" className="rounded-full border border-fuchsia-400/30 bg-fuchsia-500/10 px-3 py-1.5 text-sm font-semibold text-fuchsia-700 dark:text-fuchsia-300">Memory Order guide</a>\n          <a href="#mahjong-guide-title" className="rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1.5 text-sm font-semibold text-emerald-700 dark:text-emerald-300">Mahjong guide</a>')

# 4. GuideSection after memory-order section, before rubiks
rep("""      {RUBIKS_VISIBLE && (
      <GuideSection
        id="rubiks"
        title="Rubik's Cube guide\"""",
    """      <GuideSection
        id="mahjong"
        title="Mahjong Solitaire guide"
        themeKey="mahjong"
        icon={Layers}
        intro={[
          "Mahjong Solitaire is the classic tile-matching puzzle. A pyramid-style layout of face tiles is stacked in layers — a tile can only be picked when nothing sits on top of it and neither side neighbour is still in play. Match two identical free tiles to remove them and clear the board.",
          "Choose from four layouts that grow in size and density: Easy (48 tiles, 2 layers, Kids), Medium (three layers, Kids), Hard (three layers, denser, Adult), and Expert (five layers, Adult). Your Game Mode controls which levels are offered — Kids mode has Easy and Medium, Adult mode has Hard and Expert, and the default 4 All mode has all four.",
        ]}
        cards={[
          { title: "Easy / Medium · Kids", detail: "Smaller two- and three-layer layouts with generous hints — learn to spot which tiles are free." },
          { title: "Hard / Expert · Adult", detail: "Denser multi-layer boards demand planning — clearing the wrong pair can wall off the tiles beneath it." },
        ]}
        details="Points start from a base set by level and adjust for completion and speed — faster clears earn more, while hints and undos reduce efficiency. Each level awards XP and gems that scale with its size. Daily challenges deal the same seeded layout to every player, and friend challenges compare points head-to-head."
        tips="A tile is free when nothing covers it and both side neighbours at the same height are gone or absent — edges and layer steps free tiles too. Before matching, scan for faces that only have one remaining pair left; if you pick wrong you can undo, but plan ahead to avoid dead ends. Use a hint when stuck, or watch an ad for another. Try the daily Mahjong challenge to race the same layout as other players."
        links={[
          { href: "/mahjong", label: "Play Mahjong Solitaire", primary: true },
          { href: "/mahjong-challenge", label: "Daily challenge" },
          { href: "/leaderboard/mahjong", label: "Leaderboard" },
        ]}
      />

      {RUBIKS_VISIBLE && (
      <GuideSection
        id="rubiks"
        title="Rubik's Cube guide\"""")

# 5. footer play links
rep('          <Link href="/memory-order" className="rounded-lg border border-border bg-background px-4 py-2 font-semibold text-foreground transition-colors hover:bg-muted">Play Memory Order</Link>',
    '          <Link href="/memory-order" className="rounded-lg border border-border bg-background px-4 py-2 font-semibold text-foreground transition-colors hover:bg-muted">Play Memory Order</Link>\n          <Link href="/mahjong" className="rounded-lg border border-border bg-background px-4 py-2 font-semibold text-foreground transition-colors hover:bg-muted">Play Mahjong Solitaire</Link>')

# 6. count copy
s = s.replace("fourteen games", "fifteen games")

io.open(p, "w", encoding="utf-8").write(s)
print("done, delta:", len(s) - len(orig))
