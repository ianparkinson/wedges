import { describe, expect, it } from "vitest"

import { parseShape } from "@/core/skeleton"
import { boundingBox, type Polygon } from "@/lib/geometry"
import { maxOf, minOf } from "@/lib/numbers"

import { outlinedImpression, type OutlinedStyle } from "./outlined"

const style: OutlinedStyle = {
  kind: "outlined",
  lineWidth: 4,
  winkelhakenLineWidth: 4,
  headAspect: 0.7,
  headBackBow: 0.2,
  headSideBow: 0.1,
  winkelhakenPoint: 0.3,
  winkelhakenBackBow: 0.3,
  winkelhakenSideBow: 0.1,
}

/** Twice a ring's signed area. */
function area(ring: Polygon): number {
  return ring.reduce((sum, p, i) => {
    const q = ring[(i + 1) % ring.length]!
    return sum + p.x * q.y - q.x * p.y
  }, 0)
}

describe("outlinedImpression", () => {
  it("outlines a wedge's head and tail as one, with a hole in the head", () => {
    // Pointing right from (10, 50), 60 long, with a head 30 wide.
    const rings = outlinedImpression(parseShape("w 10 50 0 60 30"), 90, style)
    expect(rings).toHaveLength(2)
    const [outside, hole] = rings
    expect(area(outside!)).toBeGreaterThan(0)
    expect(area(hole!)).toBeLessThan(0)
    // The tail's rounded end, 2 past the end of the wedge.
    expect(boundingBox(outside!).right).toBeCloseTo(72, 1)
    // Beyond the head's point, 21 in, the outline is the tail's width.
    const atTail = outside!.filter((p) => p.x > 34).map((p) => p.y)
    expect(maxOf(atTail) - minOf(atTail)).toBeCloseTo(4, 1)
  })

  it("rounds a head's corners", () => {
    const [outside] = outlinedImpression(
      parseShape("w 10 50 0 10 30"),
      90,
      style,
    )
    // A bare head, its rounded back corners reaching 15 either side of the
    // spine.
    const box = boundingBox(outside!)
    expect(box.bottom - box.top).toBeCloseTo(30, 1)
  })

  it("puts the middle of a head's back stroke at the wedge's start", () => {
    const [outside, hole] = outlinedImpression(
      parseShape("w 10 50 0 60 30"),
      90,
      style,
    )
    // Along the spine, the back stroke runs from 2 before the start to 2 after.
    const onSpine = (ring: Polygon) =>
      ring.filter((p) => Math.abs(p.y + 50) < 0.5).map((p) => p.x)
    expect(minOf(onSpine(outside!))).toBeCloseTo(8, 1)
    expect(maxOf(onSpine(hole!).filter((x) => x < 20))).toBeCloseTo(12, 1)
  })

  it("leaves no hole in a head too small for one", () => {
    const rings = outlinedImpression(parseShape("w 0 0 0 30 6"), 90, style)
    expect(rings).toHaveLength(1)
  })

  it("draws a headless wedge as a line with rounded ends", () => {
    const [line, ...rest] = outlinedImpression(
      parseShape("w 0 0 0 30 0"),
      90,
      style,
    )
    expect(rest).toEqual([])
    const box = boundingBox(line!)
    expect(box.left).toBeCloseTo(-2, 1)
    expect(box.right).toBeCloseTo(32, 1)
  })

  it("draws a Winkelhaken's outline in its own width", () => {
    const thin = { ...style, winkelhakenLineWidth: 2 }
    const [outside] = outlinedImpression(parseShape("k 0 0 0 20"), 90, thin)
    expect(boundingBox(outside!).left).toBeCloseTo(-6 - 1, 1)
  })

  it("outlines a Winkelhaken from a point behind its vertex to its tips", () => {
    // Opening right from (0, 0), legs 20 long, 90° apart.
    const [outside, hole] = outlinedImpression(
      parseShape("k 0 0 0 20"),
      90,
      style,
    )
    expect(hole).toBeDefined()
    const box = boundingBox(outside!)
    // The point, 0.3 × 20 behind the vertex, rounded half the line width
    // beyond, and the tips likewise.
    expect(box.left).toBeCloseTo(-6 - 2, 1)
    expect(box.right).toBeCloseTo(20 * Math.SQRT1_2 + 2, 0)
  })
})
