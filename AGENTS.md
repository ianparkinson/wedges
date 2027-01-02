# AGENTS.md

Instructions for AI agents working in this repo. Everything that applies to people as well is in [CONTRIBUTING.md](CONTRIBUTING.md) and [docs/](docs/), so read those too.

## Before you change anything

Read [CONTRIBUTING.md](CONTRIBUTING.md), [Code style](docs/code-style.md), and [Testing](docs/testing.md), and then the page in `docs/` for the area you're changing. [Architecture](docs/architecture.md) describes the layers in `src/`.

## Rules

1. **Never commit or push to `main`.** Work on a branch and open a pull request for Ian to review, however small the change.
1. **`npm run check` must pass before you push.**
1. **Don't disable a lint rule to get past it**, least of all the layer rules.
1. **Keep the docs current.** Update the page that describes the code in the same pull request, and update this file when a rule here changes.
1. **Don't change What's new unless you're asked to.** Its entries, in [news.tsx](src/features/about/news.tsx), record only major features, and the maintainer decides what goes in.
1. **Don't change how the app looks by accident.** If the screenshot tests fail, check the diff images. If the change is intended, run `npm run screenshots:update`, look at the new screenshots, and say what changed in the pull request. In a cloud container without a running Docker daemon, start one with `dockerd > /tmp/dockerd.log 2>&1 &` first. See [Testing](docs/testing.md#screenshot-tests).
1. **Don't change recognition by accident.** Before and after a change to `src/core/matcher`, run `npm run bench:accuracy` and compare the results. If a change is intended, say what changed and why in the pull request. See [Testing](docs/testing.md#accuracy-benchmark).
