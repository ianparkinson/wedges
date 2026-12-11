import { expect, test } from "vitest"

import { renderForScreenshot } from "@test/screenshot"

import { Link } from "./Link"

test("in a sentence", async () => {
  const shot = renderForScreenshot(
    <p>
      See <Link href="https://example.com">the Oracc Sign List</Link> for more.
    </p>,
  )
  await expect(shot).toMatchScreenshot("default")
})
