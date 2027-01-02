/**
 * Synthetic drawings of whole signs: each skeleton stroke traced with noise,
 * in random order, and recognised as a user's strokes would be.
 */
import { classifyTrace, type Stroke } from "@/core/strokes"

import type { Random } from "./random"
import { synthesizeTrace } from "./traces"

/**
 * A drawing of `skeleton`, normalised strokes 1 across as `skeletonStrokes()`
 * gives them, at a random size and position on the pad. `noise` is a fraction
 * of the sign's size. Some wedges end with a flick unless `flicks` is false.
 */
export function synthesizeDrawing(
  skeleton: readonly Stroke[],
  noise: number,
  random: Random,
  { flicks = true }: { flicks?: boolean } = {},
): Stroke[] {
  const placement = {
    scale: random.between(200, 350),
    offset: { x: random.between(40, 80), y: random.between(40, 80) },
  }
  return random
    .shuffle(skeleton)
    .map((stroke) =>
      classifyTrace(
        synthesizeTrace(stroke, placement, noise, random, { flicks }),
      ),
    )
    .filter((stroke) => stroke !== null)
}
