/**
 * The redraw check's limits, which the data test holds skeleton files to.
 */

/** How far a sign's redraw may stray from its glyph. */
export interface RedrawLimits {
  /** The lowest overlap allowed between the redrawn skeleton and its glyph. */
  readonly overlap: number
  /** The largest fraction of any one shape allowed to lie outside the ink. */
  readonly shapeOutside: number
  /**
   * The lowest overlap within the box around one of a sign's parts, below
   * which the review page flags the part as out of place. The data test
   * doesn't check it.
   */
  readonly partOverlap: number
}

/**
 * The limits for each skeleton file that has them, by the file's name. A
 * sign outside them most likely has a stroke missing, or one in the wrong
 * place.
 */
export const redrawLimits: Readonly<Record<string, RedrawLimits>> = {
  // Thin lines lose more overlap to a small misplacement than Noto's
  // wedges do, so good skeletons score about 0.75–0.85.
  cuneiformComposite: { overlap: 0.7, shapeOutside: 0.3, partOverlap: 0.6 },
  cuneiformNA: { overlap: 0.7, shapeOutside: 0.3, partOverlap: 0.6 },
  noto: { overlap: 0.75, shapeOutside: 0.3, partOverlap: 0.65 },
}
