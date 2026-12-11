import { expect, test, type Page } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import path from "node:path";

const themes = [
  { id: "house", label: "Cozy House", frame: "css" },
  { id: "graduation", label: "Graduation", frame: "css" },
  { id: "midnight-gold-fireworks", label: "Midnight Gold Fireworks", frame: "/assets/themes/midnight-gold-fireworks/ornament-01.webp" },
  { id: "snow-crystal-wishes", label: "Snow Crystal Wishes", frame: "/assets/themes/snow-crystal-wishes/ornament-02.webp" },
  { id: "red-envelope-festival", label: "Red Envelope Festival", frame: "/assets/themes/red-envelope-festival/ornament-01.webp" },
  { id: "wish-lantern-garden", label: "Wish Lantern Garden", frame: "/assets/themes/wish-lantern-garden/ornament-01.webp" },
  { id: "golden-celebration", label: "Golden Celebration", frame: "/assets/themes/golden-celebration/ornament-01.webp" },
  { id: "cozy-cabin-winter", label: "Cozy Cabin Winter", frame: "/assets/themes/cozy-cabin-winter/ornament-01.webp" },
];

const viewports = [1440, 1024, 768, 390, 320] as const;
const artifactDir = path.join(process.cwd(), "e2e/artifacts/phase-2-4");

async function assertFrameGeometry(page: Page, width: number) {
  const frame = page.getByTestId("theme-frame");
  const content = page.getByTestId("frame-content-area");
  const grid = page.getByTestId("frame-door-grid");
  const frameArtwork = page.locator(".theme-calendar-frame__decoration img");
  if (await frameArtwork.count()) {
    await expect.poll(() => frameArtwork.evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  }
  await expect(page.getByTestId("theme-frame-door")).toHaveCount(12);

  const metrics = await page.evaluate(() => {
    const stage = document.querySelector<HTMLElement>("[data-testid='theme-frame-stage']");
    const frame = document.querySelector<HTMLElement>("[data-testid='theme-frame']");
    const content = document.querySelector<HTMLElement>("[data-testid='frame-content-area']");
    const grid = document.querySelector<HTMLElement>("[data-testid='frame-door-grid']");
    const doors = [...document.querySelectorAll<HTMLElement>("[data-testid='theme-frame-door']")];
    const title = document.querySelector<HTMLElement>(".calendar-live-preview__meta h2");
    const meta = document.querySelector<HTMLElement>(".calendar-live-preview__meta p");
    const frameImage = document.querySelector<HTMLImageElement>(".theme-calendar-frame__decoration img");
    if (!stage || !frame || !content || !grid) return null;
    const rect = (element: HTMLElement) => {
      const { x, y, width: w, height: h } = element.getBoundingClientRect();
      return { x, y, width: w, height: h, right: x + w, bottom: y + h };
    };
    return {
      stage: rect(stage), content: rect(content), grid: rect(grid), doors: doors.map(rect),
      safeArea: (frame.dataset.safeArea ?? "").split(",").map(Number),
      faces: [...document.querySelectorAll<HTMLElement>("[data-testid='theme-frame-door-face']")].map(rect),
      art: [...document.querySelectorAll<HTMLImageElement>(".theme-calendar-frame__door-image")].map(image => ({
        image: rect(image), face: rect(image.closest<HTMLElement>("[data-testid='theme-frame-door-face']")!),
        visibleBounds: JSON.parse(image.dataset.visibleBounds ?? '{"x":0,"y":0,"width":1,"height":1}') as { x: number; y: number; width: number; height: number },
      })),
      visibleDoorNumberCount: document.querySelectorAll("[data-testid='theme-frame-door'] .door-number, [data-testid='theme-frame-door'] .door-number__value").length,
      perDoorDateLabels: [...document.querySelectorAll<HTMLElement>("[data-testid='theme-frame-door'] time, [data-testid='theme-frame-door'] .theme-calendar-frame__date")].length,
      columns: getComputedStyle(grid).gridTemplateColumns.split(" ").length,
      rows: getComputedStyle(grid).gridTemplateRows.split(" ").length,
      title: title ? rect(title) : null,
      meta: meta ? rect(meta) : null,
      titleFits: title ? title.scrollWidth <= title.clientWidth + 1 : false,
      metaFits: meta ? meta.scrollWidth <= meta.clientWidth + 1 : false,
      frameImageRatio: frameImage?.naturalWidth && frameImage.naturalHeight ? frameImage.naturalWidth / frameImage.naturalHeight : null,
      documentWidth: document.documentElement.scrollWidth,
      bodyWidth: document.body.scrollWidth,
    };
  });

  expect(metrics, "frame geometry is measurable").not.toBeNull();
  if (!metrics) return;
  expect(metrics.documentWidth, `document overflow at ${width}px`).toBeLessThanOrEqual(width);
  expect(metrics.bodyWidth, `body overflow at ${width}px`).toBeLessThanOrEqual(width);
  expect(metrics.columns).toBe(width <= 700 ? 3 : 4);
  expect(metrics.rows).toBe(width <= 700 ? 4 : 3);
  expect(metrics.visibleDoorNumberCount).toBe(0);
  expect(metrics.perDoorDateLabels).toBe(0);
  expect(metrics.content.x).toBeGreaterThanOrEqual(metrics.stage.x - 0.5);
  expect(metrics.content.y).toBeGreaterThanOrEqual(metrics.stage.y - 0.5);
  expect(metrics.content.right).toBeLessThanOrEqual(metrics.stage.right + 0.5);
  expect(metrics.content.bottom).toBeLessThanOrEqual(metrics.stage.bottom + 0.5);
  expect(metrics.safeArea).toHaveLength(4);
  if (width > 700) {
    const [safeX, safeY, safeWidth, safeHeight] = metrics.safeArea;
    expect(metrics.grid.x).toBeGreaterThanOrEqual(metrics.stage.x + metrics.stage.width * (safeX + 0.007) - 0.5);
    expect(metrics.grid.y).toBeGreaterThanOrEqual(metrics.stage.y + metrics.stage.height * (safeY + 0.007) - 0.5);
    expect(metrics.grid.right).toBeLessThanOrEqual(metrics.stage.x + metrics.stage.width * (safeX + safeWidth - 0.007) + 0.5);
    expect(metrics.grid.bottom).toBeLessThanOrEqual(metrics.stage.y + metrics.stage.height * (safeY + safeHeight - 0.007) + 0.5);
  } else {
    // Mobile uses a portrait CSS cabinet with ornaments in place of the landscape art frame.
    expect(metrics.grid.x).toBeGreaterThanOrEqual(metrics.stage.x + metrics.stage.width * 0.07 - 0.5);
    expect(metrics.grid.y).toBeGreaterThanOrEqual(metrics.stage.y + metrics.stage.height * 0.08 - 0.5);
    expect(metrics.grid.right).toBeLessThanOrEqual(metrics.stage.right - metrics.stage.width * 0.07 + 0.5);
    expect(metrics.grid.bottom).toBeLessThanOrEqual(metrics.stage.bottom - metrics.stage.height * 0.1 + 0.5);
  }
  expect(metrics.title).not.toBeNull();
  expect(metrics.meta).not.toBeNull();
  expect(metrics.titleFits).toBe(true);
  expect(metrics.metaFits).toBe(true);
  if (metrics.title && metrics.meta) {
    expect(metrics.title.y).toBeLessThan(metrics.stage.y);
    expect(metrics.meta.bottom).toBeLessThanOrEqual(metrics.stage.y + 1);
  }
  const frameSource = await frame.getAttribute("data-frame-asset");
  if (frameSource !== "css" && width > 700) {
    expect(metrics.frameImageRatio).not.toBeNull();
    expect(Math.abs(metrics.frameImageRatio! - metrics.stage.width / metrics.stage.height)).toBeLessThan(0.015);
  }
  for (const door of metrics.doors) {
    expect(door.x).toBeGreaterThanOrEqual(metrics.content.x - 0.5);
    expect(door.y).toBeGreaterThanOrEqual(metrics.content.y - 0.5);
    expect(door.right).toBeLessThanOrEqual(metrics.content.right + 0.5);
    expect(door.bottom).toBeLessThanOrEqual(metrics.content.bottom + 0.5);
  }
  for (const { image, face, visibleBounds } of metrics.art) {
    const visibleLeft = image.x + image.width * visibleBounds.x;
    const visibleTop = image.y + image.height * visibleBounds.y;
    const visibleRight = visibleLeft + image.width * visibleBounds.width;
    const visibleBottom = visibleTop + image.height * visibleBounds.height;
    expect(Math.abs(visibleLeft - face.x), "visible artwork starts at the door face edge").toBeLessThanOrEqual(1.5);
    expect(Math.abs(visibleTop - face.y), "visible artwork starts at the door face edge").toBeLessThanOrEqual(1.5);
    expect(Math.abs(visibleRight - face.right), "visible artwork fills the door face width").toBeLessThanOrEqual(1.5);
    expect(Math.abs(visibleBottom - face.bottom), "visible artwork fills the door face height").toBeLessThanOrEqual(1.5);
  }
  for (let i = 0; i < metrics.doors.length; i++) {
    for (let j = i + 1; j < metrics.doors.length; j++) {
      const a = metrics.doors[i];
      const b = metrics.doors[j];
      const overlap = Math.min(a.right, b.right) - Math.max(a.x, b.x) > 0.5 && Math.min(a.bottom, b.bottom) - Math.max(a.y, b.y) > 0.5;
      expect(overlap, `doors ${i + 1} and ${j + 1} overlap`).toBe(false);
    }
  }
  await expect(frame).toHaveAttribute("data-theme-id");
  await expect(content).toBeVisible();
  await expect(grid).toBeVisible();
}

async function selectTheme(page: Page, label: string) {
  await page.getByRole("radio", { name: new RegExp(label, "i") }).check();
}

test("all eight theme frames fit their live 12-door calendar at desktop and mobile sizes", async ({ page }) => {
  await mkdir(artifactDir, { recursive: true });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Create a Free New Year Wishes Calendar with Friends" })).toBeVisible();

  const contentAreas = new Set<string>();
  for (const theme of themes) {
    await selectTheme(page, theme.label);
    const frame = page.getByTestId("theme-frame");
    await expect(frame).toHaveAttribute("data-theme-id", theme.id);
    await expect(frame).toHaveAttribute("data-frame-asset", theme.frame);
    contentAreas.add((await frame.getAttribute("data-content-area")) ?? "");
    await assertFrameGeometry(page, 1440);
    await page.screenshot({ path: path.join(artifactDir, `universal-${theme.id}-1440.png`), fullPage: true });

    for (const width of viewports.slice(1)) {
      await page.setViewportSize({ width, height: width <= 390 ? 844 : width === 768 ? 1024 : 900 });
      await assertFrameGeometry(page, width);
      if (width === 390) await page.screenshot({ path: path.join(artifactDir, `universal-${theme.id}-390.png`), fullPage: true });
    }
    await page.setViewportSize({ width: 1440, height: 900 });
  }
  expect(contentAreas.size).toBe(themes.length);
});

test("frame debug boundaries appear only in Vite development mode", async ({ page }) => {
  await page.goto("/?frameDebug=1");
  await expect(page.getByTestId("theme-frame-stage")).not.toHaveAttribute("data-frame-debug", "true");
});
