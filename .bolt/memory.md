# Project memory

## Product intent & audience

- Consumer-facing game hub at **playbraingames.online** (note: `.com` is not reachable — user has confused the domains before) with multiple games (Sudoku, Memory Match, Jigsaw Puzzle, Pyramid Solitaire).
- Also ships as an Android app (installed + debug APK builds).
- Google account sign-in optional; guest mode available. Returning users get a gentle re-auth prompt (see `.bolt/prompt`).

## Brand personality & voice

- Helpful, non-intrusive; prompts framed as gentle nudges, not gates.

## Visual design & UX direction

- Card game visuals: dimmed/unselected states must stay fully opaque — brightness/shadow darkening, never opacity, so the felt background never shows through cards.
- Selected card: lift + glow/outline + elevated z-index so highlights aren't clipped in overlapping layouts.
- Confirmation dialogs used sparingly; immediate action preferred unless destructive.
- Returning-user sign-in prompt: modal, once per session, primary "Sign in" / secondary "Continue without signing in".
- UX principle: shared interactions (e.g. back button) behave identically across all games.

## Decisions, constraints & rationale

- **Back-button confirmations removed from all games** (uniformity decision). All navigate back immediately; Sudoku still marks game abandoned in background, Memory Match clears saved session on back.
- In-game reset/new-game confirmations (e.g. Sudoku rotate) deliberately kept.
- **Pyramid Solitaire**: opaque brightness reduction replaced `opacity-60` dim; selected card raised with glow and z-index above overlaps.
- **Auth architecture** (verified end-to-end):
  - `useAuth` hook for sign-in state; `native-auth.ts` holds Google sign-in; portal page handles sign-in routing.
  - Android app uses Custom Tab (secure browser window) with verification handshake; handles Google return, cancel, and failure cases, then exchanges for session and reloads signed in. App link registration, server, and assetlinks verification file all agree.
  - Localhost dev: proxies to the production server; without Google client keys in local server settings, sign-in falls back to built-in automatic dev sign-in (expected, not a bug). Real Google sign-in on localhost requires keys + localhost callback registered in Google dev console.
  - Returning-user detection: `localStorage` flag set on successful Google sign-in; prompt shows when flag exists AND user not signed in; session-scoped guard prevents repeats.
- Sign-in/link-handling/security test suites (14 tests) all pass; app builds cleanly.
- Build noise: esbuild sourcemap notices pre-existing/harmless (~194 pages build).

## Open questions & assumptions

- User reported a Google sign-in issue; all programmatic paths verified working — most likely cause was using the unreachable `.com` domain. Final live Google-account round-trip needs manual user confirmation.
- Assumption: `localStorage` suffices for returning-user detection (no server-side device tracking).
- Unverified: whether sign-in methods beyond Google exist and should be tracked.
- Unverified: exact modal component library/styling conventions.
- Likely: future games follow "no back-button confirmation" and opaque-card-dimming patterns by default.