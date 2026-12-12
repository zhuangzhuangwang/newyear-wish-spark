import { addCalendarDays, isCalendarDate, isRevealDateReached, isValidTimeZone, todayInTimeZone } from "./date";
import { COMMUNITY_PAGE_SIZE, decodeCommunityCursor, encodeCommunityCursor, isCommunityCommentId, isCommunityReportReason, normalizeCommunityCommentInput } from "./community";

interface Env {
  DB: D1Database;
  MEDIA: R2Bucket;
  ASSETS: Fetcher;
  APP_ENV: string;
  PUBLIC_ORIGIN: string;
  SESSION_SECRET: string;
  TURNSTILE_SECRET?: string;
  TURNSTILE_ENABLED?: string;
}

const SUPPORTED_THEME_IDS = ["house", "graduation", "midnight-gold-fireworks", "snow-crystal-wishes", "red-envelope-festival", "wish-lantern-garden", "golden-celebration", "cozy-cabin-winter"] as const;
const GROWTH_CHANNELS = ["copy", "whatsapp", "email", "native", "direct"] as const;
const GROWTH_OG_IMAGES: Record<string, string> = {
  house: "/assets/og/cozy-house.jpg",
  graduation: "/assets/og/graduation.jpg",
  "midnight-gold-fireworks": "/assets/og/midnight-gold-fireworks.jpg",
  "snow-crystal-wishes": "/assets/og/snow-crystal-wishes.jpg",
  "red-envelope-festival": "/assets/og/red-envelope-festival.jpg",
  "wish-lantern-garden": "/assets/og/wish-lantern-garden.jpg",
  "golden-celebration": "/assets/og/golden-celebration.jpg",
  "cozy-cabin-winter": "/assets/og/cozy-cabin-winter.jpg",
};
const SHARE_DESCRIPTION = "Join this WishSpark New Year calendar. Leave a secret wish behind one of 12 doors and reveal a new surprise each day.";

type ApiErrorCode = "invalid_input" | "invalid_content_type" | "payload_too_large" | "not_found" | "forbidden" | "invalid_guest" | "guest_rate_limited" | "community_rate_limited" | "guest_limit_reached" | "door_unavailable" | "not_revealable" | "not_revealed" | "turnstile_failed" | "turnstile_unavailable" | "origin_mismatch" | "internal_error";
const MAX_REQUEST_BODY_BYTES = 16 * 1024;
const COMMUNITY_RATE_POLICIES = {
  comment: [{ windowSeconds: 300, maxAttempts: 5 }, { windowSeconds: 3600, maxAttempts: 20 }],
  report: [{ windowSeconds: 3600, maxAttempts: 10 }],
} as const;
const json = (data: unknown, status = 200, headers: HeadersInit = {}) => new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store, private", "x-robots-tag": "noindex, nofollow, noarchive", ...headers } });
const ok = (data: unknown, status = 200, headers: HeadersInit = {}) => json({ data }, status, headers);
const fail = (code: ApiErrorCode, status: number, message: string = code) => json({ error: { code, message } }, status);
const uuid = () => crypto.randomUUID();
const b64 = (bytes: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
async function hmac(value: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value)));
}
async function sha(value: string): Promise<string> { return b64(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))); }
async function communityRateAllowed(env: Env, ip: string, action: "comment" | "report"): Promise<boolean> {
  const ipHash = await hmac(`community-rate:${ip}`, env.SESSION_SECRET);
  await env.DB.prepare("DELETE FROM community_rate_limits WHERE window_started_at<=unixepoch()-3600").run();
  for (const policy of COMMUNITY_RATE_POLICIES[action]) {
    const rate = await env.DB.prepare("INSERT INTO community_rate_limits(ip_hash,action_type,window_seconds,window_started_at,attempts) VALUES(?,?,?,unixepoch(),1) ON CONFLICT(ip_hash,action_type,window_seconds) DO UPDATE SET attempts=CASE WHEN community_rate_limits.window_started_at<=unixepoch()-excluded.window_seconds THEN 1 ELSE community_rate_limits.attempts+1 END,window_started_at=CASE WHEN community_rate_limits.window_started_at<=unixepoch()-excluded.window_seconds THEN unixepoch() ELSE community_rate_limits.window_started_at END RETURNING attempts")
      .bind(ipHash, action, policy.windowSeconds).first<{ attempts: number }>();
    if (!rate || rate.attempts > policy.maxAttempts) return false;
  }
  return true;
}
function readCookie(req: Request, name: string): string | null {
  const pair = req.headers.get("cookie")?.split(";").map(part => part.trim()).find(part => part.startsWith(`${name}=`));
  if (!pair) return null;
  try { return decodeURIComponent(pair.slice(name.length + 1)); } catch { return null; }
}
function setCookie(name: string, value: string, req: Request, maxAge: number): string {
  const secure = new URL(req.url).protocol === "https:";
  return `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure ? "; Secure" : ""}`;
}
function originAllowed(req: Request): boolean {
  const origin = req.headers.get("origin");
  return origin === new URL(req.url).origin;
}
async function ownerToken(req: Request, env: Env, publicId: string): Promise<string | null> {
  const raw = readCookie(req, `mw_owner_${publicId}`);
  if (!raw) return null;
  const [token, expiryText, signature, extra] = raw.split(".");
  const expiry = Number(expiryText);
  if (!token || !Number.isSafeInteger(expiry) || expiry <= Math.floor(Date.now() / 1000) || !signature || extra || await hmac(`${token}:${expiry}`, env.SESSION_SECRET) !== signature) return null;
  const calendar = await env.DB.prepare("SELECT owner_hash FROM calendars WHERE public_id=?").bind(publicId).first<{ owner_hash: string }>();
  return calendar && await sha(token) === calendar.owner_hash ? token : null;
}
async function guestId(req: Request, env: Env, publicId: string, calendarId: string): Promise<string | null> {
  const raw = readCookie(req, `mw_guest_${publicId}`);
  if (!raw) return null;
  const [gid, expiryText, signature, extra] = raw.split(".");
  const expiry = Number(expiryText);
  if (!gid || !Number.isSafeInteger(expiry) || expiry <= Math.floor(Date.now() / 1000) || !signature || extra) return null;
  if (await hmac(`${gid}:${calendarId}:${expiry}`, env.SESSION_SECRET) !== signature) return null;
  const guest = await env.DB.prepare("SELECT id FROM guests WHERE id=? AND calendar_id=? AND expires_at>CURRENT_TIMESTAMP").bind(gid, calendarId).first<{ id: string }>();
  return guest?.id ?? null;
}
async function verifyTurnstile(env: Env, token: unknown, req: Request): Promise<boolean> {
  if (env.TURNSTILE_ENABLED === "false") return true;
  if (env.APP_ENV === "development" && !env.TURNSTILE_SECRET) return true;
  if (!env.TURNSTILE_SECRET || typeof token !== "string" || !token || token.length > 2048) return false;
  try {
    const form = new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: token });
    const ip = req.headers.get("cf-connecting-ip");
    if (ip) form.set("remoteip", ip);
    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: form });
    if (!response.ok) return false;
    const result = await response.json<{ success?: boolean; hostname?: string; "error-codes"?: string[] }>();
    return result.success === true && result.hostname === new URL(req.url).hostname;
  } catch { return false; }
}
class PayloadTooLargeError extends Error {}
async function jsonBody<T>(req: Request): Promise<T> {
  const length = Number(req.headers.get("content-length"));
  if (Number.isFinite(length) && length > MAX_REQUEST_BODY_BYTES) throw new PayloadTooLargeError();
  if (!req.body) throw new SyntaxError("Missing request body");
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_REQUEST_BODY_BYTES) {
      await reader.cancel();
      throw new PayloadTooLargeError();
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  return JSON.parse(new TextDecoder().decode(bytes)) as T;
}
function validCalendarBody(body: any): boolean {
  return typeof body?.ownerName === "string" && body.ownerName.trim().length > 0 && body.ownerName.length <= 40
    && typeof body?.title === "string" && body.title.trim().length > 0 && body.title.length <= 80
    && typeof body.themeId === "string" && (SUPPORTED_THEME_IDS as readonly string[]).includes(body.themeId)
    && typeof body.timezone === "string" && isValidTimeZone(body.timezone)
    && isCalendarDate(body.startDate);
}
async function ownerCalendar(env: Env, publicId: string) {
  return env.DB.prepare("SELECT id,public_id,owner_name,title,theme_id,timezone,start_date,referral_calendar_id,created_at FROM calendars WHERE public_id=?").bind(publicId).first<any>();
}
function growthChannel(value: string | null | undefined): typeof GROWTH_CHANNELS[number] {
  return GROWTH_CHANNELS.find(channel => channel === value) ?? "direct";
}
export async function recordGrowthEvent(env: Env, event: { calendarId: string; type: string; actor: "owner" | "guest" | "system"; guestId?: string | null; channel?: string | null; dedupeKey: string }): Promise<boolean> {
  try {
    const result = await env.DB.prepare("INSERT INTO growth_events(id,calendar_id,event_type,actor_type,guest_id,channel,dedupe_key) VALUES(?,?,?,?,?,?,?) ON CONFLICT(dedupe_key) DO NOTHING")
      .bind(uuid(), event.calendarId, event.type, event.actor, event.guestId ?? null, event.channel ?? null, event.dedupeKey).run();
    return result.meta.changes > 0;
  } catch (error) {
    console.error(JSON.stringify({ event: "growth_event_write_failed", eventType: event.type, errorType: error instanceof Error ? error.name : "UnknownError" }));
    return false;
  }
}
export async function resolveVerifiedReferral(
  publicId: unknown,
  findCalendar: (publicId: string) => Promise<{ id: string } | null>,
  hasCalendarGuest: (publicId: string, calendarId: string) => Promise<boolean>,
): Promise<string | null> {
  if (typeof publicId !== "string" || !/^[a-f0-9]{32}$/.test(publicId)) return null;
  const calendar = await findCalendar(publicId);
  if (!calendar || !await hasCalendarGuest(publicId, calendar.id)) return null;
  return calendar.id;
}
function socialCalendarHtml(response: Response, env: Env, publicId: string, calendar: { title: string; owner_name: string; theme_id: string }): Response {
  const title = `${calendar.owner_name} invited you to ${calendar.title} | WishSpark`;
  const image = new URL(GROWTH_OG_IMAGES[calendar.theme_id] ?? GROWTH_OG_IMAGES["midnight-gold-fireworks"]!, env.PUBLIC_ORIGIN).toString();
  const canonical = `${env.PUBLIC_ORIGIN.replace(/\/$/, "")}/party/${publicId}`;
  const sharedMeta: Record<string, string> = {
    "og:title": title,
    "og:description": SHARE_DESCRIPTION,
    "og:url": canonical,
    "og:image": image,
    "og:image:alt": `WishSpark ${calendar.theme_id.replaceAll("-", " ")} New Year wishes calendar`,
    "og:image:width": "1200",
    "og:image:height": "630",
    "twitter:title": title,
    "twitter:description": SHARE_DESCRIPTION,
    "twitter:image": image,
  };
  const headers = new Headers(response.headers);
  headers.set("x-robots-tag", "noindex, nofollow, noarchive");
  headers.set("cache-control", "private, no-store");
  headers.set("content-type", "text/html; charset=utf-8");
  return new HTMLRewriter()
    .on("head", { element(element) {
      element.append('<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">', { html: true });
    } })
    .on("title", { element(element) { element.setInnerContent(title); } })
    .on('meta[property="og:title"]', { element(element) { element.setAttribute("content", title); } })
    .on('meta[property="og:description"]', { element(element) { element.setAttribute("content", SHARE_DESCRIPTION); } })
    .on('meta[property="og:url"]', { element(element) { element.setAttribute("content", canonical); } })
    .on('meta[property="og:image"]', { element(element) { element.setAttribute("content", image); } })
    .on('meta[property="og:image:alt"]', { element(element) { element.setAttribute("content", sharedMeta["og:image:alt"]!); } })
    .on('meta[property="og:image:width"]', { element(element) { element.setAttribute("content", "1200"); } })
    .on('meta[property="og:image:height"]', { element(element) { element.setAttribute("content", "630"); } })
    .on('meta[name="twitter:title"]', { element(element) { element.setAttribute("content", title); } })
    .on('meta[name="twitter:description"]', { element(element) { element.setAttribute("content", SHARE_DESCRIPTION); } })
    .on('meta[name="twitter:image"]', { element(element) { element.setAttribute("content", image); } })
    .on('link[rel="canonical"]', { element(element) { element.setAttribute("href", canonical); } })
    .transform(new Response(response.body, { status: response.status, statusText: response.statusText, headers }));
}

function notFoundPage(): Response {
  return new Response('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow,noarchive"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Page not found | WishSpark</title></head><body><main><h1>We couldn’t find this page.</h1><p>The link may be incorrect or no longer available.</p><a href="/">Return to WishSpark</a></main></body></html>', {
    status: 404,
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex, nofollow, noarchive" },
  });
}

function privateHtml(response: Response): Response {
  const headers = new Headers(response.headers);
  headers.set("x-robots-tag", "noindex, nofollow, noarchive");
  headers.set("cache-control", "private, no-store");
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

function requestWithoutCacheValidators(req: Request): Request {
  const headers = new Headers(req.headers);
  headers.delete("if-none-match");
  headers.delete("if-modified-since");
  return new Request(req, { headers });
}

function clearPrerenderedContainer(html: string, id: string): string {
  const openingPattern = new RegExp(`<div\\b(?=[^>]*\\bid=(['"])${id}\\1)[^>]*>`);
  const match = openingPattern.exec(html);
  if (!match) return html;
  const openingStart = match.index;
  const contentStart = openingStart + match[0].length;
  const tags = /<div\b[^>]*>|<\/div\s*>/gi;
  tags.lastIndex = contentStart;
  let depth = 1;
  let closingStart = -1;
  let tag: RegExpExecArray | null;
  while ((tag = tags.exec(html))) {
    if (/^<\/div/i.test(tag[0])) depth--;
    else depth++;
    if (depth === 0) { closingStart = tag.index; break; }
  }
  if (closingStart < 0) return html;
  const opening = match[0].replace(/data-prerendered=(['"])true\1/, 'data-prerendered="false"');
  const normalizedOpening = opening === match[0] && !/data-prerendered=/.test(opening)
    ? opening.replace(/>$/, ' data-prerendered="false">')
    : opening;
  return `${html.slice(0, openingStart)}${normalizedOpening}${html.slice(closingStart)}`;
}

async function clearHomepagePrerender(response: Response): Promise<Response> {
  if (!response.headers.get("content-type")?.includes("text/html")) return response;
  let html = await response.text();
  html = clearPrerenderedContainer(html, "root");
  html = html.replace(/<script\b(?=[^>]*\bid=(['"])homepage-faq-jsonld\1)[^>]*>[\s\S]*?<\/script\s*>/gi, "");
  const headers = new Headers(response.headers);
  headers.delete("content-length");
  headers.delete("etag");
  return new Response(html, { status: response.status, statusText: response.statusText, headers });
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const requestId = crypto.randomUUID();
    let response: Response;
    try {
      response = await this.handle(req, env);
    } catch (error) {
      // Log only a generated request ID and error class; never log request data, credentials, or wish content.
      console.error(JSON.stringify({ event: "worker_request_failed", requestId, errorType: error instanceof Error ? error.name : "UnknownError" }));
      response = fail("internal_error", 500, "Request could not be processed.");
    }
    const headers = new Headers(response.headers);
    headers.set("x-request-id", requestId);
    headers.set("x-content-type-options", "nosniff");
    headers.set("referrer-policy", "strict-origin-when-cross-origin");
    headers.set("x-frame-options", "DENY");
    headers.set("permissions-policy", "camera=(), microphone=(), geolocation=()");
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
  },

  async handle(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if (!url.pathname.startsWith("/api/")) {
      if (req.method !== "GET" && req.method !== "HEAD") return notFoundPage();
      // Cloudflare's default HTML handling redirects `/file.html` to `/file`.
      // Search Console's HTML-file verifier requires the exact uploaded URL with no redirect.
      if (req.method === "GET" && url.pathname === "/google31311dc9d7bd78d6.html") {
        const assetUrl = new URL(req.url);
        assetUrl.pathname = "/google31311dc9d7bd78d6";
        const verification = await env.ASSETS.fetch(new Request(assetUrl, req));
        return verification.ok || verification.status === 304 ? verification : notFoundPage();
      }
      const path = url.pathname;
      const ownerMatch = path.match(/^\/owner\/([a-f0-9]{32})\/?$/);
      const partyMatch = path.match(/^\/party\/([a-f0-9]{32})\/?$/);
      const isCreatePage = path === "/create";

      if (path.startsWith("/owner/") || path.startsWith("/party/")) {
        if (!ownerMatch && !partyMatch) return notFoundPage();
        const publicId = (ownerMatch ?? partyMatch)![1]!;
        const calendar = partyMatch
          ? await env.DB.prepare("SELECT title,owner_name,theme_id FROM calendars WHERE public_id=?").bind(publicId).first<{ title: string; owner_name: string; theme_id: string }>()
          : await env.DB.prepare("SELECT id FROM calendars WHERE public_id=?").bind(publicId).first<{ id: string }>();
        if (!calendar) return notFoundPage();
        const response = await env.ASSETS.fetch(requestWithoutCacheValidators(req));
        if (!response.ok || !response.headers.get("content-type")?.includes("text/html")) return notFoundPage();
        let page = await clearHomepagePrerender(response);
        if (partyMatch) page = socialCalendarHtml(page, env, publicId, calendar as { title: string; owner_name: string; theme_id: string });
        return privateHtml(page);
      }

      if (path.startsWith("/create/")) return notFoundPage();
      if (path !== "/" && !isCreatePage && path.endsWith("/")) return notFoundPage();
      let response = await env.ASSETS.fetch(path === "/" || isCreatePage ? requestWithoutCacheValidators(req) : req);
      if (response.status === 304) return response;
      if (!response.ok) return notFoundPage();
      const contentType = response.headers.get("content-type") ?? "";
      if (path !== "/" && !isCreatePage && contentType.includes("text/html")) return notFoundPage();
      if (path === "/") {
        if (!contentType.includes("text/html")) return notFoundPage();
        return response;
      }
      if (isCreatePage) {
        response = await clearHomepagePrerender(response);
        return privateHtml(response);
      }
      return response;
    }
    try {
      if (req.method === "GET" && url.pathname === "/api/health") return ok({ status: "ok" });
      if (req.method !== "GET" && !originAllowed(req)) return fail("origin_mismatch", 403);
      if (req.method === "POST" && url.pathname === "/api/calendars") {
        const body = await jsonBody<any>(req);
        if (!validCalendarBody(body)) return fail("invalid_input", 400, "Calendar fields, timezone, or start date are invalid.");
        if (!await verifyTurnstile(env, body.turnstileToken, req)) return fail(env.TURNSTILE_SECRET ? "turnstile_failed" : "turnstile_unavailable", 403, "Complete the security check and try again.");
        const referralCalendarId = await resolveVerifiedReferral(
          body.referralPublicId,
          async publicId => env.DB.prepare("SELECT id FROM calendars WHERE public_id=?").bind(publicId).first<{ id: string }>(),
          async (publicId, calendarId) => Boolean(await guestId(req, env, publicId, calendarId)),
        );
        const calendarId = uuid();
        const publicId = uuid().replaceAll("-", "");
        const token = b64(crypto.getRandomValues(new Uint8Array(32)).buffer);
        const ownerHash = await sha(token);
        const statements = [
          env.DB.prepare("INSERT INTO calendars(id,public_id,owner_hash,owner_name,title,theme_id,timezone,start_date,referral_calendar_id) VALUES(?,?,?,?,?,?,?,?,?)").bind(calendarId, publicId, ownerHash, body.ownerName.trim(), body.title.trim(), body.themeId, body.timezone, body.startDate, referralCalendarId),
          ...Array.from({ length: 12 }, (_, index) => env.DB.prepare("INSERT INTO doors(id,calendar_id,day_number,reveal_date) VALUES(?,?,?,?)").bind(uuid(), calendarId, index + 1, addCalendarDays(body.startDate, index))),
        ];
        await env.DB.batch(statements);
        await recordGrowthEvent(env, { calendarId, type: "calendar_created", actor: "owner", channel: "direct", dedupeKey: `calendar_created:${calendarId}` });
        const ownerExpiry = Math.floor(Date.now() / 1000) + 365 * 86400;
        const signature = await hmac(`${token}:${ownerExpiry}`, env.SESSION_SECRET);
        return ok({ calendar: { publicId, title: body.title.trim(), ownerName: body.ownerName.trim(), doors: 12 }, shareUrl: `${env.PUBLIC_ORIGIN}/party/${publicId}`, ownerUrl: `/owner/${publicId}` }, 201, { "set-cookie": setCookie(`mw_owner_${publicId}`, `${token}.${ownerExpiry}.${signature}`, req, 60 * 60 * 24 * 365) });
      }

      if (req.method === "GET" && url.pathname === "/api/community/comments") {
        const rawLimit = url.searchParams.get("limit");
        const limit = rawLimit === null ? COMMUNITY_PAGE_SIZE : Number(rawLimit);
        if (!Number.isInteger(limit) || limit < 1 || limit > COMMUNITY_PAGE_SIZE) return fail("invalid_input", 400, "Limit must be between 1 and 10.");
        const rawCursor = url.searchParams.get("cursor");
        const cursor = rawCursor ? decodeCommunityCursor(rawCursor) : null;
        if (rawCursor && !cursor) return fail("invalid_input", 400, "The comment cursor is invalid.");
        const page = cursor
          ? await env.DB.prepare("SELECT id,display_name,body,created_at FROM community_comments WHERE status='visible' AND parent_id IS NULL AND (created_at<? OR (created_at=? AND id<?)) ORDER BY created_at DESC,id DESC LIMIT ?").bind(cursor.createdAt, cursor.createdAt, cursor.id, limit + 1).all<{ id: string; display_name: string | null; body: string; created_at: string }>()
          : await env.DB.prepare("SELECT id,display_name,body,created_at FROM community_comments WHERE status='visible' AND parent_id IS NULL ORDER BY created_at DESC,id DESC LIMIT ?").bind(limit + 1).all<{ id: string; display_name: string | null; body: string; created_at: string }>();
        const hasMore = page.results.length > limit;
        const roots = page.results.slice(0, limit);
        const parentIds = roots.map(row => row.id);
        const replies = parentIds.length
          ? await env.DB.prepare(`SELECT id,parent_id,display_name,body,created_at FROM community_comments WHERE status='visible' AND parent_id IN (${parentIds.map(() => "?").join(",")}) ORDER BY created_at ASC,id ASC`).bind(...parentIds).all<{ id: string; parent_id: string; display_name: string | null; body: string; created_at: string }>()
          : { results: [] as Array<{ id: string; parent_id: string; display_name: string | null; body: string; created_at: string }> };
        const repliesByParent = new Map<string, typeof replies.results>();
        for (const reply of replies.results) repliesByParent.set(reply.parent_id, [...(repliesByParent.get(reply.parent_id) ?? []), reply]);
        return ok({
          comments: roots.map(row => {
            const childReplies = repliesByParent.get(row.id) ?? [];
            return {
              id: row.id,
              displayName: row.display_name || "Anonymous",
              body: row.body,
              createdAt: row.created_at,
              replyCount: childReplies.length,
              replies: childReplies.map(reply => ({ id: reply.id, parentId: reply.parent_id, displayName: reply.display_name || "Anonymous", body: reply.body, createdAt: reply.created_at })),
            };
          }),
          nextCursor: hasMore && roots.length ? encodeCommunityCursor({ createdAt: roots.at(-1)!.created_at, id: roots.at(-1)!.id }) : null,
        });
      }

      if (req.method === "POST" && url.pathname === "/api/community/comments") {
        if (!req.headers.get("content-type")?.toLowerCase().startsWith("application/json")) return fail("invalid_content_type", 415, "Send comment data as JSON.");
        const input = normalizeCommunityCommentInput(await jsonBody<unknown>(req));
        if (!input) return fail("invalid_input", 400, "Add a comment of up to 500 characters and a name of up to 40 characters.");
        if (input.website) return fail("invalid_input", 400, "The comment could not be accepted.");
        if (input.parentId) {
          if (!isCommunityCommentId(input.parentId)) return fail("invalid_input", 400, "The reply target is invalid.");
          const parent = await env.DB.prepare("SELECT id,parent_id,status FROM community_comments WHERE id=?").bind(input.parentId).first<{ id: string; parent_id: string | null; status: string }>();
          if (!parent || parent.status !== "visible") return fail("not_found", 404, "This comment is no longer available.");
          if (parent.parent_id !== null) return fail("invalid_input", 400, "Replies can only be added to a conversation, not another reply.");
        }
        const ip = req.headers.get("cf-connecting-ip") ?? "local-development";
        if (!await communityRateAllowed(env, ip, "comment")) return fail("community_rate_limited", 429, "You have posted a few comments recently. Please try again later.");
        const id = uuid();
        if (input.parentId) {
          const inserted = await env.DB.prepare("INSERT INTO community_comments(id,parent_id,display_name,body,status) SELECT ?,?,?,?,'visible' WHERE EXISTS(SELECT 1 FROM community_comments WHERE id=? AND parent_id IS NULL AND status='visible')").bind(id, input.parentId, input.displayName, input.body, input.parentId).run();
          if (!inserted.meta.changes) return fail("not_found", 404, "This conversation is no longer available.");
        } else {
          await env.DB.prepare("INSERT INTO community_comments(id,parent_id,display_name,body,status) VALUES(?,NULL,?,?,'visible')").bind(id, input.displayName, input.body).run();
        }
        const comment = await env.DB.prepare("SELECT id,parent_id,display_name,body,created_at FROM community_comments WHERE id=?").bind(id).first<{ id: string; parent_id: string | null; display_name: string | null; body: string; created_at: string }>();
        if (!comment) throw new Error("Community comment insert was not readable.");
        return ok({ comment: { id: comment.id, parentId: comment.parent_id, displayName: comment.display_name || "Anonymous", body: comment.body, createdAt: comment.created_at } }, 201);
      }

      const communityReportMatch = url.pathname.match(/^\/api\/community\/comments\/([^/]+)\/report$/);
      if (req.method === "POST" && communityReportMatch) {
        if (!req.headers.get("content-type")?.toLowerCase().startsWith("application/json")) return fail("invalid_content_type", 415, "Send report data as JSON.");
        const commentId = communityReportMatch[1]!;
        if (!isCommunityCommentId(commentId)) return fail("not_found", 404, "This comment is no longer available.");
        const body = await jsonBody<{ reason?: unknown }>(req);
        if (!isCommunityReportReason(body?.reason)) return fail("invalid_input", 400, "Choose a valid reason for the report.");
        const comment = await env.DB.prepare("SELECT id FROM community_comments WHERE id=? AND status='visible'").bind(commentId).first<{ id: string }>();
        if (!comment) return fail("not_found", 404, "This comment is no longer available.");
        const ip = req.headers.get("cf-connecting-ip") ?? "local-development";
        if (!await communityRateAllowed(env, ip, "report")) return fail("community_rate_limited", 429, "You have submitted a few reports recently. Please try again later.");
        const reporterHash = await hmac(`community-report:${ip}`, env.SESSION_SECRET);
        const result = await env.DB.prepare("INSERT OR IGNORE INTO community_comment_reports(id,comment_id,reporter_hash,reason) VALUES(?,?,?,?)").bind(uuid(), commentId, reporterHash, body.reason).run();
        return ok({ reported: result.meta.changes > 0, alreadyReported: result.meta.changes === 0 }, result.meta.changes > 0 ? 201 : 200);
      }

      const publicMatch = url.pathname.match(/^\/api\/calendars\/([a-f0-9]+)$/);
      if (req.method === "GET" && publicMatch) {
        const calendar = await env.DB.prepare("SELECT public_id,owner_name,title,theme_id,timezone,start_date FROM calendars WHERE public_id=?").bind(publicMatch[1]).first<any>();
        if (!calendar) return fail("not_found", 404);
        const doors = await env.DB.prepare("SELECT d.id,d.day_number,d.reveal_date,CASE WHEN w.id IS NULL THEN 'empty' ELSE 'filled' END contentStatus,CASE WHEN d.opened_at IS NULL THEN 'locked' ELSE 'opened' END revealStatus,CASE WHEN d.opened_at IS NULL THEN NULL WHEN w.anonymous=1 THEN 'Anonymous' ELSE w.sender_name END sender,d.opened_at FROM doors d LEFT JOIN wishes w ON w.door_id=d.id WHERE d.calendar_id=(SELECT id FROM calendars WHERE public_id=?) ORDER BY d.day_number").bind(publicMatch[1]).all();
        return ok({ calendar, doors: doors.results });
      }

      const guestSessionMatch = url.pathname.match(/^\/api\/calendars\/([a-f0-9]+)\/guest-session$/);
      if ((req.method === "POST" || req.method === "GET") && guestSessionMatch) {
        const publicId = guestSessionMatch[1];
        const calendar = await env.DB.prepare("SELECT id FROM calendars WHERE public_id=?").bind(publicId).first<{ id: string }>();
        if (!calendar) return fail("not_found", 404);
        const currentGuest = await guestId(req, env, publicId, calendar.id);
        const visitChannel = growthChannel(url.searchParams.get("via"));
        if (currentGuest) {
          await recordGrowthEvent(env, { calendarId: calendar.id, type: "friend_visited", actor: "guest", guestId: currentGuest, channel: visitChannel, dedupeKey: `friend_visited:${currentGuest}` });
          return ok({ guestId: currentGuest, reused: true, expiresInDays: 90 }, 200);
        }
        if (req.method === "GET") return fail("invalid_guest", 401, "Guest session expired. Start a new guest session.");
        const ip = req.headers.get("cf-connecting-ip") ?? "local-development";
        const ipHash = await sha(`${env.SESSION_SECRET}:${calendar.id}:${ip}`);
        const rate = await env.DB.prepare("INSERT INTO guest_session_limits(calendar_id,ip_hash,window_started_at,attempts) VALUES(?,?,unixepoch(),1) ON CONFLICT(calendar_id,ip_hash) DO UPDATE SET attempts=CASE WHEN window_started_at<=unixepoch()-86400 THEN 1 ELSE attempts+1 END,window_started_at=CASE WHEN window_started_at<=unixepoch()-86400 THEN unixepoch() ELSE window_started_at END RETURNING attempts").bind(calendar.id, ipHash).first<{ attempts: number }>();
        if (!rate || rate.attempts > 20) return fail("guest_rate_limited", 429, "Too many new guest sessions for this calendar. Try again later.");
        const gid = uuid();
        const expiry = Math.floor(Date.now() / 1000) + 90 * 86400;
        const signature = await hmac(`${gid}:${calendar.id}:${expiry}`, env.SESSION_SECRET);
        await env.DB.prepare("INSERT INTO guests(id,calendar_id,expires_at) VALUES(?,?,datetime(?,'unixepoch'))").bind(gid, calendar.id, expiry).run();
        await recordGrowthEvent(env, { calendarId: calendar.id, type: "friend_visited", actor: "guest", guestId: gid, channel: visitChannel, dedupeKey: `friend_visited:${gid}` });
        return ok({ guestId: gid, reused: false, expiresInDays: 90 }, 201, { "set-cookie": setCookie(`mw_guest_${publicId}`, `${gid}.${expiry}.${signature}`, req, 90 * 86400) });
      }

      const statusMatch = url.pathname.match(/^\/api\/calendars\/([a-f0-9]+)\/guest-status$/);
      if (req.method === "GET" && statusMatch) {
        const calendar = await env.DB.prepare("SELECT id FROM calendars WHERE public_id=?").bind(statusMatch[1]).first<{ id: string }>();
        if (!calendar) return fail("not_found", 404);
        const gid = await guestId(req, env, statusMatch[1], calendar.id);
        if (!gid) return fail("invalid_guest", 401);
        const count = await env.DB.prepare("SELECT COUNT(*) AS count FROM wishes WHERE calendar_id=? AND guest_id=?").bind(calendar.id, gid).first<{ count: number }>();
        return ok({ guestId: gid, submitted: count?.count ?? 0, remaining: Math.max(0, 3 - (count?.count ?? 0)) });
      }

      const revealedWishMatch = url.pathname.match(/^\/api\/calendars\/([a-f0-9]+)\/doors\/([^/]+)\/revealed-wish$/);
      if (req.method === "GET" && revealedWishMatch) {
        const [, publicId, doorId] = revealedWishMatch;
        const calendar = await env.DB.prepare("SELECT id FROM calendars WHERE public_id=?").bind(publicId).first<{ id: string }>();
        if (!calendar) return fail("not_found", 404);
        const wish = await env.DB.prepare("SELECT d.day_number,d.opened_at,d.reveal_date,w.message,w.sender_name,w.anonymous,w.sticker_id FROM doors d JOIN wishes w ON w.door_id=d.id WHERE d.id=? AND d.calendar_id=?").bind(doorId, calendar.id).first<{ day_number: number; opened_at: string | null; reveal_date: string; message: string; sender_name: string | null; anonymous: number; sticker_id: string }>();
        if (!wish) return fail("not_found", 404);
        if (!wish.opened_at) return fail("not_revealed", 409, "This surprise has not been revealed yet.");
        return ok({ doorNumber: wish.day_number, message: wish.message, senderName: wish.anonymous ? "Anonymous" : wish.sender_name ?? "Friend", stickerId: wish.sticker_id, openedAt: wish.opened_at, revealDate: wish.reveal_date });
      }

      const wishMatch = url.pathname.match(/^\/api\/calendars\/([a-f0-9]+)\/wishes$/);
      if (req.method === "POST" && wishMatch) {
        const publicId = wishMatch[1];
        const calendar = await env.DB.prepare("SELECT id FROM calendars WHERE public_id=?").bind(publicId).first<{ id: string }>();
        if (!calendar) return fail("not_found", 404);
        const gid = await guestId(req, env, publicId, calendar.id);
        if (!gid) return fail("invalid_guest", 401, "Guest session expired. Start a new guest session.");
        const body = await jsonBody<any>(req);
        if (typeof body?.doorId !== "string" || typeof body?.message !== "string" || !body.message.trim() || body.message.length > 200 || typeof body.senderName !== "string" || body.senderName.length > 20 || (body.anonymous !== true && !body.senderName.trim()) || !["star", "heart", "gift", "snowflake", "sparkle", "bell"].includes(body.stickerId) || typeof body.anonymous !== "boolean") return fail("invalid_input", 400);
        const wishId = uuid();
        let insert;
        try {
          insert = await env.DB.prepare("INSERT INTO wishes(id,calendar_id,door_id,guest_id,sender_name,anonymous,message,sticker_id) SELECT ?,c.id,d.id,?,?,?, ?,? FROM calendars c JOIN doors d ON d.calendar_id=c.id JOIN guests g ON g.id=? AND g.calendar_id=c.id WHERE c.public_id=? AND d.id=? AND g.expires_at>CURRENT_TIMESTAMP AND (SELECT COUNT(*) FROM wishes WHERE calendar_id=c.id AND guest_id=g.id)<3 AND NOT EXISTS(SELECT 1 FROM wishes WHERE door_id=d.id)").bind(wishId, gid, body.anonymous ? null : body.senderName.trim(), body.anonymous ? 1 : 0, body.message.trim(), body.stickerId, gid, publicId, body.doorId).run();
        } catch (error) {
          const message = error instanceof Error ? error.message : "";
          if (/unique|constraint/i.test(message)) return fail("door_unavailable", 409, "This door has already been filled.");
          throw error;
        }
        if (!insert.meta.changes) {
          const remaining = await env.DB.prepare("SELECT COUNT(*) AS count FROM wishes WHERE calendar_id=? AND guest_id=?").bind(calendar.id, gid).first<{ count: number }>();
          if ((remaining?.count ?? 0) >= 3) return fail("guest_limit_reached", 409, "Each guest can send up to three wishes for this calendar.");
          return fail("door_unavailable", 409, "This door is unavailable or already filled.");
        }
        await env.DB.prepare("UPDATE doors SET wish_id=? WHERE id=? AND calendar_id=?").bind(wishId, body.doorId, calendar.id).run();
        await recordGrowthEvent(env, { calendarId: calendar.id, type: "wish_submitted", actor: "guest", guestId: gid, dedupeKey: `wish_submitted:${wishId}` });
        const count = await env.DB.prepare("SELECT COUNT(*) AS count FROM wishes WHERE calendar_id=? AND guest_id=?").bind(calendar.id, gid).first<{ count: number }>();
        return ok({ wishId, submitted: count?.count ?? 1, remaining: Math.max(0, 3 - (count?.count ?? 1)) }, 201);
      }

      const eventsMatch = url.pathname.match(/^\/api\/calendars\/([a-f0-9]+)\/events$/);
      if (req.method === "POST" && eventsMatch) {
        const publicId = eventsMatch[1];
        const calendar = await env.DB.prepare("SELECT id FROM calendars WHERE public_id=?").bind(publicId).first<{ id: string }>();
        if (!calendar) return fail("not_found", 404);
        const isOwner = Boolean(await ownerToken(req, env, publicId));
        const gid = isOwner ? null : await guestId(req, env, publicId, calendar.id);
        if (!isOwner && !gid) return fail("forbidden", 403);
        const body = await jsonBody<any>(req);
        if (!["share_clicked", "friend_create_clicked"].includes(body?.type) || typeof body?.eventId !== "string" || !/^[a-f0-9-]{36}$/i.test(body.eventId) || typeof body?.channel !== "string" || !GROWTH_CHANNELS.includes(body.channel as typeof GROWTH_CHANNELS[number])) return fail("invalid_input", 400);
        const recorded = await recordGrowthEvent(env, { calendarId: calendar.id, type: body.type, actor: isOwner ? "owner" : "guest", guestId: gid, channel: body.channel, dedupeKey: `client:${body.eventId}` });
        return ok({ recorded }, recorded ? 202 : 202);
      }

      const analyticsMatch = url.pathname.match(/^\/api\/calendars\/([a-f0-9]+)\/analytics$/);
      if (req.method === "GET" && analyticsMatch) {
        const publicId = analyticsMatch[1];
        if (!await ownerToken(req, env, publicId)) return fail("forbidden", 403);
        const calendar = await env.DB.prepare("SELECT id FROM calendars WHERE public_id=?").bind(publicId).first<{ id: string }>();
        if (!calendar) return fail("not_found", 404);
        const metrics = await env.DB.prepare("SELECT event_type, COUNT(*) AS count, COUNT(DISTINCT guest_id) AS guests FROM growth_events WHERE calendar_id=? GROUP BY event_type").bind(calendar.id).all<{ event_type: string; count: number; guests: number }>();
        const byType = Object.fromEntries(metrics.results.map(row => [row.event_type, row]));
        const channelRows = await env.DB.prepare("SELECT channel,event_type,COUNT(*) AS count,COUNT(DISTINCT guest_id) AS guests FROM growth_events WHERE calendar_id=? GROUP BY channel,event_type").bind(calendar.id).all<{ channel: string | null; event_type: string; count: number; guests: number }>();
        const channels = Object.fromEntries(GROWTH_CHANNELS.map(channel => [channel, { shareClicks: 0, uniqueFriends: 0 }]));
        for (const row of channelRows.results) {
          const channel = row.channel ?? "direct";
          if (!GROWTH_CHANNELS.includes(channel as typeof GROWTH_CHANNELS[number])) continue;
          if (row.event_type === "share_clicked") channels[channel]!.shareClicks = row.count;
          if (row.event_type === "friend_visited") channels[channel]!.uniqueFriends = row.guests;
        }
        const referred = await env.DB.prepare("SELECT COUNT(*) AS count FROM calendars WHERE referral_calendar_id=?").bind(calendar.id).first<{ count: number }>();
        const uniqueFriends = byType.friend_visited?.guests ?? 0;
        const wishGuests = await env.DB.prepare("SELECT COUNT(DISTINCT guest_id) AS count FROM growth_events WHERE calendar_id=? AND event_type='wish_submitted'").bind(calendar.id).first<{ count: number }>();
        return ok({
          metrics: { shareClicks: byType.share_clicked?.count ?? 0, uniqueFriends, wishesReceived: byType.wish_submitted?.count ?? 0, wishesRevealed: byType.wish_revealed?.count ?? 0, friendCreateClicks: byType.friend_create_clicked?.count ?? 0, referredCalendars: referred?.count ?? 0 },
          channels,
          conversions: { shareToVisit: ratio(uniqueFriends, byType.share_clicked?.count ?? 0), visitToWish: ratio(wishGuests?.count ?? 0, uniqueFriends), visitToCalendar: ratio(referred?.count ?? 0, uniqueFriends) },
        });
      }

      const ownerMatch = url.pathname.match(/^\/api\/calendars\/([a-f0-9]+)\/owner$/);
      const shareMatch = url.pathname.match(/^\/api\/calendars\/([a-f0-9]+)\/share$/);
      if ((req.method === "GET" && ownerMatch) || (req.method === "PATCH" && ownerMatch) || (req.method === "GET" && shareMatch)) {
        const publicId = (ownerMatch ?? shareMatch)![1];
        if (!await ownerToken(req, env, publicId)) return fail("forbidden", 403);
        const calendar = await ownerCalendar(env, publicId);
        if (!calendar) return fail("not_found", 404);
        if (req.method === "PATCH") {
          const body = await jsonBody<any>(req);
          const title = typeof body.title === "string" ? body.title.trim() : calendar.title;
          const themeId = typeof body.themeId === "string" ? body.themeId : calendar.theme_id;
          if (!title || title.length > 80 || !SUPPORTED_THEME_IDS.includes(themeId as typeof SUPPORTED_THEME_IDS[number])) return fail("invalid_input", 400);
          await env.DB.prepare("UPDATE calendars SET title=?,theme_id=? WHERE id=?").bind(title, themeId, calendar.id).run();
        }
        if (shareMatch) return ok({ publicId, shareUrl: `${env.PUBLIC_ORIGIN}/party/${publicId}` });
        const updatedCalendar = req.method === "PATCH" ? await ownerCalendar(env, publicId) : calendar;
        const doors = await env.DB.prepare("SELECT d.id,d.day_number,d.reveal_date,d.opened_at,w.id AS wish_id,CASE WHEN d.opened_at IS NULL THEN NULL WHEN w.anonymous=1 THEN 'Anonymous' ELSE w.sender_name END AS sender,CASE WHEN d.opened_at IS NOT NULL THEN w.message ELSE NULL END AS message,CASE WHEN d.opened_at IS NOT NULL THEN w.sticker_id ELSE NULL END AS sticker_id FROM doors d LEFT JOIN wishes w ON w.door_id=d.id WHERE d.calendar_id=? ORDER BY d.day_number").bind(calendar.id).all();
        return ok({ calendar: updatedCalendar, doors: doors.results, today: todayInTimeZone(new Date(), calendar.timezone) });
      }

      const revealMatch = url.pathname.match(/^\/api\/calendars\/([a-f0-9]+)\/doors\/([^/]+)\/reveal$/);
      if (req.method === "POST" && revealMatch) {
        const [, publicId, doorId] = revealMatch;
        if (!await ownerToken(req, env, publicId)) return fail("forbidden", 403);
        const calendar = await env.DB.prepare("SELECT id,timezone FROM calendars WHERE public_id=?").bind(publicId).first<{ id: string; timezone: string }>();
        if (!calendar) return fail("not_found", 404);
        const door = await env.DB.prepare("SELECT id,reveal_date,opened_at FROM doors WHERE id=? AND calendar_id=?").bind(doorId, calendar.id).first<{ id: string; reveal_date: string; opened_at: string | null }>();
        if (!door) return fail("not_found", 404);
        if (!isRevealDateReached(new Date(), calendar.timezone, door.reveal_date)) return fail("not_revealable", 409, "This surprise is not available yet.");
        const opened = await env.DB.prepare("UPDATE doors SET opened_at=CURRENT_TIMESTAMP WHERE id=? AND calendar_id=? AND opened_at IS NULL AND EXISTS(SELECT 1 FROM wishes WHERE door_id=doors.id)").bind(doorId, calendar.id).run();
        if (opened.meta.changes > 0) await recordGrowthEvent(env, { calendarId: calendar.id, type: "wish_revealed", actor: "owner", dedupeKey: `wish_revealed:${doorId}` });
        const wish = await env.DB.prepare("SELECT w.message,w.sender_name,w.anonymous,w.sticker_id,d.opened_at,d.reveal_date FROM doors d JOIN wishes w ON w.door_id=d.id WHERE d.id=? AND d.calendar_id=? AND d.opened_at IS NOT NULL").bind(doorId, calendar.id).first<any>();
        if (!wish) return fail("not_revealable", 409, "This door has no wish to reveal.");
        return ok({ wish: { message: wish.message, senderName: wish.anonymous ? "Anonymous" : wish.sender_name, stickerId: wish.sticker_id, openedAt: wish.opened_at, revealDate: wish.reveal_date } });
      }
      return fail("not_found", 404);
    } catch (error) {
      if (error instanceof PayloadTooLargeError) return fail("payload_too_large", 413, "Request body exceeds the 16 KB limit.");
      if (error instanceof SyntaxError) return fail("invalid_input", 400, "Request body must be valid JSON.");
      throw error;
    }
  },
};

function ratio(numerator: number, denominator: number): number {
  return denominator > 0 ? Math.round((numerator / denominator) * 10000) / 100 : 0;
}
