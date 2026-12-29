import { expect, test } from "vitest"

import { renderForScreenshot } from "@test/screenshot"

import { ReplacementChip } from "./ReplacementChip"

test("default", async () => {
  const shot = renderForScreenshot(
    <ReplacementChip
      onPress={() => {}}
      from="𒂷𒀭"
      to="𒂼"
      aria-label="Combine GA₂ and AN"
    />,
  )
  await expect(shot).toMatchScreenshot("default")
})

test("a sign in the fallback font", async () => {
  const shot = renderForScreenshot(
    <ReplacementChip
      onPress={() => {}}
      from="𒎏"
      to="𒊩𒌆"
      aria-label="Split into SAL and TUG₂"
      isFallback={(char) => char === "𒎏"}
    />,
  )
  await expect(shot).toMatchScreenshot("fallback")
})
