import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { HOME_CONTENT_WORD_COUNTS, HOME_FAQS } from "../app/pages/HomepageEditorialContent";
import worker from "../workers/app";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const robots = readFileSync(new URL("../public/robots.txt", import.meta.url), "utf8");
const sitemap = readFileSync(new URL("../public/sitemap.xml", import.meta.url), "utf8");
const wrangler = readFileSync(new URL("../wrangler.toml", import.meta.url), "utf8");

describe("WishSpark crawl metadata", () => {
  it("provides the canonical homepage metadata and meaningful crawlable copy", () => {
    expect(html).toContain("<title>WishSpark | Free New Year Wishes Calendar with Friends</title>");
    expect(html).toContain("Create a free New Year wishes calendar with 12 surprise doors. Invite friends and family to leave secret wishes, then reveal them on your chosen date. No account needed.");
    expect(html).toContain('<link rel="canonical" href="https://newyear.wishspark.party/"');
    expect(html).toContain('property="og:image" content="https://newyear.wishspark.party/assets/og/midnight-gold-fireworks.jpg"');
    expect(html).toContain('name="twitter:card" content="summary_large_image"');
  });

  it("contains valid Organization, WebSite, and WebApplication JSON-LD", () => {
    const serialized = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1];
    expect(serialized).toBeTruthy();
    const data = JSON.parse(serialized!) as { "@graph": Array<{ "@type": string; name?: string }> };
    expect(data["@graph"].map(item => item["@type"])).toEqual(["Organization", "WebSite", "WebApplication"]);
    expect(data["@graph"].every(item => item.name === "WishSpark New Year Wishes Calendar")).toBe(true);
  });

  it("keeps homepage copy substantial and FAQ content within the requested word ranges", () => {
    expect(HOME_CONTENT_WORD_COUNTS.introduction).toBeGreaterThanOrEqual(120);
    expect(HOME_CONTENT_WORD_COUNTS.introduction).toBeLessThanOrEqual(180);
    expect(HOME_CONTENT_WORD_COUNTS.steps.every(count => count >= 30 && count <= 50)).toBe(true);
    expect(HOME_CONTENT_WORD_COUNTS.occasions.every(count => count >= 30 && count <= 50)).toBe(true);
    expect(HOME_FAQS).toHaveLength(10);
    expect(HOME_CONTENT_WORD_COUNTS.faqs.every(count => count >= 40 && count <= 80)).toBe(true);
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
    const env = { ASSETS: assets } as never;
    for (const path of ["/create", "/owner/private-calendar", "/party/private-calendar"]) {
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
});
