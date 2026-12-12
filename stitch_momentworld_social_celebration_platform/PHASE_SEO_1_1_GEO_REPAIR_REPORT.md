# WishSpark Phase SEO 1.1 — GEO Main Content Repair

## Finding

The audit showed 185 words of main content and fewer than two substantive H2 sections. The text itself was present in the prerendered initial HTML, but `CreateCalendarPage` closed its `<main>` after the creation experience and rendered `HomepageEditorialContent` as a sibling outside the main landmark. This caused main-content extractors to see mostly the creation form and preview, while missing the product definition, how-it-works, theme, FAQ, community, and CTA sections.

## Repair

- The homepage now has one `<main>` containing both the creation experience and the editorial content.
- The creation experience is a `<section>` inside that main landmark, with its existing H1 associated by `aria-labelledby`.
- No form fields, layout columns, copy, API calls, route behavior, or business logic were changed.
- Added E2E assertions that the homepage has exactly one main landmark, contains the product sections inside it, and exposes at least eight H2 headings there.

## Measured output

The production build output was checked directly:

- One `<main>` landmark.
- Nine H2 headings inside it: two creation/preview headings and seven homepage content section headings.
- 1,019 whitespace-delimited words by a simple tag-stripping count over the entire main landmark. This includes form labels, theme cards, FAQs, and utility/community copy, so it is not the same as the SEO tool’s running-prose metric.
- The dedicated core-copy count remains separately tested within the requested 400–550 word range.

The expected outcome is that analyzers which restrict extraction to `<main>` can now see the existing substantive content and headings. A third-party audit’s exact score can only be confirmed by rerunning that same tool after release.

## Validation

- `npm run typecheck` — passed.
- `npm test` — 13 files, 53 tests passed.
- `npm run lint` — passed with 0 errors and 10 pre-existing `any` warnings.
- `npm run build` — passed; homepage and 5 visible FAQs prerendered.
- `npm run build:worker` — passed Wrangler dry-run.
- `npm run test:integration` — passed against local D1; no migrations applied.
- `npm run test:e2e` — 51 passed.
- `git diff --check` — passed.

## Release status

This repair is on branch `codex/fix-geo-content-depth`, based on merged `main` at `909535e1018717be4297d43ece1054331f209a6e`. It has not yet been pushed or deployed at the time this report was first written. No production D1 migration or secret change is involved.
