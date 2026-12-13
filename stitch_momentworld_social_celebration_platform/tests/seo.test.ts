import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { HOME_CONTENT_WORD_COUNTS, HOME_FAQS } from "../app/pages/HomepageEditorialContent";
import { createGoogleTagManagerSnippet } from "../scripts/gtm-snippet";
import worker from "../workers/app";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const robots = readFileSync(new URL("../public/robots.txt", import.meta.url), "utf8");
const sitemap = readFileSync(new URL("../public/sitemap.xml", import.meta.url), "utf8");
const wrangler = readFileSync(new URL("../wrangler.toml", import.meta.url), "utf8");

describe("WishSpark crawl metadata", () => {
  it("builds the production GTM snippet only for a valid container and public root URL", () => {
    expect(createGoogleTagManagerSnippet(undefined)).toBeNull();
    expect(() => createGoogleTagManagerSnippet("G-INVALID")).toThrow("VITE_GTM_ID must be a valid Google Tag Manager container ID.");
    const snippet = createGoogleTagManagerSnippet("GTM-KG82XXHZ");
    expect(snippet).toContain("GTM-KG82XXHZ");
    expect(snippet).toContain("www.googletagmanager.com/gtm.js");
    expect(snippet).toContain("event:'gtm.js'");
    expect(snippet).toContain("w.location.pathname!=='/'||w.location.search||w.location.hash");
  });

  it("provides the canonical homepage metadata and meaningful crawlable copy", () => {
    expect(html).toContain("<title>WishSpark — Free Online New Year Wishes Calendar</title>");
    expect(html).toContain("Create a free online New Year wishes calendar with 12 surprise doors. Invite friends and family to leave heartfelt wishes and reveal them together.");
    expect(html).toContain('<link rel="canonical" href="https://newyear.wishspark.party/"');
    expect(html).toContain('rel="icon" href="/favicon.svg"');
    expect(html).toContain('rel="icon" href="/favicon-48.png"');
    expect(html).toContain('rel="apple-touch-icon" href="/apple-touch-icon.png"');
    expect(html).toContain('property="og:image" content="https://newyear.wishspark.party/assets/og/midnight-gold-fireworks.jpg"');
    expect(html).toContain('name="twitter:card" content="summary_large_image"');
  });

  it("contains consistent Organization, WebSite, WebApplication, and WebPage JSON-LD", () => {
    const serialized = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1];
    expect(serialized).toBeTruthy();
    const data = JSON.parse(serialized!) as { "@graph": Array<{ "@type": string; name?: string }> };
    expect(data["@graph"].map(item => item["@type"])).toEqual(["Organization", "WebSite", "WebApplication", "WebPage"]);
    expect(data["@graph"].slice(0, 3).every(item => item.name === "WishSpark")).toBe(true);
    expect(data["@graph"][3]?.name).toBe("WishSpark — Free Online New Year Wishes Calendar");
  });

  it("keeps the core homepage copy useful, concise, and factually scoped", () => {
    expect(HOME_CONTENT_WORD_COUNTS.introduction).toBeGreaterThanOrEqual(35);
    expect(HOME_CONTENT_WORD_COUNTS.steps).toHaveLength(3);
    expect(HOME_CONTENT_WORD_COUNTS.calendar).toBeGreaterThanOrEqual(80);
    expect(HOME_FAQS).toHaveLength(5);
    const coreWords = HOME_CONTENT_WORD_COUNTS.introduction + HOME_CONTENT_WORD_COUNTS.steps.reduce((sum, count) => sum + count, 0) + HOME_CONTENT_WORD_COUNTS.calendar + HOME_CONTENT_WORD_COUNTS.faqs.reduce((sum, count) => sum + count, 0);
    expect(coreWords).toBeGreaterThanOrEqual(400);
    expect(coreWords).toBeLessThanOrEqual(550);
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
    const prerendered = '<!doctype html><html><body><div id="root" data-prerendered="true"><main><form>create form</form><section id="homepage-editorial">public SEO content</section></main></div></body></html>';
    const assets = { fetch: async () => new Response(prerendered, { headers: { "content-type": "text/html" } }) };
    const db = { prepare: (query: string) => ({ bind: (id: string) => ({ first: async () => query.includes("title,owner_name,theme_id") ? { title: "Test calendar", owner_name: "Host", theme_id: "midnight-gold-fireworks" } : { id } }) }) };
    const env = { ASSETS: assets, DB: db } as never;
    for (const path of ["/create", `/owner/${"a".repeat(32)}`]) {
      const response = await worker.fetch(new Request(`https://newyear.wishspark.party${path}`), env);
      const body = await response.text();
      expect(response.headers.get("x-robots-tag")).toBe("noindex, nofollow, noarchive");
      expect(response.headers.get("cache-control")).toBe("private, no-store");
      expect(body).not.toContain("public SEO content");
      expect(body).not.toContain("homepage-faq-jsonld");
    }
    const apiResponse = await worker.fetch(new Request("https://newyear.wishspark.party/api/not-a-route"), env);
    expect(apiResponse.headers.get("x-robots-tag")).toBe("noindex, nofollow, noarchive");
  });

  it("serves the Google verification file from its exact URL without relying on an HTML redirect", async () => {
    let requestedPath = "";
    const token = "google-site-verification: google31311dc9d7bd78d6.html";
    const assets = {
      fetch: async (request: Request) => {
        requestedPath = new URL(request.url).pathname;
        return new Response(token, { headers: { "content-type": "text/html" } });
      },
    };
    const response = await worker.fetch(
      new Request("https://newyear.wishspark.party/google31311dc9d7bd78d6.html"),
      { ASSETS: assets } as never,
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
    expect(requestedPath).toBe("/google31311dc9d7bd78d6");
    expect(await response.text()).toBe(token);
  });

  it("returns real noindex 404 responses for malformed app routes and SPA-fallback assets", async () => {
    const assets = { fetch: async () => new Response("<html><div id=\"root\"></div></html>", { headers: { "content-type": "text/html" } }) };
    const db = { prepare: () => ({ bind: () => ({ first: async () => null }) }) };
    const env = { ASSETS: assets, DB: db } as never;
    for (const path of ["/this-route-does-not-exist", "/party/not-a-valid-id", `/party/${"b".repeat(32)}`, "/owner/not-a-valid-id", "/missing-image.png"]) {
      const response = await worker.fetch(new Request(`https://newyear.wishspark.party${path}`), env);
      expect(response.status, path).toBe(404);
      expect(response.headers.get("x-robots-tag")).toContain("noindex");
    }
  });
});
