/**
 * Serves the Unicode names of the cuneiform characters, from the
 * @unicode/unicode package, as the module "virtual:unicode".
 */
import type { Plugin } from "vite"

import { cuneiformNames } from "./unicodeNames.ts"

const ID = "virtual:unicode"

// The \0 prefix tells other plugins the module isn't a file.
const RESOLVED_ID = "\0" + ID

/** The Vite plugin that serves the Unicode names as "virtual:unicode". */
export function unicodePlugin(): Plugin {
  return {
    name: "wedges-unicode",
    resolveId(id) {
      return id === ID ? RESOLVED_ID : undefined
    },
    load(id) {
      if (id !== RESOLVED_ID) return undefined
      return `export const unicodeNames = ${JSON.stringify(cuneiformNames())}`
    },
  }
}
