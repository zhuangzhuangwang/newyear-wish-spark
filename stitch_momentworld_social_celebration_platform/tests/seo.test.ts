import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import worker from "../workers/app";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const robots = readFileSync(new URL("../public/robots.txt", import.meta.url), "utf8");
const sitemap = readFileSync(new URL("../public/sitemap.xml", import.meta.url), "utf8");
const wrangler = readFileSync(new URL("../wrangler.toml", import.meta.url), "utf8");

describe("WishSpark crawl metadata", () => {
  it("provides the canonical homepage metadata and meaningful crawlable copy", () => {
    expect(html).toContain("<title>WishSpark – Free New Year Wishes Calendar for Friends</title>");
    expect(html).toContain("Create a free 12-door New Year wishes calendar. Invite friends to leave secret messages and reveal a new surprise each day. No app or sign-up required.");
    expect(html).toContain('<link rel="canonical" href="https://newyear.wishspark.party/"');
    expect(html).toContain("Create a Free New Year Wishes Calendar with Friends");
    expect(html.toLowerCase()).toContain("invite friends to leave secret messages behind a door");
  });

  it("contains valid Organization, WebSite, and WebApplication JSON-LD without unsupported FAQ claims", () => {
    const serialized = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1];
    expect(serialized).toBeTruthy();
    const data = JSON.parse(serialized!) as { "@graph": Array<{ "@type": string; name?: string }> };
    expect(data["@graph"].map(item => item["@type"])).toEqual(["Organization", "WebSite", "WebApplication"]);
    expect(data["@graph"].every(item => item.name === "WishSpark New Year Wishes Calendar")).toBe(true);
    expect(html).not.toContain('"@type": "FAQPage"');
  });

  it("publishes crawler rules, a public-only sitemap, and the established production origin", () => {
    for (const crawler of ["Googlebot", "Bingbot", "OAI-SearchBot", "GPTBot"]) expect(robots).toContain(`User-agent: ${crawler}`);
    expect(robots).toContain("Sitemap: https://newyear.wishspark.party/sitemap.xml");
    expect(robots).not.toMatch(/Disallow:\s*\/(?:create|owner|party)/i);
    expect(sitemap).toContain("<loc>https://newyear.wishspark.party/</loc>");
    expect(sitemap).not.toMatch(/\/(?:create|owner|party)\//);
    expect(wrangler).toContain('PUBLIC_ORIGIN = "https://newyear.wishspark.party"');
  });

  it("marks private app responses and API responses noindex at the Worker boundary", async () => {
    const assets = { fetch: async () => new Response("<html>private app shell</html>", { headers: { "content-type": "text/html" } }) };
    const env = { ASSETS: assets } as never;
    for (const path of ["/create", "/owner/private-calendar", "/party/private-calendar"]) {
      const response = await worker.fetch(new Request(`https://newyear.wishspark.party${path}`), env);
      expect(response.headers.get("x-robots-tag")).toBe("noindex, nofollow, noarchive");
      expect(response.headers.get("cache-control")).toBe("private, no-store");
    }
    const apiResponse = await worker.fetch(new Request("https://newyear.wishspark.party/api/not-a-route"), env);
    expect(apiResponse.headers.get("x-robots-tag")).toBe("noindex, nofollow, noarchive");
  });
});
