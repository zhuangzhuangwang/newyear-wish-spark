import { expect, test, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdir } from "node:fs/promises";

const artifactDir = "e2e/artifacts/phase-3-2";
const section = (page: Page) => page.locator("#questions-ideas");

test.beforeAll(async () => {
  await mkdir(artifactDir, { recursive: true });
  // Community tests need a deterministic dataset. This explicitly targets Wrangler's local E2E D1 only.
  execFileSync("npx", ["wrangler", "d1", "execute", "momentworld-e2e", "--local", "--config", "e2e/wrangler.toml", "--command", "DELETE FROM community_comment_reports; DELETE FROM community_comments; DELETE FROM community_rate_limits;"], { stdio: "ignore" });
});

test("homepage includes the real community section and shows the empty state", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 2, name: "Questions & Ideas" })).toBeVisible();
  await expect(page.getByText("Have a question or an idea to make WishSpark even more magical? We'd love to hear it.")).toBeVisible();
  await expect(section(page).getByRole("heading", { name: "Join the Conversation" })).toBeVisible();
  await expect(section(page).getByRole("heading", { name: "Community Discussion" })).toBeVisible();
  await section(page).scrollIntoViewIfNeeded();
  await expect(section(page).getByText("No conversations yet. Be the first to share a question or idea!")).toBeVisible();
  await expect(section(page).getByLabel("Name (optional)")).toBeVisible();
  await page.setViewportSize({ width: 1440, height: 1000 });
  await section(page).scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${artifactDir}/questions-ideas-empty-desktop.png`, fullPage: true, animations: "disabled" });
});

test("a visitor posts an anonymous question and it persists after refresh", async ({ page }) => {
  await page.goto("/");
  const community = section(page);
  await community.getByLabel("Comment", { exact: true }).fill("What new themes would you like to see next year?");
  await community.getByRole("button", { name: "Post Comment" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Your comment has been posted!" })).toBeVisible();
  const card = community.locator(".community-comment").filter({ hasText: "What new themes would you like to see next year?" });
  await expect(card).toContainText("Anonymous");
  await expect(card.locator("time")).toHaveText(/\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/);
  await page.screenshot({ path: `${artifactDir}/questions-ideas-comments-desktop.png`, fullPage: true, animations: "disabled" });
  await page.reload();
  await expect(community.getByText("What new themes would you like to see next year?")).toBeVisible();
});

test("a visitor can cancel a reply, then reply to a visible root comment", async ({ page }) => {
  await page.goto("/");
  const community = section(page);
  await community.scrollIntoViewIfNeeded();
  const root = community.locator(".community-comment").filter({ hasText: "What new themes would you like to see next year?" });
  await root.getByRole("button", { name: "Reply" }).click();
  await expect(root.locator(".community-reply-form")).toBeVisible();
  await page.screenshot({ path: `${artifactDir}/questions-ideas-reply-open-desktop.png`, fullPage: true, animations: "disabled" });
  await root.locator(".community-reply-form").getByRole("button", { name: "Cancel" }).click();
  await expect(root.locator(".community-reply-form")).toHaveCount(0);
  await root.getByRole("button", { name: "Reply" }).click();
  const replyForm = root.locator(".community-reply-form");
  await replyForm.getByLabel("Comment", { exact: true }).fill("A seasonal lantern theme would be lovely.");
  await replyForm.getByRole("button", { name: "Post Reply" }).click();
  await expect(root.getByText("A seasonal lantern theme would be lovely.")).toBeVisible();
  await expect(root.getByText("1 reply")).toBeVisible();
});

test("a visitor can report a comment and gets a private confirmation", async ({ page }) => {
  await page.goto("/");
  const community = section(page);
  await community.scrollIntoViewIfNeeded();
  const root = community.locator(".community-comment").first();
  await root.locator(":scope > .community-comment__actions").getByRole("button", { name: "Report" }).click();
  const dialog = page.getByRole("dialog", { name: "Report comment" });
  await expect(dialog).toBeVisible();
  const modalLayout = await dialog.evaluate(element => {
    const box = element.getBoundingClientRect();
    const heading = element.querySelector("h2")!.getBoundingClientRect();
    return {
      portalParent: element.closest(".mw-modal-scrim")?.parentElement === document.body,
      withinViewport: box.top >= 0 && box.bottom <= window.innerHeight,
      headingVisible: heading.top >= box.top && heading.bottom <= box.bottom,
    };
  });
  expect(modalLayout).toEqual({ portalParent: true, withinViewport: true, headingVisible: true });
  await page.screenshot({ path: `${artifactDir}/questions-ideas-report-dialog.png`, animations: "disabled" });
  await dialog.getByLabel("Reason").selectOption("other");
  await dialog.getByRole("button", { name: "Send Report" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Thanks for helping keep WishSpark welcoming." })).toBeVisible();
  await expect(dialog).toHaveCount(0);
});

test("Load More fetches the next stable D1 comment page", async ({ page }) => {
  await page.goto("/");
  const origin = new URL(page.url()).origin;
  for (let index = 0; index < 11; index += 1) {
    const response = await page.request.post(`${origin}/api/community/comments`, {
      headers: { origin, "cf-connecting-ip": `2001:db8::${index + 1}` },
      data: { displayName: `Page ${index + 1}`, body: `Stable pagination item ${index + 1}` },
    });
    expect(response.status()).toBe(201);
  }
  await page.reload();
  const community = section(page);
  await community.scrollIntoViewIfNeeded();
  await expect(community.locator(".community-comment")).toHaveCount(10);
  await community.getByRole("button", { name: "Load More" }).click();
  await expect(community.locator(".community-comment")).toHaveCount(12);
  await expect(community.getByText(/Stable pagination item \d+/)).toHaveCount(11);
});

test("question and idea topics render with clear labels and readable contrast", async ({ page }) => {
  await page.goto("/");
  const community = section(page);
  const body = "Question: Can I choose a first reveal date?\nIdea: Show all 12 dates in the preview.";
  await community.getByLabel("Name (optional)").fill("WishSpark 团队");
  await community.getByLabel("Comment", { exact: true }).fill(body);
  await community.getByRole("button", { name: "Post Comment" }).click();
  const topic = community.locator(".community-comment__topic").filter({ hasText: "Can I choose a first reveal date?" });
  await expect(topic.locator("p")).toHaveCount(2);
  await expect(topic.getByText("Question", { exact: true })).toBeVisible();
  await expect(topic.getByText("Idea", { exact: true })).toBeVisible();
  const textColor = await topic.locator("p").first().evaluate(element => getComputedStyle(element).color);
  expect(textColor).toBe("rgb(51, 38, 48)");
  await community.locator(".community-comment").filter({ hasText: "Can I choose a first reveal date?" }).screenshot({ path: `${artifactDir}/questions-ideas-team-topic.png`, animations: "disabled" });
});

test("submission errors keep the draft and allow a real retry", async ({ page }) => {
  let failOnce = true;
  await page.route("**/api/community/comments", async route => {
    if (route.request().method() === "POST" && failOnce) {
      failOnce = false;
      await route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: { code: "internal_error", message: "Something went wrong. Please try again." } }) });
      return;
    }
    await route.continue();
  });
  await page.goto("/");
  const community = section(page);
  await community.scrollIntoViewIfNeeded();
  const draft = "I would love a printable sharing card.";
  const form = community.locator(".community-compose .community-form");
  const textarea = form.locator('textarea[name="body"]');
  await textarea.fill(draft);
  await form.getByRole("button", { name: "Post Comment" }).click();
  await expect(form.getByRole("alert")).toContainText("Something went wrong.");
  await expect(textarea).toHaveValue(draft);
  await form.getByRole("button", { name: "Post Comment" }).click();
  await expect(community.getByText(draft)).toBeVisible();
  await page.unrouteAll();
});

test("community forms and nested replies fit 320 to 1440 pixels", async ({ page }) => {
  await page.goto("/");
  const community = section(page);
  for (const width of [320, 375, 768, 1440]) {
    await page.setViewportSize({ width, height: width < 500 ? 850 : 1000 });
    await community.scrollIntoViewIfNeeded();
    await expect(community.getByLabel("Comment", { exact: true }).first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await community.scrollIntoViewIfNeeded();
  const root = community.locator(".community-comment").first();
  await root.getByRole("button", { name: "Reply" }).click();
  await expect(root.locator(".community-reply-form")).toBeVisible();
  await page.screenshot({ path: `${artifactDir}/questions-ideas-mobile-reply.png`, fullPage: true, animations: "disabled" });
  await page.screenshot({ path: `${artifactDir}/questions-ideas-mobile-list-form.png`, fullPage: true, animations: "disabled" });
});
