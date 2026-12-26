#!/usr/bin/env bash
# Takes Google sign-in out of an app that needs no accounts, then deletes itself. Run it once,
# from a clean working tree, in a new app copied from the template; review the diff after.
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$root"

if [[ -n "$(git status --porcelain)" ]]; then
  echo "remove-sign-in: commit or stash your changes first, so its diff stands alone" >&2
  exit 1
fi

# Each substitution must change the file, or the script stops, so a template change that moves
# a seam shows up here instead of leaving sign-in half removed.
edit() {
  local file="$1" expression before
  shift
  for expression in "$@"; do
    before="$(cat "$file")"
    perl -0pi -e "$expression" "$file"
    if [[ "$(cat "$file")" == "$before" ]]; then
      echo "remove-sign-in: found nothing to change in $file for: $expression" >&2
      exit 1
    fi
  done
}

git rm -rq site/src/account site/src/app/api/auth site/messages/en/account.json \
  site/e2e/sign-in-off.spec.ts

edit site/src/layout/site-header.tsx \
  's/^import \{ HeaderAccount \} from "\@\/account";\n//m' \
  's/^\s*<HeaderAccount \/>\n//m'
edit site/src/app/privacy/page.tsx \
  's/^import \{ accountPrivacySections \} from "\@\/account";\n//m' \
  's/^\s*featureSections: await accountPrivacySections\(\),\n//m'
edit site/src/i18n/messages.ts 's/^import account from .*\n//m' 's/\.\.\.account, //'
edit site/src/i18n/index.ts 's/^\s*"account",\n//m'
edit site/.env.example 's/^# Google sign-in.*?^# BETTER_AUTH_URL=.*?\n\n//ms'
edit site/package.json 's/env BETTER_AUTH_SECRET= GOOGLE_CLIENT_ID= GOOGLE_CLIENT_SECRET= //'
edit site/playwright.config.ts 's/^\s*\/\/ Sign-in stays off.*?^\s*env: \{ BETTER_AUTH_SECRET.*?\n//ms'
edit AGENTS.md \
  's/^## Sign-in\n.*?(?=^## )//ms' \
  's/, sign-in off$//m' \
  's/^- Every export of a `"use server"` file.*?(?=^- )//ms' \
  's/, as `account\/session-check\.ts`\s+does\./\./'
edit README.md \
  's/^## Hook up Google sign-in\n.*?(?=^## Licence)//ms' \
  's/^# unless the app needs accounts.*\nscripts\/remove-sign-in\.sh\n//m' \
  's/ with sign-in off, whatever `.env.local` holds//'
edit AGENTS.md 's/, which also tries `scripts\/remove-sign-in\.sh`\s+on a copy//'
edit scripts/check.sh 's/^\s*step "remove-sign-in on a copy".*\n//m'
edit .github/workflows/site.yml \
  's/^\s*- name: remove-sign-in\.sh runs on a copy\n\s*working-directory: \.\n\s*run: \S+\n//m'
edit docs/how-we-build.md 's/^scripts\/remove-sign-in\.sh .*\n//m' 's/^  src\/account\/ .*\n//m'

if ! git grep -q "shared/rate-limiter" -- site/src ':!site/src/shared/rate-limiter.test.ts'; then
  git rm -q site/src/shared/rate-limiter.ts site/src/shared/rate-limiter.test.ts
fi

(cd site && pnpm remove better-auth && pnpm exec biome check --write --no-errors-on-unmatched src)
git rm -q scripts/remove-sign-in.sh scripts/try-remove-sign-in.sh

echo
echo "Sign-in is out. What still mentions it, mostly docs, to edit by hand:"
git grep -n -i -e "account/" -e "@/account" -e accountPrivacy -e better-auth -e "better auth" \
  -e account.json -e signInOn -e asOwner -e "sign-in" -e "signed-in" -e BETTER_AUTH \
  -e GOOGLE_CLIENT -- ':!*.lock' ':!*lock.yaml' || echo "(nothing)"
echo
echo "Then run scripts/check.sh."
