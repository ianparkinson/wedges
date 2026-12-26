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
]

/** The typeface that the app shows until someone chooses another. */
export const defaultTypeface: Typeface = typefaces[0]!
