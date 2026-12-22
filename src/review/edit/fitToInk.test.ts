import { Path } from "opentype.js"
import { describe, expect, it } from "vitest"

import { parseShape } from "@/core/skeleton"
import { boundingBox } from "@/lib/geometry"
import type { Glyph } from "@/review/redraw/glyphs"
import { impression, type StrokeStyle } from "@/review/redraw/impression"

import { fitToInk } from "./fitToInk"
import { formatShape } from "./shapeEdits"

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

function fit(
  glyph: readonly string[],
  shapes: readonly string[],
  indices: number[],
) {
  return fitToInk(
    glyphOf(glyph),
    shapes.map(parseShape),
    indices,
    100,
    style,
  ).map(formatShape)
}

const SIGN = ["w 10 70 0 40 12", "w 10 40 0 40 12", "w 70 80 270 60 12"]

describe("fitToInk", () => {
  it("moves a shape back onto its ink", () => {
    const shapes = SIGN.with(2, "w 73 78 270 60 12")
    expect(fit(SIGN, shapes, [2])).toEqual(SIGN)
  })

  it("leaves the shapes it isn't fitting alone", () => {
    const shapes = SIGN.with(0, "w 12 70 0 40 12").with(2, "w 73 78 270 60 12")
    expect(fit(SIGN, shapes, [2])[0]).toBe("w 12 70 0 40 12")
  })

  it("scales several shapes together to fit their ink", () => {
    const small = ["w 10 70 0 36 11", "w 10 43 0 36 11"]
    const fitted = fit(SIGN, [...small, SIGN[2]!], [0, 1]).map(parseShape)
    // Nearly as they were, as the fit scales in steps of 5%.
    for (const [i, shape] of fitted.slice(0, 2).entries()) {
      const wanted = parseShape(SIGN[i]!)
      expect(shape.kind === "wedge" && wanted.kind === "wedge").toBe(true)
      if (shape.kind !== "wedge" || wanted.kind !== "wedge") continue
      expect(Math.abs(shape.start.x - wanted.start.x)).toBeLessThanOrEqual(1)
      expect(Math.abs(shape.start.y - wanted.start.y)).toBeLessThanOrEqual(1)
      expect(Math.abs(shape.length - wanted.length)).toBeLessThanOrEqual(2)
    }
  })
})
