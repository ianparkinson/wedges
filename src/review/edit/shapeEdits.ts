/**
 * Changes to a single shape, as the review page's editor makes them, all in
 * the skeleton file's frame: y points up, and directions are in degrees
 * anticlockwise from rightwards. Every number comes out whole, as skeleton
 * files keep them.
 */
import type { Shape, WedgeShape, WinkelhakenShape } from "@/core/skeleton"
import { direction, distance, type Point } from "@/lib/geometry"
import { clamp } from "@/lib/numbers"

/** How close a direction must be to a multiple of 45° to snap to it. */
const SNAP_DEGREES = 7
/** How close a Winkelhaken's angle must be to the file's to drop its own. */
const FILE_ANGLE_SNAP = 3
const MIN_ANGLE = 20
const MAX_ANGLE = 170
const DEGREES = 180 / Math.PI

/** A shape as a skeleton file writes it, such as "w 21 69 270 77 15". */
export function formatShape(shape: Shape): string {
  switch (shape.kind) {
    case "wedge": {
      const { start, direction, length, head } = shape
      return `w ${start.x} ${start.y} ${direction} ${length} ${head}`
    }
    case "winkelhaken": {
      const { vertex, direction, leg, angle } = shape
      const own = angle === undefined ? "" : ` ${angle}`
      return `k ${vertex.x} ${vertex.y} ${direction} ${leg}${own}`
    }
  }
}

/** A shape's start: a wedge's head, or a Winkelhaken's vertex. */
export function shapeStart(shape: Shape): Point {
  switch (shape.kind) {
    case "wedge":
      return shape.start
    case "winkelhaken":
      return shape.vertex
  }
}

/** The shape moved by `dx` and `dy`. */
export function moveShape(shape: Shape, dx: number, dy: number): Shape {
  const start = shapeStart(shape)
  const moved = { x: Math.round(start.x + dx), y: Math.round(start.y + dy) }
  switch (shape.kind) {
    case "wedge":
      return { ...shape, start: moved }
    case "winkelhaken":
      return { ...shape, vertex: moved }
  }
}

/**
 * The shape pointed at `to` from its start: a wedge's tail reaching it, or a
 * Winkelhaken opening towards it with legs as long as the distance to it.
 * With `snap`, a direction near a multiple of 45° becomes that multiple.
 */
export function pointShape(shape: Shape, to: Point, snap: boolean): Shape {
  const aimed = aimShape(shape, to, snap)
  const length = Math.max(1, Math.round(distance(shapeStart(shape), to)))
  switch (aimed.kind) {
    case "wedge":
      return { ...aimed, length }
    case "winkelhaken":
      return { ...aimed, leg: length }
  }
}

/**
 * The shape turned about its start to point towards `to`, keeping its
 * length. With `snap`, a direction near a multiple of 45° becomes that
 * multiple.
 */
function aimShape(shape: Shape, to: Point, snap: boolean): Shape {
  const degrees = direction(shapeStart(shape), to) * DEGREES
  return {
    ...shape,
    direction: snap ? snapDirection(degrees) : wholeDegrees(degrees),
  }
}

/** The wedge with its head's back edge reaching out to `to` on either side. */
export function widenHead(shape: WedgeShape, to: Point): WedgeShape {
  const across = (shape.direction + 90) / DEGREES
  const offset =
    (to.x - shape.start.x) * Math.cos(across) +
    (to.y - shape.start.y) * Math.sin(across)
  return { ...shape, head: Math.round(2 * Math.abs(offset)) }
}

/**
 * A Winkelhaken turned and resized by its traced leg, the one on the
 * anticlockwise side of the direction it opens towards: the upper leg of one
 * that opens right. The leg is traced from the vertex to `to`, and its
 * length becomes the length of both legs; the angle between them stays. With
 * `mirror`, the traced leg is the other one. `fileAngle` is the file's angle
 * between a Winkelhaken's legs. With `snap`, the direction it opens towards
 * snaps to a multiple of 45° when it's near one.
 */
export function traceLeg(
  shape: WinkelhakenShape,
  to: Point,
  fileAngle: number,
  snap: boolean,
  mirror = false,
): WinkelhakenShape {
  const half = (shape.angle ?? fileAngle) / 2
  const legDirection = direction(shape.vertex, to) * DEGREES
  const opening = legDirection + (mirror ? half : -half)
  return {
    ...shape,
    direction: snap ? snapDirection(opening) : wholeDegrees(opening),
    leg: Math.max(1, Math.round(distance(shape.vertex, to))),
  }
}

/**
 * The Winkelhaken opened by moving its other leg, the one clockwise of the
 * direction it opens towards, to point at `to`. The traced leg (see
 * {@link traceLeg}) and the legs' length stay, and the direction it opens
 * towards moves to halfway between the legs. An angle within a few degrees
 * of `fileAngle`, the file's angle for every Winkelhaken, becomes the file's,
 * unless `snap` is false.
 */
export function openWinkelhaken(
  shape: WinkelhakenShape,
  to: Point,
  fileAngle: number,
  snap: boolean,
): WinkelhakenShape {
  const traced = shape.direction + (shape.angle ?? fileAngle) / 2
  const fromTraced = wrapDegrees(traced - direction(shape.vertex, to) * DEGREES)
  const angle = Math.round(clamp(fromTraced, MIN_ANGLE, MAX_ANGLE))
  const { kind, vertex, leg } = shape
  const sameAsFile = snap && Math.abs(angle - fileAngle) <= FILE_ANGLE_SNAP
  const opened = sameAsFile ? fileAngle : angle
  const plain = {
    kind,
    vertex,
    direction: wholeDegrees(traced - opened / 2),
    leg,
  }
  return sameAsFile ? plain : { ...plain, angle }
}

/**
 * The shape stretched away from `origin`, by `sx` across and `sy` up, as when
 * a group of shapes is stretched together: its start, and the end of a
 * wedge's tail, move with the stretch, and the rest follows. A wedge's head
 * and a Winkelhaken's legs stretch with the direction across the wedge and
 * the direction the Winkelhaken opens towards, and a Winkelhaken keeps its
 * angle. A negative stretch mirrors.
 */
export function stretchShape(
  shape: Shape,
  origin: Point,
  sx: number,
  sy: number,
): Shape {
  const stretch = (p: Point): Point => ({
    x: origin.x + (p.x - origin.x) * sx,
    y: origin.y + (p.y - origin.y) * sy,
  })
  /** How long a unit step in a direction comes out, and which way it points. */
  const step = (degrees: number) => {
    const x = Math.cos(degrees / DEGREES) * sx
    const y = Math.sin(degrees / DEGREES) * sy
    return { length: Math.hypot(x, y), degrees: Math.atan2(y, x) * DEGREES }
  }
  switch (shape.kind) {
    case "wedge": {
      const start = stretch(shape.start)
      const end = stretch(tailEnd(shape))
      const across = step(shape.direction + 90).length
      return wedgeBetween(shape, start, end, Math.round(shape.head * across))
    }
    case "winkelhaken": {
      const opening = step(shape.direction)
      return {
        ...shape,
        vertex: roundedPoint(stretch(shape.vertex)),
        direction: wholeDegrees(opening.degrees),
        leg: Math.max(1, Math.round(shape.leg * opening.length)),
      }
    }
  }
}

/**
 * The wedge reaching from `start` to `end`, with a head `head` wide. A
 * headless line starts at its left end, or its top end if upright, so one
 * that would point left or down starts from `end` instead.
 */
export function wedgeBetween(
  shape: WedgeShape,
  start: Point,
  end: Point,
  head: number,
): WedgeShape {
  const degrees = wholeDegrees(direction(start, end) * DEGREES)
  const turned = head === 0 && degrees >= 90 && degrees < 270
  return {
    ...shape,
    start: roundedPoint(turned ? end : start),
    direction: turned ? wholeDegrees(degrees + 180) : degrees,
    length: Math.max(1, Math.round(distance(start, end))),
    head,
  }
}

/** The end of a wedge's tail. */
export function tailEnd(shape: WedgeShape): Point {
  return along(shape.start, shape.direction, shape.length)
}

/** A point rounded to whole units, as skeleton files keep them. */
export function roundedPoint({ x, y }: Point): Point {
  return { x: Math.round(x), y: Math.round(y) }
}

/** The shape turned anticlockwise by `degrees` about its start. */
export function turnShape(shape: Shape, degrees: number): Shape {
  return { ...shape, direction: wholeDegrees(shape.direction + degrees) }
}

/** The shape's tail, or each leg, made longer by `by`, never shorter than 1. */
export function lengthenShape(shape: Shape, by: number): Shape {
  switch (shape.kind) {
    case "wedge":
      return { ...shape, length: Math.max(1, shape.length + by) }
    case "winkelhaken":
      return { ...shape, leg: Math.max(1, shape.leg + by) }
  }
}

/**
 * The shape with room for its head: a wedge shorter than its head becomes a
 * bare head, and anything else stays as it is. `headAspect` is the font's
 * depth of a head divided by its width.
 */
export function withRoomForHead(shape: Shape, headAspect: number): Shape {
  if (shape.kind !== "wedge") return shape
  const headDepth = Math.ceil(headAspect * shape.head)
  return shape.length < headDepth ? { ...shape, length: headDepth } : shape
}

/** A direction in whole degrees from 0 to 359, snapped to a multiple of 45° if it's near one. */
export function snapDirection(degrees: number): number {
  const nearest = Math.round(degrees / 45) * 45
  return wholeDegrees(
    Math.abs(degrees - nearest) <= SNAP_DEGREES ? nearest : degrees,
  )
}

/** A direction in whole degrees from 0 to 359. */
export function wholeDegrees(degrees: number): number {
  return ((Math.round(degrees) % 360) + 360) % 360
}

/** An angle in degrees, moved by whole turns into the range -180 to 180. */
function wrapDegrees(degrees: number): number {
  return degrees - 360 * Math.round(degrees / 360)
}

/**
 * What dragging a handle changes: where a shape points and how long it is,
 * from a wedge's tail end or a Winkelhaken's traced leg; a wedge's head
 * width; or how far a Winkelhaken opens, from its other leg.
 */
export type HandleRole = "point" | "head" | "angle"

/** A point to drag to change a shape, in the skeleton file's frame. */
export interface Handle {
  readonly role: HandleRole
  readonly at: Point
}

/**
 * A shape's handles: a wedge's tail end and one end of its head's back edge,
 * or the tips of a Winkelhaken's traced leg and its other leg (see
 * {@link traceLeg} and {@link openWinkelhaken}). `winkelhakenAngle` is the
 * file's angle between a Winkelhaken's legs.
 */
export function shapeHandles(shape: Shape, winkelhakenAngle: number): Handle[] {
  switch (shape.kind) {
    case "wedge":
      return [
        {
          role: "point",
          at: tailEnd(shape),
        },
        {
          role: "head",
          at: along(shape.start, shape.direction + 90, shape.head / 2),
        },
      ]
    case "winkelhaken": {
      const half = (shape.angle ?? winkelhakenAngle) / 2
      return [
        {
          role: "point",
          at: along(shape.vertex, shape.direction + half, shape.leg),
        },
        {
          role: "angle",
          at: along(shape.vertex, shape.direction - half, shape.leg),
        },
      ]
    }
  }
}

/** The point `length` from `start` in a direction in degrees. */
function along(start: Point, degrees: number, length: number): Point {
  return {
    x: start.x + length * Math.cos(degrees / DEGREES),
    y: start.y + length * Math.sin(degrees / DEGREES),
  }
}
