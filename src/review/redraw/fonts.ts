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
 * CuneiformComposite, from Oracc, which outlines its heads and Winkelhaken.
 * Its shape is fitted to hand-traced skeletons of A, AB₂, ALAN, KUR and MU,
 * and its line widths to about 350 traced signs.
 */
const CUNEIFORM_COMPOSITE: SkeletonFont = {
  path: "oracc/cuneiformComposite/CuneiformComposite.ttf",
  style: {
    kind: "outlined",
    lineWidth: { base: 2.7, growth: 0.075 },
    winkelhakenLineWidth: { base: 2.4, growth: 0.05 },
    headAspect: 0.7,
    headBackBow: 0.22,
    headSideBow: 0.09,
    winkelhakenPoint: 0.34,
    winkelhakenBackBow: 0.33,
    winkelhakenSideBow: 0.14,
  },
}

/** The font for each skeleton file in `data/skeletons/`, by the file's name. */
export const skeletonFonts: Readonly<Record<string, SkeletonFont>> = {
  cuneiformComposite: CUNEIFORM_COMPOSITE,
  noto: NOTO,
}
