import { expect, test } from "vitest"

import { renderForScreenshot } from "@test/screenshot"

import { Button } from "./Button"

test("default", async () => {
  const shot = renderForScreenshot(<Button onPress={() => {}}>Clear</Button>)
  await expect(shot).toMatchScreenshot("default")
})

test("prominent", async () => {
  const shot = renderForScreenshot(
    <Button onPress={() => {}} isProminent>
      Copy
    </Button>,
  )
  await expect(shot).toMatchScreenshot("prominent")
})

test("disabled", async () => {
  const shot = renderForScreenshot(
    <Button onPress={() => {}} isDisabled>
      Clear
    </Button>,
  )
  await expect(shot).toMatchScreenshot("disabled")
})

test("square", async () => {
  const shot = renderForScreenshot(
    <Button onPress={() => {}} isSquare>
      ?
    </Button>,
  )
  await expect(shot).toMatchScreenshot("square")
})
