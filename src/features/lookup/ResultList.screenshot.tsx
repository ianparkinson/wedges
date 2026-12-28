import { expect, test } from "vitest"

import { Tier } from "@/core/lookup"
import { renderForScreenshot } from "@test/screenshot"
import { AN, PA, ŠA, SI, smallDatabase, TE } from "@test/smallDatabase"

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
      onInsert={() => {}}
      onInfo={() => {}}
    />,
    { fullWidth: true },
  )
  await expect(shot).toMatchScreenshot("default")
})

test("a sign the font lacks", async () => {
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
      ]}
      isInFont={(char) => char !== AN}
      onInsert={() => {}}
      onInfo={() => {}}
    />,
    { fullWidth: true },
  )
  await expect(shot).toMatchScreenshot("missing")
})
