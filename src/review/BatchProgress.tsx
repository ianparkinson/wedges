import styles from "./BatchProgress.module.css"

/** How far through the signs shown the review has got. */
export interface Progress {
  /** The sign's place among those shown, from 1. */
  readonly position: number
  readonly shown: number
  /** How many of the batch are reviewed, as they are now. */
  readonly reviewed: number
  /** The signs shown since the filters last changed, shown now or not. */
  readonly batch: number
}

/** Props for {@link BatchProgress}. */
export interface BatchProgressProps {
  progress: Progress
}

/**
 * Which of the signs shown this is, and how many of the batch are reviewed,
 * in words and as a bar.
 */
export function BatchProgress({
  progress: { position, shown, reviewed, batch },
}: BatchProgressProps) {
  return (
    <div className={styles.progress}>
      <p className={styles.words}>
        Sign {position} of {shown} shown. {reviewed} of {batch} reviewed.
      </p>
      <progress
        className={styles.bar}
        value={reviewed}
        max={Math.max(batch, 1)}
        aria-label="Reviewed"
      />
    </div>
  )
}
