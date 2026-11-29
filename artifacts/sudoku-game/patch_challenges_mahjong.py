import io

p = "src/pages/challenges.tsx"
s = io.open(p, encoding="utf-8").read()
orig = s

def rep(old, new, count=1):
    global s
    assert s.count(old) >= 1, "NOT FOUND: " + old[:80]
    s = s.replace(old, new, count)

# 1. import
rep('import { MEMORY_ORDER_LEVELS, MEMORY_ORDER_LEVEL_ORDER, type MemoryOrderLevel } from "@/lib/memory-order";',
    'import { MEMORY_ORDER_LEVELS, MEMORY_ORDER_LEVEL_ORDER, type MemoryOrderLevel } from "@/lib/memory-order";\nimport { MAHJONG_LEVELS, MAHJONG_LEVEL_ORDER, type MahjongLevel } from "@/lib/mahjong";')

# 2. lucide icon
rep("Box, Images, LayoutGrid, ListOrdered } from \"lucide-react\";",
    "Box, Images, LayoutGrid, ListOrdered, Layers } from \"lucide-react\";")

# 3. GameType union
rep('"odd-images" | "memory-order" | "rubiks" | QuizGameId;',
    '"odd-images" | "memory-order" | "mahjong" | "rubiks" | QuizGameId;')

# 4. interface after SnakeChallengeDetail
rep("""interface OddImageChallengeDetail {""",
    """interface MahjongChallengeDetail {
  id: number; challengerId: number; challengedId: number; level: MahjongLevel; seed: number;
  status: ChallengeStatus; challengerGameId: number | null; challengedGameId: number | null; winnerId: number | null;
  challengerUsername: string; challengedUsername: string; challengerAvatar: string | null; challengedAvatar: string | null;
  challengerXp: number; challengedXp: number; challengerPoints: number | null; challengedPoints: number | null;
  challengerPairs: number | null; challengedPairs: number | null;
  challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null;
  createdAt: string; expiresAt?: string; gameId?: number;
}

interface OddImageChallengeDetail {""")

# 5. card after SnakeChallengeCard
rep("function OddImageChallengeCard({ challenge, myProfileId, onAccept, onDecline, onPlay, onRematch, isResponding }: {",
    """function MahjongChallengeCard({ challenge, myProfileId, onAccept, onDecline, onPlay, onRematch, isResponding }: {
  challenge: MahjongChallengeDetail; myProfileId: number; onAccept: (id: number) => void; onDecline: (id: number) => void;
  onPlay: (challenge: MahjongChallengeDetail) => void; onRematch?: (challenge: MahjongChallengeDetail) => void; isResponding: boolean;
}) {
  const isChallenger = challenge.challengerId === myProfileId;
  const opponent = isChallenger ? challenge.challengedUsername : challenge.challengerUsername;
  const avatar = isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar;
  const xp = isChallenger ? challenge.challengedXp : challenge.challengerXp;
  const myPoints = isChallenger ? challenge.challengerPoints : challenge.challengedPoints;
  const otherPoints = isChallenger ? challenge.challengedPoints : challenge.challengerPoints;
  const myPairs = isChallenger ? challenge.challengerPairs : challenge.challengedPairs;
  const otherPairs = isChallenger ? challenge.challengedPairs : challenge.challengerPairs;
  const myGameId = isChallenger ? challenge.challengerGameId : challenge.challengedGameId;
  const isWinner = challenge.winnerId === myProfileId;
  const isTie = challenge.status === "completed" && challenge.winnerId === null;
  const level = MAHJONG_LEVELS[challenge.level];
  return <Card className="hover:shadow-md transition-shadow border-emerald-200/70 dark:border-emerald-800/40"><CardContent className="p-4"><div className="flex items-start justify-between gap-3">
    <div className="flex min-w-0 items-center gap-3"><Avatar src={avatar} name={opponent} size={10}/><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="truncate font-semibold">{opponent}</p><LevelBadge xp={xp} size="xs"/>{challenge.status === "completed" && <span className={`flex items-center gap-1 text-xs font-bold ${isWinner ? "text-yellow-600" : isTie ? "text-slate-500" : "text-red-500"}`}>{isWinner ? <><Crown className="h-3 w-3"/> Won +10 💎</> : isTie ? <><Minus className="h-3 w-3"/> Tie +2 💎</> : <><XCircle className="h-3 w-3"/> Lost</>}</span>}</div>
      <div className="mt-0.5 flex flex-wrap items-center gap-2"><Badge className="border-emerald-200 bg-emerald-100 text-emerald-700">Mahjong</Badge><span className="text-xs capitalize text-muted-foreground">{level.label} · {level.tiles} tiles · {level.hints} hints</span><span className="text-xs text-muted-foreground">{timeAgo(challenge.createdAt)}</span><span className="text-[10px] text-muted-foreground italic">{isChallenger ? "You challenged" : "Challenged you"}</span></div>
      {(challenge.status === "accepted" || challenge.status === "completed" || myPoints !== null) && <div className="mt-2 flex items-center gap-3 text-xs"><span className="text-muted-foreground">You: <b className="text-foreground">{myPoints?.toLocaleString() ?? "—"}{myPairs != null ? ` (${myPairs} pairs)` : ""}</b></span><span className="text-muted-foreground">Them: <b className="text-foreground">{otherPoints?.toLocaleString() ?? "—"}{otherPairs != null ? ` (${otherPairs} pairs)` : ""}</b></span></div>}
    </div></div>
    <div className="flex shrink-0 flex-col items-end gap-2"><StatusBadge status={challenge.status}/>{challenge.status === "pending" && !isChallenger && <div className="flex gap-2"><Button size="sm" variant="outline" className="h-7 border-red-200 text-xs text-red-600 hover:bg-red-50" onClick={() => onDecline(challenge.id)} disabled={isResponding}>Decline</Button><Button size="sm" className="h-7 text-xs" onClick={() => onAccept(challenge.id)} disabled={isResponding}>Accept</Button></div>}{myGameId && (challenge.status === "accepted" || (challenge.status === "pending" && isChallenger)) && <Button size="sm" variant={challenge.status === "pending" ? "outline" : "default"} className="h-7 gap-1 text-xs" onClick={() => onPlay(challenge)}>{myPoints !== null ? "View" : challenge.status === "pending" ? "Play now" : "Play"}<ChevronRight className="h-3 w-3"/></Button>}{challenge.status === "completed" && onRematch && <Button size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => onRematch(challenge)}><RotateCcw className="h-3 w-3"/> Rematch</Button>}</div>
  </div></CardContent></Card>;
}

function OddImageChallengeCard({ challenge, myProfileId, onAccept, onDecline, onPlay, onRematch, isResponding }: {""")

# 6. DialogData field
rep("  memoryOrderTheme?: string;\n  quizSubject?: QuizSubject;",
    "  memoryOrderTheme?: string;\n  mahjongLevel?: MahjongLevel;\n  quizSubject?: QuizSubject;")

# 7. level filter
rep("  const memoryOrderLevels = MEMORY_ORDER_LEVEL_ORDER.filter((level) => gameMode === \"children\" ? MEMORY_ORDER_LEVELS[level].mode === \"baby\" : gameMode === \"adult\" ? MEMORY_ORDER_LEVELS[level].mode === \"adult\" : true);",
    "  const memoryOrderLevels = MEMORY_ORDER_LEVEL_ORDER.filter((level) => gameMode === \"children\" ? MEMORY_ORDER_LEVELS[level].mode === \"baby\" : gameMode === \"adult\" ? MEMORY_ORDER_LEVELS[level].mode === \"adult\" : true);\n  const mahjongLevels = MAHJONG_LEVEL_ORDER.filter((level) => gameMode === \"children\" ? MAHJONG_LEVELS[level].mode === \"baby\" : gameMode === \"adult\" ? MAHJONG_LEVELS[level].mode === \"adult\" : true);")

# 8. default + state
rep("  const defaultMemoryOrderLevel: MemoryOrderLevel = memoryOrderLevels[0] ?? \"easy\";",
    "  const defaultMemoryOrderLevel: MemoryOrderLevel = memoryOrderLevels[0] ?? \"easy\";\n  const defaultMahjongLevel: MahjongLevel = mahjongLevels[0] ?? \"easy\";")
rep("  const [memoryOrderTheme, setMemoryOrderTheme] = useState<string>(\"shapes\");",
    "  const [memoryOrderTheme, setMemoryOrderTheme] = useState<string>(\"shapes\");\n  const [mahjongLevel, setMahjongLevel] = useState<MahjongLevel>(defaultMahjongLevel);")

# 9. initialData restore
rep("      if (initialData.memoryOrderTheme) setMemoryOrderTheme(initialData.memoryOrderTheme);",
    "      if (initialData.memoryOrderTheme) setMemoryOrderTheme(initialData.memoryOrderTheme);\n      if (initialData.mahjongLevel && mahjongLevels.includes(initialData.mahjongLevel)) setMahjongLevel(initialData.mahjongLevel);")

# 10. createMahjongMutation after createSnakeMutation
rep("""    onError: () => toast.error("Failed to send Snake challenge"),
  });""",
    """    onError: () => toast.error("Failed to send Snake challenge"),
  });

  const createMahjongMutation = useMutation({
    mutationFn: (data: { challengerId: number; challengedId: number; level: MahjongLevel }) =>
      customFetch<MahjongChallengeDetail>("/api/mahjong-challenges", { method: "POST", data }),
    onSuccess: (challenge) => {
      queryClient.invalidateQueries({ queryKey: ["mahjong-challenges"] });
      toast.success(`Mahjong challenge sent to ${selected?.username}!`, { description: "Clear the same tile layout while they decide." });
      onClose();
      if (challenge.gameId) {
        setLocation(`/mahjong?play=1&challengeId=${challenge.id}&gameId=${challenge.gameId}&level=${challenge.level}&seed=${challenge.seed}`);
      }
    },
    onError: () => toast.error("Failed to send Mahjong challenge"),
  });""")

# 11. submit branch
rep("""    } else if (gameType === "odd-images") {""",
    """    } else if (gameType === "mahjong") {
      const validLevel = mahjongLevels.includes(mahjongLevel) ? mahjongLevel : (mahjongLevels[0] ?? "easy");
      createMahjongMutation.mutate({ challengerId: myProfileId, challengedId: selected.id, level: validLevel });
    } else if (gameType === "odd-images") {""")

# 12. isPending chain
rep("createSnakeMutation.isPending || createOddImageMutation.isPending",
    "createSnakeMutation.isPending || createMahjongMutation.isPending || createOddImageMutation.isPending")

# 13. game type options
rep('                      ["memory-order", "Memory Order"],\n                      ["rubiks", "Rubik\'s Cube"],',
    '                      ["memory-order", "Memory Order"],\n                      ["mahjong", "Mahjong Solitaire"],\n                      ["rubiks", "Rubik\'s Cube"],')

# 14. level select after snake block
rep("""              {gameType === "odd-images" && (""",
    """              {gameType === "mahjong" && (
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Level</label>
                  <Select value={mahjongLevel} onValueChange={(value) => setMahjongLevel(value as MahjongLevel)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{mahjongLevels.map((level) => <SelectItem key={level} value={level}>{MAHJONG_LEVELS[level].label} · {MAHJONG_LEVELS[level].tiles} tiles · {MAHJONG_LEVELS[level].hints} hints · {MAHJONG_LEVELS[level].mode === "baby" ? "Kids" : "Adult"}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}

              {gameType === "odd-images" && (""")

# 15. tab union
rep('tab === "memory-order" || tab === "rubiks" ? tab : "recent";',
    'tab === "memory-order" || tab === "mahjong" || tab === "rubiks" ? tab : "recent";')

# 16. useQuery after snake query
rep("""  const { data: oddImageChallenges, isLoading: oddImageLoading } = useQuery<OddImageChallengeDetail[]>({""",
    """  const { data: mahjongChallenges, isLoading: mahjongLoading } = useQuery<MahjongChallengeDetail[]>({
    queryKey: ["mahjong-challenges", profileId],
    queryFn: () => customFetch<MahjongChallengeDetail[]>(`/api/mahjong-challenges/for/${profileId}`),
    enabled: !!profileId,
    refetchInterval: 10000,
  });

  const { data: oddImageChallenges, isLoading: oddImageLoading } = useQuery<OddImageChallengeDetail[]>({""")

# 17. respondMahjongMutation after respondSnakeMutation
rep("""    onError: (error: Error) => { setRespondingId(null); toast.error(error.message || "Failed to respond to challenge"); },
  });

  const respondOddImageMutation = useMutation({""",
    """    onError: (error: Error) => { setRespondingId(null); toast.error(error.message || "Failed to respond to challenge"); },
  });

  const respondMahjongMutation = useMutation({
    mutationFn: ({ id, action }: { id: number; action: "accept" | "decline" }) => customFetch<MahjongChallengeDetail & { gameId?: number }>(`/api/mahjong-challenges/${id}/respond`, { method: "PATCH", data: { profileId, action } }),
    onSuccess: (result, vars) => {
      queryClient.invalidateQueries({ queryKey: ["mahjong-challenges"] });
      setRespondingId(null);
      if (vars.action === "accept" && result.gameId) {
        setLocation(`/mahjong?play=1&challengeId=${result.id}&gameId=${result.gameId}&level=${result.level}&seed=${result.seed}`);
      } else if (vars.action === "decline") toast("Challenge declined.");
    },
    onError: (error: Error) => { setRespondingId(null); toast.error(error.message || "Failed to respond to challenge"); },
  });

  const respondOddImageMutation = useMutation({""")

# 18. handlers after handleSnakeRematch
rep("""  const handleOddImageAccept = useCallback((id: number) => { setRespondingId(id); respondOddImageMutation.mutate({ id, action: "accept" }); }, [respondOddImageMutation]);""",
    """  const handleMahjongAccept = useCallback((id: number) => { setRespondingId(id); respondMahjongMutation.mutate({ id, action: "accept" }); }, [respondMahjongMutation]);
  const handleMahjongDecline = useCallback((id: number) => { setRespondingId(id); respondMahjongMutation.mutate({ id, action: "decline" }); }, [respondMahjongMutation]);
  const handleMahjongPlay = useCallback((challenge: MahjongChallengeDetail) => {
    const gameId = challenge.challengerId === profileId ? challenge.challengerGameId : challenge.challengedGameId;
    if (gameId) setLocation(`/mahjong?play=1&challengeId=${challenge.id}&gameId=${gameId}&level=${challenge.level}&seed=${challenge.seed}`);
  }, [profileId, setLocation]);

  const handleMahjongRematch = useCallback((challenge: MahjongChallengeDetail) => {
    const isChallenger = challenge.challengerId === profileId;
    const opponentId = isChallenger ? challenge.challengedId : challenge.challengerId;
    if (!opponentId) {
      toast.error("This challenge no longer has an opponent.");
      return;
    }
    setRematchData({
      opponent: {
        id: opponentId,
        username: isChallenger ? challenge.challengedUsername : challenge.challengerUsername,
        avatar: isChallenger ? challenge.challengedAvatar : challenge.challengerAvatar,
        gems: 0,
      },
      gameType: "mahjong",
      mahjongLevel: challenge.level,
    });
    setShowNew(true);
  }, [profileId]);

  const handleOddImageAccept = useCallback((id: number) => { setRespondingId(id); respondOddImageMutation.mutate({ id, action: "accept" }); }, [respondOddImageMutation]);""")

# 19. aggregates
rep("""  const oddImagePending = oddImageChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengedId === profileId) ?? [];""",
    """  const mahjongPending = mahjongChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengedId === profileId) ?? [];
  const mahjongActive = mahjongChallenges?.filter((challenge) => challenge.status === "accepted") ?? [];
  const mahjongOutgoing = mahjongChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengerId === profileId) ?? [];
  const mahjongFinished = mahjongChallenges?.filter((challenge) => challenge.status === "completed" || challenge.status === "declined" || challenge.status === "expired") ?? [];
  const oddImagePending = oddImageChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengedId === profileId) ?? [];""")

# 20. alert + total
rep("  const oddImageAlert = oddImagePending.length",
    "  const mahjongAlert = mahjongPending.length + mahjongActive.filter((challenge) => (challenge.challengerId === profileId ? challenge.challengerPoints : challenge.challengedPoints) == null).length;\n  const oddImageAlert = oddImagePending.length")
rep("snakeAlert + oddImageAlert + memoryOrderAlert + rubiksAlert + quizAlert;",
    "snakeAlert + mahjongAlert + oddImageAlert + memoryOrderAlert + rubiksAlert + quizAlert;")

# 21. recentItems
rep('    ...(snakeChallenges ?? []).map((challenge) => ({ game: "snake" as const, createdAt: challenge.createdAt, challenge })),',
    '    ...(snakeChallenges ?? []).map((challenge) => ({ game: "snake" as const, createdAt: challenge.createdAt, challenge })),\n    ...(mahjongChallenges ?? []).map((challenge) => ({ game: "mahjong" as const, createdAt: challenge.createdAt, challenge })),')

# 22. renderRecentCard case
rep('''      case "odd-images":
        return <OddImageChallengeCard''',
    '''      case "mahjong":
        return <MahjongChallengeCard key={`mahjong-${item.challenge.id}`} challenge={item.challenge} myProfileId={profileId} onAccept={handleMahjongAccept} onDecline={handleMahjongDecline} onPlay={handleMahjongPlay} onRematch={handleMahjongRematch} isResponding={responding} />;
      case "odd-images":
        return <OddImageChallengeCard''')

# 23. recentHasData + isLoading
rep("snakeChallenges != null || oddImageChallenges != null",
    "snakeChallenges != null || mahjongChallenges != null || oddImageChallenges != null")
rep("jumbleLoading || snakeLoading || oddImageLoading",
    "jumbleLoading || snakeLoading || mahjongLoading || oddImageLoading")
rep('activeTab === "snake" ? snakeLoading : activeTab === "odd-images"',
    'activeTab === "snake" ? snakeLoading : activeTab === "mahjong" ? mahjongLoading : activeTab === "odd-images"')

# 24. tab list entry
rep('              ["snake", "Snake", snakeAlert],\n              ["odd-images", "Odd Images", oddImageAlert],',
    '              ["snake", "Snake", snakeAlert],\n              ["mahjong", "Mahjong Solitaire", mahjongAlert],\n              ["odd-images", "Odd Images", oddImageAlert],')

# 25. tab content — insert mahjong section after snake section
rep("""          {(!snakeChallenges || snakeChallenges.length === 0) && <Card><CardContent className="flex flex-col items-center gap-3 pb-10 pt-10 text-center"><LayoutGrid className="h-12 w-12 text-muted-foreground/30"/><p className="text-lg font-semibold">No Snake challenges yet</p><p className="max-w-xs text-sm text-muted-foreground">Challenge a player to eat the same food and compare points.</p><Button className="mt-2 gap-2 bg-green-600 hover:bg-green-700" onClick={openNewChallenge}><Swords className="h-4 w-4"/>Send a Snake challenge</Button></CardContent></Card>}
        </div>
      ) : activeTab === "odd-images" ? (""",
    """          {(!snakeChallenges || snakeChallenges.length === 0) && <Card><CardContent className="flex flex-col items-center gap-3 pb-10 pt-10 text-center"><LayoutGrid className="h-12 w-12 text-muted-foreground/30"/><p className="text-lg font-semibold">No Snake challenges yet</p><p className="max-w-xs text-sm text-muted-foreground">Challenge a player to eat the same food and compare points.</p><Button className="mt-2 gap-2 bg-green-600 hover:bg-green-700" onClick={openNewChallenge}><Swords className="h-4 w-4"/>Send a Snake challenge</Button></CardContent></Card>}
        </div>
      ) : activeTab === "mahjong" ? (
        <div className="space-y-6">
          {mahjongPending.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-yellow-400 animate-pulse"/>Waiting for you ({mahjongPending.length})</h2>{mahjongPending.map((challenge) => <MahjongChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleMahjongAccept} onDecline={handleMahjongDecline} onPlay={handleMahjongPlay} onRematch={handleMahjongRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {mahjongActive.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><div className="h-2 w-2 rounded-full bg-blue-400 animate-pulse"/>In Progress ({mahjongActive.length})</h2>{mahjongActive.map((challenge) => <MahjongChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleMahjongAccept} onDecline={handleMahjongDecline} onPlay={handleMahjongPlay} onRematch={handleMahjongRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {mahjongOutgoing.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><Clock className="h-3.5 w-3.5"/>Waiting for them ({mahjongOutgoing.length})</h2>{mahjongOutgoing.map((challenge) => <MahjongChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleMahjongAccept} onDecline={handleMahjongDecline} onPlay={handleMahjongPlay} onRematch={handleMahjongRematch} isResponding={respondingId === challenge.id}/>)}</section>}
          {mahjongFinished.length > 0 && <section className="space-y-3"><h2 className="text-xs font-bold uppercase tracking-widest text-foreground flex items-center gap-2 bg-card border rounded-lg px-3 py-1.5 w-fit shadow-sm"><CheckCircle2 className="h-3.5 w-3.5"/>Finished</h2>{mahjongFinished.map((challenge) => <MahjongChallengeCard key={challenge.id} challenge={challenge} myProfileId={profileId!} onAccept={handleMahjongAccept} onDecline={handleMahjongDecline} onPlay={handleMahjongPlay} onRematch={handleMahjongRematch} isResponding={false}/>)}</section>}
          {(!mahjongChallenges || mahjongChallenges.length === 0) && <Card><CardContent className="flex flex-col items-center gap-3 pb-10 pt-10 text-center"><Layers className="h-12 w-12 text-muted-foreground/30"/><p className="text-lg font-semibold">No Mahjong challenges yet</p><p className="max-w-xs text-sm text-muted-foreground">Challenge a player to clear the same tile layout and compare points.</p><Button className="mt-2 gap-2 bg-emerald-600 hover:bg-emerald-700" onClick={openNewChallenge}><Swords className="h-4 w-4"/>Send a Mahjong challenge</Button></CardContent></Card>}
        </div>
      ) : activeTab === "odd-images" ? (""")

# 26. copy updates
rep('"Create and join challenges for any of the fourteen games — Sudoku, Memory Match, Jigsaw, Word Search, Minesweeper, Slide Puzzle, 2048, Jumble Words, Snake, Odd Images, Memory Order, and Science, Maths & GK quizzes — compare scores, and compete with friends."',
    '"Create and join challenges for any of the fifteen games — Sudoku, Memory Match, Jigsaw, Word Search, Minesweeper, Slide Puzzle, 2048, Jumble Words, Snake, Odd Images, Memory Order, Mahjong Solitaire, and Science, Maths & GK quizzes — compare scores, and compete with friends."')
rep("Challenge another player in any game — Sudoku, Memory Match, Jigsaw, Word Search, Minesweeper, Slide Puzzle, 2048, Jumble Words, Snake, Odd Images, or the Science, Maths & GK quizzes. Winner takes 10 gems!",
    "Challenge another player in any game — Sudoku, Memory Match, Jigsaw, Word Search, Minesweeper, Slide Puzzle, 2048, Jumble Words, Snake, Odd Images, Memory Order, Mahjong Solitaire, or the Science, Maths & GK quizzes. Winner takes 10 gems!")
rep("select any game — Sudoku, Memory Match, Jigsaw, Word Search, Minesweeper, Slide Puzzle, 2048, Jumble Words, Snake, Odd Images, Memory Order, or a quiz — to challenge another player on the same puzzle or questions.",
    "select any game — Sudoku, Memory Match, Jigsaw, Word Search, Minesweeper, Slide Puzzle, 2048, Jumble Words, Snake, Odd Images, Memory Order, Mahjong Solitaire, or a quiz — to challenge another player on the same puzzle or questions.")

io.open(p, "w", encoding="utf-8").write(s)
print("done, delta:", len(s) - len(orig))
