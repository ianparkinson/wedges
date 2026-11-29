import { describe, expect, it } from "vitest"

import { draftShapes, formatDraft, savedShapes } from "./draftShapes"

const a = "w 22 70 270 70 4"
const b = "k 10 20 0 14"
const c = "w 1 2 0 9 4"

describe("draftShapes", () => {
  it("reads a shape from each line, skipping blank lines", () => {
    expect(draftShapes("w 22 70 270 70 4\n\n  k 10  20 0 14 \n")).toEqual({
      shapes: [a, b],
      parts: [],
      problems: [],
    })
  })

  it("names each line that isn't a shape or a heading", () => {
    expect(
      draftShapes(`${a}\nw 1 2\nx 1 2 3 4 5\n# shapes\n# template`),
    ).toEqual({
      shapes: [a],
      parts: [],
      problems: [
        "Line 2: w 1 2",
        "Line 3: x 1 2 3 4 5",
        "Line 4: # shapes",
        "Line 5: # template",
      ],
    })
  })

  it("reads parts under their headings, numbering their shapes first", () => {
    const text = `${c}\n# template URU frame\n${a}\n# from 𒄀\n${b}\n# group\n# own\n${c}`
    expect(draftShapes(text)).toEqual({
      shapes: [a, b, c, c],
      parts: [
        { head: { kind: "template", name: "URU frame" }, shapes: [0] },
        { head: { kind: "group", from: "𒄀" }, shapes: [1] },
        { head: { kind: "group" }, shapes: [] },
      ],
      problems: [],
    })
  })
})

describe("formatDraft", () => {
  it("writes shapes with no parts one to a line", () => {
    expect(formatDraft([a, b], [])).toBe(`${a}\n${b}`)
  })

  it("writes each part under its heading, and the rest under # own", () => {
    const parts = [
      { head: { kind: "template", name: "frame" } as const, shapes: [1] },
      { head: { kind: "group", from: "𒀭" } as const, shapes: [0] },
    ]
    const text = formatDraft([a, b, c], parts)
    expect(text).toBe(`# template frame\n${b}\n# from 𒀭\n${a}\n# own\n${c}`)
    expect(draftShapes(text).parts.map((p) => p.head)).toEqual(
      parts.map((p) => p.head),
    )
  })
})

describe("savedShapes", () => {
  it("splits the shapes into the sign's own and its parts'", () => {
    const draft = draftShapes(
      `# template frame\n${a}\n# group\n${b}\n# own\n${c}`,
    )
    expect(savedShapes(draft)).toEqual({
      shapes: [c],
      parts: [{ use: "frame", shapes: [a] }, { shapes: [b] }],
    })
  })
})
