export type RevealPhase =
  | "idle"
  | "requesting"
  | "door-shaking"
  | "door-opening"
  | "golden-glow"
  | "envelope-exiting"
  | "wax-seal-opening"
  | "card-unfolding"
  | "sender-revealing"
  | "message-revealing"
  | "completed"
  | "skipped"
  | "error";

export type RevealEvent = { type: "request" } | { type: "success" } | { type: "failure" } | { type: "advance" } | { type: "skip" } | { type: "reset" };

export const revealDurations: Partial<Record<RevealPhase, number>> = {
  "door-shaking": 180,
  "door-opening": 420,
  "golden-glow": 200,
  "envelope-exiting": 300,
  "wax-seal-opening": 200,
  "card-unfolding": 250,
  "sender-revealing": 100,
  "message-revealing": 150,
};

const animationOrder: RevealPhase[] = [
  "door-shaking",
  "door-opening",
  "golden-glow",
  "envelope-exiting",
  "wax-seal-opening",
  "card-unfolding",
  "sender-revealing",
  "message-revealing",
  "completed",
];

export function revealReducer(phase: RevealPhase, event: RevealEvent): RevealPhase {
  if (event.type === "reset") return "idle";
  if (event.type === "request") return phase === "idle" || phase === "error" ? "requesting" : phase;
  if (event.type === "success") return phase === "requesting" ? "door-shaking" : phase;
  if (event.type === "failure") return phase === "requesting" ? "error" : phase;
  if (event.type === "skip") return animationOrder.includes(phase) && phase !== "completed" ? "skipped" : phase;
  if (event.type === "advance") {
    if (phase === "skipped" || phase === "error" || phase === "idle" || phase === "requesting") return phase;
    return animationOrder[Math.min(animationOrder.indexOf(phase) + 1, animationOrder.length - 1)] ?? phase;
  }
  return phase;
}
