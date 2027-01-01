import js from "@eslint/js";
import globals from "globals";

const inutilises = ["error", { caughtErrors: "all", caughtErrorsIgnorePattern: "^_" }];

export default [
  { ignores: ["dist/**", ".venv/**", ".superpowers/**", ".idea/**"] },
  js.configs.recommended,
  { rules: { "no-unused-vars": inutilises } },
  { files: ["web/*.js"], languageOptions: { globals: globals.browser } },
  {
    files: ["web/sw.js"],
    languageOptions: { globals: { ...globals.serviceworker, __PRECACHE__: "readonly" } }
  },
  {
    files: ["web/tests/**/*.js", "scripts/**/*.mjs", "socle/**/*.mjs", "eslint.config.mjs"],
    languageOptions: { globals: globals.node }
  }
];
