# MomentWorld Phase 2.4 — Project Audit

## 1. Scope and baseline

This audit covers the Phase 2.4 preparation prompt only. No business UI, API, or database code has been changed.

- Repository: `zhuangzhuangwang/newyear-wish-spark`
- Project directory: `stitch_momentworld_social_celebration_platform/`
- Development branch: `phase-2.4-home-creation`
- Base branch: `main`
- Verified base commit: `f1bc21288e13ecb3ea9e06e8d562ca49a1ca7ca7` (Phase 2.3 merge)
- Worktree: clean after creating the development branch; no pre-existing user changes were found.
- `git fetch origin --prune` completed. Local `main` was fast-forwarded with `git pull --ff-only origin main`; the Phase 2.3 commit is an ancestor of `main`.
- The requested development branch did not already exist locally or on `origin`, so it was created from the verified `main` commit.

## 2. Current architecture

- `app/main.tsx` mounts the React application; `app/App.tsx` uses React Router routes for `/`, `/create`, `/owner/:id`, and `/party/:id`.
- Vite builds the React/TypeScript client to static assets. The Cloudflare Worker serves those assets and handles `/api/*` requests.
- `workers/app.ts` implements calendar creation, public calendar reads, guest sessions and wish submission, owner authorization/management, sharing, and reveal endpoints.
- D1 is the authoritative store. Calendar creation uses a D1 batch to create one calendar and its 12 doors. The existing schema and migrations need no Phase 2.4 change based on this audit.
- The owner credential is generated on the server and delivered through a signed, `HttpOnly`, `SameSite=Lax` cookie; it is not returned as a token for browser storage. Guest identity is also cookie-backed and scoped to a calendar.
- Turnstile is rendered by the existing creation page when `VITE_TURNSTILE_SITE_KEY` is configured. The Worker verifies the submitted token; development has a local bypass only when `APP_ENV=development` and no secret is configured.
- Existing reusable UI includes `AppShell`, `Button`, `DoorGrid`, `DoorCard`, `Modal`, `Toast`, and the shared API/copy helpers. The calendar door components currently express live server-backed states; a marketing/live preview should avoid implying that preview doors contain real wishes or have owner/guest permissions.

## 3. Current page and component findings

### Home (`app/pages/HomePage.tsx`)

- The page is a single centered Hero: eyebrow, heading, description, one `/create` link, and a decorative ornament.
- It does not yet contain the product calendar visual, How It Works steps, a second CTA section, or a marketing footer.
- `AppShell` currently supplies a brand link and “Magical Midnight” note, but no How It Works navigation or header CTA. Its footer is one line of copy, not navigation.
- The current route is already a working React Router route. The CTA is a real link to `/create`.

### Calendar creation (`app/pages/CreateCalendarPage.tsx`)

- The page is a single-column form with owner name, calendar name, a native theme `<select>`, first reveal date, time zone, Turnstile, and submit button.
- Existing field limits are owner name 40 characters and title 80 characters. The browser enforces required fields and a `min` date based on the visitor's current time zone. Time zone starts from `Intl.DateTimeFormat().resolvedOptions().timeZone` and is checked by the Worker.
- The client sends the existing contract: `ownerName`, `title`, `themeId`, `timezone`, `startDate`, and `turnstileToken` to `POST /api/calendars`.
- The Worker validates owner/title lengths, the four allowed theme IDs, a valid IANA time zone, and a calendar date; it verifies Turnstile before writing. The Worker returns `calendar`, `shareUrl`, and `ownerUrl`, sets the owner cookie, and creates all 12 doors. The current client types only `ownerUrl` and navigates immediately to `/owner/:id`, so the server-provided `shareUrl` is currently unused and there is no explicit creation-success/share state.
- Theme support is exactly `ny`, `house`, `valentine`, and `graduation` in both the page options and Worker validation. There are no other supported IDs to expose.
- The client date minimum is UI-only: Worker validation checks that `startDate` is a valid date, but does not reject a past date. The Phase 2.4 prompt says to preserve existing validation and does not explicitly authorize changing Worker rules; confirm whether the existing server rule is intentional before adding server-side past-date rejection.
- On request failure, the page shows the Worker error and preserves form input. It clears the Turnstile token and permits retry. The widget is not explicitly reset after a rejected token, so retry behavior should be verified in the browser before changing the widget lifecycle.
- A production build without a site key disables create and shows a configuration error; a local development build without the key shows the Worker development bypass note.

### Shared components and route privacy

- `AppShell` and `Button` are reasonable foundations to extend for marketing navigation and responsive CTA styles.
- The existing `DoorGrid` / `DoorCard` are stateful calendar controls driven by API data. They can inform the visual language, while a preview should have a clear preview-only component/model and no network calls.
- Friend and owner routes use the existing private-page metadata helper; Playwright currently verifies `noindex,nofollow` on these routes. Keep that behavior intact.
- `copyText` in `app/lib/api.ts` first uses Clipboard API and falls back to a temporary selectable textarea plus `execCommand`. The current friend share UI already exposes a manual-copy modal if copying fails; it can be reused for creation success.

## 4. Responsive and visual system

- `app/style.css` defines the Magical Midnight tokens, typography, shared button states, calendar/door styling, and reduced-motion override.
- Existing breakpoints include `min-width: 700px`, `max-width: 700px`, `max-width: 520px`, and `max-width: 360px`. The root document has a 320px minimum width. Calendar grids switch to four columns at desktop and retain the mobile three-column layout.
- The current creation form has no desktop two-column layout or preview breakpoint. Existing small-screen styles mostly target the owner/friend calendar and modal flows.
- `prefers-reduced-motion: reduce` globally minimizes animation and transition durations.
- `DESIGN.md` and `momentworld_design_system.md` establish the navy/purple background, burgundy wood, champagne gold, warm parchment, Playfair Display/Inter pairing, modest glow, touch-friendly controls, and reduced motion. Keep the Home/Create treatment within this system.

## 5. Stitch reference comparison

The requested Stitch exports exist:

- `01_homepage_desktop/code.html`
- `02_homepage_mobile/code.html`
- `v2_02_create_calendar_desktop/code.html`
- `v2_02_create_calendar_mobile/code.html`

The homepage references show a brand/header CTA, a prominent calendar visual, “How It Works” and the three create/invite/open stages. The current page has only the introductory hero and create link. Desktop and mobile references share the same user journey but arrange the visual and content differently.

The creation references show four theme choices as visual cards/radio options and a preview/success presentation; the desktop composition uses the form and calendar preview as the main paired content, while mobile stacks content. The current implementation uses a select and has no live preview or success/share panel.

The Stitch HTML files contain very large inline image payloads and presentation/demo behavior (including sample calendar content). They are reference material only. Reimplement the relevant layout in React/CSS, use no embedded Base64 artwork, do not show sample wishes as product data, and do not import the Stitch page wholesale.

## 6. API, identity, and data compatibility

- `POST /api/calendars` already accepts all required fields and returns both server-generated `shareUrl` and `ownerUrl`; no API contract change is needed for the requested UI flow.
- Owner credentials remain server-managed through the `HttpOnly` cookie. The success screen must use the existing `ownerUrl` only as a navigation path, must not persist credentials, and must share the server-returned `shareUrl` rather than derive a link or share the owner route.
- Theme IDs are validated by the Worker. A visual theme selector must send only the existing four IDs.
- There is no need for D1 migration or schema change for the preview, theme cards, success state, or CTA.
- Existing guest quota, privacy, reveal authorization, and animation flows are outside the UI scope except for regression coverage.

## 7. Existing automated coverage

- Playwright uses a built frontend served by a local Wrangler Worker with an isolated local D1 database (`e2e/wrangler.toml`), local Turnstile development path, and a test-only session secret.
- The 12 existing E2E tests primarily cover friend submissions, guest quota, privacy and owner authorization, owner title/share controls, and Phase 2.3 reveal/skip/reduced-motion behavior.
- Existing E2E helper creates a calendar through the real UI, checks the owner cookie and 12 doors, and enters through `/create`; however, there are no dedicated Home navigation/layout tests, visual theme-card tests, live-preview tests, creation success/share tests, validation/retry tests, or mobile creation screenshots.
- Existing unit/integration tests cover Worker date rules, DB constraints, Turnstile verification, API error envelopes, calendar UI state helpers, and reveal state. Keep these regression tests intact.

## 8. Planned implementation order (after audit approval)

1. **2.4.1 Home:** extend the marketing header/footer without changing private calendar navigation; build the hero and decorative 12-door preview from CSS/React, three “How It Works” steps, final CTA, and valid internal links; add responsive and reduced-motion coverage.
2. **2.4.2 Creation form:** keep the single-page form and exact API payload; build a two-column desktop / stacked mobile layout, four accessible theme cards, and a pure client-side `CalendarLivePreview` that uses date-only arithmetic (no local-midnight parsing) and never calls the API.
3. **2.4.3 Success and growth loop:** after the real Worker response, show the success state with the exact returned `shareUrl` and `ownerUrl`; reuse `copyText` and manual fallback; add a non-blocking create CTA after successful friend submission without changing quota/session behavior.
4. **2.4.4 SEO/accessibility/performance polish:** add honest indexable home/create metadata, keep private routes noindex, verify semantic structure/labels/focus/errors/contrast, and avoid new large dependencies or inline image payloads.
5. **2.4.5 QA and delivery:** add real Worker/D1-backed E2E for home/create/share/failure paths, capture actual app screenshots, run the prescribed checks and Phase 2.3 regression suite, update the delivery report, commit and push the feature branch, and open (not merge) a PR.

## 9. Risk register

- **API result shape:** the Worker already returns both URLs, but the current UI only consumes `ownerUrl`. Success UI must not construct either URL itself or expose owner credentials.
- **Date-only semantics:** preview date labels must be derived from the ISO calendar date and incremented in UTC/date-only arithmetic so users east/west of UTC do not see an off-by-one date.
- **Start-date policy:** UI has a local minimum while the Worker accepts any valid calendar date. Resolve whether the existing server contract should remain unchanged before tightening server validation.
- **Turnstile retry:** a failed/expired token must not enable a false success or trap the visitor; verify actual widget reset/re-challenge behavior with the configured integration and development path.
- **Preview data:** a decorative preview must not look like it contains real submitted wishes or trigger API/session side effects.
- **Design export size:** avoid copying large Base64 content or importing generated HTML/CSS wholesale.
- **Responsive regressions:** new header/door-preview/form layouts may affect 320px and virtual keyboard scrolling; test 320/360/390/430 and desktop widths.
- **Third-party fonts:** global Google Fonts CSS import is already present; additional external scripts/fonts should not be introduced without need.

## 10. Test plan

- Preserve and run the existing typecheck, Vitest, ESLint, build, Worker dry-run, local D1 integration, and Playwright suite at delivery.
- Add home E2E for page content, header/section navigation, every create CTA, private links absent, and no horizontal overflow at 320/390/768/1440.
- Add create E2E for required/length/date/time-zone validation; all four theme selections; live name/theme/date preview updates; no API call during preview; actual successful creation through Worker/D1; owner cookie properties; returned share link versus owner path; creation API failure preserves values and permits retry; duplicate click protection; Turnstile configuration/error/retry states.
- Capture desktop/mobile screenshots from the local Wrangler app after each screen is complete; do not use Stitch screenshots as test evidence.
- Keep regression assertions for 12 doors, Guest Session and quota, secret wish isolation, owner authorization, reveal animation/skip/reduced motion, and rereading revealed wishes.
- No database migration is planned. If implementation later demonstrates one is essential, stop and document the reason before making that change.

## 11. Files expected to change after approval

Likely implementation files:

- `app/pages/HomePage.tsx`
- `app/pages/CreateCalendarPage.tsx`
- `app/components/common/AppShell.tsx`
- new marketing/creation components under `app/components/` (including `CalendarLivePreview.tsx`)
- `app/pages/FriendCalendarPage.tsx` for the post-submit CTA only
- `app/style.css`
- `index.html` and/or route metadata helper for SEO
- `e2e/momentworld.spec.ts` and possibly focused component/unit tests
- `e2e/artifacts/phase-2-4/*`
- `PHASE_2_4_REPORT.md`

No Worker, API contract, schema, or migration change is currently planned.

## 12. Approval checkpoint

This report completed Prompt 0. The user approved the audit and Phase 2.4.1 homepage implementation proceeded on `phase-2.4-home-creation`. The original audit findings and implementation plan are preserved above as the approved baseline.
