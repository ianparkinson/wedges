import { Button } from "@/ui/Button/Button"
import { ChevronIcon } from "@/ui/ChevronIcon/ChevronIcon"

import { IGI } from "./samples"
import { SignSample } from "./SignSample"
import styles from "./TypefaceButton.module.css"
import type { Typeface } from "./typefaces"

/** Props for {@link TypefaceButton}. */
export interface TypefaceButtonProps {
  /** The typeface that signs are shown in now. */
  chosen: Typeface
  onPress: () => void
}

/**
 * Opens the Typeface sheet. A square button, it shows IGI in the chosen
 * typeface, so it says both what it changes and what is chosen now, and a
 * small arrow in its corner, since it opens a choice. IGI is a picture, so
 * it changes as soon as a typeface is picked, before its font has loaded.
 */
export function TypefaceButton({ chosen, onPress }: TypefaceButtonProps) {
  return (
    <Button onPress={onPress} isSquare>
      <span className={styles.sign}>
        <SignSample sign={IGI} typeface={chosen} />
      </span>
      <span className={styles.arrow}>
        <ChevronIcon />
      </span>
      <span className={styles.hidden}>Typeface: {chosen.name}</span>
    </Button>
  )
}
