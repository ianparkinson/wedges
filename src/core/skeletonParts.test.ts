import { describe, expect, it } from "vitest"

import { entryShapes, isTemplateUse } from "./skeletonParts"

const file = {
  templates: [
    { name: "frame", shapes: ["w 0 0 0 50 10", "w 50 50 270 50 10"] },
  ],
}

describe("entryShapes", () => {
  const shapesOf = entryShapes(file)

  it("gives an entry's own shapes", () => {
    expect(shapesOf({ text: "𒀀", shapes: ["k 1 2 0 5"] })).toEqual([
      "k 1 2 0 5",
    ])
  })

  it("adds the shapes of its groups and the templates it uses", () => {
    expect(
      shapesOf({
        text: "𒀀",
        shapes: ["k 1 2 0 5"],
        parts: [{ use: "frame" }, { from: "𒀭", shapes: ["w 20 20 0 9 4"] }],
      }),
    ).toEqual([
      "k 1 2 0 5",
      "w 0 0 0 50 10",
      "w 50 50 270 50 10",
      "w 20 20 0 9 4",
    ])
  })

  it("gives undefined for an entry with no shapes", () => {
    expect(shapesOf({ text: "𒀀", comments: "Curved" })).toBeUndefined()
  })

  it("throws for a template the file doesn't have", () => {
    expect(() => shapesOf({ text: "𒀀", parts: [{ use: "frame 2" }] })).toThrow(
      'No template named "frame 2"',
    )
  })
})

describe("isTemplateUse", () => {
  it("tells a template's use from a group of shapes", () => {
    expect(isTemplateUse({ use: "frame" })).toBe(true)
    expect(isTemplateUse({ shapes: ["w 0 0 0 5 1"] })).toBe(false)
  })
})
