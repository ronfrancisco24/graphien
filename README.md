# Graphien

A daily writing-practice desktop companion. Pick what to write and for how long, write in a focused editor (with optional vim mode), and build a library of pieces you can revisit and revise. Practice modes cover essays, articles, stories, book chapters, persuasive and technical writing, and there is a vocabulary-expansion mode.

Built with Tauri 2, React, TypeScript, CodeMirror 6 and SQLite. All writing stays on your machine.

**Status:** Phase 0 (scaffold). See [`docs/roadmap.md`](docs/roadmap.md).

## Prerequisites

- Node.js 20+
- Rust (stable), via [rustup](https://rustup.rs)
- Linux (Debian/Ubuntu):
  ```bash
  sudo apt install libwebkit2gtk-4.1-dev build-essential curl wget file \
    libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev pkg-config
  ```
- Windows: WebView2 (preinstalled on 10/11) and MSVC build tools. macOS: Xcode command line tools.

## Develop

```bash
npm install
npm run tauri dev     # desktop app with hot reload
npm run dev           # frontend only, in a browser (in-memory database)
npm test              # unit tests
npm run test:e2e      # browser end-to-end tests (run `npx playwright install chromium` once)
npm run lint && npm run typecheck
```

## Build

```bash
npm run tauri build   # installers in src-tauri/target/release/bundle/
```

Signed release builds with auto-update come from CI when a version tag is pushed; see [Releasing](docs/releasing.md).

## Docs

- [Vision](docs/vision.md): goals and how features map to the 12 writing principles
- [Features](docs/features.md)
- [Architecture](docs/architecture.md)
- [Data model](docs/data-model.md)
- [Roadmap](docs/roadmap.md)
