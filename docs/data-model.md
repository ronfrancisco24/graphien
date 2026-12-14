# Data model

All user data is stored locally in one **SQLite** database file in the OS app-config folder (`~/.config/com.graphien.app/graphien.db` on Linux), accessed through `tauri-plugin-sql`. IDs are UUIDs (`crypto.randomUUID()`), stored as `TEXT`. Timestamps are ISO 8601 strings. Array and object fields below (e.g. `tags`, `constraint`, `usages`) are stored as JSON `TEXT` columns unless they need to be queried, in which case they get their own table.

## Entities

### Piece
A piece of writing. Its text lives in revisions.

| Field | Type | Notes |
|---|---|---|
| id | string | |
| title | string | Defaults to the first line or the prompt |
| modeId | string | → PracticeMode (content) |
| projectId | string? | → Project |
| promptText | string | Snapshot of the prompt as shown |
| audience | string | |
| purpose | string | |
| tags | string[] | |
| favorite | boolean | |
| currentRevisionId | string | → Revision |
| createdAt / updatedAt | string | |
| deletedAt | string? | Soft delete |

### Revision
Append-only snapshot of a piece's text.

| Field | Type | Notes |
|---|---|---|
| id | string | |
| pieceId | string | → Piece |
| number | number | 1, 2, 3… |
| body | string | Markdown text |
| wordCount | number | |
| sessionId | string? | Session that produced it |
| note | string? | "Tightened intro, addressed pacing feedback" |
| createdAt | string | |

### Session
One sitting of writing (new piece or revision).

| Field | Type | Notes |
|---|---|---|
| id | string | |
| kind | `"new"` \| `"revise"` | |
| pieceId | string | |
| constraint | `{ type: "time" \| "words" \| "both" \| "open"; minutes?: number; words?: number; endWhen?: "first" \| "all" }` | |
| strict | boolean | |
| startedAt / endedAt | string | |
| activeSeconds | number | Excludes pauses |
| overtimeSeconds | number | |
| wordsWritten | number | Net words added |
| vocabTargetIds | string[] | → VocabWord |
| styleLessonId | string? | → lesson (content) |
| reflection | `{ checklist: Record<string, boolean>; metPurpose?: 1\|2\|3\|4\|5; hardest?: string }` | |

### Draft
Crash recovery. `id = "current"` is the in-progress session; `id = "edit:<piece id>"` holds unsaved edits to a saved piece (its JSON holds the base revision id).

| Field | Type |
|---|---|
| id | `"current"` |
| sessionSetup | Session fields minus results |
| body | string |
| updatedAt | string |

### Project
Groups pieces, e.g. chapters of a book.

| Field | Type |
|---|---|
| id, title, description | string |
| modeId | string |
| targetWords | number? |
| deadline | string? |
| pieceOrder | string[] |
| status | `"active" \| "paused" \| "done"` |

### VocabWord

| Field | Type | Notes |
|---|---|---|
| id | string | |
| word | string | Lemma, lowercase |
| definition, partOfSpeech, example | string | |
| source | `{ kind: "manual" \| "pack" \| "reading"; ref?: string }` | |
| status | `"new" \| "practicing" \| "confident"` | |
| nextReviewAt | string | Spaced review |
| intervalDays | number | |
| usages | `{ pieceId: string; revisionId: string; natural: boolean; at: string }[]` | |

### FeedbackItem

| Field | Type | Notes |
|---|---|---|
| id | string | |
| pieceId | string | |
| revisionId | string | Revision the feedback was about |
| source | `"self" \| "person" \| "ai"` | |
| author | string? | Reviewer name |
| text | string | |
| category | string? | e.g. pacing, clarity, grammar |
| status | `"open" \| "addressed" \| "dismissed"` | |
| addressedInRevisionId | string? | |
| createdAt | string | |

### ReadingEntry

| Field | Type |
|---|---|
| id, title, author | string |
| type | `"book" \| "article" \| "essay" \| "guide" \| "craft" \| "other"` |
| status | `"want" \| "reading" \| "finished"` |
| url | string? |
| notes | string |
| takeaways | `{ id: string; text: string; pinned: boolean }[]` |
| startedAt / finishedAt | string? |

### Goal

| Field | Type |
|---|---|
| id | string |
| type | `"words" \| "sessions" \| "variety" \| "project" \| "revisions"` |
| period | `"day" \| "week" \| "month" \| "deadline"` |
| target | number |
| projectId | string? |
| deadline | string? |
| active | boolean |

Progress is **derived** from sessions, revisions and pieces at read time, not stored.

### Settings
Key–value rows, values stored as JSON. The typed list of keys and defaults is `Settings` in [`src/data/repos/settings.ts`](../src/data/repos/settings.ts):

- Appearance and editor: `appearance.theme`, `editor.font`, `editor.width`, `editor.fontSize`, **`editor.vim`**, `editor.vimDisplayLines`, `editor.relativeNumbers`, **`editor.vimrc`** (user key mappings)
- Sessions: `session.lastModeId`, `session.chime`, **`session.presets`** (saved setups: name, mode, constraint, strict, style focus), `modes.excluded` (modes the scheduler skips)
- Goals: `goals.graceDaysPerWeek`
- Desktop: `app.closeToTray`, `app.showShortcut`, `app.sessionShortcut`, `reminders.enabled`, `reminders.time` (`HH:MM`), `reminders.lastHandled` (date key)
- Data: `data.lastBackupAt`
- Online: `online.dictionary`, `ai.enabled`, `ai.model`, `updates.autoCheck`
- Markdown mirror: `mirror.folder`, `mirror.state` (never exported in backups)

Launch at login is not a setting: the OS autostart entry is the source of truth. The AI feedback API key is not a setting either: it lives in the OS keychain.

## Relationships

```
Project 1─* Piece 1─* Revision
                 1─* Session
                 1─* FeedbackItem *─1 Revision (addressedIn)
VocabWord.usages ─→ Piece/Revision
Goal ─→ Project (optional)
```

## SQLite schema (migration 001)

Migrations live in `src-tauri/migrations/` and are applied in order on startup.

The full SQL is in [`src-tauri/migrations/001_init.sql`](../src-tauri/migrations/001_init.sql); the summary below may lag behind it. Migrations run inside a transaction, so connection settings are not in them: foreign keys are on and WAL is used by default in the Rust driver (sqlx), and the in-memory WASM adapter (browser dev and tests) turns foreign keys on itself.

```sql
CREATE TABLE projects (
  id TEXT PRIMARY KEY, title TEXT NOT NULL, description TEXT, mode_id TEXT,
  target_words INTEGER, deadline TEXT, piece_order TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'active'
);

CREATE TABLE pieces (
  id TEXT PRIMARY KEY, title TEXT NOT NULL, mode_id TEXT NOT NULL,
  project_id TEXT REFERENCES projects(id), prompt_text TEXT, audience TEXT, purpose TEXT,
  favorite INTEGER NOT NULL DEFAULT 0, current_revision_id TEXT,
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL, deleted_at TEXT
);
CREATE INDEX idx_pieces_mode ON pieces(mode_id);
CREATE INDEX idx_pieces_updated ON pieces(updated_at);

CREATE TABLE piece_tags (
  piece_id TEXT NOT NULL REFERENCES pieces(id) ON DELETE CASCADE,
  tag TEXT NOT NULL, PRIMARY KEY (piece_id, tag)
);

CREATE TABLE revisions (
  id TEXT PRIMARY KEY, piece_id TEXT NOT NULL REFERENCES pieces(id) ON DELETE CASCADE,
  number INTEGER NOT NULL, body TEXT NOT NULL, word_count INTEGER NOT NULL,
  session_id TEXT, note TEXT, created_at TEXT NOT NULL,
  UNIQUE (piece_id, number)
);

-- Full-text search over each piece's current revision (kept in sync by the repo layer)
CREATE VIRTUAL TABLE pieces_fts USING fts5(piece_id UNINDEXED, title, body);

CREATE TABLE sessions (
  id TEXT PRIMARY KEY, kind TEXT NOT NULL, piece_id TEXT REFERENCES pieces(id),
  constraint_json TEXT NOT NULL, strict INTEGER NOT NULL DEFAULT 0,
  started_at TEXT NOT NULL, ended_at TEXT, active_seconds INTEGER DEFAULT 0,
  overtime_seconds INTEGER DEFAULT 0, words_written INTEGER DEFAULT 0,
  vocab_target_ids TEXT DEFAULT '[]', style_lesson_id TEXT, reflection_json TEXT
);
CREATE INDEX idx_sessions_started ON sessions(started_at);

CREATE TABLE drafts (
  id TEXT PRIMARY KEY CHECK (id = 'current'),
  session_setup_json TEXT NOT NULL, body TEXT NOT NULL, updated_at TEXT NOT NULL
);

CREATE TABLE vocab (
  id TEXT PRIMARY KEY, word TEXT NOT NULL UNIQUE, definition TEXT, part_of_speech TEXT,
  example TEXT, source_json TEXT, status TEXT NOT NULL DEFAULT 'new',
  next_review_at TEXT, interval_days INTEGER DEFAULT 1
);
CREATE TABLE vocab_usages (
  vocab_id TEXT NOT NULL REFERENCES vocab(id) ON DELETE CASCADE,
  piece_id TEXT NOT NULL, revision_id TEXT NOT NULL, natural INTEGER, at TEXT NOT NULL
);

CREATE TABLE feedback (
  id TEXT PRIMARY KEY, piece_id TEXT NOT NULL REFERENCES pieces(id) ON DELETE CASCADE,
  revision_id TEXT, source TEXT NOT NULL, author TEXT, text TEXT NOT NULL, category TEXT,
  status TEXT NOT NULL DEFAULT 'open', addressed_in_revision_id TEXT, created_at TEXT NOT NULL
);

CREATE TABLE reading (
  id TEXT PRIMARY KEY, title TEXT NOT NULL, author TEXT, type TEXT NOT NULL,
  status TEXT NOT NULL, url TEXT, notes TEXT, takeaways_json TEXT DEFAULT '[]',
  started_at TEXT, finished_at TEXT
);

CREATE TABLE goals (
  id TEXT PRIMARY KEY, type TEXT NOT NULL, period TEXT NOT NULL, target INTEGER NOT NULL,
  project_id TEXT, deadline TEXT, active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
```

## Derived values

- **Streak**: computed from distinct local dates of finished sessions, with grace days applied (`lib/streaks.ts`).
- **Full-text search**: SQLite FTS5 (`pieces_fts`), updated whenever a piece's current revision changes.

## Migrations log

| Version | Change |
|---|---|
| 001 | Initial schema |
| 002 | `drafts` allows several rows: `current` (session) and `edit:<piece id>` (unsaved edits to a piece) |
