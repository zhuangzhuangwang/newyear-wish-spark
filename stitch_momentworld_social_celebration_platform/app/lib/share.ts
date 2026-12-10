export const INVITE_TITLE = "You're invited to my MomentWorld calendar!";
export const INVITE_TEXT = "Come leave a little secret wish behind one of my twelve doors.";

export function createWhatsAppUrl(shareUrl: string): string {
  return `https://wa.me/?text=${encodeURIComponent(`${INVITE_TEXT} ${shareUrl}`)}`;
}

export function createEmailUrl(shareUrl: string): string {
  const body = `${INVITE_TEXT}\n\n${shareUrl}`;
  return `mailto:?subject=${encodeURIComponent(INVITE_TITLE)}&body=${encodeURIComponent(body)}`;
}

export function isShareCancellation(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}
