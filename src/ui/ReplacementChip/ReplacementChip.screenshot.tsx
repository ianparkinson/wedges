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
