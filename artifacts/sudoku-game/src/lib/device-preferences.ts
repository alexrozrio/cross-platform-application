export type PortalGameView = "box" | "grid" | "list";

export const PORTAL_VIEWS: PortalGameView[] = ["box", "grid", "list"];

export function portalViewStorageKey(profileId: number | null | undefined): string {
  return `brain-games-portal-view-${profileId ?? "guest"}`;
}

export function getPortalView(profileId: number | null | undefined): PortalGameView {
  try {
    const saved = localStorage.getItem(portalViewStorageKey(profileId));
    return PORTAL_VIEWS.includes(saved as PortalGameView) ? (saved as PortalGameView) : "grid";
  } catch {
    return "grid";
  }
}

export function setPortalView(profileId: number | null | undefined, view: PortalGameView): void {
  try {
    localStorage.setItem(portalViewStorageKey(profileId), view);
  } catch {
    // Storage can be unavailable in private or restricted contexts.
  }
}

const REDUCE_MOTION_KEY = "brain-games-reduce-motion";
const REDUCE_MOTION_CLASS = "reduce-motion";

export function getReduceMotion(): boolean {
  try {
    return localStorage.getItem(REDUCE_MOTION_KEY) === "1";
  } catch {
    return false;
  }
}

function applyReduceMotion(on: boolean): void {
  document.documentElement.classList.toggle(REDUCE_MOTION_CLASS, on);
}

export function setReduceMotion(on: boolean): void {
  try {
    localStorage.setItem(REDUCE_MOTION_KEY, on ? "1" : "0");
  } catch {
    // Ignore storage failures; the preference still applies for this session.
  }
  applyReduceMotion(on);
}

export function initDevicePreferences(): void {
  applyReduceMotion(getReduceMotion());
}
