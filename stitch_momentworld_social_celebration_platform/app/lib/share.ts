export const INVITE_TITLE = "You're invited to a WishSpark New Year calendar!";
export const INVITE_TEXT = "Join my free WishSpark New Year calendar. Leave a secret message behind one of 12 doors, then come back to reveal a new surprise each day. No app or sign-up required.";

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
