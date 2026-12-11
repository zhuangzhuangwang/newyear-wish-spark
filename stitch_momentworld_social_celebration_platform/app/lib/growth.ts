import { api } from "./api";
import type { ShareChannel } from "./share";

export type ClientGrowthEvent = "share_clicked" | "friend_create_clicked";

export function referralPublicIdFromLocation(): string | null {
  const value = new URLSearchParams(window.location.search).get("ref");
  return value && /^[a-f0-9]{32}$/.test(value) ? value : null;
}

export function shareChannelFromLocation(): ShareChannel {
  const value = new URLSearchParams(window.location.search).get("via");
  return value === "copy" || value === "whatsapp" || value === "email" || value === "native" ? value : "direct";
}

export async function recordClientGrowthEvent(publicId: string, type: ClientGrowthEvent, channel: ShareChannel = "direct"): Promise<void> {
  try {
    await api(`/api/calendars/${publicId}/events`, { method: "POST", body: JSON.stringify({ type, channel, eventId: crypto.randomUUID() }) });
  } catch {
    // Analytics must never interrupt a successful share or creation flow.
  }
}
