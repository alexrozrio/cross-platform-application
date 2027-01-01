import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "wouter";
import { useResumeSearch } from "@/hooks/use-resume-search";
import { customFetch, useGetProfile } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { useSound } from "@/hooks/use-sound";
import { usePageMeta } from "@/components/page-meta";
import { RubiksScene } from "@/components/rubiks-scene";
import { RUBIKS_LEVELS, isRubiksPuzzle, puzzleForDifficulty, type RubiksPuzzle } from "@/lib/rubiks";
import { getActiveRubiksGame, getRubiksHistory, recordRubiksCompletion, saveActiveRubiksGame, summarizeRubiksStats } from "@/lib/rubiks-stats";
import { useInterstitialAfterGame } from "@/lib/interstitial-ads";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { ArrowLeft, BarChart2, BookOpen, Clock, Flame, Gem, Home, Keyboard, RotateCcw, Scroll, Trophy, Volume2, VolumeX, Zap } from "lucide-react";
import { GameCover } from "@/components/game-cover";
import { GamePageHeader } from "@/components/game-page-header";
import { MobileContentDisclosure } from "@/components/mobile-content-disclosure";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FavoriteButton } from "@/components/favorite-button";
import { DailyChallengePlayNav } from "@/components/daily-challenge-play-nav";
import { LevelTierIcon } from "@/components/level-tier-icon";
import { ChallengeFriendButton } from "@/components/challenge-friend-button";
import { AchievementUnlockInline } from "@/components/achievement-inline-unlock";

interface CompleteResult {
  points: number; xpEarned: number; gemsEarned: number;
  elapsedSeconds: number; moves: number; won: boolean; isPersonalBest?: boolean;
}
interface ChallengeDetail {
  id: number; puzzle: RubiksPuzzle; scrambleSeed: number; status: string;
  challengerId: number; challengedId: number;
  challengerGameId: number | null; challengedGameId: number | null;
  challengerUsername: string; challengedUsername: string;
  challengerPoints: number | null; challengedPoints: number | null;
  challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null;
}

function fmtTime(sec: number) {
  const m = Math.floor(sec / 60), s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export default function RubiksPage() {
  usePageMeta({
    title: "Play Rubik's Cube Online — 2×2, 3×3, Pyraminx & 4×4 | Play Brain Games",
    description: "Solve the Rubik's Cube, Pyraminx, Pocket Cube and Rubik's Revenge online. Timed solves, daily challenges and duels.",
    path: "/rubiks",
  });
  const [, setLocation] = useLocation();
  const { search, resumeNonce, requestResume } = useResumeSearch();
  const params = useMemo(() => new URLSearchParams(search), [search]);
  const { profileId, isSignedIn } = useAuth();
  const { data: profile } = useGetProfile(profileId as number);
  const sounds = useSound(profile?.soundEnabled);
  const soundsRef = useRef(sounds);
  useEffect(() => { soundsRef.current = sounds; });

  const [game, setGame] = useState<{ id: number; puzzle: RubiksPuzzle; scrambleSeed: number } | null>(null);
  const [challenge, setChallenge] = useState<ChallengeDetail | null>(null);
  const [dailyInfo, setDailyInfo] = useState<{ date: string; puzzle: RubiksPuzzle; scrambleSeed: number } | null>(null);
  const [moves, setMoves] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [status, setStatus] = useState<"select" | "loading" | "playing" | "done">("select");
  useInterstitialAfterGame(status === "done", status === "playing");
  const [result, setResult] = useState<CompleteResult | null>(null);
  const startRef = useRef<number>(0);
  const completedRef = useRef(false);
  const [activeGame, setActiveGame] = useState(() => getActiveRubiksGame(profileId));
  const [infoModal, setInfoModal] = useState<"rules" | "controls" | "backstory" | null>(null);
  const stats = useMemo(() => summarizeRubiksStats(getRubiksHistory(profileId)), [profileId]);

  // ── boot: resolve what to play ──────────────────────────────────────────
  useEffect(() => {
    let cancelled = false;
    const gameIdParam = params.get("gameId");
    const challengeIdParam = params.get("challengeId");
    const puzzleParam = params.get("puzzle");
    const dailyParam = params.get("daily");

    async function boot() {
      setStatus("loading");
      try {
        if (challengeIdParam) {
          const ch = await customFetch<ChallengeDetail>(`/api/rubiks-challenges/${challengeIdParam}`);
          if (cancelled) return;
          const myGameId = ch.challengerId === profileId ? ch.challengerGameId : ch.challengedId === profileId ? ch.challengedGameId : null;
          if (!myGameId) { toast.error("This challenge isn't for your account."); setStatus("select"); return; }
          setChallenge(ch);
          setGame({ id: myGameId, puzzle: ch.puzzle, scrambleSeed: ch.scrambleSeed });
          setStatus("playing");
          return;
        }
        const isDailyParam = dailyParam === "1" || (dailyParam != null && /^\d{4}-\d{2}-\d{2}$/.test(dailyParam));
        if (isDailyParam) {
          const cfg = await customFetch<{ date: string; puzzle: RubiksPuzzle; scrambleSeed: number }>(`/api/rubiks-daily-challenge${dailyParam !== "1" ? `?date=${dailyParam}` : ""}`);
          if (cancelled) return;
          const created = await customFetch<{ id: number; scrambleSeed: number }>("/api/rubiks-games", {
            method: "POST",
            body: JSON.stringify({ profileId: profileId ?? undefined, puzzle: cfg.puzzle, scrambleSeed: cfg.scrambleSeed, dailyDate: cfg.date }),
          });
          if (cancelled) return;
          setDailyInfo(cfg);
          setGame({ id: created.id, puzzle: cfg.puzzle, scrambleSeed: created.scrambleSeed });
          setStatus("playing");
          return;
        }
        if (gameIdParam) {
          // resume an existing server game by id — fetch not exposed; rely on local active record
          const active = getActiveRubiksGame(profileId);
          if (active && String(active.gameId) === gameIdParam) {
            setGame({ id: active.gameId, puzzle: active.puzzle, scrambleSeed: active.scrambleSeed });
            setStatus("playing");
            return;
          }
        }
        const resume = params.get("resume");
        if (resume === "1" && activeGame) {
          setGame({ id: activeGame.gameId, puzzle: activeGame.puzzle, scrambleSeed: activeGame.scrambleSeed });
          setStatus("playing");
          return;
        }
        if (isRubiksPuzzle(puzzleParam)) {
          const created = await customFetch<{ id: number; scrambleSeed: number }>("/api/rubiks-games", {
            method: "POST",
            body: JSON.stringify({ profileId: profileId ?? undefined, puzzle: puzzleParam }),
          });
          if (cancelled) return;
          setGame({ id: created.id, puzzle: puzzleParam, scrambleSeed: created.scrambleSeed });
          setStatus("playing");
          return;
        }
        setStatus("select");
      } catch {
        if (!cancelled) { toast.error("Could not start the puzzle."); setStatus("select"); }
      }
    }
    void boot();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, resumeNonce]);

  // timer
  useEffect(() => {
    if (status !== "playing") return;
    startRef.current = Date.now();
    const t = window.setInterval(() => setElapsed(Math.floor((Date.now() - startRef.current) / 1000)), 500);
    return () => window.clearInterval(t);
  }, [status, game?.id]);

  const startPuzzle = useCallback(async (puzzle: RubiksPuzzle) => {
    setStatus("loading");
    try {
      const created = await customFetch<{ id: number; scrambleSeed: number }>("/api/rubiks-games", {
        method: "POST",
        body: JSON.stringify({ profileId: profileId ?? undefined, puzzle }),
      });
      setMoves(0);
      setResult(null);
      completedRef.current = false;
      setGame({ id: created.id, puzzle, scrambleSeed: created.scrambleSeed });
      saveActiveRubiksGame({ gameId: created.id, puzzle, scrambleSeed: created.scrambleSeed, startedAt: Date.now() }, profileId);
      setActiveGame(getActiveRubiksGame(profileId));
      setStatus("playing");
      soundsRef.current.click();
    } catch {
      toast.error("Could not start the puzzle.");
      setStatus("select");
    }
  }, [profileId]);

  const handleSolved = useCallback(async () => {
    if (!game || completedRef.current) return;
    completedRef.current = true;
    soundsRef.current.complete();
    const secs = Math.max(1, Math.floor((Date.now() - startRef.current) / 1000));
    setElapsed(secs);
    setStatus("done");
    saveActiveRubiksGame(null, profileId);
    setActiveGame(null);
    try {
      const res = await customFetch<CompleteResult>(`/api/rubiks-games/${game.id}/complete`, {
        method: "POST",
        body: JSON.stringify({ elapsedSeconds: secs, moves, won: true }),
      });
      setResult(res);
      recordRubiksCompletion(profileId, game.puzzle, secs, moves, res.points);
    } catch {
      recordRubiksCompletion(profileId, game.puzzle, secs, moves, 0);
      toast.error("Solved! But saving your score failed — check your connection.");
    }
  }, [game, moves, profileId]);

  const level = game ? RUBIKS_LEVELS.find((l) => l.puzzle === game.puzzle) ?? null : null;

  const infoDialogs = (
    <>
    <Dialog open={infoModal === "rules"} onOpenChange={(open) => !open && setInfoModal(null)}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><BookOpen className="h-5 w-5 text-rose-600" /> Rules</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
          <p>Restore every face of the cube to a single solid color.</p>
          <ul className="list-none space-y-2">
            {[
              "Pick a puzzle — 2×2, 3×3, Pyraminx, or 4×4.",
              "Drag on a face to twist it, or use the on-screen arrows.",
              "The timer starts when the scramble finishes.",
              "Fewer moves and faster times earn more points, XP, and gems.",
              "The puzzle is solved when every visible face is one color.",
            ].map((rule, index) => (
              <li key={rule} className="flex gap-2">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-rose-500/10 text-xs font-bold text-rose-700 dark:text-rose-300">{index + 1}</span>
                <span>{rule}</span>
              </li>
            ))}
          </ul>
        </div>
      </DialogContent>
    </Dialog>

    {/* Controls modal */}
    <Dialog open={infoModal === "controls"} onOpenChange={(open) => !open && setInfoModal(null)}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Keyboard className="h-5 w-5 text-rose-600" /> Controls</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 text-sm text-muted-foreground">
          <p>Mouse / Touch:</p>
          <ul className="list-none space-y-1.5">
            {[
              ["Drag on a face", "Twist that face"],
              ["Arrow buttons", "Rotate your view of the cube"],
              ["Tap a face", "Quick quarter turn"],
              ["Pinch / scroll", "Zoom in and out"],
            ].map(([action, result]) => (
              <li key={action} className="flex justify-between gap-4"><span>{action}</span><span className="text-right font-medium text-foreground">{result}</span></li>
            ))}
          </ul>
        </div>
      </DialogContent>
    </Dialog>

    {/* Backstory modal */}
    <Dialog open={infoModal === "backstory"} onOpenChange={(open) => !open && setInfoModal(null)}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Scroll className="h-5 w-5 text-rose-600" /> Backstory</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
          <p>
            The Rubik's Cube was invented in 1974 by Hungarian sculptor and
            professor Ernő Rubik. He wanted a model to explain 3D movement
            to his students — and ended up creating the best-selling toy in
            history.
          </p>
          <p>
            Speedcubers later developed hundreds of algorithms that solve
            the cube in seconds. This game keeps that challenge friendly:
            four puzzle sizes, daily shared scrambles, and duels against
            friends.
          </p>
        </div>
      </DialogContent>
    </Dialog>
    </>
  );

  // ── select screen ────────────────────────────────────────────────────────
  if (status === "select" || status === "loading") {
    return (
      <main className="mx-auto flex w-full max-w-lg md:max-w-2xl lg:max-w-6xl flex-col gap-4 px-3 pb-6 pt-3 sm:gap-5 sm:px-5 sm:pt-4">
        <GamePageHeader
          title="Rubik's Cube"
          subtitle={profile ? `Welcome back, ${profile.username}` : "Twist, turn and solve — beat the clock."}
          backLabel="Home"
          onBack={() => setLocation("/")}
          gameId="rubiks"
          className="border-rose-200/80 bg-gradient-to-br from-rose-50 via-white to-red-50 shadow-rose-500/10 dark:border-rose-800/60 dark:from-rose-950/60 dark:via-card dark:to-red-950/60"
          onHelp={() => setInfoModal("rules")}
        />

        {activeGame && (
          <button
            onClick={() => requestResume(`/rubiks?resume=1`)}
            className="flex w-full items-center gap-3 rounded-xl border-2 border-rose-300/60 bg-card px-3 py-2.5 text-left transition hover:bg-rose-50 dark:border-rose-800/50 dark:hover:bg-rose-950/30 sm:px-4 sm:py-3"
          >
            <RotateCcw className="h-4 w-4 shrink-0 text-rose-600" />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-rose-700 dark:text-rose-300">Resume {RUBIKS_LEVELS.find((l) => l.puzzle === activeGame.puzzle)?.name ?? activeGame.puzzle}</span>
              <span className="block text-xs text-muted-foreground">Pick up where you left off</span>
            </span>
            <span className="text-lg text-rose-600">→</span>
          </button>
        )}

        {/* Hero card — puzzle picker */}
        <div className="grid gap-3 sm:gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="relative isolate overflow-hidden rounded-2xl border-2 border-rose-200/80 bg-gradient-to-br from-white via-rose-50 to-red-50 p-3 shadow-xl shadow-rose-500/10 dark:border-rose-800/50 dark:from-card dark:via-rose-950/35 dark:to-red-950/40 sm:p-5">
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-rose-400 via-red-400 to-orange-400" />
          <div className="relative z-10 mb-4 hidden items-center gap-3 rounded-xl border border-rose-200/70 bg-white/65 px-3 py-3 dark:border-rose-800/50 dark:bg-slate-950/20 sm:flex">
            <GameCover game="rubiks" className="h-12 w-12 shrink-0 rounded-xl object-cover ring-1 ring-black/5 dark:ring-white/10" />
            <div className="min-w-0 flex-1">
              <h2 className="font-serif text-lg font-bold">Ready to twist?</h2>
              <p className="text-xs leading-relaxed text-muted-foreground">Pick a puzzle and solve it against the clock. Four cubes, four temperaments.</p>
            </div>
            <button
              type="button"
              onClick={sounds.toggle}
              aria-label={sounds.enabled ? "Mute sounds" : "Enable sounds"}
              title={sounds.enabled ? "Mute sounds" : "Enable sounds"}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-muted-foreground transition hover:bg-muted hover:text-foreground"
            >
              {sounds.enabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>
          </div>
          <p className="relative z-10 mb-2 hidden text-xs font-semibold uppercase tracking-widest text-rose-700 dark:text-rose-300 sm:block">Choose Puzzle</p>
          <div className="relative z-10 grid grid-cols-2 gap-2 sm:gap-2.5">
            {RUBIKS_LEVELS.map((l) => {
              const best = stats.bestTimes[l.puzzle];
              return (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => void startPuzzle(l.puzzle)}
                  disabled={status === "loading"}
                  className="group flex min-h-[72px] sm:min-h-[92px] flex-col items-center justify-center gap-1 rounded-2xl border-2 border-rose-200/80 bg-gradient-to-br from-rose-50 to-red-50 p-2 text-center shadow-sm transition-all hover:-translate-y-0.5 hover:border-rose-400 hover:shadow-md active:scale-[0.98] disabled:opacity-60 dark:border-rose-800/60 dark:from-rose-950/45 dark:to-red-950/40"
                >
                  <span className="grid h-8 w-8 place-items-center rounded-xl bg-rose-500/10 text-rose-600 group-hover:bg-rose-500/20 sm:h-9 sm:w-9"><LevelTierIcon label={l.label} /></span>
                  <span className="text-sm font-bold leading-tight">{l.name}</span>
                  <span className="text-[10px] leading-tight text-muted-foreground">
                    {l.tagline}{best !== undefined ? ` · Best ${fmtTime(best)}` : ""}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
        <div className="flex min-w-0 flex-col gap-4 sm:gap-5">

        {/* Quick links — Stats & Leaderboard */}
        <div className="game-home-actions grid grid-cols-2 gap-3 lg:grid-cols-1">
          <button
            onClick={() => setLocation("/profile?tab=rubiks")}
            className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left sm:p-3 transition hover:border-rose-300 hover:bg-muted/50"
          >
            <BarChart2 className="h-5 w-5 shrink-0 text-rose-600" />
            <span><span className="block text-sm font-semibold">My Stats</span><span className="hidden text-xs text-muted-foreground sm:block">Solves &amp; best times</span></span>
          </button>
          <button
            onClick={() => setLocation("/leaderboard/rubiks")}
            className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left sm:p-3 transition hover:border-rose-300 hover:bg-muted/50"
          >
            <Trophy className="h-5 w-5 shrink-0 text-rose-600" />
            <span><span className="block text-sm font-semibold">Leaderboard</span><span className="hidden text-xs text-muted-foreground sm:block">Fastest solvers</span></span>
          </button>
        </div>

        {/* Daily challenge banner */}
        <button
          onClick={() => window.location.assign("/rubiks?daily=1")}
          className="flex w-full items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-left transition hover:bg-rose-100 sm:px-4 sm:py-3 dark:border-rose-800/40 dark:bg-rose-950/40 dark:hover:bg-rose-950/30"
        >
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-rose-100 text-rose-500 dark:bg-rose-900/30"><Flame className="h-4 w-4 sm:h-5 sm:w-5" /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold">Daily Challenge</span>
            <span className="block text-xs text-muted-foreground">One puzzle a day for everyone — climb the daily leaderboard</span>
          </span>
          <span className="text-rose-400">→</span>
        </button>

        {/* Info links */}
        <ChallengeFriendButton
          gameType={"rubiks"}
          gameMode={profile?.gameMode ?? "4all"}
          profileId={profileId}
        />
        <div className="home-info-links flex items-center justify-center gap-6 lg:gap-3 rounded-xl border border-border bg-card px-4 py-2.5">
          <button onClick={() => setInfoModal("rules")} className="flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"><BookOpen className="h-3.5 w-3.5" /> Rules</button>
          <span className="text-border">·</span>
          <button onClick={() => setInfoModal("controls")} className="flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"><Keyboard className="h-3.5 w-3.5" /> Controls</button>
          <span className="text-border">·</span>
          <button onClick={() => setInfoModal("backstory")} className="flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"><Scroll className="h-3.5 w-3.5" /> Backstory</button>
        </div>

        </div>
        </div>
        <MobileContentDisclosure
          id="rubiks-guidance"
          title="More Rubik's Cube guidance"
          className="rounded-2xl border border-rose-400/25 bg-card p-5 sm:p-6"
        >
          <section className="space-y-4">
            <div>
              <h2 className="font-serif text-xl font-bold text-foreground">How to solve a twisty puzzle</h2>
              <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
                Each puzzle starts scrambled. Turn faces until every side shows a single solid color. Learn a few beginner algorithms and repeat them — most solves are the same sequences applied in different places.
              </p>
            </div>
            <div className="grid gap-4 text-sm leading-relaxed text-muted-foreground sm:grid-cols-2">
              <article>
                <h3 className="font-semibold text-foreground">Start with the cross</h3>
                <p className="mt-1">On the 3×3 and 4×4, solve one face's edge pieces first (the white cross), then the corners. Pyraminx and Pocket Cube use the same idea with fewer pieces.</p>
              </article>
              <article>
                <h3 className="font-semibold text-foreground">Algorithms beat memorizing moves</h3>
                <p className="mt-1">A short sequence like R U R' U' fixes a pair of pieces wherever they are. Practice one algorithm until it is automatic, then add the next layer.</p>
              </article>
              <article>
                <h3 className="font-semibold text-foreground">Faster is not always better</h3>
                <p className="mt-1">Smooth, confident turns score better than frantic scrambling. Pause, look at the whole cube, then commit to a sequence.</p>
              </article>
              <article>
                <h3 className="font-semibold text-foreground">Daily and duels are seeded</h3>
                <p className="mt-1">The daily challenge and head-to-head duels scramble the same puzzle for everyone — your time and move count decide the winner.</p>
              </article>
            </div>
          </section>
        </MobileContentDisclosure>

        {/* Rules modal */}

        {infoDialogs}


      </main>
    );
  }

  if (!game || !level) return null;

  // ── game screen ──────────────────────────────────────────────────────────
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-3 px-3 pt-2 pb-4">
      <div className="flex items-center justify-between gap-2">
        <button onClick={() => setLocation("/rubiks")} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Puzzles
        </button>
        <div className="flex items-center gap-3 text-sm font-semibold">
          <span className="rounded-full bg-muted px-3 py-1">{level.name}</span>
          <span className="flex items-center gap-1"><Zap className="h-4 w-4 text-amber-500" />{moves} moves</span>
          <span className="flex items-center gap-1"><Clock className="h-4 w-4 text-sky-500" />{status === "done" ? fmtTime(elapsed) : fmtTime(elapsed)}</span>
          <FavoriteButton gameId={"rubiks"} className="shrink-0" />
          <button
            type="button"
            onClick={sounds.toggle}
            aria-label={sounds.enabled ? "Mute sounds" : "Enable sounds"}
            title={sounds.enabled ? "Mute sounds" : "Enable sounds"}
            className="grid h-8 w-8 place-items-center rounded-lg text-muted-foreground transition hover:bg-muted hover:text-foreground"
          >
            {sounds.enabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {challenge && (
        <div className="rounded-xl border border-amber-300/60 bg-amber-50 px-4 py-2 text-sm dark:border-amber-800 dark:bg-amber-950/30">
          <Trophy className="mr-1 inline h-4 w-4 text-amber-600" />
          Duel vs <b>{challenge.challengerId === profileId ? challenge.challengedUsername : challenge.challengerUsername}</b>
          {challenge.challengerPoints != null && challenge.challengedPoints != null && (
            <span className="ml-2 text-muted-foreground">— them {challenge.challengerPoints} pts · you {challenge.challengedPoints ?? "…"} pts</span>
          )}
        </div>
      )}
      {dailyInfo && (
        <div className="rounded-xl border border-orange-300/60 bg-orange-50 px-4 py-2 text-sm dark:border-orange-800 dark:bg-orange-950/30">
          <Trophy className="mr-1 inline h-4 w-4 text-orange-600" /> Today's daily challenge
        </div>
      )}

      <div className="relative h-[62vh] min-h-[380px] w-full overflow-hidden rounded-2xl border bg-gradient-to-b from-slate-100 to-slate-200 dark:from-slate-900 dark:to-slate-950">
        {status === "playing" || status === "done" ? (
          <RubiksScene
            key={`${game.id}:${game.scrambleSeed}`}
            puzzle={game.puzzle}
            seed={game.scrambleSeed}
            interactive={status === "playing"}
            onUserMove={() => { setMoves((m) => m + 1); soundsRef.current.note(); }}
            onSolved={() => void handleSolved()}
            className="h-full w-full"
          />
        ) : (
          <div className="flex h-full items-center justify-center"><Skeleton className="h-full w-full" /></div>
        )}
        {status === "done" && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-sm">
            <Card className="mx-4 w-full max-w-sm text-center">
              <CardHeader><CardTitle className="text-2xl">Solved! 🎉</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-center gap-6 text-sm">
                  <span><Clock className="mr-1 inline h-4 w-4" />{fmtTime(elapsed)}</span>
                  <span><Zap className="mr-1 inline h-4 w-4" />{moves} moves</span>
                </div>
                {result && (
                  <div className="space-y-1 rounded-lg bg-muted p-3 text-sm">
                    <p className="font-bold text-primary">+{result.points} pts{result.isPersonalBest ? " · Personal best!" : ""}</p>
                    <p className="flex items-center justify-center gap-1 text-muted-foreground"><Gem className="h-3.5 w-3.5 text-cyan-500" />+{result.gemsEarned} gems · +{result.xpEarned} XP</p>
                  </div>
                )}
                <AchievementUnlockInline />
                {dailyInfo && <DailyChallengePlayNav dailyDate={dailyInfo.date} endpoint="/api/rubiks-daily-challenge" hrefFor={(c) => `/rubiks?daily=${c.date}`} />}
                {!dailyInfo && !challenge && (
                  <Button variant="outline" className="w-full gap-2" onClick={() => window.location.assign("/rubiks?daily=1")}>
                    <Flame className="h-4 w-4" /> Try today&apos;s daily challenge
                  </Button>
                )}
                <div className="flex gap-2">
                  <Button variant="outline" className="flex-1" onClick={() => setLocation("/rubiks")}>Back</Button>
                  <Button className="flex-1" onClick={() => { setGame(null); setStatus("select"); setLocation("/rubiks"); }}>Play again</Button>
                </div>
                <Button variant="ghost" size="sm" className="w-full gap-1.5" onClick={() => setLocation("/")}><Home className="h-4 w-4" /> Home</Button>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
      <p className="text-center text-xs text-muted-foreground">Drag on a face to twist it · use the arrows to rotate the view · tap a face for a quick turn · pinch or scroll to zoom</p>
      {infoDialogs}
    </div>
  );
}
