import { Path } from "opentype.js"
import { describe, expect, it } from "vitest"

import { parseShape } from "@/core/skeleton"
import { boundingBox } from "@/lib/geometry"

import type { Glyph } from "./glyphs"
import { impression, type StrokeStyle } from "./impression"
import { overlapScorer, redraw } from "./redraw"

const style: StrokeStyle = { tailEnd: 2, taper: 2, legWidth: 0.2 }

/** A glyph drawn exactly as the font style draws these shapes. */
function glyphOf(shapes: readonly string[]): Glyph {
  const polygons = shapes.flatMap((s) => impression(parseShape(s), 100, style))
  const path = new Path()
  for (const [first, ...rest] of polygons) {
    path.moveTo(first!.x, first!.y)
    for (const p of rest) path.lineTo(p.x, p.y)
    path.close()
  }
  return { path, box: boundingBox(polygons.flat()) }
}

function score(glyph: readonly string[], skeleton: readonly string[]) {
  return redraw(glyphOf(glyph), skeleton.map(parseShape), 100, style)
}

const CROSS = ["w 13 33 0 78 15", "w 52 72 270 78 15"]

describe("redraw", () => {
  it("scores a skeleton that matches its glyph exactly as a perfect fit", () => {
    expect(score(CROSS, CROSS)).toEqual({
      overlap: 1,
      missed: 0,
      outside: 0,
      shapesOutside: [0, 0],
      unclaimed: [],
      partsOverlap: [],
    })
  })

  it("counts the ink a missing stroke leaves uncovered", () => {
    const { overlap, missed, outside } = score(CROSS, [CROSS[0]!])
    expect(missed).toBeGreaterThan(0.4)
    expect(outside).toBe(0)
    expect(overlap).toBeCloseTo(1 - missed)
  })

  it("finds the shape drawn over white space", () => {
    const { outside, shapesOutside } = score(CROSS, [
      ...CROSS,
      "w 70 10 0 20 10",
    ])
    expect(outside).toBeGreaterThan(0)
    expect(shapesOutside).toEqual([0, 0, 1])
  })

  it("gives a shape that only partly overlaps the ink a fraction", () => {
    const [, partly = 0] = score(CROSS, [
      CROSS[0]!,
      "w 52 50 270 78 15",
    ]).shapesOutside
    expect(partly).toBeGreaterThan(0.1)
    expect(partly).toBeLessThan(0.5)
  })

  it("allows a shape half a unit off the ink, as rounding puts it", () => {
    const thin = ["w 10 10 0 20 1"]
    const [off = 1] = score(thin, ["w 10 10.5 0 20 1"]).shapesOutside
    const [further = 0] = score(thin, ["w 10 12 0 20 1"]).shapesOutside
    expect(off).toBe(0)
    expect(further).toBeGreaterThan(0.5)
  })

  it("finds the ink a missing stroke leaves unclaimed", () => {
    const { unclaimed } = score(CROSS, [CROSS[0]!])
    expect(unclaimed).toHaveLength(2)
    for (const { box } of unclaimed) {
      expect(box.left).toBeGreaterThan(40)
      expect(box.right).toBeLessThan(65)
    }
  })

  it("finds no unclaimed ink beside a stroke drawn a little narrower", () => {
    const narrow = ["w 13 33 0 78 13", "w 52 72 270 78 13"]
    expect(score(CROSS, narrow).unclaimed).toEqual([])
  })

  it("scores each part within its own box", () => {
    const glyph = glyphOf([...CROSS, "w 70 10 0 20 10"])
    const right = [...CROSS, "w 70 10 0 20 10"].map(parseShape)
    const moved = [...CROSS, "w 74 10 0 20 10"].map(parseShape)
    const [placed = 0] = redraw(glyph, right, 100, style, [[2]]).partsOverlap
    const [astray = 1, whole = 0] = redraw(glyph, moved, 100, style, [
      [2],
      [0, 1, 2],
    ]).partsOverlap
    expect(placed).toBe(1)
    expect(astray).toBeLessThan(0.75)
    expect(whole).toBeGreaterThan(astray)
  })
})

describe("overlapScorer", () => {
  it("scores the overlap as the redraw check does", () => {
    const glyph = glyphOf(CROSS)
    const within = { left: -20, right: 120, top: -120, bottom: 20 }
    const overlap = overlapScorer(glyph, 100, style, within)
    expect(overlap(CROSS.map(parseShape))).toBe(1)
    const shifted = ["w 16 33 0 78 15", CROSS[1]!].map(parseShape)
    expect(overlap(shifted)).toBeCloseTo(
      redraw(glyph, shifted, 100, style).overlap,
      2,
    )
  })
})
