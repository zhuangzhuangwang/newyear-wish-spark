import { describe, expect, it } from "vitest";
import { revealDurations, revealReducer, type RevealPhase } from "../app/lib/reveal-state";

describe("magical reveal state machine", () => {
  it("waits for a successful server request before starting the animation", () => {
    expect(revealReducer("idle", { type: "request" })).toBe("requesting");
    expect(revealReducer("requesting", { type: "success" })).toBe("door-shaking");
    expect(revealReducer("requesting", { type: "failure" })).toBe("error");
    expect(revealReducer("error", { type: "advance" })).toBe("error");
    expect(revealReducer("error", { type: "request" })).toBe("requesting");
  });

  it("runs the visual stages in order for approximately 1.8 seconds", () => {
    const phases: RevealPhase[] = ["door-shaking", "door-opening", "golden-glow", "envelope-exiting", "wax-seal-opening", "card-unfolding", "sender-revealing", "message-revealing", "completed"];
    let phase: RevealPhase = "door-shaking" as RevealPhase;
    const visited: RevealPhase[] = [phase];
    while (phase !== "completed") {
      phase = revealReducer(phase, { type: "advance" });
      visited.push(phase);
    }
    expect(visited).toEqual(phases);
    expect(Object.values(revealDurations).reduce((total, duration) => total + (duration ?? 0), 0)).toBe(1800);
  });

  it("lets skip finish any in-progress animation once and leaves terminal states stable", () => {
    const active: RevealPhase[] = ["door-shaking", "door-opening", "golden-glow", "envelope-exiting", "wax-seal-opening", "card-unfolding", "sender-revealing", "message-revealing"];
    for (const phase of active) expect(revealReducer(phase, { type: "skip" })).toBe("skipped");
    expect(revealReducer("skipped", { type: "advance" })).toBe("skipped");
    expect(revealReducer("completed", { type: "skip" })).toBe("completed");
  });

  it("ignores invalid duplicate transitions", () => {
    expect(revealReducer("door-opening", { type: "success" })).toBe("door-opening");
    expect(revealReducer("completed", { type: "advance" })).toBe("completed");
  });
});
