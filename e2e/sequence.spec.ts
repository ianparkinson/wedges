import { expect, test, type Locator, type Page } from "@playwright/test"

import { drawSign } from "./drawSign"

const AN = "𒀭"
const A = "𒀀"

/** Opens the app, and gives the text's signs and a way to write a sign. */
async function openApp(page: Page) {
  await page.goto("./")
  const pad = page.getByRole("img", { name: /Drawing pad/ })
  const text = page.getByRole("region", { name: "Text" })
  await expect(page.getByText(/Draw a sign/)).toBeVisible()

  const write = async (char: string) => {
    await drawSign(page, pad, char)
    await page.getByRole("button", { name: "Accept" }).click()
  }
  return { text, signs: text.locator("[data-sign]"), write }
}

/**
 * Taps the text just inside the left edge of a sign, where the nearest gap
 * between signs is the one before it. The page is scrolled to the sign
 * first, since a tap by position doesn't scroll.
 */
async function tapBefore(page: Page, sign: Locator) {
  await sign.scrollIntoViewIfNeeded()
  const box = await sign.boundingBox()
  if (!box) throw new Error("The sign isn't visible")
  await page.mouse.click(box.x + 2, box.y + box.height / 2)
}

/** The characters of the signs in the text, in order. */
function chars(signs: Locator): Promise<(string | null)[]> {
  return signs.evaluateAll((elements) =>
    elements.map((element) => element.textContent),
  )
}

test("a sign is written where the text was tapped", async ({ page }) => {
  const { signs, write } = await openApp(page)
  await write(AN)

  await tapBefore(page, signs.first())
  await write(A)
  await expect.poll(() => chars(signs)).toEqual([A, AN])
})

test("Backspace deletes the sign before the cursor", async ({ page }) => {
  const { text, signs, write } = await openApp(page)
  await write(AN)
  await write(A)

  await tapBefore(page, signs.last())
  await text.getByRole("button", { name: "Backspace" }).click()
  await expect.poll(() => chars(signs)).toEqual([A])
})

test("the text survives a reload", async ({ page }) => {
  const { signs, write } = await openApp(page)
  await write(AN)

  await page.reload()
  await expect.poll(() => chars(signs)).toEqual([AN])
})

/**
 * Reads the clipboard by pasting it into a new text box. WebKit lets a page
 * read the clipboard only through a paste, not with `readText()`.
 */
async function pasteClipboard(page: Page): Promise<string> {
  const box = await page.locator("body").evaluateHandle((body) => {
    const textarea = document.createElement("textarea")
    body.append(textarea)
    return textarea
  })
  await box.focus()
  await page.keyboard.press("ControlOrMeta+V")
  return box.inputValue()
}

test("a two-sign text is copied to the clipboard", async ({
  page,
  context,
  browserName,
}) => {
  // Headless Chromium refuses the clipboard unless allowed. WebKit has no
  // such permissions, and allows it.
  if (browserName === "chromium") {
    await context.grantPermissions(["clipboard-read", "clipboard-write"])
  }
  const { text, write } = await openApp(page)
  await write(AN)
  await write(A)

  await text.getByRole("button", { name: "Copy" }).click()

  await expect(
    text.getByRole("status").filter({ hasText: "Copied" }),
  ).toBeAttached()
  expect(await pasteClipboard(page)).toBe(AN + A)
})

test("the text keeps its height when the first sign is written", async ({
  page,
}) => {
  const { text, write } = await openApp(page)
  const signs = text.getByRole("textbox", { name: "Signs" })
  const empty = await signs.boundingBox()

  await write(AN)
  expect((await signs.boundingBox())?.height).toBe(empty?.height)
})
