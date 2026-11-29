/**
 * Filtering and sorting the review page's signs.
 */
import { maxOf } from "@/lib/numbers"

import { isChanged } from "./compare"
import type { RedrawLimits } from "./redraw/limits"
import type { ReviewSign } from "./reviewSigns"
import type { ReviewedMarks } from "./useReviewed"

/** The statuses the page can filter by. */
export const STATUSES = [
  "all",
  "traced",
  "untraced",
  "unreviewed",
  "reviewed",
  "failing",
  "flagged",
  "changed",
] as const

/** A status the page can filter by. */
export type Status = (typeof STATUSES)[number]

/** The orders the page can sort by. */
export const SORTS = ["file", "overlap", "shape outside"] as const

/** An order the page can sort by. */
export type Sort = (typeof SORTS)[number]

/**
 * Whether a sign has one of the {@link STATUSES}: "changed" means changed
 * from the version compared with.
 */
export function hasStatus(
  sign: ReviewSign,
  status: Status,
  reviewed: ReviewedMarks,
  limits: RedrawLimits | undefined,
): boolean {
  switch (status) {
    case "traced":
      return sign.shapes !== undefined
    case "untraced":
      return sign.shapes === undefined
    case "reviewed":
      return (
        sign.shapes !== undefined && reviewed.isReviewed(sign.text, sign.shapes)
      )
    case "unreviewed":
      return (
        sign.shapes !== undefined &&
        !reviewed.isReviewed(sign.text, sign.shapes)
      )
    case "failing":
      return isFailing(sign, limits)
    case "flagged":
      return signFlags(sign, limits).length > 0
    case "changed":
      return isChanged(sign)
    case "all":
      return true
  }
}

/**
 * Whether a sign falls outside the limits the data test holds it to. A partial
 * skeleton is held only to the shape limit.
 */
export function isFailing(
  sign: ReviewSign,
  limits: RedrawLimits | undefined,
): boolean {
  const score = sign.score
  if (!limits || !score) return false
  return (
    (!sign.partial && score.overlap < limits.overlap) ||
    score.shapesOutside.some((outside) => outside > limits.shapeOutside)
  )
}

/**
 * What the review page asks a reviewer to check in a sign, beyond the data
 * test's limits, as sentences: ink that no shape comes near, such as a
 * stroke left out, except in a partial skeleton; a part that overlaps the ink around it poorly, so is
 * likely out of place; and a group with fewer shapes than its source.
 * Noto's glyphs sometimes do leave strokes out of a part, so none of these
 * fails the data test.
 */
export function signFlags(
  sign: ReviewSign,
  limits: RedrawLimits | undefined,
): string[] {
  const flags: string[] = []
  // A partial skeleton leaves out strokes on purpose.
  const unclaimed = (!sign.partial && sign.score?.unclaimed) || []
  if (unclaimed.length > 0) {
    const largest = Math.round(unclaimed[0]!.area)
    flags.push(
      unclaimed.length === 1
        ? `A patch of ink, ${largest} square units, that no shape covers.`
        : `${unclaimed.length} patches of ink that no shape covers, the largest ${largest} square units.`,
    )
  }
  for (const [i, part] of (sign.parts ?? []).entries()) {
    const overlap = sign.score?.partsOverlap[i]
    if (limits && overlap !== undefined && overlap < limits.partOverlap) {
      flags.push(
        `Part ${part.label} overlaps the ink around it only ${overlap.toFixed(2)}.`,
      )
    }
    if (
      part.sourceShapes !== undefined &&
      part.shapes.length < part.sourceShapes
    ) {
      flags.push(
        `Part ${part.label} has ${part.shapes.length} of its source's ${part.sourceShapes} shapes.`,
      )
    }
  }
  return flags
}

/** Signs in file order, or the worst first by overlap or by their worst shape. */
export function sortSigns(
  signs: readonly ReviewSign[],
  sort: Sort,
): ReviewSign[] {
  switch (sort) {
    case "overlap":
      return signs.toSorted(
        (a, b) => (a.score?.overlap ?? 2) - (b.score?.overlap ?? 2),
      )
    case "shape outside":
      return signs.toSorted((a, b) => worstShape(b) - worstShape(a))
    case "file":
      return [...signs]
  }
}

function worstShape(sign: ReviewSign): number {
  return Math.max(-1, maxOf(sign.score?.shapesOutside ?? []))
}
