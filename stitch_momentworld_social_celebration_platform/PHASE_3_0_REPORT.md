# WishSpark Phase 3.0 — Social Growth Engine

## Scope and safety

Implemented on `codex/phase-3-social-growth`, based on Phase 2.5 commit `49bf9af73e46554b38b5952a8ebcd954be7fbf7d`. This phase adds referral attribution, share-source tracking, dynamic friend-calendar social metadata, and owner-only aggregate analytics. It does not change the React/Vite/Workers/D1 architecture.

No production deployment, remote D1 migration, production write, secret update, merge, or Turnstile change was performed. Migration `0004_social_growth.sql` was applied only to local D1 and the isolated local E2E D1.

## Delivered

- `GET /party/:publicId` now rewrites the existing SPA HTML with calendar-specific title, description, canonical, Open Graph, and Twitter metadata. The image is selected from eight theme-specific 1200×630 assets. Owner name and title are inserted through `HTMLRewriter`; wish content and private fields are not queried. The route remains `noindex` and `private, no-store`.
- Invite links identify the `copy`, `whatsapp`, `email`, or `native` channel with `via`; absent or invalid channel values are treated as `direct`. Copy events are recorded only after clipboard success. Share click does not claim message delivery.
- D1 migration `0004_social_growth.sql` adds a nullable self-reference on calendars and the constrained, indexed, deduplicated `growth_events` table. Business events are written server-side after successful creation, verified guest session, wish insert, and first reveal. Best-effort event failures do not fail the primary action.
- Calendar creation accepts an optional referral public ID, verifies the source exists, then stores its internal ID. Invalid/nonexistent references are rejected. The public friend-calendar API does not expose referral data.
- `POST /api/calendars/:publicId/events` accepts only authenticated `share_clicked` and `friend_create_clicked` events with a UUID and whitelisted channel. Server-owned event types cannot be sent through this endpoint.
- `GET /api/calendars/:publicId/analytics` requires the owner cookie and returns aggregate counts, channel totals, and percentages. It does not return guest identifiers, names, wish bodies, IP addresses, cookies, or tokens. The owner page includes loading, empty, retry/error, refresh, channel, and conversion states.
- Added `scripts/analytics/platform-growth.sql` and `docs/growth-analytics.md` with aggregate-only operator queries and metric definitions.
- Extended local D1 integration, migration/schema, share URL, regression, and end-to-end coverage.

## Main files

- `workers/app.ts`
- `drizzle/0004_social_growth.sql`
- `app/db/schema.ts`
- `app/lib/share.ts`, `app/lib/growth.ts`
- `app/components/owner/CalendarAnalyticsPanel.tsx`
- `app/components/owner/{InviteLinkPanel,SharePanel,SocialShareButtons}.tsx`
- `app/pages/{CalendarCreatedSuccess,CreateCalendarPage,FriendCalendarPage,OwnerCalendarPage}.tsx`
- `app/style.css`
- `scripts/analytics/platform-growth.sql`
- `docs/growth-analytics.md`
- `scripts/test-d1-integration.mjs`, `tests/{database,share}.test.ts`
- `e2e/phase-3-growth.spec.ts` and share-attribution regression assertions in existing E2E specs

## Verification results

Executed locally against Wrangler and local D1:

| Check | Result |
|---|---|
| `npm run typecheck` | Passed |
| `npm test` | 11 files, 39 tests passed |
| `npm run lint` | Passed with 10 existing `any` warnings; 0 errors |
| `npm run build` | Passed |
| `npm run build:worker` | Wrangler dry-run passed; 212 client assets read |
| `npm run test:integration` | Passed, including growth authorization, event validation/deduplication, referral attribution, analytics privacy, and dynamic OG metadata |
| `npm run test:e2e` | 38 passed, including the complete create → invite → visit → wish → reveal → referral → owner analytics flow |

The Phase 2.5 branch's GitHub Actions run `48734746007` completed successfully. Phase 3 GitHub Actions run [`48740926729`](https://github.com/zhuangzhuangwang/newyear-wish-spark/actions/runs/48740926729) completed successfully, including Playwright and browser report upload. CI uses local D1 and does not deploy production.

## Limitations and follow-up

- Analytics reflect observed browser actions and verified guest sessions, not successful delivery or message opens by external share services.
- Guest uniqueness is browser-cookie identity scoped to the calendar; it is not a verified human identity and can be reset across devices.
- Dynamic social metadata and the new migration have not been deployed or checked against production. Production deployment and remote migration remain a separate explicitly approved action.
- ESLint still reports 10 `any` warnings (including existing Worker and Turnstile test sites); there are no lint errors. Turnstile was intentionally left untouched per task instructions.

## Git and deployment status

Phase 3 is committed independently on `codex/phase-3-social-growth`. The branch is pushed to GitHub to run CI. It is not merged into `main`, and no production deployment was performed.
