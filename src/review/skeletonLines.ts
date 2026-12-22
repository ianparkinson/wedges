/**
 * Skeleton shapes drawn as the skeleton describes them, not as a font draws
 * its strokes: lines through their key points. They show where a shape is
 * in a font that no stroke style fits yet.
 */
import { shapeKeyPoints, type Shape } from "@/core/skeleton"
import { distance, type Point } from "@/lib/geometry"

/** A shape's lines and key points, in the frame strokes are drawn in. */
export interface ShapeLines {
  /** Open polylines: a wedge's spine and its head, or a Winkelhaken's legs. */
  readonly lines: readonly (readonly Point[])[]
  readonly points: readonly Point[]
}

/**
 * The lines of a shape: a wedge's spine, from its head to its tail end, and
 * a bar across its start as wide as its head, or a Winkelhaken's two legs.
 */
export function skeletonLines(
  shape: Shape,
  winkelhakenAngle: number,
): ShapeLines {
  const points = shapeKeyPoints(shape, winkelhakenAngle)
  switch (shape.kind) {
    case "wedge": {
      const [start, end] = points as [Point, Point]
      const length = distance(start, end)
      if (shape.head === 0 || length === 0) return { lines: [points], points }
      const half = shape.head / 2
      const across = {
        x: (-(end.y - start.y) / length) * half,
        y: ((end.x - start.x) / length) * half,
      }
      const head = [
        { x: start.x + across.x, y: start.y + across.y },
        { x: start.x - across.x, y: start.y - across.y },
      ]
      return { lines: [points, head], points }
    }
    case "winkelhaken": {
      const [vertex, tip, otherTip] = points as [Point, Point, Point]
      return { lines: [[tip, vertex, otherTip]], points }
    }
  }
}
