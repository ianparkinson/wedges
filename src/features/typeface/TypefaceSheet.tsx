import { Link } from "@/ui/Link/Link"
import { Radio, RadioGroup } from "@/ui/RadioGroup/RadioGroup"
import { Sheet } from "@/ui/Sheet/Sheet"

import { SAMPLES } from "./samples"
import { SignSample } from "./SignSample"
import { typefaces, type Typeface } from "./typefaces"
import styles from "./TypefaceSheet.module.css"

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
 * The typefaces to show signs in, to choose one from. Each has its name,
 * some signs drawn in it, a description, a link to where the font comes
 * from, and a link to download it. The signs are pictures, so opening the
 * sheet loads no fonts. Pressing one picks it and closes the
 * sheet, as in a simple dialog; the arrow keys pick one and leave it open.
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
        aria-label="Typeface"
        description="Your choice is saved in this browser."
        value={chosen.id}
        onChange={(id) => onChoose(typefaces.find((t) => t.id === id)!)}
      >
        {typefaces.map((typeface) => (
          <Radio
            key={typeface.id}
            value={typeface.id}
            description={typeface.description}
            details={<Links typeface={typeface} />}
            onPress={() => {
              onChoose(typeface)
              onClose()
            }}
          >
            <span className={styles.name}>{typeface.name}</span>
            <span className={styles.samples}>
              {SAMPLES.map((sign) => (
                <SignSample key={sign} sign={sign} typeface={typeface} />
              ))}
            </span>
          </Radio>
        ))}
      </RadioGroup>
    </Sheet>
  )
}

/** Links to a typeface's source and its TTF. */
function Links({ typeface }: { typeface: Typeface }) {
  const { source, ttf } = typeface
  return (
    <p className={styles.links}>
      <Link href={source.url}>Source: {source.name}</Link>
      <Link href={ttf.url} download={ttf.fileName}>
        Download TTF
      </Link>
    </p>
  )
}
