/**
 * The font behind each skeleton file, and how it draws its strokes.
 */
import type { StrokeStyle } from "./impression"

/** The font a skeleton file describes. */
export interface SkeletonFont {
  /** The font file, in `data/fonts/`. */
  readonly path: string
  readonly style: StrokeStyle
}

/** Noto Sans Cuneiform, measured from its glyphs. */
const NOTO: SkeletonFont = {
  path: "noto/NotoSansCuneiform-Regular.ttf",
  style: { tailEnd: 2.6, taper: 2, legWidth: 0.16, lineWidth: 2.1 },
}

/**
 * Cuneiform Composite, from Oracc. A stand-in style until the redraw check
 * can draw headed wedges: the font draws a wedge as an outlined head on a
 * thin line, and a Winkelhaken as an outlined triangle, so the tapered style
 * only roughly fits.
 */
const CUNEIFORM_COMPOSITE: SkeletonFont = {
  path: "oracc/cuneiformComposite/CuneiformComposite.ttf",
  style: { tailEnd: 4.2, taper: 6, legWidth: 0.05 },
}

/** The font for each skeleton file in `data/skeletons/`, by the file's name. */
export const skeletonFonts: Readonly<Record<string, SkeletonFont>> = {
  cuneiformComposite: CUNEIFORM_COMPOSITE,
  noto: NOTO,
}
