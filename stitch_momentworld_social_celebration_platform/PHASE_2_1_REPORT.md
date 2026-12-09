# MomentWorld Phase 2.1 — UI Foundation & Owner Calendar

**Branch:** `phase-2-ui-foundation` (created from the current `phase-1.5-qa-gate`)  
**Scope:** React page/component foundation and a real-data owner calendar. No Worker/API/schema/migration changes, merge, production deployment, or payment work.

## Implementation

- `app/main.tsx` is now the React bootstrap; `app/App.tsx` owns route composition and the unknown-route state.
- Page responsibilities are split into `HomePage`, `CreateCalendarPage`, `OwnerCalendarPage`, and `FriendCalendarPage` under `app/pages/`.
- `app/lib/api.ts` centralizes typed same-origin requests with `no-store`, credentials, and consistent API errors. Domain response types live in `app/types/calendar.ts`.
- Shared UI components are under `app/components/common/`: `AppShell`, `Button`, accessible `Modal`, auto-dismissing `Toast`, and private-page metadata handling.
- Shared door components are under `app/components/calendar/`: `DoorGrid`, `DoorCard`, `DoorNumber`, and `DoorState`. The card takes the requested door number/date/status/revealability/sender/callback values and supports both owner and friend modes.
- Owner-only components are under `app/components/owner/`: `OwnerHeader`, `OwnerCalendarSettings`, `SharePanel`, and reveal confirmation/wish modals.

The Owner page reads `GET /api/calendars/:id/owner`, saves its title with `PATCH`, gets the share URL from `GET /share`, and reveals/reads a wish only through the authorized `POST /doors/:doorId/reveal` API. Readiness uses the server-provided calendar date. Owner GET response rows are projected to door metadata before entering React state; wish text is held only in the reveal modal state after the reveal response. All API responses remain uncached.

The page includes service-backed empty/filled/locked/ready/revealed states, owner/date/time-zone details, progress, title editing, share copy feedback, loading/error/empty states, reveal confirmation, and a parchment wish modal. Friend Calendar now uses the same grid/cards; its existing guest identity, submission, quota, and error flows remain connected to the Worker. At zero remaining quota, its empty doors are disabled in the UI while the Worker remains authoritative.

## Stitch references and visual implementation

Reviewed both owner calendar exports, the empty/full/share/limit state board, and the homepage, create, and friend references listed in the task. The implementation carries forward Magical Midnight’s navy/purple atmosphere, champagne hardware, burgundy wood doors, ivory reveal note, Playfair Display/Inter typography, compact status chips, and 4×3 desktop / 3×4 mobile layouts.

The exports contain dynamic image placeholders and external image references that did not render in the local reference preview. No 1.5 MB `code.html`, embedded image payload, or GLB was added to the app. The door grain, seams, hinges, number plates, and light treatment are redrawn with CSS gradients and borders; this keeps the UI self-contained and light. The reveal animation remains intentionally simple; the full animation is deferred.

Screenshots captured from the real local Worker/D1 flow:

- [Owner calendar, desktop](e2e/artifacts/phase-2-1-owner-desktop.png)
- [Owner calendar, mobile](e2e/artifacts/phase-2-1-owner-mobile.png)

## Automated coverage

Playwright now covers three end-to-end scenarios against the built frontend served by Wrangler with a separate local D1 database:

1. Create a real calendar; load 12 empty doors and the owner cookie; use an independent guest context to fill today/tomorrow; verify filled/locked state and hidden text; copy the API-provided share URL; update the title; test keyboard focus, Escape, reduced-motion, reveal confirmation, revealed wish, and privacy after reveal; check no horizontal overflow and the 3/4-column layout at 320, 375, 768, 1024, and 1440 px.
2. Regress the guest flow: create three wishes, refresh, retain the same guest identity and quota, verify the fourth server request returns `409 guest_limit_reached`, and ensure the fourth door becomes disabled.
3. Verify an independent browser without the owner cookie receives `403` on the owner API and sees the forbidden state.

After the owner reveals a wish, the friend grid shows its opened state with no read action or wish body. Public data does not expose the wish text; friends cannot read the owner-only reveal response.

## Verification results

| Command | Result |
| --- | --- |
| `npm run typecheck` | Passed; also passed in the Playwright production-client build. |
| `npm test` | Passed: 4 files, 8 tests. |
| `npm run lint` | Passed with 0 errors; 9 existing `no-explicit-any` warnings remain in Worker/Turnstile tests. |
| `npm run build` | Passed. |
| `npm run build:worker` | Wrangler dry-run passed; no deploy. |
| `npm run test:integration` | Passed using local D1, including existing identity, quota/concurrency, privacy, and reveal checks. No migration was pending and no schema was changed. |
| `npm run test:e2e` | Passed: 3 Playwright scenarios using local Wrangler Worker and isolated D1. |

## Remaining items

- The exact Playwright Chromium download was unavailable locally, so browser runs used the installed Google Chrome channel. The Phase 1.5 CI workflow installs Playwright Chromium; it has not been triggered on this branch yet.
- Automated axe/screen-reader testing was not run. Keyboard, focus return/trap, responsive layout, target size, and reduced-motion checks are in Playwright.
- Public calendar data continues to expose sender display names before reveal, matching the existing API semantics; the product privacy decision is still open.
- Friends see that a door has been opened but cannot see its revealed message because no public reveal-read API exists. Do not work around this in the UI; decide the post-reveal audience/API policy as part of Phase 2.2.
- The existing Turnstile widget retry limitation and 9 `any` warnings remain unchanged.

No database migration was created. No production deployment or merge was performed. This phase ends at the Owner calendar; wait for review before Phase 2.2.
