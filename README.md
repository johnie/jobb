# Jobb

Lediga tjänster som personlig assistent åt Johnie Hjelm. Built with [EmDash](https://github.com/emdash-cms/emdash) on Astro and deployed as a Cloudflare Worker with D1 and R2. The site is in Swedish; this README is not.

## What's included

- Job postings (`tjanster`) with status (öppen / pausad / tillsatt), deadline, facts and a per-posting switch for the upload form
- Apply by email, or through an upload form (CV and cover letter) protected by Turnstile and a rate limit
- Applications stored in a private R2 bucket, listed in the admin under **Ansökningar**, and deleted automatically after 6 months
- Shared blocks under every posting: the employer (ENKV assistans), what's required at hiring, and "Om mig"
- FAQ, RSS for open postings, generated share images, JobPosting JSON-LD for Google Jobs, sitemap and robots.txt

## Pages

| Page               | Route                          |
| ------------------ | ------------------------------ |
| Start              | `/`                            |
| Job posting        | `/jobb/:slug`                  |
| Static pages       | `/:slug`                       |
| Share image        | `/og/:slug.png`                |
| RSS                | `/rss.xml`                     |
| Application upload | `POST /api/ansokan`            |
| CV download        | `/ansokningar/fil` (admins)    |
| Applications       | `/_emdash/admin` → Ansökningar |

## Infrastructure

Two Workers in the Cloudflare account "Crip", configured in `wrangler.jsonc`:

| Environment | Worker | URL | Database | Buckets |
| --- | --- | --- | --- | --- |
| Production | `jobb` | https://jobb.johnie.se | `jobb-db` | `jobb-media`, `jobb-ansokningar` |
| Preview | `jobb-preview` | https://jobb-preview.crip.workers.dev | `jobb-db-preview` | `jobb-media-preview`, `jobb-ansokningar-preview` |

The databases and buckets are in the EU jurisdiction. Production is served on the custom domain only (`workers_dev` is off): EmDash records the origin the setup wizard runs on, and passkeys only work on that host.

| Binding              | What                                            |
| -------------------- | ----------------------------------------------- |
| `DB`                 | D1, EmDash content                              |
| `MEDIA`              | R2, media library, served through the Worker    |
| `APPLICATIONS`       | R2, private, applications                       |
| `APPLICATION_EMAIL`  | `send_email`, notifications to `jobb@johnie.se` |
| `APPLY_RATE_LIMITER` | Rate limiting for `/api/ansokan`                |
| `EMDASH_ROOMS`       | Durable Object for co-editing rooms             |
| `SESSION`, `IMAGES`  | Added by the Astro Cloudflare adapter           |

`TURNSTILE_SITE_KEY` is a variable in `wrangler.jsonc`, one Turnstile widget per environment. `EMDASH_ENCRYPTION_KEY` and `TURNSTILE_SECRET_KEY` are Worker secrets; a copy of each encryption key is in the macOS Keychain as "jobb EMDASH_ENCRYPTION_KEY (production)" and "(preview)". A D1 backup can't decrypt plugin secrets without it. Without both Turnstile keys the upload form is hidden and postings fall back to email.

## Local development

```bash
cp .env.example .env   # fill in values; Turnstile test keys work locally
pnpm install
pnpm dev
```

Open http://localhost:4321/_emdash/admin and complete the setup wizard. EmDash runs the migrations and applies `seed/seed.json` on an empty database. Values in `.env` override the `vars` in `wrangler.jsonc`.

## Deploying

```bash
pnpm run deploy           # production, jobb.johnie.se
pnpm run deploy:preview   # preview, jobb-preview.crip.workers.dev
```

Use `pnpm run`: `pnpm deploy` is a built-in pnpm command. The preview is selected at build time (`CLOUDFLARE_ENV=preview`), and `wrangler deploy` uploads whatever was built last, so always deploy through these scripts.

Migrations run on the first request after a deploy. A new database shows the setup wizard, and the first person to finish it becomes the administrator, so finish setup right after the first deploy of each environment. The site then starts hidden from search engines until it goes live in the admin settings.

Secrets, with the Worker named explicitly (after a build, Wrangler otherwise reads the built config):

```bash
pnpm wrangler secret put TURNSTILE_SECRET_KEY --name jobb
pnpm wrangler secret put TURNSTILE_SECRET_KEY --name jobb-preview
```

Notifications are sent from `noreply@johnie.se` through Email Routing on `johnie.se`; `jobb@johnie.se` must stay a verified destination address.
