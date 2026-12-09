/**
 * Prints each cuneiform character's code point and Unicode name, one to a
 * line, for scripts/updateUnicode.sh to compare before and after an update.
 */
import { cuneiformNames } from "../build/unicode/unicodeNames.ts"
import { codePoints } from "../src/core/cuneiform.ts"

for (const [char, name] of Object.entries(cuneiformNames())) {
  console.log(`${codePoints(char)} ${name}`)
}
