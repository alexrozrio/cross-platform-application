import { Capacitor } from "@capacitor/core";
import { InAppReview } from "@capacitor-community/in-app-review";

const SESSIONS_KEY = "pbg-app-sessions";
const REVIEW_REQUESTED_KEY = "pbg-review-requested";
const MIN_SESSIONS = 5;

let requestedThisSession = false;

/**
 * Ask for a Play Store review once the player has come back a few times.
 * Play's quota decides whether the dialog actually appears; we only gate
 * frequency ourselves (once per install, after MIN_SESSIONS app opens).
 */
export async function maybeRequestStoreReview(): Promise<void> {
  if (requestedThisSession) return;
  if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== "android") return;

  try {
    const sessions = (Number(localStorage.getItem(SESSIONS_KEY)) || 0) + 1;
    localStorage.setItem(SESSIONS_KEY, String(sessions));

    if (sessions < MIN_SESSIONS || localStorage.getItem(REVIEW_REQUESTED_KEY)) return;
    requestedThisSession = true;
    localStorage.setItem(REVIEW_REQUESTED_KEY, "1");

    await InAppReview.requestReview();
  } catch {
    // Review prompts must never break gameplay.
  }
}
