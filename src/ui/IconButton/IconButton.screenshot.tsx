import { expect, test } from "vitest"

import { HelpIcon } from "@/ui/HelpIcon/HelpIcon"
import { InfoIcon } from "@/ui/InfoIcon/InfoIcon"
import { renderForScreenshot } from "@test/screenshot"

import { IconButton } from "./IconButton"

test("help and info icons", async () => {
  const shot = renderForScreenshot(
    <>
      <IconButton label="About Wedges" onPress={() => {}}>
        <HelpIcon />
      </IconButton>
      <IconButton label="About AN" onPress={() => {}}>
        <InfoIcon />
      </IconButton>
    </>,
  )
  await expect(shot).toMatchScreenshot("default")
})
