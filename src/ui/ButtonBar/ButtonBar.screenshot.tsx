import { expect, test } from "vitest"

import { Button } from "@/ui/Button/Button"
import { renderForScreenshot } from "@test/screenshot"

import { ButtonBar } from "./ButtonBar"

test("buttons with a main one at the end", async () => {
  const shot = renderForScreenshot(
    <ButtonBar
      end={
        <Button onPress={() => {}} isProminent>
          Copy
        </Button>
      }
    >
      <Button onPress={() => {}}>Backspace</Button>
      <Button onPress={() => {}}>Clear</Button>
    </ButtonBar>,
    { fullWidth: true },
  )
  await expect(shot).toMatchScreenshot("default")
})
