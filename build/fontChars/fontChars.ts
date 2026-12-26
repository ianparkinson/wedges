import { readFileSync } from "node:fs"

import opentype from "opentype.js"

import { FIRST_CUNEIFORM, LAST_CUNEIFORM } from "../../src/core/cuneiform.ts"

const CUNEIFORM = Array.from(
  { length: LAST_CUNEIFORM - FIRST_CUNEIFORM + 1 },
  (_, i) => FIRST_CUNEIFORM + i,
)

/**
 * The font's family name, and the cuneiform characters it draws, in code
 * point order, from its character map.
 */
export function fontChars(path: string): { family: string; chars: string } {
  const bytes = readFileSync(path)
  const font = opentype.parse(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
  )
  const chars = CUNEIFORM.map((code) => String.fromCodePoint(code)).filter(
    (char) => font.charToGlyphIndex(char) !== 0,
  )
  return { family: font.getEnglishName("fontFamily"), chars: chars.join("") }
}
