import React from "react";
import { useQuery } from "@tanstack/react-query";
import { customFetch } from "@workspace/api-client-react";
import { ACHIEVEMENT_META, type AchievementMeta, type AchievementsData } from "@/lib/achievement-utils";
import { GAME_ICONS, gameIconColor } from "@/lib/game-icons";
import { Trophy, Gamepad2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { usePageMeta } from "@/components/page-meta";
import { BOLT_SORT_VISIBLE } from "@/lib/bolt-sort";

interface PublicProfileProps {
  profileId: string;
}

type PublicProfile = {
  id: number;
  username: string;
  avatar: string | null;
  displayName?: string | null;
  gems: number;
  xp?: number;
};

export default function PublicProfilePage({ profileId }: PublicProfileProps) {
  const id = parseInt(profileId);
  usePageMeta({
    title: "Player Profile & Achievements | Play Brain Games . Online",
    description:
      "View a public Play Brain Games . Online player profile, achievements, and puzzle progress.",
    path: `/player/${profileId}`,
  });

  const { data: profile, isLoading: profileLoading, isError: profileError } = useQuery<PublicProfile>({
    queryKey: [`/api/profiles/${id}`],
    queryFn: () => customFetch<PublicProfile>(`/api/profiles/${id}`),
    enabled: !isNaN(id),
  });

  const { data: achievements, isLoading: achievementsLoading } = useQuery<AchievementsData>({
    queryKey: [`/api/achievements/${id}`],
    queryFn: () => customFetch<AchievementsData>(`/api/achievements/${id}`),
    enabled: !isNaN(id),
  });

  const isLoading = profileLoading || achievementsLoading;

  if (isNaN(id) || profileError) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto">
            <Trophy className="w-8 h-8 text-muted-foreground" />
          </div>
          <h1 className="text-xl font-bold">Player not found</h1>
          <p className="text-sm text-muted-foreground">This profile doesn't exist or has been removed.</p>
          <Link href="/">
            <Button className="gap-2">
              <Gamepad2 className="w-4 h-4" />
              Back to Play Brain Games . Online
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const unlockedAchievements = achievements
    ? ACHIEVEMENT_META.filter((m) => achievements[m.id]?.unlocked)
    : [];

  const PUBLIC_GAME_ORDER: { game: AchievementMeta["game"]; label: string }[] = [
    { game: "sudoku", label: "Sudoku" },
    { game: "memory", label: "Memory Match" },
    { game: "jigsaw", label: "Jigsaw" },
    { game: "word-search", label: "Word Search" },
    { game: "minesweeper", label: "Minesweeper" },
    { game: "slide-puzzle", label: "Slide Puzzle" },
    { game: "game-2048", label: "2048" },
    { game: "jumble", label: "Jumble Words" },
    { game: "snake", label: "Snake" },
    { game: "maze", label: "Maze" },
    { game: "pipe-connect", label: "Pipe Connect" },
    { game: "ball-roll", label: "Ball Roll" },
    { game: "maths-operator", label: "Maths Operator" },
    { game: "light-connect", label: "Light Connect" },
    { game: "aptitude", label: "Aptitude" },
    { game: "box-push", label: "Box Push" },
    { game: "liquid-tube", label: "Liquid Tube" },
    { game: "ball-sort", label: "Ball Sort" },
    { game: "number-sums", label: "Number Sums" },
    { game: "nonogram", label: "Nonogram" },
    { game: "find-number", label: "Find the Number" },
    { game: "solitaire", label: "Solitaire" },
    { game: "spider", label: "Spider Solitaire" },
    { game: "freecell", label: "FreeCell Solitaire" },
    { game: "pyramid", label: "Pyramid Solitaire" },
    { game: "tripeaks", label: "Tripeaks Solitaire" },
    { game: "crescent", label: "Crescent Solitaire" },
    { game: "color-loops", label: "Color Loops" },
    { game: "color-fill", label: "Color Fill" },
    { game: "color-balls", label: "Color Balls" },
    { game: "tens", label: "Tens" },
    { game: "shikaku", label: "Shikaku" },
    { game: "crossword", label: "Crossword" },
    { game: "number-search", label: "Number Search" },
    { game: "number-path", label: "Number Path" },
    { game: "color-connect", label: "Color Connect" },
    { game: "mastermind", label: "Mastermind" },
    { game: "typing-rush", label: "Typing Rush" },
    { game: "ring-sort", label: "Ring Sort" },
    { game: "traffic-jam", label: "Traffic Jam" },
    { game: "parking-lot", label: "Parking Lot" },
    { game: "animal-escape", label: "Animal Escape" },
    ...(BOLT_SORT_VISIBLE ? [{ game: "bolt-sort", label: "Bolt Sort" } as const] : []),
    { game: "odd-images", label: "Odd Images" },
    { game: "memory-order", label: "Memory Order" },
    { game: "mahjong", label: "Mahjong Solitaire" },
    { game: "science-quiz", label: "Science Quiz" },
    { game: "maths-quiz", label: "Maths Quiz" },
    { game: "gk-quiz", label: "GK Quiz" },
  ];
  const achievementGroups = PUBLIC_GAME_ORDER
    .map(({ game, label }) => ({ game, label, items: unlockedAchievements.filter((a) => a.game === game) }))
    .filter((group) => group.items.length > 0);
  const displayName = profile?.displayName || profile?.username;

  return (
    <div className="public-profile-page max-w-2xl md:max-w-3xl lg:max-w-6xl mx-auto px-4 pt-4 pb-10 space-y-8">
      {/* ── Profile header ── */}
      <div className="public-profile-header text-center space-y-4 bg-card rounded-2xl px-5 py-6 border border-border">
        {isLoading ? (
          <div className="public-profile-avatar w-24 h-24 rounded-full bg-muted animate-pulse mx-auto" />
        ) : profile?.avatar ? (
          <img
            src={profile.avatar}
            alt={displayName}
            className="public-profile-avatar w-24 h-24 rounded-full mx-auto object-cover ring-4 ring-amber-300/60 shadow-lg"
          />
        ) : (
          <div className="public-profile-avatar w-24 h-24 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-4xl font-bold text-white mx-auto shadow-lg ring-4 ring-amber-300/60">
            {displayName?.[0]?.toUpperCase() ?? "?"}
          </div>
        )}

        <div>
          {isLoading ? (
            <div className="h-8 w-40 bg-muted animate-pulse rounded mx-auto" />
          ) : (
            <h1 className="public-profile-name text-2xl font-bold tracking-tight break-words">{displayName}</h1>
          )}
          <p className="text-sm text-muted-foreground mt-1">
            {isLoading ? (
              <span className="inline-block h-4 w-24 bg-muted animate-pulse rounded" />
            ) : (
              <>
                {unlockedAchievements.length} achievement
                {unlockedAchievements.length !== 1 ? "s" : ""} unlocked
              </>
            )}
          </p>
        </div>
      </div>

      {/* ── Achievement grid ── */}
      {isLoading ? (
        <div className="public-profile-achievement-grid grid grid-cols-2 sm:grid-cols-3 gap-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-28 rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : unlockedAchievements.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <Trophy className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p className="font-medium">No achievements yet</p>
          <p className="text-sm mt-1">Play some games to earn badges!</p>
        </div>
      ) : (
        <div className="space-y-6">
          {achievementGroups.map(({ game, label, items }) => {
            const GameIcon = GAME_ICONS[game] ?? Trophy;
            const iconColor = gameIconColor(game);
            return (
              <section key={game}>
                <div className="public-profile-section-title flex items-center gap-1.5 mb-3 bg-card border border-border rounded-lg px-3 py-1.5 w-fit max-w-full">
                  <GameIcon className={`w-3.5 h-3.5 ${iconColor}`} />
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground break-words">
                    {label}
                  </h2>
                </div>
                <div className="public-profile-achievement-grid grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {items.map((a) => (
                    <AchievementCard key={a.id} emoji={a.emoji} title={a.title} description={a.description} />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* ── CTA ── */}
      <div className="public-profile-cta bg-card border border-border rounded-2xl px-5 py-5 text-center space-y-3">
        <p className="text-sm font-semibold">No account needed to play</p>
        <p className="text-sm text-muted-foreground">
          Play as a guest on this device. Your progress is saved here automatically; sign in is only needed to sync across devices.
        </p>
        <Link href="/">
          <Button size="lg" className="w-full gap-2 rounded-xl whitespace-normal h-auto py-2 leading-tight">
            <Gamepad2 className="w-4 h-4" />
            Play without signing in →
          </Button>
        </Link>
      </div>
    </div>
  );
}

function AchievementCard({
  emoji,
  title,
  description,
}: {
  emoji: string;
  title: string;
  description: string;
}) {
  return (
    <div className="public-profile-achievement-card rounded-xl border bg-card p-4 flex flex-col items-center gap-2 text-center shadow-sm hover:shadow-md transition-shadow">
      <span className="text-3xl leading-none">{emoji}</span>
      <div>
        <p className="text-sm font-semibold leading-tight">{title}</p>
        <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">{description}</p>
      </div>
    </div>
  );
}
