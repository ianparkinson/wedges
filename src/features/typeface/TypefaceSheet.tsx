import type { CSSProperties } from "react"

import { Radio, RadioGroup } from "@/ui/RadioGroup/RadioGroup"
import { Sheet } from "@/ui/Sheet/Sheet"

import { typefaceProperties, typefaces, type Typeface } from "./typefaces"
import styles from "./TypefaceSheet.module.css"

/** A, KA, LUGAL and ŠE: common signs that show off a typeface's style. */
const SAMPLES = ["𒀀", "𒅗", "𒈗", "𒊺"]

/** Props for {@link TypefaceSheet}. */
export interface TypefaceSheetProps {
  isOpen: boolean
  onClose: () => void
  /** The typeface that signs are shown in now. */
  chosen: Typeface
  /** Called when someone picks a typeface. */
  onChoose: (typeface: Typeface) => void
}

/**
 * The typefaces to show signs in, each with its name and some signs drawn in
 * it, to choose one from.
 */
export function TypefaceSheet({
  isOpen,
  onClose,
  chosen,
  onChoose,
}: TypefaceSheetProps) {
  return (
    <Sheet isOpen={isOpen} onClose={onClose} title="Typeface">
      <RadioGroup
        label="Show signs in"
        description="Your choice is saved in this browser."
        value={chosen.id}
        onChange={(id) => onChoose(typefaces.find((t) => t.id === id)!)}
      >
        {typefaces.map((typeface) => (
          <Radio key={typeface.id} value={typeface.id}>
            <span className={styles.name}>{typeface.name}</span>
            <span
              className={styles.samples}
              style={typefaceProperties(typeface) as CSSProperties}
              aria-hidden="true"
            >
              {SAMPLES.map((sign) => (
                <span key={sign} className={styles.sample}>
                  {sign}
                </span>
              ))}
            </span>
          </Radio>
        ))}
      </RadioGroup>
    </Sheet>
  )
}
