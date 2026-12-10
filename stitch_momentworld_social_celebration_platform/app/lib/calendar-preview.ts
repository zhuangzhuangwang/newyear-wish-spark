const datePattern = /^(\d{4})-(\d{2})-(\d{2})$/;

function parseDateOnly(value: string): [number, number, number] | null {
  const match = datePattern.exec(value);
  if (!match) return null;
  const [, yearText, monthText, dayText] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const probe = new Date(0);
  probe.setUTCHours(0, 0, 0, 0);
  probe.setUTCFullYear(year, month - 1, day);
  if (probe.getUTCFullYear() !== year || probe.getUTCMonth() !== month - 1 || probe.getUTCDate() !== day) return null;
  return [year, month, day];
}

function toDateOnly(year: number, month: number, day: number): string {
  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, month - 1, day);
  return `${String(date.getUTCFullYear()).padStart(4, "0")}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
}

/** Adds whole calendar days using UTC fields only; the visitor's local offset cannot shift a date. */
export function getCalendarPreviewDates(startDate: string, count = 12): string[] {
  const parts = parseDateOnly(startDate);
  if (!parts || !Number.isInteger(count) || count < 1 || count > 366) return [];
  const [year, month, day] = parts;
  return Array.from({ length: count }, (_, index) => toDateOnly(year, month, day + index));
}

/** Formats a date-only value at UTC midnight so it remains the same label in every browser zone. */
export function formatCalendarPreviewDate(value: string, locale = "en-US"): string {
  const parts = parseDateOnly(value);
  if (!parts) return "";
  const [year, month, day] = parts;
  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, month - 1, day);
  return new Intl.DateTimeFormat(locale, { timeZone: "UTC", month: "short", day: "numeric" }).format(date);
}

export function isValidIanaTimeZone(value: string): boolean {
  if (!value.trim()) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value }).format(new Date(0));
    return true;
  } catch {
    return false;
  }
}

/** Returns today's ISO calendar date in the requested time zone. */
export function todayInTimeZone(timeZone: string, now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
  return `${parts.find(part => part.type === "year")?.value}-${parts.find(part => part.type === "month")?.value}-${parts.find(part => part.type === "day")?.value}`;
}

/** Returns a timezone-local default date without moving an automatic date backwards. */
export function automaticStartDate(timeZone: string, previousDate?: string, now = new Date()): string {
  if (!isValidIanaTimeZone(timeZone)) return previousDate ?? "";
  const localToday = todayInTimeZone(timeZone, now);
  return previousDate && parseDateOnly(previousDate) && previousDate > localToday ? previousDate : localToday;
}
