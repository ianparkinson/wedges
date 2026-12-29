#!/usr/bin/env bash
# Runs the end-to-end or screenshot tests in Playwright's Docker image, the
# one CI uses:
#
#   scripts/playwright.sh e2e [--ui] [options]
#   scripts/playwright.sh screenshots [--update]
#
# The image has Playwright's browsers installed, and screenshots differ
# slightly from one machine to another, so they're only taken there. Outside
# the image, this runs itself inside it with Docker, using the repo's
# node_modules. Run from the repo root, after npm ci.
#
# e2e passes its options on to `playwright test`. With --ui, Playwright's UI
# mode is served at http://localhost:8080, because the container has no
# display to open it on. The container then shares the host's network,
# because UI mode shows test steps from a second server on a random port.
set -euo pipefail

command=${1:-}
shift || true

ui=false
for arg in "$@"; do
  if [[ "$arg" == --ui ]]; then ui=true; fi
done

# Playwright's image keeps its browsers in /ms-playwright.
if [[ "${PLAYWRIGHT_BROWSERS_PATH:-}" != /ms-playwright ]]; then
  version=$(node -p 'require("./package-lock.json").packages["node_modules/@playwright/test"].version')
  network=()
  if $ui; then network=(--network host); fi
  exec docker run --rm --init \
    --user "$(id -u):$(id -g)" --env HOME=/tmp \
    --volume "$PWD:$PWD" --workdir "$PWD" \
    "${network[@]}" \
    "mcr.microsoft.com/playwright:v$version" \
    scripts/playwright.sh "$command" "$@"
fi

case "$command" in
  e2e)
    if $ui; then
      set -- "$@" --ui-host=127.0.0.1 --ui-port=8080
    fi
    exec npx playwright test --grep-invert @screenshot "$@"
    ;;
  screenshots)
    if [[ "${1:-}" == "--update" ]]; then
      # Start from nothing, so screenshots of removed tests go too.
      find src e2e -type d -name __screenshots__ -prune -exec rm -rf {} +
      npx vitest run --project screenshots --update
      npx playwright test --grep @screenshot --update-snapshots=all
    else
      npx vitest run --project screenshots
      npx playwright test --grep @screenshot
    fi
    ;;
  *)
    echo "Usage: scripts/playwright.sh e2e [--ui] [options] | screenshots [--update]" >&2
    exit 2
    ;;
esac
