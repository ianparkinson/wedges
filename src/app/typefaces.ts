import type { SkeletonFile } from "@/core/types"

/** A typeface that the app can show signs in and match drawings against. */
export interface Typeface {
  /** The name of its skeleton file in `data/skeletons/`, without `.json`. */
  readonly id: string
  /** The font's family name, as the app shows it and fonts.css names it. */
  readonly name: string
  /** Loads the skeletons traced over the font, in a chunk of their own. */
  readonly loadSkeletons: () => Promise<SkeletonFile>
}

/** The typefaces that the app offers. */
export const typefaces: readonly Typeface[] = [
  {
    id: "noto",
    name: "Noto Sans Cuneiform",
    loadSkeletons: async () =>
      (await import("../../data/skeletons/noto.json")).default as SkeletonFile,
  },
  {
    id: "cuneiformComposite",
    name: "CuneiformComposite",
    loadSkeletons: async () =>
      (await import("../../data/skeletons/cuneiformComposite.json"))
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

/**
 * The typeface to show signs in: the default or, in development, the one
 * whose skeletons the URL names, as in `?skeletons=cuneiformComposite`.
 */
export function chosenTypeface(): Typeface {
  const id = new URLSearchParams(location.search).get("skeletons")
  const named = typefaces.find((typeface) => typeface.id === id)
  return (import.meta.env.DEV && named) || defaultTypeface
}

/**
 * The CSS font stack for a typeface: its font, then the fallback's for the
 * signs it lacks.
 */
export function fontStack(typeface: Typeface): string {
  const fonts = new Set([typeface.name, fallbackTypeface.name])
  return [...fonts].map((name) => `"${name}"`).join(", ") + ", sans-serif"
}
