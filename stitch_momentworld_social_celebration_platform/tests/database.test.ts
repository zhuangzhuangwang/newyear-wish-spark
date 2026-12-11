import { describe, it, expect } from "vitest";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
const files = ["../drizzle/0001_initial.sql", "../drizzle/0002_guest_expiry_and_rate_limit.sql", "../drizzle/0003_replace_legacy_themes.sql"];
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
    expect(tables).toEqual(["calendars", "doors", "guest_session_limits", "guests", "wishes"]);
    const cols = db.prepare("PRAGMA table_info(guests)").all().map(row => (row as { name: string }).name);
    expect(cols).toContain("expires_at");
    const indexes = db.prepare("SELECT name FROM sqlite_master WHERE type='index'").all().map(row => (row as { name: string }).name);
    expect(indexes).toContain("sqlite_autoindex_doors_2"); expect(indexes).toContain("sqlite_autoindex_wishes_2"); expect(indexes).toContain("wishes_calendar_guest");
    db.close();
  });
  it("enforces one wish per door and guest/calendar relation", () => {
    const db = migratedDb();
    db.exec("INSERT INTO calendars(id,public_id,owner_hash,owner_name,title,theme_id,timezone,start_date) VALUES('c','p','h','owner','title','ny','UTC','2026-12-20'); INSERT INTO guests(id,calendar_id,expires_at) VALUES('g','c',datetime('now','+1 day')); INSERT INTO doors(id,calendar_id,day_number,reveal_date) VALUES('d','c',1,'2026-12-20'); INSERT INTO wishes(id,calendar_id,door_id,guest_id,message,sticker_id) VALUES('w','c','d','g','hello','star')");
    expect(() => db.exec("INSERT INTO wishes(id,calendar_id,door_id,guest_id,message,sticker_id) VALUES('w2','c','d','g','again','star')")).toThrow();
    expect(() => db.exec("INSERT INTO wishes(id,calendar_id,door_id,guest_id,message,sticker_id) VALUES('w3','c','d2','missing','x','star')")).toThrow(); db.close();
  });
});
