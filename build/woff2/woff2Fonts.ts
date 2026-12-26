import {
  mkdirSync,
  readFileSync,
  renameSync,
  statSync,
  writeFileSync,
} from "node:fs"
import { dirname, join } from "node:path"

import { compress } from "wawoff2"

/** A font to convert: its TTF file, and where to write its WOFF2. */
export interface Woff2Font {
  readonly ttf: string
  readonly woff2: string
}

/** Whether a font's WOFF2 is missing or older than its TTF. */
function isStale({ ttf, woff2 }: Woff2Font): boolean {
  try {
    return statSync(woff2).mtimeMs < statSync(ttf).mtimeMs
  } catch {
    return true
  }
}

/**
 * The fonts at `paths` in `ttfFolder`, each with a WOFF2 at the same path in
 * `woff2Folder`.
 */
export function woff2Fonts(
  ttfFolder: string,
  woff2Folder: string,
  paths: readonly string[],
): Woff2Font[] {
  return paths.map((path) => ({
    ttf: join(ttfFolder, path),
    woff2: join(woff2Folder, path.replace(/\.ttf$/, ".woff2")),
  }))
}

/**
 * Writes the WOFF2 of each font that lacks an up-to-date one, and returns the
 * fonts it converted.
 */
export async function writeWoff2Fonts(
  fonts: readonly Woff2Font[],
): Promise<Woff2Font[]> {
  const stale = fonts.filter(isStale)
  for (const { ttf, woff2 } of stale) {
    // A copy, since under Vitest a Buffer from fs belongs to another realm,
    // which the compressor doesn't take for an array of bytes.
    const bytes = await compress(new Uint8Array(readFileSync(ttf)))
    // Two Vite processes, such as the dev server and a test run, may convert
    // the same font at once, so each writes its own file and renames it into
    // place, which replaces any other's whole.
    mkdirSync(dirname(woff2), { recursive: true })
    const temporary = `${woff2}.${process.pid}`
    writeFileSync(temporary, bytes)
    renameSync(temporary, woff2)
  }
  return stale
}
