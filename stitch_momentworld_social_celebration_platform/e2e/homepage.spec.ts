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
    await expect(page.getByRole("heading", { level: 1, name: "Create your calendar" })).toBeVisible();
    await expect(page.getByRole("radiogroup", { name: "Celebration theme" }).getByRole("radio")).toHaveCount(8);
    await expect(page.locator(".calendar-live-preview__door")).toHaveCount(12);
    const widths = await page.evaluate(() => ({ document: document.documentElement.scrollWidth, body: document.body.scrollWidth }));
    expect(widths.document, `document overflow at ${viewport.width}px: ${JSON.stringify(widths)}`).toBeLessThanOrEqual(viewport.width);
    expect(widths.body, `body overflow at ${viewport.width}px: ${JSON.stringify(widths)}`).toBeLessThanOrEqual(viewport.width);
    await page.screenshot({ path: `e2e/artifacts/phase-2-4/${viewport.screenshot}`, fullPage: true });
  }
  await page.goto("/create");
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { level: 1, name: "Create your calendar" })).toBeVisible();
  expect(consoleErrors).toEqual([]);
});
