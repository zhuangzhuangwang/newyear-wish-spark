import { expect, test, type Browser, type Page } from "@playwright/test";
import { mkdir } from "node:fs/promises";

const utcToday = () => new Date().toISOString().slice(0, 10);
const api = (page: Page, path: string, init?: RequestInit) => page.evaluate(async ({ path, init }) => {
  const response = await fetch(path, { credentials: "same-origin", cache: "no-store", ...init });
  return { status: response.status, headers: [...response.headers.entries()], body: await response.json() };
}, { path, init });

async function createCalendar(page: Page, title = "Phase 2.2 Friend Calendar") {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /A little magic/i })).toBeVisible();
  const originalTitle = await page.title();
  await page.getByRole("link", { name: /Create (?:your|my) calendar/i }).first().click();
  await expect(page).toHaveURL(/\/create$/);
  await page.getByLabel("Your Name").fill("Phase 2.2 Owner");
  await page.getByLabel("Calendar Name").fill(title);
  await page.getByRole("radio", { name: /Cozy House/i }).check();
  await page.getByLabel("First Reveal Date").fill(utcToday());
  await page.getByLabel("Calendar Time Zone").fill("UTC");
  await page.getByRole("button", { name: /Create My Calendar/i }).click();
  await expect(page.getByRole("heading", { name: "Your Calendar Is Ready!" })).toBeVisible();
  await page.getByRole("link", { name: "Open My Calendar" }).click();
  await expect(page).toHaveURL(/\/owner\/[a-f0-9]+$/);
  const publicId = new URL(page.url()).pathname.split("/").at(-1)!;
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  await expect(page.locator(".door-card")).toHaveCount(12);
  const ownerCookie = (await page.context().cookies()).find(cookie => cookie.name === `mw_owner_${publicId}`);
  expect(ownerCookie).toBeTruthy();
  expect(ownerCookie?.httpOnly).toBe(true);
  expect(await page.locator('meta[name="robots"]').count()).toBe(1);
  expect(await page.locator('meta[name="robots"]').getAttribute("content")).toBe("noindex,nofollow");
  return { publicId, originalTitle };
}

async function createCalendarFromOwner(page: Page, title: string) {
  return page.evaluate(async ({ title, startDate }) => {
    const response = await fetch("/api/calendars", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ownerName: "Phase 2.2 Owner", title, themeId: "house", timezone: "UTC", startDate }) });
    return { status: response.status, body: await response.json() };
  }, { title, startDate: utcToday() });
}

async function openParty(browser: Browser, publicId: string, viewport = { width: 390, height: 844 }) {
  const context = await browser.newContext({ viewport, timezoneId: "UTC" });
  const page = await context.newPage();
  await page.goto(`/party/${publicId}`);
  await expect(page.locator("main h1")).toBeVisible();
  await expect(page.getByText("3 wishes left")).toBeVisible();
  await expect(page.getByText("Shared browser identity limit")).toBeVisible();
  await expect(page.locator(".door-card")).toHaveCount(12);
  expect(await page.locator('meta[name="robots"]').getAttribute("content")).toBe("noindex,nofollow");
  return { context, page };
}

async function fillWish(page: Page, doorNumber: number, message: string, anonymous = false, open = true) {
  const door = page.locator(`.door-card[data-door-number="${doorNumber}"] .door-card__action`);
  if (open) {
    await expect(door).toBeEnabled();
    await door.click();
  }
  await page.getByLabel("Your name").fill(anonymous ? "A hidden identity" : "A Phase 2.2 Friend");
  await page.getByLabel("Your wish").fill(message);
  await expect(page.getByText(`${message.length} / 200 characters`)).toBeVisible();
  await page.getByLabel("Choose a sticker").selectOption("heart");
  if (anonymous) await page.getByLabel("Hide my name").check();
  return page.getByRole("button", { name: "Send surprise" });
}

async function prepareReadyDoor(page: Page, browser: Browser, title: string, message: string) {
  const { publicId } = await createCalendar(page, title);
  const guest = await openParty(browser, publicId);
  const submit = await fillWish(guest.page, 1, message);
  await submit.click();
  await expect(guest.page.getByText("Your surprise is hidden!")).toBeVisible();
  await page.getByRole("button", { name: "Refresh calendar" }).click();
  const action = page.locator('.door-card[data-door-number="1"] .door-card__action');
  await expect(action).toBeEnabled();
  await action.click();
  const confirmation = page.getByRole("dialog", { name: "Ready to open this door?" });
  await expect(confirmation).toBeVisible();
  return { publicId, guest, action, confirmation };
}

test("friend submits, owner refreshes and reveals, friends read shared wish, metadata restores", async ({ page, browser }) => {
  const { publicId, originalTitle } = await createCalendar(page);
  const guest = await openParty(browser, publicId, { width: 1440, height: 1000 });
  await guest.page.screenshot({ path: "e2e/artifacts/phase-2-2-1/friend-desktop-1440.png", fullPage: true });

  const firstDoorAction = guest.page.locator('.door-card[data-door-number="1"] .door-card__action');
  await firstDoorAction.click();
  const formDialog = guest.page.getByRole("dialog", { name: "Leave a wish for door 1" });
  await expect(formDialog).toBeVisible();
  await expect(formDialog).toContainText("0 / 200 characters");
  await expect(guest.page.getByLabel("Your name")).toBeFocused();
  await guest.page.screenshot({ path: "e2e/artifacts/phase-2-2-1/modal-keyboard-focus.png", fullPage: true });
  const modalBackground = await formDialog.evaluate(dialog => {
    const layer = dialog.closest(".mw-modal-scrim")!;
    return [...layer.parentElement!.children].filter(element => element !== layer).map(element => (element as HTMLElement).inert);
  });
  expect(modalBackground.length).toBeGreaterThan(0);
  expect(modalBackground.every(Boolean)).toBe(true);
  const closeDialog = formDialog.getByRole("button", { name: "Close dialog" });
  const sendButton = formDialog.getByRole("button", { name: "Send surprise" });
  await closeDialog.focus();
  await guest.page.keyboard.press("Shift+Tab");
  await expect(sendButton).toBeFocused();
  await guest.page.keyboard.press("Tab");
  await expect(closeDialog).toBeFocused();
  await formDialog.focus();
  await guest.page.keyboard.press("Tab");
  await expect(closeDialog).toBeFocused();
  await guest.page.keyboard.press("Shift+Tab");
  await expect(sendButton).toBeFocused();
  await guest.page.evaluate(() => { document.body.tabIndex = -1; document.body.focus(); });
  await expect(formDialog).toBeFocused();
  await guest.page.keyboard.press("Tab");
  await expect(closeDialog).toBeFocused();
  await guest.page.keyboard.press("Escape");
  await expect(formDialog).toBeHidden();
  await expect(firstDoorAction).toBeFocused();
  await firstDoorAction.click();
  await guest.page.getByLabel("Your wish").fill("Keep this draft until I return.");
  await guest.page.keyboard.press("Escape");
  await firstDoorAction.click();
  await expect(guest.page.getByLabel("Your wish")).toHaveValue("Keep this draft until I return.");
  const send = await fillWish(guest.page, 1, "A little wish we can open together.", false, false);
  await guest.page.screenshot({ path: "e2e/artifacts/phase-2-2-1/wish-submission-modal.png", fullPage: true });
  await send.click();
  await expect(guest.page.getByRole("status").filter({ hasText: "Your surprise is hidden!" })).toBeVisible();
  await expect(guest.page.getByText("2 wishes left")).toBeVisible();

  const publicBeforeReveal = await api(guest.page, `/api/calendars/${publicId}`);
  expect(JSON.stringify(publicBeforeReveal.body)).not.toContain("A little wish we can open together.");
  expect(JSON.stringify(publicBeforeReveal.body)).not.toContain("A Phase 2.2 Friend");
  const earlyRead = await api(guest.page, `/api/calendars/${publicId}/doors/${(await api(guest.page, `/api/calendars/${publicId}`)).body.data.doors[0].id}/revealed-wish`);
  expect(earlyRead.status).toBe(409);
  expect(earlyRead.body.error.code).toBe("not_revealed");
  expect(earlyRead.headers.find(([name]) => name.toLowerCase() === "cache-control")?.[1]).toContain("no-store");
  expect(await guest.page.locator('.door-card[data-door-number="1"] .door-card__action').isDisabled()).toBe(true);
  expect(await guest.page.locator('.door-card[data-door-number="1"]').innerText()).not.toContain("A Phase 2.2 Friend");

  const ownerBeforeReveal = await api(page, `/api/calendars/${publicId}/owner`);
  expect(ownerBeforeReveal.body.data.doors[0].sender).toBeNull();
  expect(JSON.stringify(ownerBeforeReveal.body)).not.toContain("A Phase 2.2 Friend");
  const guestStatusBefore = await api(guest.page, `/api/calendars/${publicId}/guest-status`);
  const guestId = guestStatusBefore.body.data.guestId;

  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.getByRole("button", { name: "Refresh calendar" }).click();
  await expect(page.locator('.door-card[data-door-number="1"]')).toHaveAttribute("data-state", "ready");
  await expect(page.locator('.door-card[data-door-number="1"]')).not.toContainText("A Phase 2.2 Friend");
  await page.screenshot({ path: "e2e/artifacts/phase-2-2-1/owner-calendar.png", fullPage: true });
  await page.locator('.door-card[data-door-number="1"] .door-card__action').click();
  await page.getByRole("dialog", { name: "Ready to open this door?" }).getByRole("button", { name: "Open door" }).click();
  const ownerWish = page.getByRole("dialog", { name: "A wish for door 1" });
  await expect(ownerWish).toContainText("A little wish we can open together.");
  await expect(ownerWish).toContainText("A Phase 2.2 Friend");
  const secondSend = await fillWish(guest.page, 2, "This one stays sealed until tomorrow.");
  await secondSend.click();
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(page.locator('.door-card[data-door-number="2"]')).toHaveAttribute("data-state", "locked");
  await expect(ownerWish).toBeVisible();
  await expect(ownerWish).toContainText("A little wish we can open together.");
  await page.screenshot({ path: "e2e/artifacts/phase-2-2-1/owner-reveal-modal.png", fullPage: true });

  const publicAfterReveal = await api(guest.page, `/api/calendars/${publicId}`);
  expect(JSON.stringify(publicAfterReveal.body)).not.toContain("A little wish we can open together.");
  const revealedDoorId = publicAfterReveal.body.data.doors[0].id;
  const publicWish = await api(guest.page, `/api/calendars/${publicId}/doors/${revealedDoorId}/revealed-wish`);
  expect(publicWish.status).toBe(200);
  expect(publicWish.body.data.message).toBe("A little wish we can open together.");
  expect(publicWish.body.data.senderName).toBe("A Phase 2.2 Friend");
  expect(publicWish.body.data.stickerId).toBe("heart");
  expect(publicWish.headers.find(([name]) => name.toLowerCase() === "cache-control")?.[1]).toContain("no-store");

  await guest.page.reload();
  const friendOpened = guest.page.locator('.door-card[data-door-number="1"]');
  await expect(friendOpened).toHaveAttribute("data-state", "revealed");
  await expect(friendOpened.locator(".door-card__footer-action")).toBeEnabled();
  await friendOpened.locator(".door-card__footer-action").click();
  const sharedWishDialog = guest.page.getByRole("dialog", { name: "A wish for door 1" });
  await expect(sharedWishDialog).toContainText("A little wish we can open together.");
  await expect(sharedWishDialog).toContainText("A Phase 2.2 Friend");
  await expect(sharedWishDialog.getByLabel("heart sticker")).toBeVisible();
  await sharedWishDialog.getByRole("button", { name: "Close dialog" }).click();
  await expect(friendOpened.locator(".door-card__footer-action")).toBeFocused();
  await expect((await api(guest.page, `/api/calendars/${publicId}/guest-status`)).body.data.guestId).toBe(guestId);

  for (const width of [320, 375, 390, 430, 768, 1024, 1440]) {
    await guest.page.setViewportSize({ width, height: 900 });
    const metrics = await guest.page.evaluate(() => ({ viewport: document.documentElement.clientWidth, content: document.documentElement.scrollWidth, columns: getComputedStyle(document.querySelector(".calendar-grid")!).gridTemplateColumns.split(" ").length }));
    expect(metrics.content).toBeLessThanOrEqual(metrics.viewport + 1);
    expect(metrics.columns).toBe(width < 700 ? 3 : 4);
    const cardButton = guest.page.locator('.door-card[data-door-number="1"] .door-card__action');
    expect((await cardButton.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    const friendActions = guest.page.locator(".friend-actions");
    expect(await friendActions.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
    for (const action of await friendActions.locator("button").all()) expect((await action.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  }
  await guest.page.setViewportSize({ width: 320, height: 650 });
  await guest.page.locator('.door-card[data-door-number="3"] .door-card__action').click();
  const narrowModal = guest.page.getByRole("dialog", { name: "Leave a wish for door 3" });
  const modalBox = await narrowModal.boundingBox();
  expect(modalBox).toBeTruthy();
  expect(modalBox!.x).toBeGreaterThanOrEqual(0);
  expect(modalBox!.x + modalBox!.width).toBeLessThanOrEqual(320);
  await expect(narrowModal.getByRole("button", { name: "Send surprise" })).toBeVisible();
  await guest.page.keyboard.press("Escape");
  await guest.page.setViewportSize({ width: 390, height: 844 });
  await guest.page.emulateMedia({ reducedMotion: "reduce" });
  const reducedMotion = await guest.page.locator('.door-card[data-door-number="3"] .door-card__action').evaluate(node => getComputedStyle(node).transitionDuration.split(",")[0]);
  expect(parseFloat(reducedMotion)).toBeLessThan(0.05);
  await guest.page.screenshot({ path: "e2e/artifacts/phase-2-2-1/friend-mobile-390.png", fullPage: true });

  await page.goBack();
  await expect(page).toHaveURL(/\/create$/);
  expect(await page.title()).toBe(originalTitle);
  expect(await page.locator('meta[name="robots"]').count()).toBe(0);
  await page.goBack();
  await expect(page).toHaveURL("/");
  expect(await page.locator('meta[name="robots"]').count()).toBe(0);
  expect(await page.locator('meta[name="robots"]').count()).toBeLessThanOrEqual(1);
  await guest.context.close();
});

test("friend calendar refreshes in place without reinitializing guest identity and keeps an open draft safe", async ({ page, browser }) => {
  const { publicId } = await createCalendar(page, "Phase 2.2.1 Live Refresh");
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, timezoneId: "UTC" });
  const friendPage = await context.newPage();
  const guestSessionPosts: string[] = [];
  const calendarGets: string[] = [];
  const statusGets: string[] = [];
  friendPage.on("request", request => {
    if (request.method() === "POST" && request.url().includes(`/api/calendars/${publicId}/guest-session`)) guestSessionPosts.push(request.url());
    if (request.method() === "GET" && request.url().endsWith(`/api/calendars/${publicId}`)) calendarGets.push(request.url());
    if (request.method() === "GET" && request.url().endsWith(`/api/calendars/${publicId}/guest-status`)) statusGets.push(request.url());
  });
  await friendPage.goto(`/party/${publicId}`);
  await expect(friendPage.getByRole("heading", { name: "Phase 2.2.1 Live Refresh" })).toBeVisible();
  await expect(friendPage.getByText("3 wishes left")).toBeVisible();
  await expect(friendPage.locator(".door-card")).toHaveCount(12);
  expect(guestSessionPosts).toHaveLength(1);

  const doorTwo = friendPage.locator('.door-card[data-door-number="2"] .door-card__action');
  await doorTwo.click();
  const wishDraft = "Keep this draft while fresh data arrives.";
  await friendPage.getByLabel("Your wish").fill(wishDraft);
  const beforeDraftRefresh = { calendar: calendarGets.length, status: statusGets.length };
  await friendPage.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { configurable: true, value: "visible" });
    window.dispatchEvent(new Event("focus"));
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await friendPage.waitForTimeout(250);
  expect(calendarGets).toHaveLength(beforeDraftRefresh.calendar);
  expect(statusGets).toHaveLength(beforeDraftRefresh.status);
  await expect(friendPage.getByLabel("Your wish")).toHaveValue(wishDraft);
  await friendPage.keyboard.press("Escape");

  const send = await fillWish(friendPage, 1, "A fresh revealed note for a friend.");
  await friendPage.route(`**/api/calendars/${publicId}/wishes`, async route => {
    await new Promise(resolve => setTimeout(resolve, 300));
    await route.continue();
  });
  const pendingSubmission = friendPage.waitForRequest(request => request.method() === "POST" && request.url().endsWith(`/api/calendars/${publicId}/wishes`));
  await send.click();
  await pendingSubmission;
  const beforeBusyRefresh = { calendar: calendarGets.length, status: statusGets.length };
  await friendPage.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { configurable: true, value: "visible" });
    window.dispatchEvent(new Event("focus"));
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await friendPage.waitForTimeout(75);
  expect(calendarGets).toHaveLength(beforeBusyRefresh.calendar);
  expect(statusGets).toHaveLength(beforeBusyRefresh.status);
  await expect(friendPage.getByText("2 wishes left")).toBeVisible();
  const doorId = (await api(page, `/api/calendars/${publicId}/owner`)).body.data.doors[0].id as string;
  const reveal = await api(page, `/api/calendars/${publicId}/doors/${doorId}/reveal`, { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
  expect(reveal.status).toBe(200);

  calendarGets.length = 0;
  statusGets.length = 0;
  await friendPage.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { configurable: true, value: "visible" });
    window.dispatchEvent(new Event("focus"));
    document.dispatchEvent(new Event("visibilitychange"));
  });
  const openedDoor = friendPage.locator('.door-card[data-door-number="1"]');
  await expect(openedDoor).toHaveAttribute("data-state", "revealed");
  await friendPage.screenshot({ path: "e2e/artifacts/phase-2-2-1/friend-refreshed-reveal.png", fullPage: true });
  expect(calendarGets).toHaveLength(1);
  expect(statusGets).toHaveLength(1);
  expect(guestSessionPosts).toHaveLength(1);
  await openedDoor.locator(".door-card__footer-action").click();
  await expect(friendPage.getByRole("dialog", { name: "A wish for door 1" })).toContainText("A fresh revealed note for a friend.");
  await friendPage.getByRole("button", { name: "Close dialog" }).click();

  await friendPage.getByRole("button", { name: "Refresh calendar" }).click();
  await expect(friendPage.getByText("Calendar updated.")).toBeVisible();
  expect(guestSessionPosts).toHaveLength(1);
  expect(calendarGets).toHaveLength(2);
  expect(statusGets).toHaveLength(2);
  await context.close();
});

test("anonymous wishes stay private until revealed, then show Anonymous", async ({ page, browser }) => {
  await page.goto("/");
  const created = await createCalendarFromOwner(page, "Phase 2.2 Anonymous Calendar");
  expect(created.status).toBe(201);
  const publicId = created.body.data.calendar.publicId as string;
  const guest = await openParty(browser, publicId);
  const send = await fillWish(guest.page, 1, "An anonymous note for the owner.", true);
  await send.click();
  await expect(guest.page.getByText("2 wishes left")).toBeVisible();
  const before = await api(guest.page, `/api/calendars/${publicId}`);
  expect(JSON.stringify(before.body)).not.toContain("A hidden identity");
  expect(JSON.stringify(before.body)).not.toContain("An anonymous note for the owner.");
  const doorId = before.body.data.doors[0].id as string;
  const reveal = await api(page, `/api/calendars/${publicId}/doors/${doorId}/reveal`, { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
  expect(reveal.status).toBe(200);
  const revealed = await api(guest.page, `/api/calendars/${publicId}/doors/${doorId}/revealed-wish`);
  expect(revealed.body.data.senderName).toBe("Anonymous");
  expect(revealed.body.data.message).toBe("An anonymous note for the owner.");
  expect(JSON.stringify(revealed.body)).not.toContain("A hidden identity");
  await guest.page.reload();
  await guest.page.locator('.door-card[data-door-number="1"] .door-card__footer-action').click();
  const dialog = guest.page.getByRole("dialog", { name: "A wish for door 1" });
  await expect(dialog).toContainText("Anonymous");
  await expect(dialog).not.toContainText("A hidden identity");
  await guest.context.close();
});

test("guest three-wish browser quota survives reload and fourth submission is rejected by Worker", async ({ page, browser }) => {
  const { publicId } = await createCalendar(page, "Phase 2.2 Guest Limit");
  const guest = await openParty(browser, publicId);
  const before = await api(guest.page, `/api/calendars/${publicId}/guest-status`);
  const guestId = before.body.data.guestId;
  for (const [index, door] of [1, 2, 3].entries()) {
    const send = await fillWish(guest.page, door, `A private quota wish ${index + 1}.`);
    await send.click();
  }
  await expect(guest.page.getByText("No wishes left")).toBeVisible();
  await guest.page.reload();
  await expect(guest.page.getByText("No wishes left")).toBeVisible();
  expect((await api(guest.page, `/api/calendars/${publicId}/guest-status`)).body.data.guestId).toBe(guestId);
  const fourthDoor = (await api(guest.page, `/api/calendars/${publicId}`)).body.data.doors[3];
  const response = await api(guest.page, `/api/calendars/${publicId}/wishes`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ doorId: fourthDoor.id, senderName: "A Phase 2.2 Friend", message: "The fourth wish must fail", stickerId: "star", anonymous: false }) });
  expect(response.status).toBe(409);
  expect(response.body.error.code).toBe("guest_limit_reached");
  await expect(guest.page.locator('.door-card[data-door-number="4"] .door-card__action')).toBeDisabled();
  expect(await guest.page.locator("body").innerText()).not.toContain("A private quota wish 1.");
  await guest.context.close();
});

test("revealed-wish API rejects foreign doors and guest browsers cannot call Owner APIs", async ({ page, browser }) => {
  const first = await createCalendar(page, "Phase 2.2 Private One");
  const second = await createCalendarFromOwner(page, "Phase 2.2 Private Two");
  expect(second.status).toBe(201);
  const secondId = second.body.data.calendar.publicId as string;
  const guest = await openParty(browser, first.publicId);
  const publicDoors = (await api(guest.page, `/api/calendars/${first.publicId}`)).body.data.doors;
  const foreign = await api(guest.page, `/api/calendars/${secondId}/doors/${publicDoors[0].id}/revealed-wish`);
  expect(foreign.status).toBe(404);
  expect(foreign.body.error.code).toBe("not_found");
  const noOwnerCookie = await api(guest.page, `/api/calendars/${first.publicId}/owner`);
  expect(noOwnerCookie.status).toBe(403);
  expect(noOwnerCookie.body.error.code).toBe("forbidden");
  const forgedOwner = await guest.page.evaluate(async publicId => {
    const response = await fetch(`/api/calendars/${publicId}/owner`, { headers: { cookie: `mw_owner_${publicId}=forged.signature` } });
    return { status: response.status, body: await response.json() };
  }, first.publicId);
  expect(forgedOwner.status).toBe(403);
  await guest.context.close();
});

test("failed duplicate door submission keeps the friend's form content", async ({ page, browser }) => {
  const { publicId } = await createCalendar(page, "Phase 2.2 Door Conflict");
  const firstGuest = await openParty(browser, publicId);
  const secondGuest = await openParty(browser, publicId);
  const firstSend = await fillWish(firstGuest.page, 1, "The first friend owns this door.");
  const secondSend = await fillWish(secondGuest.page, 1, "Keep this text after the conflict.");
  await firstSend.click();
  await expect(firstGuest.page.getByText("Your surprise is hidden!")).toBeVisible();
  await secondSend.click();
  const conflictedDialog = secondGuest.page.getByRole("dialog", { name: "Leave a wish for door 1" });
  await expect(conflictedDialog.getByRole("alert")).toContainText("already filled");
  await expect(conflictedDialog).toBeVisible();
  await expect(secondGuest.page.getByLabel("Your wish")).toHaveValue("Keep this text after the conflict.");
  expect((await api(secondGuest.page, `/api/calendars/${publicId}/guest-status`)).body.data.remaining).toBe(3);
  await firstGuest.context.close();
  await secondGuest.context.close();
});

test("share copy fallback exposes only the public calendar URL", async ({ page, browser }) => {
  const { publicId } = await createCalendar(page, "Phase 2.2 Share Fallback");
  const guest = await openParty(browser, publicId);
  await guest.page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: undefined });
    document.execCommand = () => false;
  });
  await guest.page.reload();
  await guest.page.getByRole("button", { name: /Share calendar/ }).click();
  const dialog = guest.page.getByRole("dialog", { name: "Copy your calendar link" });
  await expect(dialog).toBeVisible();
  const link = await dialog.getByLabel("Your calendar link").inputValue();
  expect(link).toContain(`/party/${publicId}`);
  expect(link).not.toContain("/owner/");
  await expect(dialog.getByLabel("Your calendar link")).toBeFocused();
  await guest.context.close();
});

test("owner title, share copy, keyboard reveal confirmation, and reduced motion stay functional", async ({ page, browser }) => {
  const { publicId } = await createCalendar(page, "Phase 2.2 Owner Controls");
  const guest = await openParty(browser, publicId);
  const submit = await fillWish(guest.page, 1, "An owner-control regression wish.");
  await submit.click();
  await expect(guest.page.getByText("Your surprise is hidden!")).toBeVisible();
  await page.getByRole("button", { name: "Refresh calendar" }).click();
  const readyDoor = page.locator('.door-card[data-door-number="1"] .door-card__action');
  await expect(readyDoor).toBeEnabled();
  await page.emulateMedia({ reducedMotion: "reduce" });
  const transition = await readyDoor.evaluate(node => getComputedStyle(node).transitionDuration.split(",")[0]);
  expect(parseFloat(transition)).toBeLessThan(0.05);
  await readyDoor.focus();
  await page.keyboard.press("Enter");
  const confirmation = page.getByRole("dialog", { name: "Ready to open this door?" });
  await expect(confirmation).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(confirmation).toBeHidden();
  await expect(readyDoor).toBeFocused();
  await readyDoor.press("Enter");
  await page.getByRole("dialog", { name: "Ready to open this door?" }).getByRole("button", { name: "Open door" }).click();
  await expect(page.getByRole("dialog", { name: "A wish for door 1" })).toContainText("An owner-control regression wish.");
  await expect(page.getByTestId("magical-reveal")).toHaveAttribute("data-reveal-phase", "skipped");
  await expect(page.getByRole("button", { name: "Skip animation" })).toHaveCount(0);
  await page.getByRole("dialog", { name: "A wish for door 1" }).getByRole("button", { name: "Close dialog" }).click();

  await page.getByText("Edit calendar name", { exact: true }).click();
  await page.getByRole("textbox", { name: "Calendar title" }).fill("A MomentWorld Calendar Updated");
  await page.getByRole("button", { name: "Save name" }).click();
  await expect(page.getByRole("heading", { name: "A MomentWorld Calendar Updated" })).toBeVisible();
  expect((await api(page, `/api/calendars/${publicId}/owner`)).body.data.calendar.title).toBe("A MomentWorld Calendar Updated");

  await page.context().grantPermissions(["clipboard-read", "clipboard-write"], { origin: "http://127.0.0.1:8787" });
  await page.getByRole("button", { name: /Share calendar/ }).first().click();
  const shareDialog = page.getByRole("dialog", { name: "Invite your friends" });
  const shareUrl = await shareDialog.getByLabel("Your calendar link").inputValue();
  expect(shareUrl).toContain(`/party/${publicId}`);
  await shareDialog.getByRole("button", { name: "Copy link" }).click();
  await expect(shareDialog.getByRole("button", { name: "Copied" })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(shareUrl);
  await guest.context.close();
});

test("owner first reveal waits for D1 success, plays every stage, and rereads without another reveal request", async ({ page, browser }) => {
  await page.clock.install({ time: new Date() });
  const { publicId } = await createCalendar(page, "Phase 2.3 Magical Reveal");
  const guest = await openParty(browser, publicId);
  const submit = await fillWish(guest.page, 1, "A wish carried through a midnight snowfall.");
  await submit.click();
  await expect(guest.page.getByText("Your surprise is hidden!")).toBeVisible();
  await page.getByRole("button", { name: "Refresh calendar" }).click();
  const action = page.locator('.door-card[data-door-number="1"] .door-card__action');
  await expect(action).toBeEnabled();
  await page.setViewportSize({ width: 1440, height: 900 });
  await mkdir("e2e/artifacts/phase-2-3", { recursive: true });
  await page.screenshot({ path: "e2e/artifacts/phase-2-3/00-calendar-door-closed-desktop-1440.png" });
  await action.click();
  let revealPostCount = 0;
  page.on("request", request => { if (request.method() === "POST" && request.url().endsWith("/reveal")) revealPostCount += 1; });

  const stages = [
    ["door-shaking", 180],
    ["door-opening", 420],
    ["golden-glow", 200],
    ["envelope-exiting", 300],
    ["wax-seal-opening", 200],
    ["card-unfolding", 250],
    ["sender-revealing", 100],
    ["message-revealing", 150],
    ["completed", 0],
  ] as const;
  let releaseReveal!: () => void;
  let sawRevealRequest!: () => void;
  const requestSeen = new Promise<void>(resolve => { sawRevealRequest = resolve; });
  const release = new Promise<void>(resolve => { releaseReveal = resolve; });
  const revealRoute = /\/api\/calendars\/[a-f0-9]+\/doors\/[^/]+\/reveal$/;
  await page.route(revealRoute, async route => { sawRevealRequest(); await release; await route.continue(); });
  const opening = page.getByRole("dialog", { name: "Ready to open this door?" }).getByRole("button", { name: "Open door" }).click();
  await requestSeen;
  await expect(page.getByTestId("magical-reveal")).toHaveCount(0);
  // Move the fake clock to the current real instant while the Worker response is
  // still held. The reveal animation has not mounted yet, so every phase can be
  // advanced deterministically after the server grants the reveal.
  await page.clock.pauseAt(new Date());
  releaseReveal();
  await opening;
  await page.unroute(revealRoute);

  const requests: string[] = [];
  page.on("request", request => {
    if (request.url().includes(`/api/calendars/${publicId}/doors/`) && /\/(reveal|revealed-wish)$/.test(new URL(request.url()).pathname)) requests.push(`${request.method()} ${new URL(request.url()).pathname}`);
  });
  const reveal = page.getByTestId("magical-reveal");
  const dialog = page.getByRole("dialog", { name: "A wish for door 1" });
  let elapsed = 0;
  for (const [phase, duration] of stages) {
    await expect(reveal).toHaveAttribute("data-reveal-phase", phase, { timeout: 5000 });
    if (phase === "completed") await expect(dialog).toContainText("A wish carried through a midnight snowfall.");
    const captures: Partial<Record<typeof phase, string[]>> = {
      "door-shaking": ["01-door-closed-desktop-1440.png"],
      "door-opening": ["02-door-open-desktop-1440.png"],
      "golden-glow": ["03-golden-light-desktop-1440.png"],
      "wax-seal-opening": ["04-envelope-flight-desktop-1440.png"],
      "card-unfolding": ["05-wax-seal-open-desktop-1440.png"],
      "sender-revealing": ["06-card-unfold-desktop-1440.png", "07-sender-reveal-desktop-1440.png"],
      "message-revealing": ["08-message-reveal-desktop-1440.png"],
      completed: ["09-full-wish-desktop-1440.png"],
    };
    for (const filename of captures[phase] ?? []) await page.screenshot({ path: `e2e/artifacts/phase-2-3/${filename}` });
    if (duration) { await page.clock.runFor(duration); elapsed += duration; }
  }
  expect(elapsed).toBe(1800);
  expect(revealPostCount).toBe(1);
  await dialog.getByRole("button", { name: "Close dialog" }).click();
  await action.click();
  await expect(page.getByRole("dialog", { name: "A wish for door 1" })).toContainText("A wish carried through a midnight snowfall.");
  expect(requests.filter(request => request.startsWith("POST ") && request.endsWith("/reveal"))).toHaveLength(0);
  expect(requests.filter(request => request.startsWith("GET ") && request.endsWith("/revealed-wish")).length).toBeGreaterThanOrEqual(1);

  const friendRequests: string[] = [];
  guest.page.on("request", request => {
    if (request.url().includes(`/api/calendars/${publicId}/doors/`)) friendRequests.push(`${request.method()} ${new URL(request.url()).pathname}`);
  });
  await guest.page.reload();
  await guest.page.locator('.door-card[data-door-number="1"] .door-card__action').click();
  await expect(guest.page.getByRole("dialog", { name: "A wish for door 1" })).toContainText("A wish carried through a midnight snowfall.");
  expect(friendRequests.some(request => request.startsWith("GET ") && request.endsWith("/revealed-wish"))).toBe(true);
  expect(friendRequests.some(request => request.startsWith("POST ") && request.endsWith("/reveal"))).toBe(false);
  await guest.context.close();
});

test("skip ends the reveal immediately with the complete wish card and no extra API call", async ({ page, browser }) => {
  const requests: string[] = [];
  page.on("request", request => { if (request.url().endsWith("/reveal")) requests.push(request.method()); });
  const { confirmation } = await prepareReadyDoor(page, browser, "Phase 2.3 Skip", "A full wish after skipping the flourish.");
  await confirmation.getByRole("button", { name: "Open door" }).click();
  const reveal = page.getByTestId("magical-reveal");
  await expect(reveal).toBeVisible();
  await page.getByRole("button", { name: "Skip animation" }).click();
  await expect(reveal).toHaveAttribute("data-reveal-phase", "skipped");
  await expect(reveal.locator("blockquote")).toBeVisible();
  await expect(reveal.locator("blockquote")).toHaveText("A full wish after skipping the flourish.");
  await expect(page.getByRole("button", { name: "Skip animation" })).toHaveCount(0);
  expect(requests).toEqual(["POST"]);
});

test("failed reveal shows no success animation and can retry through the real Worker", async ({ page, browser }) => {
  const { confirmation } = await prepareReadyDoor(page, browser, "Phase 2.3 Retry", "A wish available after retrying.");
  let failFirst = true;
  const route = /\/api\/calendars\/[a-f0-9]+\/doors\/[^/]+\/reveal$/;
  await page.route(route, async requestRoute => {
    if (failFirst) {
      failFirst = false;
      await requestRoute.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ ok: false, error: { code: "temporary_error", message: "Try again." } }) });
      return;
    }
    await requestRoute.continue();
  });
  const dialog = confirmation;
  await dialog.getByRole("button", { name: "Open door" }).click();
  await expect(page.getByRole("alert")).toContainText("Try again.");
  await expect(page.getByTestId("magical-reveal")).toHaveCount(0);
  await expect(dialog).toBeVisible();
  const retry = page.waitForResponse(response => response.request().method() === "POST" && response.url().endsWith("/reveal"));
  await dialog.getByRole("button", { name: "Open door" }).click();
  expect((await retry).status()).toBe(200);
  await page.unroute(route);
  await expect(page.getByTestId("magical-reveal")).toBeVisible();
  await expect(page.getByTestId("magical-reveal")).toHaveAttribute("data-reveal-phase", "door-shaking");
});

test("mobile reveal completes within the viewport and reduced motion skips the sequence", async ({ page, browser }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const { guest, confirmation } = await prepareReadyDoor(page, browser, "Phase 2.3 Mobile", "A long and tender wish that should remain readable on a small screen without being clipped.");
  await confirmation.getByRole("button", { name: "Open door" }).click();
  const reveal = page.getByTestId("magical-reveal");
  await expect(reveal).toHaveAttribute("data-reveal-phase", "door-shaking");
  await expect(reveal).toHaveAttribute("data-reveal-phase", "completed", { timeout: 5000 });
  const bounds = await page.getByRole("dialog", { name: "A wish for door 1" }).boundingBox();
  expect(bounds).toBeTruthy();
  expect(bounds!.x).toBeGreaterThanOrEqual(0);
  expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(390);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: "e2e/artifacts/phase-2-3/09-full-wish-mobile-390.png" });

  await page.getByRole("button", { name: "Close dialog" }).click();
  await guest.context.close();
  await createCalendar(page, "Phase 2.3 Reduced Motion");
  const reducedPublicId = new URL(page.url()).pathname.split("/").at(-1)!;
  const reducedGuest = await openParty(browser, reducedPublicId);
  const reducedSubmit = await fillWish(reducedGuest.page, 1, "Reduced motion gets the answer immediately.");
  await reducedSubmit.click();
  await page.getByRole("button", { name: "Refresh calendar" }).click();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.locator('.door-card[data-door-number="1"] .door-card__action').click();
  await page.getByRole("dialog", { name: "Ready to open this door?" }).getByRole("button", { name: "Open door" }).click();
  await expect(page.getByRole("dialog", { name: "A wish for door 1" })).toContainText("Reduced motion gets the answer immediately.");
  await expect(page.getByTestId("magical-reveal")).toHaveAttribute("data-reveal-phase", "skipped");
  await expect(page.getByRole("button", { name: "Skip animation" })).toHaveCount(0);
  await reducedGuest.context.close();
});
