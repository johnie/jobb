import { defineConfig } from "oxfmt";
import preset from "ultracite/oxfmt";

export default defineConfig({
  ...preset,
  astro: true,
  sortImports: {
    groups: [
      "builtin",
      "type",
      "external",
      ["internal", "subpath"],
      ["parent", "sibling", "index"],
      "style",
      "unknown",
    ],
  },
  ignorePatterns: [
    ...(preset.ignorePatterns ?? []),
    "emdash-env.d.ts",
    "src/live.config.ts",
  ],
});
