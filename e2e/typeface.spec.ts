import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Page } from "@playwright/test"

import composite from "../data/skeletons/cuneiformComposite.json" with { type: "json" }
import type { SkeletonFile } from "../src/core/types"
import { drawSign } from "./drawSign"

const KA = "𒅗"
const SAL = "𒊩"
const TUG2 = "𒌆"
/** ELAMITE KAP, which CuneiformComposite lacks. */
const KAP = "𒍯"

/**
 * Picks CuneiformComposite in the Typeface sheet, which closes, and waits for
 * it to load.
 */
async function chooseComposite(page: Page) {
  await page.getByRole("button", { name: /^Typeface/ }).click()
  const sheet = page.getByRole("dialog", { name: "Typeface" })
  await sheet.getByText("CuneiformComposite", { exact: true }).click()
  await expect(sheet).toBeHidden()
  await expect(
    page.getByRole("button", { name: "Typeface: CuneiformComposite" }),
  ).toBeVisible()
  await expect(page.getByText("Loading CuneiformComposite…")).toBeHidden()
}

/**
 * Whether the browser has fetched a font's WOFF2, named for its family.
 * WebKit can't say whether it has loaded the font: its document.fonts reports
 * an @font-face rule's font as unloaded until a sign is drawn in it, even
 * after document.fonts.load() has loaded it.
 */
function hasFetched(page: Page, family: string): Promise<boolean> {
  return page.evaluate(
    (family) =>
      performance
        .getEntriesByType("resource")
        .some(
          ({ name }) => name.includes(`/${family}`) && name.includes(".woff2"),
        ),
    family,
  )
}

test("picking CuneiformComposite loads its font, and matches drawings against its skeletons", async ({
  page,
}) => {
  await page.goto("./")
  await chooseComposite(page)
  await expect.poll(() => hasFetched(page, "CuneiformComposite")).toBe(true)

  const pad = page.getByRole("img", { name: /Drawing pad/ })
  await drawSign(page, pad, KA, composite as SkeletonFile)
  await expect(
    page.getByRole("region", { name: "Candidates" }).getByRole("row").first(),
  ).toHaveAccessibleName("KA")
})

test("the chosen typeface is kept after a reload", async ({ page }) => {
  await page.goto("./")
  await chooseComposite(page)
  await page.reload()

  await expect(
    page.getByRole("button", { name: "Typeface: CuneiformComposite" }),
  ).toBeVisible()
  await expect.poll(() => hasFetched(page, "CuneiformComposite")).toBe(true)
})

test("in CuneiformComposite, NIN is written with its parts, and a sign it lacks is drawn in Noto", async ({
  page,
}) => {
  await page.goto("./")
  await chooseComposite(page)
  const signs = page
    .getByRole("textbox", { name: "Signs" })
    .locator("[data-sign]")

  await page.getByRole("button", { name: "Look up" }).click()
  await page.getByRole("searchbox").fill("nin")
  await page
    .getByRole("grid", { name: "Results" })
    .getByRole("row", { name: /^\|SAL\.TUG₂\|/ })
    .click()
  await expect(signs).toHaveText([SAL, TUG2])

  await page.getByRole("button", { name: "Look up" }).click()
  await page.getByRole("searchbox").fill(KAP)
  await page
    .getByRole("grid", { name: "Results" })
    .getByRole("row")
    .first()
    .click()
  await expect(signs).toHaveText([SAL, TUG2, KAP])
  await expect(signs.nth(2)).toHaveAttribute("data-fallback")
  await expect(signs.nth(0)).not.toHaveAttribute("data-fallback")
})

test("the Typeface sheet has no serious accessibility violations", async ({
  page,
}) => {
  await page.goto("./")
  await page.getByRole("button", { name: /^Typeface/ }).click()
  await expect(page.getByRole("dialog", { name: "Typeface" })).toBeVisible()

  const results = await new AxeBuilder({ page }).analyze()
  const serious = results.violations.filter(
    (v) => v.impact === "serious" || v.impact === "critical",
  )
  expect(serious).toEqual([])
})
