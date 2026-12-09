import js from "@eslint/js";
import tseslint from "typescript-eslint";
import globals from "globals";
export default tseslint.config({ ignores: ["dist/**", ".worker-dist/**", "node_modules/**"] }, js.configs.recommended, ...tseslint.configs.recommended, { files: ["**/*.{ts,tsx}", "vite.config.ts", "drizzle.config.ts"], languageOptions: { globals: { ...globals.browser, ...globals.node } }, rules: { "@typescript-eslint/no-explicit-any": "warn" } });
