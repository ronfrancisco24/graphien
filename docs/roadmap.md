# Roadmap

Each phase ends with something usable every day. Feature details are in `features.md`.

## Phase 0: Scaffold (done)

- Tauri 2 + Vite + React + TS (strict), Tailwind, ESLint, Prettier, Vitest, Playwright
- SQLite via `tauri-plugin-sql`, migration 001, repo layer skeleton
- CodeMirror 6 editor component with vim extension wired in
- App shell: nav (Today, Library, Vocabulary, Reading, Lessons, Goals, Settings)

**Done when:** `npm run tauri dev` opens a native window; `test`, `lint` and `typecheck` pass; `npm run tauri build` produces an AppImage/.deb on Linux.

## Phase 1: MVP, the daily loop (done)

- Session setup: mode (5 starter modes: Journal, Essay, Article, Short story, Persuasive), prompt + reroll, time/words/both/open constraint, audience and purpose
- Editor: timer, word count, autosave to draft, crash recovery, themes
- Vim mode: toggle, mode indicator, display-line `j`/`k`, Graphien ex commands (`:w`, `:wq`, `:q`, `:pause`, …), user mappings
- Desktop: tray icon, global hotkey, close to tray, single instance, data-folder backups
- Finish flow: self-review checklist and reflection, then saved as Piece + Revision 1
- Library: list, filters, search, reader view, tags, favorites, soft delete
- Edit later: reopen a piece, save as new revision
- Streak with grace days and calendar heatmap on the Today screen
- Export/import (Markdown + JSON backup)

**Done when:** the user can launch Graphien from a hotkey, write daily for a week (with or without vim), find any piece, edit it, and see both the original and the edit kept.

## Phase 2: v1, range and revision (done)

- All 12 practice modes, structure hints, model-text links
- Mode rotation scheduler + weekly Revise suggestion
- Revision history with diff; Revise session type
- Projects (book chapters / series) with continuity context
- Vocabulary mode: word bank, curated packs, in-session targets with highlighting, natural-usage rating, spaced review
- Grammar & style lessons, style focus in sessions, on-demand style checks
- Feedback items (self + person), share/export for feedback
- Reading log with takeaways and pinned reminders; curated guide and craft list
- Goals (words, sessions, variety, project, revisions) and stats page
- Saved session presets; strict mode (with vim delete operators blocked)
- Daily reminder notifications; launch at login

**Done when:** over a month, the library shows several modes, pieces with multiple revisions, a growing word bank, and goals tracked.

## Phase 3: v2, depth (done except sync)

- [x] Opt-in AI feedback via Claude API (user key in the OS keychain, preview of what's sent)
- [x] Feedback patterns ("things to work on")
- [x] Vocabulary warm-up drills, overused-word detection, dictionary lookup
- [x] Read-then-write imitation sessions
- [x] Auto-update and a CI release workflow ([releasing.md](releasing.md)); macOS signing is wired to secrets, Windows signing still needs a certificate
- [x] Markdown mirror folder
- [x] Focus/typewriter mode
- [ ] Optional sync: still to be designed (see open questions). The Markdown mirror into a synced folder covers one-way use today.

## Open questions

- ~~Should finishing early be allowed in time mode?~~ Yes: Finish is always available; the target banner and chime mark when it's met.
- Should the daily prompt be the same for everyone (seeded by date) or random per user?
- Which sync approach, if any: the Markdown mirror plus a synced folder, or a small backend?
- Which platforms to ship builds for beyond Linux (Windows, macOS)? Each needs its own CI build; macOS also needs signing.
