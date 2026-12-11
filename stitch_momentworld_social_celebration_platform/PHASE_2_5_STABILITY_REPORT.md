# WishSpark Phase 2.5 — Stability & Technical Foundation Report

Date: 2026-12-11
Branch: `codex/phase-2-5-stability`
Base commit: `f51d1d0d0b0abaf26c2dd5b05580877b1b3abda7`

## Baseline audit

- The repository root is the parent directory; the application is in `stitch_momentworld_social_celebration_platform/`. The current phase branch is based on the Phase 1 SEO/brand commit. Existing local screenshot edits and the untracked Phase 0 audit were present before this work and have been left untouched.
- The product already has calendar creation and 12-door initialization, guest sessions, wish submission, owner management, share links, date-gated reveal, private wish access after reveal, theme configuration, crawlable home HTML, robots, sitemap, and private-route noindex handling.
- The D1 source of truth is the ordered Wrangler SQL migration set `0001_initial.sql`, `0002_guest_expiry_and_rate_limit.sql`, and `0003_replace_legacy_themes.sql`. Schema checks cover calendars, doors, guests, wishes, guest session rate limits, foreign keys, unique door/calendar constraints, and lookup indexes. `app/db/schema.ts` describes the current tables. `drizzle/meta/_journal.json` is empty and is not consumed by the Wrangler migration workflow; it was not populated with fabricated history. Wrangler migration status reported no pending migrations for local D1 and, in a read-only check, no pending migrations for the configured production D1. No production migration was run.
- The Worker already enforces owner and guest cookie signatures and calendar ownership, same-origin checks for non-GET API calls, guest quotas, single-wish-per-door, unrevealed-message privacy, and private no-store responses. It had no health route, request ID, consistent security response headers, or request-size bound. Unexpected errors were returned generically but not logged with a safe correlation value.
- Phase 1 SEO is present in the deployed HTML: title, description, canonical, Open Graph, Twitter, Organization/WebSite/WebApplication JSON-LD, robots, sitemap, and private route headers. Dynamic calendar-specific social cards are intentionally Phase 3 work.
- No `.github/workflows/ci.yml` existed in the repository at audit time.

## Changes made

- Added a 16 KB streaming request-body cap with a stable `payload_too_large` JSON error (`413`). Existing input validation and endpoint permissions remain in place.
- Added generated `X-Request-ID` values and baseline browser security headers to Worker responses: `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, and `Permissions-Policy`.
- Added structured Worker exception logging with only a generated request ID and error class. No request body, wish, cookie, token, IP, or secret is logged by this code.
- Added `GET /api/health`, returning a minimal status without inspecting or exposing D1 data or secrets.
- Added local D1 integration assertions for health, request IDs, headers, and oversized bodies.
- Added root GitHub Actions CI for Node 22, npm ci, typecheck, Vitest, lint, Vite build, Wrangler dry-run, local D1 integration, Playwright Chromium E2E, and artifact upload. The workflow has no production credentials and does not deploy or migrate remotely.
- Added a GET-only production smoke script and a production runbook.

## Security and SEO regression results

- Owner and Guest cookie configuration and authorization logic were not changed.
- Non-GET Origin checks, one-wish-per-door, the three-wish guest limit, private no-store, private-page noindex, and secret-wish redaction were covered by the existing local D1 integration and browser suites.
- Turnstile code, configuration, and tests were not edited. Its current disabled debug setting remains as-is.
- Live read-only smoke checks passed for the home page status and metadata, robots, sitemap, `/create` status, noindex and no-store headers. Live `/api/health` returned `404`, because the new Worker code has not been deployed. Deployment is outside this task and remains unperformed.

## Verification

| Check | Result |
|---|---|
| `npm run typecheck` | Passed |
| `npm test` | Passed — 11 files, 37 tests |
| `npm run lint` | Passed with 9 pre-existing `no-explicit-any` warnings (including 2 in untouched Turnstile tests) |
| `npm run build` | Passed |
| `npm run build:worker` | Passed — Wrangler dry-run only |
| `npm run test:integration` | Passed against local Wrangler D1; no migration pending; added health/body-cap checks passed |
| `npm run test:e2e` | Passed — 37 browser tests against the isolated local E2E D1 |
| GitHub Actions | Workflow added; hosted run has not yet been observed |
| Production smoke | 7 checks passed; `/api/health` is 404 on the currently deployed Worker |

Before Playwright ran, the existing `e2e/artifacts/` directory was backed up and its previous content restored after the run. Generated test reports remain local; the pre-existing user screenshot modifications are not included in this phase commit.

## Files in the phase change

- `.github/workflows/ci.yml`
- `stitch_momentworld_social_celebration_platform/workers/app.ts`
- `stitch_momentworld_social_celebration_platform/scripts/test-d1-integration.mjs`
- `stitch_momentworld_social_celebration_platform/scripts/production-smoke.mjs`
- `stitch_momentworld_social_celebration_platform/docs/production-runbook.md`
- `stitch_momentworld_social_celebration_platform/PHASE_2_5_STABILITY_REPORT.md`

## Remaining items and gate

1. Push this branch to observe hosted GitHub Actions CI. No production release is authorized by this task.
2. After a separately approved Worker release, rerun the GET-only production smoke so `/api/health` can be confirmed live.
3. Existing ESLint `any` warnings remain; they are unrelated to this stability scope.
4. Turnstile restoration remains explicitly out of scope.

Local functional gates pass, so Phase 3 work can proceed on its separately named branch. Hosted CI and deployed health are explicitly recorded as pending and must not be represented as completed.
