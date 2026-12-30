import { expect, test } from "vitest"

import { SignDatabase } from "@/core/signs"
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

test("a sign the font lacks", async () => {
  // As if the font drew AN and PA but lacked ŠA.
  const database = new SignDatabase(
    { signs: [] },
    { font: { name: "Test Font", chars: AN + PA } },
  )
  const shot = renderForScreenshot(
    <SequencePanel
      sequence={{ items: [AN, ŠA, PA], cursor: 3, cursorPlaced: false }}
      onAction={() => {}}
      signDatabase={database}
    />,
    { fullWidth: true },
  )
  await expect(shot).toMatchScreenshot("missing")
})

test("the cursor between signs", async () => {
  const shot = renderForScreenshot(
    <SequencePanel
      sequence={{ items: [AN, ŠA, PA], cursor: 1, cursorPlaced: true }}
      onAction={() => {}}
      signDatabase={smallDatabase}
    />,
    { fullWidth: true },
  )
  await expect(shot).toMatchScreenshot("cursor")
})

test("the cursor in an empty text", async () => {
  const shot = renderForScreenshot(
    <SequencePanel
      sequence={{ items: [], cursor: 0, cursorPlaced: true }}
      onAction={() => {}}
      signDatabase={smallDatabase}
    />,
    { fullWidth: true },
  )
  await expect(shot).toMatchScreenshot("empty-cursor")
})

test("signs that wrap onto a second row", async () => {
  const shot = renderForScreenshot(
    <SequencePanel
      sequence={{
        items: Array.from({ length: 24 }, (_, i) => [AN, ŠA, PA][i % 3]!),
        cursor: 20,
        cursorPlaced: true,
      }}
      onAction={() => {}}
      signDatabase={smallDatabase}
    />,
    { fullWidth: true },
  )
  await expect(shot).toMatchScreenshot("wrapped")
})
