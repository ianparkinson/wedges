/**
 * The font behind each skeleton file, and how it draws its strokes.
 */
import type { StrokeStyle } from "./impression"

/** The font a skeleton file describes. */
export interface SkeletonFont {
  /** The font file, in `data/fonts/`. */
  readonly path: string
  readonly style: StrokeStyle
  /** The style of each sign that the font doesn't draw in `style`. */
  readonly signStyles?: Readonly<Record<string, StrokeStyle>>
}

/** How `font` draws the sign with the characters `text`. */
export function strokeStyle(font: SkeletonFont, text: string): StrokeStyle {
  return font.signStyles?.[text] ?? font.style
}

/** Noto Sans Cuneiform, measured from its glyphs. */
const NOTO: SkeletonFont = {
  path: "noto/NotoSansCuneiform-Regular.ttf",
  style: { tailEnd: 2.6, taper: 2, legWidth: 0.16, lineWidth: 2.1 },
}

/**
 * How CuneiformComposite, from Oracc, draws its strokes: it outlines its
 * heads and Winkelhaken. Its shape is fitted to hand-traced skeletons of A,
 * AB₂, ALAN, KUR and MU, and its line widths to about 350 traced signs.
 */
const COMPOSITE_STYLE: StrokeStyle = {
  kind: "outlined",
  lineWidth: { base: 2.7, growth: 0.075 },
  winkelhakenLineWidth: { base: 2.4, growth: 0.05 },
  headAspect: 0.7,
  headBackBow: 0.22,
  headSideBow: 0.09,
  winkelhakenPoint: 0.34,
  winkelhakenBackBow: 0.33,
  winkelhakenSideBow: 0.14,
}

/**
 * How CuneiformComposite draws some signs made of four small copies of
 * another, with lines about 55% as wide as in the rest of the font.
 */
const COMPOSITE_THIN_STYLE: StrokeStyle = {
  ...COMPOSITE_STYLE,
  lineWidth: { base: 1.5, growth: 0.04 },
  winkelhakenLineWidth: { base: 1.3, growth: 0.03 },
}

const CUNEIFORM_COMPOSITE: SkeletonFont = {
  path: "oracc/cuneiformComposite/CuneiformComposite.ttf",
  style: COMPOSITE_STYLE,
  signStyles: {
    "𒀱": COMPOSITE_THIN_STYLE, // |4×(AN.NAGA)|
    "𒂭": COMPOSITE_THIN_STYLE, // |4×(EZEN×KASKAL)|
    "𒅒": COMPOSITE_THIN_STYLE, // |4×IM|
    "𒇫": COMPOSITE_THIN_STYLE, // |4×LAGAB|
    "𒈔": COMPOSITE_THIN_STYLE, // |4×LU₂|
  },
}

/**
 * CuneiformNA, from Oracc, which outlines its heads and Winkelhaken with
 * straight lines. Its style is fitted to hand-traced skeletons of A, AMAR, AN,
 * HI, KUR, LI, ŠE and U.
 */
const CUNEIFORM_NA: SkeletonFont = {
  path: "oracc/cuneiformNA/CuneiformNA.ttf",
  style: {
    kind: "outlined",
    sharp: true,
    lineWidth: { base: 3.5, growth: 0 },
    winkelhakenLineWidth: { base: 3, growth: 0 },
    headDepth: 26,
    headBackBow: 0,
    headSideBow: 0,
    winkelhakenPoint: 0.19,
    winkelhakenBackBow: 0.32,
    winkelhakenSideBow: 0,
  },
}

/** The font for each skeleton file in `data/skeletons/`, by the file's name. */
export const skeletonFonts: Readonly<Record<string, SkeletonFont>> = {
  cuneiformComposite: CUNEIFORM_COMPOSITE,
  cuneiformNA: CUNEIFORM_NA,
  noto: NOTO,
}
