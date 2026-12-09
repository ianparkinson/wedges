/** The Unicode names of the cuneiform characters. See docs/sign-data.md. */
// The Vite config loads this file in plain Node, which knows no @/ alias.
import corrections from "@unicode/unicode/Names/Correction/index.mjs"
import names from "@unicode/unicode/Names/index.mjs"

import { isCuneiform } from "../../src/core/cuneiform.ts"

/**
 * Each cuneiform character's Unicode name, by character: the name in
 * UnicodeData.txt or, where Unicode has corrected it, the latest correction
 * in NameAliases.txt.
 */
export function cuneiformNames(): Record<string, string> {
  const result: Record<string, string> = {}
  for (const [code, name] of names) {
    const char = String.fromCodePoint(code)
    if (isCuneiform(char)) result[char] = corrections[code]?.at(-1) ?? name
  }
  return result
}
