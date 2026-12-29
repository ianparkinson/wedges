/**
 * Serves the cuneiform characters that each of the app's fonts draws, read
 * from the fonts in data/fonts/, as the module "virtual:font-chars". The app
 * draws the signs that the chosen font lacks in Noto.
 */
import { fileURLToPath } from "node:url"

import type { Plugin } from "vite"

import { APP_FONTS } from "../fonts.ts"
import { virtualModule } from "../virtualModule.ts"
import { fontChars } from "./fontChars.ts"

const FILES = APP_FONTS.map(
  (path) => new URL(`../../data/fonts/${path}`, import.meta.url),
)

/** The Vite plugin that serves the fonts' characters as "virtual:font-chars". */
export function fontCharsPlugin(): Plugin {
  return virtualModule({
    name: "wedges-font-chars",
    id: "virtual:font-chars",
    watch: FILES,
    exports: () => {
      const fonts = FILES.map((file) => fontChars(fileURLToPath(file)))
      const chars = fonts.map(({ family, chars }) => [family, chars])
      return { fontChars: Object.fromEntries(chars) }
    },
  })
}
