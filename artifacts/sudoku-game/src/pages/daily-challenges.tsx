import React from "react";
import { useLocation } from "wouter";
import { Flame } from "lucide-react";
import { usePageMeta } from "@/components/page-meta";
import { DailyChallengeLinks } from "@/components/daily-challenge-links";

export default function DailyChallengesPage() {
  const [, setLocation] = useLocation();

  usePageMeta({
    title: "Daily Challenges | Play Brain Games . Online",
    description: "Play today's shared daily challenge in every game — one puzzle per game, refreshed at 00:00 UTC, with leaderboards to compare scores.",
    path: "/daily-challenges",
  });

  return (
    <main className="mx-auto w-full max-w-lg space-y-3 px-3 pt-3 pb-5 sm:max-w-2xl sm:px-6 sm:pt-4 sm:pb-8 lg:max-w-5xl">
      <div className="flex items-center gap-3 rounded-2xl border border-orange-200 bg-card px-5 py-4 dark:border-orange-800/50">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-orange-500/10">
          <Flame className="h-5 w-5 text-orange-500" />
        </span>
        <div className="min-w-0 flex-1 space-y-0.5">
          <h1 className="font-serif text-2xl font-bold tracking-tight leading-tight sm:text-3xl">Daily Challenges</h1>
          <p className="text-xs text-muted-foreground sm:text-sm">Same puzzle for everyone · Refreshes at 00:00 UTC</p>
        </div>
      </div>

      <section className="rounded-2xl border-2 border-orange-200/70 bg-gradient-to-r from-orange-50 to-amber-50 p-4 dark:border-orange-800/30 dark:from-orange-950/20 dark:to-amber-950/20 sm:p-6">
        <DailyChallengeLinks compact={false} onOpen={setLocation} />
      </section>
    </main>
  );
}
