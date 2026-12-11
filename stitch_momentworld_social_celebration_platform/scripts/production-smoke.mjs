const origin = (process.env.WISHSPARK_ORIGIN ?? "https://newyear.wishspark.party").replace(/\/$/, "");
if (!origin.startsWith("https://")) throw new Error("WISHSPARK_ORIGIN must use HTTPS.");

async function get(path) {
  const response = await fetch(`${origin}${path}`, { method: "GET", redirect: "follow", headers: { "user-agent": "WishSpark-Production-Smoke/1.0" } });
  return { response, text: await response.text() };
}

const checks = [];
function check(name, condition, detail) {
  checks.push({ name, pass: Boolean(condition), detail });
}

const publicId = process.env.WISHSPARK_TEST_PUBLIC_ID;
if (publicId && !/^[a-f0-9]{32}$/.test(publicId)) throw new Error("WISHSPARK_TEST_PUBLIC_ID must be a 32-character hexadecimal public calendar ID.");
const [home, robots, sitemap, create, health, owner, party] = await Promise.all([
  get("/"), get("/robots.txt"), get("/sitemap.xml"), get("/create"), get("/api/health"),
  publicId ? get(`/owner/${encodeURIComponent(publicId)}`) : Promise.resolve(null),
  publicId ? get(`/party/${encodeURIComponent(publicId)}`) : Promise.resolve(null),
]);
check("home HTTPS/status", home.response.url.startsWith("https://") && home.response.status === 200, `HTTP ${home.response.status}`);
check("home title", /<title>WishSpark – Free New Year Wishes Calendar for Friends<\/title>/.test(home.text), "Expected public home title in response HTML");
check("home description", /name="description"[^>]+Create a free 12-door New Year wishes calendar/.test(home.text), "Expected public description in response HTML");
check("home canonical", /rel="canonical" href="https:\/\/newyear\.wishspark\.party\//.test(home.text), "Expected canonical production URL");
check("robots", robots.response.status === 200 && robots.text.includes("Sitemap: https://newyear.wishspark.party/sitemap.xml"), `HTTP ${robots.response.status}`);
check("sitemap", sitemap.response.status === 200 && sitemap.text.includes("https://newyear.wishspark.party/"), `HTTP ${sitemap.response.status}`);
check("create private cache", create.response.status === 200 && /no-store/i.test(create.response.headers.get("cache-control") ?? ""), `HTTP ${create.response.status}; cache-control=${create.response.headers.get("cache-control") ?? "missing"}`);
check("create noindex", /noindex/i.test(create.response.headers.get("x-robots-tag") ?? ""), `x-robots-tag=${create.response.headers.get("x-robots-tag") ?? "missing"}`);
check("health JSON/status", health.response.status === 200 && /application\/json/i.test(health.response.headers.get("content-type") ?? "") && JSON.parse(health.text)?.data?.status === "ok", `HTTP ${health.response.status}; content-type=${health.response.headers.get("content-type") ?? "missing"}`);
check("API no-store", /no-store/i.test(health.response.headers.get("cache-control") ?? ""), `cache-control=${health.response.headers.get("cache-control") ?? "missing"}`);
check("API noindex", /noindex/i.test(health.response.headers.get("x-robots-tag") ?? ""), `x-robots-tag=${health.response.headers.get("x-robots-tag") ?? "missing"}`);
if (publicId) {
  check("owner page noindex/no-store", owner.response.status === 200 && /noindex/i.test(owner.response.headers.get("x-robots-tag") ?? "") && /no-store/i.test(owner.response.headers.get("cache-control") ?? ""), `HTTP ${owner.response.status}; noindex=${/noindex/i.test(owner.response.headers.get("x-robots-tag") ?? "")}; no-store=${/no-store/i.test(owner.response.headers.get("cache-control") ?? "")}`);
  check("party dynamic OG/canonical", party.response.status === 200 && /<title>[^<]*\| WishSpark<\/title>/.test(party.text) && new RegExp(`property="og:url" content="https:\\/\\/[^"]+\\/party\\/${publicId}"`).test(party.text) && /property="og:image" content="https:\/\//.test(party.text), `HTTP ${party.response.status}; dynamic metadata ${party.response.status === 200 ? "present" : "unavailable"}`);
  check("party noindex/no-store", party.response.status === 200 && /noindex/i.test(party.response.headers.get("x-robots-tag") ?? "") && /no-store/i.test(party.response.headers.get("cache-control") ?? ""), `HTTP ${party.response.status}; noindex=${/noindex/i.test(party.response.headers.get("x-robots-tag") ?? "")}; no-store=${/no-store/i.test(party.response.headers.get("cache-control") ?? "")}`);
} else {
  console.log("SKIP owner page checks: WISHSPARK_TEST_PUBLIC_ID is not set");
  console.log("SKIP party dynamic OG checks: WISHSPARK_TEST_PUBLIC_ID is not set");
}

for (const item of checks) console.log(`${item.pass ? "PASS" : "FAIL"} ${item.name}: ${item.detail}`);
if (checks.some(item => !item.pass)) process.exitCode = 1;
