import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { TypefaceLoading } from "./TypefaceLoading"
import { typefaces } from "./typefaces"

const composite = typefaces.find(({ id }) => id === "cuneiformComposite")!

describe("TypefaceLoading", () => {
  it("tells screen readers which typeface is loading", () => {
    render(<TypefaceLoading typeface={composite} />)
    expect(screen.getByRole("status")).toHaveTextContent(
      "Loading CuneiformComposite…",
    )
  })
})
