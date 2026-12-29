/**
 * The signs that show what each typeface looks like. They're drawn as
 * pictures, which build/fontSamples/ makes from the fonts at build time, so
 * that showing them never waits for a font to load.
 */

/** A, KA, LUGAL and ŠE: common signs that show off a typeface's style. */
export const SAMPLES = ["𒀀", "𒅗", "𒈗", "𒊺"]

/** IGI, "eye" or "face": a common sign with wedges and a Winkelhaken. */
export const IGI = "𒅆"

/** Every sign drawn as a sample. */
export const SAMPLE_SIGNS = [...SAMPLES, IGI]
