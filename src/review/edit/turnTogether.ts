/**
 * Turning several shapes together about their middle, as the skeleton
 * editor does, in the skeleton file's frame: y points up, and directions are
 * in degrees anticlockwise from rightwards.
 */
import { shapeKeyPoints, type Shape } from "@/core/skeleton"
import { boundingBox, rotate, type Point } from "@/lib/geometry"

import { roundedPoint, tailEnd, wedgeBetween, wholeDegrees } from "./shapeEdits"

const RADIANS = Math.PI / 180

/**
 * The shape turned anticlockwise by `degrees` about `centre`. Its start
 * moves round the centre and its direction turns with it, so its size, and
 * a Winkelhaken's angle, stay as they are.
 */
export function turnShapeAbout(
  shape: Shape,
  centre: Point,
  degrees: number,
): Shape {
  const turn = (p: Point) => rotate(p, centre, degrees * RADIANS)
  switch (shape.kind) {
    case "wedge":
      return wedgeBetween(
        shape,
        turn(shape.start),
        turn(tailEnd(shape)),
        shape.head,
      )
    case "winkelhaken":
      return {
        ...shape,
        vertex: roundedPoint(turn(shape.vertex)),
        direction: wholeDegrees(shape.direction + degrees),
      }
  }
}

/**
 * The shapes with those at `indices` turned together anticlockwise by
 * `degrees` about the middle of their key points, rounded to whole units.
 * With a whole-unit middle, turns of 90° keep every start on whole units, so
 * four of them bring the shapes back exactly. `winkelhakenAngle` is the
 * file's angle between a Winkelhaken's legs.
 */
export function turnTogether(
  shapes: readonly Shape[],
  indices: readonly number[],
  degrees: number,
  winkelhakenAngle: number,
): Shape[] {
  const chosen = new Set(indices)
  const box = boundingBox(
    shapes
      .filter((_, i) => chosen.has(i))
      .flatMap((shape) => shapeKeyPoints(shape, winkelhakenAngle)),
  )
  // Key points come in the drawing frame, where y points down.
  const centre = roundedPoint({
    x: (box.left + box.right) / 2,
    y: -(box.top + box.bottom) / 2,
  })
  return shapes.map((shape, i) =>
    chosen.has(i) ? turnShapeAbout(shape, centre, degrees) : shape,
  )
}
