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

| Binding              | What                                            |
| -------------------- | ----------------------------------------------- |
| `DB`                 | D1, EmDash content                              |
| `MEDIA`              | R2, public media library                        |
| `APPLICATIONS`       | R2 `jobb-ansokningar`, private, applications    |
| `APPLICATION_EMAIL`  | `send_email`, notifications to `jobb@johnie.se` |
| `APPLY_RATE_LIMITER` | Rate limiting for `/api/ansokan`                |

Secrets and variables: `EMDASH_ENCRYPTION_KEY`, `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` (see `.env.example`). Without both Turnstile keys the upload form is hidden and postings fall back to email.

## Local development

```bash
cp .env.example .env   # fill in values; Turnstile test keys work locally
pnpm install
pnpm dev
```

Open http://localhost:4321/_emdash/admin and complete the setup wizard. EmDash runs the migrations and applies `seed/seed.json` on an empty database.

## Deploying

```bash
pnpm wrangler login
pnpm wrangler r2 bucket create jobb-ansokningar
pnpm wrangler secret put TURNSTILE_SECRET_KEY
pnpm wrangler secret put EMDASH_ENCRYPTION_KEY
pnpm deploy
```

Before the first deploy:

- Create a Turnstile widget for `jobb.johnie.se` and set `TURNSTILE_SITE_KEY` as a variable.
- Enable Email Routing on `johnie.se` and verify `jobb@johnie.se` as a destination address; notifications are sent from `noreply@johnie.se`.
