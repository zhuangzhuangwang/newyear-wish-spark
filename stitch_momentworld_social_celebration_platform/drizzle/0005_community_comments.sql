CREATE TABLE community_comments (
  id TEXT PRIMARY KEY,
  parent_id TEXT REFERENCES community_comments(id) ON DELETE CASCADE,
  display_name TEXT CHECK (display_name IS NULL OR length(trim(display_name)) <= 40),
  body TEXT NOT NULL CHECK (length(trim(body)) BETWEEN 1 AND 500),
  status TEXT NOT NULL DEFAULT 'visible' CHECK (status IN ('visible', 'hidden')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK (parent_id IS NULL OR parent_id != id)
);

CREATE INDEX community_comments_public_page
  ON community_comments(status, parent_id, created_at DESC, id DESC);
CREATE INDEX community_comments_replies
  ON community_comments(parent_id, status, created_at ASC, id ASC);

CREATE TRIGGER community_comments_reply_parent_must_be_visible_root
BEFORE INSERT ON community_comments
WHEN NEW.parent_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM community_comments
    WHERE id = NEW.parent_id AND parent_id IS NULL AND status = 'visible'
  )
BEGIN
  SELECT RAISE(ABORT, 'reply_parent_must_be_visible_root');
END;

CREATE TABLE community_comment_reports (
  id TEXT PRIMARY KEY,
  comment_id TEXT NOT NULL REFERENCES community_comments(id) ON DELETE CASCADE,
  reporter_hash TEXT NOT NULL,
  reason TEXT NOT NULL CHECK (reason IN ('spam', 'inappropriate', 'harassment', 'other')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(comment_id, reporter_hash)
);
CREATE INDEX community_comment_reports_created ON community_comment_reports(created_at);

CREATE TABLE community_rate_limits (
  ip_hash TEXT NOT NULL,
  action_type TEXT NOT NULL CHECK (action_type IN ('comment', 'report')),
  window_seconds INTEGER NOT NULL CHECK (window_seconds IN (300, 3600)),
  window_started_at INTEGER NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts > 0),
  PRIMARY KEY(ip_hash, action_type, window_seconds)
);
CREATE INDEX community_rate_limits_window ON community_rate_limits(window_started_at);
