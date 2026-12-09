import { expect, test, type Browser, type Page } from "@playwright/test";

const utcToday = () => new Date().toISOString().slice(0, 10);
const api = (page: Page, path: string) => page.evaluate(async path => {
  const response = await fetch(path, { credentials: "same-origin" });
  return { status: response.status, body: await response.json() };
}, path);

async function createCalendar(page: Page, title: string) {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /A little magic/i })).toBeVisible();
  await page.getByRole("link", { name: /Create your calendar/i }).click();
  await expect(page).toHaveURL(/\/create$/);
  await page.getByLabel("Your name").fill("Phase 1.5 Owner");
  await page.getByLabel("Calendar name").fill(title);
  await page.getByLabel("Theme").selectOption("house");
  await page.getByLabel("First reveal date").fill(utcToday());
  await page.getByLabel("Calendar time zone").fill("UTC");
  await page.getByRole("button", { name: "Create calendar" }).click();
  await expect(page).toHaveURL(/\/owner\/[a-f0-9]+$/);
  const publicId = new URL(page.url()).pathname.split("/").at(-1)!;
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  await expect(page.locator(".door-card")).toHaveCount(12);
  const ownerCookie = (await page.context().cookies()).find(cookie => cookie.name === `mw_owner_${publicId}`);
  expect(ownerCookie, "owner cookie should exist in browser storage").toBeTruthy();
  expect(ownerCookie?.httpOnly).toBe(true);
  return { publicId, ownerCookie: ownerCookie!.name };
}

async function fillWish(page: Page, doorNumber: number, text: string) {
  await page.getByRole("button", { name: `Door ${doorNumber}, empty` }).click();
  await page.getByLabel("Your name").fill("A Phase 1.5 Friend");
  await page.getByLabel("Your wish").fill(text);
  await page.getByLabel("Sticker").selectOption("star");
  await page.getByRole("button", { name: "Send surprise" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Your surprise is hidden!" })).toBeVisible();
}

async function openParty(browser: Browser, publicId: string) {
  const context = await browser.newContext({ viewport: { width: 375, height: 812 }, timezoneId: "UTC" });
  const page = await context.newPage();
  await page.goto(`/party/${publicId}`);
  await expect(page.getByRole("heading", { name: /QA/ })).toBeVisible();
  await expect(page.getByText("3 surprises remaining")).toBeVisible();
  await expect(page.getByRole("button", { name: /Door 1, empty/ })).toBeVisible();
  return { context, page };
}

test("host create → friend contribute → owner reveal → privacy boundaries", async ({ page, browser }) => {
  const calendar = await createCalendar(page, "Phase 1.5 QA Calendar");
  const guest = await openParty(browser, calendar.publicId);
  const initialStatus = await api(guest.page, `/api/calendars/${calendar.publicId}/guest-status`);
  expect(initialStatus.status).toBe(200);
  const initialGuestId = initialStatus.body.data.guestId;

  const publicData = await api(guest.page, `/api/calendars/${calendar.publicId}`);
  expect(publicData.status).toBe(200);
  expect(publicData.body.data.doors).toHaveLength(12);
  expect(publicData.body.data.doors.every((door: { contentStatus: string }) => door.contentStatus === "empty")).toBe(true);
  expect(JSON.stringify(publicData.body)).not.toContain("message");
  await fillWish(guest.page, 1, "The first secret wish for today.");
  await expect(guest.page.getByText("2 surprises remaining")).toBeVisible();
  await fillWish(guest.page, 2, "A future wish stays secret.");
  await expect(guest.page.getByText("1 surprise remaining")).toBeVisible();
  await guest.page.reload();
  await expect(guest.page.getByText("1 surprise remaining")).toBeVisible();
  const refreshedStatus = await api(guest.page, `/api/calendars/${calendar.publicId}/guest-status`);
  expect(refreshedStatus.body.data.guestId).toBe(initialGuestId);

  const publicBeforeReveal = await api(guest.page, `/api/calendars/${calendar.publicId}`);
  expect(JSON.stringify(publicBeforeReveal.body)).not.toContain("The first secret wish for today.");
  expect(JSON.stringify(publicBeforeReveal.body)).not.toContain("A future wish stays secret.");
  const guestOwnerAttempt = await api(guest.page, `/api/calendars/${calendar.publicId}/owner`);
  expect(guestOwnerAttempt.status).toBe(403);
  const anonymousContext = await browser.newContext({ timezoneId: "UTC" });
  const anonymousPage = await anonymousContext.newPage();
  await anonymousPage.goto(`/owner/${calendar.publicId}`);
  await expect(anonymousPage.getByRole("alert")).toContainText("forbidden");

  await page.goto(`/owner/${calendar.publicId}`);
  await expect(page.locator(".door-card")).toHaveCount(12);
  const ownerBeforeReveal = await api(page, `/api/calendars/${calendar.publicId}/owner`);
  expect(ownerBeforeReveal.status).toBe(200);
  expect(ownerBeforeReveal.body.data.doors.find((door: { day_number: number }) => door.day_number === 2).message).toBeNull();
  await expect(page.getByRole("button", { name: "Locked" })).toBeDisabled();
  await expect(page.getByRole("button", { name: "Reveal" })).toBeEnabled();
  page.once("dialog", dialog => dialog.accept());
  await page.getByRole("button", { name: "Reveal" }).first().click();
  await expect(page.locator(".wish-card")).toContainText("The first secret wish for today.");
  await expect(page.locator(".wish-card")).toContainText("A Phase 1.5 Friend");
  const revealedPublic = await api(guest.page, `/api/calendars/${calendar.publicId}`);
  expect(JSON.stringify(revealedPublic.body)).not.toContain("The first secret wish for today.");
  const repeat = await page.evaluate(async ({ id, doorId }) => {
    const response = await fetch(`/api/calendars/${id}/doors/${doorId}/reveal`, { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
    return { status: response.status, body: await response.json() };
  }, { id: calendar.publicId, doorId: ownerBeforeReveal.body.data.doors.find((door: { day_number: number }) => door.day_number === 1).id });
  expect(repeat.status).toBe(200);
  expect(repeat.body.data.wish.message).toBe("The first secret wish for today.");

  await page.screenshot({ path: "e2e/artifacts/phase-1-5-owner-desktop.png", fullPage: true });
  await guest.context.close();
  await anonymousContext.close();
});

test("one guest is limited to three wishes across refreshes", async ({ page, browser }) => {
  const calendar = await createCalendar(page, "Phase 1.5 Quota QA");
  const guest = await openParty(browser, calendar.publicId);
  await fillWish(guest.page, 1, "Quota wish one.");
  await fillWish(guest.page, 2, "Quota wish two.");
  await fillWish(guest.page, 3, "Quota wish three.");
  await expect(guest.page.getByText("0 surprises remaining")).toBeVisible();
  await guest.page.reload();
  await expect(guest.page.getByText("0 surprises remaining")).toBeVisible();
  const fourthDoor = (await api(guest.page, `/api/calendars/${calendar.publicId}`)).body.data.doors[3];
  const attempt = await guest.page.evaluate(async ({ id, doorId }) => {
    const response = await fetch(`/api/calendars/${id}/wishes`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ doorId, senderName: "Friend", message: "Fourth wish must fail", stickerId: "heart", anonymous: false }) });
    return { status: response.status, body: await response.json() };
  }, { id: calendar.publicId, doorId: fourthDoor.id });
  expect(attempt.status).toBe(409);
  expect(attempt.body.error.code).toBe("guest_limit_reached");
  await expect(guest.page.getByRole("button", { name: /Door 4, empty/ })).toBeDisabled();
  await guest.context.close();
});

test("layouts remain usable without horizontal overflow from 320px to desktop", async ({ page }) => {
  await page.goto("/create");
  for (const width of [320, 375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(page.getByRole("heading", { name: "Create your calendar" })).toBeVisible();
    const metrics = await page.evaluate(() => ({ viewport: document.documentElement.clientWidth, content: document.documentElement.scrollWidth }));
    expect(metrics.content).toBeLessThanOrEqual(metrics.viewport + 1);
    const create = page.getByRole("button", { name: "Create calendar" });
    const bounds = await create.boundingBox();
    expect(bounds).not.toBeNull();
    expect(bounds!.height).toBeGreaterThanOrEqual(44);
    await expect(page.getByLabel("Your name")).toBeVisible();
    await expect(page.getByLabel("First reveal date")).toBeVisible();
    await page.getByLabel("Your name").focus();
    expect(await page.evaluate(() => document.activeElement?.getAttribute("name"))).toBe("ownerName");
  }
  await page.setViewportSize({ width: 375, height: 812 });
  await page.screenshot({ path: "e2e/artifacts/phase-1-5-create-mobile.png", fullPage: true });
});
