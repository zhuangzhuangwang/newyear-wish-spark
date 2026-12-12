import { describe, it, expect } from "vitest";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
const files = ["../drizzle/0001_initial.sql", "../drizzle/0002_guest_expiry_and_rate_limit.sql", "../drizzle/0003_replace_legacy_themes.sql", "../drizzle/0004_social_growth.sql", "../drizzle/0005_community_comments.sql"];
const migrations = files.map(file => readFileSync(new URL(file, import.meta.url), "utf8"));
function migratedDb() { const db = new DatabaseSync(":memory:"); db.exec("PRAGMA foreign_keys=ON"); for (const migration of migrations) db.exec(migration); return db; }
describe("D1 schema migrations", () => {
  it("moves legacy calendar themes onto the supported replacements", () => {
    const db = new DatabaseSync(":memory:");
    db.exec("PRAGMA foreign_keys=ON");
    db.exec(migrations[0]);
    db.exec(migrations[1]);
    db.exec("INSERT INTO calendars(id,public_id,owner_hash,owner_name,title,theme_id,timezone,start_date) VALUES('a','pa','ha','owner','new year','ny','UTC','2026-12-20'),('b','pb','hb','owner','valentine','valentine','UTC','2026-12-20')");
    db.exec(migrations[2]);
    const themes = db.prepare("SELECT theme_id FROM calendars ORDER BY id").all().map(row => (row as { theme_id: string }).theme_id);
    expect(themes).toEqual(["midnight-gold-fireworks", "wish-lantern-garden"]);
    db.close();
  });
  it("creates tables, indexes, session expiry, and rate limits", () => {
    const db = migratedDb();
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").all().map(row => (row as { name: string }).name);
    expect(tables).toEqual(["calendars", "community_comment_reports", "community_comments", "community_rate_limits", "doors", "growth_events", "guest_session_limits", "guests", "wishes"]);
    const cols = db.prepare("PRAGMA table_info(guests)").all().map(row => (row as { name: string }).name);
    expect(cols).toContain("expires_at");
    const indexes = db.prepare("SELECT name FROM sqlite_master WHERE type='index'").all().map(row => (row as { name: string }).name);
    expect(indexes).toContain("sqlite_autoindex_doors_2"); expect(indexes).toContain("sqlite_autoindex_wishes_2"); expect(indexes).toContain("wishes_calendar_guest");
    db.close();
  });
  it("preserves referral integrity and deduplicates bounded growth events", () => {
    const db = migratedDb();
    db.exec("INSERT INTO calendars(id,public_id,owner_hash,owner_name,title,theme_id,timezone,start_date) VALUES('source','ps','hs','host','source','house','UTC','2026-12-11'),('child','pc','hc','friend','child','house','UTC','2026-12-11'); UPDATE calendars SET referral_calendar_id='source' WHERE id='child'; INSERT INTO guests(id,calendar_id,expires_at) VALUES('guest','source',datetime('now','+1 day')); INSERT INTO growth_events(id,calendar_id,event_type,actor_type,guest_id,channel,dedupe_key) VALUES('event','source','friend_visited','guest','guest','whatsapp','visited:guest');");
    expect(() => db.exec("INSERT INTO calendars(id,public_id,owner_hash,owner_name,title,theme_id,timezone,start_date,referral_calendar_id) VALUES('bad','pb','hb','host','bad','house','UTC','2026-12-11','missing')")).toThrow();
    expect(() => db.exec("INSERT INTO growth_events(id,calendar_id,event_type,actor_type,channel,dedupe_key) VALUES('duplicate','source','share_clicked','owner','email','visited:guest')")).toThrow();
    const referred = db.prepare("SELECT COUNT(*) AS count FROM calendars WHERE referral_calendar_id='source'").get() as { count: number };
    expect(referred.count).toBe(1);
    db.close();
  });
  it("enforces one wish per door and guest/calendar relation", () => {
    const db = migratedDb();
    db.exec("INSERT INTO calendars(id,public_id,owner_hash,owner_name,title,theme_id,timezone,start_date) VALUES('c','p','h','owner','title','ny','UTC','2026-12-20'); INSERT INTO guests(id,calendar_id,expires_at) VALUES('g','c',datetime('now','+1 day')); INSERT INTO doors(id,calendar_id,day_number,reveal_date) VALUES('d','c',1,'2026-12-20'); INSERT INTO wishes(id,calendar_id,door_id,guest_id,message,sticker_id) VALUES('w','c','d','g','hello','star')");
    expect(() => db.exec("INSERT INTO wishes(id,calendar_id,door_id,guest_id,message,sticker_id) VALUES('w2','c','d','g','again','star')")).toThrow();
    expect(() => db.exec("INSERT INTO wishes(id,calendar_id,door_id,guest_id,message,sticker_id) VALUES('w3','c','d2','missing','x','star')")).toThrow(); db.close();
  });

  it("enforces visible root-only replies, comment constraints, and unique private reports", () => {
    const db = migratedDb();
    db.exec("INSERT INTO community_comments(id,display_name,body) VALUES('root-00000000000000000000000000000001','Ava','A public question'); INSERT INTO community_comments(id,parent_id,body) VALUES('reply-000000000000000000000000000001','root-00000000000000000000000000000001','A reply')");
    expect(() => db.exec("INSERT INTO community_comments(id,parent_id,body) VALUES('reply2-00000000000000000000000000001','reply-000000000000000000000000000001','nested reply')")).toThrow();
    db.exec("UPDATE community_comments SET status='hidden' WHERE id='root-00000000000000000000000000000001'");
    expect(() => db.exec("INSERT INTO community_comments(id,parent_id,body) VALUES('reply3-00000000000000000000000000001','root-00000000000000000000000000000001','reply to hidden')")).toThrow();
    expect(() => db.exec("INSERT INTO community_comments(id,body,status) VALUES('invalid','   ','public')")).toThrow();
    expect(() => db.exec("INSERT INTO community_comments(id,body,status) VALUES('invalid2','hello','removed')")).toThrow();
    db.exec("INSERT INTO community_comment_reports(id,comment_id,reporter_hash,reason) VALUES('report1','reply-000000000000000000000000000001','salted-hash','spam')");
    expect(() => db.exec("INSERT INTO community_comment_reports(id,comment_id,reporter_hash,reason) VALUES('report2','reply-000000000000000000000000000001','salted-hash','other')")).toThrow();
    expect(() => db.exec("INSERT INTO community_comment_reports(id,comment_id,reporter_hash,reason) VALUES('report3','reply-000000000000000000000000000001','another-hash','fraud')")).toThrow();
    const foreignKeys = db.prepare("PRAGMA foreign_key_list(community_comments)").all();
    expect(foreignKeys.some(row => (row as { table: string }).table === "community_comments")).toBe(true);
    db.close();
  });
});
