# Project memory

## Product intent & audience

- Consumer-facing game hub with multiple games (Sudoku, Memory Match, Jigsaw Puzzle are the first three).
- Google account sign-in optional; guest mode ("play as guest") available. Returning users get a gentle re-auth prompt (see `.bolt/prompt` for details).

## Brand personality & voice

- Helpful, non-intrusive; prompts framed as gentle nudges, not gates.

## Visual design & UX direction

- Confirmation dialogs should be used sparingly; preferred pattern is immediate action without friction unless destructive.
- Returning-user sign-in prompt uses a modal (not full-page interstitial), shown once per session, with primary "Sign in" and secondary "Continue without signing in".
- UX principle established by user: behavior should be uniform across games — shared interactions (e.g. back button) should behave identically everywhere.

## Decisions, constraints & rationale

- **Back-button confirmations removed from all games** (user decision for uniformity): Sudoku and Memory Match previously had back-button confirmation dialogs; Jigsaw never did. All now navigate back immediately.
  - Sudoku: still marks game as abandoned in background (preserves resume-suppression behavior).
  - Memory Match: back clears saved session (same as prior "Abandon Game" action).
- In-game reset/new-game confirmations (e.g. rotate button in Sudoku) were deliberately left intact — user only requested back-button changes.
- Auth infra: `useAuth` hook for sign-in state; `native-auth.ts` contains Google sign-in; portal page handles sign-in routing.
- Returning-user detection: `localStorage` flag set on successful Google sign-in; prompt shows when flag exists AND user not signed in at app open; session-scoped guard prevents repeats.
- Build noise: esbuild sourcemap notices from the component library appear on every build and are pre-existing/harmless; builds complete successfully (~194 pages).

## Open questions & assumptions

- Assumption: `localStorage` is sufficient for returning-user detection (no server-side device tracking).
- Unverified: whether other sign-in methods beyond Google exist and should be tracked.
- Unverified: exact modal component library/styling conventions.
- Unverified: whether future games should follow the "no back-button confirmation" pattern by default (likely yes, per uniformity decision).