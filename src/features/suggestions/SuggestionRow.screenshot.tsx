import { expect, test } from "vitest"

import { renderForScreenshot } from "@test/screenshot"
import {
  AN,
  GA2,
  GA2_TIMES_AN,
  PA,
  SI,
  smallDatabase,
  TE,
} from "@test/smallDatabase"

import { SuggestionRow } from "./SuggestionRow"

test("a sign, a sequence and a change", async () => {
  const shot = renderForScreenshot(
    <SuggestionRow
      suggestions={{
        sign: smallDatabase.sign(SI)!,
        sequences: [smallDatabase.sequence(PA + TE + SI)!],
        changes: [{ kind: "combine", replaced: GA2 + AN, chars: GA2_TIMES_AN }],
      }}
      onOpen={() => {}}
      onChange={() => {}}
      signDatabase={smallDatabase}
    />,
    { fullWidth: true },
  )
  await expect(shot).toMatchScreenshot("default")
})
