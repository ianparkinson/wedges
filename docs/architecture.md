# Architecture

This page describes how the app is built: the stack, the layers that the code is split into, and choices that affect the whole app. The algorithms and data have pages of their own, listed in [CONTRIBUTING.md](../CONTRIBUTING.md#documentation).

## Stack

- **TypeScript**, strict, with `noUncheckedIndexedAccess`.
- **Vite** builds the app.
- **React** builds the UI.
- **CSS Modules** sit beside each component, with one `tokens.css` of custom properties.
- **State** lives in React state, `useReducer`, and context.
- **ESLint** with typescript-eslint, and **Prettier** with `@ianvs/prettier-plugin-sort-imports`. That plugin never reorders imports across a side-effect import such as `import "./tokens.css"`, where order matters.
- **Vitest** and React Testing Library run the unit and component tests, and **Playwright** runs the end-to-end tests. See [Testing](testing.md).

## Layers

The code in `src/` is split into layers:

```
src/
  lib/       pure TypeScript helpers that know nothing of the app: geometry, collections, numbers
  core/      pure TypeScript: recognition, matching, lookup, sequence editing
  ui/        thin wrappers over React Aria Components, styled with CSS Modules, and general-purpose hooks in ui/hooks
  features/  the app's panels: drawing, candidates, sequence, sign info, lookup, about
  app/       the app shell, layout, providers, and tokens.css
  review/    development-only tools for reviewing skeletons, never shipped; reusable controls in review/ui
```

Dependencies point one way only:

- `lib` imports nothing of ours: no React, no DOM, and nothing about cuneiform or the app. Anything can import it.
- `core` imports nothing outside `core` and `lib`: no React, and no DOM.
- `ui` imports neither `core` nor `features`. It takes data as props.
- `features` use `ui` and `core`.
- `app` puts the features together.
- `review` can use anything, and nothing imports it, so none of it reaches the app.
- Only `src/ui` imports `react-aria-components`. Everything else imports our wrappers, such as `@/ui/Link/Link`.

Tools enforce these rules, not convention. `no-restricted-imports` rules in `eslint.config.js` check every import between folders and restrict use of Node, and `tsconfig.core.json` restricts use of the DOM.

`lib` holds generic helpers apart from `core`, so that a feature that needs a helper doesn't reach into the recognition code for it, and so that you can find helpers without picking them out from the domain modules. The name follows the usual meaning of `src/lib` in Vite and React projects.

## UI components

The app's widgets are mostly plain HTML, but a few are hard to get right: a sheet, tabs, and a toast need focus handling, screen reader support, touch handling, and dismissal. [React Aria Components](https://react-spectrum.adobe.com/react-aria/) provides these as accessible, unstyled primitives, styled with plain class names.

Components import React Aria only through the wrappers in `src/ui`, such as `ui/Button` and `ui/Sheet`. Each wrapper exposes only the props the app uses, which keeps the surface small, and swapping the primitive library later touches only `src/ui`.

## Data loading

The sign skeletons are JSON files in `data/skeletons/`, and the sign data is built from a copy of the Oracc Sign List's source file when the app is built. Keeping data out of code means that it can be validated, and updated without code changes. See [Skeleton format](skeleton-format.md), [Sign data](sign-data.md), and [Usage data](usage-data.md).

The app loads the data after the first paint, in `src/app/useSignDatabase.ts`. If the data ever grows large enough that a binary or split format would load noticeably faster, that's the place to change.

## Cuneiform font

The app shows cuneiform characters in the candidates, the text, and the lookup results. Android ships Noto Sans Cuneiform, but iOS and many desktops have no cuneiform font, so the characters would show as empty boxes there. The skeletons are also traced over Noto, so a candidate looks like what was drawn.

The app serves Noto Sans Cuneiform as a WOFF2, converted when the app is built from the unhinted TTF in `data/fonts/noto/`, which is kept there unmodified, with its license:

- [`build/woff2/`](../build/woff2/) converts the TTF to WOFF2 when the dev server or a build starts, and writes it to `node_modules/.cache/woff2/`. Only the original TTF is in the repo.
- The `@font-face` rule in `src/app/fonts.css` uses the font for the cuneiform blocks only, with `unicode-range`.
- `index.html` preloads the font with the page. Without that, the browser would wait for the first cuneiform character before fetching the font, but the app shows signs as soon as someone draws.
- Until the font arrives, text is drawn in the system font (`font-display: swap`).

The typefaces the app offers are listed in `src/features/typeface/typefaces.ts`, each by the name of its skeleton file in `data/skeletons/`, and each has its own `@font-face` rule. `main.tsx` sets `--font-cuneiform` to the chosen typeface's font, then Noto's, so a sign that the chosen font lacks is drawn in Noto. Signs sit below the middle of the line, by an amount that varies by font, so each typeface also says where the middle of its line and of its signs are, and signs are lifted to center them. A sign that the chosen font lacks, known from the font's own character map, which `build/fontChars/` reads at build time, is marked `data-fallback` and lifted by the amount Noto's signs need in the chosen font's line. A font loads only when a sign is drawn in it. The Typeface sheet beside it offers them, each with a description, a link to its source and a link to download the vendored TTF, which Vite serves through a `?url` import. `typefaces.ts` saves the choice in `localStorage`. The sheet isn't on screen yet, so for now the choice is only for development: `?skeletons=cuneiformComposite` in the URL, which chooses the skeleton file to match against ([Review tooling](review-tooling.md)), also shows signs in that typeface.

A font update can move glyphs, so the skeletons are pinned to the font file they were traced over. See [Skeleton format](skeleton-format.md#font) and [Automated updates](automated-updates.md#fonts).

## Hosting

The app is a static site on GitHub Pages, under `/wedges/`, which is Vite's `base`. GitHub Pages serves it over HTTPS, which the Clipboard API needs. A future feature that needs a server, such as using a phone as a touchpad for a desktop, would need a small signaling service beside it, such as a Cloudflare Worker.

## Visit counts

The deployed site counts page views with [GoatCounter](https://www.goatcounter.com/), which sets no cookies, stores no personal data, and needs no consent banner. GitHub Pages gives no visitor statistics of its own.

`src/app/analytics.ts` loads GoatCounter's script only when the page is served from `ianparkinson.github.io`, so development servers, `vite preview`, the end-to-end tests, and forks deployed to their own GitHub Pages count nothing and send nothing. The counts go to the `wedges` site on goatcounter.com, and the About sheet says that visits are counted.

If the app gets a Content Security Policy, it needs to allow `gc.zgo.at` and `wedges.goatcounter.com`. If the app starts changing its URL as it moves between views, GoatCounter's `count.js` won't count those views without help.
