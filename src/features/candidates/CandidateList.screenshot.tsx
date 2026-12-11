import { expect, test } from "vitest"

import { renderForScreenshot } from "@test/screenshot"
import { AN, PA, ŠA, smallDatabase } from "@test/smallDatabase"

import { CandidateList } from "./CandidateList"

const sign = (char: string) => smallDatabase.sign(char)!

test("three candidates", async () => {
  const shot = renderForScreenshot(
    <CandidateList
      candidates={[sign(AN), sign(ŠA), sign(PA)]}
      isLoading={false}
      onPick={() => {}}
      onInfo={() => {}}
    />,
    { fullWidth: true },
  )
  await expect(shot).toMatchScreenshot("three")
})

test("none yet", async () => {
  const shot = renderForScreenshot(
    <CandidateList
      candidates={[]}
      isLoading={false}
      onPick={() => {}}
      onInfo={() => {}}
    />,
    { fullWidth: true },
  )
  await expect(shot).toMatchScreenshot("none")
})
