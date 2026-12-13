import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["dist", "src-tauri/target", "playwright-report", "test-results"] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ["**/*.{ts,tsx}"],
    languageOptions: { ecmaVersion: 2022, globals: globals.browser },
    plugins: { "react-hooks": reactHooks, "react-refresh": reactRefresh },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "react-refresh/only-export-components": ["warn", { allowConstantExport: true }],
      // Components must go through src/data/repos, never the DB adapters directly.
      "no-restricted-imports": [
        "error",
        { patterns: [{ group: ["**/data/adapters/*"], message: "Use src/data/repos instead." }] },
      ],
    },
  },
  {
    files: ["src/data/**/*.ts", "src/**/*.test.{ts,tsx}"],
    rules: { "no-restricted-imports": "off" },
  },
);
