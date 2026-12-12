import { sql } from "drizzle-orm";
import { sqliteTable, text, integer, uniqueIndex, index, foreignKey, primaryKey, check } from "drizzle-orm/sqlite-core";
export const calendars = sqliteTable("calendars", { id: text("id").primaryKey(), publicId: text("public_id").notNull().unique(), ownerHash: text("owner_hash").notNull(), ownerName: text("owner_name").notNull(), title: text("title").notNull(), themeId: text("theme_id").notNull(), timezone: text("timezone").notNull(), startDate: text("start_date").notNull(), referralCalendarId: text("referral_calendar_id"), createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`) }, t => [foreignKey({ columns: [t.referralCalendarId], foreignColumns: [t.id], name: "calendars_referral_calendar_fk" }).onDelete("set null"), index("calendars_referral_calendar").on(t.referralCalendarId)]);
export const doors = sqliteTable("doors", { id: text("id").primaryKey(), calendarId: text("calendar_id").notNull().references(() => calendars.id, { onDelete: "cascade" }), dayNumber: integer("day_number").notNull(), revealDate: text("reveal_date").notNull(), wishId: text("wish_id"), openedAt: text("opened_at") }, t => [uniqueIndex("door_day_unique").on(t.calendarId,t.dayNumber),index("doors_calendar").on(t.calendarId,t.dayNumber)]);
export const guests = sqliteTable("guests", { id: text("id").primaryKey(), calendarId: text("calendar_id").notNull().references(() => calendars.id, { onDelete: "cascade" }), createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`), expiresAt: text("expires_at") }, t => [uniqueIndex("guest_calendar_unique").on(t.id,t.calendarId)]);
export const guestSessionLimits = sqliteTable("guest_session_limits", { calendarId: text("calendar_id").notNull().references(() => calendars.id, { onDelete: "cascade" }), ipHash: text("ip_hash").notNull(), windowStartedAt: integer("window_started_at").notNull(), attempts: integer("attempts").notNull().default(0) }, t => [primaryKey({ columns: [t.calendarId,t.ipHash] })]);
export const wishes = sqliteTable("wishes", { id: text("id").primaryKey(), calendarId: text("calendar_id").notNull().references(() => calendars.id, { onDelete: "cascade" }), doorId: text("door_id").notNull().unique().references(() => doors.id, { onDelete: "cascade" }), guestId: text("guest_id").notNull(), senderName: text("sender_name"), anonymous: integer("anonymous").notNull().default(0), message: text("message").notNull(), stickerId: text("sticker_id").notNull(), createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`) }, t => [index("wishes_calendar_guest").on(t.calendarId,t.guestId),foreignKey({columns:[t.guestId,t.calendarId],foreignColumns:[guests.id,guests.calendarId]})]);
export const growthEvents = sqliteTable("growth_events", { id: text("id").primaryKey(), calendarId: text("calendar_id").notNull().references(() => calendars.id, { onDelete: "cascade" }), eventType: text("event_type").notNull(), actorType: text("actor_type").notNull(), guestId: text("guest_id").references(() => guests.id, { onDelete: "set null" }), channel: text("channel"), dedupeKey: text("dedupe_key").notNull().unique(), createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`) }, t => [index("growth_events_calendar_type_created").on(t.calendarId, t.eventType, t.createdAt), index("growth_events_calendar_channel_type").on(t.calendarId, t.channel, t.eventType), index("growth_events_calendar_guest_type").on(t.calendarId, t.guestId, t.eventType)]);
export const communityComments = sqliteTable("community_comments", {
  id: text("id").primaryKey(),
  parentId: text("parent_id"),
  displayName: text("display_name"),
  body: text("body").notNull(),
  status: text("status").notNull().default("visible"),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, t => [
  foreignKey({ columns: [t.parentId], foreignColumns: [t.id], name: "community_comments_parent_fk" }).onDelete("cascade"),
  check("community_comments_status_check", sql`${t.status} IN ('visible', 'hidden')`),
  check("community_comments_body_check", sql`length(trim(${t.body})) BETWEEN 1 AND 500`),
  check("community_comments_name_check", sql`${t.displayName} IS NULL OR length(trim(${t.displayName})) <= 40`),
  index("community_comments_public_page").on(t.status, t.parentId, t.createdAt, t.id),
  index("community_comments_replies").on(t.parentId, t.status, t.createdAt, t.id),
]);
export const communityCommentReports = sqliteTable("community_comment_reports", {
  id: text("id").primaryKey(),
  commentId: text("comment_id").notNull().references(() => communityComments.id, { onDelete: "cascade" }),
  reporterHash: text("reporter_hash").notNull(),
  reason: text("reason").notNull(),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, t => [
  check("community_comment_reports_reason_check", sql`${t.reason} IN ('spam', 'inappropriate', 'harassment', 'other')`),
  uniqueIndex("community_comment_reports_once").on(t.commentId, t.reporterHash),
  index("community_comment_reports_created").on(t.createdAt),
]);
export const communityRateLimits = sqliteTable("community_rate_limits", {
  ipHash: text("ip_hash").notNull(),
  actionType: text("action_type").notNull(),
  windowSeconds: integer("window_seconds").notNull(),
  windowStartedAt: integer("window_started_at").notNull(),
  attempts: integer("attempts").notNull().default(0),
}, t => [
  primaryKey({ columns: [t.ipHash, t.actionType, t.windowSeconds] }),
  check("community_rate_limits_action_check", sql`${t.actionType} IN ('comment', 'report')`),
  check("community_rate_limits_window_check", sql`${t.windowSeconds} IN (300, 3600)`),
  check("community_rate_limits_attempts_check", sql`${t.attempts} > 0`),
  index("community_rate_limits_window").on(t.windowStartedAt),
]);
