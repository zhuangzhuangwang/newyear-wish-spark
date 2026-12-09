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
3. Run `npx wrangler d1 migrations apply momentworld --local`.
4. Run `npm run dev` for the Vite UI, or `npm run build && npm run cf:dev` to exercise the Worker and static assets together.

Local Turnstile verification is bypassed when `APP_ENV=development` and no secret is configured. Configure `TURNSTILE_SECRET` to test the real challenge path.

## Cloudflare setup and deployment

Create separate D1 databases and R2 buckets for staging and production. Copy each D1 id into the matching `[[d1_databases]]` binding/environment in `wrangler.toml` and configure the production domains. Set secrets separately with `wrangler secret put SESSION_SECRET --env staging` / `--env production`; set `TURNSTILE_SECRET` in environments that use Turnstile. Create a Turnstile widget and put its site key in the client when enabling the challenge UI.

Apply migrations: `npm run db:staging` and `npm run db:production`. Deploy with `npm run deploy:staging`; after smoke review, deploy with `npm run deploy:production`.

## API

- `POST /api/calendars`: validated calendar creation and twelve empty doors. Owner token is held only in a Secure (HTTPS), HttpOnly cookie; the public id is not an owner credential.
- `GET /api/calendars/:publicId`: public metadata, door occupancy and sender only; never wish text.
- `POST /api/calendars/:publicId/guest-session`: issues a signed HttpOnly guest cookie.
- `POST /api/calendars/:publicId/wishes`: validates wish fields; unique door constraint and conditional insert enforce one wish per door and max three per guest.
- `POST /api/calendars/:publicId/doors/:doorId/reveal`: owner-cookie check and server date check; returns body only after opening.

R2 is bound for future first-party media. This initial delivery does not upload or fabricate theme assets. Payment, owner recovery, deletion/moderation, analytics, and full owner calendar UI remain unimplemented.
