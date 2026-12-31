import { expect, test } from "vitest"

import { renderForScreenshot } from "@test/screenshot"

import { Tabs } from "./Tabs"

test("default", async () => {
  const shot = renderForScreenshot(
    <Tabs
      aria-label="Fruit"
      tabs={[
        { id: "apples", title: "Apples", content: <p>Crisp.</p> },
        { id: "pears", title: "Pears", content: <p>Soft.</p> },
        { id: "plums", title: "Plums", content: <p>Sweet.</p> },
      ]}
    />,
    { fullWidth: true },
  )
  await expect(shot).toMatchScreenshot("default")
})
