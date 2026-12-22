import type { Shape } from "@/core/skeleton"
import { boundingBox } from "@/lib/geometry"
import type { Glyph } from "@/review/redraw/glyphs"
import { impression, type StrokeStyle } from "@/review/redraw/impression"
import { overlapScorer } from "@/review/redraw/redraw"

import { moveShape, stretchShape } from "./shapeEdits"

/** How far a fit moves shapes, in whole units each way, at most. */
const REACH = 8
/** How much each step of a fit scales several shapes by. */
const SCALE_STEP = 0.05
/** How many steps a fit scales by, each way, at most. */
const SCALE_STEPS = 6

/** A place to try: a move, and how many steps to scale by. */
interface Fit {
  readonly dx: number
  readonly dy: number
  readonly scale: number
}

/**
 * The shapes with those at `indices` moved, and scaled together if there are
 * several, to where they best cover `glyph`, as the redraw check scores the
 * whole sign. It looks in whole steps from where they are, so it finds the
 * best place nearby rather than anywhere in the glyph.
 */
export function fitToInk(
  glyph: Glyph,
  shapes: readonly Shape[],
  indices: readonly number[],
  winkelhakenAngle: number,
  style: StrokeStyle,
): Shape[] {
  const chosen = new Set(indices)
  const canScale = chosen.size > 1
  const outlines = shapes.map((s) => impression(s, winkelhakenAngle, style))
  const around = boundingBox(outlines.filter((_, i) => chosen.has(i)).flat(2))
  const centre = {
    x: (around.left + around.right) / 2,
    y: -(around.top + around.bottom) / 2,
  }
  // Room for the shapes wherever the fit may move or scale them.
  const room =
    REACH +
    SCALE_STEPS *
      SCALE_STEP *
      Math.max(around.right - around.left, around.bottom - around.top)
  const all = boundingBox(outlines.flat(2))
  const overlap = overlapScorer(glyph, winkelhakenAngle, style, {
    left: Math.min(all.left, around.left - room),
    right: Math.max(all.right, around.right + room),
    top: Math.min(all.top, around.top - room),
    bottom: Math.max(all.bottom, around.bottom + room),
  })
  const placed = ({ dx, dy, scale }: Fit) =>
    shapes.map((shape, i) => {
      if (!chosen.has(i)) return shape
      const s = 1 + scale * SCALE_STEP
      const scaled = scale === 0 ? shape : stretchShape(shape, centre, s, s)
      return moveShape(scaled, dx, dy)
    })
  const scores = new Map<string, number>()
  const score = (fit: Fit) => {
    const key = `${fit.dx} ${fit.dy} ${fit.scale}`
    let found = scores.get(key)
    if (found === undefined) {
      found = overlap(placed(fit))
      scores.set(key, found)
    }
    return found
  }

  return placed(bestFit(score, canScale))
}

/**
 * The best place by `score`, found by stepping from no change to whichever
 * neighbouring place scores best, until none scores better.
 */
function bestFit(score: (fit: Fit) => number, canScale: boolean): Fit {
  let best: Fit = { dx: 0, dy: 0, scale: 0 }
  let bestScore = score(best)
  while (true) {
    const next = neighbours(best, canScale)
      .map((fit) => ({ fit, overlap: score(fit) }))
      .reduce((a, b) => (b.overlap > a.overlap ? b : a))
    if (next.overlap <= bestScore) return best
    best = next.fit
    bestScore = next.overlap
  }
}

/** The places one step from `fit`, within reach. */
function neighbours({ dx, dy, scale }: Fit, canScale: boolean): Fit[] {
  const steps = [-1, 0, 1]
  return steps
    .flatMap((x) => steps.map((y) => ({ dx: dx + x, dy: dy + y, scale })))
    .concat(
      canScale
        ? [
            { dx, dy, scale: scale - 1 },
            { dx, dy, scale: scale + 1 },
          ]
        : [],
    )
    .filter(
      (fit) =>
        (fit.dx !== dx || fit.dy !== dy || fit.scale !== scale) &&
        Math.abs(fit.dx) <= REACH &&
        Math.abs(fit.dy) <= REACH &&
        Math.abs(fit.scale) <= SCALE_STEPS,
    )
}
