import React from "react";
import { useQuery } from "@tanstack/react-query";
import { customFetch } from "@workspace/api-client-react";

export interface BadgeRow {
  id: number;
  badgeType: string;
  tournamentPeriod: string;
  totalPoints: number;
  awardedAt: string;
}

// v2 key — tracks badges that were actually shown in the celebration modal.
// The old v1 key was used by the previous "silent mark on first load" logic
// and is intentionally NOT read here, so recent wins that were silently
// swallowed still surface correctly on the next app open.
const modalKey = (profileId: number) => `modal_shown_badge_ids_v2_${profileId}`;
// Device-level fallback: badge ids are globally unique DB ids, so a badge shown
// under one profile must not re-appear if the active profileId changes
// (guest ↔ signed-in sync, re-login, etc.).
const GLOBAL_MODAL_KEY = "modal_shown_badge_ids_v2_global";
const BASELINE_KEY = "modal_shown_badge_ids_v2_initialized";

// Only surface badges awarded within this window — avoids re-notifying
// about wins from many months ago for users upgrading from the old code.
const MAX_AGE_MS = 90 * 24 * 60 * 60 * 1000; // 90 days

function loadIds(key: string): Set<number> {
  try {
    const raw = localStorage.getItem(key);
    return raw ? new Set(JSON.parse(raw) as number[]) : new Set();
  } catch {
    return new Set();
  }
}

function loadShownIds(profileId: number): Set<number> {
  const ids = loadIds(modalKey(profileId));
  for (const id of loadIds(GLOBAL_MODAL_KEY)) ids.add(id);
  return ids;
}

function saveShownIds(profileId: number, ids: Set<number>) {
  try {
    const all = [...ids];
    localStorage.setItem(modalKey(profileId), JSON.stringify(all));
    localStorage.setItem(GLOBAL_MODAL_KEY, JSON.stringify(all));
  } catch { /* ignore */ }
}

export function useBadgeNotifier(profileId: number | null) {
  const [pendingBadges, setPendingBadges] = React.useState<BadgeRow[]>([]);

  const { data } = useQuery<BadgeRow[]>({
    queryKey: [`/api/badges/${profileId}`],
    queryFn: () => customFetch<BadgeRow[]>(`/api/badges/${profileId}`),
    enabled: !!profileId,
    refetchInterval: 5 * 60 * 1000,
    staleTime: 4 * 60 * 1000,
  });

  React.useEffect(() => {
    if (!data || !profileId) return;

    const shownIds = loadShownIds(profileId);

    // The first response for a newly installed app (or a profile with no
    // notification state) is a baseline, not a set of newly earned wins.
    // Persist every historical badge immediately so previous weekly/monthly
    // results are never replayed as tournament-win modals.
    if (!localStorage.getItem(BASELINE_KEY)) {
      data.forEach((b) => shownIds.add(b.id));
      saveShownIds(profileId, shownIds);
      try {
        localStorage.setItem(BASELINE_KEY, "true");
      } catch { /* ignore */ }
      return;
    }

    const cutoff = Date.now() - MAX_AGE_MS;

    // Surface badges that: (a) haven't been shown yet in the modal AND
    // (b) were awarded recently (within 90 days).
    const newBadges = data.filter((b) => {
      if (shownIds.has(b.id)) return false;
      const awardedAt = new Date(b.awardedAt).getTime();
      return awardedAt >= cutoff;
    });

    if (newBadges.length === 0) return;

    // Mark them shown immediately so they don't re-fire on the next poll.
    newBadges.forEach((b) => shownIds.add(b.id));
    saveShownIds(profileId, shownIds);

    setPendingBadges((prev) => [...prev, ...newBadges]);
  }, [data, profileId]);

  const dismissBadge = React.useCallback((id: number) => {
    setPendingBadges((prev) => prev.filter((b) => b.id !== id));
  }, []);

  return { pendingBadges, dismissBadge };
}
