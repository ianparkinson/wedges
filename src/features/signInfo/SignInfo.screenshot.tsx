import { expect, test } from "vitest"

import { typefaces } from "@/features/typeface/typefaces"
import { renderForScreenshot } from "@test/screenshot"
import {
  PA,
  ŠA,
  SI,
  smallDatabase,
  smallDatabaseLacking,
  TE,
} from "@test/smallDatabase"

import { SignInfo } from "./SignInfo"

test("a sign", async () => {
  const shot = renderForScreenshot(
    <SignInfo
      about={smallDatabase.sign(ŠA)!}
      signDatabase={smallDatabase}
      onInsert={() => {}}
    />,
    { fullWidth: true },
  )
  await expect(shot).toMatchScreenshot("sign")
})

test("a sequence with a sign the typeface lacks", async () => {
  const lacking = smallDatabaseLacking(TE)
  const shot = renderForScreenshot(
    <SignInfo
      about={lacking.sequence(PA + TE + SI)!}
      signDatabase={lacking}
      typeface={typefaces[1]}
      onInsert={() => {}}
    />,
    { fullWidth: true },
  )
  await expect(shot).toMatchScreenshot("missing")
})
