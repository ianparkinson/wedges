import { Ajv2020 } from "ajv/dist/2020"
import { describe, expect, it } from "vitest"

import { parseShape } from "@/core/skeleton"
import { compareParts, compareShapes, compareTexts } from "@/core/skeletonOrder"
import { isTemplateUse } from "@/core/skeletonParts"
import type { SkeletonFile } from "@/core/types"

import schema from "../../data/schemas/skeletons.schema.json"

const files = import.meta.glob<SkeletonFile>("../../data/skeletons/*.json", {
  eager: true,
  import: "default",
})

const entries = Object.entries(files).map(
  ([path, file]) => [path.replace("../../", ""), file] as const,
)

/** A shape's op, then its numbers. */
function tokens(shape: string): [string, ...number[]] {
  const [op = "", ...numbers] = shape.split(" ")
  return [op, ...numbers.map(Number)]
}

describe.each(entries)("%s", (_, file) => {
  const templates = file.templates ?? []
  // Every shape once: each template's, and each entry's own, in its groups too.
  const shapes = [
    ...templates.flatMap((t) =>
      t.shapes.map((shape) => ({ text: t.name, shape })),
    ),
    ...file.skeletons.flatMap((e) =>
      [
        ...(e.shapes ?? []),
        ...(e.parts ?? []).flatMap((p) => (isTemplateUse(p) ? [] : p.shapes)),
      ].map((shape) => ({ text: e.text, shape })),
    ),
  ]
  const uses = file.skeletons.flatMap((e) =>
    (e.parts ?? []).filter(isTemplateUse).map((part) => part.use),
  )

  it("matches its schema", () => {
    const validate = new Ajv2020({ allErrors: true }).compile(schema)
    expect(validate(file), JSON.stringify(validate.errors)).toBe(true)
  })

  it("lists skeletons in code point order", () => {
    const texts = file.skeletons.map((e) => e.text)
    expect(texts).toEqual(texts.toSorted(compareTexts))
  })

  it("has at most one skeleton for each text", () => {
    const texts = file.skeletons.map((e) => e.text)
    expect(texts.filter((text, i) => texts.indexOf(text) !== i)).toEqual([])
  })

  it("lists each skeleton's shapes in order", () => {
    for (const { text, shapes = [] } of file.skeletons) {
      expect(shapes, text).toEqual(shapes.toSorted(compareShapes))
    }
  })

  it("lists each skeleton's parts, and the shapes in each, in order", () => {
    for (const { text, parts = [] } of file.skeletons) {
      expect(parts, text).toEqual(parts.toSorted(compareParts))
      for (const part of parts) {
        if (!isTemplateUse(part)) {
          expect(part.shapes, text).toEqual(part.shapes.toSorted(compareShapes))
        }
      }
    }
  })

  it("lists templates by name, each with its shapes in order", () => {
    const names = templates.map((t) => t.name)
    expect(names).toEqual(names.toSorted(compareTexts))
    for (const { name, shapes } of templates) {
      expect(shapes, name).toEqual(shapes.toSorted(compareShapes))
    }
  })

  it("names each template once, and uses every one", () => {
    const names = templates.map((t) => t.name)
    expect(new Set(names).size).toBe(names.length)
    expect(names.filter((name) => !uses.includes(name))).toEqual([])
  })

  it("uses only templates it has", () => {
    const names = new Set(templates.map((t) => t.name))
    expect(uses.filter((use) => !names.has(use))).toEqual([])
  })

  it("writes directions from 0 to 359", () => {
    for (const { text, shape } of shapes) {
      const direction = tokens(shape)[3]!
      expect(direction, `${text}: ${shape}`).toBeGreaterThanOrEqual(0)
      expect(direction, `${text}: ${shape}`).toBeLessThan(360)
    }
  })

  it("gives every shape a positive length, and every wedge room for its head", () => {
    const headDepth = file.wedges === "headed" ? (file.headAspect ?? 0) : 0
    for (const { text, shape } of shapes) {
      const [op, , , , size = 0, head = 0] = tokens(shape)
      expect(size, `${text}: ${shape}`).toBeGreaterThan(0)
      if (op === "w") {
        expect(head, `${text}: ${shape}`).toBeGreaterThanOrEqual(0)
        expect(size, `${text}: ${shape}`).toBeGreaterThanOrEqual(
          headDepth * head,
        )
      }
    }
  })

  it("gives each Winkelhaken's own angle between 0 and 180", () => {
    for (const { text, shape } of shapes) {
      const [op, , , , , angle] = tokens(shape)
      if (op === "k" && angle !== undefined) {
        expect(angle, `${text}: ${shape}`).toBeGreaterThan(0)
        expect(angle, `${text}: ${shape}`).toBeLessThan(180)
      }
    }
  })

  it("starts each headless line at its top end if vertical, else its left end", () => {
    for (const { text, shape } of shapes) {
      const [op, , , direction = 0, , head] = tokens(shape)
      if (op === "w" && head === 0) {
        const rightwards = direction < 90 || direction > 270
        expect(rightwards || direction === 270, `${text}: ${shape}`).toBe(true)
      }
    }
  })

  it("has shapes that all parse", () => {
    for (const { text, shape } of shapes) {
      expect(() => parseShape(shape), text).not.toThrow()
    }
  })
})

describe("the schema", () => {
  const validate = new Ajv2020({ allErrors: true }).compile(schema)
  const header = {
    version: 2,
    font: {
      family: "T",
      version: "1",
      unitsPerEm: 1000,
      sha256: "0".repeat(64),
    },
    wedges: "tapered",
    headLean: 0,
    winkelhakenAngle: 105,
  }
  const withEntry = (entry: object) => ({
    ...header,
    templates: [{ name: "frame", shapes: ["w 0 0 0 50 10"] }],
    skeletons: [{ text: "𒀀", ...entry }],
  })

  it("takes an entry made of parts, with no shapes of its own", () => {
    const file = withEntry({
      parts: [
        { use: "frame" },
        {
          from: "𒀭",
          shapes: ["w 20 20 0 9 4"],
          comments: "Half size, without its last stroke.",
        },
        { shapes: ["k 30 20 0 5"] },
      ],
    })
    expect(validate(file), JSON.stringify(validate.errors)).toBe(true)
  })

  it("refuses a template use with anything added", () => {
    const file = withEntry({ parts: [{ use: "frame", shapes: ["k 1 1 0 5"] }] })
    expect(validate(file)).toBe(false)
  })

  it("refuses a group with anything else", () => {
    const file = withEntry({
      parts: [{ place: [1, 1, 0, 0], shapes: ["w 20 20 0 9 4"] }],
    })
    expect(validate(file)).toBe(false)
  })

  it("refuses a partial entry with no shapes or parts", () => {
    expect(validate(withEntry({ partial: true, comments: "Oval" }))).toBe(false)
  })
})
