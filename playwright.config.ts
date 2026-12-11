import { defineConfig, devices } from "@playwright/test"

const PORT = 4173
const isCI = Boolean(process.env.CI)

/**
 * E2E tests run against the production build, served by `vite preview`
 * under the same /wedges/ base path that GitHub Pages uses.
 * Two emulated phones cover the two browser engines we support on mobile.
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  ...(isCI ? { workers: 2 } : {}),
  reporter: isCI ? [["github"], ["html", { open: "never" }]] : "list",
  // Whole-app screenshots, from e2e/screenshots.spec.ts, named after the
  // test and the device.
  snapshotPathTemplate: "{testDir}/__screenshots__/{arg}-{projectName}{ext}",
  use: {
    baseURL: `http://localhost:${PORT}/wedges/`,
    trace: "on-first-retry",
  },
  projects: [
    { name: "pixel-7", use: { ...devices["Pixel 7"] } },
    { name: "iphone-14", use: { ...devices["iPhone 14"] } },
  ],
  webServer: {
    command: `npm run build && npx vite preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}/wedges/`,
    reuseExistingServer: !isCI,
    timeout: 120_000,
    // Stop the server with Ctrl+C's signal, which Vite handles by removing
    // the lock file it keeps while it runs. Playwright's default, SIGKILL,
    // leaves the lock. In CI's container nothing reaps the killed server, so
    // it lingers as a zombie, and the lock stops the next run's server from
    // starting.
    gracefulShutdown: { signal: "SIGINT", timeout: 5_000 },
  },
})
