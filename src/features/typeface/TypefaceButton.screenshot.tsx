import { expect, test } from "vitest"

import { renderForScreenshot } from "@test/screenshot"

import { TypefaceButton } from "./TypefaceButton"
import { typefaces } from "./typefaces"

test.each(typefaces)("$id", async (typeface) => {
  const shot = renderForScreenshot(
    <TypefaceButton chosen={typeface} onPress={() => {}} />,
  )
  await expect(shot).toMatchScreenshot(typeface.id)
})
