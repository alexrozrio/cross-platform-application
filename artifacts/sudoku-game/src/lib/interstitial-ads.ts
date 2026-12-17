import { Capacitor, registerPlugin } from "@capacitor/core";
import { useEffect, useRef } from "react";
import { getAdsConfiguration } from "./ad-configuration";
import { useNativeAdPlacement } from "./native-portal-ad";

interface InterstitialAdsPlugin {
  showAfterGame(): Promise<void>;
}

const interstitialAds = registerPlugin<InterstitialAdsPlugin>("InterstitialAds");

// Frequency cap: an interstitial may show at most once per N completed games
// and no more often than MIN_INTERVAL — blocks back-to-back ads while keeping
// fill high for a low-activity app.
const INTERSTITIAL_MIN_INTERVAL_MS = 3 * 60 * 1000;
const INTERSTITIAL_EVERY_N_GAMES = 2;
const LAST_SHOWN_KEY = "brain-games-interstitial-last-shown";
const GAMES_KEY = "brain-games-interstitial-games";

function readStoredNumber(key: string): number {
  try {
    return Number(localStorage.getItem(key) ?? 0) || 0;
  } catch {
    return 0;
  }
}

function writeStoredNumber(key: string, value: number) {
  try {
    localStorage.setItem(key, String(value));
  } catch {
    // Ignore storage failures; capping simply won't persist.
  }
}

export async function showInterstitialAfterGame() {
  if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== "android") {
    return;
  }

  const configuration = await getAdsConfiguration();
  if (!configuration.interstitial) return;

  const gamesCompleted = readStoredNumber(GAMES_KEY) + 1;
  const intervalOk = Date.now() - readStoredNumber(LAST_SHOWN_KEY) >= INTERSTITIAL_MIN_INTERVAL_MS;

  if (gamesCompleted < INTERSTITIAL_EVERY_N_GAMES || !intervalOk) {
    writeStoredNumber(GAMES_KEY, gamesCompleted);
    return;
  }

  writeStoredNumber(GAMES_KEY, 0);
  writeStoredNumber(LAST_SHOWN_KEY, Date.now());

  await interstitialAds.showAfterGame();
}

export function useInterstitialAfterGame(isComplete: boolean, isPlaying: boolean) {
  // The native card replaces the global banner on the game home and result
  // screens; active gameplay keeps only the banner.
  useNativeAdPlacement(!isPlaying);
  const initialized = useRef(false);
  const wasComplete = useRef(false);
  const playedThisSession = useRef(false);

  useEffect(() => {
    if (!initialized.current) {
      initialized.current = true;
      wasComplete.current = isComplete;
      playedThisSession.current = isPlaying;
      return;
    }

    if (isPlaying) {
      playedThisSession.current = true;
    }

    if (isComplete && !wasComplete.current && playedThisSession.current) {
      void showInterstitialAfterGame().catch((error: unknown) => {
        console.error("[Ads] Could not show interstitial after game:", error);
      });
    }

    if (!isComplete && !isPlaying) {
      playedThisSession.current = false;
    }
    wasComplete.current = isComplete;
  }, [isComplete, isPlaying]);
}
