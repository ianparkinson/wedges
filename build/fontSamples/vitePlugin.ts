/**
 * Serves the outlines of the sample signs in each of the app's fonts, read
 * from the fonts in data/fonts/, as the module "virtual:font-samples". The
 * app draws them as pictures, so that it can show what a typeface looks like
 * without loading its font.
 */
import { fileURLToPath } from "node:url"

import type { Plugin } from "vite"

import { SAMPLE_SIGNS } from "../../src/features/typeface/samples.ts"
import { APP_FONTS } from "../fonts.ts"
import { virtualModule } from "../virtualModule.ts"
import { fontSamples } from "./fontSamples.ts"

const FILES = APP_FONTS.map(
  (path) => new URL(`../../data/fonts/${path}`, import.meta.url),
)

/**
 * The Vite plugin that serves the sample signs' outlines as
 * "virtual:font-samples".
 */
export function fontSamplesPlugin(): Plugin {
  return virtualModule({
    name: "wedges-font-samples",
    id: "virtual:font-samples",
    watch: FILES,
    exports: () => {
      const fonts = FILES.map((file) =>
        fontSamples(fileURLToPath(file), SAMPLE_SIGNS),
      )
      const outlines = fonts.map(({ family, outlines }) => [family, outlines])
      return { fontSamples: Object.fromEntries(outlines) }
    },
  })
}
