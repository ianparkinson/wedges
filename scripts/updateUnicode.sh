#!/usr/bin/env bash
# Moves the @unicode/unicode dependency, an alias of a package such as
# @unicode/unicode-18.0.0, to the latest release of the package for the latest
# version of Unicode on npm, and writes a pull request description for the
# change:
#
#   scripts/updateUnicode.sh body.md
#
# The description lists the cuneiform names that the update adds or changes.
# Prints a commit title and message as title=... and commit-message<<...
# lines, which the Update Unicode workflow reads as step outputs, or nothing
# when the dependency is already the latest. Run from the repo root, after
# npm ci.
set -euo pipefail

body=$1
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

published() {
  npm view "@unicode/unicode-$1" version > /dev/null 2>&1
}

installed() {
  node -p 'const p = require("@unicode/unicode/package.json"); `${p.name} ${p.version}`'
}

from=$(installed)
current=$(node -p 'require("@unicode/unicode/package.json").name.replace("@unicode/unicode-", "")')
IFS=. read -r major minor _ <<< "$current"

# Unicode versions are numbered major.minor.0. Step to the next minor or
# major version for as long as one is published.
latest=$current
while true; do
  if published "$major.$((minor + 1)).0"; then
    minor=$((minor + 1))
  elif published "$((major + 1)).0.0"; then
    major=$((major + 1))
    minor=0
  else
    break
  fi
  latest=$major.$minor.0
done

npx tsx scripts/unicode/listNames.ts > "$work/before.txt"
npm install --save-dev "@unicode/unicode@npm:@unicode/unicode-$latest@latest" >&2
if git diff --quiet package.json package-lock.json; then
  exit 0
fi
npx tsx scripts/unicode/listNames.ts > "$work/after.txt"
to=$(installed)
title="Update @unicode/unicode to $to"

{
  echo "Moves \`@unicode/unicode\` from \`$from\` to [\`$to\`](https://www.npmjs.com/package/@unicode/unicode-$latest)."
  echo
  if diff "$work/before.txt" "$work/after.txt" > /dev/null; then
    echo "No cuneiform character names change."
  else
    echo "Cuneiform character names, before (-) and after (+):"
    echo
    echo '```diff'
    diff -U0 "$work/before.txt" "$work/after.txt" | grep '^[-+][^-+]' || true
    echo '```'
  fi
} > "$body"

echo "title=$title"
echo "commit-message<<END_OF_COMMIT_MESSAGE"
echo "$title"
echo
echo "From $from to $to."
echo "END_OF_COMMIT_MESSAGE"
