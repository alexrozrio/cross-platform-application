import { useEffect, useRef } from "react";
import { useGetProfile } from "@workspace/api-client-react";
import { getLevelFromXp } from "@/lib/levels";
import { showEventModal } from "@/hooks/use-event-modal";

function celebratedRankKey(profileId: number): string {
  return `sudoku-celebrated-rank-${profileId}`;
}

export function useLevelUpWatcher(profileId: number | null) {
  const { data: profile } = useGetProfile(profileId as number);

  const prevTierRef = useRef<{ name: string; index: number } | null>(null);
  const initializedRef = useRef(false);
  const prevProfileIdRef = useRef<number | null>(null);

  useEffect(() => {
    // Switching profiles (guest ↔ account, sign-in/out) must reset the
    // baseline — otherwise the new profile's rank is compared against the
    // old profile's tier and fires a spurious "rank up".
    if (prevProfileIdRef.current !== profileId) {
      prevProfileIdRef.current = profileId;
      prevTierRef.current = null;
      initializedRef.current = false;
    }
    if (!profile || profileId === null) return;
    const xp = profile.xp ?? 0;
    const level = getLevelFromXp(xp);

    if (!initializedRef.current) {
      prevTierRef.current = { name: level.name, index: level.index };
      initializedRef.current = true;
      return;
    }

    const prev = prevTierRef.current;
    prevTierRef.current = { name: level.name, index: level.index };
    if (!prev || level.index <= prev.index) return;

    // Celebrate each rank only once per profile per device — a rank-down
    // followed by re-attaining the same rank, or a refetch/remount, must not
    // re-show the modal.
    const celebrated = Number(localStorage.getItem(celebratedRankKey(profileId)) ?? -1);
    if (level.index <= celebrated) return;
    localStorage.setItem(celebratedRankKey(profileId), String(level.index));

    showEventModal({
      type: "rank_up",
      previousRank: prev.name,
      newRank: level.name,
      newRankColor: level.color,
      newRankRing: level.ring,
      nextGoalName: level.nextTier?.name,
      nextGoalXp: level.nextTier?.minXp,
    });
  }, [profile?.xp, profileId]);
}
