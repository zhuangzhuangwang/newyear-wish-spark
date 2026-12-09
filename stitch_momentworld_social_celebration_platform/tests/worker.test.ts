import { describe, expect, it } from "vitest";
import { addCalendarDays, isCalendarDate, isRevealDateReached, todayInTimeZone } from "../workers/date";

describe("Worker calendar date rules", () => {
  it("validates dates and advances over month and year boundaries", () => {
    expect(isCalendarDate("2026-02-29")).toBe(false);
    expect(isCalendarDate("2028-02-29")).toBe(true);
    expect(addCalendarDays("2026-12-31", 1)).toBe("2027-01-01");
  });
  it("uses the calendar timezone through UTC and DST boundaries", () => {
    expect(todayInTimeZone(new Date("2027-01-01T07:30:00Z"), "America/Los_Angeles")).toBe("2026-12-31");
    expect(todayInTimeZone(new Date("2026-03-08T07:30:00Z"), "America/Los_Angeles")).toBe("2026-03-07");
    expect(isRevealDateReached(new Date("2026-03-08T07:30:00Z"), "America/Los_Angeles", "2026-03-08")).toBe(false);
    expect(isRevealDateReached(new Date("2026-03-08T08:30:00Z"), "America/Los_Angeles", "2026-03-08")).toBe(true);
  });
});
