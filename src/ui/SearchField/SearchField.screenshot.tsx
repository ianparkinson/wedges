import { expect, test } from "vitest"

import { renderForScreenshot } from "@test/screenshot"

import { SearchField } from "./SearchField"

for (const [name, value] of [
  ["empty", ""],
  ["filled", "ensi2"],
] as const) {
  test(name, async () => {
    const shot = renderForScreenshot(
      <SearchField
        label="Name, value or sign"
        value={value}
        onChange={() => {}}
      />,
      { fullWidth: true },
    )
    await expect(shot).toMatchScreenshot(name)
  })
}
