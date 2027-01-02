#!/usr/bin/env bash
# Downloads every public Oracc project's JSON, rebuilds data/usage/ from the
# glossaries in it, and writes a pull request description for the change,
# with a report of what changed:
#
#   scripts/updateUsage.sh body.md
#
# Prints a commit title and message as title=... and commit-message<<...
# lines, which the Update usage workflow reads as step outputs. Run from the
# repo root, after npm ci. Needs curl, jq, openssl and unzip, and about 2 GB
# of disk.
set -euo pipefail

body=$1
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

source scripts/oracc.sh

# A project's zip is named after it, with slashes as hyphens. Not every public
# project has one.
mkdir "$work/zips"
missing=()
for project in $(oracc "https://$host/projects.json" | jq -r '.public[]'); do
  zip="$work/zips/${project//\//-}.zip"
  if ! oracc -o "$zip" "https://$host/json/${project//\//-}.zip" 2> /dev/null; then
    rm -f "$zip"
    missing+=("$project")
  fi
done

cp -r data/usage "$work/before"
npm run --silent build-usage -- "$work"/zips/*.zip > "$work/summary.md"
npx prettier --log-level warn --write data/usage

title="Update sign usage from Oracc's glossaries"
{
  echo "Rebuilds \`data/usage/\` from the glossaries of every public Oracc project, downloaded from https://$host/json/."
  echo
  cat "$work/summary.md"
  echo
  echo "Public projects with no JSON to download: ${missing[*]:-none}."
  echo
  npm run --silent usage-report -- "$work/before"
} > "$body"

echo "title=$title"
echo "commit-message<<END_OF_COMMIT_MESSAGE"
echo "$title"
echo
cat "$work/summary.md"
echo "END_OF_COMMIT_MESSAGE"
