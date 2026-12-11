import { useState } from "react";
import { Link } from "wouter";
import { ListChecks, Swords } from "lucide-react";
import { NewChallengeDialog } from "@/components/new-challenge-dialog";
import { ChallengeShareSheet } from "@/components/challenge-share-sheet";
import { challengeShareLabel, type GameType, type RematchData, type GameMode } from "@/lib/challenge-shared";

/**
 * "Challenge a friend" button for game home screens. Opens the shared
 * NewChallengeDialog preset to this game; the player can pick an opponent or
 * create a shareable challenge link.
 * Renders nothing for guests (profileId == null) since challenges need an account.
 */
export function ChallengeFriendButton({
  gameType,
  gameMode,
  profileId,
  settings,
  className,
}: {
  gameType: GameType;
  gameMode: string;
  profileId?: number | null;
  /** Preset options (difficulty/level/etc.) matching the home screen selection. */
  settings?: Omit<RematchData, "opponent" | "gameType">;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [share, setShare] = useState<{ token: string } | null>(null);

  if (!profileId) return null;

  const challengesHref = gameType === "jigsaw" ? "/jigsaw-challenges" : `/challenges?tab=${gameType}`;

  return (
    <>
      <div className="challenge-friend-actions flex items-stretch gap-2">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={
            (className ??
              "flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-primary/50 bg-card px-4 py-3 text-sm font-semibold text-primary transition-colors hover:border-primary/80 hover:bg-primary/5") +
            " challenge-friend-main min-w-0 flex-1"
          }
        >
          <Swords className="h-4 w-4 shrink-0" />
          <span className="min-w-0 text-center leading-tight">Challenge a friend</span>
        </button>
        <Link
          href={challengesHref}
          className="challenge-friend-list inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-border bg-card px-3 py-3 text-sm font-semibold text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
        >
          <ListChecks className="h-4 w-4" />
          <span className="hidden sm:inline">View challenges</span>
          <span className="sm:hidden">Challenges</span>
        </Link>
      </div>
      <NewChallengeDialog
        open={open}
        onClose={() => setOpen(false)}
        myProfileId={profileId}
        gameMode={gameMode as GameMode}
        initialGameType={gameType}
        lockGameType
        initialData={{ gameType, ...settings }}
        onShareCreated={(data) => setShare({ token: data.token })}
      />
      {share && (
        <ChallengeShareSheet
          open={true}
          onClose={() => setShare(null)}
          shareToken={share.token}
          label={challengeShareLabel(gameType)}
        />
      )}
    </>
  );
}
