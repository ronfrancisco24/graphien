# CLAUDE.md

Guidance for Claude Code when working in this repository.

## What this project is

**Graphien** (from Greek *graphein*, "to write") is a daily writing-practice **desktop companion app** (native executable built with Tauri). The user sets what to write and for how long, writes in a focused editor, and builds a long-term library of pieces they can revisit and revise. It exposes the writer to many forms (essays, book chapters, articles, persuasive and technical writing, stories) and includes a vocabulary-expansion mode.

The product is built around twelve writing-improvement principles (read regularly, write daily, seek feedback, study grammar and style, edit and revise, expand vocabulary, read writing guides, write with purpose, practice different types of writing, set goals, learn from feedback, read craft books). Every feature should serve at least one of them. See `docs/vision.md` for the mapping.

## Status

Phases 0–3 are done: the daily session loop, library with revisions and diffs, vim editor (with strict mode), streaks, backup/export, themes, desktop tray/hotkeys/backups/reminders/autostart, all 12 modes with a rotation scheduler, projects, vocabulary practice with spaced review, warm-ups and overused words, style lessons and checks, feedback items, patterns and sharing, the reading log, read-then-write sessions, goals and stats, session presets, focus/typewriter mode, the Markdown mirror, opt-in online features (dictionary lookup, AI feedback with the key in the OS keychain) and signed auto-updates. Only optional sync remains undesigned (`docs/roadmap.md`). The plan lives in `docs/`:

| Doc | Purpose |
|---|---|
| `docs/vision.md` | Goals, non-goals, how features map to the 12 principles |
| `docs/features.md` | Feature specs: sessions, practice modes, library & revisions, vocabulary, goals, reading, feedback |
| `docs/architecture.md` | Tech stack, folder layout, key technical decisions |
| `docs/data-model.md` | Entities, fields, relationships, storage |
| `docs/roadmap.md` | Phased milestones with acceptance criteria |
| `docs/releasing.md` | Signing keys, CI release workflow, publishing updates |

Read the relevant doc before implementing a feature. If an implementation must diverge from a doc, update the doc in the same change.

## Tech stack (planned)

- **Tauri 2**: native desktop shell (Rust core in `src-tauri/`), packaged as AppImage/.deb, .msi/.exe, .dmg
- **Vite + React + TypeScript** (strict mode) for the UI
- **CodeMirror 6** + `@replit/codemirror-vim` for the editor, with toggleable vim mode
- **SQLite** via `tauri-plugin-sql` for local-first storage: the user's writing never leaves the device unless they export or opt in to AI feedback
- **Tailwind CSS** for styling
- **Vitest** + **React Testing Library** for tests; **Playwright** for a few end-to-end flows
- Optional, later: Claude API for AI feedback (opt-in, user-supplied API key)

## Commands

```bash
npm install          # install dependencies
npm run tauri dev    # run the desktop app with hot reload
npm run tauri build  # build installers into src-tauri/target/release/bundle/
npm run dev          # frontend only in a browser (no Tauri APIs; in-memory SQLite, reset on reload)
npm run test         # unit tests (Vitest)
npm run test:e2e     # end-to-end tests (Playwright; starts its own dev server on :1430, so it can run alongside `tauri dev`)
npm run lint         # ESLint
npm run typecheck    # tsc --noEmit
cargo test --manifest-path src-tauri/Cargo.toml   # Rust tests
```

Update this section if the scripts change.

## Conventions

- **Two database adapters, one schema.** `src/data/adapters/tauri.ts` (real SQLite file, desktop) and `src/data/adapters/wasm.ts` (in-memory official SQLite WASM with FTS5, for `npm run dev`, unit tests and e2e). Both run the SQL in `src-tauri/migrations/`. New migrations must be registered in both `src-tauri/src/lib.rs` and `src/data/migrations.ts`.
- **Local-first.** All data goes through the repository layer in `src/data/`. Components never run SQL directly.
- **Never lose writing.** The editor autosaves (debounced, ~1s) and on blur/unload, and screens with unsaved work call `registerFlush` (`src/platform/flush.ts`) so they save before the app hides to the tray or quits. Any change touching saving, revisions or migrations needs a test.
- **Multi-statement writes use `db.batch`** (one transaction; a Rust command on desktop because the plugin's pool can't hold a transaction). Repos expose statement builders so callers can combine writes.
- **Settings** go through `useSetting` (shared across components) and are typed in `src/data/repos/settings.ts`.
- **Revisions are append-only.** Editing a finished piece creates a new `Revision`; old revisions are never mutated or silently deleted.
- **Content is data.** Prompts, practice modes, vocabulary lists and reading suggestions live in `src/content/` as typed data files, not hard-coded in components.
- **Schema changes** are new numbered SQL files in `src-tauri/migrations/`; never edit an applied migration. Log them in `docs/data-model.md`.
- **Rust stays thin**: only OS integration (tray, global shortcuts, notifications, files). App logic lives in TypeScript.
- **Vim mode** must keep working: app shortcuts use `Ctrl+Alt+…` and never capture `Esc`, `Ctrl+r`, `Ctrl+v`, `Ctrl+o`. Custom ex commands live in `src/editor/`.
- **Tauri capabilities**: grant only the permissions a feature needs (`src-tauri/capabilities/`).
- Use plain functions and hooks; no global state library unless the docs are updated to justify one.
- Keep components small; feature code lives in `src/features/<feature>/`.
- Accessibility: keyboard-operable editor and timer, visible focus states, respects `prefers-reduced-motion`.

## Things to avoid

- Don't send user writing to any external service without explicit, per-feature opt-in.
- Don't add accounts, servers or sync before the roadmap calls for it.
- Don't call Tauri APIs outside `src/data/` and a small `src/platform/` wrapper, so the UI can still run in a plain browser for tests.
- Don't gamify in ways that punish (e.g. wiping progress on a missed day). Streaks should allow grace days.
