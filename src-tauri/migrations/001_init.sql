-- Graphien schema, migration 001.
-- Shared by the Rust side (tauri-plugin-sql) and the browser/test adapter (sql.js).
-- No PRAGMAs here: migrations run inside a transaction. Connection settings
-- (foreign_keys, WAL) are applied by each adapter.

CREATE TABLE projects (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  mode_id TEXT,
  target_words INTEGER,
  deadline TEXT,
  piece_order TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'active'
);

CREATE TABLE pieces (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  mode_id TEXT NOT NULL,
  project_id TEXT REFERENCES projects(id),
  prompt_text TEXT,
  audience TEXT,
  purpose TEXT,
  favorite INTEGER NOT NULL DEFAULT 0,
  current_revision_id TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);
CREATE INDEX idx_pieces_mode ON pieces(mode_id);
CREATE INDEX idx_pieces_updated ON pieces(updated_at);

CREATE TABLE piece_tags (
  piece_id TEXT NOT NULL REFERENCES pieces(id) ON DELETE CASCADE,
  tag TEXT NOT NULL,
  PRIMARY KEY (piece_id, tag)
);

CREATE TABLE revisions (
  id TEXT PRIMARY KEY,
  piece_id TEXT NOT NULL REFERENCES pieces(id) ON DELETE CASCADE,
  number INTEGER NOT NULL,
  body TEXT NOT NULL,
  word_count INTEGER NOT NULL,
  session_id TEXT,
  note TEXT,
  created_at TEXT NOT NULL,
  UNIQUE (piece_id, number)
);

-- Full-text search over each piece's current revision (kept in sync by the repo layer).
CREATE VIRTUAL TABLE pieces_fts USING fts5(piece_id UNINDEXED, title, body);

CREATE TABLE sessions (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  piece_id TEXT REFERENCES pieces(id),
  constraint_json TEXT NOT NULL,
  strict INTEGER NOT NULL DEFAULT 0,
  started_at TEXT NOT NULL,
  ended_at TEXT,
  active_seconds INTEGER NOT NULL DEFAULT 0,
  overtime_seconds INTEGER NOT NULL DEFAULT 0,
  words_written INTEGER NOT NULL DEFAULT 0,
  vocab_target_ids TEXT NOT NULL DEFAULT '[]',
  style_lesson_id TEXT,
  reflection_json TEXT
);
CREATE INDEX idx_sessions_started ON sessions(started_at);

CREATE TABLE drafts (
  id TEXT PRIMARY KEY CHECK (id = 'current'),
  session_setup_json TEXT NOT NULL,
  body TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE vocab (
  id TEXT PRIMARY KEY,
  word TEXT NOT NULL UNIQUE,
  definition TEXT,
  part_of_speech TEXT,
  example TEXT,
  source_json TEXT,
  status TEXT NOT NULL DEFAULT 'new',
  next_review_at TEXT,
  interval_days INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE vocab_usages (
  vocab_id TEXT NOT NULL REFERENCES vocab(id) ON DELETE CASCADE,
  piece_id TEXT NOT NULL,
  revision_id TEXT NOT NULL,
  natural INTEGER,
  at TEXT NOT NULL
);

CREATE TABLE feedback (
  id TEXT PRIMARY KEY,
  piece_id TEXT NOT NULL REFERENCES pieces(id) ON DELETE CASCADE,
  revision_id TEXT,
  source TEXT NOT NULL,
  author TEXT,
  text TEXT NOT NULL,
  category TEXT,
  status TEXT NOT NULL DEFAULT 'open',
  addressed_in_revision_id TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE reading (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  author TEXT,
  type TEXT NOT NULL,
  status TEXT NOT NULL,
  url TEXT,
  notes TEXT,
  takeaways_json TEXT NOT NULL DEFAULT '[]',
  started_at TEXT,
  finished_at TEXT
);

CREATE TABLE goals (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  period TEXT NOT NULL,
  target INTEGER NOT NULL,
  project_id TEXT,
  deadline TEXT,
  active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
