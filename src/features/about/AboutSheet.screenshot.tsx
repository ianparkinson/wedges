import { render } from "@testing-library/react"
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import { page, userEvent } from "vitest/browser"

import { AboutSheet } from "./AboutSheet"
import { NEWS } from "./news"

// What's new marks recent entries, so fix the date to the newest entry's.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] })
  vi.setSystemTime(Date.parse(NEWS[0]!.date))
})
afterEach(() => {
  vi.useRealTimers()
})

// The viewport each test starts from, since a test makes it taller.
const width = innerWidth
const height = innerHeight

for (const tab of ["How to", "What's new", "About"]) {
  test(tab, async () => {
    await page.viewport(width, height)
    render(<AboutSheet isOpen onClose={() => {}} />)
    const dialog = page.getByRole("dialog")
    await userEvent.click(page.getByRole("tab", { name: tab }))

    // The sheet's body scrolls. Make the viewport just tall enough to show all
    // of it, so that none is cut off.
    const body = dialog.element().lastElementChild!
    await page.viewport(width, height + body.scrollHeight - body.clientHeight)

    await expect(dialog).toMatchScreenshot(tab)
  })
}
