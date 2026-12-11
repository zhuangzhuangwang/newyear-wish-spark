import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import assert from "node:assert/strict";

const base = "http://127.0.0.1:8791";
const server = spawn("npm", ["run", "cf:dev", "--", "--port", "8791", "--var", "SESSION_SECRET:momentworld-phase15-integration-test-only-secret"], { stdio: "ignore" });
let spawnError;
server.on("error", error => { spawnError = error; });
async function waitForWorker() {
  for (let attempt = 0; attempt < 60; attempt++) {
    if (spawnError || server.exitCode !== null) throw spawnError ?? new Error(`Wrangler exited (${server.exitCode})`);
    try { if ((await fetch(`${base}/api/calendars/not-found`)).status === 404) return; } catch { /* wait for startup */ }
    await delay(500);
  }
  throw new Error("Wrangler did not start within 30 seconds");
}
async function call(path, options = {}) {
  return fetch(`${base}${path}`, { ...options, headers: { origin: base, ...(options.body ? { "content-type": "application/json" } : {}), ...options.headers } });
}
function cookie(response) {
  const header = response.headers.get("set-cookie");
  assert.ok(header, "Expected an HttpOnly session cookie");
  return header.split(";")[0];
}
async function createCalendar(startDate = new Date().toISOString().slice(0, 10), themeId = "midnight-gold-fireworks") {
  const response = await call("/api/calendars", { method: "POST", headers: { "cf-connecting-ip": crypto.randomUUID() }, body: JSON.stringify({ ownerName: "D1 integration", title: `Phase 1 verification ${themeId}`, themeId, timezone: "UTC", startDate }) });
  assert.equal(response.status, 201);
  const result = await response.json();
  return { id: result.data.calendar.publicId, ownerCookie: cookie(response) };
}
async function guestSession(calendarId, existingCookie) {
  return call(`/api/calendars/${calendarId}/guest-session`, { method: "POST", headers: { ...(existingCookie ? { cookie: existingCookie } : {}), "cf-connecting-ip": crypto.randomUUID() } });
}
async function sendWish(calendarId, sessionCookie, doorId, message, anonymous = false) {
  return call(`/api/calendars/${calendarId}/wishes`, { method: "POST", headers: { cookie: sessionCookie }, body: JSON.stringify({ doorId, senderName: "Private Sender Name", message, stickerId: "star", anonymous }) });
}
async function main() {
  await waitForWorker();
  const health = await call("/api/health");
  assert.equal(health.status, 200);
  assert.deepEqual((await health.json()).data, { status: "ok" });
  assert.ok(health.headers.get("x-request-id"));
  assert.equal(health.headers.get("x-content-type-options"), "nosniff");
  assert.equal(health.headers.get("x-frame-options"), "DENY");
  const oversized = await call("/api/calendars", { method: "POST", body: JSON.stringify({ ownerName: "x".repeat(17000) }) });
  assert.equal(oversized.status, 413);
  assert.equal((await oversized.json()).error.code, "payload_too_large");
  assert.ok(oversized.headers.get("x-request-id"));
  const invalid = await call("/api/calendars", { method: "POST", body: JSON.stringify({ ownerName: "", title: "", themeId: "bad", timezone: "Mars/Nope", startDate: "2026-02-30" }) });
  assert.equal(invalid.status, 400);
  for (const themeId of ["house", "graduation", "midnight-gold-fireworks", "snow-crystal-wishes", "red-envelope-festival", "wish-lantern-garden", "golden-celebration", "cozy-cabin-winter"]) {
    const themed = await createCalendar(undefined, themeId);
    const data = (await (await call(`/api/calendars/${themed.id}`)).json()).data;
    assert.equal(data.calendar.theme_id, themeId, `D1 persisted the selected theme ${themeId}`);
    assert.equal(data.doors.length, 12);
  }
  const calendar = await createCalendar();
  const publicResponse = await call(`/api/calendars/${calendar.id}`);
  const publicData = (await publicResponse.json()).data;
  assert.equal(publicData.doors.length, 12);
  assert.ok(publicData.doors.every(door => door.contentStatus === "empty"));
  assert.ok(!JSON.stringify((await (await call(`/api/calendars/${calendar.id}/owner`, { headers: { cookie: calendar.ownerCookie } })).json())).includes("owner_hash"));
  const firstSession = await guestSession(calendar.id);
  const guestCookie = cookie(firstSession);
  assert.equal(firstSession.status, 201);
  const refreshed = await guestSession(calendar.id, guestCookie);
  assert.equal(refreshed.status, 200);
  assert.equal((await refreshed.json()).data.reused, true);
  assert.equal((await call(`/api/calendars/${calendar.id}/guest-status`, { headers: { cookie: guestCookie } })).status, 200);
  const invalidEmptyWish = await call(`/api/calendars/${calendar.id}/wishes`, { method: "POST", headers: { cookie: guestCookie }, body: JSON.stringify({ doorId: publicData.doors[0].id, senderName: " ", message: "No sender name", stickerId: "star", anonymous: false }) });
  assert.equal(invalidEmptyWish.status, 400);
  const invalidLongWish = await call(`/api/calendars/${calendar.id}/wishes`, { method: "POST", headers: { cookie: guestCookie }, body: JSON.stringify({ doorId: publicData.doors[0].id, senderName: "Friend", message: "x".repeat(201), stickerId: "star", anonymous: false }) });
  assert.equal(invalidLongWish.status, 400);
  assert.equal((await (await call(`/api/calendars/${calendar.id}/guest-status`, { headers: { cookie: guestCookie } })).json()).data.remaining, 3);
  const parts = guestCookie.slice(guestCookie.indexOf("=") + 1).split(".");
  const expiredCookie = `${guestCookie.slice(0, guestCookie.indexOf("=") + 1)}${parts[0]}.1.${parts[2]}`;
  assert.equal((await call(`/api/calendars/${calendar.id}/guest-status`, { headers: { cookie: expiredCookie } })).status, 401);
  const recovered = await guestSession(calendar.id, expiredCookie);
  assert.equal(recovered.status, 201);
  assert.notEqual(cookie(recovered), expiredCookie);
  const otherCalendar = await createCalendar();
  assert.equal((await call(`/api/calendars/${otherCalendar.id}/guest-status`, { headers: { cookie: guestCookie } })).status, 401);
  assert.equal((await call(`/api/calendars/${calendar.id}/owner`)).status, 403);
  assert.equal((await call(`/api/calendars/${calendar.id}/owner`, { headers: { cookie: `mw_owner_${calendar.id}=forged.signature` } })).status, 403);
  assert.equal((await call(`/api/calendars/${calendar.id}/owner`, { headers: { cookie: calendar.ownerCookie } })).status, 200);
  const shareInfo = await call(`/api/calendars/${calendar.id}/share`, { headers: { cookie: calendar.ownerCookie } });
  assert.equal(shareInfo.status, 200);
  const patched = await call(`/api/calendars/${calendar.id}/owner`, { method: "PATCH", headers: { cookie: calendar.ownerCookie }, body: JSON.stringify({ title: "Updated title" }) });
  assert.equal((await patched.json()).data.calendar.title, "Updated title");
  const crossOrigin = await call(`/api/calendars/${calendar.id}/guest-session`, { method: "POST", headers: { origin: "https://attacker.invalid" } });
  assert.equal(crossOrigin.status, 403);
  const missingOrigin = await fetch(`${base}/api/calendars/${calendar.id}/guest-session`, { method: "POST" });
  assert.equal(missingOrigin.status, 403);

  const rateLimitedCalendar = await createCalendar();
  const rateIp = "198.51.100.77";
  const sessionResults = [];
  for (let i = 0; i < 21; i++) sessionResults.push(await call(`/api/calendars/${rateLimitedCalendar.id}/guest-session`, { method: "POST", headers: { "cf-connecting-ip": rateIp } }));
  assert.equal(sessionResults[19].status, 201);
  assert.equal(sessionResults[20].status, 429);

  const targetDoor = publicData.doors[0];
  const contenders = await Promise.all([0, 1].map(async () => {
    const session = await guestSession(calendar.id);
    const sessionCookie = cookie(session);
    return { response: await sendWish(calendar.id, sessionCookie, targetDoor.id, "Secret integration wish"), sessionCookie };
  }));
  assert.deepEqual(contenders.map(item => item.response.status).sort(), [201, 409]);
  const loser = contenders.find(item => item.response.status === 409);
  const loserStatus = await call(`/api/calendars/${calendar.id}/guest-status`, { headers: { cookie: loser.sessionCookie } });
  assert.equal((await loserStatus.json()).data.remaining, 3);
  const publicAfterWish = await call(`/api/calendars/${calendar.id}`);
  const publicAfterWishText = await publicAfterWish.text();
  assert.ok(!publicAfterWishText.includes("Secret integration wish"));
  assert.ok(!publicAfterWishText.includes("Private Sender Name"));
  assert.equal(publicAfterWish.headers.get("cache-control"), "no-store, private");
  const ownerBeforeReveal = await call(`/api/calendars/${calendar.id}/owner`, { headers: { cookie: calendar.ownerCookie } });
  const ownerBeforeRevealBody = (await ownerBeforeReveal.json()).data;
  assert.equal(ownerBeforeRevealBody.doors.find(door => door.id === targetDoor.id).sender, null);
  assert.ok(!JSON.stringify(ownerBeforeRevealBody).includes("Private Sender Name"));
  const hiddenWish = await call(`/api/calendars/${calendar.id}/doors/${targetDoor.id}/revealed-wish`);
  assert.equal(hiddenWish.status, 409);
  assert.equal((await hiddenWish.json()).error.code, "not_revealed");
  assert.equal(hiddenWish.headers.get("cache-control"), "no-store, private");
  assert.equal((await call(`/api/calendars/${otherCalendar.id}/doors/${targetDoor.id}/revealed-wish`)).status, 404);
  assert.equal((await call(`/api/calendars/not-a-calendar/doors/${targetDoor.id}/revealed-wish`)).status, 404);
  const earlyCalendar = await createCalendar(new Date(Date.now() + 86400000).toISOString().slice(0, 10));
  const earlyData = (await (await call(`/api/calendars/${earlyCalendar.id}`)).json()).data;
  const earlyGuest = cookie(await guestSession(earlyCalendar.id));
  await sendWish(earlyCalendar.id, earlyGuest, earlyData.doors[0].id, "Not today");
  const earlyReveal = await call(`/api/calendars/${earlyCalendar.id}/doors/${earlyData.doors[0].id}/reveal`, { method: "POST", headers: { cookie: earlyCalendar.ownerCookie } });
  assert.equal(earlyReveal.status, 409);
  const dueCalendar = await createCalendar();
  const dueDoors = (await (await call(`/api/calendars/${dueCalendar.id}`)).json()).data.doors;
  const todayDoor = dueDoors[0];
  const eligibleGuest = cookie(await guestSession(dueCalendar.id));
  await sendWish(dueCalendar.id, eligibleGuest, todayDoor.id, "Reveal on schedule");
  const revealed = await call(`/api/calendars/${dueCalendar.id}/doors/${todayDoor.id}/reveal`, { method: "POST", headers: { cookie: dueCalendar.ownerCookie } });
  assert.equal(revealed.status, 200);
  assert.equal((await revealed.json()).data.wish.message, "Reveal on schedule");
  const repeatReveal = await call(`/api/calendars/${dueCalendar.id}/doors/${todayDoor.id}/reveal`, { method: "POST", headers: { cookie: dueCalendar.ownerCookie } });
  assert.equal(repeatReveal.status, 200);
  const sharedWishResponse = await call(`/api/calendars/${dueCalendar.id}/doors/${todayDoor.id}/revealed-wish`);
  const sharedWish = (await sharedWishResponse.json()).data;
  assert.equal(sharedWishResponse.status, 200);
  assert.equal(sharedWishResponse.headers.get("cache-control"), "no-store, private");
  assert.equal(sharedWish.doorNumber, todayDoor.day_number);
  assert.equal(sharedWish.message, "Reveal on schedule");
  assert.equal(sharedWish.senderName, "Private Sender Name");
  assert.equal(sharedWish.stickerId, "star");
  const ownerAfterReveal = (await (await call(`/api/calendars/${dueCalendar.id}/owner`, { headers: { cookie: dueCalendar.ownerCookie } })).json()).data;
  assert.equal(ownerAfterReveal.doors.find(door => door.id === todayDoor.id).sender, "Private Sender Name");
  assert.equal(ownerAfterReveal.doors.find(door => door.id === todayDoor.id).message, "Reveal on schedule");
  assert.equal((await call(`/api/calendars/${otherCalendar.id}/doors/${todayDoor.id}/revealed-wish`)).status, 404);

  const anonymousCalendar = await createCalendar();
  const anonymousDoor = (await (await call(`/api/calendars/${anonymousCalendar.id}`)).json()).data.doors[0];
  const anonymousGuest = cookie(await guestSession(anonymousCalendar.id));
  await sendWish(anonymousCalendar.id, anonymousGuest, anonymousDoor.id, "A private anonymous wish", true);
  const anonymousPublicBefore = await call(`/api/calendars/${anonymousCalendar.id}`);
  const anonymousBeforeText = await anonymousPublicBefore.text();
  assert.ok(!anonymousBeforeText.includes("Private Sender Name"));
  assert.ok(!anonymousBeforeText.includes("A private anonymous wish"));
  await call(`/api/calendars/${anonymousCalendar.id}/doors/${anonymousDoor.id}/reveal`, { method: "POST", headers: { cookie: anonymousCalendar.ownerCookie } });
  const anonymousPublicAfter = await call(`/api/calendars/${anonymousCalendar.id}/doors/${anonymousDoor.id}/revealed-wish`);
  const anonymousWish = (await anonymousPublicAfter.json()).data;
  assert.equal(anonymousWish.senderName, "Anonymous");
  assert.equal(anonymousWish.message, "A private anonymous wish");

  const quotaSession = await guestSession(calendar.id);
  const quotaCookie = cookie(quotaSession);
  const attempts = await Promise.all(publicData.doors.slice(1, 5).map(door => sendWish(calendar.id, quotaCookie, door.id, "Quota test")));
  assert.equal(attempts.filter(response => response.status === 201).length, 3);
  assert.equal(attempts.filter(response => response.status === 409).length, 1);
  const status = await call(`/api/calendars/${calendar.id}/guest-status`, { headers: { cookie: quotaCookie } });
  assert.equal((await status.json()).data.remaining, 0);
  console.log("Real local D1 integration passed: validation, 12-door initialization, guest persistence/expiry/recovery, calendar isolation, owner authorization, concurrent door claims and quota, sender/message redaction before reveal, public revealed-wish access, anonymous identity, no-store headers, and early/due/idempotent reveal.");
}
try { await main(); } finally { server.kill("SIGTERM"); }
