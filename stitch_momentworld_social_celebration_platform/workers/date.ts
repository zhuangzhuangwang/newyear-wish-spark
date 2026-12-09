export function isValidTimeZone(timeZone: string): boolean {
  try { new Intl.DateTimeFormat("en-US", { timeZone }).format(0); return true; } catch { return false; }
}

export function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

export function addCalendarDays(start: string, days: number): string {
  if (!isCalendarDate(start) || !Number.isInteger(days)) throw new RangeError("Invalid calendar date");
  const date = new Date(`${start}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function todayInTimeZone(now: Date, timeZone: string): string {
  if (!isValidTimeZone(timeZone)) throw new RangeError("Invalid time zone");
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find(item => item.type === type)?.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function isRevealDateReached(now: Date, timeZone: string, revealDate: string): boolean {
  return isCalendarDate(revealDate) && todayInTimeZone(now, timeZone) >= revealDate;
}
