import { expect, test } from "vitest"

import { Tier } from "@/core/lookup"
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
          tier: Tier.Exact,
        },
        {
          found: smallDatabase.sign(AN)!,
          match: { text: "AN", kind: "name" },
          tier: Tier.Exact,
        },
        {
          found: smallDatabase.sequence(PA + TE + SI)!,
          match: { text: "ensi₂", kind: "value" },
          tier: Tier.Exact,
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
          tier: Tier.Exact,
        },
        {
          found: smallDatabase.sign(AN)!,
          match: { text: "AN", kind: "name" },
          tier: Tier.Exact,
        },
        {
          found: smallDatabase.sign(NIN)!,
          match: { text: "nin", kind: "value" },
          tier: Tier.Exact,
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
