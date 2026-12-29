import { render } from "@testing-library/react"
import { fontSamples } from "virtual:font-samples"
import { describe, expect, it } from "vitest"

import { SAMPLE_SIGNS } from "./samples"
import { SignSample } from "./SignSample"
import { typefaces } from "./typefaces"

describe("SignSample", () => {
  it("has an outline of every sample sign in every typeface", () => {
    for (const { name } of typefaces) {
      expect(Object.keys(fontSamples[name] ?? {})).toEqual(SAMPLE_SIGNS)
    }
  })

  it("draws the sign's outline in the typeface's font, hidden from screen readers", () => {
    for (const typeface of typefaces) {
      const { container } = render(<SignSample sign="𒀀" typeface={typeface} />)
      const svg = container.querySelector("svg")!
      expect(svg).toHaveAttribute("aria-hidden", "true")
      expect(svg.querySelector("path")).toHaveAttribute(
        "d",
        fontSamples[typeface.name]!["𒀀"]!.d,
      )
    }
  })

  it("is 1em high, centered on the middle of the typeface's signs", () => {
    const composite = typefaces.find(({ id }) => id === "cuneiformComposite")!
    const { container } = render(<SignSample sign="𒀀" typeface={composite} />)
    const svg = container.querySelector("svg")!
    const [, top, , height] = svg
      .getAttribute("viewBox")!
      .split(" ")
      .map(Number)
    expect(height).toBe(1000)
    expect(top! + height! / 2).toBe(-Math.round(composite.signMiddle * 1000))
    expect(svg).toHaveAttribute("height", "1em")
  })
})
