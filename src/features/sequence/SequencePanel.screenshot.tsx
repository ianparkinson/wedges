import { expect, test } from "vitest"

import { renderForScreenshot } from "@test/screenshot"
import { AN, PA, ŠA, smallDatabase } from "@test/smallDatabase"

import { SequencePanel } from "./SequencePanel"

test("empty", async () => {
  const shot = renderForScreenshot(
    <SequencePanel
      sequence={{ items: [], cursor: 0, cursorPlaced: false }}
      onAction={() => {}}
      signDatabase={smallDatabase}
    />,
    { fullWidth: true },
  )
  await expect(shot).toMatchScreenshot("empty")
})

test("three signs", async () => {
  const shot = renderForScreenshot(
    <SequencePanel
      sequence={{ items: [AN, ŠA, PA], cursor: 3, cursorPlaced: false }}
      onAction={() => {}}
      signDatabase={smallDatabase}
    />,
    { fullWidth: true },
  )
  await expect(shot).toMatchScreenshot("signs")
})
