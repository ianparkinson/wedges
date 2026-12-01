import { describe, expect, it } from "vitest"

import { parseShape } from "@/core/skeleton"

import { formatShape } from "./shapeEdits"
import { turnShapeAbout, turnTogether } from "./turnTogether"

const FILE_ANGLE = 70
const origin = { x: 0, y: 0 }
const turnedAbout = (text: string, degrees: number) =>
  formatShape(turnShapeAbout(parseShape(text), origin, degrees))

describe("turnShapeAbout", () => {
  it("moves a shape's start round the centre and turns its direction", () => {
    expect(turnedAbout("w 10 0 0 30 12", 90)).toBe("w 0 10 90 30 12")
    expect(turnedAbout("k 10 0 0 14", -90)).toBe("k 0 -10 270 14")
  })

  it("keeps a Winkelhaken's own angle", () => {
    expect(turnedAbout("k 10 0 0 14 84", 180)).toBe("k -10 0 180 14 84")
  })

  it("starts a headless line from its left end, or top end if upright", () => {
    // Pointing right from (10, 0), turned half round, it reaches left from
    // (-10, 0) to (-40, 0), so it now starts at (-40, 0).
    expect(turnedAbout("w 10 0 0 30 0", 180)).toBe("w -40 0 0 30 0")
    // Turned a quarter anticlockwise, it would point up from (0, 10), so it
    // starts at its top end, (0, 40), and points down.
    expect(turnedAbout("w 10 0 0 30 0", 90)).toBe("w 0 40 270 30 0")
  })

  it("rounds starts to whole units when turned by 45°", () => {
    expect(turnedAbout("w 10 0 0 30 12", 45)).toBe("w 7 7 45 30 12")
  })
})

describe("turnTogether", () => {
  // Two wedges with key points from (0, 0) to (40, 20), so the middle of
  // all three shapes is (20, 10), and a small Winkelhaken between them.
  const shapes = ["w 0 10 0 20 8", "w 40 0 90 20 8", "k 10 5 90 4"].map(
    parseShape,
  )
  const all = [0, 1, 2]

  it("turns the shapes about the middle of their key points", () => {
    expect(turnTogether(shapes, all, 90, FILE_ANGLE).map(formatShape)).toEqual([
      "w 20 -10 90 20 8",
      "w 30 30 180 20 8",
      "k 25 0 180 4",
    ])
  })

  it("brings the shapes back exactly after four quarter turns", () => {
    let next = shapes
    for (let i = 0; i < 4; i++) {
      next = turnTogether(next, all, 90, FILE_ANGLE)
    }
    expect(next.map(formatShape)).toEqual(shapes.map(formatShape))
  })

  it("leaves the shapes not chosen where they are", () => {
    const more = [...shapes, parseShape("w 100 100 270 10 5")]
    expect(turnTogether(more, all, 90, FILE_ANGLE).map(formatShape)[3]).toBe(
      "w 100 100 270 10 5",
    )
  })
})
