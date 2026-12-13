# WishSpark

A Free New Year Wishes Calendar for Friends. **Make Every Celebration a Little More Magical.**

React + Vite + TypeScript client with a Cloudflare Worker API, D1 (SQLite) persistence, and Drizzle schema. Turnstile support exists in the code; R2 media upload is not implemented or bound in Production.

The public site is `https://newyear.wishspark.party/`. The homepage is the calendar creation experience: people create a 12-door calendar, invite friends to leave secret wishes, and reveal one surprise each day. Creating and joining do not require an account.

Public homepage metadata and its crawlable fallback content live in `index.html`; `public/robots.txt` and `public/sitemap.xml` are served as static assets. Worker response headers mark `/create`, `/owner/*`, `/party/*`, and `/api/*` as noindex. Do not put personal calendars or wishes in the sitemap or structured data.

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

Local Turnstile verification is bypassed only when `APP_ENV=development` and no secret is configured. Set `VITE_TURNSTILE_SITE_KEY` in `.env.local` to exercise the browser widget; set `TURNSTILE_SECRET` in `.dev.vars` to verify tokens against Siteverify. Production is currently configured with the operator-requested temporary `TURNSTILE_ENABLED=false` bypass; bot verification is not active until that setting is restored. When enabled, production creation must fail closed if its site key, Worker secret, or a valid token is missing.

## Cloudflare setup and deployment

Create separate D1 databases for staging and production. Copy each D1 id into the matching `[[d1_databases]]` binding/environment in `wrangler.toml` and configure the real domains. Set `SESSION_SECRET` and, when Turnstile is enabled, `TURNSTILE_SECRET` separately with `wrangler secret put` for each environment. Inject `VITE_TURNSTILE_SITE_KEY` into each Vite build; it is public, while the verification secret remains a Worker secret. R2 should be configured only with a separately reviewed media-upload feature.

Apply migrations: `npm run db:staging` and `npm run db:production`. Deploy with `npm run deploy:staging`; after smoke review, deploy with `npm run deploy:production`. The production build injects the public GTM container `GTM-KG82XXHZ`; local builds and CI omit analytics. The container is loaded only on the public homepage URL without query or fragment data, so private calendar routes and referral query parameters are not sent to GTM. A Google tag/GA4 configuration must be published in that GTM container for Analytics reports to receive events.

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

This delivery does not upload or fabricate theme assets. Payment, owner credential recovery, deletion/moderation, and R2 media upload remain unimplemented. Product growth analytics are first-party D1 aggregates; Google Analytics is handled separately through the production GTM container.
