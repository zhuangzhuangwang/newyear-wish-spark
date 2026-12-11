import { describe, expect, it, vi } from "vitest";
import { recordGrowthEvent, resolveVerifiedReferral } from "../workers/app";

const event = {
  calendarId: "calendar-id",
  type: "share_clicked",
  actor: "owner" as const,
  channel: "copy",
  dedupeKey: "client:event-id",
};

function envWithInsertResult(changes: number) {
  const run = vi.fn().mockResolvedValue({ meta: { changes } });
  const bind = vi.fn(() => ({ run }));
  const prepare = vi.fn(() => ({ bind }));
  return { env: { DB: { prepare } }, prepare, bind, run };
}

describe("growth event persistence result", () => {
  it("returns true only when D1 inserts a new event", async () => {
    const { env, run } = envWithInsertResult(1);
    await expect(recordGrowthEvent(env as unknown as Parameters<typeof recordGrowthEvent>[0], event)).resolves.toBe(true);
    expect(run).toHaveBeenCalledOnce();
  });

  it("returns false when the dedupe constraint skips a duplicate", async () => {
    const { env, run } = envWithInsertResult(0);
    await expect(recordGrowthEvent(env as unknown as Parameters<typeof recordGrowthEvent>[0], event)).resolves.toBe(false);
    expect(run).toHaveBeenCalledOnce();
  });

  it("returns false and logs only an error class when D1 fails", async () => {
    const run = vi.fn().mockRejectedValue(new Error("database unavailable"));
    const env = { DB: { prepare: vi.fn(() => ({ bind: vi.fn(() => ({ run })) })) } };
    const errorLog = vi.spyOn(console, "error").mockImplementation(() => undefined);
    await expect(recordGrowthEvent(env as unknown as Parameters<typeof recordGrowthEvent>[0], event)).resolves.toBe(false);
    expect(errorLog).toHaveBeenCalledWith(expect.stringContaining('"errorType":"Error"'));
    expect(errorLog.mock.calls.flat().join(" ")).not.toContain("database unavailable");
    errorLog.mockRestore();
  });
});

describe("verified referral attribution", () => {
  const publicId = "a".repeat(32);

  it("attributes only a valid source with its own verified guest identity", async () => {
    const find = vi.fn().mockResolvedValue({ id: "source-calendar" });
    const verify = vi.fn().mockResolvedValue(true);
    await expect(resolveVerifiedReferral(publicId, find, verify)).resolves.toBe("source-calendar");
    expect(verify).toHaveBeenCalledWith(publicId, "source-calendar");
  });

  it("ignores missing, malformed, nonexistent, and unauthenticated referrals", async () => {
    const find = vi.fn().mockResolvedValue({ id: "source-calendar" });
    const verify = vi.fn().mockResolvedValue(false);
    await expect(resolveVerifiedReferral(undefined, find, verify)).resolves.toBeNull();
    await expect(resolveVerifiedReferral("bad-id", find, verify)).resolves.toBeNull();
    expect(find).not.toHaveBeenCalled();
    find.mockResolvedValueOnce(null);
    await expect(resolveVerifiedReferral(publicId, find, verify)).resolves.toBeNull();
    await expect(resolveVerifiedReferral(publicId, find, verify)).resolves.toBeNull();
    expect(verify).toHaveBeenCalledOnce();
  });
});
