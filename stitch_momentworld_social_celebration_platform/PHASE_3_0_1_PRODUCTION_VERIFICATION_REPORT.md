# WishSpark Phase 3.0.1 — Production Verification Report

## 1. Execution summary

Branch: `codex/phase-3-0-1-production-hardening`

Base commit: `136a487f101bd3c1b791b20bda90fea3a7b9482a`

Scope: read-only verification of `https://newyear.wishspark.party/`, local code/data-integrity fixes, and isolated local D1/Playwright tests.

Production was not written to. No production migration, deployment, secret change, Turnstile change, calendar creation, Guest Session, or wish submission was performed. Existing user-modified screenshot/audit files were preserved. Playwright rewrote some tracked visual snapshots during its run; only those test-generated snapshots that were clean at task start were restored.

## 2. Changes

- `workers/app.ts`
  - `recordGrowthEvent()` now returns `true` only when D1 reports at least one inserted row; duplicate dedupe keys and D1 errors return `false`.
  - Added `resolveVerifiedReferral()`. Referral attribution now requires a valid 32-character source ID, an existing source calendar, and a valid, unexpired Guest Cookie scoped to that exact calendar. Missing, malformed, nonexistent, forged, and cross-calendar referral identities are ignored while ordinary calendar creation continues.
- `scripts/test-d1-integration.mjs`
  - Added real local Worker/D1 coverage for valid and invalid referral identity, duplicate event response, and zero-denominator analytics.
- `tests/growth.test.ts`
  - Added unit tests for D1 insert/duplicate/error results and referral resolution.
- `scripts/production-smoke.mjs`
  - Extended the existing smoke script with API JSON/no-store/noindex checks and optional existing-calendar Owner/Party page checks. It validates `WISHSPARK_TEST_PUBLIC_ID`, never sends a cookie or mutating request, and prints explicit `SKIP` lines when no test ID is provided.
- `docs/growth-analytics.md`
  - Updated attribution requirements and metric definitions, including dedupe behavior and zero-denominator handling.

## 3. Production environment and D1

### Migration state

Read-only Wrangler migration listing reported no migrations to apply. A read-only `d1_migrations` query confirmed:

| Migration | Production status |
|---|---|
| `0001_initial.sql` | Applied |
| `0002_guest_expiry_and_rate_limit.sql` | Applied |
| `0003_replace_legacy_themes.sql` | Applied |
| `0004_social_growth.sql` | Applied |

`0004_social_growth.sql` is present in the live schema: `calendars.referral_calendar_id` and its index exist; `growth_events` exists with a unique `dedupe_key` and all three expected calendar/type, channel/type, and guest/type indexes. The SQL inspection reported zero rows written. No migration was applied in this phase.

### Production Worker

Cloudflare's read-only deployment history showed the active production version as `ccd2653a-6ceb-4e6c-a121-ac9fa9735931`, deployed before this Phase 3.0.1 branch. Cloudflare labels its source as unknown, so an exact source-commit equivalence check is unavailable. The live HTTP checks below validate observed runtime behavior; they do not prove the new local code has been deployed.

Production config still points `PUBLIC_ORIGIN` at `https://newyear.wishspark.party` and the `momentworld-production` database. `TURNSTILE_ENABLED=false` remains configured. It was deliberately not changed and remains a production abuse-control risk requiring separate authorization to restore Turnstile.

## 4. Production read-only verification

The extended script was run against the production origin with an existing public test calendar ID. No API credentials/cookies or private wish contents were requested or printed.

| Check | Result |
|---|---|
| Home HTTPS and status | PASS — HTTP 200 |
| Home title, description, canonical | PASS |
| `robots.txt`, `sitemap.xml` | PASS — HTTP 200 and expected production sitemap URL |
| `/create` private cache and `X-Robots-Tag` | PASS — `private, no-store`; `noindex` |
| `/api/health` JSON status | PASS — HTTP 200, JSON `data.status=ok` |
| API `Cache-Control` and `X-Robots-Tag` | PASS — no-store and noindex |
| Existing `/owner/{id}` page shell | PASS — HTTP 200, no-store and noindex |
| Existing `/party/{id}` dynamic title, OG, canonical | PASS — HTTP 200 |
| Existing `/party/{id}` cache and index headers | PASS — private no-store and noindex |

Production smoke result: **14/14 checks passed** with the test ID. A second run without the optional ID produced explicit Owner and Party `SKIP` results and passed all 11 non-dynamic checks. These were GET-only checks. No 500 was observed in the tested endpoints; cross-origin behavior was not exercised. Production owner-only API authorization was not exercised because this phase did not use owner credentials.

## 5. Growth data integrity and privacy

- `shareClicks`: count of accepted client share-click events, deduplicated by event UUID; it records an action, not delivery.
- `uniqueFriends`: distinct calendar-scoped Guest IDs with a first verified visit; repeat visits do not add another friend.
- `wishesReceived`: successful wish inserts, each identified by its wish ID.
- `wishesRevealed`: first successful reveal per door; repeat reveal requests do not add another event.
- `friendCreateClicks`: accepted, deduplicated CTA events.
- `referredCalendars`: created calendars whose referral field points to this source calendar after a matching valid Guest Cookie was verified.
- `shareToVisit`: unique friends / share clicks.
- `visitToWish`: distinct wish submitters / unique friends.
- `visitToCalendar`: valid referred calendars / unique friends.
- Percentages are rounded to two decimals; zero denominator returns 0. A share-to-visit ratio may exceed 100% because one share can lead to multiple visitors.

Local tests confirm metrics exclude Guest IDs, names, cookies, and wish bodies. Repeated click IDs report `recorded: false`; repeated visit, wish, and reveal flows remain deduplicated. Referral tests prove invalid attribution does not fail normal calendar creation or increase the source's referred-calendar count.

## 6. Automated verification

All mutating/business tests used local Wrangler D1, not production.

| Command | Result |
|---|---|
| `npm run typecheck` | PASS — 0 TypeScript errors |
| `npm test` | PASS — 12 files, 44 tests |
| `npm run lint` | PASS — 0 errors; 10 existing `no-explicit-any` warnings remain |
| `npm run build` | PASS — Vite production client build |
| `npm run build:worker` | PASS — Wrangler dry-run; 212 client assets |
| `npm run test:integration` | PASS — local D1 migrations and Worker API integration, including referral and duplicate event cases |
| `npm run test:e2e` | PASS — 38 Playwright tests, including the full invite → guest → wish → reveal → referral → analytics flow |
| `node --check` on smoke/integration scripts | PASS |
| `git diff --check` | PASS |

The 10 lint warnings are existing `any` warnings in Worker/Turnstile code; this phase added no new lint warning. Playwright reported Node's `NO_COLOR`/`FORCE_COLOR` warning, which did not affect tests.

## 7. Security and outstanding issues

1. Production Turnstile remains disabled (`TURNSTILE_ENABLED=false`). Do not treat production calendar creation as bot-protected until the product owner separately authorizes and verifies Turnstile restoration.
2. Production owner-authorized APIs were not exercised with owner credentials; only the public page shell and noindex/no-store headers were checked.
3. Production deployment metadata does not expose its source commit, so Cloudflare runtime and Git commit cannot be matched exactly. Phase 3.0.1 code is not deployed in this phase.
4. Lint has 10 existing `any` warnings, with no errors.
5. Analytics are browser-cookie identity metrics, not verified-human counts; multiple browsers/devices can represent the same person.

## 8. Deployment readiness and next phase

**Status: READY WITH WARNINGS for review and a later deployment decision.** Local quality gates pass and production D1 has all migrations through `0004`. However, Phase 3.0.1 changes are not deployed, production Turnstile is disabled, and privileged production API checks were intentionally omitted. This report does not authorize production deployment.

Suggested Phase 3.1 sequence:

1. Decide and separately authorize the production Turnstile state.
2. Review/merge Phase 3.0.1 and deploy only after the Turnstile policy and rollout plan are resolved.
3. Run post-deploy read-only smoke checks and verify dynamic OG behavior again.
4. Then expand growth analytics definitions or add aggregate reporting only if product requirements call for it.
