import { expect, test, type Browser, type Page } from "@playwright/test";
import { mkdir } from "node:fs/promises";

const artifactDir = "e2e/artifacts/phase-2-4-3";

async function createAndFinish(page: Page, title = "Winter's First Light") {
  await page.goto("/");
  await page.getByLabel("Your Name").fill("WishSpark Host");
  await page.getByLabel("Calendar Name").fill(title);
  await page.getByRole("radio", { name: /Wish Lantern Garden/i }).check();
  await page.getByLabel("First Reveal Date").fill("2026-12-31");
  await page.getByLabel("Calendar Time Zone").fill("UTC");
  let posts = 0;
  page.on("request", request => { if (request.method() === "POST" && new URL(request.url()).pathname === "/api/calendars") posts += 1; });
  await page.getByRole("button", { name: /Create My Calendar/i }).click();
  await expect(page.getByRole("heading", { name: "Your Calendar Is Ready!" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Your Calendar Is Ready!" }).getByRole("heading", { name: title })).toBeVisible();
  await expect(page.locator(".calendar-live-preview__door")).toHaveCount(12);
  await expect(page.locator(".calendar-live-preview")).toHaveAttribute("data-theme", "wish-lantern-garden");
  expect(posts).toBe(1);
  return {
    shareUrl: await page.getByLabel("Friend invitation link").inputValue(),
    ownerHref: await page.getByRole("link", { name: "Open My Calendar" }).getAttribute("href"),
  };
}

async function noOverflow(page: Page, width: number) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
}

test("success screen uses API URLs safely and opens the existing owner session", async ({ page }) => {
  const { shareUrl, ownerHref } = await createAndFinish(page);
  const invitation = new URL(shareUrl);
  const owner = new URL(ownerHref!, page.url());
  expect(invitation.pathname).toMatch(/^\/party\/[a-f0-9]+$/);
  expect(owner.pathname).toMatch(/^\/owner\/[a-f0-9]+$/);
  expect(owner.search).toBe("");
  expect(owner.hash).toBe("");
  expect(ownerHref).not.toContain("token");
  expect(await page.locator('meta[name="robots"]').getAttribute("content")).toBe("noindex,nofollow");
  const publicId = invitation.pathname.split("/").at(-1)!;
  const cookie = (await page.context().cookies()).find(item => item.name === `mw_owner_${publicId}`);
  expect(cookie?.httpOnly).toBe(true);
  await page.getByRole("link", { name: "Open My Calendar" }).click();
  await expect(page).toHaveURL(new RegExp(`/owner/${publicId}$`));
  await expect(page.locator(".door-card")).toHaveCount(12);
  const ownerApi = await page.evaluate(async id => (await fetch(`/api/calendars/${id}/owner`, { cache: "no-store" })).status, publicId);
  expect(ownerApi).toBe(200);
  await mkdir(artifactDir, { recursive: true });
  await page.screenshot({ path: `${artifactDir}/owner-calendar-opened.png`, fullPage: true });
});

test("invitation copy sends only the real friend URL and recovers when clipboard is unavailable", async ({ page }) => {
  const { shareUrl } = await createAndFinish(page, "Copy Link Calendar");
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.getByRole("button", { name: "Copy Invite Link" }).click();
  await expect(page.getByRole("status")).toContainText("Link copied! Your friends are one step away.");
  const copiedUrl = await page.evaluate(() => navigator.clipboard.readText());
  expect(new URL(copiedUrl).pathname).toBe(new URL(shareUrl).pathname);
  expect(new URL(copiedUrl).searchParams.get("via")).toBe("copy");

  await page.evaluate(() => {
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async () => { throw new Error("clipboard denied"); } } });
    document.execCommand = () => false;
  });
  await page.getByRole("button", { name: "Copied" }).click();
  await expect(page.getByRole("status")).toContainText("Select the invitation link below and copy it.");
  await expect(page.getByLabel("Friend invitation link")).toBeFocused();
  await expect(page.getByLabel("Friend invitation link")).toHaveValue(shareUrl);
});

test("WhatsApp and email share links encode the invitation URL; native share handles cancel", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "share", { configurable: true, value: (payload: ShareData) => { (window as Window & { __sharePayload?: ShareData }).__sharePayload = payload; return Promise.reject(new DOMException("Dismissed", "AbortError")); } });
  });
  const { shareUrl } = await createAndFinish(page, "Social Calendar");
  const whatsapp = new URL(await page.getByRole("link", { name: "WhatsApp" }).getAttribute("href")!);
  expect(whatsapp.origin).toBe("https://wa.me");
  expect(whatsapp.searchParams.get("text")).toContain(shareUrl);
  expect(whatsapp.searchParams.get("text")).toContain("secret message");
  const email = await page.getByRole("link", { name: "Email" }).getAttribute("href");
  expect(email).toContain("mailto:");
  const parsedEmail = new URL(email!);
  expect(parsedEmail.searchParams.get("subject")).toContain("WishSpark New Year calendar");
  expect(parsedEmail.searchParams.get("body")).toContain(shareUrl);
  await page.getByRole("button", { name: "↗ Share" }).click();
  await expect.poll(() => page.evaluate(() => (window as Window & { __sharePayload?: ShareData }).__sharePayload)).toMatchObject({ url: `${shareUrl}?via=native`, title: "You're invited to a WishSpark New Year calendar!" });
  await expect(page.getByRole("alert")).toHaveCount(0);
  await expect(page.getByRole("status")).toHaveCount(0);
});

test("native share success and failure return clear feedback", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "share", { configurable: true, value: () => Promise.resolve() });
  });
  await createAndFinish(page, "Native Share Feedback");
  await page.getByRole("button", { name: "↗ Share" }).click();
  await expect(page.getByRole("status")).toHaveText("Your invitation is ready to travel.");
  await page.evaluate(() => Object.defineProperty(navigator, "share", { configurable: true, value: () => Promise.reject(new Error("share unavailable")) }));
  await page.getByRole("button", { name: "↗ Share" }).click();
  await expect(page.getByRole("status")).toContainText("Sharing could not be opened.");
});

test("unsupported native share keeps WhatsApp and email invitation links available", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "share", { configurable: true, value: undefined }));
  await createAndFinish(page, "Fallback Share Calendar");
  await expect(page.getByRole("button", { name: "↗ Share" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "WhatsApp" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Email" })).toBeVisible();
});

test("success, invite, and share layouts fit 1440, 768, 390, and 320 pixel viewports", async ({ page }) => {
  await mkdir(artifactDir, { recursive: true });
  const sizes = [
    { width: 1440, height: 900, screenshot: "success-desktop.png" },
    { width: 768, height: 1024, screenshot: undefined },
    { width: 390, height: 844, screenshot: "success-mobile.png" },
    { width: 320, height: 700, screenshot: undefined },
  ];
  for (const size of sizes) {
    await page.setViewportSize({ width: size.width, height: size.height });
    await createAndFinish(page, "Winter's First Light");
    await noOverflow(page, size.width);
    if (size.screenshot) await page.screenshot({ path: `${artifactDir}/${size.screenshot}`, fullPage: true });
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await createAndFinish(page, "Panel Screenshots");
  await page.locator(".invite-link-panel").screenshot({ path: `${artifactDir}/invite-link-panel.png` });
  await page.locator(".social-share").screenshot({ path: `${artifactDir}/social-share-options.png` });
});

test("friend submission reveals a create CTA without resetting guest quota or session", async ({ browser }: { browser: Browser }) => {
  const ownerContext = await browser.newContext({ baseURL: "http://127.0.0.1:8787", timezoneId: "UTC" });
  const ownerPage = await ownerContext.newPage();
  const { shareUrl } = await createAndFinish(ownerPage, "Friends Join In");
  const publicId = new URL(shareUrl).pathname.split("/").at(-1)!;
  const guestContext = await browser.newContext({ baseURL: "http://127.0.0.1:8787", timezoneId: "UTC", viewport: { width: 390, height: 844 } });
  const guestPage = await guestContext.newPage();
  let sessions = 0;
  guestPage.on("request", request => { if (new URL(request.url()).pathname.endsWith("/guest-session")) sessions += 1; });
  await guestPage.goto(shareUrl);
  await expect(guestPage.getByText("3 wishes left")).toBeVisible();
  for (const [doorNumber, text] of [[1, "A little hello"], [2, "Another kind wish"]] as const) {
    await guestPage.locator(`.door-card[data-door-number="${doorNumber}"] .door-card__action`).click();
    await guestPage.getByLabel("Your name").fill("A friend");
    await guestPage.getByLabel("Your wish").fill(text);
    await guestPage.getByRole("button", { name: "Send surprise" }).click();
    await expect(guestPage.getByText("Your surprise is hidden!")).toBeVisible();
    await expect(guestPage.getByRole("heading", { name: "Loved leaving a little surprise?" })).toBeVisible();
  }
  await expect(guestPage.getByText("1 wish left")).toBeVisible();
  expect(sessions).toBe(1);
  await mkdir(artifactDir, { recursive: true });
  await guestPage.screenshot({ path: `${artifactDir}/friend-submission-success-cta.png`, fullPage: true });
  await guestPage.getByRole("link", { name: "Create Your Own Calendar" }).click();
  await expect(guestPage).toHaveURL(new RegExp(`^http://127\\.0\\.0\\.1:8787/\\?ref=${publicId}$`));
  expect(sessions).toBe(1);
  const remaining = await guestPage.evaluate(async id => (await fetch(`/api/calendars/${id}/guest-status`, { cache: "no-store" })).json(), publicId);
  expect(remaining.data.remaining).toBe(1);
  await guestContext.close();
  await ownerContext.close();
});
