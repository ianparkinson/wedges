# Code style

This page describes how to write code, comments, and documentation in Wedges. Tools enforce what they can: TypeScript, ESLint, and Prettier all run in `npm run check`.

## Base guide

Code follows the [Google TypeScript Style Guide](https://google.github.io/styleguide/tsguide.html), with these exceptions:

- **Prettier decides formatting.** Its config wins over the guide on layout and quotes.
- **File names are camelCase**, such as `pairCost.ts`, not snake_case. Component files are PascalCase and named after the component they export, such as `Link/Link.tsx`, as is usual in React projects.
- **Imports in `src` use `./` only for a file in the same folder**, such as `./Button.module.css`. Anything in another folder goes through an alias: `@/` for `src`, such as `@/lib/geometry`, and `@test/` for `test`, such as `@test/smallDatabase`. ESLint rejects `../`, so that the [layer rules](architecture.md#layers) see every import between folders.
- **A `switch` over every member of a union has no `default`**, so that the compiler reports a case that a new member leaves unhandled.

The rest of this page adds rules that the guide doesn't have.

## Tools and settings

- TypeScript is strict, with `noUncheckedIndexedAccess`.
- Prettier formats code and Markdown alike, with no semicolons. `@ianvs/prettier-plugin-sort-imports` sorts imports into groups: Node built-ins, packages, our own `@/` and `@test/` modules, `./` imports, and then CSS.
- Styles live in a CSS Module beside each component. Colors, spacing, and type sizes come from the custom properties in `src/app/tokens.css`; don't hard-code them in components. Site-wide base styles are in `src/app/global.css`, on top of `modern-normalize`.

## Files

- **One component or concept per file.** Keep files under about 300 lines.
- **Tests sit beside the code they test**, such as `rank.ts` and `rank.test.ts`. A file with no test beside it should have a reason.
- **Generated files say so in a header**, and a script rebuilds them. Don't edit them by hand.
- **Use named constants** instead of magic numbers.

## Code shape

- **Branch on a kind with `switch`**, or `if` and `else`, so that each case reads as an alternative, not as a fallback after an early return. Genuine early returns, such as checks on preconditions, can still come before the main flow.
- **Write code in paragraphs.** Separate the steps of a function with a blank line, the way paragraphs separate ideas in prose. An implementation comment introduces the paragraph below it, so give it a blank line above, unless it opens a block.
- **Break a function up** instead of nesting loops with `break` and `continue`, or when it runs through several stages. Named helpers make the flow readable.
- **Write only what's needed now.** Don't add functions that the current work doesn't use, defensive errors that a user can't act on, or copies of `readonly` data.
- **Avoid parameters passed only to build an error message.** Throw, and let the caller add context.
- **Reuse before you write.** Prefer a standard tool or package to bespoke code outside the problem domain, and look for an existing helper first. Generic helpers, such as points, angles, collections, and numbers, are in `src/lib`. A new helper that knows nothing of cuneiform or the app goes there too, with its tests.

## Comments

Write comments for an experienced software engineer who is new to this project and to cuneiform.

- A doc comment says what the name and types don't: units, coordinate frames, edge cases, or why the code exists.
- Open a doc comment with what the function does, in plain words, even when the file's header says it too.
- Use implementation comments sparingly, for code that is surprising or genuinely complex. Don't restate what the code says, or explain a standard idiom.
- Describe the code as it is, not where it came from or how it changed. Git keeps the history.
- Link to the page in `docs/` that explains an algorithm, rather than explaining it again in comments.

## Documentation

- Follow the [Google developer documentation style guide](https://developers.google.com/style), including its American spelling.
- Add docs in the same pull request as the code they describe, not before.
- Leave out counts and details that would go stale with each data update.
- Explain a choice where the code it affects is described, with the alternatives that were considered when they're useful to someone revisiting it.
