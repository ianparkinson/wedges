# Testing

This page describes how Wedges is tested: the tests that run on every pull request, the screenshot tests, the checks on the data, and the two benchmarks that measure recognition.

| Level                        | Tool                             | When it runs                                          |
| ---------------------------- | -------------------------------- | ----------------------------------------------------- |
| Unit (`core`, `lib`)         | Vitest                           | Every pull request, in `npm run check`                |
| Component                    | Vitest and React Testing Library | Every pull request, in `npm run check`                |
| Data                         | Vitest                           | Every pull request, in `npm run check`                |
| End-to-end and accessibility | Playwright and axe-core          | Every pull request, in CI                             |
| Screenshot                   | Vitest browser mode, Playwright  | Every pull request, in CI                             |
| Accuracy benchmark           | `npm run bench:accuracy`         | In CI, on pull requests that could change recognition |
| Performance benchmark        | `npm run bench:performance`      | By hand                                               |

## Write tests

- **State what you expect and why.** Write cases by hand, with descriptive names, so that a failure says what broke.
- **Don't use golden or snapshot files** of generated output. Their diffs can't be reviewed. [Screenshots](#screenshot-tests) are the exception, because GitHub shows their diffs as images.
- **Don't use randomized brute-force tests.** Their failures can't be acted on. Seeded synthetic drawings, which give the same cases on every run, are fine.
- **Query components the way a user finds them**, by role and accessible name.

## Unit and component tests

Unit tests sit beside the code they test, such as `rank.test.ts` beside `rank.ts`. Tests that need the real data or many synthetic drawings are in `test/`:

- `test/strokeRecognition.test.ts` checks that synthetic traces come back as the strokes drawn. See [Stroke recognition](stroke-recognition.md#tests).
- `test/ranking.test.ts` checks that every skeleton, drawn cleanly in a random stroke order, is among the three candidates shown.
- `test/lookup.test.ts` checks the first result for about 30 queries on the real data. See [Lookup](lookup.md#tests).

Every test file runs in jsdom, in Vitest's `vmThreads` pool. That pool builds one jsdom for each worker, rather than one for each file as the default pool does, and runs each file in its own VM context, so files stay isolated. It cut the run from about 15 seconds to about 5. Sharing one environment across files with `isolate: false` was faster still, but would let one file's state leak into the next. If a test fails only under `vmThreads`, suspect the pool: built-in globals differ between VM contexts, so an `instanceof` check against an object from Node can fail. To go back to the default pool, remove the `pool` line from `vite.config.ts`.

## Data tests

The tests in `test/data/` check the data in `data/`:

- `skeletons.test.ts` checks each skeleton file against its JSON Schema, and checks the rules that the schema can't express. See [Skeleton format](skeleton-format.md#validation).
- `fonts.test.ts` checks that each font file has the hash that its skeletons were traced over. See [Skeleton format](skeleton-format.md#font).
- `redraw.test.ts` draws every skeleton back over its font, and fails when one doesn't cover the glyph well enough. See [Review tooling](review-tooling.md#redraw-check).
- `osl.test.ts` checks the sign data built from `data/osl.asl`.
- `usage.test.ts` checks the usage files against their JSON Schema.

## End-to-end tests

The Playwright tests in `e2e/` run against the production build on an emulated Pixel 7, in Chromium, and an emulated iPhone 14, in WebKit. They include accessibility checks with axe-core.

They always run in Playwright's Docker image, `mcr.microsoft.com/playwright`, which has the browsers and their system packages installed. In CI, the job runs in the image, because installing the browsers on each run could take long enough to time the job out. The workflow reads the image's tag from the Playwright version in `package-lock.json`, so a Dependabot update moves both. Elsewhere, `npm run e2e` runs itself inside the image with Docker, using the repo's `node_modules`, as the [screenshot tests](#run-and-update-them) do. Options after `--` go to `playwright test`, such as `npm run e2e -- --grep "Look up"`.

`npm run e2e:ui` opens the tests in Playwright's [UI mode](https://playwright.dev/docs/test-ui-mode), which lists the tests, runs them on demand, and shows a snapshot of the page at each step. The container has no display, so UI mode is served at http://localhost:8080 for a browser on your own machine to open.

## Screenshot tests

The screenshot tests catch changes to how the app looks that no other test would notice, such as a shifted margin or a wrong color. Each one compares a screenshot with a reference image in the repo, and fails if a single pixel differs.

- **Components:** each `*.screenshot.tsx` file renders a component in a few states, in Vitest's browser mode, and screenshots each one in Chromium and WebKit, in light and dark mode. `renderForScreenshot` in `test/screenshot.tsx` renders a component on the page's background, with the app's global styles. The reference images are in a `__screenshots__` folder beside the test file, named after the screenshot, the browser, and the color scheme, such as `default-webkit-dark.png`.
- **The whole app:** `e2e/screenshots.spec.ts` screenshots a few screens of the production build, on the same emulated Pixel 7 and iPhone 14 as the end-to-end tests, in light and dark mode. Its tests are tagged `@screenshot`, so `npm run e2e` leaves them out. The reference images are in `e2e/__screenshots__/`.

### Run and update them

Browsers draw text and edges slightly differently from one machine to another, so screenshots are only ever taken in Playwright's Docker image, `mcr.microsoft.com/playwright`, at the tag that matches the installed Playwright, as in CI.

- `npm run screenshots` runs the screenshot tests.
- `npm run screenshots:update` takes all the screenshots afresh, deleting any that no test takes any more. Review the changed images before you commit them.

Outside the image, both commands run themselves inside it with Docker, using the repo's `node_modules`. This needs Docker, and Linux, because `node_modules` holds native packages built for your own system. When a comparison fails, the actual and diff images are in `.vitest/attachments/` for components, and in `test-results/` for the whole app.

Without Docker, run the **Update screenshots** workflow from the Actions tab, choosing your branch. It takes the screenshots in CI, and commits any that have changed to the branch, which starts CI again. Dependabot's pull requests that update Playwright move CI to a new image, which can change the screenshots, so run the workflow on those too. When the screenshots differ, CI fails with a message that says the same, and keeps the actual and diff images in its `screenshots-diff` artifact.

## Accuracy benchmark

The accuracy benchmark measures how well the matcher tells signs apart when they're drawn roughly as their font draws them. It's a check on the matcher, and on whether drawing signs can work at all, not on the skeletons: a skeleton that faithfully describes its glyph is right even if the benchmark confuses it with another sign. A drop in the results means the matcher needs another look. Run it with `npm run bench:accuracy`. It takes a few minutes.

For each skeleton file in `data/skeletons/`, the benchmark draws every skeleton 40 times with noise, and ranks each drawing against that file's skeletons, as the app does. Each file is benchmarked on its own, because the app only ever matches against one. The noise is as follows:

- Wedge ends and Winkelhaken vertices are jittered by 6% of the sign's size. To change this, pass `-- --noise <fraction>`.
- Winkelhaken tips are jittered in proportion to the length of their legs.
- The stroke order is shuffled.
- 30% of wedges end with a flick, a short hook such as a finger makes as it lifts.

The benchmark reports how often the right sign comes first and how often it's among the top three, with the most common confusions. It fails if any file scores below 93% first or 98% in the top three. [Matching](matching.md#accuracy) gives the current results.

The benchmark's drawings are made from the skeletons themselves, so real freehand drawings score worse. To try new skeletons by hand, see [Review tooling](review-tooling.md#try-skeletons-in-the-app).

### In CI

The Accuracy Benchmark workflow runs the benchmark on pull requests that touch `src/core`, `src/lib`, `data/`, the benchmark, or the code it uses. You can also run it on any branch from the Actions tab. It runs the benchmark on the pull request's base and on the pull request side by side, and comments on the pull request with both results. A pull request from a fork, whose token can't comment, has the results in its job summaries instead.

The workflow isn't a required check, so it doesn't hold up pull requests that don't touch those paths. Check its results before merging. If a change in recognition is intended, say what changed and why in the pull request.

## Performance benchmark

Ranking runs after every stroke, so it needs to be fast on a phone. The budget is 50 ms with the CPU throttled four times, which stands in for a mid-range phone.

`npm run bench:performance` bundles the ranking code with Vite, then times rankings of synthetic drawings of 1, 5, 10, 20, and 30 strokes in headless Chromium with the CPU throttled. It reports the median of 10 drawings for each stroke count. To change the throttling, pass `-- --throttle <factor>`. [Matching](matching.md#performance) gives the current results.

Run it by hand, before and after any change to `src/core/matcher`. It doesn't run in CI, because shared runners are too noisy for the times to mean anything.
