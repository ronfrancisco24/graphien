-- Allow more than one draft: 'current' for the in-progress session, and
-- 'edit:<piece id>' for unsaved edits to a piece. SQLite can't drop a CHECK
-- constraint, so the table is rebuilt.

CREATE TABLE drafts_new (
  id TEXT PRIMARY KEY,
  session_setup_json TEXT NOT NULL,
  body TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
INSERT INTO drafts_new (id, session_setup_json, body, updated_at)
  SELECT id, session_setup_json, body, updated_at FROM drafts;
DROP TABLE drafts;
ALTER TABLE drafts_new RENAME TO drafts;
