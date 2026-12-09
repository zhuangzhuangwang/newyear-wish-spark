ALTER TABLE guests ADD COLUMN expires_at TEXT;
UPDATE guests SET expires_at = datetime(created_at, '+90 days') WHERE expires_at IS NULL;
CREATE TABLE guest_session_limits (
  calendar_id TEXT NOT NULL REFERENCES calendars(id) ON DELETE CASCADE,
  ip_hash TEXT NOT NULL,
  window_started_at INTEGER NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY(calendar_id, ip_hash)
);
