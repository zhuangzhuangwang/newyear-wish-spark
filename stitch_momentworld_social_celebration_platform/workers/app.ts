import { addCalendarDays, isCalendarDate, isRevealDateReached, isValidTimeZone, todayInTimeZone } from "./date";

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

type ApiErrorCode = "invalid_input" | "payload_too_large" | "not_found" | "forbidden" | "invalid_guest" | "guest_rate_limited" | "guest_limit_reached" | "door_unavailable" | "not_revealable" | "not_revealed" | "turnstile_failed" | "turnstile_unavailable" | "origin_mismatch" | "internal_error";
const MAX_REQUEST_BODY_BYTES = 16 * 1024;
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
  return env.DB.prepare("SELECT id,public_id,owner_name,title,theme_id,timezone,start_date,created_at FROM calendars WHERE public_id=?").bind(publicId).first<any>();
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
      const response = await env.ASSETS.fetch(req);
      const path = url.pathname;
      const isPrivatePage = path === "/create" || path.startsWith("/create/") || path.startsWith("/owner/") || path.startsWith("/party/");
      if (!isPrivatePage) return response;
      const headers = new Headers(response.headers);
      headers.set("x-robots-tag", "noindex, nofollow, noarchive");
      headers.set("cache-control", "private, no-store");
      return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
    }
    try {
      if (req.method === "GET" && url.pathname === "/api/health") return ok({ status: "ok" });
      if (req.method !== "GET" && !originAllowed(req)) return fail("origin_mismatch", 403);
      if (req.method === "POST" && url.pathname === "/api/calendars") {
        const body = await jsonBody<any>(req);
        if (!validCalendarBody(body)) return fail("invalid_input", 400, "Calendar fields, timezone, or start date are invalid.");
        if (!await verifyTurnstile(env, body.turnstileToken, req)) return fail(env.TURNSTILE_SECRET ? "turnstile_failed" : "turnstile_unavailable", 403, "Complete the security check and try again.");
        const calendarId = uuid();
        const publicId = uuid().replaceAll("-", "");
        const token = b64(crypto.getRandomValues(new Uint8Array(32)).buffer);
        const ownerHash = await sha(token);
        const statements = [
          env.DB.prepare("INSERT INTO calendars(id,public_id,owner_hash,owner_name,title,theme_id,timezone,start_date) VALUES(?,?,?,?,?,?,?,?)").bind(calendarId, publicId, ownerHash, body.ownerName.trim(), body.title.trim(), body.themeId, body.timezone, body.startDate),
          ...Array.from({ length: 12 }, (_, index) => env.DB.prepare("INSERT INTO doors(id,calendar_id,day_number,reveal_date) VALUES(?,?,?,?)").bind(uuid(), calendarId, index + 1, addCalendarDays(body.startDate, index))),
        ];
        await env.DB.batch(statements);
        const ownerExpiry = Math.floor(Date.now() / 1000) + 365 * 86400;
        const signature = await hmac(`${token}:${ownerExpiry}`, env.SESSION_SECRET);
        return ok({ calendar: { publicId, title: body.title.trim(), ownerName: body.ownerName.trim(), doors: 12 }, shareUrl: `${env.PUBLIC_ORIGIN}/party/${publicId}`, ownerUrl: `/owner/${publicId}` }, 201, { "set-cookie": setCookie(`mw_owner_${publicId}`, `${token}.${ownerExpiry}.${signature}`, req, 60 * 60 * 24 * 365) });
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
        if (currentGuest) return ok({ guestId: currentGuest, reused: true, expiresInDays: 90 }, 200);
        if (req.method === "GET") return fail("invalid_guest", 401, "Guest session expired. Start a new guest session.");
        const ip = req.headers.get("cf-connecting-ip") ?? "local-development";
        const ipHash = await sha(`${env.SESSION_SECRET}:${calendar.id}:${ip}`);
        const rate = await env.DB.prepare("INSERT INTO guest_session_limits(calendar_id,ip_hash,window_started_at,attempts) VALUES(?,?,unixepoch(),1) ON CONFLICT(calendar_id,ip_hash) DO UPDATE SET attempts=CASE WHEN window_started_at<=unixepoch()-86400 THEN 1 ELSE attempts+1 END,window_started_at=CASE WHEN window_started_at<=unixepoch()-86400 THEN unixepoch() ELSE window_started_at END RETURNING attempts").bind(calendar.id, ipHash).first<{ attempts: number }>();
        if (!rate || rate.attempts > 20) return fail("guest_rate_limited", 429, "Too many new guest sessions for this calendar. Try again later.");
        const gid = uuid();
        const expiry = Math.floor(Date.now() / 1000) + 90 * 86400;
        const signature = await hmac(`${gid}:${calendar.id}:${expiry}`, env.SESSION_SECRET);
        await env.DB.prepare("INSERT INTO guests(id,calendar_id,expires_at) VALUES(?,?,datetime(?,'unixepoch'))").bind(gid, calendar.id, expiry).run();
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
        const count = await env.DB.prepare("SELECT COUNT(*) AS count FROM wishes WHERE calendar_id=? AND guest_id=?").bind(calendar.id, gid).first<{ count: number }>();
        return ok({ wishId, submitted: count?.count ?? 1, remaining: Math.max(0, 3 - (count?.count ?? 1)) }, 201);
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
        await env.DB.prepare("UPDATE doors SET opened_at=COALESCE(opened_at,CURRENT_TIMESTAMP) WHERE id=? AND calendar_id=? AND EXISTS(SELECT 1 FROM wishes WHERE door_id=doors.id)").bind(doorId, calendar.id).run();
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
