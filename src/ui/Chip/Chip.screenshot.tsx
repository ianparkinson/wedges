import { expect, test } from "vitest"

import { renderForScreenshot, Signs } from "@test/screenshot"

import { Chip } from "./Chip"

test("default", async () => {
  const shot = renderForScreenshot(
    <Chip onPress={() => {}}>
      <Signs>𒂷𒀭</Signs>
    </Chip>,
  )
  await expect(shot).toMatchScreenshot("default")
})
