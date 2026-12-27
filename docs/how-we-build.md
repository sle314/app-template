# How we build apps

How the apps in this family are set up and why: what the template gives you, and what to
add when an app outgrows it. The rules agents follow are in `AGENTS.md`. This file explains
them.

## Where this comes from

| Project | What it added |
|---|---|
| **Earlier, larger setups** | The habits: `AGENTS.md` per tree with `CLAUDE.md` pointing at it; comment rules kept in one doc that everything points at rather than repeats; logic split from styled parts; hooks that lint each edited file and feed the errors back to the agent; fast checks on commit, slow ones on push; security-only Dependabot; Actions pinned by SHA; a release-age cooldown on dependencies. |
| **on-air** | The same ideas, simplified for a one-person project: Biome instead of ESLint + Prettier; the component split enforced by GritQL lint rules; next-intl for every word; `scripts/check.sh` as the one command that does what CI does; deploys from Actions only after checks pass. |
| **skywatch**, **starspace** | Lovable prototypes ported onto this template. They proved it fits browser-only apps: one talks to an outside API, one does heavy work in a web worker. |
| **Running the three** | Fixes general enough to bring back: a pinned e2e time zone and Firefox/WebKit runs for tagged tests (skywatch, starspace); the Button dimmed on `data-disabled` and the focus, live-region and forced-colours rules (all three); a shared store for choices kept in storage, `useStore`, `fetchJson`, the async rate limiter and `pageMetadata` (skywatch); e2e text built from the messages (starspace); tests for the lint hook, the deploy's Vercel CLI from a lockfile, a static content security policy and a tighter `git push` deny (on-air); pnpm past a critical advisory and an audit in the checks (starspace). |
| **skywatch**, **on-air** (sign-in) | Two takes on Google sign-in, merged: on-air's stateless Better Auth with its route allowlist, hint cookie; skywatch's fail-closed `currentOwner`, `asOwner` with a rate limiter, signed-in store, sign-in error notice and Google console steps. |
| **app-template** | on-air without its database and pipeline. Start here. |

## The stack

| Concern | Choice | Why |
|---|---|---|
| Framework | Next.js 16 (App Router, `cacheComponents`), React 19 | Server rendering when needed; static pages for free when not. Every app has the same shape. |
| Styling | Tailwind 4, `globals.css` theme tokens (light + dark) | No config file; tokens shared with shadcn. |
| Components | shadcn/ui, `base-nova` style on **Base UI** | Primitives are copied into `src/shared/ui` and owned, not imported. Base UI rather than Radix. |
| Text | next-intl, `messages/en.json`, ICU plurals | Every word is in one file (the root error page's in `messages/en/error.json`, so it can load them alone, and sign-in's in `messages/en/account.json`), so copy is easy to review and to translate. |
| Lint and format | Biome, plus GritQL plugins in `site/lint/` | One fast tool. The plugins enforce the component rules below. |
| Types | TypeScript 7, strict, `noUncheckedIndexedAccess` | No `any`, no ignores. |
| Unit tests | Vitest | Each `*.test.ts` sits beside its code. They cover what would hurt if it broke and the common cases, not every input (AGENTS.md "Code"): a suite that grows for every little thing gets slow and stops being kept up. |
| Browser tests | Playwright against `next start` (a production build), in Chromium; tests tagged `@cross-browser` also in Firefox and WebKit | Tests what ships. Outside services are faked with `page.route`. The time zone is pinned (`Europe/Berlin`, with daylight saving), and a test that needs a clock pins it to an instant (`page.clock.setFixedTime(new Date("2026-03-29T00:30:00Z"))`), never a local time, which means a different instant on each machine. Tag a test `@cross-browser` when browsers differ in what it touches (storage, pointer events, head scripts). |
| Packages | pnpm 12 (pinned), Node 26 (`.node-version`, and `mise.toml` for mise) | Exact versions; a 7-day `minimumReleaseAge` in `pnpm-workspace.yaml`, which Semgrep's rules require. |
| Hosting | Vercel, deployed from GitHub Actions | Nothing unchecked goes live. |
| Sign-in | Better Auth, stateless, Google only, off until its three keys are set | The library still being developed (Auth.js v5 never left beta and now gets security fixes only). No database: the session is an encrypted cookie with Google's id and nothing else, and a readable hint cookie lets the header choose its button in the browser, so pages stay prerendered. |
| Security headers | A static content security policy and permissions policy in `next.config.ts`; HSTS from Vercel | A nonce would make every page render per request, so scripts are `'unsafe-inline'`; the policy still blocks foreign scripts, fetches, framing, plugins and form targets. The e2e fails on any violation, in every browser. |

## Layout

```
AGENTS.md            rules for agents (CLAUDE.md just imports it)
README.md            how to run, check and deploy
docs/
  comment-style.md   the only place comment and logging rules live
  how-we-build.md    this file
  ideas.md           later, maybe
  product.md         what the app is for (once there is an app)
scripts/check.sh     everything CI runs, locally
scripts/semgrep.sh   Semgrep's default rules, pinned image
scripts/remove-sign-in.sh  takes sign-in out of an app without accounts, then deletes itself
.claude/             settings (deny .env and git push) and the lint-on-edit hook
.github/             site CI, Semgrep, deploy, Dependabot (security-only for npm, monthly for Actions)
site/                the Next.js app
  messages/          interface text (en.json; en/error.json for the root error page, en/account.json for sign-in)
  lint/*.grit        component-file, style-file and interface-text rules (+ their tests)
  e2e/               Playwright specs
  src/app/           routes only: load data, compose the page
  src/<feature>/     everything else, grouped by feature, not by kind
  src/layout/        root layout parts, header, footer, theme
  src/account/       Google sign-in, off until keyed (`scripts/remove-sign-in.sh` takes it out)
  src/privacy/       the privacy page
  src/shared/        cross-feature parts; shared/ui holds shadcn primitives
  src/testing/       test fakes and data builders, one <name>.fixture.ts each
  src/i18n/          locale, next-intl request config, typed messages
```

The app lives in `site/`, not at the root. That leaves room for a second part next to it
(on-air's `pipeline/`) without moving anything.

## The component rule

This is the one rule people notice first. Each component is spread over up to four files
in its feature folder:

| File | Holds | Never |
|---|---|---|
| `thing.tsx` | Composition: texts, one hook or view function, mapping lists to elements | `className`, `style`, `useState`/`useEffect`/router hooks, computing values |
| `thing.style.tsx` | Small style components named for their role (`PanelTitle`), with variants as props | Hooks, `"use client"`, `await`, data access, a `className` prop |
| `use-thing.ts` | State, effects, refs and router calls, returned as named values and handlers | Markup |
| `thing.helpers.ts` (+ `.test.ts`) | Pure functions, view functions and constants | React |

Why: the JSX file reads like an outline. Styling changes never touch logic. Logic is unit
tested without rendering anything. Lint enforces it (`site/lint/*.grit`, whose own tests are
in `lint/plugins.test.ts`), so it holds up whether a person or an agent wrote the code.

## Quality gates, fastest first

1. **On every edit (agents):** `.claude/hooks/lint-edited-file.py` runs Biome on the edited
   file. Problems go back to the agent at once (exit 2), not at commit time.
2. **On commit (prek):** Biome `--write` and `tsc`.
3. **On push (prek):** `scripts/check.sh site --quick` plus Semgrep.
4. **CI (`site.yml`, `semgrep.yml`):** install from a frozen lockfile, the lint hook's tests
   (stdlib `unittest`, since there is no Python project), `biome ci`, types, Vitest, build,
   Playwright. They also run weekly, so a drifting dependency or runner shows up in quiet
   weeks. On pull requests and the weekly run, not before a deploy, an `audit` job runs
   `pnpm audit --audit-level=high` (and `npm audit` for the deploy's Vercel CLI in
   `.github/vercel`). It fails on a high or critical advisory in any dependency, dev tools
   included, since they run next to CI's secrets. Fix one with an upgrade or an `overrides`
   entry (pnpm's in `site/`, npm's in `.github/vercel/package.json`). A fix younger than the
   7-day `minimumReleaseAge` can go into `minimumReleaseAgeExclude` in `pnpm-workspace.yaml`
   (the exact version, with a comment, removed once it is a week old). Only an advisory that
   is reviewed and doesn't apply may be ignored, with `pnpm audit --ignore <GHSA>` (it writes
   `audit.ignore` in `pnpm-workspace.yaml`) and a comment beside it giving the reason and a
   date to look again.
5. **Deploy (`deploy.yml`):** runs on push to `main` after all checks pass. It builds on
   Vercel without domains and promotes the build only if no later commit on `main` changes
   the site meanwhile (a push of only `docs/` and Markdown starts no run,
   `scripts/deploy-is-current.sh`). The Vercel CLI comes from a committed lockfile (`.github/vercel/`), installed with `npm ci
   --ignore-scripts` in a step that doesn't hold the token, so nothing resolves fresh next
   to it; Dependabot watches that lockfile, and CI installs and runs it on every change.
   Vercel's own Git deploys are off.

`scripts/check.sh` is the command to run before calling anything done. Agents are told to
say plainly what they ran and what they didn't.

## Agent setup

- `AGENTS.md` is the single source of rules. `CLAUDE.md` is just `@AGENTS.md`.
  `site/AGENTS.md` is written by `next dev` and warns that this Next.js is newer than
  training data. Leave it alone.
- `docs/comment-style.md` is pointed at, never summarized. A summary drifts from the
  source.
- `.claude/settings.json` denies Claude's Read and Edit tools on real `.env` files, and
  `git push`, also after `-C`, `-c` and the common global options (listed one by one, so a
  commit message or `git stash push` isn't caught). A shell command can still read the `.env`
  files: it guards against accidents, it is not a wall. Pushing is something you ask for.
- No AI attribution in commits.
- Project skills go in `.claude/skills/<name>/SKILL.md` once there's a repeatable task worth
  one, for example on-air's `add-migration` and `add-site-query`. List them in `AGENTS.md`
  with when to load each.

## When an app needs more

- **A database.** Follow on-air:
  - Postgres in `compose.yaml` on its own port.
  - One writer: the pipeline or the backend owns the schema, written as plain numbered SQL
    migrations. The site reads as a read-only login through Drizzle (`src/db/`), with the
    schema pulled (`db:pull`, `db:check`), never written.
  - Each feature's queries live in `<feature>/queries.ts`, with a `queries.db.test.ts`
    against a throwaway database, as a second Vitest project. Style files may import
    neither (`site/lint/style-file.grit`).
  - `.claude/hooks/guard-sql.py` blocks destructive SQL against the dev database.
  - **Split logins, always, without being asked.** Nothing runs as the host's owner login
    (Neon's `neondb_owner`), which can also make roles and databases. A one-time script
    (`pnpm db:logins`, run by the user as the owner) makes two logins and nothing else:
    - a **migrator** that owns the tables and applies the migrations: the GitHub
      `production` secret `MIGRATE_DATABASE_URL`, and `db:migrate` refuses any other login;
    - the **site's login** with the least it needs (read-only like on-air, or `select`,
      `insert`, `update`, `delete` on the app's tables like skywatch), never DDL, roles or
      the migration record: `DATABASE_URL` in Vercel and `.env.local`.

    Default privileges from the migrator give the site its rights on future tables; the
    owner keeps `schema_migrations`. Running the script again resets both logins' rights and
    sets new passwords, and it refuses logins made in the host's console. Neon takes role
    passwords only in plaintext with 60 bits of entropy (`openssl rand -hex 20`). The owner's
    and logins' addresses live in a git-ignored `site/.env.hosted`, denied to Claude in
    `.claude/settings.json` and kept out of uploads by `.vercelignore`; once the site runs
    on its own login, the user resets the owner's password. The deploy runs `db:migrate`
    before the build and fails, rather than skip, when the secret is missing but an old one
    is there. `scripts/db-check.sh` runs the setup in Docker as an owner made like Neon's
    (not a superuser) and checks what each login must not be able to do.
    skywatch is the reference: `site/src/accounts/logins.ts`, `site/db/logins.ts`,
    `site/db/migrate.ts`, `scripts/db-check.sh`, and its README "Accounts database" for the
    user's setup steps.
  - One connection per server, made on first use and null while unconfigured; a failed statement's Postgres code read by one helper (`pgErrorCode`), and
    one `logStoreFailure` that errors with a code (a refused statement is a bug) and warns
    without one (the database couldn't be reached).
- **An outside service with alternatives** (maps, routing, payments): put it behind a
  provider-neutral interface with one adapter per provider and one contract test every
  adapter passes, so changing provider touches one folder. skywatch's `routing/provider.ts`
  is the reference.
- **A route handler of its own** (an API the page calls): refuse another site's page by its
  `Sec-Fetch-Site` header and rate-limit by the client's address, read from `x-real-ip` or
  the first `x-forwarded-for` hop, which Vercel sets.
  Sign-in needs neither: Better Auth checks both itself.
- **A Python part.** Follow on-air's `pipeline/`:
  - uv with `required-version`; ruff format and check; `ty`; pytest.
  - Its own CI workflow, and `check.sh pipeline`.
  - Structured logging: `LOG.info("event_name", extra={...})`.
- **A real backend API.** A contract-first setup:
  - FastAPI with the committed `openapi.json` as the contract.
  - A generated TypeScript client, rebuilt by dev and build.
  - CI that fails on breaking contract changes.
- **Secrets.** The template's own are sign-in's three keys (`BETTER_AUTH_SECRET`,
  `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, README "Hook up Google sign-in"). Add others to
  `site/.env.example` with a comment and to the Vercel project,
  where the deploy builds. CI's own build (`site.yml`) gets none of them, so the app has to
  build without them. `NEXT_PUBLIC_*` values are baked in at build time, so if one is
  missing in Vercel the deploy succeeds and the site breaks.

## Deliberately left out

These are common in larger team setups, and left out as more weight than a one-person app
needs: mise tasks, husky + lint-staged (prek covers it), ESLint + Prettier (Biome),
Storybook, knip, sharded test runs, per-PR preview environments, release bots, paths-filter
CI with an aggregate check, and Terraform-managed env vars. Add one when an app actually
needs it.

## Porting a Lovable (or other generated) prototype

What the skywatch and starspace ports did:

1. Copy the template in. Delete `.lovable/`, the Vite, ESLint, PostCSS and Tailwind configs,
   `index.html`, bun and npm lockfiles, `lovable-tagger`, and the 40-odd unused shadcn files.
2. Move the original prompt and intent from the README into `docs/product.md`.
3. Put pure logic in helpers or plain modules first, with tests. Then rebuild the UI under
   the component rule, adding only the shadcn primitives the app actually uses.
4. Drop dependencies the platform covers: react-router (App Router), next-themes (the
   template's theme), react-query for one or two fetches, toasts nobody needs.
5. Fake outside services in e2e with fixtures. Never call them from tests.
6. Start a fresh git history once it passes `scripts/check.sh`.
