import React from "react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Trophy } from "lucide-react";
import { useLocation } from "wouter";
import { type AchievementMeta } from "@/lib/achievement-utils";
import { ShareAchievementButton } from "@/components/share-achievement";

interface AchievementUnlockModalProps {
  achievements: AchievementMeta[];
  onDismiss: () => void;
  profileId?: number | null;
}

export function AchievementUnlockModal({ achievements, onDismiss, profileId }: AchievementUnlockModalProps) {
  const [, setLocation] = useLocation();

  if (achievements.length === 0) return null;

  // Determine which stats tab to deep-link to based on the game type of new achievements
  const games = new Set(achievements.map((a) => a.game));
  const statsTab = games.size === 1
    ? games.has("memory") ? "memory" : games.has("jigsaw") ? "jigsaw" : games.has("word-search") ? "word-search" : games.has("number-search") ? "number-search" : games.has("number-path") ? "number-path" : games.has("color-connect") ? "color-connect" : games.has("mastermind") ? "mastermind" : games.has("typing-rush") ? "typing-rush" : games.has("minesweeper") ? "minesweeper" : games.has("slide-puzzle") ? "slide-puzzle" : games.has("odd-images") ? "odd-images" : games.has("memory-order") ? "memory-order" : games.has("mahjong") ? "mahjong" : games.has("science-quiz") ? "science-quiz" : games.has("maths-quiz") ? "maths-quiz" : games.has("gk-quiz") ? "gk-quiz" : "sudoku"
    : "sudoku";

  const handleViewAchievements = () => {
    onDismiss();
    setLocation(`/profile?tab=${statsTab}&section=achievements`);
  };

  const isSingle = achievements.length === 1;

  return (
    <Dialog open onOpenChange={(v) => { if (!v) onDismiss(); }}>
      <DialogContent
        className="z-[80] w-[calc(100vw-1rem)] max-w-sm max-h-[calc(100dvh-1rem)] p-0 overflow-hidden rounded-2xl border border-border shadow-2xl bg-card [&>button]:z-20 [&>button]:rounded-full [&>button]:bg-black/15 [&>button]:text-white/90 [&>button]:opacity-100 [&>button]:hover:bg-black/25 [&>button]:hover:text-white"
        overlayClassName="z-[70]"
      >
        <div className="max-h-[calc(100dvh-1rem)] overflow-y-auto overscroll-contain">
          <DialogTitle className="sr-only">
            {isSingle ? "Achievement Unlocked" : "Achievements Unlocked"}
          </DialogTitle>
          <DialogDescription className="sr-only">
            You have unlocked {isSingle ? "a new achievement" : `${achievements.length} new achievements`}.
          </DialogDescription>

          {/* Golden header */}
          <div className="relative bg-gradient-to-br from-yellow-400 to-amber-500 px-4 pt-6 pb-8 sm:px-6 sm:pt-8 sm:pb-10 text-center overflow-hidden">
            {/* Subtle dot pattern */}
            <div
              className="absolute inset-0 opacity-10 pointer-events-none"
              style={{
                backgroundImage:
                  "radial-gradient(circle, white 1px, transparent 1px)",
                backgroundSize: "20px 20px",
              }}
            />
            <div className="relative">
              <div className="flex justify-center mb-2 sm:mb-3">
                <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-white/20 flex items-center justify-center ring-4 ring-white/30">
                  <Trophy className="w-7 h-7 sm:w-8 sm:h-8 text-white drop-shadow" />
                </div>
              </div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                {isSingle ? "Achievement Unlocked!" : `${achievements.length} Achievements Unlocked!`}
              </h2>
              <p className="text-white/75 text-xs sm:text-sm mt-1">
                {isSingle ? "You've reached a new milestone!" : "You've reached multiple milestones!"}
              </p>
            </div>
          </div>

          {/* Achievement cards — float over header */}
          <div className="relative z-10 px-4 sm:px-5 -mt-5 sm:-mt-6 space-y-2 max-h-[38dvh] overflow-y-auto">
            {achievements.map((a) => (
              <div
                key={a.id}
                className="bg-card rounded-xl shadow-md border border-border/60 p-3 sm:p-4 flex items-center gap-3"
              >
                <div className="text-2xl sm:text-3xl leading-none shrink-0">{a.emoji}</div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-foreground leading-tight">{a.title}</p>
                  <p className="text-xs text-muted-foreground mt-0.5 leading-snug">{a.description}</p>
                </div>
                <div className="shrink-0">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-yellow-600 bg-yellow-50 dark:bg-yellow-900/30 dark:text-yellow-400 px-2 py-0.5 rounded-full">
                    {a.game === "jigsaw" ? "Jigsaw" : a.game === "memory" ? "Memory" : a.game === "word-search" ? "Word Search" : a.game === "number-search" ? "Number Search" : a.game === "number-path" ? "Number Path" : a.game === "color-connect" ? "Color Connect" : a.game === "mastermind" ? "Mastermind" : a.game === "typing-rush" ? "Typing Rush" : a.game === "minesweeper" ? "Minesweeper" : a.game === "slide-puzzle" ? "Slide Puzzle" : a.game === "odd-images" ? "Odd Images" : a.game === "memory-order" ? "Memory Order" : a.game === "mahjong" ? "Mahjong" : a.game === "science-quiz" ? "Science Quiz" : a.game === "maths-quiz" ? "Maths Quiz" : a.game === "gk-quiz" ? "GK Quiz" : "Sudoku"}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Actions */}
          <div className="px-4 sm:px-5 pb-4 sm:pb-6 pt-3 sm:pt-4 flex flex-col gap-2">
            <Button
              onClick={handleViewAchievements}
              className="w-full bg-amber-500 hover:bg-amber-600 text-white font-semibold rounded-xl h-10 sm:h-11"
            >
              View Achievements →
            </Button>
            <ShareAchievementButton
              achievement={achievements.length === 1 ? achievements[0] : undefined}
              achievements={achievements.length > 1 ? achievements : undefined}
              variant="full"
              profileId={profileId ?? undefined}
              label={
                achievements.length === 1
                  ? `Share — I have achieved "${achievements[0].title}"!`
                  : `Share my ${achievements.length} achievements!`
              }
            />
            <Button
              variant="ghost"
              onClick={onDismiss}
              className="w-full rounded-xl h-9 sm:h-10 text-muted-foreground"
            >
              Dismiss
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
