import { defineConfig } from "@playwright/test";

// E2E runs the frontend in a browser (in-memory SQLite WASM adapter), not the Tauri shell.
// Always starts a fresh dev server: a leftover one can serve stale modules.
export default defineConfig({
  testDir: "tests/e2e",
  use: { baseURL: "http://localhost:1420" },
  webServer: { command: "npm run dev", url: "http://localhost:1420", reuseExistingServer: false },
});
