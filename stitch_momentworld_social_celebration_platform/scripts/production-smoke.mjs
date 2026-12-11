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

const [home, robots, sitemap, create, health] = await Promise.all([
  get("/"), get("/robots.txt"), get("/sitemap.xml"), get("/create"), get("/api/health"),
]);
check("home HTTPS/status", home.response.url.startsWith("https://") && home.response.status === 200, `HTTP ${home.response.status}`);
check("home title", /<title>WishSpark – Free New Year Wishes Calendar for Friends<\/title>/.test(home.text), "Expected public home title in response HTML");
check("home description", /name="description"[^>]+Create a free 12-door New Year wishes calendar/.test(home.text), "Expected public description in response HTML");
check("home canonical", /rel="canonical" href="https:\/\/newyear\.wishspark\.party\//.test(home.text), "Expected canonical production URL");
check("robots", robots.response.status === 200 && robots.text.includes("Sitemap: https://newyear.wishspark.party/sitemap.xml"), `HTTP ${robots.response.status}`);
check("sitemap", sitemap.response.status === 200 && sitemap.text.includes("https://newyear.wishspark.party/"), `HTTP ${sitemap.response.status}`);
check("create private cache", create.response.status === 200 && /no-store/i.test(create.response.headers.get("cache-control") ?? ""), `HTTP ${create.response.status}; cache-control=${create.response.headers.get("cache-control") ?? "missing"}`);
check("create noindex", /noindex/i.test(create.response.headers.get("x-robots-tag") ?? ""), `x-robots-tag=${create.response.headers.get("x-robots-tag") ?? "missing"}`);
check("health", health.response.status === 200 && JSON.parse(health.text)?.data?.status === "ok", `HTTP ${health.response.status}`);

for (const item of checks) console.log(`${item.pass ? "PASS" : "FAIL"} ${item.name}: ${item.detail}`);
if (checks.some(item => !item.pass)) process.exitCode = 1;
