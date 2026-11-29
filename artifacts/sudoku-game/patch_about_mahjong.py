import io

p = "src/pages/about.tsx"
s = io.open(p, encoding="utf-8").read()
orig = s

def rep(old, new, count=1):
    global s
    assert s.count(old) >= 1, "NOT FOUND: " + old[:80]
    s = s.replace(old, new, count)

# 1. lucide import
rep('LetterText } from "lucide-react";', 'LetterText, Layers } from "lucide-react";')

# 2. features const after MEMORY_ORDER_FEATURES
rep("""const QUIZ_FEATURES = [""",
    """const MAHJONG_FEATURES = [
  { icon: Layers, label: "Four stacked layouts", desc: "From a quick 48-tile two-layer board to a dense five-layer Expert pyramid." },
  { icon: Brain, label: "Match free tiles", desc: "Only uncovered tiles with free sides can be picked — match identical pairs to clear the board." },
  { icon: Flame, label: "Daily and friend challenges", desc: "Race the same seeded layout each day or challenge a friend head-to-head." },
  { icon: Gem, label: "Points, XP, and gems", desc: "Points reward fast clears and efficient play — hints and undos cost efficiency." },
];

const QUIZ_FEATURES = [""")

# 3. title + intro counts
rep('title: "About Play Brain Games . Online | Fourteen Free Games",',
    'title: "About Play Brain Games . Online | Fifteen Free Games",')
rep("Fourteen brain games, reimagined for everyone.",
    "Fifteen brain games, reimagined for everyone.")

# 4. game lists
rep("Odd Images, Memory Order, and Science, Maths & GK quizzes with daily challenges",
    "Odd Images, Memory Order, Mahjong Solitaire, and Science, Maths & GK quizzes with daily challenges")
rep("Slide Puzzle, 2048, Jumble Words, Snake, Odd Images, Memory Order, and Science, Maths & GK quizzes. It is designed",
    "Slide Puzzle, 2048, Jumble Words, Snake, Odd Images, Memory Order, Mahjong Solitaire, and Science, Maths & GK quizzes. It is designed")

# 5. game description paragraph after Memory Order paragraph
rep("""          and Kids and Adult modes control which levels are offered. Points
          reward sequences recalled correctly and fast, clean finishes.
        </p>""",
    """          and Kids and Adult modes control which levels are offered. Points
          reward sequences recalled correctly and fast, clean finishes.
        </p>
        <p>
          In Mahjong Solitaire, a pyramid of face tiles is stacked in layers —
          a tile can be picked only when nothing sits on top of it and neither
          side neighbour is still in play. Match two identical free tiles to
          remove them and clear the board. Layouts grow from a 48-tile
          two-layer Easy board (Kids) to a dense five-layer Expert pyramid
          (Adult), and points reward fast, efficient clears.
        </p>""")

# 6. feature card section after Memory Order section
rep("""      <div className="space-y-3 bg-card rounded-2xl border border-border px-5 py-4">
        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
          <FlaskConical className="w-4 h-4 text-primary" /> Science, Maths &amp; GK Quizzes
        </h2>""",
    """      <div className="space-y-3 bg-card rounded-2xl border border-border px-5 py-4">
        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
          <Layers className="w-4 h-4 text-primary" /> Mahjong Solitaire
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {MAHJONG_FEATURES.map(({ icon: Icon, label, desc }) => (
            <Card key={label} className="border-border/60">
              <CardContent className="pt-4 pb-4 flex gap-3 items-start">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div className="space-y-3 bg-card rounded-2xl border border-border px-5 py-4">
        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
          <FlaskConical className="w-4 h-4 text-primary" /> Science, Maths &amp; GK Quizzes
        </h2>""")

# 7. daily challenges paragraph
rep("Slide Puzzle, 2048, Jumble Words, Snake, Odd Images, and Memory Order each have a daily",
    "Slide Puzzle, 2048, Jumble Words, Snake, Odd Images, Memory Order, and Mahjong Solitaire each have a daily")

io.open(p, "w", encoding="utf-8").write(s)
print("about done, delta:", len(s) - len(orig))
