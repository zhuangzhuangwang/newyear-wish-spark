# Phase 2.4.1 — Home Experience Report

## Delivered

Rebuilt the public homepage as a complete MomentWorld product introduction while preserving the existing React Router, Worker, D1, API, session, friend, owner, and reveal flows.

- Added a marketing Header with MomentWorld branding, a working `How It Works` anchor, and a `/create` CTA.
- Reworked the Hero around the “A Little Magic, Waiting Behind Every Door” message and a CSS/React 12-door product preview. The preview is decorative only, uses no API or sample wish data, and switches from 4 × 3 on desktop/tablet to 3 × 4 on mobile.
- Added a three-step create/invite/reveal explanation, a final creation CTA, and a footer containing only existing Home/Create routes and the page anchor.
- Retained the existing Magical Midnight palette, Playfair Display/Inter typography, 44px+ action targets, keyboard-visible focus, and reduced-motion behavior.
- Extended the existing Playwright creation helper to choose the first valid CTA now that the homepage correctly has multiple creation links.

## Files changed

- `PHASE_2_4_AUDIT.md` — included the approved Phase 2.4.0 audit artifact created during branch preparation.
- `app/components/common/AppShell.tsx` — optional marketing Header/Footer while retaining the existing shell for private/product pages.
- `app/components/marketing/HomeCalendarPreview.tsx` — accessible, preview-only 12-door visual.
- `app/pages/HomePage.tsx` — Hero, How It Works, CTA, and homepage content.
- `app/style.css` — marketing layout, door preview, responsive breakpoints, and small-screen refinements.
- `e2e/homepage.spec.ts` — homepage navigation, CTA, door count, responsive overflow, reduced-motion, and console checks; saves real app screenshots.
- `e2e/momentworld.spec.ts` — helper selects the first Create CTA to preserve existing end-to-end creation flows.
- `e2e/artifacts/phase-2-4/homepage-desktop-1440.png`
- `e2e/artifacts/phase-2-4/homepage-tablet-768.png`
- `e2e/artifacts/phase-2-4/homepage-mobile-390.png`
- `e2e/artifacts/phase-2-4/homepage-small-320.png`

## Compatibility and scope

- No Worker, API request/response, D1 schema/migration, cookie, permission, Guest, friend submission, or reveal code changed.
- Homepage door art does not call the Worker and contains no wish content.
- No dependency was added. Stitch HTML and its embedded image payloads were not copied.
- Phase 2.4.2 and later work has not started. No PR, push, merge, or production deployment was performed.

## Verification

All checks below were run against the final source state:

| Check | Result |
| --- | --- |
| `npm run typecheck` | Passed |
| `npm test` | Passed — 7 files, 16 tests |
| `npm run lint` | Passed with 0 errors; 9 existing `no-explicit-any` warnings in `workers/app.ts` and `tests/turnstile.test.ts` |
| `npm run build` | Passed; Vite production build completed |
| `npm run test:e2e` | Passed — 13/13 tests using local Wrangler and local D1 |
| New Home Playwright check | Passed at 1440, 768, 390, and 320px; CTA and How It Works navigation passed; no browser console/page errors; reduced-motion style verified |
| `git diff --check` | Passed |

The first full E2E attempt exposed a strict-mode ambiguity in the old helper because the new page contains three valid Create links. The helper now explicitly selects the first CTA; the full suite then passed 13/13.

## Visual review and screenshots

Screenshots were captured from the app served by the real local Wrangler Worker after the Vite build, then inspected. The 1440px and 768px layouts keep copy and the calendar visual balanced; 390px and 320px stack the 3 × 4 doors, actions, and steps without horizontal overflow or obscured copy.

- Desktop: `e2e/artifacts/phase-2-4/homepage-desktop-1440.png`
- Tablet: `e2e/artifacts/phase-2-4/homepage-tablet-768.png`
- Mobile: `e2e/artifacts/phase-2-4/homepage-mobile-390.png`
- Narrow mobile: `e2e/artifacts/phase-2-4/homepage-small-320.png`

## Outstanding issues

No Phase 2.4.1 functional or visual blocker found. The nine existing ESLint warnings remain outside this homepage-only scope.

## Commit

Requested commit message: `feat(phase-2.4.1): redesign MomentWorld homepage`

This report and the approved audit are included with the reviewed homepage changes in the commit. The resulting SHA is included in the delivery summary.
