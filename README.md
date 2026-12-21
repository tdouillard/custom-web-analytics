# Stats

[![Hub](https://img.shields.io/badge/listed%20on-Hub-5b6cff)](https://tdouillard.github.io/hub/)
[![tests](https://img.shields.io/endpoint?url=https%3A%2F%2Fraw.githubusercontent.com%2Ftdouillard%2Fcustom-web-analytics%2Fbadges%2Ftests.json)](https://github.com/tdouillard/custom-web-analytics/actions/workflows/ci.yml)
[![coverage](https://img.shields.io/endpoint?url=https%3A%2F%2Fraw.githubusercontent.com%2Ftdouillard%2Fcustom-web-analytics%2Fbadges%2Fcoverage.json)](https://github.com/tdouillard/custom-web-analytics/actions/workflows/ci.yml)
[![CI](https://github.com/tdouillard/custom-web-analytics/actions/workflows/ci.yml/badge.svg)](https://github.com/tdouillard/custom-web-analytics/actions/workflows/ci.yml)

<!-- hub: kind=app icon=chart en="Privacy-friendly visit stats for the apps" fr="Statistiques de visite respectueuses de la vie privée" de="Datenschutzfreundliche Besuchsstatistiken" -->

Privacy-friendly page-view statistics for the tdouillard.fr apps: a tiny tracker script and a dashboard that only members
of the Hub `stats` app can open (app id `stats`).

**Live:** https://stats.tdouillard.fr/

## Features

- **One script tag per site**: `s.js` records page views with a `defer` script of a few lines, no cookie and no banner.
- **No personal data kept**: no IP address, no cookie and no visitor id is stored. Visitors are counted with a hash that
  changes every day.
- **Dashboard**: views and unique visitors over time, top pages, referrers, browsers, OS, device class, languages and time zones.
- **Hub sign-in**: only the `stats` app members can read the dashboard, like the other apps of the platform.
- **Free stack**: GitHub Pages and the shared free Supabase project (an Edge Function and one schema).

Stack: Vite, TypeScript · Pebble (`shared-style-lib`) · Hub kit (`hub/kit`) · Supabase (schema `stats`, Edge Function `hit`)
· Vitest. Hosting: GitHub Pages and the shared free Supabase project.

## How it works

```
site ──(s.js)──► Edge Function "hit" ──► stats.hits
dashboard (Hub sign-in) ──► stats.summary
```

- `tracker/s.js` runs on each tracked site and sends one hit per page view to the `hit` Edge Function.
- `hit` checks the site and the origin against `stats.sites`, hashes the visitor with the daily salt and stores the hit
  with `stats.record_hit`. It never stores the IP address.
- The dashboard reads `stats.summary` with the signed-in user's token; access comes from the `stats` app.

## Add the tracker to a site

1. Register the site: its id (the `data-site` value, lowercase letters, digits, `-` and `_`) and its origin. Apps of
   `infra/apps.json` are registered by `npm run sites:sync`; any other site is added with the admin form of the dashboard.
2. Add the snippet to the pages of the site:

   ```html
   <script src="https://stats.tdouillard.fr/s.js" data-site="<id>" defer></script>
   ```

3. If the site sends a Content Security Policy, allow the tracker and its endpoint:

   ```
   script-src https://stats.tdouillard.fr
   connect-src https://*.supabase.co
   ```

A hit from an origin that is not registered for the site is refused.

## Privacy

**Stored, per page view:** the page path, the referrer host, the browser and OS names, the device class (phone, tablet,
desktop), the browser language, the time zone and a visitor hash. The hash is a SHA-256 of a random salt that is replaced
every UTC day, the IP address, the user agent and the site: the same visitor cannot be followed from one day to the next.

**Never stored:** IP addresses, cookies, localStorage or other browser ids, user ids, or full URLs with query strings.

**Respected:** Do Not Track and Global Privacy Control. When either is set, the tracker sends nothing.

**Retention:** hits older than 13 months are deleted by `stats.prune`, scheduled nightly with pg_cron when it is enabled
on the project.

**Consent:** the design aims to fit the CNIL exemption for audience measurement, so no consent banner is needed for this
use. This is a design note, not legal advice.

## Getting started

### Prerequisites

- Node 22+
- git able to read `github:tdouillard/hub` and `github:tdouillard/shared-style-lib` (git dependencies)

### Setup

```sh
git clone https://github.com/tdouillard/custom-web-analytics.git
cd custom-web-analytics
npm install
cp .env.example .env.local   # then fill it in (see Configuration)
```

### Run

```sh
npm run dev        # http://localhost:5174
```

```sh
npm run build      # typecheck + production build into dist/ (includes s.js and CNAME)
```

### Test

```sh
npm test               # unit tests (Vitest) with coverage (coverage/lcov.info)
npm run typecheck      # tsc --noEmit
npm run lint           # ESLint, zero warnings
```

### Configuration

Copy `.env.example` to `.env.local` for the public values. They end up in the browser, so they are not secrets.

| Variable                   | Required             | Description                                          |
| -------------------------- | -------------------- | ---------------------------------------------------- |
| `STATS_OAUTH_CLIENT_ID`    | For sign-in          | Public OAuth client id of the `stats` app on the Hub |
| `HUB_URL`                  | No                   | Hub address (default `https://hub.tdouillard.fr/`)   |
| `SUPABASE_URL`             | For sign-in and hits | Shared Supabase project URL                          |
| `SUPABASE_PUBLISHABLE_KEY` | For sign-in          | Publishable (anon) key                               |

Deploy secrets go in `.env.deploy` (git-ignored, read only by the scripts in `scripts/`, never by Vite):

| Variable                | Used by                               | Description                                    |
| ----------------------- | ------------------------------------- | ---------------------------------------------- |
| `SUPABASE_PROJECT_REF`  | `db:apply`, `fn:deploy`, `sites:sync` | Project ref of the Supabase project            |
| `SUPABASE_ACCESS_TOKEN` | `db:apply`, `fn:deploy`, `sites:sync` | Supabase access token (Management API and CLI) |

The GitHub workflows read the same two values from the `core-db` environment secrets, and the public values from
repository variables.

## Deploy

```sh
npm run db:apply -- --dry-run     # shows the file, its size and the masked project ref; sends nothing
npm run db:apply                  # applies supabase/schema.sql (also done by the db workflow on merge to dev)
npm run fn:deploy -- --dry-run    # shows the CLI command
npm run fn:deploy                 # deploys the hit Edge Function with --no-verify-jwt
npm run sites:sync -- --dry-run   # prints the SQL that registers the apps of infra/apps.json as sites
npm run sites:sync                # runs it
```

On merge to `dev`, the `db` workflow applies `supabase/schema.sql` (with psql) and the `functions` workflow deploys `hit`.
The `deploy pages` workflow publishes the dashboard and `s.js`.

Registering the app itself, on the platform: add its entry to `infra/apps.json`, then run
`npm run rollout -- app:add stats` from the infra repository (`--dry-run` first).

## Project structure

```
src/                 dashboard (Vite, TypeScript): pages, services, i18n
tracker/s.js         the snippet served as /s.js
supabase/schema.sql  schema stats: sites, hits, salts, record_hit, summary, prune
supabase/functions/  Edge Function hit (receives the hits)
scripts/             deploy and sync helpers: env, db-apply, fn-deploy, sites-sync, supabase-api
tests/unit/          Vitest tests
public/              static files copied into dist/ (CNAME, the Hub callback page)
.github/workflows/   ci, deploy pages, db, functions, shared deps
```

## Contributing

1. Create a branch from `dev`: `feat/<topic>` or `fix/<topic>`.
2. `npm test` passes and coverage does not drop.
3. Commits follow Conventional Commits (`feat:`, `fix:`, `docs:`, `chore:`).
4. Open a PR into `dev` with a short description, and a screenshot for dashboard changes.

Details in [CONTRIBUTING.md](CONTRIBUTING.md). Coding agents: see [AGENTS.md](AGENTS.md).

## License

This repo has no license file. Nothing here is licensed for reuse until one is added.
