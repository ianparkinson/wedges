import { expect, test } from "vitest"

import { renderForScreenshot } from "@test/screenshot"

import { InfoChip } from "./InfoChip"

test("label only", async () => {
  const shot = renderForScreenshot(<InfoChip onPress={() => {}} label="AN" />)
  await expect(shot).toMatchScreenshot("label")
})

test("label and detail", async () => {
  const shot = renderForScreenshot(
    <InfoChip onPress={() => {}} label="AN" detail="d, an, dingir, diŋir" />,
  )
  await expect(shot).toMatchScreenshot("detail")
})
