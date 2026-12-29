/**
 * Ranks signs against a drawing. See docs/matching.md#5-ranking.
 */
import { cuneiformBlock } from "@/core/cuneiform"

import { match, type Match, type PreparedSample } from "./match"
import { defaultWeights, type MatchWeights } from "./pairCost"

/** How many candidates the app shows for a drawing. */
const CANDIDATE_COUNT = 3

/**
 * How much worse a sign outside the main Cuneiform block, such as a number
 * or an Early Dynastic sign, must score to lose to a main-block sign. Small,
 * so that it only settles near ties, as between 7(DIŠ) and IMIN. See
 * docs/matching.md#preferring-the-main-cuneiform-block.
 */
export const OTHER_BLOCK_OFFSET = 0.03

/** Anything with a sample to match against, usually a sign. */
export interface Rankable {
  readonly sample: PreparedSample
  /** The sign's character, if any, whose block sets its default offset. */
  readonly chars?: string
}

/**
 * One result of {@link rank}: a sign, and how well it matched. The score
 * includes the sign's offset, if any.
 */
export interface Ranked<S extends Rankable> extends Match {
  readonly sign: S
}

/** Options for {@link rank}. */
export interface RankOptions<S extends Rankable> {
  /**
   * How many results to return: by default, as many as the app shows. Fewer
   * means more signs can be skipped.
   */
  readonly limit?: number
  /** Only signs for which this returns true are ranked. */
  readonly filter?: (sign: S) => boolean
  /**
   * An amount added to a sign's score, so that it loses a near tie with
   * signs that have none. By default, signs outside the main Cuneiform block
   * have an offset; see {@link OTHER_BLOCK_OFFSET}.
   */
  readonly offset?: (sign: S) => number
  readonly weights?: MatchWeights
}

/**
 * The best `limit` signs for a drawing, prepared by `prepareDrawing()`, best
 * first. Signs whose score can't reach the top `limit` are skipped without
 * being matched. Ties keep the order of `signs`. Each sign's score includes
 * its `offset`.
 */
export function rank<S extends Rankable>(
  drawing: PreparedSample,
  signs: readonly S[],
  {
    limit = CANDIDATE_COUNT,
    filter,
    offset = blockOffset,
    weights = defaultWeights,
  }: RankOptions<S> = {},
): Ranked<S>[] {
  if (drawing.features.length === 0) return []
  const queue = signs
    .filter((sign) => filter?.(sign) ?? true)
    .map((sign) => ({
      sign,
      offset: offset(sign),
      bound: scoreLowerBound(drawing, sign.sample, weights),
    }))
    .sort((a, b) => a.bound + a.offset - (b.bound + b.offset))

  const results: Ranked<S>[] = []
  const topScores: number[] = []
  let cutoff = Infinity

  for (const { sign, offset, bound } of queue) {
    // The queue is in order of bound, so no later sign can make the top
    // `limit` either.
    if (bound + offset > cutoff) break
    const result = match(drawing, sign.sample, weights, cutoff - offset)
    if (result) {
      const score = result.score + offset
      results.push({ ...result, score, sign })

      // Once there are `limit` results, a sign must beat the worst of them.
      insertSorted(topScores, score)
      if (topScores.length > limit) topScores.pop()
      if (topScores.length === limit) cutoff = topScores[limit - 1]!
    }
  }

  return results.sort((a, b) => a.score - b.score).slice(0, limit)
}

/**
 * The default offset for a sign: {@link OTHER_BLOCK_OFFSET} for a character in
 * the Cuneiform Numbers and Punctuation or Early Dynastic blocks, otherwise
 * none.
 */
function blockOffset(sign: Rankable): number {
  const block =
    sign.chars === undefined ? undefined : cuneiformBlock(sign.chars)
  return block === "numbers" || block === "earlyDynastic"
    ? OTHER_BLOCK_OFFSET
    : 0
}

/**
 * The lowest score `sample` could get against `drawn`, from stroke counts
 * alone. The longer list has strokes left unpaired, as many as the difference
 * in counts, and each wedge left over after pairing wedges with wedges, and
 * Winkelhaken with Winkelhaken, is either unpaired or paired with the other
 * kind.
 */
function scoreLowerBound(
  drawn: PreparedSample,
  sample: PreparedSample,
  weights: MatchWeights,
): number {
  const drawnCount = drawn.features.length
  const sampleCount = sample.features.length
  const unpaired = Math.abs(drawnCount - sampleCount)
  const kindExcess =
    Math.abs(drawn.wedges - sample.wedges) +
    Math.abs(drawnCount - drawn.wedges - (sampleCount - sample.wedges))
  const mismatchedPairs = (kindExcess - unpaired) / 2
  const mismatchCost = Math.min(weights.kindMismatch, 2 * weights.unmatched)
  return (
    (weights.unmatched * unpaired + mismatchCost * mismatchedPairs) /
    Math.max(drawnCount, sampleCount)
  )
}

/** Inserts `value` into the ascending list `values`, after any equal values. */
function insertSorted(values: number[], value: number): void {
  const index = values.findIndex((v) => v > value)
  values.splice(index === -1 ? values.length : index, 0, value)
}
