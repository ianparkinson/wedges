import { describe, expect, it } from "vitest"

import { parseShape } from "@/core/skeleton"
import { boundingBox, type Polygon } from "@/lib/geometry"
import { maxOf, minOf } from "@/lib/numbers"

import { outlinedImpression, type OutlinedStyle } from "./outlined"

const style: OutlinedStyle = {
  kind: "outlined",
  lineWidth: { base: 4, growth: 0 },
  winkelhakenLineWidth: { base: 4, growth: 0 },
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
    const thin = { ...style, winkelhakenLineWidth: { base: 2, growth: 0 } }
    const [outside] = outlinedImpression(parseShape("k 0 0 0 20"), 90, thin)
    expect(boundingBox(outside!).left).toBeCloseTo(-6 - 1, 1)
  })

  it("draws a wedge with a bigger head in wider lines", () => {
    const growing = { ...style, lineWidth: { base: 2, growth: 0.1 } }
    // How far the tail's rounded end reaches past the end of the wedge, at
    // 60: half the line's width.
    const pastEnd = (shape: string) => {
      const [outside] = outlinedImpression(parseShape(shape), 90, growing)
      return boundingBox(outside!).right - 60
    }
    expect(pastEnd("w 0 0 0 60 10")).toBeCloseTo(1.5, 1)
    expect(pastEnd("w 0 0 0 60 40")).toBeCloseTo(3, 1)
  })

  it("draws a Winkelhaken with longer legs in wider lines", () => {
    const growing = { ...style, winkelhakenLineWidth: { base: 2, growth: 0.1 } }
    // How far the outline reaches past the point, 0.3 of the leg behind the
    // vertex: half the line's width.
    const pastPoint = (leg: number) => {
      const shape = parseShape(`k 0 0 0 ${leg}`)
      const [outside] = outlinedImpression(shape, 90, growing)
      return -0.3 * leg - boundingBox(outside!).left
    }
    expect(pastPoint(10)).toBeCloseTo(1.5, 1)
    expect(pastPoint(40)).toBeCloseTo(3, 1)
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

  describe("in a sharp font", () => {
    const sharp: OutlinedStyle = {
      ...style,
      sharp: true,
      headBackBow: 0,
      headSideBow: 0,
      winkelhakenSideBow: 0,
    }

    it("ends tails squarely at the end of the wedge", () => {
      const [outside] = outlinedImpression(
        parseShape("w 10 50 0 60 30"),
        90,
        sharp,
      )
      expect(boundingBox(outside!).right).toBeCloseTo(70, 1)
    })

    it("measures a head between the middles of its lines", () => {
      const [outside, hole] = outlinedImpression(
        parseShape("w 10 50 0 60 30"),
        90,
        sharp,
      )
      const width = (ring: Polygon) => {
        const box = boundingBox(ring)
        return box.bottom - box.top
      }
      expect((width(outside!) + width(hole!)) / 2).toBeCloseTo(30, 0)
    })

    it("draws heads equally deep whatever their width, given a depth", () => {
      const deep = { ...sharp, headAspect: undefined, headDepth: 25 }
      const holeDepth = (head: number) => {
        const shape = parseShape(`w 0 0 0 60 ${head}`)
        const box = boundingBox(outlinedImpression(shape, 90, deep)[1]!)
        // The line eats more of a narrow head's point than of a wide one's.
        return box.right + 2 / Math.sin(Math.atan(head / 2 / 25))
      }
      expect(holeDepth(20)).toBeCloseTo(25, 0)
      expect(holeDepth(45)).toBeCloseTo(25, 0)
    })

    it("draws a wedge shorter than that depth as a bare head", () => {
      const deep = { ...sharp, headAspect: undefined, headDepth: 25 }
      const [outside] = outlinedImpression(
        parseShape("w 0 0 0 17 20"),
        90,
        deep,
      )
      const line = { ...deep, headDepth: 17 }
      expect(outside).toEqual(
        outlinedImpression(parseShape("w 0 0 0 17 20"), 90, line)[0],
      )
    })

    it("bends a Winkelhaken's back in to a notch", () => {
      const [, hole] = outlinedImpression(parseShape("k 0 0 0 40"), 90, sharp)
      // Just the point, the two tips and the notch.
      expect(hole).toHaveLength(4)
    })
  })
})
