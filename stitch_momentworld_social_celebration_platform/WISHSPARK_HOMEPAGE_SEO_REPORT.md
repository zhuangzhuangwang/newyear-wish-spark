# WishSpark Homepage SEO & GEO Optimization Report

**Branch:** `codex/seo-homepage-foundation`
**Production URL:** https://newyear.wishspark.party/
**Scope:** Homepage content, technical SEO/GEO and local verification only. No production deployment, database migration, API contract, cookie, permission or Turnstile changes were made.

## 1. Baseline

The root route renders the calendar creator (`CreateCalendarPage`); there was no separate `HomePage`. Before this work, the Vite HTML shell provided metadata and a minimal React root, while the primary page content was produced after client JavaScript mounted. The existing calendar creator, theme selector and API-backed creation flow were retained.

## 2. Homepage content

The creator remains first. Editorial content follows it on the same route, with no new SEO routes:

1. What Is a New Year Wishes Calendar?
2. How Does WishSpark Work? — four steps using existing local product artwork.
3. Your Free Online New Year Wishes Calendar — concrete feature facts.
4. Choose Your New Year Calendar Theme — all eight themes from the shared theme configuration.
5. Who Is WishSpark For? — friends, best friends, family, couples, long-distance friends, and groups.
6. New Year Wishes and Ideas to Share — six categories with two examples each.
7. FAQ — ten questions in a native, keyboard-operable `details/summary` accordion.
8. Final CTA and footer links to real homepage anchors.

The product introduction is within the requested 120–180 words. Each of the four steps and six audience descriptions is within 30–50 words; each FAQ answer is within 40–80 words. FAQ answers describe the current browser-identity limit accurately and do not present it as a person-level account limit. Unavailable Privacy Policy, Terms and Contact routes were omitted rather than linked to nonexistent pages.

## 3. Keyword and GEO coverage

Related phrases are placed in useful headings and explanatory copy rather than repeated as keyword lists:

- Primary: **New Year wishes calendar**, **free New Year wishes calendar**.
- Product descriptors: **online New Year wishes calendar**, **digital advent calendar**, **online advent calendar for friends and family**.
- Supporting entities: **12 doors**, calendar themes, invitation link, secret wishes, daily/scheduled reveals, friends and family.

The page defines WishSpark consistently as a free online New Year wishes calendar with 12 doors and the flow Create → Invite → Receive Wishes → Reveal. FAQ answers give direct, implementation-grounded responses; no reviews, user counts, ratings or unsupported privacy claims were added.

## 4. Metadata and structured data

- Title: `WishSpark | Free New Year Wishes Calendar with Friends`
- Description: `Create a free New Year wishes calendar with 12 surprise doors. Invite friends and family to leave secret wishes, then reveal them on your chosen date. No account needed.`
- Canonical points to `https://newyear.wishspark.party/`.
- Open Graph and Twitter metadata use the same title/description and the existing local WishSpark image.
- Organization, WebSite and WebApplication JSON-LD remain present with the WishSpark entity name.
- A single FAQPage JSON-LD block is generated from the same FAQ data rendered visibly in the page. It is included only in the prerendered homepage HTML.
- The homepage has one H1; section headings use H2 and FAQ questions use H3.

## 5. Sitemap and robots

`public/sitemap.xml` remains limited to the single indexable homepage. It does not list private or nonexistent routes.

`public/robots.txt` was checked and left unchanged: Googlebot, Bingbot and OAI-SearchBot are allowed according to the existing policy, GPTBot remains separately disallowed, and the sitemap is declared. No private routes were newly blocked from crawling.

## 6. Initial HTML and private routes

A minimal build-time React prerender step writes the homepage markup and FAQ JSON-LD into `dist/client/index.html`; it uses the existing Vite/React stack and adds no dependency or full SSR framework. The homepage hydrates the existing creation experience. Other application routes continue to client-mount; Worker handling removes the homepage prerender shell and homepage-only FAQPage JSON-LD from non-home static responses. Existing private `/create`, `/owner/*`, `/party/*` and API noindex/no-store behavior is retained.

The production-built application was served locally by the Worker/D1 Playwright setup. Tests inspected the raw HTML and loaded the page with JavaScript disabled; H1, intro, How It Works, themes, FAQ, FAQ schema and internal links were present without client JavaScript. This is a local build validation, not a post-deployment production crawl.

## 7. UI, accessibility and performance

Editorial sections use the existing Magical Midnight visual system and local assets. Images have alt text and intrinsic dimensions; below-the-fold artwork is lazy-loaded. The native FAQ accordion supports keyboard interaction, focus remains visible, and reduced-motion is covered. Responsive checks cover 1440, 1024, 768, 390 and 320 px without horizontal overflow.

Final Vite bundle sizes:

- JavaScript: 347.56 KB raw / 105.03 KB gzip.
- CSS: 117.09 KB raw / 22.94 KB gzip.
- HTML shell: 3.51 KB raw / 0.91 KB gzip.

No Lighthouse or field Core Web Vitals measurement was run, so no CWV score is claimed.

## 8. Tests actually run

| Check | Result |
|---|---|
| `npm run typecheck` | Passed |
| `npm run lint` | Passed, 0 errors; 10 existing `no-explicit-any` warnings in `tests/turnstile.test.ts` and `workers/app.ts` |
| `npm test` | Passed: 12 files, 45 tests |
| `npm run build` | Passed; prerendered homepage and 10 visible FAQs |
| `npm run build:worker` | Passed Wrangler dry-run; development D1 binding only |
| `npm run test:integration` | Passed against local D1; migrations and integration checks completed |
| `npm run test:e2e` | Passed: 41 tests using local Worker and D1 |
| `npx playwright test e2e/homepage-seo.spec.ts` | Passed: 3 tests; no-JS raw HTML, accordion, responsive views, hydration, anchors and reduced motion |

The local D1 test did not use or modify Production D1.

## 9. Screenshots

Generated from the local Worker-served production build:

- Desktop: [1440 px](/Users/zhuang.wang/.codex/worktrees/wishspark-seo-homepage/newyear/stitch_momentworld_social_celebration_platform/e2e/artifacts/seo-homepage/homepage-1440.png)
- Laptop: [1024 px](/Users/zhuang.wang/.codex/worktrees/wishspark-seo-homepage/newyear/stitch_momentworld_social_celebration_platform/e2e/artifacts/seo-homepage/homepage-1024.png)
- Tablet: [768 px](/Users/zhuang.wang/.codex/worktrees/wishspark-seo-homepage/newyear/stitch_momentworld_social_celebration_platform/e2e/artifacts/seo-homepage/homepage-768.png)
- Mobile: [390 px](/Users/zhuang.wang/.codex/worktrees/wishspark-seo-homepage/newyear/stitch_momentworld_social_celebration_platform/e2e/artifacts/seo-homepage/homepage-390.png)
- Small mobile: [320 px](/Users/zhuang.wang/.codex/worktrees/wishspark-seo-homepage/newyear/stitch_momentworld_social_celebration_platform/e2e/artifacts/seo-homepage/homepage-320.png)
- [Full page](/Users/zhuang.wang/.codex/worktrees/wishspark-seo-homepage/newyear/stitch_momentworld_social_celebration_platform/e2e/artifacts/seo-homepage/homepage-full-page.png)
- [Expanded FAQ](/Users/zhuang.wang/.codex/worktrees/wishspark-seo-homepage/newyear/stitch_momentworld_social_celebration_platform/e2e/artifacts/seo-homepage/faq-expanded.png)
- [Theme section](/Users/zhuang.wang/.codex/worktrees/wishspark-seo-homepage/newyear/stitch_momentworld_social_celebration_platform/e2e/artifacts/seo-homepage/theme-section.png)

## 10. Changed files

- `app/App.tsx`
- `app/main.tsx`
- `app/pages/CreateCalendarPage.tsx`
- `app/pages/HomepageEditorialContent.tsx` (new)
- `app/style.css`
- `index.html`
- `package.json`
- `scripts/prerender-home.mjs` (new)
- `tests/seo.test.ts`
- `workers/app.ts`
- `e2e/homepage-seo.spec.ts` (new)
- `e2e/artifacts/seo-homepage/*` (new screenshots)
- `WISHSPARK_HOMEPAGE_SEO_REPORT.md` (this report)

## 11. Remaining items

- Production HTML, headers, robots and sitemap were not rechecked after deployment because production deployment was explicitly out of scope.
- Privacy, Terms and Contact destinations do not exist in the current app and therefore are not linked.
- Lighthouse/Core Web Vitals measurements were not collected.
- Ten existing ESLint warnings remain; no rules were disabled and no new warnings were introduced.
