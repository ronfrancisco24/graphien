# Architecture

Graphien is a **desktop companion app**: a native executable built with Tauri, which wraps a React UI in the OS webview and uses a small Rust core.

## Decisions

| Decision | Choice | Why |
|---|---|---|
| Platform | Desktop app via **Tauri 2** | Native executable (~10 MB vs 100+ MB for Electron), low memory use, access to tray, hotkeys, notifications and the filesystem |
| UI | React + TypeScript (strict), built with Vite | Mature ecosystem, fast dev loop; Tauri serves the Vite build |
| Editor | **CodeMirror 6** + `@replit/codemirror-vim` | Built-in vim emulation (modes, motions, text objects, registers, ex commands); decorations for vocab and style highlighting |
| Storage | **SQLite** via `tauri-plugin-sql`, one file in the OS app-config folder | A real file the user can locate and back up; robust; works offline |
| Styling | Tailwind CSS | Fast to build a clean, themeable UI |
| Diffing | `diff` (jsdiff) for word-level diffs | Small and well-tested |
| Search | SQLite FTS5 over current revisions | Fast full-text search without loading everything into memory |
| Routing | React Router (memory/hash router) | Works inside the Tauri webview |
| Testing | Vitest + React Testing Library; Playwright against `vite dev` for UI flows; `cargo test` for Rust | Pure logic gets most of the tests |
| Packaging | `tauri build`: AppImage + .deb (Linux), .msi/.exe (Windows), .dmg (macOS) | One codebase for all three platforms |
| AI feedback | Claude API with a user-supplied key, behind opt-in (later) | No backend needed; the user controls cost and data |

## Desktop companion features

Provided by Tauri plugins:

| Feature | Plugin / API | Phase |
|---|---|---|
| Tray icon: today's streak, "Start session", "Open library", "Quit" | Tauri tray API | MVP |
| Global hotkey to summon the app or start a session (default `Ctrl+Alt+G`, configurable) | `tauri-plugin-global-shortcut` | MVP |
| Close to tray instead of quitting (configurable) | window events | MVP |
| Daily reminder notification at a chosen time | `tauri-plugin-notification`; the scheduler is TypeScript (`src/features/desktop/useDailyReminder.ts`), since the webview stays alive in the tray and needs the sessions to know whether you wrote | v1 |
| Launch at login | `tauri-plugin-autostart` | v1 |
| Single instance (a second launch focuses the existing window) | `tauri-plugin-single-instance` | MVP (done) |
| Export/backup to a chosen folder | `tauri-plugin-dialog` + `tauri-plugin-fs` | MVP |
| Auto-update from GitHub Releases, signature-checked, opt-in check at startup (`src/platform/updates.ts`; release steps in [releasing.md](releasing.md)) | `tauri-plugin-updater` + `tauri-plugin-process` | v2 (done) |

## Folder layout

```
graphien/
├── CLAUDE.md
├── docs/
├── src/                      # React frontend
│   ├── main.tsx
│   ├── App.tsx               # routes + layout
│   ├── content/              # static, typed content (no user data)
│   │   ├── modes/            # PracticeMode definitions + prompts
│   │   ├── vocab/            # curated vocabulary packs
│   │   ├── lessons/          # grammar & style lessons
│   │   └── reading/          # curated reading list
│   ├── data/                 # persistence layer (TS side)
│   │   ├── db.ts             # SQLite connection via tauri-plugin-sql
│   │   ├── types.ts          # entity types (see data-model.md)
│   │   └── repos/            # pieces.ts, sessions.ts, vocab.ts, goals.ts, ...
│   ├── editor/               # CodeMirror setup, vim config, ex commands, decorations
│   ├── platform/             # thin wrappers over Tauri APIs (tray, shortcuts, notifications, dialogs) with browser fallbacks
│   ├── features/
│   │   ├── session/          # setup screen, editor view, timer, reflection
│   │   ├── library/          # list, reader, revision history, diff
│   │   ├── vocabulary/
│   │   ├── goals/
│   │   ├── reading/
│   │   ├── lessons/
│   │   ├── feedback/
│   │   └── settings/
│   ├── lib/                  # pure logic, unit-tested heavily
│   │   ├── wordCount.ts
│   │   ├── stem.ts
│   │   ├── styleChecks.ts
│   │   ├── scheduler.ts
│   │   ├── spacedReview.ts
│   │   └── streaks.ts
│   └── components/
├── src-tauri/                # Rust core
│   ├── src/
│   │   ├── main.rs
│   │   ├── lib.rs            # plugins, migrations, commands
│   │   ├── db.rs             # db_batch: multi-statement transactions
│   │   └── desktop.rs        # tray, shortcuts, close to tray, backups
│   ├── migrations/           # SQL migrations (001_init.sql, ...)
│   ├── capabilities/         # Tauri permission config
│   ├── icons/
│   └── tauri.conf.json
└── tests/e2e/
```

## Layering rules

1. `components/` and `features/*` UI call **repos** in `src/data/repos/`, never SQL directly.
2. `lib/` is pure (no I/O, no React, no Tauri) so it can be unit-tested in isolation.
3. `content/` is read-only static data, imported at build time.
4. Rust stays thin: OS integration (tray, shortcuts, reminders, files). App logic lives in TypeScript.
5. Tauri capabilities grant only the permissions that are used: fs access only to the app-config folder and user-chosen export paths.

## Editor and vim

- CodeMirror 6 is the single editor for both new sessions and revisions.
- Vim mode uses `@replit/codemirror-vim` and is toggled in Settings (off by default; remembered).
- A status bar shows the vim mode (`NORMAL` / `INSERT` / `VISUAL`), word count and timer.
- Custom ex commands are registered with `Vim.defineEx` (see `features.md` §9.1).
- App-level shortcuts must not clash with vim: they use `Ctrl+Alt+…` or go through ex commands, and `Esc` is never captured by the app while vim mode is on.

## Saving and durability

- The in-progress session is written to the `drafts` table on every debounced change (~1s) and on window blur/close. On launch, an unfinished draft triggers a "Resume session?" prompt.
- Closing the window mid-session flushes the draft before hiding to tray or quitting.
- Finishing a session creates the `Piece` and its first `Revision` in one SQL transaction.
- Editing an existing piece writes a new `Revision` when the edit closes, or on `:w` / "Save revision".
- SQLite runs in WAL mode. On startup the app snapshots the DB once a day with `VACUUM INTO` to `backups/graphien-<date>.db` next to the database, keeping the last 7 (`src-tauri/src/desktop.rs`).
- Data location: the OS app-config directory chosen by `tauri-plugin-sql`, e.g. `~/.config/com.graphien.app/graphien.db` on Linux. Settings shows the path and an "Open folder" button.

## Privacy

- No analytics, no network calls by default.
- Network calls happen only for features the user turned on (dictionary lookup, AI feedback, update checks). Each shows what is sent.
- The AI feedback API key is stored in the OS keychain (macOS Keychain, Windows Credential Manager, Secret Service on Linux) through the `keyring` crate (`src-tauri/src/secrets.rs`, wrapped by `src/platform/secrets.ts`), so it never enters the database, backups or exports. In the browser build it is kept in memory only.
- Requests to the Claude API go straight from the webview through `@anthropic-ai/sdk` (`dangerouslyAllowBrowser`, acceptable because the key is the user's own and stays on their device). The CSP's `connect-src` allows only `api.dictionaryapi.dev` and `api.anthropic.com` beyond IPC.

## Build prerequisites

- Node 20+, Rust (stable, via rustup)
- Linux: `libwebkit2gtk-4.1-dev`, `build-essential`, `libssl-dev`, `libayatana-appindicator3-dev`, `librsvg2-dev`
- Windows: WebView2 (preinstalled on Windows 10/11), MSVC build tools
- macOS: Xcode command line tools
