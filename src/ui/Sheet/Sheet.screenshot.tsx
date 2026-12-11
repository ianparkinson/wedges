import { render } from "@testing-library/react"
import { expect, test } from "vitest"
import { page } from "vitest/browser"

import { Sheet } from "./Sheet"

test("open", async () => {
  render(
    <Sheet isOpen onClose={() => {}} title="Look up">
      <p>The sheet's contents.</p>
    </Sheet>,
  )
  await expect(page.getByRole("dialog")).toMatchScreenshot("open")
})
