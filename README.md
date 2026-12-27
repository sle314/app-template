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
# rename: "app-template" in site/package.json, AGENTS.md and LICENSE's copyright line, the
# site name and description in site/messages/en.json; rewrite this README's opening for the
# new app; keep docs/ideas.md's heading and empty its list
# draw the app's own mark in site/src/app/icon.svg, then make its other icons ("Icons")
python3 -I scripts/app-icon.py
cd site && pnpm install && cd .. && uvx prek install
scripts/check.sh --quick
git add -A && git commit -m "Start <name> from app-template"
# unless the app needs accounts, take sign-in out ("Remove sign-in"), check and commit again
scripts/remove-sign-in.sh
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
| `pnpm e2e:build && pnpm e2e` | Playwright against a production build with sign-in off, whatever `.env.local` holds (once per machine first: `pnpm exec playwright install chromium firefox webkit`) |
| `pnpm format` | Biome fixes |
| `scripts/check.sh` | everything CI runs, installing Playwright's browsers if needed (`--quick` skips the audit, build and e2e) |

## Icons

`site/src/app/icon.svg` is the site's mark, the icon modern browsers show. The template's is a
placeholder: draw each app its own, on a 32-unit square with the tile first (the home-screen
icon stretches it to fill its square), and name it in its `<title>`. Then
`python3 -I scripts/app-icon.py` draws `favicon.ico` (for browsers without SVG icons) and
`apple-icon.png` (home screens, the tile filling the square) from it; run it again whenever the
mark changes. It reads flat shapes only: `rect` (with `rx`), `circle`, `ellipse` and `polygon`,
each with its own `#rgb` or `#rrggbb` fill and an optional `opacity` or `fill-opacity`, in plain
numbers; it stops at a group, transform, stroke or style rather than draw it wrong.

## Deploy

A push to `main` runs the checks, then `.github/workflows/deploy.yml` builds on Vercel and
puts the build live, as long as no later commit on `main` changes the site meanwhile; a push
of only `docs/` and Markdown runs nothing. It runs the Vercel CLI
installed from `.github/vercel/package-lock.json` (to move to a newer CLI, change its version
in `.github/vercel/package.json`, run `npm install --prefix .github/vercel --ignore-scripts`
and commit both; its `.npmrc` makes npm, from Node 26 on, take only releases a week old, as
in `site/`). Vercel's own Git builds are
off (`site/vercel.json`), so nothing unchecked deploys. Once per app:

1. `cd site && npx vercel@69.5.1 link` (creates the Vercel project; set its root directory to `site`).
   Server code runs in `fra1` (Frankfurt, `regions` in `site/vercel.json`); pick the region
   nearest the app's users.
2. In GitHub, add an environment `production` with the secrets `VERCEL_TOKEN`,
   `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID` (the last two are in `site/.vercel/project.json`).
   A private repo on GitHub Free gets no environment secrets: add the three as repository
   secrets instead. The workflow reads either.
3. In GitHub → Settings → Advanced Security, turn on Dependabot alerts and Dependabot
   security updates. Without them `.github/dependabot.yml` opens no npm PRs: for npm it is
   security-only. GitHub Actions get one grouped version PR a month.

## Hook up Google sign-in

The site ships with Google sign-in turned off: no button shows, and `/api/auth/*` answers
404, until all three keys below are set. A visitor signs in with Google and the site keeps only
Google's id for them, in an encrypted cookie (no database), for 30 days from sign-in.

1. In the [Google Cloud console](https://console.cloud.google.com/), open **Google Auth
   Platform** (OAuth consent screen) for a new or existing project:
   - Audience: **External**.
   - Branding: the app's name, a support email, the home page, `/privacy` as the privacy
     policy link, and the production domain under authorised domains.
   - Data access: add no scopes. The app asks only for `openid`, so the consent screen asks
     to sign in and nothing more (no email or profile).
   - Publish the app (**In production**); while it is in Testing, only listed test users can
     sign in.
2. Clients → **Create client** → Web application. Authorised redirect URIs:
   `http://localhost:3000/api/auth/callback/google` and
   `https://<production domain>/api/auth/callback/google`. Google takes no wildcards, so a
   Vercel preview URL can't sign in unless its fixed domain is added here too.
3. Make a secret for the session cookie: `openssl rand -base64 33`. Changing it later signs
   everyone out, and is the only way to end sessions: one can't be revoked on its own, so if
   a cookie or the secret may have leaked, change the secret and deploy.
4. Put the keys where the site runs:
   - `site/.env.local` for dev: `BETTER_AUTH_SECRET`, `GOOGLE_CLIENT_ID`,
     `GOOGLE_CLIENT_SECRET`, and `BETTER_AUTH_URL=http://localhost:3000`.
   - Vercel → the project → Settings → Environment Variables, Production: the same three, and
     `SITE_URL=https://<production domain>`, without which a production build keeps sign-in
     off. Optionally `PRIVACY_CONTACT_URL`, which adds a contact to `/privacy`.
   - The header is built with these, so a change applies only from the next deploy: push to
     `main`, or run the deploy by hand (GitHub → Actions → deploy → Run workflow). Never use
     Vercel's Redeploy button, which skips the checks.
5. Check it: sign in, see "Sign out", reload, sign out. Then the same on the production
   domain, at the address in `SITE_URL`: Better Auth refuses a sign-in started from any other
   address (403), the deploy's `.vercel.app` one included. A session lasts 30 days from
   sign-in; then the visitor signs in again.

The site refuses (403) a sign-in another site starts, even for a visitor with no cookies yet. A
page address over 700 characters, too long for Better Auth's sign-in cookie, comes back from
Google as its path alone.

The browser tests run with sign-in off and never talk to Google; the unit tests cover signing
in, through Better Auth's own API, with its Origin and CSRF checks on as in production.

## Remove sign-in

For an app with no accounts: from a clean working tree, run `scripts/remove-sign-in.sh`. It
deletes `site/src/account/`, `site/src/app/api/auth/`, sign-in's messages
(`site/messages/en/account.json`), `site/e2e/sign-in-off.spec.ts`, the rate limiter if
nothing else uses it, and better-auth; takes out the few lines that reach them (the header,
`/privacy`, the client namespaces, the blanked keys for e2e, `.env.example`); drops this
section, the one before it, AGENTS.md's "Sign-in" section and `asOwner` bullet, and the docs'
pointers to the script and `src/account/`. It stops at the first edit that finds nothing to
change. Then it deletes itself and lists the lines that still mention sign-in, to edit by
hand: how-we-build's credit, Text and Sign-in rows, `messages/` line and the route-handler
and secrets notes, AGENTS.md's messages and `useStore` bullets, and the comment in
`site/src/i18n/messages.ts`. AGENTS.md's note on carrying sign-in fixes to the template can
stay. `/privacy` and the footer stay too. Then `scripts/check.sh` should pass.

## Licence

The code is under the MIT licence (`LICENSE`). An app started from it keeps the licence
unless it changes it; `/new-app` puts the app's name in the copyright line.
