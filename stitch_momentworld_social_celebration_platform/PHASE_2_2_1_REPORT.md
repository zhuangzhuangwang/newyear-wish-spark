# Phase 2.2.1 Hardening Report

## Scope

Hardened the existing MomentWorld friend calendar and shared Modal implementation without changing the product design system or guest identity model. No Phase 2.3 animation work, production deployment, or production database changes were made.

## Changes

- `app/components/common/Modal.tsx`
  - Uses a unique React-generated heading ID when one is not supplied.
  - Sends form dialogs to the first enabled, visible input; other dialogs focus a useful action or the dialog itself.
  - Traps Tab and Shift+Tab, including focus on the dialog container, ignores hidden/disabled controls, and recovers focus if it leaves the dialog.
  - Makes background siblings inert and hidden from assistive technology while open, then restores their prior state.
  - Cleans up document listeners and restores focus only when the original element remains connected. Existing Escape and caller-controlled busy close behavior remain intact.
- `app/pages/FriendCalendarPage.tsx`
  - Split the initial Guest Session bootstrap from refresh data reads. Guest Session is initialized once per calendar for the mounted page; refresh only GETs calendar and quota data.
  - Added manual refresh and window-focus/visible-page refresh, guarded against overlap, bootstrap races, draft editing, and wish submission.
  - Manual refresh reports success or failure; automatic refresh stays quiet. Refresh updates server data in place and retains the form draft.
- `app/style.css`
  - Allows Refresh and Share actions to wrap with a consistent gap on narrow screens.
- `.github/workflows/ci.yml`
  - Runs push CI for `main` and `phase-*`, retaining PR-to-main triggers, Node.js 22, least-privilege permissions, and all existing checks.
- `e2e/momentworld.spec.ts`
  - Extended Modal keyboard/background/focus-return coverage and added friend refresh lifecycle coverage, including Guest Session count, simultaneous focus/visibility, busy submission, draft preservation, no-reload reveal, and reading the newly revealed wish.
  - Retained all existing Phase 2.2 regression scenarios.

## Test results

Executed from the app directory:

| Command | Result |
| --- | --- |
| `npm ci` | Passed; installed locked dependencies. npm reported 4 moderate advisories. |
| `npm run typecheck` | Passed. |
| `npm test` | Passed: 6 files, 12 tests. |
| `npm run lint` | Passed with 9 existing `no-explicit-any` warnings; no errors or new warnings. |
| `npm run build` | Passed. |
| `npm run build:worker` | Passed Wrangler dry-run. |
| `npm run test:integration` | Passed against local D1; no migrations pending. |
| `npm run test:e2e` | Passed: 8 tests using local Wrangler Worker and isolated local D1. |
| CI workflow YAML parse | Passed. |

The Playwright suite exercised the existing friend/owner workflows, quota, privacy, sharing, revealed wishes, and responsive widths from 320px through 1440px. It also verified the CI branch glob matches `phase-2.2.1-hardening`.

## Screenshots

Captured from the real local Worker and browser run; images are under `e2e/artifacts/phase-2-2-1/`.

- Friend desktop, 1440px: [`friend-desktop-1440.png`](e2e/artifacts/phase-2-2-1/friend-desktop-1440.png)
- Friend mobile, 390px: [`friend-mobile-390.png`](e2e/artifacts/phase-2-2-1/friend-mobile-390.png)
- Friend after automatic reveal refresh: [`friend-refreshed-reveal.png`](e2e/artifacts/phase-2-2-1/friend-refreshed-reveal.png)
- Wish submission modal: [`wish-submission-modal.png`](e2e/artifacts/phase-2-2-1/wish-submission-modal.png)
- Modal initial keyboard focus: [`modal-keyboard-focus.png`](e2e/artifacts/phase-2-2-1/modal-keyboard-focus.png)
- Owner calendar, 1440px: [`owner-calendar.png`](e2e/artifacts/phase-2-2-1/owner-calendar.png)
- Owner revealed wish modal, 1440px: [`owner-reveal-modal.png`](e2e/artifacts/phase-2-2-1/owner-reveal-modal.png)

Visual review confirmed the existing Magical Midnight palette and layout, responsive 4×3/3×4 door grid, visible controls, no horizontal overflow, and 44px minimum door/action control heights at the checked mobile widths.

## Git and CI

- Base: `phase-2.2-friend-experience` at `ab693aad00f286966c3e81cbbc3798e1ccea25b6`.
- Work branch: `phase-2.2.1-hardening`.
- Required commit message: `fix: harden phase 2.2 friend experience`.
- Implementation commit: `3ef797264b130470af70a1f37b4e452cdf6cf3c3`.
- GitHub Actions result: [run #48266931322 passed](https://github.com/zhuangzhuangwang/newyear-wish-spark/actions/runs/48266931322) on the implementation commit. The `quality-gate` job and all 12 workflow steps completed successfully, including Playwright E2E and artifact upload.

## Known items

- `npm ci` reported 4 moderate dependency advisories; dependency versions were not changed in this hardening task.
- Lint still reports 9 `any` warnings in existing Turnstile tests and Worker code.
- Guest quota remains browser-identity based as documented by the existing product UI; this work does not claim account-level identity enforcement.

## Merge readiness

Local validation and the GitHub Actions run on the implementation commit passed. The branch is ready for review and merge; no merge was performed by this task.
