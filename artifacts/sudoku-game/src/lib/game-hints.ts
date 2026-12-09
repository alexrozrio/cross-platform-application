import { useCallback } from "react";
import { useRewardedInterstitialTip } from "@/lib/rewarded-interstitial-tips";

/** Free hints granted per game before a rewarded ad is required. */
export const FREE_HINTS_PER_GAME = 2;

/**
 * Standard "N free hints, then watch an ad per hint" flow.
 *
 * `applyHint(earnedViaAd)` performs the actual hint effect and must also
 * increment the game's hint counter (free hints count too — they are a
 * limited resource, ad-earned hints are unlimited).
 */
export function useGameHint(used: number, applyHint: (earnedViaAd: boolean) => void) {
  const {
    isShowingRewardedTip,
    showAdForExtraTip,
    isEnabled: canShowRewardedTip,
  } = useRewardedInterstitialTip();

  const freeLeft = Math.max(0, FREE_HINTS_PER_GAME - used);
  const canUseFree = freeLeft > 0;
  // Ad-earned hints are unlimited, so the button stays usable whenever ads
  // are available; on web (no ads) it disables once free hints run out.
  const canRequest = canUseFree || canShowRewardedTip;

  const requestHint = useCallback(() => {
    if (canUseFree) {
      applyHint(false);
      return;
    }
    void showAdForExtraTip(() => applyHint(true), "Hint unlocked!");
  }, [canUseFree, applyHint, showAdForExtraTip]);

  return {
    used,
    freeLeft,
    canUseFree,
    canShowRewardedTip,
    isShowingRewardedTip,
    canRequest,
    requestHint,
  };
}
