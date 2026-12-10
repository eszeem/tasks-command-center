import { defineConfig, globalIgnores } from "eslint/config";
import obsidianmd from "eslint-plugin-obsidianmd";
import globals from "globals";

export default defineConfig([
  globalIgnores(["node_modules"]),
  ...obsidianmd.configs.recommended,
  {
    languageOptions: {
      parserOptions: {
        projectService: {
          allowDefaultProject: ["eslint.config.*", "main.js"],
        },
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    // main.js is the source: written by hand, loaded by Obsidian as CommonJS.
    files: ["main.js"],
    languageOptions: {
      sourceType: "commonjs",
      globals: {
        ...globals.browser,
        module: "writable",
        exports: "writable",
        require: "readonly",
      },
    },
  },
]);
