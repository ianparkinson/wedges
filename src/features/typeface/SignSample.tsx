import { fontSamples } from "virtual:font-samples"

import type { Typeface } from "./typefaces"

/** Props for {@link SignSample}. */
export interface SignSampleProps {
  /** One of the signs in samples.ts. */
  sign: string
  typeface: Typeface
}

/**
 * A sample sign as a typeface draws it, as a picture made from the font at
 * build time, so it shows at once, without loading the font. It's 1em high,
 * centered on the typeface's signs, and as wide as the font sets the sign.
 * It's only decoration, so screen readers skip it.
 */
export function SignSample({ sign, typeface }: SignSampleProps) {
  const outline = fontSamples[typeface.name]?.[sign]
  if (!outline) return null
  // In thousandths of an em, y down from the baseline: the em around the
  // middle of the typeface's signs.
  const top = -Math.round(typeface.signMiddle * 1000) - 500
  return (
    <svg
      viewBox={`0 ${top} ${outline.advance} 1000`}
      width={`${outline.advance / 1000}em`}
      height="1em"
      fill="currentColor"
      overflow="visible"
      aria-hidden="true"
    >
      <path d={outline.d} />
    </svg>
  )
}
