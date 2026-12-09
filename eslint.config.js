// @ts-check
import js from "@eslint/js"
import reactHooks from "eslint-plugin-react-hooks"
import { defineConfig, globalIgnores } from "eslint/config"
import globals from "globals"
import tseslint from "typescript-eslint"

/**
 * Layer rule (see docs/architecture.md):
 *   features -> ui, core, lib;  ui -> lib;  core -> lib;  lib -> nothing of ours.
 *   review, the development-only review page -> anything;  nothing imports it.
 * Only src/ui may import react-aria-components, so swapping the primitive
 * library touches one folder.
 */
const reactAria = {
  name: "react-aria-components",
  message: "Import our wrappers from @/ui instead.",
}
const layer = (/** @type {string} */ name, /** @type {string} */ why) => ({
  group: [`@/${name}`, `@/${name}/**`],
  message: why,
})
/**
 * Code in src reaches another folder through an alias, never `../`, so the
 * layer patterns above see every import between folders.
 */
const parentFolder = {
  group: ["../*", "../**"],
  message: "Import from another folder through @/ or @test/, not ../.",
}

export default defineConfig([
  globalIgnores(["dist", "coverage", "playwright-report", "test-results"]),
  js.configs.recommended,
  tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      // Named exports only: they keep names consistent across imports.
      "no-restricted-syntax": [
        "error",
        {
          selector: "ExportDefaultDeclaration",
          message: "Use a named export.",
        },
        {
          // Spreading a long array into a call overflows the stack.
          selector:
            "CallExpression[callee.object.name='Math'][callee.property.name=/^(min|max)$/] > SpreadElement",
          message: "Use minOf or maxOf from @/lib/numbers.",
        },
      ],
      "@typescript-eslint/consistent-type-imports": "error",
    },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    plugins: { "react-hooks": reactHooks },
    languageOptions: { globals: globals.browser },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "no-restricted-imports": [
        "error",
        { paths: [reactAria], patterns: [parentFolder] },
      ],
    },
  },
  {
    // Code in src runs in the browser. One tsconfig covers the whole repo and
    // includes Node's types, so this keeps Node modules out of src. Tests run
    // in Node, so they may use them. This is typescript-eslint's copy of
    // no-restricted-imports, so the layer rules below don't replace it.
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/**/*.test.{ts,tsx}"],
    rules: {
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["node:*"],
              message:
                "src runs in the browser; Node modules belong in build, scripts or tests.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/core/**/*.ts"],
    languageOptions: { globals: {} },
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            reactAria,
            { name: "react", message: "src/core must not use React." },
            { name: "react-dom", message: "src/core must not use React." },
          ],
          patterns: [
            parentFolder,
            layer("ui", "src/core must not depend on src/ui."),
            layer("features", "src/core must not depend on src/features."),
            layer("app", "src/core must not depend on src/app."),
            layer("review", "src/core must not depend on src/review."),
          ],
        },
      ],
    },
  },
  {
    files: ["src/lib/**/*.ts"],
    languageOptions: { globals: {} },
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            reactAria,
            { name: "react", message: "src/lib must not use React." },
            { name: "react-dom", message: "src/lib must not use React." },
          ],
          patterns: [
            parentFolder,
            layer("core", "src/lib knows nothing of the app or cuneiform."),
            layer("ui", "src/lib must not depend on src/ui."),
            layer("features", "src/lib must not depend on src/features."),
            layer("app", "src/lib must not depend on src/app."),
            layer("review", "src/lib must not depend on src/review."),
          ],
        },
      ],
    },
  },
  {
    files: ["src/ui/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            parentFolder,
            layer(
              "core",
              "src/ui is presentation only; pass data in as props.",
            ),
            layer("features", "src/ui must not depend on src/features."),
            layer("app", "src/ui must not depend on src/app."),
            layer("review", "src/ui must not depend on src/review."),
          ],
        },
      ],
    },
  },
  {
    files: ["src/features/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [reactAria],
          patterns: [
            parentFolder,
            layer("app", "src/features must not depend on src/app."),
            layer("review", "src/features must not depend on src/review."),
          ],
        },
      ],
    },
  },
  {
    files: ["src/app/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [reactAria],
          patterns: [
            parentFolder,
            layer("review", "The review page is for development only."),
          ],
        },
      ],
    },
  },
  {
    // The review page's dev server code runs in Node, loaded by
    // vite.config.ts, which can't resolve @/.
    files: ["src/review/server/**/*.ts"],
    languageOptions: { globals: globals.node },
    rules: {
      "no-restricted-imports": "off",
      "@typescript-eslint/no-restricted-imports": "off",
    },
  },
  {
    // Tool config files must default-export their configuration.
    files: ["*.config.{js,ts}"],
    rules: { "no-restricted-syntax": "off" },
  },
  {
    files: ["*.config.js"],
    extends: [tseslint.configs.disableTypeChecked],
    languageOptions: { globals: globals.node },
  },
])
