import { expect, test } from "vitest"

import { renderForScreenshot } from "@test/screenshot"

import { Radio, RadioGroup } from "./RadioGroup"

test("default", async () => {
  const shot = renderForScreenshot(
    <RadioGroup
      aria-label="Size"
      description="Pick one."
      value="small"
      onChange={() => {}}
    >
      <Radio value="small">Small</Radio>
      <Radio
        value="large"
        description="Bigger, and heavier."
        details="Not for every room."
      >
        Large
      </Radio>
    </RadioGroup>,
    { fullWidth: true },
  )
  await expect(shot).toMatchScreenshot("default")
})
