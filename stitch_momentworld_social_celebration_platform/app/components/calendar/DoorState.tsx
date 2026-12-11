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

function formatRevealDate(revealDate: string): string {
  const [year, month, day] = revealDate.split("-").map(Number);
  if (!year || !month || !day) return revealDate;
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(year, month - 1, day)));
}

export function DoorStateDetail({ state, sender, mode = "owner", revealDate, today }: { state: DoorVisualState; sender: string | null; mode?: "owner" | "friend"; revealDate?: string; today?: string }) {
  if (state === "empty") return <span className="door-detail">{mode === "friend" ? "Leave a little note for the owner" : labels.empty.detail}</span>;
  if (state === "locked") {
    const tomorrow = today && revealDate && new Date(`${today}T00:00:00Z`).getTime() + 86_400_000 === new Date(`${revealDate}T00:00:00Z`).getTime();
    const schedule = revealDate ? `Opens ${tomorrow ? "tomorrow · " : ""}${formatRevealDate(revealDate)}` : "Waiting for its reveal date";
    return <span className="door-detail door-detail--locked">{mode === "owner" && sender && <span>From {sender} · </span>}{schedule}</span>;
  }
  if (state === "ready") return <span className="door-detail">{mode === "owner" && sender ? `From ${sender}` : "A friend left a wish"}</span>;
  return <span className="door-detail">{mode === "friend" ? "This surprise has been opened" : "Wish opened · select to read"}</span>;
}
