# WishSpark Production Runbook

This runbook documents safe operational checks for `https://newyear.wishspark.party/`. Production operations require an explicit release decision. Never run a migration, write test data, alter secrets, or deploy production as part of a read-only smoke check.

## Read-only health and SEO smoke check

From the application directory:

```sh
npm run build
node scripts/production-smoke.mjs
```

The script issues only HTTPS `GET` requests to `/`, `/robots.txt`, `/sitemap.xml`, `/create`, and `/api/health`. It validates status, public metadata, canonical URL, private-page `noindex` and `no-store`, and health response. To inspect a separately approved HTTPS preview origin, set `WISHSPARK_ORIGIN`; do not point the script at a write-capable API workflow.

## Local development

1. Install the locked dependencies with `npm ci`.
2. Apply Wrangler SQL migrations only to local D1 using `npm run db:local`.
3. Start the local Worker with `npm run cf:dev`. Use a local-only `SESSION_SECRET`; never copy a production secret into `.dev.vars` or CI.
4. Run `npm run test:integration` and `npm run test:e2e`; E2E uses `e2e/wrangler.toml` and its isolated local D1 binding.

## Release checklist

- Review CI status and the phase report for the exact commit being released.
- Confirm the intended Wrangler environment and bindings from `wrangler.toml` before any operation.
- Back up/confirm recovery procedures before a separately authorized D1 migration.
- Deploy only after explicit approval. This runbook does not authorize `npm run db:production` or `npm run deploy:production`.
- After an approved deployment, run `node scripts/production-smoke.mjs`; the script does not create calendars or modify data.

## Incident notes

Use the `X-Request-ID` response header to correlate a failed request with Worker platform logs. Application logs must not contain cookies, tokens, raw IP addresses, or wish text. Return only a generic client error for unexpected failures; investigate using request IDs and sanitized error classes.
