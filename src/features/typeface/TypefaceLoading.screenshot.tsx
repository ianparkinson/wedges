import { render } from "@testing-library/react"
import { expect, test } from "vitest"
import { page } from "vitest/browser"

import { TypefaceLoading } from "./TypefaceLoading"
import { typefaces } from "./typefaces"

const composite = typefaces.find(({ id }) => id === "cuneiformComposite")!

test("loading", async () => {
  render(<TypefaceLoading typeface={composite} />)
  await expect(page.getByRole("status")).toMatchScreenshot("loading")
})
