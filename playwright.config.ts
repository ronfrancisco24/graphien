import { defineConfig } from "@playwright/test";

// E2E runs the frontend in a browser (in-memory SQLite WASM adapter), not the Tauri shell.
// Uses its own port and a fresh server, so it never reuses (or collides with)
// the dev server of a running `npm run tauri dev` on 1420.
export default defineConfig({
  testDir: "tests/e2e",
  use: { baseURL: "http://localhost:1430" },
  webServer: {
    command: "npx vite --port 1430 --strictPort",
    url: "http://localhost:1430",
    reuseExistingServer: false,
  },
});
