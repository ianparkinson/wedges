import { describe, expect, it } from "vitest"

import { minOf } from "../../src/lib/numbers"
import { fontSamples } from "./fontSamples"

describe("fontSamples", () => {
  const composite = fontSamples(
    "data/fonts/oracc/cuneiformComposite/CuneiformComposite.ttf",
    ["𒀭", "𒅆"],
  )

  it("names the font's family", () => {
    expect(composite.family).toBe("CuneiformComposite")
  })

  it("outlines each sign as SVG path data, in whole thousandths of an em", () => {
    expect(Object.keys(composite.outlines)).toEqual(["𒀭", "𒅆"])
    for (const { d } of Object.values(composite.outlines)) {
      expect(d).toMatch(/^M-?\d+[ -]\d+/)
      expect(d).not.toMatch(/\.\d/)
    }
  })

  it("sets each sign's width as the font does, in thousandths of an em", () => {
    const { advance } = composite.outlines["𒀭"]!
    expect(advance).toBeGreaterThan(500)
    expect(advance).toBeLessThan(1500)
  })

  it("puts the baseline at y = 0 with y pointing down, so signs are above it", () => {
    // Path data from opentype.js has only M, L, Q, C and Z, so its numbers
    // come in x, y pairs.
    const numbers = composite.outlines["𒀭"]!.d.match(/-?\d+/g)!.map(Number)
    const ys = numbers.filter((_, i) => i % 2 === 1)
    expect(minOf(ys)).toBeLessThan(-500)
  })
})
