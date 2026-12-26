import { describe, expect, it } from "vitest"

import { fontChars } from "./fontChars"

describe("fontChars", () => {
  const composite = fontChars(
    "data/fonts/oracc/cuneiformComposite/CuneiformComposite.ttf",
  )

  it("names the font's family", () => {
    expect(composite.family).toBe("CuneiformComposite")
  })

  it("lists the cuneiform characters the font draws, and only those", () => {
    expect(composite.chars).toContain("𒀭") // AN
    expect(composite.chars).toContain("𒊹") // ŠE₃, an oval with no skeleton
    expect(composite.chars).not.toContain("𒎏") // NIN, which it lacks
    expect(composite.chars).not.toMatch(/[ a-z]/)
  })

  it("lists them in code point order", () => {
    const codes = [...composite.chars].map((char) => char.codePointAt(0)!)
    expect(codes).toEqual(codes.toSorted((a, b) => a - b))
  })
})
