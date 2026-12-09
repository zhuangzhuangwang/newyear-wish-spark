import { describe, expect, it } from "vitest";
import { resolveDoorState } from "../app/components/calendar/DoorState";
import { guestQuotaLabel } from "../app/lib/calendar";

describe("friend calendar UI rules", () => {
  it("maps content and reveal status to the shared door states", () => {
    expect(resolveDoorState("empty", "locked", false)).toBe("empty");
    expect(resolveDoorState("filled", "locked", false)).toBe("locked");
    expect(resolveDoorState("filled", "locked", true)).toBe("ready");
    expect(resolveDoorState("filled", "opened", false)).toBe("revealed");
  });

  it("labels the server-provided browser guest quota", () => {
    expect(guestQuotaLabel(3)).toBe("3 wishes left");
    expect(guestQuotaLabel(2)).toBe("2 wishes left");
    expect(guestQuotaLabel(1)).toBe("1 wish left");
    expect(guestQuotaLabel(0)).toBe("No wishes left");
    expect(guestQuotaLabel(null)).toBe("Checking wishes left…");
  });
});
