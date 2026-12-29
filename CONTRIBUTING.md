# Contributing to Wedges

This page explains how to set up Wedges, run it, and find your way around the code and docs.

## Set up

You need [Node.js](https://nodejs.org/en/download) 26 or later. The exact version is in `.nvmrc`.

```bash
npm install
npx playwright install chromium webkit   # for the end-to-end tests
npm run dev
```

`npm run dev` serves the app at http://localhost:5173/wedges/, and on your local network, so that you can try it on a phone. The skeleton review page is at http://localhost:5173/wedges/review.html.

## Commands

| Command                           |                                                                                                |
| --------------------------------- | ---------------------------------------------------------------------------------------------- |
| `npm run dev`                     | Starts the development server.                                                                 |
| `npm run check`                   | Runs the type checks, lint, format check, and unit, component, and data tests.                 |
| `npm run e2e`                     | Runs the Playwright tests on emulated phones, against the production build, in Docker.         |
| `npm run e2e:ui`                  | Opens the Playwright tests in Playwright's UI mode, at http://localhost:8080.                  |
| `npm run screenshots`             | Runs the screenshot tests in Docker. See [Testing](docs/testing.md#screenshot-tests).          |
| `npm run screenshots:update`      | Takes the screenshots afresh, in Docker.                                                       |
| `npm test` / `npm run test:watch` | Runs Vitest's unit, component, and data tests only.                                            |
| `npm run format`                  | Rewrites files with Prettier.                                                                  |
| `npm run build`                   | Builds the production app into `dist/`.                                                        |
| `npm run preview`                 | Serves the production build from `dist/` locally.                                              |
| `npm run bench:accuracy`          | Runs the accuracy benchmark. See [Testing](docs/testing.md#accuracy-benchmark).                |
| `npm run bench:performance`       | Runs the performance benchmark. See [Testing](docs/testing.md#performance-benchmark).          |
| `npm run sort-skeletons`          | Puts skeleton files back in order after you edit them by hand: those given after `--`, or all. |
| `npm run osl-summary`             | Counts what the sign data built from `data/osl.asl` holds.                                     |
| `npm run build-usage -- <zips>`   | Rebuilds `data/usage/` from Oracc project zips. See [Usage data](docs/usage-data.md).          |
| `npm run usage-report -- <dir>`   | Reports how `data/usage/` differs from the usage files in another folder.                      |

## Make a change

Before you change the code, read [Architecture](docs/architecture.md) and [Code style](docs/code-style.md).

## CI and deployment

The following workflows run on every pull request:

- **CI** (`.github/workflows/ci.yml`) runs `npm run check`, then the end-to-end, accessibility, and screenshot tests. It also runs on every push to `main`.
- **Accuracy Benchmark** (`.github/workflows/accuracy-benchmark.yml`) runs when a pull request could change recognition. See [Testing](docs/testing.md#accuracy-benchmark).

When CI passes on `main`, `.github/workflows/deploy.yml` deploys the app to GitHub Pages at https://ianparkinson.github.io/wedges/.

**Update screenshots** (`.github/workflows/update-screenshots.yml`) runs by hand, on a branch whose screenshots need taking afresh. See [Testing](docs/testing.md#screenshot-tests).

Other workflows keep the data and dependencies up to date. See [Automated updates](docs/automated-updates.md).

All workflows use standard GitHub-hosted runners, such as `ubuntu-latest`, which cost nothing for public repositories.

## Repository layout

- `src/`: the app, in layers. See [Architecture](docs/architecture.md).
- `data/`: sign skeletons and their JSON Schema, the fonts they were traced over, a copy of the Oracc Sign List, and value usage counted from Oracc's glossaries.
- `test/`: test setup, shared test helpers, and tests that use the real data or seeded synthetic drawings.
- `e2e/`: Playwright tests.
- `build/`: the Vite plugins that build data into the app, and the code they share with the scripts.
- `scripts/`: Node and shell scripts to run by hand or from workflows.
- `public/`: files served as they are, such as the favicon.
- `docs/`: the documentation listed below.

## Documentation

- [Architecture](docs/architecture.md): the stack, the layers, and app-wide choices.
- [Code style](docs/code-style.md): how to write code, comments, and docs.
- [Testing](docs/testing.md): the tests, data checks, and benchmarks.
- [Automated updates](docs/automated-updates.md): the workflows that keep data, fonts, and dependencies current.
- [Stroke recognition](docs/stroke-recognition.md): how a touch trace becomes a wedge or a Winkelhaken.
- [Matching](docs/matching.md): how strokes are matched against sign skeletons and ranked.
- [Skeleton format](docs/skeleton-format.md): the format of the skeleton files, and of the shapes that describe each sign.
- [Review tooling](docs/review-tooling.md): the redraw check and the skeleton review page.
- [Sign data](docs/sign-data.md): names, values, compounds, variants, and sequences from the Oracc Sign List.
- [Usage data](docs/usage-data.md): how the app counts how often each value is used in Sumerian and Akkadian, and how it uses the counts.
- [Lookup](docs/lookup.md): how a query finds signs and sequences by name or value.
- [Prior art](docs/prior-art.md): related projects and data sources.
