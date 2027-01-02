# Automated updates

Wedges depends on data and fonts that change upstream, and on npm packages and GitHub Actions that get new releases. Scheduled workflows check for these changes and open a pull request or an issue for each one, so that nothing has to be remembered. Nothing is merged without review: CI runs on each pull request as on any other.

| What                   | How often | Opens             | Workflow                               |
| ---------------------- | --------- | ----------------- | -------------------------------------- |
| npm packages           | Weekly    | Pull requests     | Dependabot (`.github/dependabot.yml`)  |
| GitHub Actions         | Weekly    | Pull requests     | Dependabot (`.github/dependabot.yml`)  |
| Oracc Sign List        | Daily     | A pull request    | `.github/workflows/update-osl.yml`     |
| Value usage            | Monthly   | A pull request    | `.github/workflows/update-usage.yml`   |
| Unicode data           | Monthly   | A pull request    | `.github/workflows/update-unicode.yml` |
| Fonts in `data/fonts/` | Weekly    | An issue per font | `.github/workflows/check-fonts.yml`    |

Each of the four workflows can also be run by hand from the Actions tab, and each runs a script in `scripts/` that you can run yourself.

GitHub turns off scheduled workflows in a repository that has had no activity for 60 days. If that happens, turn them back on from the Actions tab.

## Dependabot

Dependabot opens weekly pull requests for npm packages and for the actions used in workflows. To keep the number of pull requests down, it groups them:

- Minor and patch updates of npm packages arrive together in one pull request.
- `@playwright/test` and `playwright-core` move together, because `@axe-core/playwright` shares `playwright-core`. CI reads its Playwright Docker image from the installed version, so the image moves with them. A new image can change the screenshots, so run the Update screenshots workflow on the pull request if the screenshot tests fail. See [Testing](testing.md#screenshot-tests).

Dependabot skips major updates of TypeScript, until typescript-eslint supports them, and of `@types/node`, which matches the Node version in `.nvmrc`. Update these by hand. It also skips `@unicode/unicode`, which the [Unicode](#unicode) workflow updates.

## The Wedges Updates app

Pull requests opened with a workflow's own `GITHUB_TOKEN` don't start other workflows, so CI wouldn't run on them. The data workflows instead open their pull requests as a GitHub App, Wedges Updates, with a token from `actions/create-github-app-token`.

- The app can write contents and pull requests in this repository only.
- Its client ID is the repository variable `UPDATES_APP_CLIENT_ID`, and its private key is the secret `UPDATES_APP_PRIVATE_KEY`.
- Its tokens last an hour and need no renewing, unlike a personal access token.
- It signs its commits (`sign-commits`), so they show as its own and need no author email.

The workflows open their pull requests with [`peter-evans/create-pull-request`](https://github.com/peter-evans/create-pull-request), from a fixed branch. When a pull request is already open, a newer change updates it, and CI runs again.

## Oracc Sign List

`data/osl.asl` is a copy of the Oracc Sign List's source file,. See [Sign data](sign-data.md).

Every day, `update-osl.yml` runs `scripts/updateOsl.sh`, which copies the latest `00lib/osl.asl` from [github.com/oracc/osl](https://github.com/oracc/osl) over `data/osl.asl`. If it has changed, the workflow opens a pull request from the `bots/update-osl` branch, or updates the open one. The pull request does the following:

- Names the upstream commit that the file came from.
- Lists the upstream commits since the last update.
- Gives the counts from `npm run osl-summary` before and after.

No file in the repository records the upstream version. The script finds the upstream commit that our copy came from by matching the file's contents.

To update by hand, run `scripts/updateOsl.sh body.md`, which writes the pull request description to `body.md`, and then run `npm run check`.

## Value usage

`data/usage/` holds how often each value is used, counted from the glossaries of Oracc's public projects. See [Usage data](usage-data.md).

On the first of each month, `update-usage.yml` runs `scripts/updateUsage.sh`, which downloads every public project's zip, about 2 GB, and runs `npm run build-usage` on them. That takes about a quarter of an hour, within the job's limit of 60 minutes. If the counts have changed, the workflow opens a pull request from the `bots/update-usage` branch.

The pull request's description reports what changed, from `build/usage/usageReport.ts`, so that a reviewer doesn't have to read the diff of the counts.

`npm run usage-report -- <folder>` prints the same report for `data/usage/` against the files in another folder.

Oracc's server doesn't send the intermediate certificate that signed its own, so curl can't verify it. `scripts/oracc.sh`, which the font check also uses, downloads that intermediate from the address in the server's certificate, as browsers do, and checks it against the system's trusted roots before using it. Storing the certificate in the repository instead would mean replacing it whenever Oracc renews. If Oracc's server starts sending its full certificate chain, this step can go.

## Unicode

The Unicode character names come from the npm package for one version of Unicode, such as `@unicode/unicode-18.0.0`, installed under the alias `@unicode/unicode`. See [Sign data](sign-data.md#unicode-names). Each version of Unicode is a package of its own, so Dependabot never moves to a new one, and Dependabot mishandles npm aliases, so it is told to ignore this one.

On the first of each month, `update-unicode.yml` runs `scripts/updateUnicode.sh`, which points the alias at the latest release of the package for the latest version of Unicode on npm. If that changes the dependency, the workflow opens a pull request from the `bots/update-unicode` branch. The pull request's description lists the cuneiform character names that the update adds or changes.

To update by hand, run `scripts/updateUnicode.sh body.md`, and then run `npm run check`.

## Fonts

The fonts in `data/fonts/` are copies of upstream releases, and the skeletons are pinned to the exact files they were traced over. See [Skeleton format](skeleton-format.md#font).

Every Monday, `check-fonts.yml` runs `scripts/checkFonts.sh`, which lists fonts in `data/fonts/` with the URL of each one's upstream copy, and compares the two. When they differ, it opens an issue for that font, titled with the new version, giving both versions and their SHA-256 hashes. If an issue for an earlier version is still open, it updates that issue, so each font has at most one. CuneiformComposite isn't checked, because its URL names its version, so a new version would be at a new URL.

The workflow opens an issue, not a pull request, because a pull request with only the new font could never pass CI: the font hash test fails until someone checks the skeletons against the new font. Updating the hashes automatically would skip that check. Because it opens no pull requests, the workflow needs only its own `GITHUB_TOKEN`.

To act on the issue, in one pull request:

1. Copy in the new font.
1. Check the skeletons against it on the [review page](review-tooling.md#review-page), comparing with the previous font at `main`.
1. Update the `sha256` and `version` in each skeleton file that describes the font.
