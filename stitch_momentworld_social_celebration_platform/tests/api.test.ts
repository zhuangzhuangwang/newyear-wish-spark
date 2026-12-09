import { afterEach, describe, expect, it, vi } from "vitest";
import { api } from "../app/lib/api";

afterEach(() => vi.unstubAllGlobals());

describe("API client errors", () => {
  it("surfaces the Worker error message and code context", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ error: { code: "guest_limit_reached", message: "Each guest can send up to three wishes." } }), { status: 409 })));
    await expect(api("/api/calendars/test/wishes")).rejects.toThrow("Each guest can send up to three wishes.");
  });

  it("rejects a malformed success envelope", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 200 })));
    await expect(api("/api/calendars/test")).rejects.toThrow("Request failed (200)");
  });
});
