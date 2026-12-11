import { expect, test } from "@playwright/test";

const today = () => new Date().toISOString().slice(0, 10);

test("verified invite → guest wish → reveal → referred calendar → owner growth analytics", async ({ page, browser }) => {
  await page.goto("/");
  await page.getByLabel("Your Name").fill("Growth Host");
  await page.getByLabel("Calendar Name").fill("A Shared New Year");
  await page.getByRole("radio", { name: /Midnight Gold Fireworks/i }).check();
  await page.getByLabel("First Reveal Date").fill(today());
  await page.getByLabel("Calendar Time Zone").fill("UTC");
  await page.getByRole("button", { name: /Create My Calendar/i }).click();
  await expect(page.getByRole("heading", { name: "Your Calendar Is Ready!" })).toBeVisible();
  const shareUrl = await page.getByLabel("Friend invitation link").inputValue();
  const publicId = new URL(shareUrl).pathname.split("/").at(-1)!;
  const ownerCookie = (await page.context().cookies()).find(cookie => cookie.name === `mw_owner_${publicId}`);
  expect(ownerCookie?.httpOnly).toBe(true);

  await page.evaluate(async id => {
    const response = await fetch(`/api/calendars/${id}/events`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ type: "share_clicked", channel: "copy", eventId: crypto.randomUUID() }) });
    if (!response.ok) throw new Error("Owner share event was rejected");
  }, publicId);

  const guestContext = await browser.newContext({ baseURL: "http://127.0.0.1:8787", timezoneId: "UTC" });
  const guest = await guestContext.newPage();
  await guest.goto(`${shareUrl}?via=whatsapp`);
  await expect(guest.getByText("3 wishes left")).toBeVisible();
  await guest.locator('.door-card[data-door-number="1"] .door-card__action').click();
  await guest.getByLabel("Your name").fill("A New Year Friend");
  await guest.getByLabel("Your wish").fill("Wishing you a bright beginning.");
  await guest.getByRole("button", { name: "Send surprise" }).click();
  await expect(guest.getByText("Your surprise is hidden!")).toBeVisible();
  await expect(guest.getByRole("link", { name: "Create Your Own Calendar" })).toBeVisible();
  await expect(guest.getByText("2 wishes left")).toBeVisible();

  const ownerData = await page.evaluate(async id => (await (await fetch(`/api/calendars/${id}/owner`, { cache: "no-store" })).json()).data, publicId);
  const doorId = ownerData.doors[0].id as string;
  const revealStatus = await page.evaluate(async ({ id, doorId }) => {
    const response = await fetch(`/api/calendars/${id}/doors/${doorId}/reveal`, { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
    return response.status;
  }, { id: publicId, doorId });
  expect(revealStatus).toBe(200);

  await guest.getByRole("link", { name: "Create Your Own Calendar" }).click();
  await expect(guest).toHaveURL(new RegExp(`\\?ref=${publicId}$`));
  await guest.getByLabel("Your Name").fill("Referred Friend");
  await guest.getByLabel("Calendar Name").fill("A New Circle");
  await guest.getByRole("radio", { name: /Cozy House/i }).check();
  await guest.getByLabel("First Reveal Date").fill(today());
  await guest.getByLabel("Calendar Time Zone").fill("UTC");
  await guest.getByRole("button", { name: /Create My Calendar/i }).click();
  await expect(guest.getByRole("heading", { name: "Your Calendar Is Ready!" })).toBeVisible();
  await guest.goto(shareUrl);
  await expect(guest.getByText("2 wishes left")).toBeVisible();

  const analytics = await page.evaluate(async id => {
    const response = await fetch(`/api/calendars/${id}/analytics`, { cache: "no-store" });
    return { status: response.status, body: await response.json() };
  }, publicId);
  expect(analytics.status).toBe(200);
  expect(analytics.body.data.metrics).toEqual({ shareClicks: 1, uniqueFriends: 1, wishesReceived: 1, wishesRevealed: 1, friendCreateClicks: 1, referredCalendars: 1 });
  expect(analytics.body.data.channels.copy.shareClicks).toBe(1);
  expect(analytics.body.data.channels.whatsapp.uniqueFriends).toBe(1);
  expect(JSON.stringify(analytics.body)).not.toContain("A New Year Friend");
  expect(JSON.stringify(analytics.body)).not.toContain("Wishing you a bright beginning.");

  await page.getByRole("link", { name: "Open My Calendar" }).click();
  await expect(page.getByRole("heading", { name: "Growth insights" })).toBeVisible();
  await expect(page.locator(".calendar-analytics__metric")).toHaveCount(6);
  await expect(page.locator(".calendar-analytics__metric").filter({ hasText: "Unique friends" })).toContainText("1");
  await guestContext.close();
});
