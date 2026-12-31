import { render } from "@testing-library/react"
import { expect, test } from "vitest"
import { page, userEvent } from "vitest/browser"

import { AboutSheet } from "./AboutSheet"

for (const tab of ["How to", "About"]) {
  test(tab, async () => {
    render(<AboutSheet isOpen onClose={() => {}} />)
    const dialog = page.getByRole("dialog")
    await userEvent.click(page.getByRole("tab", { name: tab }))

    // The sheet's body scrolls. Make the viewport just tall enough to show all
    // of it, so that none is cut off.
    const body = dialog.element().lastElementChild!
    await page.viewport(
      innerWidth,
      innerHeight + body.scrollHeight - body.clientHeight,
    )

    await expect(dialog).toMatchScreenshot(tab)
  })
}
