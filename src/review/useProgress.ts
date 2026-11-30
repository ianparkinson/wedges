import { useMemo, useState } from "react"

import type { Progress } from "./BatchProgress"
import type { ReviewSign } from "./reviewSigns"
import type { ReviewedMarks } from "./useReviewed"

/**
 * The batch `batch` grows to hold the keys now `shown`: the same array when
 * it holds them all, or else a new one with the others added at the end.
 */
export function extendBatch(
  batch: readonly string[],
  shown: readonly string[],
): readonly string[] {
  const held = new Set(batch)
  const added = shown.filter((key) => !held.has(key))
  return added.length === 0 ? batch : [...batch, ...added]
}

/**
 * The keys of the signs in the batch being worked through: those shown since
 * the `view`, such as the filters, last changed. A sign stays in the batch
 * after it stops being shown, as it does when it's marked reviewed while
 * only unreviewed signs are shown, so that the batch keeps count of the work
 * done.
 */
function useBatch(shown: readonly string[], view: string): readonly string[] {
  const [batch, setBatch] = useState({ view, keys: shown })
  const keys = batch.view === view ? extendBatch(batch.keys, shown) : shown
  if (batch.view !== view || keys !== batch.keys) setBatch({ view, keys })
  return keys
}

/**
 * How far through the signs `shown` the review has got, with the sign at
 * `selectedIndex` among them selected. The batch is every sign shown since
 * the `view` last changed, found among all the `signs`.
 */
export function useProgress(
  signs: readonly ReviewSign[],
  shown: readonly ReviewSign[],
  view: string,
  selectedIndex: number,
  reviewed: ReviewedMarks,
): Progress {
  const shownKeys = useMemo(() => shown.map((sign) => sign.key), [shown])
  const batch = useBatch(shownKeys, view)
  const reviewedCount = useMemo(() => {
    const inBatch = new Set(batch)
    return signs.filter(
      ({ key, text, shapes }) =>
        inBatch.has(key) && shapes && reviewed.isReviewed(text, shapes),
    ).length
  }, [signs, batch, reviewed])
  return {
    position: selectedIndex + 1,
    shown: shown.length,
    reviewed: reviewedCount,
    batch: batch.length,
  }
}
