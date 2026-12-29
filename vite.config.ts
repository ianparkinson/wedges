import { fileURLToPath } from "node:url"

import react from "@vitejs/plugin-react"
import { playwright } from "@vitest/browser-playwright"
import { defineConfig } from "vitest/config"

import { fontCharsPlugin } from "./build/fontChars/vitePlugin.ts"
import { fontSamplesPlugin } from "./build/fontSamples/vitePlugin.ts"
import { oslPlugin } from "./build/osl/vitePlugin.ts"
import { touchIconPlugin } from "./build/touchIcon/vitePlugin.ts"
import { unicodePlugin } from "./build/unicode/vitePlugin.ts"
import { usagePlugin } from "./build/usage/vitePlugin.ts"
import { woff2Plugin } from "./build/woff2/vitePlugin.ts"
import { reviewPlugin } from "./src/review/server/vitePlugin.ts"

// GitHub Pages serves the site from https://ianparkinson.github.io/wedges/.
const base = "/wedges/"

/**
 * A screenshot project's browser and color scheme, such as webkit-dark, from
 * its name, "screenshots (webkit-dark)".
 */
const instance = (project: { name: string }) =>
  project.name.replace(/^screenshots \((.*)\)$/, "$1")

export default defineConfig({
  base,
  plugins: [
    react(),
    oslPlugin(),
    usagePlugin(),
    unicodePlugin(),
    fontCharsPlugin(),
    fontSamplesPlugin(),
    touchIconPlugin(),
    woff2Plugin(),
    reviewPlugin(),
  ],
  build: {
    rollupOptions: {
      // Only the app. The dev server also serves review.html, the skeleton
      // review page, which is for development only and never deployed.
      input: "index.html",
    },
  },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "@test": fileURLToPath(new URL("./test", import.meta.url)),
    },
  },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          environment: "jsdom",
          // See docs/testing.md.
          pool: "vmThreads",
          setupFiles: ["./test/setup.ts"],
          include: [
            "src/**/*.test.{ts,tsx}",
            "test/**/*.test.{ts,tsx}",
            "build/**/*.test.ts",
          ],
          css: { modules: { classNameStrategy: "non-scoped" } },
        },
      },
      {
        // Component screenshots, in real browsers. Run them with
        // `npm run screenshots`. See docs/testing.md#screenshot-tests.
        extends: true,
        test: {
          name: "screenshots",
          include: ["src/**/*.screenshot.tsx"],
          setupFiles: ["./test/screenshotSetup.ts"],
          browser: {
            enabled: true,
            headless: true,
            // Pixel 7's viewport, the same as the e2e tests.
            viewport: { width: 412, height: 915 },
            instances: (["chromium", "webkit"] as const).flatMap((browser) =>
              (["light", "dark"] as const).map((colorScheme) => ({
                browser,
                name: `${browser}-${colorScheme}`,
                // A phone-like pixel density, so the screenshots show detail.
                provider: playwright({
                  contextOptions: { colorScheme, deviceScaleFactor: 2 },
                }),
              })),
            ),
            expect: {
              toMatchScreenshot: {
                // One folder of screenshots beside each test file, named
                // after the test, the browser and the color scheme. Failed
                // comparisons leave their actual and diff images in
                // .vitest/attachments, named the same way.
                resolveScreenshotPath: ({
                  root,
                  testFileDirectory,
                  arg,
                  ext,
                  project,
                }) =>
                  `${root}/${testFileDirectory}/__screenshots__/${arg}-${instance(project)}${ext}`,
                resolveDiffPath: ({
                  root,
                  attachmentsDir,
                  testFileDirectory,
                  arg,
                  ext,
                  project,
                }) =>
                  `${root}/${attachmentsDir}/${testFileDirectory}/${arg}-${instance(project)}${ext}`,
              },
            },
          },
        },
      },
    ],
  },
})
