import type { Box } from "@/lib/geometry"

import styles from "./InkPatches.module.css"

/** Props for {@link InkPatches}. */
export interface InkPatchesProps {
  /** The boxes around the patches, in skeleton units. */
  boxes: readonly Box[]
}

/**
 * Dashed boxes around patches of ink that no shape covers, drawn inside a
 * picture's SVG, in skeleton units.
 */
export function InkPatches({ boxes }: InkPatchesProps) {
  return boxes.map((box, i) => (
    <rect
      key={i}
      className={styles.patch}
      x={box.left}
      y={box.top}
      width={box.right - box.left}
      height={box.bottom - box.top}
    />
  ))
}
