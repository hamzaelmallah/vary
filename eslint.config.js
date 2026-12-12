import js from "@eslint/js";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["dist", "dist-ssr", ".wrangler", "node_modules", "scripts/*.py"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["src/**/*.{ts,tsx,js}"],
    languageOptions: { globals: { ...globals.browser } },
    plugins: { "react-hooks": reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
    },
  },
  {
    files: ["scripts/**", "vite.config.ts", "data/**", "supabase/tests/**"],
    languageOptions: { globals: { ...globals.node } },
  },
  {
    files: ["functions/**"],
    languageOptions: { globals: { ...globals.serviceworker } },
  },
);
