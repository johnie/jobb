This is an EmDash site -- a CMS built on Astro with a full admin UI.

## Commands

```bash
pnpm dev              # Start the Astro dev server
npx emdash types      # Regenerate TypeScript types from a running site
```

The admin UI is at `http://localhost:4321/_emdash/admin`.

## Key Files

| File | Purpose |
| --- | --- |
| `astro.config.mjs` | Astro config with `emdash()` integration, database, and storage |
| `src/live.config.ts` | EmDash loader registration (boilerplate -- don't modify) |
| `seed/seed.json` | Schema definition + demo content (collections, fields, taxonomies, menus, widgets) |
| `emdash-env.d.ts` | Generated types for collections (auto-regenerated on dev server start) |
| `src/layouts/base.astro` | Base layout with EmDash wiring (menus, search, page contributions) |
| `src/pages/` | Astro pages -- all server-rendered |

## Skills

Agent skills are in `.agents/skills/`. Load them when working on specific tasks:

- **building-emdash-site** -- Querying content, rendering Portable Text, schema design, seed files, site features (menus, widgets, search, SEO, comments, bylines). Start here.
- **creating-plugins** -- Building EmDash plugins with hooks, storage, admin UI, API routes, and Portable Text block types.
- **emdash-cli** -- CLI commands for content management, seeding, type generation, and visual editing flow.

## Documentation

The EmDash docs are available as an MCP server at `https://docs.emdashcms.com/mcp`. When you need to verify an API, hook, config option, field type, or pattern, call `search_docs` against the live documentation rather than relying on training-data recall. The docs reflect current behaviour; assumptions may not.

This template ships with `.mcp.json`, `.cursor/mcp.json`, and `.vscode/mcp.json` so Claude Code, Cursor, and VS Code auto-discover the docs server. Other tools (OpenCode, Windsurf, etc.) need a manual one-time setup -- see [docs.emdashcms.com/docs-mcp](https://docs.emdashcms.com/docs-mcp).

## Rules

- All content pages must be server-rendered (`output: "server"`). No `getStaticPaths()` for CMS content.
- Image fields are objects (`{ src, alt }`), not strings. Use `<Image image={...} />` from `"emdash/ui"`.
- `entry.id` is the slug (for URLs). `entry.data.id` is the database ULID (for API calls like `getEntryTerms`).
- When Astro's cache is enabled, pass content-query hints to `Astro.cache.set(cacheHint)`. Use the `WithCacheHint` variants for site settings, menus, taxonomies, and widget areas rendered by cached routes.
- Taxonomy names in queries must match the seed's `"name"` field exactly (e.g., `"category"` not `"categories"`).

## This Site

"Jobb": Swedish-only job board for personal assistant (personlig assistent) openings for Johnie Hjelm. Built from the EmDash blog template and restyled as paper and ink: a framed layout with tan hairline rails on a warm paper canvas, set in the Geist family (Serif headings, Sans text, Mono labels). Light mode is the default. All visitor-facing text is Swedish; dates format as `sv-SE` in Europe/Stockholm. The content language is Swedish too: `i18n` in `astro.config.mjs` has `sv` as the only locale, so new entries, menus and taxonomies are stored as `sv` and the page's `lang` is `sv`. Don't add a second locale or a `routing` block (prefixing the default locale breaks the admin).

## Pages

| Page | Path | What it shows |
| --- | --- | --- |
| Start | `/` | Hero ("Bli min personliga assistent": who Johnie is, what the job is, buttons, a short facts list), current postings, FAQ, filled postings ("Tidigare tjänster"), then the "Om mig" card just before the footer |
| Posting | `/jobb/[slug]` | Status, title, excerpt, image, then three columns: facts rail, body with the apply section (`#ansok`), apply card and table of contents; shared blocks and FAQ below |
| Page | `/[slug]` | Static page with optional excerpt and image (`integritetspolicy`). `om-mig` gets its own layout (`about-page.astro`): a hero with the title as a headline ("Jag har alltid sökt jobb för två"), excerpt and two buttons beside Johnie's cut-out portrait; the content as one short story without headings (a blockquote becomes a serif pull quote); then a "Nästa kapitel" band with the buttons. The breadcrumb and eyebrow say "Om mig" (`ABOUT_LABEL` in `src/lib/about.ts`) |
| Share image | `/og/[slug].png` | Generated 1200×630 PNG per posting (`workers-og`) |
| RSS | `/rss.xml` | Postings that aren't filled |
| Upload | `POST /api/ansokan` | Application form endpoint (Turnstile, rate limit, private R2, email) |
| Download | `/ansokningar/fil?key=` | Uploaded file, admins only |

`/jobb` redirects to the start page. The old paths `/tjanster/[slug]` and `/sidor/[slug]` redirect permanently to the new ones (`redirects` in `astro.config.mjs`). Sitemap and robots.txt come from EmDash.

## Schema

- `tjanster` collection: `title`, `excerpt`, `job_status` (select: `öppen`, `pausad`, `tillsatt`; `status` is a reserved slug), `featured_image`, `content` (Portable Text), `employment_type`, `location`, `hours`, `percentage` (integer), `date_posted`, `deadline` (datetime), `apply_email`, `form_enabled` (boolean).
- `faq` collection (not routable): `title` (question), `answer`, `sort_order`.
- `pages` collection: `title`, `excerpt`, `featured_image`, `content`. The `om-mig` page (`ABOUT_SLUG` in `src/lib/about.ts`) feeds the "Om mig" card on the start page and under postings. Its `featured_image` is not shown: the card and the page use the portrait instead.
- Widget areas: `tjanst` (content widgets rendered under every posting: employer and hiring requirements) and `footer` (the "Om sajten" text, set in Geist Serif as the footer's statement).
- Single `primary` menu (Lediga tjänster, Vanliga frågor, Om mig).

A posting's state comes from `getJobState()` in `src/lib/jobs.ts`: `tillsatt` → closed, `pausad` → paused, an `öppen` posting past its deadline → expired (email button becomes "Skicka spontanansökan", upload form hidden, no JobPosting JSON-LD), otherwise open. The upload form shows only when the posting is open, `form_enabled` is on, and both Turnstile keys are set.

The posting with slug `spontanansokan` (`SPONTANEOUS_SLUG` in `src/lib/jobs.ts`) is the standing spontaneous application: open, no deadline, no percentage, no image. The start page doesn't give it a full card: a small box under the openings shows a "Spontanansökan" label, the entry's excerpt and a link to it, and when there are no openings the empty state's button links there instead. Its page gets no JobPosting JSON-LD, because Google only allows that markup for actual openings.

Applications live in the private R2 bucket `APPLICATIONS` under `ansokningar/<id>/`. The native plugin in `src/plugins/ansokningar.ts` lists them in the admin (Block Kit page "Ansökningar") and deletes them after the configured number of months (default 6) with a daily cron. Never put applicant files in the public `MEDIA` bucket.

Site settings have `title` and `tagline`. The title renders in the header and the footer; the browser tab, share metadata and RSS feed use it with Johnie's name appended (`documentTitle` from `resolveBlogSiteIdentity()`: "Jobb | Johnie Hjelm", pages as "Sida | Jobb | Johnie Hjelm"). The tagline is the start page's meta description and the RSS feed's description, and isn't shown on the page. The start page hero doesn't use either: its heading, lead and facts list (employer, experience, age, response time) are written in `src/pages/index.astro`, and the eyebrow counts the open postings. Keep the facts in step with the `tjanst` widget area and the FAQ.

The favicon is Johnie's mark in ink on a square paper tile, generated from `src/lib/logo.ts` by `src/lib/favicon.ts` and prerendered as `/favicon/light.svg`, `/favicon/dark.svg` and `/favicon/system.svg` (the last follows the OS with `prefers-color-scheme`). `base.astro` swaps the `#favicon` link to match the theme switcher, both on load and on click. A favicon uploaded in the site settings replaces it.

## Visual character

The palette is paper and ink: a warm paper canvas (`--color-bg`, `#f3efe6`), slightly lighter paper surfaces (`--color-surface`), tan hairlines (`--color-border`), and warm near-black ink. `--color-brand` is ink too -- it drives buttons, links, and focus rings. The palette lives in `src/styles/theme.css`.

The design follows [johnie/skills](https://github.com/johnie/skills) (skills.johnie.se), on this site's paper palette: Geist Serif headings, Geist text, Geist Mono for brand, labels and footer links, no border radius and no shadows.

The logo is Johnie's mark from johnie.se: path data in `src/lib/logo.ts`, rendered by `src/components/logo.astro` in ink (`currentColor`) at 1.25rem. The header is 56px (`--nav-height`) and opens with a breadcrumb in Geist Mono at the small size: `logo / jobb`, then `/ <page>` on postings and pages (the `crumbs` prop on `base.astro`; the last crumb is the current page and truncates). Below the start page `jobb` turns muted; on phones only the logo and the current page show. The menu sits on the right as plain muted links, 24px apart, with the current page in ink; no pills. The footer has two bands: the `footer` widget area as a serif statement beside "Navigera" (the primary menu) and "Kontakt" (`DEFAULT_APPLY_EMAIL` and the RSS feed) in small muted mono, then a bottom bar with Johnie's mark alone (linking to johnie.se), the year and the Integritetspolicy link on the left and the theme switcher on the right. The share image uses the `logo / jobb` lockup. A logo uploaded in the site settings replaces the mark and the site name in the header.

The employer's logo (ENKV assistans) lives as path data in `src/lib/enkv-logo.ts` and renders through `src/components/enkv-logo.astro` in `currentColor`, so set its colour with CSS `color`. It has three crops via `variant`: `full` (butterfly, ENKV, rule and "personlig assistans"; needs about 11rem of width for the tagline to stay legible), `wordmark` (butterfly and ENKV) and `mark` (butterfly alone). Pass `label` when the logo needs an accessible name. It appears in two places, in ink or muted, never in a colour of its own, and both link to enkv.se: the `wordmark` as the last fact in a posting's facts rail, and the `wordmark` under the footer statement, muted until hover. The start page hero doesn't show it.

The site renders light unless the visitor picks otherwise: `:root` has `color-scheme: light`, and the footer switcher adds `.dark` or `.system` (follow the OS) and stores the choice in the `theme` cookie. Dark mode is the same paper at night, defined alongside the light values with `light-dark()`.

Every page sits in a frame: two hairline rails run the full height of the page, and each full-width section (`.band`) is ruled off with a hairline that meets the rails at a small crosshair. Everything is square: the radius tokens and `--card-padding` are 0 in `theme.css`, so cards, images, buttons, chips, status tags and inputs have sharp corners. Cards are paper surfaces drawn with a 1px border (`--shadow-card`) that darkens on hover (`--shadow-card-hover`); there are no drop shadows. Don't add a radius or a shadow back.

Johnie's portrait is a black-and-white studio photo with the background removed, stored as `src/assets/johnie-portrait.png` (transparent PNG) and rendered through `astro:assets` by `about-portrait.astro` with only `filter: sepia(0.2)` to warm it to the paper palette; grayscale or contrast filters on top make it look wrong. On the "Om mig" page it stands on the hero band's rule with its cropped right side against the frame rail and a `--color-fill` panel behind the shoulders, so the head rises above it. In the "Om mig" card it is cropped to head and shoulders (`object-fit: cover`, anchored to the top) and fills a `--color-fill` panel: square on phones, the card's full height beside the text on wider screens. Keep it distinct from the office photo used on postings.

Replacing an image in `src/assets` under the same name doesn't show up in `pnpm dev`. Dev image URLs carry no content hash, and the Cloudflare image endpoint caches each transform by URL in the local Cache API (`.wrangler/state/v3/cache`) as immutable for a year, so the old version keeps being served. Stop the dev server, delete `.wrangler/state/v3/cache`, start it again, and hard-refresh the browser. Production is unaffected: built asset URLs include a content hash.

Type is the **Geist** family. **Geist Serif** on `--font-serif` (mapped to `--font-heading` in `theme.css`) sets every heading, the page titles and the FAQ questions. It ships in one weight, Regular, with no italic, so `--font-weight-heading` and `--font-weight-display` are both 400 and size carries the hierarchy; never ask it for bold or italic, or the browser fakes them. **Geist** (Sans) on `--font-body` sets text, navigation and buttons. **Geist Mono** on `--font-mono` sets code and the small uppercase labels (`.eyebrow`, status pills, widget titles, the labels in the home hero's facts list).

The posting layout is the standout feature: a facts rail (tjänstegrad, arbetstider, ort, dates), a body column of up to 640px, and a rail with the apply card and table of contents. Below 1100px it collapses to one column, the rails are hidden, and the facts and call to action move into the header. Don't flatten it on desktop. The frame is 1080px wide (`--wide-width` in `theme.css`), which still holds the three columns at their minimums (9rem + 36rem + 10rem plus gaps); keep that in mind before narrowing it further.

## Customisation

Design tokens live in `src/styles/tokens.css` with their default values. To restyle the site, override tokens in `src/styles/theme.css` -- declarations there are unlayered, so they always beat the `@layer base` defaults. Don't edit `tokens.css` or `base.astro` for visual changes.

Colours are defined with `light-dark(<light>, <dark>)`, so each token carries both modes. Overriding with a plain colour changes light and dark at once; use `light-dark()` in the override to keep them distinct. There is no separate dark palette to maintain. To give the site a colour, set `--color-brand`, `--color-brand-hover`, and `--color-on-brand` together: `--color-on-brand` defaults to near-black in dark mode, to sit on the light ink brand.

Webfonts are configured in `astro.config.mjs` under `fonts:`. Geist and Geist Mono come from Google Fonts. Geist Serif isn't on Google Fonts yet, so it is vendored from the `geist` npm package as `src/assets/fonts/GeistSerif-Regular.woff2` (licence in `GeistSerif-OFL.txt`) and loaded with the local provider; when Google ships it, or Vercel releases more weights or the italic, swap the entry. The share image (`/og/[slug].png`) uses Geist Sans for its title, because `workers-og` can't read woff2. To give headings a different face (or use a system font) without touching the font pipeline, override `--font-heading` or `--font-body` in `theme.css`.

`base.astro` defines the shared building blocks every page uses: `.frame` (content width, aligned with the rails), `.band` and `.section` (full-width sections), `.intro`, `.eyebrow`, `.chip`, `.btn`, and `.post-grid`. Postings render through `src/components/job-card.astro` (`feature` and `row` variants) with `job-status.astro` for the status pill; the FAQ through `faq-list.astro` and the "Om mig" card through `about-card.astro`. The `feature` card puts the image beside the text at the card's full height and lays the facts out as ruled form fields: tjänstegrad and sista ansökningsdag (with days left, counted in Stockholm time) on the first row, ort and arbetstider on the second. Its bottom row, "Läs annonsen och ansök", fills with ink on hover.

CSS variables worth knowing (see `tokens.css` for the full list):

- `--color-brand`, `--color-brand-hover`, `--color-on-brand`, `--color-brand-ring`
- `--color-bg`, `--color-surface`, `--color-fill`, `--color-text`, `--color-text-secondary`, `--color-muted`, `--color-border`, `--color-ring`
- `--font-body`, `--font-serif`, `--font-heading`, `--font-mono`
- `--font-weight-heading` / `--font-weight-display` (both 400) -- heading weights; keep them at 400 while Geist Serif has one weight
- `--font-size-display` -- page titles
- `--radius-sm` / `--radius` / `--radius-lg` / `--radius-xl` / `--radius-full`, `--card-padding`
- `--shadow-card`, `--shadow-card-hover`
- `--content-width` (640px in `theme.css`) -- article body column and reading measure
- `--wide-width` (1080px in `theme.css`) -- the frame, rails included
- `--frame-margin` / `--frame-padding` -- space outside and inside the rails
- `--meta-col-width` (180px) / `--gutter-width` (200px) -- the posting rails

## What not to do

- Don't add a second accent colour or coloured section backgrounds. If the site needs a colour, it goes in `--color-brand`.
- Don't add a fourth typeface or swap the serif for a display face. Headings rely on Geist Serif's size, not weight or novelty faces.
- Don't break the frame: new sections should be `.band` elements with their content in a `.frame`, so the rails and rules line up.
- Don't collapse the posting rails on desktop -- they're part of the reading experience.
- Don't write English copy on the site; visitors read Swedish.
- Don't add comments to postings. Questions go to the posting's `apply_email`.
- Don't name Johnie's fiancée anywhere on the site; "min fästmö" is enough.
