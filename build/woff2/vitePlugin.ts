/**
 * Converts the app's fonts from TTF to WOFF2, about a third smaller, so the
 * app can load the smaller file. Only the original TTFs are in the repo: the
 * WOFF2 files are written to node_modules/.cache/woff2/, at the same paths as
 * the TTFs in data/fonts/, and fonts.css and index.html name them there. See
 * docs/architecture.md.
 */
import { fileURLToPath } from "node:url"

import type { Plugin } from "vite"

import { woff2Fonts, writeWoff2Fonts } from "./woff2Fonts.ts"

const TTF_FOLDER = fileURLToPath(new URL("../../data/fonts/", import.meta.url))
const WOFF2_FOLDER = fileURLToPath(
  new URL("../../node_modules/.cache/woff2/", import.meta.url),
)

/**
 * The fonts to convert, by path in data/fonts/. Each one's license allows a
 * WOFF2 copy: the Open Font License does, under the font's own name, since the
 * font data is unchanged.
 */
const FONTS = woff2Fonts(TTF_FOLDER, WOFF2_FOLDER, [
  "noto/NotoSansCuneiform-Regular.ttf",
  "oracc/cuneiformComposite/CuneiformComposite.ttf",
])

/**
 * The Vite plugin that writes the WOFF2 fonts before the dev server or a
 * build starts.
 */
export function woff2Plugin(): Plugin {
  return {
    name: "wedges-woff2",
    async buildStart() {
      for (const { ttf } of FONTS) this.addWatchFile(ttf)
      await writeWoff2Fonts(FONTS)
    },
  }
}
