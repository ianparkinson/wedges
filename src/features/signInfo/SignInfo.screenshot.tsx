import { expect, test } from "vitest"

import { renderForScreenshot } from "@test/screenshot"
import { ŠA, smallDatabase } from "@test/smallDatabase"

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
