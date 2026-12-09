import { test, expect } from "@playwright/test";
test("homepage loads MomentWorld", async ({ page }) => { await page.goto("/"); await expect(page.getByRole("heading", { name: /A little magic/i })).toBeVisible(); await expect(page.getByRole("link", { name: /Create your calendar/i })).toBeVisible(); });
