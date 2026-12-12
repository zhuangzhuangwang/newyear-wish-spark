import { expect, test, type Browser, type Page } from "@playwright/test";
import { mkdir } from "node:fs/promises";

async function openCreate(page: Page) {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "A Free Online New Year Wishes Calendar", exact: true })).toBeVisible();
}

async function fillValidDetails(page: Page, title = "A Midnight of Wishes") {
  await page.getByLabel("Your Name").fill("Alex Moment");
  await page.getByLabel("Calendar Name").fill(title);
  await page.getByLabel("Calendar Time Zone").fill("UTC");
}

async function assertNoHorizontalOverflow(page: Page, width: number) {
  const sizes = await page.evaluate(() => ({ document: document.documentElement.scrollWidth, body: document.body.scrollWidth }));
  expect(sizes.document, `document overflow at ${width}px: ${JSON.stringify(sizes)}`).toBeLessThanOrEqual(width);
  expect(sizes.body, `body overflow at ${width}px: ${JSON.stringify(sizes)}`).toBeLessThanOrEqual(width);
}

test("creation form loads with existing API fields and an inert twelve-door preview", async ({ page }) => {
  const apiRequests: string[] = [];
  page.on("request", request => { if (new URL(request.url()).pathname.startsWith("/api/")) apiRequests.push(request.url()); });
  await openCreate(page);

  await expect(page.getByLabel("Your Name")).toHaveAttribute("maxlength", "40");
  await expect(page.getByLabel("Calendar Name")).toHaveAttribute("maxlength", "80");
  await expect(page.getByLabel("First Reveal Date")).toHaveAttribute("min");
  await expect(page.getByLabel("Calendar Time Zone")).toBeVisible();
  await expect(page.getByRole("radiogroup", { name: "Celebration theme" }).getByRole("radio")).toHaveCount(8);
  await expect(page.locator(".calendar-live-preview__door")).toHaveCount(12);
  await expect(page.locator(".calendar-live-preview__door .door-number")).toHaveCount(0);
  await expect(page.locator(".calendar-live-preview__door-face .door-number")).toHaveCount(0);
  await expect(page.locator(".calendar-live-preview__door time")).toHaveCount(0);
  await expect(page.locator(".calendar-live-preview__meta time")).toHaveCount(2);
  await expect(page.locator(".calendar-live-preview__meta h2")).toHaveText("Your calendar name");
  await expect(page.getByText("Local development uses the Worker’s local Turnstile test path.")).toBeVisible();
  expect(apiRequests).toEqual([]);
});

test("required fields show associated errors and length limits are enforced", async ({ page }) => {
  await openCreate(page);
  await page.getByRole("button", { name: /Create My Calendar/i }).click();
  await expect(page.getByText("Enter your name to personalize the calendar.")).toBeVisible();
  await expect(page.getByText("Give your calendar a name.")).toBeVisible();
  await expect(page.getByLabel("Your Name")).toHaveAttribute("aria-invalid", "true");

  const ownerName = "A".repeat(40);
  const calendarName = "B".repeat(80);
  await page.getByLabel("Your Name").fill(ownerName);
  await page.getByLabel("Calendar Name").fill(calendarName);
  await expect(page.getByText("40/40")).toBeVisible();
  await expect(page.getByText("80/80")).toBeVisible();
  await expect(page.getByLabel("Your Name")).toHaveJSProperty("maxLength", 40);
  await expect(page.getByLabel("Calendar Name")).toHaveJSProperty("maxLength", 80);
});

test("all eight themes update radio state and preview, including keyboard selection", async ({ page }) => {
  await openCreate(page);
  const group = page.getByRole("radiogroup", { name: "Celebration theme" });
  const themes = [
    { label: "Cozy House", id: "house" },
    { label: "Graduation", id: "graduation" },
    { label: "Midnight Gold Fireworks", id: "midnight-gold-fireworks" },
    { label: "Snow Crystal Wishes", id: "snow-crystal-wishes" },
    { label: "Red Envelope Festival", id: "red-envelope-festival" },
    { label: "Wish Lantern Garden", id: "wish-lantern-garden" },
    { label: "Golden Celebration", id: "golden-celebration" },
    { label: "Cozy Cabin Winter", id: "cozy-cabin-winter" },
  ];
  for (const theme of themes) {
    const radio = group.getByRole("radio", { name: new RegExp(theme.label, "i") });
    await radio.check();
    await expect(radio).toHaveAttribute("aria-checked", "true");
    await expect(page.locator(".calendar-live-preview")).toHaveAttribute("data-theme", theme.id);
  }
  await group.getByRole("radio", { name: /Cozy House/i }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(group.getByRole("radio", { name: /Graduation/i })).toBeChecked();
});

test("calendar name and reveal date changes update the calendar-level date range", async ({ page }) => {
  await openCreate(page);
  await page.getByLabel("Calendar Name").fill("December's Little Wonders");
  await expect(page.locator(".calendar-live-preview__meta h2")).toHaveText("December's Little Wonders");

  await page.getByLabel("First Reveal Date").fill("2026-12-31");
  const range = page.locator(".calendar-live-preview__meta time");
  await expect(range).toHaveCount(2);
  await expect(range.nth(0)).toHaveAttribute("datetime", "2026-12-31");
  await expect(range.nth(1)).toHaveAttribute("datetime", "2027-01-11");
  await expect(range.nth(1)).toHaveText("Jan 11");
  await expect(page.locator(".calendar-live-preview__door time")).toHaveCount(0);
});

test("calendar-level date range stays the same in UTC-8, UTC, and UTC+8 browsers", async ({ browser }: { browser: Browser }) => {
  const results: string[][] = [];
  for (const timezoneId of ["America/Los_Angeles", "UTC", "Asia/Shanghai"]) {
    const context = await browser.newContext({ baseURL: "http://127.0.0.1:8787", timezoneId });
    const page = await context.newPage();
    await openCreate(page);
    await page.getByLabel("First Reveal Date").fill("2026-12-31");
    results.push(await page.locator(".calendar-live-preview__meta time").evaluateAll(elements => elements.map(element => (element as HTMLTimeElement).dateTime)));
    await context.close();
  }
  expect(results[0]).toEqual(results[1]);
  expect(results[1]).toEqual(results[2]);
  expect(results[0]).toEqual(["2026-12-31", "2027-01-11"]);
});

test("invalid time zones are rejected before any calendar API request", async ({ page }) => {
  const apiRequests: string[] = [];
  page.on("request", request => { if (new URL(request.url()).pathname.startsWith("/api/")) apiRequests.push(request.url()); });
  await openCreate(page);
  await fillValidDetails(page);
  await page.getByLabel("Calendar Time Zone").fill("Mars/Olympus");
  await page.getByLabel("Calendar Time Zone").blur();
  await expect(page.getByText("Enter a valid IANA time zone, such as America/Los_Angeles.")).toBeVisible();
  await page.getByRole("button", { name: /Create My Calendar/i }).click();
  await expect(page.getByLabel("Calendar Time Zone")).toHaveAttribute("aria-invalid", "true");
  expect(apiRequests).toEqual([]);
});

test("editing fields and themes never calls the Worker API", async ({ page }) => {
  const apiRequests: string[] = [];
  page.on("request", request => { if (new URL(request.url()).pathname.startsWith("/api/")) apiRequests.push(request.url()); });
  await openCreate(page);
  await page.getByLabel("Your Name").fill("Alex");
  await page.getByLabel("Calendar Name").fill("Just a Preview");
  await page.getByLabel("First Reveal Date").fill("2027-01-01");
  await page.getByLabel("Calendar Time Zone").fill("Asia/Shanghai");
  await page.getByRole("radio", { name: /Graduation/i }).check();
  await expect(page.locator(".calendar-live-preview")).toHaveAttribute("data-theme", "graduation");
  expect(apiRequests).toEqual([]);
});

test("creation controls respect reduced-motion preferences", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openCreate(page);
  const themeCard = page.locator(".theme-option").first();
  await themeCard.hover();
  await expect(themeCard).toHaveCSS("transform", "none");
  const transitionDuration = await page.locator(".calendar-live-preview").evaluate(element => getComputedStyle(element).transitionDuration);
  expect(transitionDuration.split(",").every(duration => Number.parseFloat(duration) <= 0.01)).toBe(true);
});

test("changing the time zone refreshes only an automatic date and leaves a manual date intact", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-12-10T16:00:00.000Z") });
  await openCreate(page);
  const date = page.getByLabel("First Reveal Date");
  await expect(date).toHaveValue("2026-12-10");
  await page.getByLabel("Calendar Time Zone").fill("Asia/Shanghai");
  await expect(date).toHaveValue("2026-12-11");
  await date.fill("2026-12-20");
  await page.getByLabel("Calendar Time Zone").fill("America/Los_Angeles");
  await expect(date).toHaveValue("2026-12-20");
});

test("server failure preserves entered values and a retry creates through Worker and D1", async ({ page }) => {
  await openCreate(page);
  await fillValidDetails(page, "Retry Calendar");
  await page.getByRole("radio", { name: /Cozy House/i }).check();
  let posts = 0;
  await page.route("**/api/calendars", async route => {
    posts += 1;
    if (posts === 1) {
      await route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: { code: "temporary_error", message: "The calendar service is taking a breath. Please try again." } }) });
      return;
    }
    await route.continue();
  });

  await page.getByRole("button", { name: /Create My Calendar/i }).click();
  await expect(page.getByRole("alert")).toContainText("The calendar service is taking a breath.");
  await expect(page.getByLabel("Your Name")).toHaveValue("Alex Moment");
  await expect(page.getByLabel("Calendar Name")).toHaveValue("Retry Calendar");
  await expect(page.getByRole("radio", { name: /Cozy House/i })).toBeChecked();
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("heading", { name: "Your Calendar Is Ready!" })).toBeVisible();
  expect(posts).toBe(2);
  await expect(page.locator(".calendar-live-preview__door")).toHaveCount(12);
  await page.getByRole("link", { name: "Open My Calendar" }).click();
  await expect(page).toHaveURL(/\/owner\/[a-f0-9]+$/);
  await expect(page.locator(".door-card")).toHaveCount(12);
});

test("Turnstile rejection feedback allows a retry without pretending verification succeeded", async ({ page }) => {
  await openCreate(page);
  await fillValidDetails(page, "Turnstile Retry Calendar");
  let posts = 0;
  await page.route("**/api/calendars", async route => {
    posts += 1;
    await route.fulfill({ status: 403, contentType: "application/json", body: JSON.stringify({ error: { code: "turnstile_failed", message: "Complete the security check and try again." } }) });
  });
  await page.getByRole("button", { name: /Create My Calendar/i }).click();
  await expect(page.getByRole("alert")).toContainText("Complete the security check and try again.");
  await expect(page.getByLabel("Calendar Name")).toHaveValue("Turnstile Retry Calendar");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("alert")).toContainText("Complete the security check and try again.");
  await expect(page.getByLabel("Calendar Name")).toHaveValue("Turnstile Retry Calendar");
  expect(posts).toBe(2);
});

test("duplicate submit events create only one calendar and leave a valid owner session", async ({ page }) => {
  await openCreate(page);
  await fillValidDetails(page, "One Calendar Only");
  let posts = 0;
  await page.route("**/api/calendars", async route => {
    posts += 1;
    const response = await route.fetch();
    await new Promise(resolve => setTimeout(resolve, 300));
    await route.fulfill({ response });
  });

  await page.locator("form.create-form").evaluate(form => {
    form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  });
  expect(posts).toBe(1);
  await expect(page.getByRole("heading", { name: "Your Calendar Is Ready!" })).toBeVisible();
  const ownerHref = await page.getByRole("link", { name: "Open My Calendar" }).getAttribute("href");
  const publicId = ownerHref!.split("/").at(-1)!;
  const response = await page.evaluate(() => ({ title: document.title, robots: document.querySelector('meta[name="robots"]')?.getAttribute("content") }));
  expect(response.robots).toBe("noindex,nofollow");
  const inviteUrl = new URL(await page.getByLabel("Friend invitation link").inputValue());
  expect(inviteUrl.pathname).toBe(`/party/${publicId}`);
  const ownerUrl = new URL(ownerHref!, page.url());
  expect(ownerUrl.pathname).toBe(`/owner/${publicId}`);
  expect(ownerUrl.search).toBe("");
  expect(ownerUrl.hash).toBe("");
  const cookie = (await page.context().cookies()).find(value => value.name === `mw_owner_${publicId}`);
  expect(cookie).toBeTruthy();
  expect(cookie?.httpOnly).toBe(true);
  await expect(page.locator(".calendar-live-preview__door")).toHaveCount(12);
  await page.getByRole("link", { name: "Open My Calendar" }).click();
  await expect(page).toHaveURL(/\/owner\/[a-f0-9]+$/);
  const ownerData = await page.evaluate(async id => {
    const response = await fetch(`/api/calendars/${id}/owner`, { cache: "no-store" });
    return { status: response.status, body: await response.json() };
  }, publicId);
  expect(ownerData.status).toBe(200);
});

test("responsive creation layouts keep the form and preview usable without overflow", async ({ page }) => {
  await mkdir("e2e/artifacts/phase-2-4", { recursive: true });
  const viewports = [
    { width: 1440, height: 900, name: "create-desktop-1440.png" },
    { width: 768, height: 1024, name: "create-tablet-768.png" },
    { width: 390, height: 844, name: "create-mobile-390.png" },
    { width: 320, height: 700, name: "create-mobile-320.png" },
  ];
  for (const viewport of viewports) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await openCreate(page);
    await expect(page.getByLabel("Your Name")).toBeVisible();
    await expect(page.locator(".calendar-live-preview__door")).toHaveCount(12);
    await assertNoHorizontalOverflow(page, viewport.width);
    await page.screenshot({ path: `e2e/artifacts/phase-2-4/${viewport.name}`, fullPage: true });
  }
});

test("saves real creation, theme, preview, and validation screenshots", async ({ page }) => {
  await mkdir("e2e/artifacts/phase-2-4", { recursive: true });
  await page.setViewportSize({ width: 1440, height: 900 });
  await openCreate(page);
  await page.screenshot({ path: "e2e/artifacts/phase-2-4/create-desktop-1440.png", fullPage: true });
  await page.getByRole("radio", { name: /Wish Lantern Garden/i }).check();
  await page.screenshot({ path: "e2e/artifacts/phase-2-4/theme-selection.png", fullPage: true });
  await page.getByLabel("Calendar Name").fill("Winter's First Light");
  await page.getByLabel("First Reveal Date").fill("2026-12-31");
  await page.screenshot({ path: "e2e/artifacts/phase-2-4/live-preview.png", fullPage: true });

  await page.getByLabel("Your Name").fill("");
  await page.getByRole("button", { name: /Create My Calendar/i }).click();
  await expect(page.getByText("Enter your name to personalize the calendar.")).toBeVisible();
  await page.screenshot({ path: "e2e/artifacts/phase-2-4/validation-error.png", fullPage: true });
});
