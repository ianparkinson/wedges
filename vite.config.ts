import { fileURLToPath } from "node:url"

import react from "@vitejs/plugin-react"
import { defineConfig } from "vitest/config"

import { oslPlugin } from "./build/osl/vitePlugin.ts"
import { touchIconPlugin } from "./build/touchIcon/vitePlugin.ts"
import { unicodePlugin } from "./build/unicode/vitePlugin.ts"
import { usagePlugin } from "./build/usage/vitePlugin.ts"
import { reviewPlugin } from "./src/review/server/vitePlugin.ts"

// GitHub Pages serves the site from https://ianparkinson.github.io/wedges/.
const base = "/wedges/"

export default defineConfig({
  base,
  plugins: [
    react(),
    oslPlugin(),
    usagePlugin(),
    unicodePlugin(),
    touchIconPlugin(),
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
})
