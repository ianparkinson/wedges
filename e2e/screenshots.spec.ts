import { expect, test } from "@playwright/test"

import composite from "../data/skeletons/cuneiformComposite.json" with { type: "json" }
import type { SkeletonFile } from "../src/core/types"
import { drawSign } from "./drawSign"

// Screenshots of the whole app, which `npm run screenshots` compares with the
// ones in __screenshots__. See docs/testing.md#screenshot-tests.

const AN = "𒀭"
const KA = "𒅗"
/** ELAMITE KAP, which CuneiformComposite lacks. */
const KAP = "𒍯"

for (const colorScheme of ["light", "dark"] as const) {
  test.describe(colorScheme, { tag: "@screenshot" }, () => {
    test.use({ colorScheme })

    test("drawing", async ({ page }) => {
      await page.goto("./")
      const pad = page.getByRole("img", { name: /Drawing pad/ })
      await drawSign(page, pad, AN)
      await page.getByRole("button", { name: "Accept" }).click()
      await drawSign(page, pad, KA)
      await expect(
        page
          .getByRole("region", { name: "Candidates" })
          .getByRole("row")
          .first(),
      ).toHaveAccessibleName("KA")

      await expect(page).toHaveScreenshot(`drawing-${colorScheme}.png`, {
        fullPage: true,
      })
    })

    test("look up", async ({ page }) => {
      await page.goto("./")
      await page.getByRole("button", { name: "Look up" }).click()
      await page.getByRole("searchbox").fill("ensi2")
      await expect(
        page.getByRole("grid", { name: "Results" }).getByRole("row").first(),
      ).toBeVisible()

      await expect(page).toHaveScreenshot(`look-up-${colorScheme}.png`)
    })

    // Signs in CuneiformComposite, with one it lacks drawn in Noto between
    // them, each lifted by its own font's amount.
    test("drawing in CuneiformComposite", async ({ page }) => {
      await page.goto("./")
      await page.getByRole("button", { name: /^Typeface/ }).click()
      const sheet = page.getByRole("dialog", { name: "Typeface" })
      await sheet.getByText("CuneiformComposite", { exact: true }).click()
      await expect(sheet).toBeHidden()

      const pad = page.getByRole("img", { name: /Drawing pad/ })
      const skeletons = composite as SkeletonFile
      await drawSign(page, pad, AN, skeletons)
      await page.getByRole("button", { name: "Accept" }).click()
      await page.getByRole("button", { name: "Look up" }).click()
      await page.getByRole("searchbox").fill(KAP)
      await page
        .getByRole("grid", { name: "Results" })
        .getByRole("row")
        .first()
        .click()
      await drawSign(page, pad, KA, skeletons)
      await page.getByRole("button", { name: "Accept" }).click()
      await drawSign(page, pad, AN, skeletons)
      await expect(
        page
          .getByRole("region", { name: "Candidates" })
          .getByRole("row")
          .first(),
      ).toHaveAccessibleName("AN")

      await expect(page).toHaveScreenshot(`composite-${colorScheme}.png`, {
        fullPage: true,
      })
    })
  })
}
