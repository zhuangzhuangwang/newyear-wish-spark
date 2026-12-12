# WishSpark Phase 3.2 — Questions & Ideas Report

## Delivery status

Implemented the public Questions & Ideas module on the existing homepage. It uses the existing React/Vite frontend, Cloudflare Worker API, and D1 persistence. This work is on `codex/phase-3.2-questions-ideas`, based on `origin/main` at `86bbaa1e7e8410ab90dbf6b1d2f98b19a7bf29dd`.

No production database, production secrets, or Cloudflare deployment were touched. Nothing was pushed or merged.

## Features

- Added the Questions & Ideas section after the existing homepage CTA and before the footer, with a new left-side homepage anchor.
- Added anonymous and named root comments, one-level replies, cancellation, reporting, stable keyset pagination, loading/empty/error states, retries, and success feedback.
- The comment list loads when the section nears the viewport so it does not trigger an API request during creation-form editing.
- Text is rendered as plain text. User comments are not converted into HTML or clickable links.
- Uses existing WishSpark visual components and colors, with desktop columns and a single-column mobile layout.

## Database and APIs

Added forward-only migration `drizzle/0005_community_comments.sql` and Drizzle definitions in `app/db/schema.ts` for:

- `community_comments`, including self-reference, visible/hidden status, content constraints, and indexes.
- `community_comment_reports`, including reason validation and a unique `(comment_id, reporter_hash)` constraint.
- `community_rate_limits`, with atomic fixed-window counters.

The Worker now provides:

- `GET /api/community/comments?limit=10&cursor=…` — latest-first root comments, oldest-first visible replies, keyset pagination.
- `POST /api/community/comments` — validates and persists a root comment or a reply.
- `POST /api/community/comments/:id/report` — validates and records one report per IP hash and comment.

Writes check the existing Origin policy, JSON content type, bounded JSON body, server-side lengths, honeypot, and parent visibility/depth. Rate limits are 5 comments/replies per 5 minutes, 20 per hour, and 10 reports per hour per HMAC-derived IP identifier. Raw IP addresses are not persisted. Responses inherit `no-store, private` headers. Hidden roots and their replies are omitted, and hidden roots cannot be replied to or reported.

Added `docs/community-moderation.md` with the manual D1 review and hide procedure. No moderation dashboard was added.

## Files changed

- `app/components/community/CommentCard.tsx`
- `app/components/community/CommentForm.tsx`
- `app/components/community/CommentList.tsx`
- `app/components/community/QuestionsIdeasSection.tsx`
- `app/components/community/ReplyForm.tsx`
- `app/components/community/ReportCommentDialog.tsx`
- `app/db/schema.ts`
- `app/lib/community.ts`
- `app/pages/HomepageEditorialContent.tsx`
- `app/style.css`
- `app/types/community.ts`
- `docs/community-moderation.md`
- `drizzle/0005_community_comments.sql`
- `e2e/homepage-seo.spec.ts`
- `e2e/phase-3-2-community.spec.ts`
- `scripts/test-d1-integration.mjs`
- `tests/community.test.ts`
- `tests/database.test.ts`
- `workers/app.ts`
- `workers/community.ts`
- `e2e/artifacts/phase-3-2/*.png`

## Verification

All requested checks were run locally:

| Check | Result |
|---|---|
| `npm run typecheck` | Passed |
| `npm test` | Passed — 13 files, 52 tests |
| `npm run lint` | Passed with 0 errors; 10 existing `any` warnings remain in `tests/turnstile.test.ts` and pre-existing areas of `workers/app.ts` |
| `npm run build` | Passed; homepage prerender completed |
| `npm run build:worker` | Passed — Wrangler dry-run only |
| `npm run test:integration` | Passed against local Wrangler/D1, including community validation, comments, replies, pagination, the 5-minute comment cap, hourly report cap, duplicate reports, honeypot, Origin/content-type, and hidden-content isolation |
| `npm run test:e2e` | Passed — 49 tests, including all 7 new community browser tests |
| `git diff --check` | Passed |

Playwright ran with the isolated `momentworld-e2e` local D1 configured by `e2e/wrangler.toml`. Community test setup clears only community tables in that local test database so repeated runs stay deterministic. It does not connect to production D1. The 20-per-hour comment ceiling is configured in addition to the stricter 5-per-5-minute ceiling; integration tests exercise the 5-minute comment ceiling and the separate hourly report ceiling.

## Screenshots

All saved in `e2e/artifacts/phase-3-2/`:

- `questions-ideas-empty-desktop.png`
- `questions-ideas-comments-desktop.png`
- `questions-ideas-reply-open-desktop.png`
- `questions-ideas-report-dialog.png`
- `questions-ideas-mobile-list-form.png`
- `questions-ideas-mobile-reply.png`

Responsive E2E checks cover 320, 375, 768, and 1440 CSS pixels and assert no horizontal overflow.

## Deployment steps for a later authorized release

1. Review and apply `drizzle/0005_community_comments.sql` to the intended production D1 database.
2. Deploy the Worker and static assets using the repository’s existing Cloudflare production workflow.
3. Smoke-test comment listing, posting, replying, reporting, and hidden-comment filtering on the production domain.

These steps were not executed in this phase.

## Remaining considerations

- Moderation is manual through D1; there is no admin interface by design.
- Public comments are unmoderated until a report is reviewed. Rate limits and the honeypot reduce basic abuse but do not replace human moderation.
- Lint still reports the 10 noted existing `any` warnings; this phase introduced no new lint warnings.
