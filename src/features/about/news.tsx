import type { ReactNode } from "react"

/** An entry in What's new. */
export interface NewsEntry {
  /** The day it was released, as YYYY-MM-DD. */
  date: string
  /** What changed, as one or more paragraphs. */
  content: ReactNode
}

/**
 * Major changes to Wedges, newest first, written for the people who use it.
 * Small tweaks and internal tooling stay out.
 */
export const NEWS: readonly NewsEntry[] = [
  {
    date: "2026-12-29",
    content: (
      <>
        <p>
          Added support for the CuneiformComposite font by Steve Tinney and
          Michael Everson, covering all the cuneiform of Unicode 5.0.
        </p>
        <p>
          Switch between Noto Sans Cuneiform and CuneiformComposite using a
          button in the header. When CuneiformComposite is selected, drawings
          are matched only against the signs present in that font.
        </p>
        <p>
          As with Noto Sans Cuneiform, U+122B9 CUNEIFORM SIGN SHAR2 is rendered
          as a circle and so can&apos;t be drawn. Signs with curves can be drawn
          by leaving out the curved part.
        </p>
      </>
    ),
  },
  {
    date: "2026-12-02",
    content: (
      <>
        <p>
          Full support for the Noto Sans Cuneiform font. That covers all of
          Unicode&apos;s Cuneiform, Cuneiform Numbers and Punctuation, and Early
          Dynastic Cuneiform blocks.
        </p>
        <p>
          The only sign that can&apos;t be drawn is U+122B9 CUNEIFORM SIGN
          SHAR2, which Noto draws as a circle. To draw another sign with curves,
          leave out the curved part.
        </p>
      </>
    ),
  },
  {
    date: "2026-11-18",
    content: (
      <p>
        A sign&apos;s info shows its common values in Sumerian and Akkadian,
        counted from Oracc&apos;s glossaries.
      </p>
    ),
  },
  {
    date: "2026-11-11",
    content: (
      <p>
        First release. Draw signs and pick from the top three candidates, build
        up a sequence and copy it, and look up signs by name or value, with
        their entry in the Oracc Sign List. Combine signs into compounds, split
        them, and swap signs for their variants.
      </p>
    ),
  },
]
