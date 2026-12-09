import type { ContentStatus, RevealStatus } from "../../types/calendar";

export type DoorVisualState = "empty" | "locked" | "ready" | "revealed";

export function resolveDoorState(contentStatus: ContentStatus, revealStatus: RevealStatus, canReveal: boolean): DoorVisualState {
  if (revealStatus === "opened") return "revealed";
  if (contentStatus === "empty") return "empty";
  return canReveal ? "ready" : "locked";
}

const labels: Record<DoorVisualState, { icon: string; title: string; detail: string }> = {
  empty: { icon: "✧", title: "Waiting for a wish", detail: "Invite a friend to fill this door" },
  locked: { icon: "⌑", title: "Wish is sealed", detail: "It will open on its reveal date" },
  ready: { icon: "✦", title: "Ready to reveal", detail: "The reveal date has arrived" },
  revealed: { icon: "✧", title: "Revealed", detail: "This wish is ready to read again" },
};

export function DoorState({ state }: { state: DoorVisualState }) {
  const item = labels[state];
  return <span className={`door-state door-state--${state}`}><span className="door-state__icon" aria-hidden="true">{item.icon}</span><span>{item.title}</span></span>;
}

export function DoorStateDetail({ state, revealDate, sender, mode = "owner" }: { state: DoorVisualState; revealDate: string; sender: string | null; mode?: "owner" | "friend" }) {
  if (state === "empty") return <span className="door-detail">{mode === "friend" ? "Leave a little note for the owner" : labels.empty.detail}</span>;
  if (state === "locked") return <span className="door-detail">{mode === "owner" && sender ? `From ${sender} · ` : "A friend left a wish · "}{revealDate}</span>;
  if (state === "ready") return <span className="door-detail">{mode === "owner" && sender ? `From ${sender} · ` : "A friend left a wish · "}{revealDate}</span>;
  return <span className="door-detail">{mode === "friend" ? "This surprise has been opened" : `Opened ${revealDate}`}</span>;
}
