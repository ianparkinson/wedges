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
  // Loose until the redraw check can draw this font's headed wedges.
  cuneiformComposite: { overlap: 0.4, shapeOutside: 0.6, partOverlap: 0.3 },
  noto: { overlap: 0.75, shapeOutside: 0.3, partOverlap: 0.65 },
}
