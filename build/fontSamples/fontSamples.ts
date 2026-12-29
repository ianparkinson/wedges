import { readFileSync } from "node:fs"

import opentype from "opentype.js"

/** A sign's outline in a font, in thousandths of an em. */
export interface SignOutline {
  /**
   * The outline as SVG path data, with the baseline at y = 0 and y pointing
   * down, as in SVG.
   */
  readonly d: string
  /** How wide the sign is, as the font sets it. */
  readonly advance: number
}

/** Units per em of the outlines. */
const UNITS = 1000

/** The font's family name, and the outlines of these signs in it. */
export function fontSamples(
  path: string,
  signs: readonly string[],
): { family: string; outlines: Record<string, SignOutline> } {
  const bytes = readFileSync(path)
  const font = opentype.parse(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
  )
  const outlines = signs.map((sign) => {
    const glyph = font.charToGlyph(sign)
    const outline: SignOutline = {
      d: glyph.getPath(0, 0, UNITS).toPathData(0),
      advance: Math.round(
        ((glyph.advanceWidth ?? 0) * UNITS) / font.unitsPerEm,
      ),
    }
    return [sign, outline] as const
  })
  return {
    family: font.getEnglishName("fontFamily"),
    outlines: Object.fromEntries(outlines),
  }
}
