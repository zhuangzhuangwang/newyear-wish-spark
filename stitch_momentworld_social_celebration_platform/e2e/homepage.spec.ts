import { expect, test } from "@playwright/test";
import { mkdir } from "node:fs/promises";

test("the calendar creation experience is the homepage across supported viewports", async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on("console", message => { if (message.type() === "error") consoleErrors.push(message.text()); });
  page.on("pageerror", error => consoleErrors.push(error.message));
  await mkdir("e2e/artifacts/phase-2-4", { recursive: true });
  for (const viewport of [
    { width: 1440, height: 900, screenshot: "homepage-desktop-1440.png" },
    { width: 768, height: 1024, screenshot: "homepage-tablet-768.png" },
    { width: 390, height: 844, screenshot: "homepage-mobile-390.png" },
    { width: 320, height: 700, screenshot: "homepage-small-320.png" },
  ]) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: "Create a Free New Year Wishes Calendar with Friends" })).toBeVisible();
    await expect(page.getByRole("radiogroup", { name: "Celebration theme" }).getByRole("radio")).toHaveCount(8);
    await expect(page.locator(".calendar-live-preview__door")).toHaveCount(12);
    const widths = await page.evaluate(() => ({ document: document.documentElement.scrollWidth, body: document.body.scrollWidth }));
    expect(widths.document, `document overflow at ${viewport.width}px: ${JSON.stringify(widths)}`).toBeLessThanOrEqual(viewport.width);
    expect(widths.body, `body overflow at ${viewport.width}px: ${JSON.stringify(widths)}`).toBeLessThanOrEqual(viewport.width);
    await page.screenshot({ path: `e2e/artifacts/phase-2-4/${viewport.screenshot}`, fullPage: true });
  }
  await page.goto("/create");
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { level: 1, name: "Create a Free New Year Wishes Calendar with Friends" })).toBeVisible();
  expect(consoleErrors).toEqual([]);
});

test("the Worker serves crawlable homepage HTML and noindex headers for private routes", async ({ request }) => {
  const home = await request.get("/");
  const html = await home.text();
  expect(home.status()).toBe(200);
  expect(html).toContain("<h1>Create a Free New Year Wishes Calendar with Friends</h1>");
  expect(html).toContain('rel="canonical" href="https://newyear.wishspark.party/"');
  expect(html).toContain('property="og:title"');
  expect(html).toContain('name="twitter:card"');
  expect(html).toContain('application/ld+json');

  const robots = await request.get("/robots.txt");
  expect(robots.status()).toBe(200);
  expect(robots.headers()["content-type"]).toContain("text/plain");
  expect(await robots.text()).toContain("User-agent: OAI-SearchBot");
  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.status()).toBe(200);
  expect(sitemap.headers()["content-type"]).toContain("application/xml");
  expect(await sitemap.text()).toContain("https://newyear.wishspark.party/");

  for (const route of ["/create", "/owner/private-calendar", "/party/private-calendar"]) {
    const response = await request.get(route);
    expect(response.headers()["x-robots-tag"], route).toBe("noindex, nofollow, noarchive");
    expect(response.headers()["cache-control"], route).toBe("private, no-store");
  }
  const api = await request.get("/api/not-a-route");
  expect(api.headers()["x-robots-tag"]).toBe("noindex, nofollow, noarchive");
});
