# MomentWorld

React + Vite + TypeScript client with a Cloudflare Worker API, D1 (SQLite) persistence, Drizzle schema, R2 binding, and optional Turnstile verification.

## Environments

- Local: default Wrangler environment, local D1 and `.dev.vars`.
- Staging: `wrangler --env staging`; use a dedicated D1 database, R2 bucket, secrets, and staging hostname.
- Production: `wrangler --env production`; use separate production resources and secrets.

Never reuse the staging database in production. `wrangler.toml` deliberately has a placeholder database id; bind real resource ids before deployment.

## Local development

1. Install Node 20+ dependencies with `npm install`.
2. Copy `.dev.vars.example` to `.dev.vars` and set a random `SESSION_SECRET` (32+ random bytes encoded as text).
3. Apply schema changes with `npm run db:local`.
4. Run `npm run dev` for Vite UI, or `npm run build && npm run cf:dev` to exercise the Worker and static assets together.
5. Run `npm test`, then `npm run test:integration` for the local D1 Worker API flow.

Local Turnstile verification is bypassed only when `APP_ENV=development` and no secret is configured. Set `VITE_TURNSTILE_SITE_KEY` in `.env.local` to exercise the browser widget; set `TURNSTILE_SECRET` in `.dev.vars` to verify tokens against Siteverify. Production builds disable creation if the site key is missing; the Worker fails closed if its secret or a valid token is missing.

## Cloudflare setup and deployment

Create separate D1 databases and R2 buckets for staging and production. Copy each D1 id into the matching `[[d1_databases]]` binding/environment in `wrangler.toml` and configure the real domains. Set `SESSION_SECRET` and `TURNSTILE_SECRET` separately with `wrangler secret put` for each environment. Inject `VITE_TURNSTILE_SITE_KEY` into each Vite build; it is public, while the verification secret remains a Worker secret. Both are required for production verification.

Apply migrations: `npm run db:staging` and `npm run db:production`. Deploy with `npm run deploy:staging`; after smoke review, deploy with `npm run deploy:production`.

## API

- `POST /api/calendars`: validated calendar creation and twelve empty doors. Owner token is held only in a Secure (HTTPS), HttpOnly cookie; the public id is not an owner credential.
- `GET /api/calendars/:publicId`: public metadata, door occupancy and sender only; never wish text.
- `POST /api/calendars/:publicId/guest-session`: reuses a valid signed HttpOnly guest cookie or creates a 90-day session; new sessions are throttled per IP/calendar.
- `GET /api/calendars/:publicId/guest-status`: returns the signed-in guest's own submission count and remaining quota.
- `POST /api/calendars/:publicId/wishes`: validates wish fields; unique door constraint and conditional insert enforce one wish per door and max three per guest.
- `GET/PATCH /api/calendars/:publicId/owner`: owner-only calendar and door state; wish text is returned only for opened doors. PATCH updates title/theme.
- `GET /api/calendars/:publicId/share`: owner-only share URL.
- `POST /api/calendars/:publicId/doors/:doorId/reveal`: owner-cookie and ownership checks; the Worker evaluates the reveal date in the calendar timezone.

Guest cookies identify a browser session, not a verified person. A visitor can evade per-calendar limits using another browser, cleared cookies, or a different IP; issuance throttling raises the cost but is not account-level enforcement.

Migration `0002_guest_expiry_and_rate_limit.sql` adds 90-day guest expiry and a per-IP/calendar creation throttle. Integration tests use Wrangler local D1 and do not target remote environments.

R2 is bound for future first-party media. This initial delivery does not upload or fabricate theme assets. Payment, owner credential recovery, deletion/moderation, analytics, and R2 media upload remain unimplemented.
