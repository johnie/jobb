import { fileURLToPath } from "node:url";

import cloudflare from "@astrojs/cloudflare";
import react from "@astrojs/react";
import { d1, r2 } from "@emdash-cms/cloudflare";
import { defineConfig, fontProviders } from "astro/config";
import emdash from "emdash/astro";
import { Features } from "lightningcss";

const preserveNativeColorScheme = { exclude: Features.LightDark };

export default defineConfig({
  output: "server",
  adapter: cloudflare(),
  i18n: {
    defaultLocale: "sv",
    locales: ["sv"],
  },
  redirects: {
    "/tjanster": "/#lediga-tjanster",
    "/tjanster/[slug]": "/jobb/[slug]",
    "/sidor/[slug]": "/[slug]",
  },
  image: {
    layout: "constrained",
    responsiveStyles: true,
  },
  vite: {
    css: { lightningcss: preserveNativeColorScheme },
  },
  integrations: [
    react(),
    emdash({
      database: d1({ binding: "DB", session: "auto", coalesce: true }),
      storage: r2({ binding: "MEDIA" }),
      plugins: [
        {
          id: "ansokningar",
          version: "0.1.0",
          format: "native",
          entrypoint: fileURLToPath(
            new URL("src/plugins/ansokningar.ts", import.meta.url)
          ),
          options: {},
        },
      ],
    }),
  ],
  fonts: [
    {
      provider: fontProviders.google(),
      name: "Geist",
      cssVariable: "--font-body",
      weights: [400, 500, 600, 700],
      styles: ["normal", "italic"],
      fallbacks: ["sans-serif"],
    },
    {
      provider: fontProviders.local(),
      name: "Geist Serif",
      cssVariable: "--font-serif",
      fallbacks: ["Georgia", "serif"],
      options: {
        variants: [
          {
            src: ["./src/assets/fonts/GeistSerif-Regular.woff2"],
            weight: 400,
            style: "normal",
          },
        ],
      },
    },
    {
      provider: fontProviders.google(),
      name: "Geist Mono",
      cssVariable: "--font-mono",
      weights: [400, 500],
      fallbacks: ["monospace"],
    },
  ],
  devToolbar: { enabled: false },
});
