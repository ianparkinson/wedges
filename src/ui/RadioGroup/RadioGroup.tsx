import type { ReactNode } from "react"
import {
  Radio as AriaRadio,
  RadioGroup as AriaRadioGroup,
  Label,
  Text,
} from "react-aria-components"

import styles from "./RadioGroup.module.css"

/** Props for {@link RadioGroup}. */
export interface RadioGroupProps {
  label: string
  /** A line under the options, which is also the group's description. */
  description?: string
  /** The chosen option's value. */
  value: string
  onChange: (value: string) => void
  /** The options, as {@link Radio}s. */
  children: ReactNode
}

/**
 * A labelled column of options, one of which is chosen. The arrow keys move
 * between them.
 */
export function RadioGroup({
  label,
  description,
  value,
  onChange,
  children,
}: RadioGroupProps) {
  return (
    <AriaRadioGroup className={styles.group} value={value} onChange={onChange}>
      <Label className={styles.label}>{label}</Label>
      {children}
      {description && (
        <Text slot="description" className={styles.description}>
          {description}
        </Text>
      )}
    </AriaRadioGroup>
  )
}

/** Props for {@link Radio}. */
export interface RadioProps {
  value: string
  /** What the option shows. Its text is its accessible name. */
  children: ReactNode
}

/** An option in a {@link RadioGroup}: a box that is outlined when chosen. */
export function Radio({ value, children }: RadioProps) {
  return (
    <AriaRadio className={styles.radio} value={value}>
      {children}
    </AriaRadio>
  )
}
