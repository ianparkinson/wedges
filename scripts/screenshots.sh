#!/usr/bin/env bash
# Runs the screenshot tests, or with --update, takes the screenshots afresh:
#
#   scripts/screenshots.sh [--update]
#
# Screenshots differ slightly from one machine to another, so they're only
# taken in Playwright's Docker image, the one CI uses. Outside the image, this
# runs itself inside it with Docker, using the repo's node_modules. Run from
# the repo root, after npm ci.
set -euo pipefail

# Playwright's image keeps its browsers in /ms-playwright.
if [[ "${PLAYWRIGHT_BROWSERS_PATH:-}" != /ms-playwright ]]; then
  version=$(node -p 'require("./package-lock.json").packages["node_modules/@playwright/test"].version')
  exec docker run --rm --init \
    --user "$(id -u):$(id -g)" --env HOME=/tmp \
    --volume "$PWD:$PWD" --workdir "$PWD" \
    "mcr.microsoft.com/playwright:v$version" \
    scripts/screenshots.sh "$@"
fi

if [[ "${1:-}" == "--update" ]]; then
  # Start from nothing, so screenshots of removed tests go too.
  find src e2e -type d -name __screenshots__ -prune -exec rm -rf {} +
  npx vitest run --project screenshots --update
  npx playwright test --grep @screenshot --update-snapshots=all
else
  npx vitest run --project screenshots
  npx playwright test --grep @screenshot
fi
