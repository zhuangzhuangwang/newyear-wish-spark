import { expect, test, type Browser, type Page } from "@playwright/test";

const utcToday = () => new Date().toISOString().slice(0, 10);
const api = (page: Page, path: string, init?: RequestInit) => page.evaluate(async ({ path, init }) => {
  const response = await fetch(path, { credentials: "same-origin", cache: "no-store", ...init });
  return { status: response.status, headers: [...response.headers.entries()], body: await response.json() };
}, { path, init });

async function createCalendar(page: Page, title = "Phase 2.2 Friend Calendar") {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /A little magic/i })).toBeVisible();
  const originalTitle = await page.title();
  await page.getByRole("link", { name: /Create your calendar/i }).click();
  await expect(page).toHaveURL(/\/create$/);
  await page.getByLabel("Your name").fill("Phase 2.2 Owner");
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
  await expect(page.getByRole("heading", { name: /Phase 2\.2/ })).toBeVisible();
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

test("friend submits, owner refreshes and reveals, friends read shared wish, metadata restores", async ({ page, browser }) => {
  const { publicId, originalTitle } = await createCalendar(page);
  const guest = await openParty(browser, publicId, { width: 1440, height: 1000 });
  await guest.page.screenshot({ path: "e2e/artifacts/phase-2-2/friend-desktop.png", fullPage: true });

  const firstDoorAction = guest.page.locator('.door-card[data-door-number="1"] .door-card__action');
  await firstDoorAction.click();
  const formDialog = guest.page.getByRole("dialog", { name: "Leave a wish for door 1" });
  await expect(formDialog).toBeVisible();
  await expect(formDialog).toContainText("0 / 200 characters");
  await guest.page.keyboard.press("Escape");
  await expect(formDialog).toBeHidden();
  await expect(firstDoorAction).toBeFocused();
  await firstDoorAction.click();
  await guest.page.getByLabel("Your wish").fill("Keep this draft until I return.");
  await guest.page.keyboard.press("Escape");
  await firstDoorAction.click();
  await expect(guest.page.getByLabel("Your wish")).toHaveValue("Keep this draft until I return.");
  const send = await fillWish(guest.page, 1, "A little wish we can open together.", false, false);
  await guest.page.screenshot({ path: "e2e/artifacts/phase-2-2/wish-submission-modal.png", fullPage: true });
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

  await page.getByRole("button", { name: "Refresh calendar" }).click();
  await expect(page.locator('.door-card[data-door-number="1"]')).toHaveAttribute("data-state", "ready");
  await expect(page.locator('.door-card[data-door-number="1"]')).not.toContainText("A Phase 2.2 Friend");
  await page.screenshot({ path: "e2e/artifacts/phase-2-2/owner-calendar-updated.png", fullPage: true });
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
  await page.screenshot({ path: "e2e/artifacts/phase-2-2/revealed-wish-modal.png", fullPage: true });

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
  await guest.page.setViewportSize({ width: 375, height: 812 });
  await guest.page.emulateMedia({ reducedMotion: "reduce" });
  const reducedMotion = await guest.page.locator('.door-card[data-door-number="3"] .door-card__action').evaluate(node => getComputedStyle(node).transitionDuration.split(",")[0]);
  expect(parseFloat(reducedMotion)).toBeLessThan(0.05);
  await guest.page.screenshot({ path: "e2e/artifacts/phase-2-2/friend-mobile.png", fullPage: true });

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
