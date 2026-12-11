import { expect, test } from "vitest"

import { renderForScreenshot } from "@test/screenshot"

import { ActionList, type ActionListItem } from "./ActionList"

// Short contents, because a horizontal list puts the ⓘ in the item's corner,
// over any long contents.
const items: ActionListItem[] = [
  {
    id: "ant",
    label: "Ant",
    content: "Ant",
    infoLabel: "About Ant",
    isProminent: true,
  },
  { id: "bee", label: "Bee", content: "Bee", infoLabel: "About Bee" },
  { id: "cat", label: "Cat", content: "Cat", infoLabel: "About Cat" },
]

for (const orientation of ["vertical", "horizontal"] as const) {
  test(`${orientation}, with the first item prominent`, async () => {
    const shot = renderForScreenshot(
      <ActionList
        label="Animals"
        items={items}
        onAction={() => {}}
        onInfo={() => {}}
        orientation={orientation}
      />,
      { fullWidth: true },
    )
    await expect(shot).toMatchScreenshot(orientation)
  })
}
