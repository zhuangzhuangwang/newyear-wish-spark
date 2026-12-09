# MomentWorld Phase 1.5 — QA Gate Report

**Branch:** `phase-1.5-qa-gate`  
**Base:** latest fetched `main` at `333882b` (`Complete MomentWorld Phase 1 core flows`)  
**Scope:** repeatable local Worker/D1 browser E2E and GitHub Actions CI. No production deployment or merge was performed.

## Result

The local engineering gate passed after `npm ci`: TypeScript, Vitest, ESLint (zero errors), Vite build, Wrangler Worker dry run, real local D1 integration tests, and all three Playwright E2E scenarios. GitHub Actions has been added but has not yet run on GitHub. Local checks used Node `v24.22.0`; CI is pinned to Node 22.

## Changes

- Added repository-root `.github/workflows/ci.yml`. It enters `stitch_momentworld_social_celebration_platform/` for npm commands and runs npm ci, typecheck, Vitest, ESLint, Vite build, Wrangler dry run, local D1 integration, Chromium installation, and Playwright. No production credentials are configured. The workflow uploads Playwright reports, results, and screenshots.
- Replaced the old Vite-server Playwright setup with Wrangler using `e2e/wrangler.toml`, an isolated local D1 state directory, and `SESSION_SECRET` passed only as a test CLI variable. It applies migrations, builds the client, then starts Wrangler. `APP_ENV=development` with no Turnstile secret uses the existing local bypass; the site key is empty and the Worker has no secret binding, so these tests cannot call Siteverify.
- Added E2E coverage for creation, owner cookie and 12 doors; an independent friend context and guest-cookie reuse after refresh; three successful wishes and a fourth server-side rejection; public/owner authorization and unrevealed-message redaction; due and locked reveals, repeat reveal; and responsive checks at 320, 375, 768, 1024, and 1440 px.
- Added an explicit `VITE_APP_ENV=development` build path for local E2E. Production builds still require a Turnstile site key. This was needed because the production Vite build otherwise disabled calendar creation even though the local Worker correctly bypasses verification.
- Added a test-only session secret to the local D1 integration runner so CI does not depend on a developer `.dev.vars` file.
- Updated ESLint ignores for generated Wrangler state and Playwright output; this fixes generated bundles being linted without suppressing source errors.
- Saved browser evidence in [`e2e/artifacts/phase-1-5-create-mobile.png`](e2e/artifacts/phase-1-5-create-mobile.png) and [`e2e/artifacts/phase-1-5-owner-desktop.png`](e2e/artifacts/phase-1-5-owner-desktop.png).

## Verification

| Check | Actual result |
| --- | --- |
| `npm ci` | Passed; 247 packages installed. npm reported 4 moderate audit findings and install-script notices. |
| `npm run typecheck` | Passed, including in the Vite build. |
| `npm test` | Passed: 4 files, 8 tests. |
| `npm run lint` | Passed with 0 errors and 9 existing `no-explicit-any` warnings. |
| `VITE_APP_ENV=development VITE_TURNSTILE_SITE_KEY= npm run build` | Passed. |
| `npm run build:worker` | Passed Wrangler dry run; no deployment. |
| `npm run test:integration` | Passed against local D1: migrations, validation, 12 doors, guest persistence/expiry/isolation, owner authorization, concurrency and quota, redaction, early/due/idempotent reveal. |
| `npm run test:e2e` | Passed: 3 tests on local Chrome with the real Wrangler Worker and local D1; screenshots generated. |
| GitHub Actions | Not run yet; workflow is committed for execution on push/PR. |

The first browser attempt exposed a disabled create button in the local production build. The explicit development build flag corrected the local test path; the successful E2E run was repeated after a clean `npm ci`.

The local Playwright Chromium download did not complete from the browser CDN, so local E2E used the installed Google Chrome channel. CI installs Playwright Chromium, but that GitHub run remains unverified until the workflow is triggered.

## Product and security observations

These are recorded for product/security decisions; no ambiguous business rules were changed.

- **Past start dates:** the UI sets a local-date `min`, while the server validates date format only and accepts valid past dates. Decide whether the API should reject them and define the timezone used for that rule.
- **Turnstile retry:** expiry/error callbacks clear the React token, but a Siteverify failure does not explicitly reset the rendered widget. Retrying after a rejected token may require a page reload or another widget challenge; add an explicit reset flow.
- **Guest quota wording:** the three-wish limit is tied to a signed, calendar-specific browser cookie. It does not enforce a human identity across browsers or devices. Current UI says “surprises remaining” without stating this scope.
- **Owner recovery:** owner access relies on a one-year HttpOnly cookie. There is no login, backup credential, or recovery path if the cookie is lost.
- **Sender privacy:** public calendar data includes sender display names for filled doors before reveal, while the message body remains hidden. Confirm whether sender identity should also stay private until reveal.
- **`any` warnings:** all 9 warnings can be removed by typing request payloads and D1 result shapes and narrowing JSON in the Turnstile tests. They remain as non-blocking typing debt in this QA-only phase.
- **Dependency audit:** `npm ci` reports 4 moderate findings; they were not auto-upgraded in this scope. Triage them before a production release.

## Phase 2 admission

**Ready to begin Phase 2 UI work based on the local QA gate.** Treat the quality gate as fully green only after this branch's GitHub Actions run succeeds. The sender privacy and quota wording decisions should be settled before finalizing those UI states. No Phase 2 implementation, merge, or deployment was performed.
