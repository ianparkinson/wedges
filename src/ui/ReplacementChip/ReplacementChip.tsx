import { ArrowIcon } from "@/ui/ArrowIcon/ArrowIcon"
import { Chip } from "@/ui/Chip/Chip"

import styles from "./ReplacementChip.module.css"

/** Props for {@link ReplacementChip}. */
export interface ReplacementChipProps {
  onPress: () => void
  /** The cuneiform signs the chip replaces. */
  from: string
  /** The cuneiform signs it puts in their place. */
  to: string
  /** What the chip does, in words, since its signs don't say. */
  "aria-label": string
  /**
   * Whether the fallback font draws a sign, as for one the chosen font
   * lacks. Such a sign is greyed and lifted as that font needs.
   */
  isFallback?: (char: string) => boolean
}

/**
 * A chip that replaces some signs with others, showing the signs, an arrow,
 * and their replacement. It keeps its full width. A sign the fallback font
 * draws is greyed.
 */
export function ReplacementChip({
  onPress,
  from,
  to,
  "aria-label": ariaLabel,
  isFallback = () => false,
}: ReplacementChipProps) {
  const signs = (chars: string) => (
    <span className={styles.signs}>
      {[...chars].map((char, i) =>
        isFallback(char) ? (
          <span key={i} className={styles.fallbackSign} data-fallback>
            {char}
          </span>
        ) : (
          <span key={i} className={styles.sign}>
            {char}
          </span>
        ),
      )}
    </span>
  )
  return (
    <Chip onPress={onPress} keepWidth aria-label={ariaLabel}>
      {signs(from)}
      <ArrowIcon />
      {signs(to)}
    </Chip>
  )
}
