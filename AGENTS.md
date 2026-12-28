# AGENTS.md

Stats: privacy-friendly page-view analytics for the tdouillard.fr apps. App id: `stats`, schema `stats`. Live at https://stats.tdouillard.fr/ (dashboard) and https://stats.tdouillard.fr/s.js (tracker).

## Commands

- Install: `npm install` (git dependencies `hub` and `shared-style-lib`)
- Run: `npm run dev` (port 5174); the dashboard needs a Hub sign-in with the `stats` app
- Test: `npm test` (Vitest with coverage; must pass before every commit), also `npm run typecheck` and `npm run lint`
- Lint / format: `npm run lint` (zero warnings) / `npm run format` (Prettier)
- Build: `npm run build` (typecheck + Vite build into `dist/`, with `public/CNAME` copied in)
- Database: `npm run db:apply -- --dry-run`, then `npm run db:apply` (applies `supabase/schema.sql` through the Management API)
- Edge Function: `npm run fn:deploy -- --dry-run`, then `npm run fn:deploy` (deploys `hit`, `--no-verify-jwt`)
- Sites: `npm run sites:sync -- --dry-run`, then `npm run sites:sync` (registers the apps of `../infra/apps.json` as sites)

## Stack and layout

- Vite + TypeScript, no UI framework. Pebble (`shared-style-lib`) for styles, Hub kit (`hub/kit`) for sign-in, Supabase schema `stats`
  (`supabase/schema.sql`), Edge Function `supabase/functions/hit/` (hit intake, Deno), plain Node scripts in `scripts/`.
- `src/` dashboard; `tracker/s.js` the snippet other sites load (served as `/s.js`, endpoint filled in by `vite.config.ts`);
  `supabase/functions/hit/` receives hits; `scripts/` deploy and sync helpers (no dependency beyond Node 22);
  `tests/unit` Vitest tests; `public/CNAME` the custom domain for GitHub Pages.
- Config: `.env.local` from `.env.example` (public values only). Deploy secrets go in `.env.deploy` (git-ignored); see the README, _Configuration_.

## Conventions

- Default branch is `dev`: branch from `dev`, open PRs into `dev` (there is no `main`).
- Conventional Commits, one topic per PR.
- Every change users can notice adds a version at the top of `CHANGELOG.md` in the same commit or PR (feature = minor, fix = patch; docs, CI and internal changes need none) and sets it in `package.json` and `package-lock.json`.
- Each new entry is also translated into `CHANGELOG.fr.md` and `CHANGELOG.de.md` in the same commit or PR: the same versions, dates and sections, the same number of items (the CI check reads them, and `npm test` checks them too).
- No new dependency without a reason in the PR.
- _Example first_: before building a new system, show one concrete example (interface / data entry / flow) and wait for approval.
- _Mockups for anything visual_: one self-contained `mockups/<topic>/index.html`, under ~200 lines, no dependencies, tokens in
  `:root`. Get approval before the real implementation.
- Source files stay under 300 lines. No magic numbers: tuning lives in data/config or named constants.
- Check licences before adding any third-party asset (record it in `THIRD_PARTY.md`).
- The tracker stays one small file with no dependency: other sites load it, so its size and its behaviour matter.
- State plainly what is untested.

## Privacy (the rules of this app)

- Never store a visitor's IP address, user id, cookie or localStorage/sessionStorage id. The only visitor value is the daily
  hash computed by the Edge Function (sha256 of the daily salt, IP, user agent and site); the salt is replaced every UTC day.
- Respect Do Not Track and Global Privacy Control: the tracker sends nothing when either is set.
- Store only the fields listed in `supabase/schema.sql` (path, referrer host, browser, OS, device class, language, time zone)
  and never more. A new field needs a schema change, a README _Privacy_ update and a review here.
- Retention stays at or below 13 months (`stats.prune`). Do not extend it.
- The hit endpoint is public (`verify_jwt = false`): it must validate the site and the origin in `stats.record_hit`.
- The dashboard reads only with a Hub sign-in and the `stats` app. Writes go through service-role functions only.

## Restrictions

- No Google services (no Google Fonts CDN, Firebase, Google TTS/Translate, Google Analytics). Only free and open-source libraries/APIs.
- Free hosting only (GitHub Pages + the existing free Supabase project).
- Strict CSP: no inline scripts or styles in `index.html`. Pages set only `script-src 'self'` and the connect targets they need.
- Platform rule: only `infra/apps.json` names apps; never hard-code an app id in hub/platform code (`scripts/sites-sync.js` reads the registry).
- UI strings live in `src/i18n` (en, fr, de); no hard-coded text in components.
- Intuitive UI: one primary action per screen, tap targets >= 44 px (`--pb-tap`).
- Responsive: phone, tablet, desktop.

## Don't

- Don't remove the Hub badge from the README: it lists the repo on the Hub.
- Don't commit secrets (`.env.local` and `.env.deploy` are gitignored; only public values belong in the env files).
- Don't commit generated output: `dist/`, `coverage/`, `junit.xml`.
- Don't run `scripts/db-apply.js`, `scripts/fn-deploy.js` or `scripts/sites-sync.js` without `--dry-run` first: they change the shared production database or functions.

## Verification

- Before finishing: `npm run typecheck`, `npm run lint`, `npm test`.
- After a UI change: refresh `screenshots/`.
