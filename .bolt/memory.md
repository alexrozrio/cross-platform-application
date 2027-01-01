# Project memory

## Product intent & audience

- Consumer-facing game hub at **playbraingames.online** (`.com` is not reachable — user has confused the domains before) with multiple games (Sudoku, Memory Match, Jigsaw Puzzle, Pyramid Solitaire).
- Also ships as an Android app (installed + debug APK builds).
- Google account sign-in optional; guest mode available. Returning users get a gentle re-auth prompt (see `.bolt/prompt`).

## Brand personality & voice

- Helpful, non-intrusive; prompts framed as gentle nudges, not gates.

## Visual design & UX direction

- Card game visuals: dimmed/unselected states must stay fully opaque — brightness/shadow darkening, never opacity, so the felt background never shows through cards.
- Selected card: lift + glow/outline + elevated z-index so highlights aren't clipped in overlapping layouts.
- Confirmation dialogs used sparingly; immediate action preferred unless destructive.
- Returning-user sign-in prompt: modal, once per session, primary "Sign in" / secondary "Continue without signing in".
- Shared interactions (e.g. back button) behave identically across all games.

## Decisions, constraints & rationale

- **Back-button confirmations removed from all games** (uniformity). All navigate back immediately; Sudoku still marks game abandoned in background, Memory Match clears saved session on back.
- In-game reset/new-game confirmations (e.g. Sudoku rotate) deliberately kept.
- **Pyramid Solitaire**: opaque brightness reduction replaced `opacity-60` dim; selected card raised with glow and z-index above overlaps.
- **Auth architecture** (verified end-to-end):
  - `useAuth` hook for sign-in state; `native-auth.ts` holds Google sign-in; portal page handles sign-in routing.
  - Android uses a Custom Tab with verification handshake; handles Google return, cancel, and failure, then exchanges for session and reloads signed in. App link registration, server, and assetlinks file all agree.
  - **Production server (`NODE_ENV=production`) deliberately refuses localhost return origins** — post-sign-in redirect to localhost is blocked as an open-redirect guard. This explains the reported "localhost sign-in redirects to playbraingames.online": expected behavior, not a bug. Real localhost Google sign-in requires running a local server with Google keys + localhost callback and pointing the proxy at it; setup notes were added to local config files.
  - Localhost dev without keys falls back to built-in automatic dev sign-in (expected).
  - Returning-user detection: `localStorage` flag on successful Google sign-in; prompt shows when flag exists AND user not signed in; session-scoped guard prevents repeats.
- Sign-in/link-handling/security test suites (14 tests) all pass; app builds cleanly.
- Build noise: esbuild sourcemap notices pre-existing/harmless (~194 pages build).

## Open questions & assumptions

- **Debug APK sign-in failure** (reported; code paths verified defect-free). Leading hypotheses given to user, awaiting their confirmation:
  1. Both installed (Play Store) app and debug APK present — same identity/link, Android may hand the sign-in return to the wrong app. Fix: only one installed at a time.
  2. Sign-in exceeded the 10-minute handshake expiry.
  3. Stale debug APK — needs rebuild/reinstall.
  Asked user whether both apps were installed simultaneously and for the exact message preceding the failure.
- Final live Google-account round-trip still needs manual user confirmation (prior report likely caused by unreachable `.com` domain; localhost bounce now explained by the production redirect guard).
- Assumption: `localStorage` suffices for returning-user detection (no server-side device tracking).
- Unverified: whether sign-in methods beyond Google exist; exact modal component library/styling conventions.
- Likely: future games follow "no back-button confirmation" and opaque-card-dimming patterns by default.