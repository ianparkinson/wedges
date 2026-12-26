/**
 * Serves the cuneiform characters that each of the app's fonts draws, read
 * from the fonts in data/fonts/, as the module "virtual:font-chars". The app
 * draws the signs that the chosen font lacks in Noto.
 */
import { fileURLToPath } from "node:url"

import type { Plugin } from "vite"

import { APP_FONTS } from "../fonts.ts"
import { fontChars } from "./fontChars.ts"

const ID = "virtual:font-chars"

// The \0 prefix tells other plugins the module isn't a file.
const RESOLVED_ID = "\0" + ID

const PATHS = APP_FONTS.map((path) =>
  fileURLToPath(new URL(`../../data/fonts/${path}`, import.meta.url)),
)

/** The Vite plugin that serves the fonts' characters as "virtual:font-chars". */
export function fontCharsPlugin(): Plugin {
  return {
    name: "wedges-font-chars",
    resolveId(id) {
      return id === ID ? RESOLVED_ID : undefined
    },
    load(id) {
      if (id !== RESOLVED_ID) return undefined
      for (const path of PATHS) this.addWatchFile(path)
      const chars = Object.fromEntries(
        PATHS.map((path) => {
          const font = fontChars(path)
          return [font.family, font.chars]
        }),
      )
      return `export const fontChars = ${JSON.stringify(chars)}`
    },
  }
}
