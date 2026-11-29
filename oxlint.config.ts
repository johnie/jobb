import { defineConfig } from "oxlint";
import antiSlop from "ultracite/oxlint/anti-slop";
import astro from "ultracite/oxlint/astro";
import core from "ultracite/oxlint/core";
import landmines from "ultracite/oxlint/landmines";
import react from "ultracite/oxlint/react";
import shadcn from "ultracite/oxlint/shadcn";
import vitest from "ultracite/oxlint/vitest";

export default defineConfig({
  env: core.env,
  extends: [core, react, astro, vitest, shadcn, landmines, antiSlop],
  ignorePatterns: [...core.ignorePatterns, "emdash-env.d.ts"],
  jsPlugins: [...shadcn.jsPlugins, ...landmines.jsPlugins],
  options: { typeAware: true },
  overrides: [
    {
      files: ["src/live.config.ts"],
      rules: { "landmines-style/no-comments": "off" },
    },
  ],
});
