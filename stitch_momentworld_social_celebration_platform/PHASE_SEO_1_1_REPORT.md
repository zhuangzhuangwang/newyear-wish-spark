# WishSpark Phase SEO 1.1 — Homepage SEO & GEO Report

## Scope and release status

Implemented the homepage SEO/GEO work on branch `codex/phase-seo-1-1-homepage-seo-geo`, based on `main` at `74fd1ebf50b17f5104150992e2c4e3ee9dccecb4`.

Implementation commit: `3e54aadee894260cefaaea3a8ca9380d7cece834` (`feat(seo): optimize WishSpark homepage SEO and GEO`).

The Phase SEO 1.1 implementation was merged through PR #13 and deployed to Production as Worker version `5f90231b-dd04-4375-8423-0deb80e937f0`. This report was first authored before that release. A follow-up semantic main-content repair is being tracked separately in `PHASE_SEO_1_1_GEO_REPAIR_REPORT.md`. Neither change modifies production D1, schema, or secrets.

## What changed

- The creation page, which is the `/` entry page, now uses the requested H1: **“A Free Online New Year Wishes Calendar”** and explains the 12-door calendar, inviting friends, and revealing wishes in the first-screen copy.
- Reworked the editorial homepage below the creation experience into this order: product definition, how it works, product explanation, theme guide, FAQ, Questions & Ideas, and final CTA. The product explanation is factual and measured by a test to stay between 400 and 550 words. The theme guide is generated from the eight supported theme configurations rather than a separate, drifting list.
- Added six in-page navigation anchors with active section feedback, and made the theme selector fit narrow screens without horizontal overflow.
- Updated the HTML document metadata to consistent WishSpark branding, canonical URL, Open Graph and Twitter tags, and accurate Organization, WebSite, WebApplication, and WebPage JSON-LD. FAQPage markup is rendered by the existing prerender flow only for the five FAQs actually shown on the page. No ratings or reviews are invented.
- Added SVG, 48px PNG, and Apple touch favicons, and linked them in the initial HTML.
- Expanded homepage prerender tests and Worker route handling. Private calendar routes remain `noindex` and `no-store`; malformed or nonexistent private IDs and unknown application/static paths return a real 404 instead of the SPA shell with HTTP 200. Existing valid calendar rendering and dynamic share metadata are preserved.
- Updated production smoke expectations for the new metadata and route behavior.

No API contract, business logic, D1 schema, migration, cookie, or user data model was changed.

## SEO and GEO checks

| Item | Before | After | Result |
| --- | --- | --- | --- |
| Soft 404 | Unknown routes and missing assets could fall through to the SPA HTML with HTTP 200. | Worker returns a generic HTTP 404 for invalid calendar IDs, unknown app routes, and missing assets. | Covered by Worker integration and Playwright. |
| Favicon | No favicon declarations in the initial homepage HTML; deployed paths returned SPA HTML. | SVG, 48px PNG, and Apple touch icon are real build assets declared in initial HTML. | Local Worker tests verify their responses; live production is not deployed yet. |
| Title | Older generic WishSpark title. | `WishSpark — Free Online New Year Wishes Calendar`. | Present in initial HTML and covered by tests. |
| Description | Older description did not use the requested product framing. | Accurate 12-door, invite, and reveal summary. | Present in initial HTML and covered by tests. |
| Canonical | Correct production canonical already existed. | Kept at `https://newyear.wishspark.party/`. | Verified. |
| OG metadata | Existing share tags did not fully match the new title/description. | Open Graph and Twitter metadata now match the homepage identity and use the existing real image. | Verified in initial HTML and build output. |
| Structured data | Existing graph did not identify the page consistently. | Organization, WebSite, WebApplication, WebPage plus FAQPage for the five visible FAQs. | JSON-LD content and FAQ parity are tested. |
| Heading hierarchy | Homepage used the prior H1 and lacked the requested product section order. | One H1, five core H2 sections, and FAQ questions as H3. | Verified in prerender and E2E. |
| Content depth | Prior core copy was reported at about 196 English words. | Product explanation and three steps total in the tested 400–550 word range. | Word-count regression test passes. |
| GEO content | Direct product answers and consistent feature explanation were limited. | Defines WishSpark, explains create/invite/reveal, supported themes, free use, and guest browser limits. | Uses current product facts; no fabricated metrics or reviews. |

### Homepage heading structure

- **H1:** A Free Online New Year Wishes Calendar
- **H2:** What Is WishSpark?
- **H2:** How Does WishSpark Work?
- **H2:** Create a Free Online New Year Wishes Calendar
- **H2:** Explore New Year Calendar Themes
- **H2:** Frequently Asked Questions
- **H3:** Is WishSpark free to use?
- **H3:** Do I need to create an account?
- **H3:** How many doors does a WishSpark calendar have?
- **H3:** Can friends send wishes without creating an account?
- **H3:** When can I reveal the wishes?
- **H2:** Questions & Ideas
- **H2:** Make This New Year More Meaningful

| Area | Result |
| --- | --- |
| Initial HTML | Build prerenders the homepage and the visible FAQ content, so crawlers receive content in the HTML rather than an empty React root. |
| Title / description | Homepage has the requested “WishSpark — Free Online New Year Wishes Calendar” title and an accurate description. |
| Canonical | Uses `https://newyear.wishspark.party/`. |
| Social metadata | Open Graph and Twitter title, description, URL, and the existing real share image are consistent. |
| Structured data | Organization, WebSite, WebApplication, WebPage, and visible FAQPage data are covered by tests. The product is identified as free; no unsupported account or review claims were added. |
| Private routes | `/create`, `/owner/*`, `/party/*`, and API responses are protected from indexing as appropriate. Valid private calendar pages are verified against D1 before returning the application page. |
| Robots and sitemap | Existing robots policy keeps Googlebot, Bingbot, and OAI-SearchBot allowed while handling GPTBot separately. The sitemap lists the canonical public homepage only. |
| GEO content | Directly answers what WishSpark is, how creation/invitation/reveals work, supported themes, whether an account is required, and the browser-identity nature of guest limits. No fabricated user testimonials or statistics were introduced. |
| Favicon routes | New assets are included in the build and validated through local Worker E2E. |

## Production comparison (read-only checks)

Before the Phase SEO 1.1 release, the live homepage had the older title/description, favicon URLs fell back to SPA HTML, and unknown paths returned 200. After the release, the production smoke test confirmed the new homepage metadata, favicon image content types, `/create` noindex/no-store, valid calendar routes, generic 404s for invalid routes and missing assets, and HTTP 200 for `robots.txt` and `sitemap.xml`.

The follow-up GEO repair moves the existing editorial sections into the single `<main>` landmark. That semantic adjustment is not included in Worker version `5f90231b-dd04-4375-8423-0deb80e937f0` yet; its release status is tracked in the repair report.

## Screenshots

Actual Playwright screenshots are in `e2e/artifacts/seo-homepage/`:

- `homepage-1440.png` — desktop
- `homepage-1024.png` — laptop
- `homepage-768.png` — tablet
- `homepage-390.png` — mobile
- `homepage-320.png` — narrow mobile
- `homepage-full-page.png` — full page
- `homepage-anchor-desktop.png`, `homepage-anchor-mobile.png` — anchor navigation
- `theme-section.png`, `faq-expanded.png` — theme guide and expanded FAQ

The 320px screenshot was visually inspected. The form, preview, theme cards, editorial sections, and community module fit the viewport without horizontal scrolling.

## Validation results

| Command | Result |
| --- | --- |
| `npm run typecheck` | Passed |
| `npm test` | Passed: 13 files, 53 tests |
| `npm run lint` | Passed with 0 errors; 10 existing `no-explicit-any` warnings remain (2 in `tests/turnstile.test.ts`, 8 in `workers/app.ts`) |
| `npm run build` | Passed; homepage and 5 visible FAQs prerendered |
| `npm run build:worker` | Passed Wrangler dry-run; 216 client assets read, 46.26 KiB upload / 11.31 KiB gzip |
| `npm run test:integration` | Passed against local D1; no unapplied migrations; security, quota, community, growth, and reveal coverage passed |
| `npm run test:e2e` | Passed: 51 tests |
| `git diff --check` | Passed |

Playwright covers initial prerendered metadata and FAQ structured data, live valid owner/party IDs against test D1, private/noindex behavior, invalid routes and missing assets, favicon responses, navigation and FAQ interaction, responsive widths 1440/1024/768/390/320, reduced motion, and screenshots. Existing creation, theme, owner, and friend flows were updated only where they asserted the homepage heading.

## Files changed

- `app/pages/CreateCalendarPage.tsx`
- `app/pages/HomepageEditorialContent.tsx`
- `app/style.css`
- `index.html`
- `workers/app.ts`
- `wrangler.toml`
- `e2e/wrangler.toml`
- `scripts/production-smoke.mjs`
- `tests/seo.test.ts`
- `e2e/homepage-seo.spec.ts`
- `e2e/create-calendar.spec.ts`
- `e2e/homepage.spec.ts`
- `e2e/momentworld.spec.ts`
- `e2e/theme-frame.spec.ts`
- `public/favicon.svg`
- `public/favicon-48.png`
- `public/apple-touch-icon.png`
- `e2e/artifacts/seo-homepage/*.png`

## Remaining items and risks

1. The semantic main-content repair needs its own release and a repeat audit in the same third-party GEO analyzer that produced the 185-word screenshot. Local structural checks cannot guarantee that tool’s exact score.
2. Submit or inspect the sitemap in Search Console and validate the homepage using URL Inspection. Search indexing and AI search citations are external outcomes and cannot be guaranteed by a code change.
3. The lint command reports 10 pre-existing `any` warnings; this phase did not broaden scope to unrelated Worker/test typing cleanup.
4. `run_worker_first` routes all paths through the Worker so it can decide whether to serve assets or a real 404. Local Worker integration, dry-run, and the previous production smoke passed.

## Recommendation

The original Phase SEO 1.1 change is deployed. Review and release the follow-up main-content repair separately, then rerun the GEO analyzer to verify its measured content depth and heading hierarchy.
