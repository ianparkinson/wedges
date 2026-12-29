import notoTtf from "/data/fonts/noto/NotoSansCuneiform-Regular.ttf?url"
import compositeTtf from "/data/fonts/oracc/cuneiformComposite/CuneiformComposite.ttf?url"

import type { SkeletonFile } from "@/core/types"

/** A typeface that the app can show signs in and match drawings against. */
export interface Typeface {
  /** The name of its skeleton file in `data/skeletons/`, without `.json`. */
  readonly id: string
  /** The font's family name, as the app shows it and fonts.css names it. */
  readonly name: string
  /**
   * How high the middle of the font's line is above its baseline, in em: the
   * middle of its ascent and descent, where a line box centers its text.
   */
  readonly lineMiddle: number
  /**
   * How high the middle of a typical sign is above the baseline, in em. Signs
   * sit below the middle of the line, so they're lifted to center them.
   */
  readonly signMiddle: number
  /** A sentence or two about the font: its style, makers and coverage. */
  readonly description: string
  /** Where the font comes from, and what to call that place in a link. */
  readonly source: { readonly url: string; readonly name: string }
  /** Who made the font, as the About sheet credits them. */
  readonly makers: string
  /** The font's license. */
  readonly license: { readonly url: string; readonly name: string }
  /** The font's TTF, as vendored in data/fonts/, to download. */
  readonly ttf: { readonly url: string; readonly fileName: string }
  /** Loads the skeletons traced over the font, in a chunk of their own. */
  readonly loadSkeletons: () => Promise<SkeletonFile>
}

/** The SIL Open Font License. */
const OFL = {
  url: "https://openfontlicense.org/",
  name: "SIL Open Font License",
}

/** The typefaces that the app offers. */
export const typefaces: readonly Typeface[] = [
  {
    id: "noto",
    name: "Noto Sans Cuneiform",
    lineMiddle: 0.453,
    signMiddle: 0.312,
    description:
      "All 1,234 cuneiform signs from Unicode 8.0 (2015), including Early Dynastic signs. Mostly Ur III forms, drawn with solid modern wedges. By Monotype, for Google.",
    source: {
      url: "https://github.com/notofonts/cuneiform",
      name: "notofonts on GitHub",
    },
    makers: "Monotype for Google",
    license: OFL,
    ttf: { url: notoTtf, fileName: "NotoSansCuneiform-Regular.ttf" },
    loadSkeletons: async () =>
      (await import("../../../data/skeletons/noto.json"))
        .default as SkeletonFile,
  },
  {
    id: "cuneiformComposite",
    name: "CuneiformComposite",
    lineMiddle: 0.518,
    signMiddle: 0.399,
    description:
      "All 982 cuneiform signs from Unicode 5.0 (2006), mostly in Ur III forms. By Steve Tinney and Michael Everson, published by Oracc.",
    source: {
      url: "https://oracc.museum.upenn.edu/doc/help/visitingoracc/fonts/index.html",
      name: "Oracc",
    },
    makers: "Steve Tinney and Michael Everson",
    license: OFL,
    ttf: { url: compositeTtf, fileName: "CuneiformComposite.ttf" },
    loadSkeletons: async () =>
      (await import("../../../data/skeletons/cuneiformComposite.json"))
        .default as SkeletonFile,
  },
]

/** The typeface that the app shows until someone chooses another. */
export const defaultTypeface: Typeface = typefaces[0]!

/**
 * The typeface that draws the signs the chosen one lacks. Noto has every sign
 * the app knows.
 */
export const fallbackTypeface: Typeface = typefaces[0]!

const STORAGE_KEY = "wedges:typeface"

/** The typeface with this id, if the app offers one. */
export const byId = (id: string | null): Typeface | undefined =>
  typefaces.find((typeface) => typeface.id === id)

/**
 * The typeface to show signs in: the one saved in this browser, or the
 * default. In development, the URL can name another by its skeletons, as in
 * `?skeletons=cuneiformComposite`.
 */
export function chosenTypeface(): Typeface {
  const named = byId(new URLSearchParams(location.search).get("skeletons"))
  return (
    (import.meta.env.DEV && named) ||
    byId(localStorage.getItem(STORAGE_KEY)) ||
    defaultTypeface
  )
}

/** Saves the typeface someone chose, in this browser. */
export function saveTypeface(typeface: Typeface) {
  localStorage.setItem(STORAGE_KEY, typeface.id)
}

/**
 * The CSS font stack for a typeface: its font, then the fallback's for the
 * signs it lacks.
 */
export function fontStack(typeface: Typeface): string {
  const fonts = new Set([typeface.name, fallbackTypeface.name])
  return [...fonts].map((name) => `"${name}"`).join(", ") + ", sans-serif"
}

/**
 * The custom properties that show signs in a typeface: its font stack, and
 * how far to lift its signs and the fallback's to the middle of its line.
 * See tokens.css.
 */
export function typefaceProperties(typeface: Typeface): Record<string, string> {
  const lift = (signs: Typeface) =>
    `${(typeface.lineMiddle - signs.signMiddle).toFixed(3)}em`
  return {
    "--font-cuneiform": fontStack(typeface),
    "--sign-lift": lift(typeface),
    "--fallback-sign-lift": lift(fallbackTypeface),
  }
}

/**
 * Loads a typeface's font, so that signs shown in it next appear at once,
 * not first in another font.
 */
export async function loadFont(typeface: Typeface): Promise<void> {
  // The text names a sign, so the browser picks the face whose
  // unicode-range covers signs.
  await document.fonts.load(`1em "${typeface.name}"`, "\u{12000}")
}

/** Shows signs inside `root` in a typeface, by setting its custom properties. */
export function showTypeface(typeface: Typeface, root: HTMLElement) {
  for (const [name, value] of Object.entries(typefaceProperties(typeface))) {
    root.style.setProperty(name, value)
  }
}
