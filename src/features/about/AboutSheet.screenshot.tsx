import { render } from "@testing-library/react"
import { expect, test } from "vitest"
import { page } from "vitest/browser"

import { AboutSheet } from "./AboutSheet"

test("open", async () => {
  render(<AboutSheet isOpen onClose={() => {}} />)
  const dialog = page.getByRole("dialog")

  // The sheet's body scrolls. Make the viewport just tall enough to show all
  // of it, so that none is cut off.
  const body = dialog.element().lastElementChild!
  await page.viewport(
    innerWidth,
    innerHeight + body.scrollHeight - body.clientHeight,
  )

  await expect(dialog).toMatchScreenshot("open")
})
