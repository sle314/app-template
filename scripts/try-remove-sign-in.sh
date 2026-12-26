#!/usr/bin/env bash
# Runs remove-sign-in.sh on a throwaway copy of the last commit, so a template edit that moves
# one of its seams fails here rather than in a new app. pnpm is stubbed: no install, no network.
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
copy="$(mktemp -d)"
trap 'rm -rf "$copy"' EXIT

git -C "$root" archive HEAD | tar -x -C "$copy"
mkdir "$copy/.stub"
printf '#!/bin/sh\nexit 0\n' > "$copy/.stub/pnpm"
chmod +x "$copy/.stub/pnpm"
cd "$copy"
git init -q
echo .stub/ > .git/info/exclude
git add -A
git -c user.name=check -c user.email=check@localhost commit -qm copy

PATH="$copy/.stub:$PATH" scripts/remove-sign-in.sh > /dev/null
if git grep -n -e '@/account' -e better-auth -- site/src; then
  echo "try-remove-sign-in: sign-in code is still imported after removal" >&2
  exit 1
fi
echo "remove-sign-in.sh ran clean on a copy of HEAD"
