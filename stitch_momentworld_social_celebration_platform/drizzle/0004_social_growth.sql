ALTER TABLE calendars ADD COLUMN referral_calendar_id TEXT REFERENCES calendars(id) ON DELETE SET NULL;
CREATE INDEX calendars_referral_calendar ON calendars(referral_calendar_id);

CREATE TABLE growth_events (
  id TEXT PRIMARY KEY,
  calendar_id TEXT NOT NULL REFERENCES calendars(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL CHECK (event_type IN ('calendar_created','share_clicked','friend_visited','wish_submitted','wish_revealed','friend_create_clicked')),
  actor_type TEXT NOT NULL CHECK (actor_type IN ('owner','guest','system')),
  guest_id TEXT REFERENCES guests(id) ON DELETE SET NULL,
  channel TEXT CHECK (channel IS NULL OR channel IN ('copy','whatsapp','email','native','direct')),
  dedupe_key TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX growth_events_calendar_type_created ON growth_events(calendar_id,event_type,created_at);
CREATE INDEX growth_events_calendar_channel_type ON growth_events(calendar_id,channel,event_type);
CREATE INDEX growth_events_calendar_guest_type ON growth_events(calendar_id,guest_id,event_type);
