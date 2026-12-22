# Project memory

## Product intent & audience

- Consumer-facing game hub with multiple games (Sudoku, Memory Match, Jigsaw Puzzle, Pyramid Solitaire).
- Google account sign-in optional; guest mode ("play as guest") available. Returning users get a gentle re-auth prompt (see `.bolt/prompt` for details).

## Brand personality & voice

- Helpful, non-intrusive; prompts framed as gentle nudges, not gates.

## Visual design & UX direction

- Card game visuals: dimmed/unselected states must stay fully opaque — use brightness/shadow darkening instead of opacity so the felt background never shows through cards.
- Selected card treatment: lift (raise) plus glow/outline, and elevated z-index so highlights aren't clipped by overlapping neighbors in stacked/overlapping layouts.
- Confirmation dialogs used sparingly; immediate action preferred unless destructive.
- Returning-user sign-in prompt: modal (not full-page interstitial), once per session, primary "Sign in" / secondary "Continue without signing in".
- UX principle: behavior uniform across games — shared interactions (e.g. back button) behave identically everywhere.

## Decisions, constraints & rationale

- **Back-button confirmations removed from all games** (user decision for uniformity). All now navigate back immediately.
  - Sudoku: still marks game as abandoned in background (preserves resume-suppression).
  - Memory Match: back clears saved session.
- In-game reset/new-game confirmations (e.g. Sudoku rotate button) deliberately left intact.
- **Pyramid Solitaire selection fix**: replaced `opacity-60` dim on other cards with opaque brightness reduction; selected card raised with glow and z-index above overlaps. User disliked transparency-based selection dimming.
- Auth infra: `useAuth` hook for sign-in state; `native-auth.ts` contains Google sign-in; portal page handles sign-in routing.
- Returning-user detection: `localStorage` flag set on successful Google sign-in; prompt shows when flag exists AND user not signed in at app open; session-scoped guard prevents repeats.
- Build noise: esbuild sourcemap notices are pre-existing/harmless; builds complete successfully (~194 pages).

## Open questions & assumptions

- Assumption: `localStorage` is sufficient for returning-user detection (no server-side device tracking).
- Unverified: whether other sign-in methods beyond Google exist and should be tracked.
- Unverified: exact modal component library/styling conventions.
- Likely: future games follow "no back-button confirmation" and opaque-card-dimming patterns by default (per uniformity).