import obsidian from "eslint-plugin-obsidianmd";
import { defineConfig } from "eslint/config";

export default defineConfig(
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  ...obsidian.configs.recommended,
);
