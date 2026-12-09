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
async function createCalendar(startDate = new Date().toISOString().slice(0, 10)) {
  const response = await call("/api/calendars", { method: "POST", headers: { "cf-connecting-ip": crypto.randomUUID() }, body: JSON.stringify({ ownerName: "D1 integration", title: "Phase 1 verification", themeId: "ny", timezone: "UTC", startDate }) });
  assert.equal(response.status, 201);
  const result = await response.json();
  return { id: result.data.calendar.publicId, ownerCookie: cookie(response) };
}
async function guestSession(calendarId, existingCookie) {
  return call(`/api/calendars/${calendarId}/guest-session`, { method: "POST", headers: { ...(existingCookie ? { cookie: existingCookie } : {}), "cf-connecting-ip": crypto.randomUUID() } });
}
async function sendWish(calendarId, sessionCookie, doorId, message) {
  return call(`/api/calendars/${calendarId}/wishes`, { method: "POST", headers: { cookie: sessionCookie }, body: JSON.stringify({ doorId, senderName: "Friend", message, stickerId: "star", anonymous: false }) });
}
async function main() {
  await waitForWorker();
  const invalid = await call("/api/calendars", { method: "POST", body: JSON.stringify({ ownerName: "", title: "", themeId: "bad", timezone: "Mars/Nope", startDate: "2026-02-30" }) });
  assert.equal(invalid.status, 400);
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
  assert.ok(!(await publicAfterWish.text()).includes("Secret integration wish"));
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

  const quotaSession = await guestSession(calendar.id);
  const quotaCookie = cookie(quotaSession);
  const attempts = await Promise.all(publicData.doors.slice(1, 5).map(door => sendWish(calendar.id, quotaCookie, door.id, "Quota test")));
  assert.equal(attempts.filter(response => response.status === 201).length, 3);
  assert.equal(attempts.filter(response => response.status === 409).length, 1);
  const status = await call(`/api/calendars/${calendar.id}/guest-status`, { headers: { cookie: quotaCookie } });
  assert.equal((await status.json()).data.remaining, 0);
  console.log("Real local D1 integration passed: validation, 12-door initialization, guest persistence/expiry/recovery, calendar isolation, owner authorization, concurrent door claims and quota, secret redaction, and early/due/idempotent reveal.");
}
try { await main(); } finally { server.kill("SIGTERM"); }
