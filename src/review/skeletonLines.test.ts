import { describe, expect, it } from "vitest"

import { parseShape } from "@/core/skeleton"

import { skeletonLines } from "./skeletonLines"

/** Points rounded to whole units, to compare without float noise. */
const rounded = (lines: readonly (readonly { x: number; y: number }[])[]) =>
  lines.map((line) =>
    line.map(({ x, y }) => ({ x: Math.round(x) + 0, y: Math.round(y) + 0 })),
  )

describe("skeletonLines", () => {
  it("draws a wedge's spine and a bar across its head", () => {
    // Pointing right from (10, 20), 30 long, with a head 8 wide.
    const { lines, points } = skeletonLines(parseShape("w 10 20 0 30 8"), 90)
    expect(rounded(lines)).toEqual([
      [
        { x: 10, y: -20 },
        { x: 40, y: -20 },
      ],
      [
        { x: 10, y: -16 },
        { x: 10, y: -24 },
      ],
    ])
    expect(points).toHaveLength(2)
  })

  it("draws a headless wedge as its spine alone", () => {
    const { lines } = skeletonLines(parseShape("w 10 20 0 30 0"), 90)
    expect(lines).toHaveLength(1)
  })

  it("draws a Winkelhaken's legs through its vertex", () => {
    const { lines, points } = skeletonLines(parseShape("k 0 0 0 10"), 90)
    expect(lines).toHaveLength(1)
    expect(lines[0]![1]).toEqual(points[0])
    expect(points).toHaveLength(3)
  })
})
