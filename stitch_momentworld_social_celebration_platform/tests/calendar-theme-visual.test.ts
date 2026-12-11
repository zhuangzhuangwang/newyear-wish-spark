import { describe, expect, it } from "vitest";
import { CALENDAR_THEMES } from "../app/config/calendar-themes";

describe("12-door theme visual configuration", () => {
  it("keeps all eight supported themes with independent frame and grid settings", () => {
    expect(CALENDAR_THEMES.map(theme => theme.id)).toHaveLength(8);
    expect(new Set(CALENDAR_THEMES.map(theme => JSON.stringify(theme.frame.contentArea))).size).toBe(8);
    expect(new Set(CALENDAR_THEMES.map(theme => theme.frame)).size).toBe(8);
    for (const theme of CALENDAR_THEMES) {
      const { safeArea, contentArea } = theme.frame;
      expect(contentArea.x - safeArea.x).toBeGreaterThanOrEqual(0.007);
      expect(safeArea.x + safeArea.width - contentArea.x - contentArea.width).toBeGreaterThanOrEqual(0.007);
      expect(contentArea.y - safeArea.y).toBeGreaterThanOrEqual(0.007);
      expect(safeArea.y + safeArea.height - contentArea.y - contentArea.height).toBeGreaterThanOrEqual(0.007);
      expect(theme.frame.grid.desktopColumns).toBe(4);
      expect(theme.frame.grid.mobileColumns).toBe(3);
      expect(theme.frame.grid.rowGap).toBeGreaterThan(0);
      expect(theme.frame.grid.columnGap).toBeGreaterThan(0);
      expect(theme.frame.grid.cardAspectRatio).toBeGreaterThan(0.5);
      expect(theme.frame.grid.cardAspectRatio).toBeLessThanOrEqual(1.2);
    }
  });

  it("maps transparent door margins to each supplied image's visible aspect ratio", () => {
    const dimensions: Record<string, { width: number; height: number }> = {
      house: { width: 1024, height: 1024 },
      graduation: { width: 896, height: 1200 },
      "midnight-gold-fireworks": { width: 628, height: 887 },
      "snow-crystal-wishes": { width: 692, height: 914 },
      "red-envelope-festival": { width: 616, height: 780 },
      "wish-lantern-garden": { width: 717, height: 860 },
      "golden-celebration": { width: 684, height: 755 },
      "cozy-cabin-winter": { width: 902, height: 825 },
    };
    for (const theme of CALENDAR_THEMES) {
      const image = dimensions[theme.id];
      const visible = theme.doorVisibleArea ?? { x: 0, y: 0, width: 1, height: 1 };
      const ratio = (image.width * visible.width) / (image.height * visible.height);
      expect(theme.frame.grid.cardAspectRatio).toBeCloseTo(ratio, 3);
      expect(visible.x).toBeGreaterThanOrEqual(0);
      expect(visible.y).toBeGreaterThanOrEqual(0);
      expect(visible.x + visible.width).toBeLessThanOrEqual(1.001);
      expect(visible.y + visible.height).toBeLessThanOrEqual(1.001);
    }
  });

  it("uses the refreshed state artwork for the updated themes", () => {
    const refreshedThemeIds = [
      "midnight-gold-fireworks",
      "snow-crystal-wishes",
      "red-envelope-festival",
      "wish-lantern-garden",
      "golden-celebration",
      "cozy-cabin-winter",
    ] as const;
    for (const id of refreshedThemeIds) {
      const theme = CALENDAR_THEMES.find(candidate => candidate.id === id);
      const refreshFolder = ["midnight-gold-fireworks", "snow-crystal-wishes", "red-envelope-festival"].includes(id)
        ? "/stitch-refresh-v2/"
        : "/stitch-refresh/";
      expect(theme?.doorImage).toContain(`${refreshFolder}available.webp`);
      expect(theme?.doorStates).toEqual({
        available: expect.stringContaining(`${refreshFolder}available.webp`),
        locked: expect.stringContaining(`${refreshFolder}locked.webp`),
        hover: expect.stringContaining(`${refreshFolder}hover.webp`),
        opening: expect.stringContaining(`${refreshFolder}opening.webp`),
        revealed: expect.stringContaining(`${refreshFolder}revealed.webp`),
      });
    }
  });
});
