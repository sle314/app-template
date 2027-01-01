# Working on app-template

<!-- Replace this paragraph with one or two sentences on what the app does. -->
A starting point for a new app. `README.md` explains how to run it; ideas for later go in
`docs/ideas.md`.

| Part | What | Stack |
|---|---|---|
| `site/` | the app | Next.js 16, React 19, Tailwind 4, shadcn/ui (Base UI), next-intl |

The dev site runs on port 3000. The user runs the dev site themselves.

## Commands

`scripts/check.sh` runs everything CI runs, in order (`scripts/check.sh site`, `hooks` or
`semgrep` for one part, `--quick` to leave out the audit, build and browser tests).

```sh
# site/
pnpm check                      # Biome, TypeScript, Vitest
pnpm e2e:build && pnpm e2e      # Playwright, against a production build, sign-in off
```

Commit hooks (prek: Biome, tsc) only format, lint and type-check; the pre-push hook adds the
tests and Semgrep; the build and e2e run in CI and `scripts/check.sh`. Never skip a hook.
`.claude/settings.json` denies Claude's Read and Edit tools on real `.env` files (`.env`,
`.env.local`, `.env.*.local`, `.env.production`, `.env.development`, `.env.test`,
`.env.hosted`) and denies `git push`, also after `-C`, `-c`, `-P`, `--no-pager`, `--git-dir=`
or `--work-tree=` (an option it doesn't list gets through). A shell command can still read
those files: the rule guards against accidents, it is not a wall. Don't work around it, ask.
After each edit, `.claude/hooks/lint-edited-file.py` formats and lints that file and hands
back what it can't fix: fix it before moving on. Its tests are in `.claude/hooks/tests/`
(`scripts/check.sh hooks`, which also tries `scripts/remove-sign-in.sh` on a copy).

`site/AGENTS.md` is written by `next dev`; leave it as it is. This Next.js is newer than
most training data: read `site/node_modules/next/dist/docs/` before using a Next API.

## Code

- Modern, modular, DRY; small files with one job each. Before writing a helper, hook, style
  piece or test fake, look for an existing one and use it rather than a near-copy; share a
  piece only when it names one concept, not because two things look alike.
- Types all the way: no `any`, `@ts-ignore` or `biome-ignore` to silence a checker (a
  `biome-ignore` with a real reason, like the constant theme script, is the exception).
- Logic that can be a pure function is one, in a `.helpers.ts` file, its tests beside it.
- Test what would hurt if it broke (data, security, the guard on server actions, anything a
  person relies on) and its common cases; leave out unlikely edge cases and trivial code. One
  test per behaviour, not per input; one test that walks a flow beats many tiny ones. Keep the
  suite fast, and merge or delete a test that only repeats another. The rules below that ask
  for a specific test still hold.
- Test fakes and data builders live in `site/src/testing/`, one `<name>.fixture.ts` each
  (`memoryStorage()` in `storage.fixture.ts` is the example). A builder for a kind of row
  gives every field a default and the test names only the ones it checks (`row("Title", {
  plays: 3 })`), so a new column is one edit, not one per test.
- Browser tests find elements by what a visitor reads, built from the messages with `t` from
  `site/e2e/text.ts` (`t("home.click")`), never a literal or regex copy of the text, so a
  copy edit can't leave a test passing on stale words. A test that reads computed styles
  first awaits each of the element's `getAnimations()` `finished`: reduced motion shortens
  an animation, it still runs to its last frame.
- Comments and logging: read `docs/comment-style.md` before writing or editing code, every
  time. It is short, and it is the only place those rules are written down.
- Every interface text in `site/messages/en.json` (ICU, next-intl), except the `error`
  namespace, which lives in `site/messages/en/error.json` so the root error page can import
  it alone, and sign-in's, in `site/messages/en/account.json` so removing it deletes one
  file; the Biome rule in `site/lint/interface-text.grit` rejects literal words in JSX.
  Biome skips `src/shared/ui`, so that rule never checks the primitives: move a new
  primitive's literal texts (such as a screen-reader-only "Close") to messages by hand.
- Light and dark themes; pages work on phones; loading states for anything fetched (the
  `.skeleton` class in `globals.css` draws a shimmering placeholder, still under reduced motion,
  so give a box its size and that class).
- A button that is off and says why marks itself `aria-disabled` (doing nothing when pressed),
  not `disabled`, which takes it out of the focus order, so a screen reader never reads the
  note its `aria-describedby` points to; keep its resting look on hover.
- Text sizes in rem, never px, so text follows the browser's font setting (line heights,
  letter spacing and boxes sized to hold text too); borders, outlines and shadows stay in px.
  `site/lint/style-file.grit` refuses `text-[…px]`, `leading-[…px]` and `tracking-[…px]`.
  Check layouts at the largest browser font with `site/e2e/large-font.ts`: a new screen or
  row with text that could run off gets a check in `e2e/large-font.spec.ts` or its own spec.
- When an action removes the focused element (a closed panel, a removed item, a list drawn
  again), move focus on purpose to where the person carries on, and only after that action.
- A live region stays mounted, empty when there is nothing to say, so screen readers
  announce each change, a repeated one included.
- Forced colours (Windows high contrast) drop backgrounds and shadows: a card drawn only by
  a ring or shadow gets `forced-colors:border`, and a selected or pressed state shown only by
  its background gets `forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]`.
- A choice kept in `localStorage` goes through `createStoredChoice`
  (`site/src/shared/stored-choice.ts`): it keeps working for the page when storage refuses a
  write and follows other tabs. Reach storage only through `pageStorage()`
  (`shared/page-storage.ts`), which answers null when the browser blocks site data. The theme
  (`layout/theme.ts`) is the example. A hook reads any store React follows (a stored choice,
  the signed-in state) with `useStore` (`shared/use-store.ts`), not `useSyncExternalStore`.
  A stored value that isn't a choice (a draft, a list) is kept as JSON under one key: read
  it through a type guard, remove and log one that fails it (this version could never read it),
  and never throw from loading or saving, so a refusing browser only loses what it couldn't keep.
- A `"use client"` component that reads a message namespace needs it in `CLIENT_NAMESPACES`
  (`site/src/i18n/index.ts`), or it gets no text in the browser; a unit test checks.
  The test only sees files that start with `"use client"`: a component without it that a
  client component imports needs its namespace added by hand.
- Outside services go through one small client module per service, never `fetch` scattered
  through components. It calls `fetchJson` (`site/src/shared/fetch-json.ts`: a timeout, and a
  typed outcome for a success, an error status, a body that isn't JSON, or no answer, never a
  thrown error) and turns that into what its callers need, as `account/session-check.ts`
  does. Tests never call real services.
- The content security policy in `site/next.config.ts` lets the browser load only from this
  site: an outside host it must reach (images, a browser-side fetch) goes into the matching
  directive. Every e2e test fails on a violation on any of its pages (`site/e2e/csp.ts`; import
  `test` from there; a browser context a test makes itself needs `watchCspViolations`, and a
  page or context it closes, `flushAndClose`).
- Every export of a `"use server"` file is a public endpoint anyone can call: each one goes
  through `asOwner` (`site/src/account/owner-action.ts`: signed-in owner, a per-owner rate
  limit, never a thrown error), and each actions file's test calls every export signed out
  and checks each answers `SIGNED_OUT`. `site/src/account/actions.ts` and its test are the
  example to copy.
- Ask before adding a dependency.

## Sign-in

- Google sign-in through Better Auth with no database (`site/src/account/create-auth.ts`), on
  only when `BETTER_AUTH_SECRET`, `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are all set
  (`sign-in-settings.ts`; in production also `SITE_URL` or `BETTER_AUTH_URL`). Off, there is
  no button, `/api/auth/*` answers 404, and `currentOwner()` is null without building
  anything. README "Hook up Google sign-in" has the user's steps.
- A visitor is their owner id, `google:<Google's sub>`, set from the Google profile in the
  user field `owner`. Never key anything by Better Auth's `user.id`, which is new at every
  sign-in without a database. Server code asks `currentOwner()` (`account/session.ts`), which
  counts a session it can't read as signed out; keep request-time reads in there.
- Only the routes a Google sign-in needs are served (`SERVED` in `create-auth.ts`); every
  other Better Auth route answers 404, so no one can set their own `owner`. Add one only with
  a test that it can't set `owner`.
- The session is an encrypted cookie holding only `owner` (no email, name, picture, IP or
  browser), and lasts 30 days from sign-in; nothing extends it. Google is asked for `openid`
  alone, and a posted ID token is refused. A sign-in another site starts is refused (403), cookies
  or not (`formCsrfMiddleware` in `hooks.before`), and the tests keep Better Auth's Origin checks
  on (`disableOriginCheck: false`), which it turns off under NODE_ENV=test.
- The `signed-in` cookie is a hint the page reads to choose "Sign in" or "Sign out", so pages
  stay prerendered. It is never trusted: every server check reads the session. Server code
  can't set cookies, as there is no `nextCookies` plugin; add it only for a server action
  that signs in or out, and then clear the hint on HTTP requests alone (`ctx.request`), or
  every server action's session read drops the router's cache.
- e2e runs with sign-in off only (`e2e/sign-in-off.spec.ts`); signing in is covered by the
  unit tests in `create-auth.test.ts`, which sign in through Better Auth's API. No test calls
  Google, and no test secret is committed.
- Once a page shows account data a write could put in the wrong account (another tab signed
  in as someone else), give the page an account fingerprint, a short keyed hash (HMAC with the
  server's secret) of the owner id, and have `asOwner` refuse a write whose fingerprint isn't
  the signed-in owner's. Once the app stores anything per owner, add a delete-account action
  that removes every row of the owner, and say so on `/privacy`. When rows must not be tied
  back to a Google account, key them by an HMAC of the owner id with a key that never changes
  rather than by the id.

## Site components

A component's logic and its look live in separate files, side by side in its feature
folder. For `panel-details.tsx`:

- `panel-details.tsx` puts the parts together. Each component in it gets its texts
  (`useTranslations`, or `getTranslations` when it is async), any React context
  (`use(Context)`), and everything else from one call named after it: `usePanelDetails()`
  from `use-panel-details.ts` if it needs state or effects, otherwise, when there is
  anything to work out, `panelDetailsView(…)` from `panel-details.helpers.ts`, given what
  it awaited or was handed, client or server alike. Its body and JSX only map lists to
  elements, branch on a flag or a missing value it was handed, and pass props on, handlers
  included; an inline callback that only binds a value to a handler is fine
  (`onClick={() => select(row.id)}`). No state, effects, router calls, comparisons,
  arithmetic, string building, reshaping data (the hook or view function returns it
  ready), `className` or `style`.
- `panel-details.style.tsx` holds its style components: small components named for their
  role (`PanelTitle`, `RetryButton`, not `GreySmallText`), each putting the Tailwind
  classes on one element. Differences are props (`<Bar empty />`, `<Swatch series={2} />`,
  with the class lookup in the style file), never a `className` passed in. No hooks,
  `"use client"`, `await` or data loading. Only its own `panel-details.tsx` imports it; a
  route's style file only that route's files.
- `use-panel-details.ts` holds the state, effects, refs, router calls and anything worked
  out from them, and returns named values and handlers (`{ isOpen, open, close }`). A ref
  for each item of a list comes from a callback cached per item, the same function on every
  render, so React doesn't detach and re-attach it. A file with several components has one
  hook or view function per component, all in its one `use-<name>.ts` or `<name>.helpers.ts`.
- Other pure functions and constants go in `<name>.helpers.ts`, or the feature's existing
  module when one fits, with unit tests in `<name>.helpers.test.ts`.

`"use client"` stays on the component that has it. The `shared/ui` primitives count as
style: use their `variant` and `size` directly, and wrap one in a style component as soon
as it needs a class; library parts such as Base UI's `Popover.Popup` too. Size a primitive
from a wrapping element rather than a `className` on it, and check the result in the
browser: `cn` does let a later class win a Tailwind conflict, but a primitive's classes
often sit on inner parts a `className` can't reach (a slider's track and thumb), and its own
classes are its design. Add primitives with `pnpm exec shadcn add <name>` (they land in
`src/shared/ui`, any hook they bring in `src/shared`); delete a new primitive's
`outline-none`, which hides the focus outline `globals.css` gives links and buttons. Route
files load their data; their markup follows the same rule, in `<feature>/<route>-page.style.tsx`
beside its view functions in `<route>-page.helpers.ts`, imported only by that route's files
(`layout/root.style.tsx`, the root layout's, also serves the root error and not-found
pages). `site/lint/style-file.grit` checks every style file and `component-file.grit` every
other `.tsx` under `site/src` except tests and `shared/ui`. The rest is left to review.

## Secrets and personal data

- Don't print or commit secrets. `.env*` files are git-ignored; read the `*.example` files
  for variable names. Ask before changing a real `.env` file.
- Keep personal details (names, emails, accounts) out of code, docs and commits.

## The template

Apps start from `app-template` (locally `~/dev/app-template`). When something learned in an app
would help any app (a fix to the tooling, hooks, checks, deploy, security headers or sign-in,
or a rule or pattern worth reusing), carry it over to `app-template` as well: its own commit
there, without that app's features, following that repo's AGENTS.md. Say in your report what
was carried over, or why it wasn't.

## Git

- Work on `main`, one logical commit at a time, with a message that says what and why.
- No AI attribution in commits or PRs (no `Co-Authored-By`, no "Generated with").
- Never push, force-push or open a PR unless the user asks. A push to `main` deploys the
  site once CI passes.
- Don't declare work done until the checks for the part you changed pass; say plainly what
  was run and what wasn't.
