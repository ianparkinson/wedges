import { expect, test } from "vitest"

import { renderForScreenshot } from "@test/screenshot"

import { Radio, RadioGroup } from "./RadioGroup"

test("default", async () => {
  const shot = renderForScreenshot(
    <RadioGroup
      label="Size"
      description="Pick one."
      value="small"
      onChange={() => {}}
    >
      <Radio value="small">Small</Radio>
      <Radio value="large" details="Bigger, and heavier.">
        Large
      </Radio>
    </RadioGroup>,
    { fullWidth: true },
  )
  await expect(shot).toMatchScreenshot("default")
})
