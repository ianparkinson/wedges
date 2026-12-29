import { expect, test } from "vitest"

import { renderForScreenshot } from "@test/screenshot"
import {
  AN,
  NIN,
  PA,
  ŠA,
  SI,
  smallDatabase,
  smallDatabaseLacking,
  TE,
} from "@test/smallDatabase"

import { ResultList } from "./ResultList"

test("signs and a sequence", async () => {
  const shot = renderForScreenshot(
    <ResultList
      results={[
        {
          found: smallDatabase.sign(ŠA)!,
          match: { text: "ša", kind: "value" },
        },
        {
          found: smallDatabase.sign(AN)!,
          match: { text: "AN", kind: "name" },
        },
        {
          found: smallDatabase.sequence(PA + TE + SI)!,
          match: { text: "ensi₂", kind: "value" },
        },
      ]}
      signDatabase={smallDatabase}
      onInsert={() => {}}
      onInfo={() => {}}
    />,
    { fullWidth: true },
  )
  await expect(shot).toMatchScreenshot("default")
})

test("signs the font lacks: AN, greyed, and NIN, written with its parts", async () => {
  const shot = renderForScreenshot(
    <ResultList
      results={[
        {
          found: smallDatabase.sign(ŠA)!,
          match: { text: "ša", kind: "value" },
        },
        {
          found: smallDatabase.sign(AN)!,
          match: { text: "AN", kind: "name" },
        },
        {
          found: smallDatabase.sign(NIN)!,
          match: { text: "nin", kind: "value" },
        },
      ]}
      signDatabase={smallDatabaseLacking(AN, NIN)}
      onInsert={() => {}}
      onInfo={() => {}}
    />,
    { fullWidth: true },
  )
  await expect(shot).toMatchScreenshot("missing")
})
