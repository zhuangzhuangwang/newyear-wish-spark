import { afterEach, describe, expect, it, vi } from "vitest";
import worker from "../workers/app";

const payload = { ownerName: "Owner", title: "Calendar", themeId: "ny", timezone: "UTC", startDate: "2027-01-01", turnstileToken: "single-use-token" };
const request = () => new Request("https://momentworld.test/api/calendars", { method: "POST", headers: { origin: "https://momentworld.test", "content-type": "application/json" }, body: JSON.stringify(payload) });
const env = (values: Record<string, unknown> = {}) => ({ APP_ENV: "production", SESSION_SECRET: "test-only-secret", DB: {} as D1Database, MEDIA: {} as R2Bucket, ASSETS: {} as Fetcher, PUBLIC_ORIGIN: "https://momentworld.test", ...values }) as never;
afterEach(() => vi.unstubAllGlobals());

describe("Turnstile fail-closed verification", () => {
  it("rejects calendar creation when production secret or token is missing", async () => {
    const response = await worker.fetch(request(), env());
    expect(response.status).toBe(403);
    expect((await response.json() as any).error.code).toBe("turnstile_unavailable");
  });
  it("rejects expired or reused tokens reported by Siteverify", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ success: false, "error-codes": ["timeout-or-duplicate"] }), { headers: { "content-type": "application/json" } }));
    vi.stubGlobal("fetch", fetchMock);
    const response = await worker.fetch(request(), env({ TURNSTILE_SECRET: "test-secret" }));
    expect(response.status).toBe(403);
    expect((await response.json() as any).error.code).toBe("turnstile_failed");
    expect(fetchMock).toHaveBeenCalledOnce();
  });
});
