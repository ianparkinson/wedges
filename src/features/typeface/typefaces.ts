import type { SkeletonFile } from "@/core/types"

/** A typeface that the app can show signs in and match drawings against. */
export interface Typeface {
  /** The name of its skeleton file in `data/skeletons/`, without `.json`. */
  readonly id: string
  /** The font's family name, as the app shows it and fonts.css names it. */
  readonly name: string
  /**
   * How far to lift the font's signs, in em, to center them in the line. The
   * font's line box is centered on the middle of its ascent and descent, but
   * most signs sit lower than that.
   */
  readonly lift: number
  /** Loads the skeletons traced over the font, in a chunk of their own. */
  readonly loadSkeletons: () => Promise<SkeletonFile>
}

/** The typefaces that the app offers. */
export const typefaces: readonly Typeface[] = [
  {
    id: "noto",
    name: "Noto Sans Cuneiform",
    lift: 0.14,
    loadSkeletons: async () =>
      (await import("../../../data/skeletons/noto.json"))
        .default as SkeletonFile,
  },
  {
    id: "cuneiformComposite",
    name: "CuneiformComposite",
    lift: 0.12,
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

const byId = (id: string | null) =>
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
 * how far to lift its signs and the fallback's. See tokens.css.
 */
export function typefaceProperties(typeface: Typeface): Record<string, string> {
  return {
    "--font-cuneiform": fontStack(typeface),
    "--sign-lift": `${typeface.lift}em`,
    "--fallback-sign-lift": `${fallbackTypeface.lift}em`,
  }
}

/** Shows signs inside `root` in a typeface, by setting its custom properties. */
export function showTypeface(typeface: Typeface, root: HTMLElement) {
  for (const [name, value] of Object.entries(typefaceProperties(typeface))) {
    root.style.setProperty(name, value)
  }
}
