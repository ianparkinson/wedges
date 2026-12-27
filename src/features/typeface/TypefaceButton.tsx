import { Button } from "@/ui/Button/Button"
import { ChevronIcon } from "@/ui/ChevronIcon/ChevronIcon"

import styles from "./TypefaceButton.module.css"
import { typefaceProperties, type Typeface } from "./typefaces"

/** IGI, "eye" or "face": a common sign with wedges and a Winkelhaken. */
const IGI = "𒅆"

/** Props for {@link TypefaceButton}. */
export interface TypefaceButtonProps {
  /** The typeface that signs are shown in now. */
  chosen: Typeface
  onPress: () => void
}

/**
 * Opens the Typeface sheet. A square button, it shows IGI in the chosen
 * typeface, so it says both what it changes and what is chosen now, and a
 * small arrow in its corner, since it opens a choice.
 */
export function TypefaceButton({ chosen, onPress }: TypefaceButtonProps) {
  return (
    <Button onPress={onPress} isSquare>
      <span
        className={styles.sign}
        style={typefaceProperties(chosen)}
        aria-hidden="true"
      >
        {IGI}
      </span>
      <span className={styles.arrow}>
        <ChevronIcon />
      </span>
      <span className={styles.hidden}>Typeface: {chosen.name}</span>
    </Button>
  )
}
