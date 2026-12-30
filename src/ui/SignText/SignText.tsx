import styles from "./SignText.module.css"

/** A run of signs drawn in one font. */
export interface SignRun {
  /** The run's characters, as one string. */
  text: string
  /** True if the fallback font draws the run's signs. */
  fallback: boolean
}

/**
 * Signs as runs of text, parted where the font that draws them changes. Each
 * run is one string, so that a font's ligatures can join its signs: WebKit
 * shapes neither across elements nor across text nodes.
 */
export function signRuns(
  signs: Iterable<string>,
  isFallback: (sign: string) => boolean,
): SignRun[] {
  const runs: SignRun[] = []
  for (const sign of signs) {
    const fallback = isFallback(sign)
    const last = runs.at(-1)
    if (last?.fallback === fallback) last.text += sign
    else runs.push({ text: sign, fallback })
  }
  return runs
}

/** Props for {@link SignText}. */
export interface SignTextProps {
  /** The cuneiform characters. */
  chars: string
  /** Whether the fallback font draws a character, as for one the chosen font lacks. */
  isFallback: (char: string) => boolean
  /** Whether to lift the signs to center them in the line, by their fonts' amounts. */
  lifted?: boolean
  className?: string
}

/**
 * Cuneiform characters laid out as text, as they would be wherever they're
 * pasted, so a font's ligatures join them. The characters the fallback font
 * draws are marked `data-fallback`, and so greyed.
 */
export function SignText({
  chars,
  isFallback,
  lifted = true,
  className,
}: SignTextProps) {
  const classes = [lifted && styles.lifted, className].filter(Boolean)
  return (
    <span className={classes.join(" ") || undefined}>
      {signRuns(chars, isFallback).map((run, i) =>
        run.fallback ? (
          <span key={i} data-fallback>
            {run.text}
          </span>
        ) : (
          run.text
        ),
      )}
    </span>
  )
}
