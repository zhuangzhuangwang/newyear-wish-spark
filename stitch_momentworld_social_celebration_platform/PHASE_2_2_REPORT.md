# MomentWorld Phase 2.2 — Friend Experience Report

**Branch:** `phase-2.2-friend-experience`
**Base:** `main` at `dfc8add3aa33b5078ed7c0a7006df9de9e1ad485`
**Database migrations:** None. No production resources or deployment were used.

## Delivered

### A. Private-page metadata and sender privacy

- `usePrivatePage` now captures the previous page title and robots directive, applies `noindex,nofollow` while the private route is mounted, then restores the prior metadata or removes the robots tag it created. SPA navigation does not accumulate duplicate tags.
- Public calendar and owner APIs return `sender: null` until a wish is revealed. The owner interface uses that server-provided value and therefore does not reveal sender names early.
- Anonymous wishes resolve to `Anonymous` after reveal. Their submitted display name is not returned before or after reveal.

### B. Friend calendar and wish submission

- Friend calendar uses the shared 12-door grid with `EMPTY`, `LOCKED`, and `REVEALED` behavior. Locked doors cannot be opened or filled again; revealed doors invoke the public read API.
- The form validates required text, a 200-character wish limit, and a 20-character name limit. The counter updates as the friend types. The Worker also rejects a blank non-anonymous name and oversized content.
- Form submission prevents repeat clicks. Failed requests retain the draft; closing and reopening the same door in the current page retains it, while selecting a different door starts a fresh draft. Drafts remain in memory only.
- Successful submissions update the door and the Worker-returned remaining quota immediately. Refresh restores the Guest cookie identity and quota from D1. The UI describes the limit as a shared browser-identity limit; it does not claim to identify one human across browsers or devices.
- Share copy failures open a selectable public calendar URL. The fallback never includes the owner route or owner credential.

### C. Revealed-wish public read API

Added `GET /api/calendars/:publicId/doors/:doorId/revealed-wish`.

- The Worker verifies the calendar and scopes the door lookup to that calendar. Missing or foreign doors return `404 not_found`.
- An unrevealed wish returns `409 not_revealed` without its body or sender identity.
- A revealed wish returns door number, message, sender, sticker, opened time, and reveal date in the existing response envelope.
- Responses use the existing `Cache-Control: no-store, private` helper. The existing owner `POST .../reveal` remains authenticated, date-checked, and idempotent; owner reads continue through it.

### D. Owner refresh and synchronization

- Added a manual Refresh control with loading, success, and error feedback.
- Window focus and return to visible state refresh the calendar. An in-flight refresh lock prevents duplicate refreshes; an owner mutation lock prevents refresh from replacing state during title save or reveal. Refresh errors retain the last successful data, and refresh does not close an open revealed-wish dialog.
- No WebSocket or polling loop was added.

### E. UI, accessibility, and responsive behavior

- Kept the Magical Midnight navy/purple, burgundy door, champagne hardware, ivory note, and existing typography. Reused the existing shared door grid and modal.
- Modal focus restoration now captures the initiating control before dialog focus, traps Tab, closes on Escape, and returns focus after close. Wish stickers are shown in the revealed note.
- Playwright checks seven widths: 320, 375, 390, 430, 768, 1024, and 1440px. It checks overflow, 3/4-column layout, door target size, and dialog fit at 320px.

## Changed files

- `app/components/common/usePrivatePage.ts` — metadata lifecycle.
- `workers/app.ts` — sender redaction, request validation, and revealed-wish endpoint.
- `app/types/calendar.ts` — public revealed-wish response type.
- `app/lib/calendar.ts` — guest quota label helper.
- `app/pages/FriendCalendarPage.tsx` — submit/read/share flows, quota and draft state.
- `app/pages/OwnerCalendarPage.tsx` — manual and focus refresh behavior.
- `app/components/calendar/DoorCard.tsx`, `app/components/calendar/DoorState.tsx` — revealed friend-door action and sender-safe state text.
- `app/components/common/Modal.tsx`, `app/components/owner/WishRevealModal.tsx`, `app/style.css` — focus handling, sticker presentation, and responsive styling.
- `scripts/test-d1-integration.mjs` — D1 privacy, sender, anonymity, error, isolation, and cache assertions.
- `tests/calendar-ui.test.ts`, `tests/api.test.ts` — door state, quota label, and API error unit tests.
- `e2e/momentworld.spec.ts` — six real Worker/D1 browser scenarios.
- `e2e/artifacts/phase-2-2/` — requested browser screenshots.

No schema or migration changed.

## Test results

| Command | Result |
| --- | --- |
| `npm run typecheck` | Passed. |
| `npm test` | Passed: 6 files, 12 tests. |
| `npm run lint` | Passed with 0 errors and 9 existing `no-explicit-any` warnings in Worker/Turnstile files. |
| `npm run build` | Passed. |
| `npm run build:worker` | Wrangler dry-run passed; no deployment. |
| `npm run test:integration` | Passed against local D1; no migration pending. |
| `npm run test:e2e` | Final run: 7 Playwright tests against Wrangler and isolated local D1. |

### Browser screenshots

- [Friend Desktop](e2e/artifacts/phase-2-2/friend-desktop.png)
- [Friend Mobile](e2e/artifacts/phase-2-2/friend-mobile.png)
- [Wish Submission Modal](e2e/artifacts/phase-2-2/wish-submission-modal.png)
- [Revealed Wish Modal](e2e/artifacts/phase-2-2/revealed-wish-modal.png)
- [Owner Calendar Updated](e2e/artifacts/phase-2-2/owner-calendar-updated.png)

## Privacy verification

| Scenario | Result |
| --- | --- |
| Unrevealed wish body in public calendar API | Absent. |
| Unrevealed sender identity in public and owner APIs | Absent. |
| Unrevealed public read request | `409 not_revealed`, no body. |
| Revealed public read request | Allowed, scoped to its own calendar. |
| Foreign calendar door ID | `404 not_found`. |
| Anonymous wish before/after reveal | Name absent; revealed result says `Anonymous`. |
| Owner API without/with forged cookie | `403 forbidden`. |
| Revealed-wish response cache policy | `no-store, private`. |

## Remaining items

- Guest limits remain browser-cookie identity limits. A person can establish another identity from another browser/device; this product phase adds no account-based identity.
- ESLint still reports the nine pre-existing `any` warnings listed above.
- Automated axe/screen-reader tooling was not part of this phase's installed test setup; keyboard focus, Escape, focus return, responsive sizing, and reduced-motion behavior are covered by browser checks.
- The UI detector reported the incumbent Inter font and the existing progress-width transition. The font is explicitly required by the current design system; the progress animation predates this scope. No new font or animation dependency was introduced.

## Review status

Phase 2.2 implementation and local verification are complete. The feature branch is ready for review. It has not been merged to `main` and no production deployment was performed.
