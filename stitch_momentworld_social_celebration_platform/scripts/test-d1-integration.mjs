import { spawn } from "node:child_process";
import { execFileSync } from "node:child_process";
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
async function createCalendar(startDate = new Date().toISOString().slice(0, 10), themeId = "midnight-gold-fireworks", referralPublicId, referralCookie) {
  const response = await call("/api/calendars", { method: "POST", headers: { "cf-connecting-ip": crypto.randomUUID(), ...(referralCookie ? { cookie: referralCookie } : {}) }, body: JSON.stringify({ ownerName: "D1 integration", title: `Phase 1 verification ${themeId}`, themeId, timezone: "UTC", startDate, ...(referralPublicId !== undefined ? { referralPublicId } : {}) }) });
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

  const growthCalendar = await createCalendar();
  const growthPublic = (await (await call(`/api/calendars/${growthCalendar.id}`)).json()).data;
  const growthDoor = growthPublic.doors[0];
  const forbiddenEvent = await call(`/api/calendars/${growthCalendar.id}/events`, { method: "POST", body: JSON.stringify({ type: "share_clicked", channel: "copy", eventId: crypto.randomUUID() }) });
  assert.equal(forbiddenEvent.status, 403);
  const repeatedClickId = crypto.randomUUID();
  const clickEvent = { type: "share_clicked", channel: "whatsapp", eventId: repeatedClickId };
  const firstClick = await call(`/api/calendars/${growthCalendar.id}/events`, { method: "POST", headers: { cookie: growthCalendar.ownerCookie }, body: JSON.stringify(clickEvent) });
  assert.equal(firstClick.status, 202);
  assert.equal((await firstClick.json()).data.recorded, true);
  const duplicateClick = await call(`/api/calendars/${growthCalendar.id}/events`, { method: "POST", headers: { cookie: growthCalendar.ownerCookie }, body: JSON.stringify(clickEvent) });
  assert.equal((await duplicateClick.json()).data.recorded, false);
  const invalidEvent = await call(`/api/calendars/${growthCalendar.id}/events`, { method: "POST", headers: { cookie: growthCalendar.ownerCookie }, body: JSON.stringify({ type: "wish_submitted", channel: "nonsense", eventId: crypto.randomUUID() }) });
  assert.equal(invalidEvent.status, 400);
  const growthGuestResponse = await call(`/api/calendars/${growthCalendar.id}/guest-session?via=email`, { method: "POST" });
  const growthGuestCookie = cookie(growthGuestResponse);
  await call(`/api/calendars/${growthCalendar.id}/guest-session?via=direct`, { method: "POST", headers: { cookie: growthGuestCookie } });
  const friendCreateEvent = await call(`/api/calendars/${growthCalendar.id}/events`, { method: "POST", headers: { cookie: growthGuestCookie }, body: JSON.stringify({ type: "friend_create_clicked", channel: "email", eventId: crypto.randomUUID() }) });
  assert.equal(friendCreateEvent.status, 202);
  const growthWish = await sendWish(growthCalendar.id, growthGuestCookie, growthDoor.id, "Growth pipeline secret");
  assert.equal(growthWish.status, 201);
  const growthReveal = await call(`/api/calendars/${growthCalendar.id}/doors/${growthDoor.id}/reveal`, { method: "POST", headers: { cookie: growthCalendar.ownerCookie } });
  assert.equal(growthReveal.status, 200);
  assert.equal((await call(`/api/calendars/${growthCalendar.id}/doors/${growthDoor.id}/reveal`, { method: "POST", headers: { cookie: growthCalendar.ownerCookie } })).status, 200);
  const referredCalendar = await createCalendar(undefined, "house", growthCalendar.id, growthGuestCookie);
  const missingGuestReferral = await createCalendar(undefined, "house", growthCalendar.id);
  const crossCalendarGuest = cookie(await guestSession(calendar.id));
  const crossGuestReferral = await createCalendar(undefined, "house", growthCalendar.id, crossCalendarGuest);
  const forgedGuest = `mw_guest_${growthCalendar.id}=forged.guest.cookie`;
  const forgedGuestReferral = await createCalendar(undefined, "house", growthCalendar.id, forgedGuest);
  const invalidIdReferral = await createCalendar(undefined, "house", "not-a-public-id");
  const nonexistentReferral = await createCalendar(undefined, "house", "0".repeat(32));
  const plainCalendar = await createCalendar(undefined, "house");
  const growthOwner = (await (await call(`/api/calendars/${growthCalendar.id}/owner`, { headers: { cookie: growthCalendar.ownerCookie } })).json()).data;
  const growthMetricsResponse = await call(`/api/calendars/${growthCalendar.id}/analytics`, { headers: { cookie: growthCalendar.ownerCookie } });
  assert.equal(growthMetricsResponse.status, 200);
  const growthMetrics = (await growthMetricsResponse.json()).data;
  assert.deepEqual(growthMetrics.metrics, { shareClicks: 1, uniqueFriends: 1, wishesReceived: 1, wishesRevealed: 1, friendCreateClicks: 1, referredCalendars: 1 });
  assert.equal(growthMetrics.channels.whatsapp.shareClicks, 1);
  assert.equal(growthMetrics.channels.email.uniqueFriends, 1);
  assert.deepEqual(growthMetrics.conversions, { shareToVisit: 100, visitToWish: 100, visitToCalendar: 100 });
  assert.ok(!JSON.stringify(growthMetrics).includes(growthGuestCookie));
  assert.ok(!JSON.stringify(growthMetrics).includes("Growth pipeline secret"));
  const unauthorizedAnalytics = await call(`/api/calendars/${growthCalendar.id}/analytics`);
  assert.equal(unauthorizedAnalytics.status, 403);
  const referredOwner = (await (await call(`/api/calendars/${referredCalendar.id}/owner`, { headers: { cookie: referredCalendar.ownerCookie } })).json()).data;
  assert.equal(referredOwner.calendar.referral_calendar_id, growthOwner.calendar.id);
  for (const untrusted of [missingGuestReferral, crossGuestReferral, forgedGuestReferral, invalidIdReferral, nonexistentReferral, plainCalendar]) {
    const owner = (await (await call(`/api/calendars/${untrusted.id}/owner`, { headers: { cookie: untrusted.ownerCookie } })).json()).data;
    assert.equal(owner.calendar.referral_calendar_id, null, "an invalid or unauthenticated referral must not be attributed");
  }
  const emptyAnalyticsResponse = await call(`/api/calendars/${plainCalendar.id}/analytics`, { headers: { cookie: plainCalendar.ownerCookie } });
  assert.equal(emptyAnalyticsResponse.status, 200);
  const emptyAnalytics = (await emptyAnalyticsResponse.json()).data;
  assert.deepEqual(emptyAnalytics.conversions, { shareToVisit: 0, visitToWish: 0, visitToCalendar: 0 });
  assert.ok(Object.values(emptyAnalytics.metrics).every(value => Number.isFinite(value)));
  assert.ok(!JSON.stringify(emptyAnalytics).includes("guest_id"));
  const partyResponse = await call(`/party/${growthCalendar.id}`);
  assert.equal(partyResponse.status, 200);
  const partyHtml = await partyResponse.text();
  assert.match(partyHtml, /D1 integration invited you to Phase 1 verification midnight-gold-fireworks \| WishSpark/);
  assert.match(partyHtml, /og:image:width" content="1200"/);
  assert.match(partyHtml, /og:image:height" content="630"/);
  assert.equal(partyResponse.headers.get("x-robots-tag"), "noindex, nofollow, noarchive");
  assert.equal(partyResponse.headers.get("cache-control"), "private, no-store");
  assert.ok(!partyHtml.includes("Growth pipeline secret"));

  const communityIp = () => `2001:db8::${crypto.randomUUID()}`;
  const postCommunity = (body, ip = communityIp(), headers = {}) => call("/api/community/comments", {
    method: "POST",
    headers: { "cf-connecting-ip": ip, ...headers },
    body: JSON.stringify(body),
  });
  const communityOriginDenied = await call("/api/community/comments", { method: "POST", headers: { origin: "https://attacker.example" }, body: JSON.stringify({ body: "bad origin" }) });
  assert.equal(communityOriginDenied.status, 403);
  const communityTypeDenied = await call("/api/community/comments", { method: "POST", headers: { "content-type": "text/plain" }, body: "not json" });
  assert.equal(communityTypeDenied.status, 415);
  const emptyCommunityBody = await postCommunity({ body: "   " });
  assert.equal(emptyCommunityBody.status, 400);
  const longCommunityBody = await postCommunity({ body: "x".repeat(501) });
  assert.equal(longCommunityBody.status, 400);
  const longCommunityName = await postCommunity({ displayName: "x".repeat(41), body: "too long name" });
  assert.equal(longCommunityName.status, 400);
  const honeypotText = `honeypot-${crypto.randomUUID()}`;
  const honeypot = await postCommunity({ body: honeypotText, website: "https://bot.example" });
  assert.equal(honeypot.status, 400);

  const communityRootResponse = await postCommunity({ body: `public-root-${crypto.randomUUID()}` });
  assert.equal(communityRootResponse.status, 201);
  const communityRootEnvelope = await communityRootResponse.json();
  const communityRoot = communityRootEnvelope.data.comment;
  assert.equal(communityRoot.displayName, "Anonymous");
  assert.ok(!JSON.stringify(communityRootEnvelope).includes("2001:db8::"));
  assert.equal(communityRootResponse.headers.get("cache-control"), "no-store, private");
  const namedCommunityRootResponse = await postCommunity({ displayName: "Ava", body: `named-root-${crypto.randomUUID()}` });
  assert.equal(namedCommunityRootResponse.status, 201);
  const namedCommunityRoot = (await namedCommunityRootResponse.json()).data.comment;
  assert.equal(namedCommunityRoot.displayName, "Ava");
  const communityReplyResponse = await postCommunity({ displayName: "Sam", body: `reply-${crypto.randomUUID()}`, parentId: communityRoot.id });
  assert.equal(communityReplyResponse.status, 201);
  const communityReply = (await communityReplyResponse.json()).data.comment;
  assert.equal(communityReply.parentId, communityRoot.id);
  assert.equal((await postCommunity({ body: "reply to missing", parentId: crypto.randomUUID() })).status, 404);
  assert.equal((await postCommunity({ body: "nested reply", parentId: communityReply.id })).status, 400);

  const reportIp = communityIp();
  const reportPath = `/api/community/comments/${communityRoot.id}/report`;
  const reportOnce = await call(reportPath, { method: "POST", headers: { "cf-connecting-ip": reportIp }, body: JSON.stringify({ reason: "spam" }) });
  assert.equal(reportOnce.status, 201);
  assert.equal((await reportOnce.json()).data.reported, true);
  const reportTwice = await call(reportPath, { method: "POST", headers: { "cf-connecting-ip": reportIp }, body: JSON.stringify({ reason: "other" }) });
  assert.equal(reportTwice.status, 200);
  assert.equal((await reportTwice.json()).data.alreadyReported, true);
  assert.equal((await call(reportPath, { method: "POST", body: JSON.stringify({ reason: "fake-reason" }) })).status, 400);
  assert.equal((await call(`/api/community/comments/${crypto.randomUUID()}/report`, { method: "POST", body: JSON.stringify({ reason: "spam" }) })).status, 404);

  const reportTargets = [];
  for (let index = 0; index < 11; index += 1) {
    const targetResponse = await postCommunity({ body: `report-limit-target-${index}-${crypto.randomUUID()}` });
    assert.equal(targetResponse.status, 201);
    reportTargets.push((await targetResponse.json()).data.comment.id);
  }
  const hourlyReportIp = communityIp();
  for (const targetId of reportTargets.slice(0, 10)) {
    const response = await call(`/api/community/comments/${targetId}/report`, { method: "POST", headers: { "cf-connecting-ip": hourlyReportIp }, body: JSON.stringify({ reason: "spam" }) });
    assert.equal(response.status, 201);
  }
  const eleventhReport = await call(`/api/community/comments/${reportTargets[10]}/report`, { method: "POST", headers: { "cf-connecting-ip": hourlyReportIp }, body: JSON.stringify({ reason: "spam" }) });
  assert.equal(eleventhReport.status, 429);

  const commentLimitIp = communityIp();
  for (let index = 0; index < 5; index += 1) assert.equal((await postCommunity({ body: `comment-limit-${index}-${crypto.randomUUID()}` }, commentLimitIp)).status, 201);
  assert.equal((await postCommunity({ body: `comment-limit-exceeded-${crypto.randomUUID()}` }, commentLimitIp)).status, 429);

  const firstCommunityPageResponse = await call("/api/community/comments?limit=10");
  assert.equal(firstCommunityPageResponse.status, 200);
  assert.equal(firstCommunityPageResponse.headers.get("cache-control"), "no-store, private");
  const firstCommunityPage = (await firstCommunityPageResponse.json()).data;
  assert.equal(firstCommunityPage.comments.length, 10);
  assert.ok(firstCommunityPage.nextCursor);
  const secondCommunityPage = (await (await call(`/api/community/comments?limit=10&cursor=${encodeURIComponent(firstCommunityPage.nextCursor)}`)).json()).data;
  const pagedIds = [...firstCommunityPage.comments, ...secondCommunityPage.comments].map(comment => comment.id);
  assert.equal(new Set(pagedIds).size, pagedIds.length, "keyset pagination must not repeat a comment across pages");
  assert.equal((await call("/api/community/comments?limit=11")).status, 400);
  assert.equal((await call("/api/community/comments?cursor=invalid-cursor")).status, 400);

  execFileSync("npx", ["wrangler", "d1", "execute", "momentworld", "--local", "--command", `UPDATE community_comments SET status='hidden' WHERE id='${communityRoot.id}'`], { stdio: "ignore" });
  const pageAfterHide = (await (await call("/api/community/comments?limit=10")).json()).data;
  assert.ok(!JSON.stringify(pageAfterHide).includes(communityRoot.body));
  assert.ok(!pageAfterHide.comments.some(comment => comment.id === communityRoot.id));
  assert.equal((await postCommunity({ body: "reply to hidden", parentId: communityRoot.id })).status, 404);
  assert.equal((await call(`/api/community/comments/${communityRoot.id}/report`, { method: "POST", body: JSON.stringify({ reason: "spam" }) })).status, 404);
  assert.ok(!JSON.stringify(pageAfterHide).includes("reporter_hash"));

  const ogAsset = await call("/assets/og/midnight-gold-fireworks.jpg");
  assert.equal(ogAsset.status, 200);
  console.log("Real local D1 integration passed: existing calendar security and quota regressions; public community validation, anonymous and named comments, one-level replies, stable cursor pages, duplicate/private reports, hourly/daily rate limits, honeypot, Origin/content-type checks, and hidden-content isolation; growth and reveal pipelines.");
}
try { await main(); } finally { server.kill("SIGTERM"); }
