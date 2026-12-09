export function guestQuotaLabel(remaining: number | null): string {
  if (remaining === null) return "Checking wishes left…";
  if (remaining <= 0) return "No wishes left";
  return `${remaining} ${remaining === 1 ? "wish" : "wishes"} left`;
}
