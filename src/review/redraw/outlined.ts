/**
 * Shapes drawn as an outlined font draws them, such as CuneiformComposite:
 * a wedge's head and a Winkelhaken are each the outline of a triangle with
 * sides bowed in, and a tail is a plain line, with every corner and end
 * rounded. Clipper widens the lines into outlines.
 */
import { EndType, inflatePathsD, JoinType } from "clipper2-ts"

import { shapeKeyPoints, type Shape } from "@/core/skeleton"
import { distance, type Point, type Polygon } from "@/lib/geometry"

/**
 * How an outlined font draws its strokes, in skeleton units (1 em = 100).
 * Lengths in proportion to the shape are fractions of it. Line widths grow
 * more slowly than that: see {@link LineWidth}.
 */
export interface OutlinedStyle {
  readonly kind: "outlined"
  /**
   * The width of a wedge's lines, its tail and the outline of its head, by
   * the width of its head.
   */
  readonly lineWidth: LineWidth
  /** The width of a Winkelhaken's outline, by the length of its leg. */
  readonly winkelhakenLineWidth: LineWidth
  /**
   * A head's depth, from the middle of its back stroke to its point, over
   * its width: the skeleton file's `headAspect`.
   */
  readonly headAspect: number
  /** How far a head's back edge bows in, as a fraction of its length. */
  readonly headBackBow: number
  /** How far each of a head's sides bows in, as a fraction of its length. */
  readonly headSideBow: number
  /**
   * How far behind its vertex a Winkelhaken's point lies, along the line
   * that halves its opening, as a fraction of its leg. Skeletons put the
   * vertex where people draw it, between the outside and the inside of the
   * point.
   */
  readonly winkelhakenPoint: number
  /** How far a Winkelhaken's back, between its tips, bows in towards its point. */
  readonly winkelhakenBackBow: number
  /** How far each side of a Winkelhaken, from its point to a tip, bows in. */
  readonly winkelhakenSideBow: number
}

/** How wide a shape's lines are: `base + growth * size`. */
export interface LineWidth {
  readonly base: number
  readonly growth: number
}

/** Segments along each bowed side of a triangle. */
const SIDE_STEPS = 8

/** Decimal places Clipper keeps: a hundredth of a unit. */
const PRECISION = 2

/** How far a rounded corner or end may stray from a true arc, in units. */
const ARC_TOLERANCE = 0.02

/**
 * The outline of a shape as the font draws it, in the frame strokes are
 * drawn in, where y points down: its outside and, if it has one, the hole
 * inside it, which winds the other way, for filling by the nonzero rule.
 */
export function outlinedImpression(
  shape: Shape,
  winkelhakenAngle: number,
  style: OutlinedStyle,
): Polygon[] {
  switch (shape.kind) {
    case "wedge": {
      const [start, end] = shapeKeyPoints(shape, winkelhakenAngle) as [
        Point,
        Point,
      ]
      const lineWidth = widthAt(shape.head, style.lineWidth)
      if (shape.head === 0) return widened([start, end], lineWidth)
      const [, ahead] = shapeKeyPoints({ ...shape, length: 1 }, 0) as [
        Point,
        Point,
      ]
      const along = minus(ahead, start)
      const across = { x: -along.y, y: along.x }
      const tip = offset(start, along, style.headAspect * shape.head)
      // `head` is the back edge's width outside its rounded corners.
      const corner = Math.max((shape.head - lineWidth) / 2, 0)
      // The back edge bows in by half as much as its curve's control point
      // does, so setting its corners back by that much puts its middle at
      // the start, in the middle of the back stroke.
      const back = offset(start, along, -style.headBackBow * corner)
      const head = bowedTriangle(
        [tip, offset(back, across, corner), offset(back, across, -corner)],
        style.headSideBow,
        style.headBackBow,
      )
      // With a tail, one line runs from the point around the head, back to
      // the point and on to the end, so head and tail make one outline.
      return distance(start, end) > distance(start, tip)
        ? widened([...head, tip, end], lineWidth)
        : widened(head, lineWidth, true)
    }
    case "winkelhaken": {
      const [vertex, tip, otherTip] = shapeKeyPoints(
        shape,
        winkelhakenAngle,
      ) as [Point, Point, Point]
      const middle = scaled(plus(tip, otherTip), 1 / 2)
      const depth = distance(vertex, middle)
      const lineWidth = widthAt(shape.leg, style.winkelhakenLineWidth)
      if (depth === 0) return widened([tip, otherTip], lineWidth)
      const opening = scaled(minus(middle, vertex), 1 / depth)
      const point = offset(vertex, opening, -style.winkelhakenPoint * shape.leg)
      return widened(
        bowedTriangle(
          [point, tip, otherTip],
          style.winkelhakenSideBow,
          style.winkelhakenBackBow,
        ),
        lineWidth,
        true,
      )
    }
  }
}

function widthAt(size: number, { base, growth }: LineWidth): number {
  return base + growth * size
}

/**
 * A line `width` wide along `line`, with its corners and ends rounded, or
 * around it when `closed`: the outside, and any holes, which Clipper leaves
 * out where the line fills them.
 */
function widened(line: Point[], width: number, closed = false): Polygon[] {
  return inflatePathsD(
    [line],
    width / 2,
    JoinType.Round,
    closed ? EndType.Joined : EndType.Round,
    undefined,
    PRECISION,
    ARC_TOLERANCE,
  )
}

/**
 * Points around a triangle from its apex, whose sides bow in towards its
 * middle: from the apex to each other corner by `sideBow`, and between
 * those corners by `backBow`, each a fraction of the side's length, each
 * side drawn as a quadratic curve.
 */
function bowedTriangle(
  corners: readonly [Point, Point, Point],
  sideBow: number,
  backBow: number,
): Point[] {
  const centre = scaled(plus(plus(corners[0], corners[1]), corners[2]), 1 / 3)
  return corners.flatMap((from, i) => {
    const to = corners[(i + 1) % 3]!
    const bow = i === 1 ? backBow : sideBow
    const middle = scaled(plus(from, to), 1 / 2)
    const length = distance(from, to)
    let normal = scaled(
      { x: -(to.y - from.y), y: to.x - from.x },
      1 / Math.max(length, 1e-9),
    )
    if (dot(normal, minus(centre, middle)) < 0) normal = scaled(normal, -1)
    const control = offset(middle, normal, bow * length)
    return Array.from({ length: SIDE_STEPS }, (_, step) => {
      const t = step / SIDE_STEPS
      return plus(
        plus(scaled(from, (1 - t) ** 2), scaled(control, 2 * t * (1 - t))),
        scaled(to, t * t),
      )
    })
  })
}

function plus(p: Point, q: Point): Point {
  return { x: p.x + q.x, y: p.y + q.y }
}

function minus(p: Point, q: Point): Point {
  return { x: p.x - q.x, y: p.y - q.y }
}

function scaled(p: Point, by: number): Point {
  return { x: p.x * by, y: p.y * by }
}

function dot(p: Point, q: Point): number {
  return p.x * q.x + p.y * q.y
}

function offset(p: Point, direction: Point, amount: number): Point {
  return { x: p.x + amount * direction.x, y: p.y + amount * direction.y }
}
