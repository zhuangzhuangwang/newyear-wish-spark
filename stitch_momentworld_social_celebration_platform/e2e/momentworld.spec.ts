import { expect, test, type Browser, type Page } from "@playwright/test";

const utcToday = () => new Date().toISOString().slice(0, 10);
const api = (page: Page, path: string) => page.evaluate(async path => {
  const response = await fetch(path, { credentials: "same-origin", cache: "no-store" });
  return { status: response.status, body: await response.json() };
}, path);

async function createCalendar(page: Page, title = "Phase 2.1 Owner Calendar") {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /A little magic/i })).toBeVisible();
  await page.getByRole("link", { name: /Create your calendar/i }).click();
  await expect(page).toHaveURL(/\/create$/);
  await page.getByLabel("Your name").fill("Phase 2.1 Owner");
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
  expect(ownerCookie).toBeTruthy();
  expect(ownerCookie?.httpOnly).toBe(true);
  return { publicId };
}

async function openParty(browser: Browser, publicId: string) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, timezoneId: "UTC" });
  const page = await context.newPage();
  await page.goto(`/party/${publicId}`);
  await expect(page.getByRole("heading", { name: /Phase 2\.1/ })).toBeVisible();
  await expect(page.getByText("3 wishes left from this browser")).toBeVisible();
  await expect(page.locator(".door-card")).toHaveCount(12);
  return { context, page };
}

async function fillWish(page: Page, doorNumber: number, message: string) {
  const door = page.locator(`.door-card[data-door-number="${doorNumber}"] .door-card__action`);
  await expect(door).toBeEnabled();
  await door.click();
  await page.getByLabel("Your name").fill("A Phase 2.1 Friend");
  await page.getByLabel("Your wish").fill(message);
  await page.getByLabel("Choose a sticker").selectOption("star");
  await page.getByRole("button", { name: "Send surprise" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Your surprise is hidden!" })).toBeVisible();
}

test("owner real data, door states, reveal, title, sharing and accessible modal", async ({ page, browser }) => {
  const { publicId } = await createCalendar(page);
  expect(await page.locator("meta[name=robots]").getAttribute("content")).toContain("noindex");
  const apiBefore = await api(page, `/api/calendars/${publicId}/owner`);
  expect(apiBefore.status).toBe(200);
  expect(apiBefore.body.data.doors).toHaveLength(12);
  expect(apiBefore.body.data.doors.every((door: { wish_id: string | null }) => door.wish_id === null)).toBe(true);
  await expect(page.locator('.door-card[data-door-number="12"]')).toContainText("Waiting for a wish");

  const guest = await openParty(browser, publicId);
  await fillWish(guest.page, 1, "A little wish from the E2E friend.");
  await fillWish(guest.page, 2, "A wish for tomorrow should stay sealed.");
  const publicData = await api(guest.page, `/api/calendars/${publicId}`);
  expect(JSON.stringify(publicData.body)).not.toContain("A little wish from the E2E friend.");
  expect(JSON.stringify(publicData.body)).not.toContain("A wish for tomorrow should stay sealed.");

  await page.reload();
  const readyCard = page.locator('.door-card[data-door-number="1"]');
  const lockedCard = page.locator('.door-card[data-door-number="2"]');
  await expect(readyCard).toHaveAttribute("data-state", "ready");
  await expect(lockedCard).toHaveAttribute("data-state", "locked");
  await expect(lockedCard.locator(".door-card__action")).toBeDisabled();
  await expect(lockedCard).toContainText("Wish is sealed");
  expect(await page.locator("body").innerText()).not.toContain("A wish for tomorrow should stay sealed.");
  const ownerData = await api(page, `/api/calendars/${publicId}/owner`);
  expect(ownerData.body.data.doors.find((door: { day_number: number }) => door.day_number === 1).message).toBeNull();

  await page.context().grantPermissions(["clipboard-read", "clipboard-write"], { origin: "http://127.0.0.1:8787" });
  await page.getByRole("button", { name: /Share calendar/ }).first().click();
  const shareDialog = page.getByRole("dialog", { name: "Invite your friends" });
  await expect(shareDialog).toBeVisible();
  const shareUrl = await shareDialog.getByLabel("Your calendar link").inputValue();
  expect(shareUrl).toContain(`/party/${publicId}`);
  await shareDialog.getByRole("button", { name: "Copy link" }).click();
  await expect(shareDialog.getByRole("button", { name: "Copied" })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(shareUrl);
  await page.keyboard.press("Escape");
  await expect(shareDialog).toBeHidden();

  await page.getByText("Edit calendar name", { exact: true }).click();
  const titleField = page.getByRole("textbox", { name: "Calendar title" });
  await titleField.fill("A Changed Calendar Name");
  await page.getByRole("button", { name: "Save name" }).click();
  await expect(page.getByRole("heading", { name: "A Changed Calendar Name" })).toBeVisible();
  const titleApi = await api(page, `/api/calendars/${publicId}/owner`);
  expect(titleApi.body.data.calendar.title).toBe("A Changed Calendar Name");

  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches)).toBe(true);
  const transition = await readyCard.locator(".door-card__action").evaluate(node => getComputedStyle(node).transitionDuration.split(",")[0]);
  expect(parseFloat(transition)).toBeLessThan(0.05);
  const readyButton = readyCard.locator(".door-card__action");
  await readyButton.focus();
  await expect(readyButton).toBeFocused();
  await page.keyboard.press("Enter");
  let confirm = page.getByRole("dialog", { name: "Ready to open this door?" });
  await expect(confirm).toBeVisible();
  expect(await confirm.evaluate(node => node.contains(document.activeElement))).toBe(true);
  await page.keyboard.press("Escape");
  await expect(confirm).toBeHidden();
  await expect(readyButton).toBeFocused();
  await page.keyboard.press("Enter");
  confirm = page.getByRole("dialog", { name: "Ready to open this door?" });
  await confirm.getByRole("button", { name: "Open door" }).click();
  const wishDialog = page.getByRole("dialog", { name: "A wish for door 1" });
  await expect(wishDialog).toContainText("A little wish from the E2E friend.");
  await expect(wishDialog).toContainText("A Phase 2.1 Friend");
  const publicAfterReveal = await api(guest.page, `/api/calendars/${publicId}`);
  expect(JSON.stringify(publicAfterReveal.body)).not.toContain("A little wish from the E2E friend.");
  await guest.page.reload();
  const friendOpenedDoor = guest.page.locator('.door-card[data-door-number="1"]');
  await expect(friendOpenedDoor).toContainText("This surprise has been opened");
  await expect(friendOpenedDoor.locator(".door-card__action")).toBeDisabled();
  expect(await guest.page.locator("body").innerText()).not.toContain("A little wish from the E2E friend.");
  await wishDialog.getByRole("button", { name: "Close dialog" }).click();

  for (const width of [320, 375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const metrics = await page.evaluate(() => ({ viewport: document.documentElement.clientWidth, content: document.documentElement.scrollWidth, tracks: getComputedStyle(document.querySelector(".calendar-grid")!).gridTemplateColumns.split(" ").length }));
    expect(metrics.content).toBeLessThanOrEqual(metrics.viewport + 1);
    expect(metrics.tracks).toBe(width < 700 ? 3 : 4);
    await expect(page.locator(".calendar-grid")).toBeVisible();
    const button = page.locator('.door-card[data-door-number="1"] .door-card__action');
    expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.screenshot({ path: "e2e/artifacts/phase-2-1-owner-desktop.png", fullPage: true, style: ".mw-toast { display: none !important; }" });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.screenshot({ path: "e2e/artifacts/phase-2-1-owner-mobile.png", fullPage: true, style: ".mw-toast, .owner-sticky-actions { display: none !important; }" });
  await guest.context.close();
});

test("friend flow remains real, refreshes quota and cannot exceed three wishes", async ({ page, browser }) => {
  const { publicId } = await createCalendar(page, "Phase 2.1 Guest Regression");
  const guest = await openParty(browser, publicId);
  const sessionBefore = await api(guest.page, `/api/calendars/${publicId}/guest-status`);
  const guestId = sessionBefore.body.data.guestId;
  await fillWish(guest.page, 1, "Guest regression wish one.");
  await expect(guest.page.getByText("2 wishes left from this browser")).toBeVisible();
  await fillWish(guest.page, 2, "Guest regression wish two.");
  await fillWish(guest.page, 3, "Guest regression wish three.");
  await expect(guest.page.getByText("0 wishes left from this browser")).toBeVisible();
  await guest.page.reload();
  await expect(guest.page.getByText("0 wishes left from this browser")).toBeVisible();
  const sessionAfter = await api(guest.page, `/api/calendars/${publicId}/guest-status`);
  expect(sessionAfter.body.data.guestId).toBe(guestId);
  const fourthDoor = (await api(guest.page, `/api/calendars/${publicId}`)).body.data.doors[3];
  const response = await guest.page.evaluate(async ({ id, doorId }) => {
    const result = await fetch(`/api/calendars/${id}/wishes`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ doorId, senderName: "Friend", message: "The fourth wish must fail", stickerId: "star", anonymous: false }) });
    return { status: result.status, body: await result.json() };
  }, { id: publicId, doorId: fourthDoor.id });
  expect(response.status).toBe(409);
  expect(response.body.error.code).toBe("guest_limit_reached");
  await expect(guest.page.locator('.door-card[data-door-number="4"] .door-card__action')).toBeDisabled();
  expect(await guest.page.locator("body").innerText()).not.toContain("Guest regression wish one.");
  await guest.context.close();
});

test("owner authorization fails without the owner cookie", async ({ page, browser }) => {
  const { publicId } = await createCalendar(page, "Phase 2.1 Privacy Check");
  const guestContext = await browser.newContext({ viewport: { width: 375, height: 812 }, timezoneId: "UTC" });
  const guestPage = await guestContext.newPage();
  await guestPage.goto(`/owner/${publicId}`);
  await expect(guestPage.getByRole("alert")).toContainText("forbidden");
  const response = await api(guestPage, `/api/calendars/${publicId}/owner`);
  expect(response.status).toBe(403);
  await guestContext.close();
});
