import { expect, test } from "@playwright/test";
import { mkdir } from "node:fs/promises";

test("homepage response contains the real, visible product content and matching structured data", async ({ request }) => {
  const response = await request.get("/");
  expect(response.status()).toBe(200);
  const html = await response.text();
  expect(html).toContain('data-prerendered="true"');
  expect(html).toContain("Create a Free New Year Wishes Calendar with Friends");
  expect(html).toContain("What Is a New Year Wishes Calendar?");
  expect(html).toContain("How Does WishSpark Work?");
  expect(html).toContain("Choose Your New Year Calendar Theme");
  expect(html).toContain("New Year Wishes and Ideas to Share");
  expect(html).toContain("Frequently Asked Questions");
  expect(html).toContain("Questions &amp; Ideas");
  expect(html).toContain('href="#create-form-title"');
  expect((html.match(/<h1\b/g) ?? []).length).toBe(1);

  const faqJson = html.match(/<script type="application\/ld\+json" id="homepage-faq-jsonld">([\s\S]*?)<\/script>/)?.[1];
  expect(faqJson).toBeTruthy();
  const faq = JSON.parse(faqJson!) as { "@type": string; mainEntity: Array<{ name: string }> };
  expect(faq["@type"]).toBe("FAQPage");
  expect(faq.mainEntity).toHaveLength(10);
  for (const question of faq.mainEntity) {
    expect(html).toContain(`<summary><h3>${question.name}</h3></summary>`);
    expect(html).toContain(question.acceptedAnswer.text);
  }
  expect(faq.mainEntity.map(item => item.name)).toEqual([
    "Is WishSpark free?",
    "Do I need to create an account?",
    "How many doors does a New Year calendar have?",
    "How can I invite friends?",
    "Can friends leave secret wishes?",
    "How many wishes can each visitor submit?",
    "When can I reveal the wishes?",
    "Can I create a calendar for my family?",
    "Does WishSpark work on mobile devices?",
    "Are my private wishes publicly visible?",
  ]);
});

test("prerendered homepage works without JavaScript and keeps FAQ details accessible", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Create a Free New Year Wishes Calendar with Friends" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "How Does WishSpark Work?" })).toBeVisible();
  const faq = page.locator("#faq details").first().locator("summary");
  await expect(page.locator("#faq details").first()).not.toHaveAttribute("open", "");
  await faq.focus();
  await page.keyboard.press("Space");
  await expect(page.getByText("There is no paid plan or checkout in the current product.")).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);
  await context.close();
});

test("homepage core-section anchors stay visible and follow the current section", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Homepage sections" });
  const themesLink = nav.getByRole("link", { name: "Themes" });
  await expect(nav.getByRole("link")).toHaveCount(8);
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
