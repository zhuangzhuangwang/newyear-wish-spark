import { expect, test } from "@playwright/test";
import { mkdir } from "node:fs/promises";

test("homepage guides visitors through the twelve-door celebration at desktop and mobile widths", async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on("console", message => { if (message.type() === "error") consoleErrors.push(message.text()); });
  page.on("pageerror", error => consoleErrors.push(error.message));
  await mkdir("e2e/artifacts/phase-2-4", { recursive: true });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");

  await expect(page.getByRole("heading", { level: 1, name: /A Little Magic, Waiting Behind Every Door/i })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "How It Works" })).toHaveAttribute("href", "#how-it-works");
  await expect(page.locator(".home-calendar-preview__door")).toHaveCount(12);
  await expect(page.getByRole("heading", { name: "Three steps to a closer celebration." })).toBeVisible();
  const createLinks = page.getByRole("link", { name: /Create My Calendar/i });
  await expect(createLinks).toHaveCount(3);
  for (const link of await createLinks.all()) await expect(link).toHaveAttribute("href", "/create");
  await page.screenshot({ path: "e2e/artifacts/phase-2-4/homepage-desktop-1440.png", fullPage: true });

  await page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "How It Works" }).click();
  await expect(page).toHaveURL(/#how-it-works$/);
  await expect(page.locator("#how-it-works")).toBeInViewport();

  const viewports = [
    { width: 768, height: 1024, screenshot: "homepage-tablet-768.png" },
    { width: 390, height: 844, screenshot: "homepage-mobile-390.png" },
    { width: 320, height: 700, screenshot: "homepage-small-320.png" },
  ];
  for (const viewport of viewports) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto("/");
    await expect(page.locator(".home-calendar-preview__door")).toHaveCount(12);
    const widths = await page.evaluate(() => ({ viewport: window.innerWidth, document: document.documentElement.scrollWidth, body: document.body.scrollWidth }));
    expect(widths.document, `document overflow at ${viewport.width}px: ${JSON.stringify(widths)}`).toBeLessThanOrEqual(viewport.width);
    expect(widths.body, `body overflow at ${viewport.width}px: ${JSON.stringify(widths)}`).toBeLessThanOrEqual(viewport.width);
    await expect(page.getByRole("link", { name: /Create My Calendar/i }).first()).toBeVisible();
    await page.screenshot({ path: `e2e/artifacts/phase-2-4/${viewport.screenshot}`, fullPage: true });
  }

  await page.emulateMedia({ reducedMotion: "reduce" });
  const transitionDuration = await page.getByRole("link", { name: /Create My Calendar/i }).first().evaluate(element => getComputedStyle(element).transitionDuration);
  expect(parseFloat(transitionDuration)).toBeLessThanOrEqual(0.00001);
  await page.getByRole("link", { name: /Create My Calendar/i }).first().click();
  await expect(page).toHaveURL(/\/create$/);
  expect(consoleErrors).toEqual([]);
});
