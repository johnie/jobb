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

"Jobb": Swedish-only job board for personal assistant (personlig assistent) openings for Johnie Hjelm. Built from the EmDash blog template, so it keeps its neutral editorial look: a framed layout with hairline rails, white cards on an off-white canvas, Inter with JetBrains Mono labels. All visitor-facing text is Swedish; dates format as `sv-SE` in Europe/Stockholm.

## Pages

| Page | Path | What it shows |
| --- | --- | --- |
| Start | `/` | Title and tagline, "Om mig" card, current postings, FAQ, filled postings ("Tidigare tjänster") |
| Posting | `/tjanster/[slug]` | Status, title, excerpt, image, then three columns: facts rail, body with the apply section (`#ansok`), apply card and table of contents; shared blocks and FAQ below |
| Page | `/sidor/[slug]` | Static page with optional excerpt and image (`om-mig`, `integritetspolicy`) |
| Share image | `/og/[slug].png` | Generated 1200×630 PNG per posting (`workers-og`) |
| RSS | `/rss.xml` | Postings that aren't filled |
| Upload | `POST /api/ansokan` | Application form endpoint (Turnstile, rate limit, private R2, email) |
| Download | `/ansokningar/fil?key=` | Uploaded file, admins only |

`/tjanster` redirects to the start page. Sitemap and robots.txt come from EmDash.

## Schema

- `tjanster` collection: `title`, `excerpt`, `job_status` (select: `öppen`, `pausad`, `tillsatt`; `status` is a reserved slug), `featured_image`, `content` (Portable Text), `employment_type`, `location`, `hours`, `percentage` (integer), `date_posted`, `deadline` (datetime), `apply_email`, `form_enabled` (boolean).
- `faq` collection (not routable): `title` (question), `answer`, `sort_order`.
- `pages` collection: `title`, `excerpt`, `featured_image`, `content`. The `om-mig` page feeds the "Om mig" card on the start page and under postings.
- Widget areas: `tjanst` (content widgets rendered under every posting: employer and hiring requirements) and `footer`.
- Single `primary` menu (Lediga tjänster, Vanliga frågor, Om mig).

A posting's state comes from `getJobState()` in `src/lib/jobs.ts`: `tillsatt` → closed, `pausad` → paused, an `öppen` posting past its deadline → expired (email button becomes "Skicka spontanansökan", upload form hidden, no JobPosting JSON-LD), otherwise open. The upload form shows only when the posting is open, `form_enabled` is on, and both Turnstile keys are set.

Applications live in the private R2 bucket `APPLICATIONS` under `ansokningar/<id>/`. The native plugin in `src/plugins/ansokningar.ts` lists them in the admin (Block Kit page "Ansökningar") and deletes them after the configured number of months (default 6) with a daily cron. Never put applicant files in the public `MEDIA` bucket.

Site settings have `title` and `tagline`. The title renders in the header, the start page intro, and the footer; the tagline renders under the title on the start page and in the footer.

## Visual character

The palette is neutral: an off-white canvas (`--color-bg`), white surfaces (`--color-surface`), and near-black ink. `--color-brand` is ink too -- it drives buttons, links, focus rings, and the site monogram. Dark mode inverts the same scale.

Every page sits in a frame: two hairline rails run the full height of the page, and each full-width section (`.band`) is ruled off with a hairline that meets the rails at a small crosshair. Cards are white with a 1px ring and a soft shadow, and their images are inset so the corners stay concentric (`--radius-xl` card = `--radius-lg` image + `--card-padding`).

Type is **Inter** on `--font-body` for everything, with weight and size carrying the hierarchy. **JetBrains Mono** on `--font-mono` sets code and the small uppercase labels (`.eyebrow`) used for section names and meta. Page titles use `--font-size-display` with tight tracking; the home intro pairs the site title with the tagline as a muted second line.

The posting layout is the standout feature: a facts rail (tjänstegrad, arbetstider, ort, dates), a 680px body column, and a rail with the apply card and table of contents. Below 1100px it collapses to one column, the rails are hidden, and the facts and call to action move into the header. Don't flatten it on desktop.

## Customisation

Design tokens live in `src/styles/tokens.css` with their default values. To restyle the site, override tokens in `src/styles/theme.css` -- declarations there are unlayered, so they always beat the `@layer base` defaults. Don't edit `tokens.css` or `base.astro` for visual changes.

Colours are defined with `light-dark(<light>, <dark>)`, so each token carries both modes. Overriding with a plain colour changes light and dark at once; use `light-dark()` in the override to keep them distinct. There is no separate dark palette to maintain. To give the site a colour, set `--color-brand`, `--color-brand-hover`, and `--color-on-brand` together: `--color-on-brand` defaults to near-black in dark mode, to sit on the light ink brand.

Webfonts are configured in `astro.config.mjs` under `fonts:`. To swap the body face, change the `name:` for the entry bound to `cssVariable: "--font-body"`. Good alternatives: Geist, IBM Plex Sans, Söhne (if you have a licence), Public Sans. If you want a serif-bodied blog, swap to a humanist serif like Source Serif, Crimson Pro, or Lora -- but then also raise `--font-size-base` to `1.0625rem` for readability. To give headings their own face (or use a system font) without touching the font pipeline, override `--font-heading` or `--font-body` in `theme.css`.

`base.astro` defines the shared building blocks every page uses: `.frame` (content width, aligned with the rails), `.band` and `.section` (full-width sections), `.intro`, `.eyebrow`, `.chip`, `.btn`, and `.post-grid`. Postings render through `src/components/job-card.astro` (`feature` and `row` variants) with `job-status.astro` for the status pill; the FAQ through `faq-list.astro` and the "Om mig" card through `about-card.astro`.

CSS variables worth knowing (see `tokens.css` for the full list):

- `--color-brand`, `--color-brand-hover`, `--color-on-brand`, `--color-brand-ring`
- `--color-bg`, `--color-surface`, `--color-fill`, `--color-text`, `--color-text-secondary`, `--color-muted`, `--color-border`, `--color-ring`
- `--font-body`, `--font-heading`, `--font-mono`
- `--font-weight-heading` / `--font-weight-display` (both 600) -- heading weights; lower them if you switch to a serif
- `--font-size-display` -- page titles
- `--radius-sm` / `--radius` / `--radius-lg` / `--radius-xl` / `--radius-full`, `--card-padding`
- `--shadow-card`, `--shadow-card-hover`
- `--content-width` (680px) -- article body column
- `--wide-width` (1200px) -- the frame, rails included
- `--frame-margin` / `--frame-padding` -- space outside and inside the rails
- `--meta-col-width` (180px) / `--gutter-width` (200px) -- the posting rails

## What not to do

- Don't add a second accent colour or coloured section backgrounds. If the site needs a colour, it goes in `--color-brand`.
- Don't replace Inter with a display sans (Bebas, Anton, etc.). Headings rely on weight and size, not novelty faces.
- Don't break the frame: new sections should be `.band` elements with their content in a `.frame`, so the rails and rules line up.
- Don't collapse the posting rails on desktop -- they're part of the reading experience.
- Don't write English copy on the site; visitors read Swedish.
- Don't add comments to postings. Questions go to the posting's `apply_email`.
