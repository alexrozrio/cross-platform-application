import { Link } from "wouter";
import { ArrowLeft, Clock3, Trophy } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { customFetch } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { usePageMeta } from "@/components/page-meta";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

type MazeLeaderboardEntry = {
  rank: number;
  profileId: number;
  username: string;
  avatar: string | null;
  points: number;
  score: number;
  elapsedSeconds: number;
};

export default function MazeLeaderboardPage() {
  const { profileId } = useAuth();
  const query = useQuery({
    queryKey: ["/api/maze-games/leaderboard"],
    queryFn: () => customFetch<MazeLeaderboardEntry[]>("/api/maze-games/leaderboard"),
    staleTime: 30_000,
  });
  usePageMeta({
    title: "Maze Leaderboard | Play Brain Games",
    description: "See the top Maze scores across all difficulty levels.",
    path: "/leaderboard/maze",
  });
  const formatTime = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

  return <main className="mx-auto w-full max-w-3xl space-y-5 px-4 pb-12 pt-3">
    <div className="space-y-3 rounded-2xl border bg-card px-5 py-4">
      <Link href="/maze" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft size={16} /> Maze</Link>
      <h1 className="flex items-center gap-2 font-serif text-3xl font-bold"><Trophy className="h-7 w-7 text-teal-600" /> Maze Leaderboard</h1>
      <p className="text-sm text-muted-foreground">Top scores across all difficulty levels.</p>
    </div>
    <Card><CardContent className="divide-y p-3">
      {query.isLoading ? Array.from({ length: 5 }, (_, index) => <Skeleton key={index} className="my-3 h-12 w-full" />)
        : query.isError ? <p className="py-6 text-center text-sm text-destructive">The Maze leaderboard could not be loaded. Please try again.</p>
          : query.data?.length ? query.data.map((entry) => <div key={entry.profileId} className={`flex items-center gap-3 py-3 ${entry.profileId === profileId ? "rounded-lg bg-primary/5 px-2" : ""}`}>
            <span className="grid h-9 w-9 place-items-center rounded-full bg-teal-100 text-sm font-bold text-teal-800 dark:bg-teal-900/40 dark:text-teal-200">{entry.rank}</span>
            <div className="min-w-0 flex-1"><Link href={`/player/${entry.profileId}`} className="truncate text-sm font-semibold hover:underline">{entry.username}{entry.profileId === profileId ? " (you)" : ""}</Link><p className="flex items-center gap-1 text-xs text-muted-foreground"><Clock3 size={12} />{formatTime(entry.elapsedSeconds)} · score {entry.score.toLocaleString()}</p></div>
            <div className="text-right"><p className="font-mono text-sm font-bold">{entry.points.toLocaleString()}</p><p className="text-xs text-muted-foreground">points</p></div>
          </div>)
            : <p className="py-6 text-center text-sm text-muted-foreground">No completed mazes yet. Be the first!</p>}
    </CardContent></Card>
  </main>;
}
