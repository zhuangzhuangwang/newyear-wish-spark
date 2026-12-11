import { afterEach, describe, expect, it } from "vitest";
import { CALENDAR_THEMES, isCalendarThemeId } from "../app/config/calendar-themes";
import { automaticStartDate, formatCalendarPreviewDate, getCalendarPreviewDates, isValidIanaTimeZone, todayInTimeZone } from "../app/lib/calendar-preview";

const originalTimezone = process.env.TZ;
afterEach(() => {
  if (originalTimezone === undefined) delete process.env.TZ;
  else process.env.TZ = originalTimezone;
});

describe("calendar live preview dates", () => {
  it("creates twelve consecutive date-only values across a year boundary", () => {
    expect(getCalendarPreviewDates("2026-12-31")).toEqual([
      "2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03", "2027-01-04", "2027-01-05",
      "2027-01-06", "2027-01-07", "2027-01-08", "2027-01-09", "2027-01-10", "2027-01-11",
    ]);
  });

  it("keeps date labels identical under UTC-8, UTC, and UTC+8 host zones", () => {
    const expected = ["Dec 31", "Jan 1", "Jan 2", "Jan 3", "Jan 4", "Jan 5", "Jan 6", "Jan 7", "Jan 8", "Jan 9", "Jan 10", "Jan 11"];
    for (const timezone of ["America/Los_Angeles", "UTC", "Asia/Shanghai"]) {
      process.env.TZ = timezone;
      const dates = getCalendarPreviewDates("2026-12-31");
      expect(dates.map(date => formatCalendarPreviewDate(date))).toEqual(expected);
    }
  });

  it("handles leap days and rejects malformed date-only input", () => {
    expect(getCalendarPreviewDates("2028-02-28").slice(0, 4)).toEqual(["2028-02-28", "2028-02-29", "2028-03-01", "2028-03-02"]);
    expect(getCalendarPreviewDates("2027-02-30")).toEqual([]);
    expect(formatCalendarPreviewDate("2027-02-30")).toBe("");
  });
});

describe("calendar themes and time zones", () => {
  it("exposes exactly house, graduation, and the six supplied themes", () => {
    expect(CALENDAR_THEMES.map(theme => theme.id)).toEqual(["house", "graduation", "midnight-gold-fireworks", "snow-crystal-wishes", "red-envelope-festival", "wish-lantern-garden", "golden-celebration", "cozy-cabin-winter"]);
    expect(isCalendarThemeId("house")).toBe(true);
    expect(isCalendarThemeId("ny")).toBe(false);
    expect(isCalendarThemeId("valentine")).toBe(false);
    expect(isCalendarThemeId("winter-market")).toBe(false);
  });

  it("validates IANA zones instead of accepting arbitrary strings", () => {
    expect(isValidIanaTimeZone("UTC")).toBe(true);
    expect(isValidIanaTimeZone("America/Los_Angeles")).toBe(true);
    expect(isValidIanaTimeZone("Asia/Shanghai")).toBe(true);
    expect(isValidIanaTimeZone("Mars/Olympus")).toBe(false);
    expect(isValidIanaTimeZone("")).toBe(false);
  });

  it("calculates the default date in the selected time zone at UTC date boundaries", () => {
    const instant = new Date("2026-12-10T02:00:00.000Z");
    expect(todayInTimeZone("America/Los_Angeles", instant)).toBe("2026-12-09");
    expect(todayInTimeZone("UTC", instant)).toBe("2026-12-10");
    expect(todayInTimeZone("Asia/Shanghai", instant)).toBe("2026-12-10");
  });

  it("does not move an automatic date backwards when the selected zone is behind", () => {
    const instant = new Date("2026-12-10T02:00:00.000Z");
    expect(automaticStartDate("America/Los_Angeles", "2026-12-10", instant)).toBe("2026-12-10");
    expect(automaticStartDate("America/Los_Angeles", undefined, instant)).toBe("2026-12-09");
    expect(automaticStartDate("Invalid/Zone", "2026-12-10", instant)).toBe("2026-12-10");
  });

  it("keeps each reveal date continuous over daylight-saving transitions", () => {
    expect(getCalendarPreviewDates("2027-03-12")).toEqual([
      "2027-03-12", "2027-03-13", "2027-03-14", "2027-03-15", "2027-03-16", "2027-03-17",
      "2027-03-18", "2027-03-19", "2027-03-20", "2027-03-21", "2027-03-22", "2027-03-23",
    ]);
  });
});
