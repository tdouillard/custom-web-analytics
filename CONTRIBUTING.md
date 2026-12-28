# Contributing

## Workflow

1. Branch from `dev` (the default branch): `feat/<topic>`, `fix/<topic>`, `docs/<topic>` or `chore/<topic>`. Open the PR into `dev`.
2. Keep one topic per PR.
3. Before pushing, run:
   ```sh
   npm run typecheck
   npm run lint
   npm test                 # unit tests with coverage; coverage must not drop
   ```
4. Commit with [Conventional Commits](https://www.conventionalcommits.org/): `feat:`, `fix:`, `docs:`, `chore:`, `ci:`,
   `test:`, `refactor:`.
5. Open a PR with a short description. Add a screenshot for dashboard changes and refresh `screenshots/` if they are out of date.

## Rules

- Every change users can notice adds a version at the top of [CHANGELOG.md](CHANGELOG.md) (feature = minor, fix = patch; docs, CI and internal changes need none), set in `package.json` and `package-lock.json` in the same PR. CI checks it.
- Each new entry is also translated in `CHANGELOG.fr.md` and `CHANGELOG.de.md` in the same commit: the same version, date and sections, and the same number of items in each section. CI checks it.
- Privacy first: no IP address, cookie or visitor id is stored, and no field is added without a review (see _Privacy_ in
  [AGENTS.md](AGENTS.md) and the README). DNT and GPC stay respected.
- The tracker (`tracker/s.js`) stays tiny and has no dependency: it is loaded by other sites.
- New dependencies or third-party assets need a reason in the PR and a licence check. Free and open source only, no Google services.
- Visual changes start with a mockup (`mockups/<topic>/index.html`, not committed) and an approval.
- UI text goes in `src/i18n` (en, fr, de).
- Database changes go in `supabase/schema.sql`: additive and idempotent. Run `npm run db:apply -- --dry-run` before the real apply.
- Changes to the Edge Function (`supabase/functions/hit/`) are deployed by the `functions` workflow on merge to `dev`.
- Never commit secrets. The env files hold public values only; deploy secrets live in `.env.deploy`, which is git-ignored.

The full working rules for humans and coding agents are in [AGENTS.md](AGENTS.md).
