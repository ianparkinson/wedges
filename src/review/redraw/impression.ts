/**
 * Skeleton shapes drawn the way a font draws its strokes, to lay over the
 * font's glyphs. Skeleton files don't record stroke widths, so each font's
 * {@link StrokeStyle} is kept in fonts.ts.
 */
import type { Shape } from "@/core/skeleton"
import type { Polygon } from "@/lib/geometry"

import { outlinedImpression, type OutlinedStyle } from "./outlined"
import { taperedImpression, type TaperedStyle } from "./tapered"

/** How a font draws its strokes: see {@link TaperedStyle} and {@link OutlinedStyle}. */
export type StrokeStyle = TaperedStyle | OutlinedStyle

/**
 * A shape as the font draws it, in the frame strokes are drawn in, where y
 * points down: rings to fill together by the nonzero rule, in which a hole
 * winds the other way from the ring around it.
 */
export type Impression = readonly Polygon[]

/** A shape as the font draws it. */
export function impression(
  shape: Shape,
  winkelhakenAngle: number,
  style: StrokeStyle,
): Impression {
  return style.kind === "outlined"
    ? outlinedImpression(shape, winkelhakenAngle, style)
    : [taperedImpression(shape, winkelhakenAngle, style)]
}
