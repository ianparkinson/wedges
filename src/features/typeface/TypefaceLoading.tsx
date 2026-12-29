import styles from "./TypefaceLoading.module.css"
import type { Typeface } from "./typefaces"

/** Props for {@link TypefaceLoading}. */
export interface TypefaceLoadingProps {
  /** The typeface that's loading. */
  typeface: Typeface
}

/**
 * A pane over the app while a picked typeface loads, saying so, so that the
 * signs still in the old typeface don't look like the new one. It shows only
 * after a moment, so a typeface that loads at once doesn't flash it.
 */
export function TypefaceLoading({ typeface }: TypefaceLoadingProps) {
  return (
    <div className={styles.pane}>
      <p className={styles.message} role="status">
        <span className={styles.spinner} aria-hidden="true" />
        Loading {typeface.name}…
      </p>
    </div>
  )
}
