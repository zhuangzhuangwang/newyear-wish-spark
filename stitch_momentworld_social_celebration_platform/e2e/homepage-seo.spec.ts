import { expect, test } from "@playwright/test";
import { mkdir } from "node:fs/promises";

test("homepage response contains the real, visible product content and matching structured data", async ({ request }) => {
  const response = await request.get("/");
  expect(response.status()).toBe(200);
  const html = await response.text();
  expect(html).toContain('data-prerendered="true"');
  expect(html).toContain("A Free Online New Year Wishes Calendar");
  expect(html).toContain("What Is WishSpark?");
  expect(html).toContain("How Does WishSpark Work?");
  expect(html).toContain("Create a Free Online New Year Wishes Calendar");
  expect(html).toContain("Explore New Year Calendar Themes");
  expect(html).toContain("Frequently Asked Questions");
  expect(html).toContain("Questions &amp; Ideas");
  expect(html).toContain('href="#create-form-title"');
  expect(html).toContain("<title>WishSpark — Free Online New Year Wishes Calendar</title>");
  expect(html).toContain('rel="icon" href="/favicon.svg"');
  expect(html).not.toContain("GTM-KG82XXHZ");
  expect(html).not.toContain("googletagmanager.com/gtm.js");
  expect((html.match(/<h1\b/g) ?? []).length).toBe(1);

  const mainMarkup = html.match(/<main\b[\s\S]*?<\/main>/)?.[0];
  expect(mainMarkup).toBeTruthy();
  expect((html.match(/<main\b/g) ?? [])).toHaveLength(1);
  expect(mainMarkup).toContain("What Is WishSpark?");
  expect(mainMarkup).toContain("How Does WishSpark Work?");
  expect(mainMarkup).toContain("Explore New Year Calendar Themes");
  const mainHeadings = [...mainMarkup!.matchAll(/<h2\b/g)];
  expect(mainHeadings.length).toBeGreaterThanOrEqual(8);
  const mainWords = mainMarkup!
    .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&nbsp;/g, " ")
    .split(/\s+/)
    .filter(Boolean).length;
  expect(mainWords).toBeGreaterThanOrEqual(400);

  const webGraph = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1] ?? "null") as { "@graph": Array<{ "@type": string }> };
  expect(webGraph["@graph"].map(entity => entity["@type"])).toEqual(["Organization", "WebSite", "WebApplication", "WebPage"]);

  const faqJson = html.match(/<script type="application\/ld\+json" id="homepage-faq-jsonld">([\s\S]*?)<\/script>/)?.[1];
  expect(faqJson).toBeTruthy();
  const faq = JSON.parse(faqJson!) as { "@type": string; mainEntity: Array<{ name: string }> };
  expect(faq["@type"]).toBe("FAQPage");
  expect(faq.mainEntity).toHaveLength(5);
  for (const question of faq.mainEntity) {
    expect(html).toContain(`<summary><h3>${question.name}</h3></summary>`);
    expect(html).toContain(question.acceptedAnswer.text);
  }
  expect(faq.mainEntity.map(item => item.name)).toEqual([
    "Is WishSpark free to use?",
    "Do I need to create an account?",
    "How many doors does a WishSpark calendar have?",
    "Can friends send wishes without creating an account?",
    "When can I reveal the wishes?",
  ]);
});

test("Worker returns noindex for an existing calendar and HTTP 404 for missing routes and assets", async ({ page, request }) => {
  await page.goto("/");
  const created = await page.evaluate(async () => {
    const response = await fetch("/api/calendars", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ownerName: "SEO QA", title: "Route status verification", themeId: "midnight-gold-fireworks", timezone: "UTC", startDate: new Date().toISOString().slice(0, 10), turnstileToken: "local-development-only" }),
    });
    return { status: response.status, body: await response.json() as { data?: { calendar?: { publicId?: string } } } };
  });
  expect(created.status).toBe(201);
  const publicId = created.body.data?.calendar?.publicId;
  expect(publicId).toMatch(/^[a-f0-9]{32}$/);

  for (const route of [`/party/${publicId}`, `/owner/${publicId}`]) {
    const response = await request.get(route);
    expect(response.status(), route).toBe(200);
    expect(response.headers()["x-robots-tag"], route).toContain("noindex");
    expect(response.headers()["cache-control"], route).toBe("private, no-store");
  }
  for (const route of ["/not-a-real-route", "/party/not-a-valid-id", `/party/${"f".repeat(32)}`, "/missing-image.png"]) {
    const response = await request.get(route);
    expect(response.status(), route).toBe(404);
    expect(response.headers()["x-robots-tag"], route).toContain("noindex");
  }
  for (const icon of ["/favicon.svg", "/favicon-48.png", "/apple-touch-icon.png"]) {
    const response = await request.get(icon);
    expect(response.status(), icon).toBe(200);
    expect(response.headers()["content-type"]).not.toContain("text/html");
  }
});

test("prerendered homepage works without JavaScript and keeps FAQ details accessible", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "A Free Online New Year Wishes Calendar", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "How Does WishSpark Work?" })).toBeVisible();
  const faq = page.locator("#faq details").first().locator("summary");
  await expect(page.locator("#faq details").first()).not.toHaveAttribute("open", "");
  await faq.focus();
  await page.keyboard.press("Space");
  await expect(page.getByText("The current product has no paid plan or checkout.")).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);
  await context.close();
});

test("homepage core-section anchors stay visible and follow the current section", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Homepage sections" });
  const themesLink = nav.getByRole("link", { name: "Themes" });
  await expect(nav.getByRole("link")).toHaveCount(6);
  expect(await nav.evaluate(element => getComputedStyle(element).position)).toBe("sticky");
  await themesLink.click();
  await expect(page).toHaveURL(/#themes$/);
  await expect(themesLink).toHaveAttribute("aria-current", "location");
  await expect(nav).toBeInViewport();
  await page.screenshot({ path: "e2e/artifacts/seo-homepage/homepage-anchor-desktop.png", animations: "disabled" });

  await page.setViewportSize({ width: 390, height: 844 });
  const faqLink = nav.getByRole("link", { name: "FAQ" });
  const mobileAnchorHeights = await nav.getByRole("link").evaluateAll(links => links.map(link => link.getBoundingClientRect().height));
  expect(mobileAnchorHeights.every(height => height >= 44)).toBe(true);
  await faqLink.click();
  await expect(page).toHaveURL(/#faq$/);
  await expect(faqLink).toHaveAttribute("aria-current", "location");
  await expect(nav).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: "e2e/artifacts/seo-homepage/homepage-anchor-mobile.png", animations: "disabled" });
  const communityLink = nav.getByRole("link", { name: "Questions & Ideas" });
  await communityLink.click();
  await expect(page).toHaveURL(/#questions-ideas$/);
  await expect(communityLink).toHaveAttribute("aria-current", "location");
});

test("homepage hydrates without errors and stays responsive from small phone to desktop", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => {
    if (message.type() === "error" && /hydration|server HTML/i.test(message.text())) errors.push(message.text());
  });
  await page.goto("/");
  await expect(page.getByLabel("Your Name")).toBeVisible();
  await page.getByLabel("Your Name").fill("WishSpark QA");
  await expect(page.getByLabel("Your Name")).toHaveValue("WishSpark QA");
  await page.getByLabel("Your Name").clear();
  await page.getByLabel("Your Name").blur();
  await page.locator("#questions-ideas").scrollIntoViewIfNeeded();
  await expect(page.locator("#questions-ideas")).not.toContainText("Loading comments...");
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);

  await mkdir("e2e/artifacts/seo-homepage", { recursive: true });
  for (const viewport of [
    { width: 1440, height: 900, filename: "homepage-1440.png" },
    { width: 1024, height: 768, filename: "homepage-1024.png" },
    { width: 768, height: 1024, filename: "homepage-768.png" },
    { width: 390, height: 844, filename: "homepage-390.png" },
    { width: 320, height: 700, filename: "homepage-320.png" },
  ]) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow, `horizontal overflow at ${viewport.width}px`).toBe(false);
    if (viewport.width === 320 || viewport.width === 390) {
      const columns = await page.locator(".homepage-themes").evaluate(element => getComputedStyle(element).gridTemplateColumns.split(" ").length);
      expect(columns, `theme cards should remain readable at ${viewport.width}px`).toBe(viewport.width === 320 ? 1 : 2);
    }
    await page.screenshot({ path: `e2e/artifacts/seo-homepage/${viewport.filename}`, fullPage: true, animations: "disabled" });
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.screenshot({ path: "e2e/artifacts/seo-homepage/homepage-full-page.png", fullPage: true, animations: "disabled" });
  const themeSection = page.locator("#themes");
  await themeSection.screenshot({ path: "e2e/artifacts/seo-homepage/theme-section.png", animations: "disabled" });
  const faqSection = page.locator("#faq");
  await faqSection.locator("details").first().locator("summary").click();
  await expect(faqSection.locator("details").first()).toHaveAttribute("open", "");
  await faqSection.screenshot({ path: "e2e/artifacts/seo-homepage/faq-expanded.png", animations: "disabled" });

  await page.getByRole("link", { name: "How it works", exact: true }).first().click();
  await expect(page).toHaveURL(/#how-it-works$/);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const reducedMotionDuration = await page.locator(".homepage-step__art").first().evaluate(element => getComputedStyle(element).transitionDuration);
  expect(Number.parseFloat(reducedMotionDuration)).toBeLessThanOrEqual(0.001);
  await page.getByRole("link", { name: "Create Your Free Calendar" }).click();
  await expect(page).toHaveURL(/#create-form-title$/);
  await expect(page.locator("#create-form-title")).toBeVisible();
  expect(errors).toEqual([]);
});
