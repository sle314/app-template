# app-template

A starting point for a new web app: Next.js 16, React 19, Tailwind 4, shadcn/ui on Base UI,
next-intl, Biome, Vitest and Playwright, checked in CI and deployed to Vercel from GitHub
Actions. `docs/how-we-build.md` explains every choice; `AGENTS.md` is the rulebook agents
follow.

## Requirements

- Node 26: with [mise](https://mise.jdx.dev), the committed `mise.toml` selects it in this
  folder without any user config (`mise trust && mise install` once per checkout). CI and
  Vercel read `.node-version`; change both together.
- pnpm 12, pinned in `site/package.json`. Node 26 no longer bundles corepack, so
  `npm install -g corepack && corepack enable` provides it.
- Docker, for Semgrep.
- uv, for prek, the git hook runner.

## Start a new app

In Claude Code, `/new-app <name>` does all of this. By hand:

```sh
# Committed files only, so no .vercel link, .env file or build output comes along.
mkdir ~/dev/<name> && git -C ~/dev/app-template archive HEAD | tar -x -C ~/dev/<name>
cd ~/dev/<name> && git init -b main
# rename: "app-template" in site/package.json and AGENTS.md, the site name and description
# in site/messages/en.json; rewrite this README's opening for the new app
cd site && pnpm install && cd .. && uvx prek install
scripts/check.sh --quick
git add -A && git commit -m "Start <name> from app-template"
```

## Run it

```sh
cd site
pnpm install
pnpm dev            # http://localhost:3000
```

| Command | Does |
|---|---|
| `pnpm check` | Biome, TypeScript, Vitest |
| `pnpm build && pnpm e2e` | Playwright against a production build with sign-in off, so with none of its keys in `.env.local` (`scripts/check.sh` blanks them; once per machine first: `pnpm exec playwright install chromium firefox webkit`) |
| `pnpm format` | Biome fixes |
| `scripts/check.sh` | everything CI runs, installing Playwright's browsers if needed (`--quick` skips the audit, build and e2e) |

## Deploy

A push to `main` runs the checks, then `.github/workflows/deploy.yml` builds on Vercel and
puts the build live, as long as `main` hasn't moved on meanwhile. It runs the Vercel CLI
installed from `.github/vercel/package-lock.json` (to move to a newer CLI, change its version
in `.github/vercel/package.json`, run `npm install --prefix .github/vercel --ignore-scripts`
and commit both; its `.npmrc` makes npm, from Node 26 on, take only releases a week old, as
in `site/`). Vercel's own Git builds are
off (`site/vercel.json`), so nothing unchecked deploys. Once per app:

1. `cd site && npx vercel@69.4.0 link` (creates the Vercel project; set its root directory to `site`).
   Server code runs in `fra1` (Frankfurt, `regions` in `site/vercel.json`); pick the region
   nearest the app's users.
2. In GitHub, add an environment `production` with the secrets `VERCEL_TOKEN`,
   `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID` (the last two are in `site/.vercel/project.json`).
   A private repo on GitHub Free gets no environment secrets: add the three as repository
   secrets instead. The workflow reads either.
3. In GitHub → Settings → Advanced Security, turn on Dependabot alerts and Dependabot
   security updates. Without them the security-only `.github/dependabot.yml` opens no PRs.
