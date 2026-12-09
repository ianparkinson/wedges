import { expect, test } from "@playwright/test"

import { drawSign } from "./drawSign"

const AN = "𒀭"

test("drawing AN puts AN first, and accepting it adds it to the text", async ({
  page,
}) => {
  await page.goto("./")
  const pad = page.getByRole("img", { name: /Drawing pad/ })
  const candidates = page.getByRole("region", { name: "Candidates" })
  await expect(candidates.getByText(/Draw a sign/)).toBeVisible()

  await drawSign(page, pad, AN)
  await expect(candidates.getByRole("row").first()).toHaveAccessibleName("AN")

  await page.getByRole("button", { name: "Accept" }).click()
  const text = page.getByRole("textbox", { name: "Signs" })
  await expect(text.locator("[data-sign]")).toHaveCount(1)
  await expect(text.getByText("AN", { exact: true })).toBeAttached()
  await expect(text).toBeFocused()
  await expect(pad).toHaveAccessibleName("Drawing pad, 0 strokes")
})
