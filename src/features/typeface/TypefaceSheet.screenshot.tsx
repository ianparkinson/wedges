import { render } from "@testing-library/react"
import { expect, test } from "vitest"
import { page } from "vitest/browser"

import { defaultTypeface } from "./typefaces"
import { TypefaceSheet } from "./TypefaceSheet"

test("open", async () => {
  render(
    <TypefaceSheet
      isOpen
      onClose={() => {}}
      chosen={defaultTypeface}
      onChoose={() => {}}
    />,
  )
  await expect(page.getByRole("dialog")).toMatchScreenshot("open")
})
