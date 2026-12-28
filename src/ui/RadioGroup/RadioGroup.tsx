import { useId, type ReactNode } from "react"
import {
  Radio as AriaRadio,
  RadioGroup as AriaRadioGroup,
  Label,
  Text,
} from "react-aria-components"

import styles from "./RadioGroup.module.css"

/** Props for {@link RadioGroup}. */
export interface RadioGroupProps {
  /** The label shown above the options. */
  label?: string
  /** The group's name when it shows no label. */
  "aria-label"?: string
  /** A line under the options, which is also the group's description. */
  description?: string
  /** The chosen option's value. */
  value: string
  onChange: (value: string) => void
  /** The options, as {@link Radio}s. */
  children: ReactNode
}

/**
 * A column of options, one of which is chosen, divided by rules.
 * The arrow keys move between them.
 */
export function RadioGroup({
  label,
  "aria-label": ariaLabel,
  description,
  value,
  onChange,
  children,
}: RadioGroupProps) {
  return (
    <AriaRadioGroup
      className={styles.group}
      aria-label={ariaLabel}
      value={value}
      onChange={onChange}
    >
      {label && <Label className={styles.groupLabel}>{label}</Label>}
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
  /** The option's label. Its text is its accessible name. */
  children: ReactNode
  /** A line or two about the option, under its label. Pressing it picks the option. */
  description?: ReactNode
  /**
   * More about the option, under its description. Pressing it doesn't pick
   * the option, so it can hold links.
   */
  details?: ReactNode
  /**
   * Called when someone presses the option: a tap or click, or Space. Moving
   * to it with the arrow keys picks it without pressing it.
   */
  onPress?: () => void
}

/**
 * An option in a {@link RadioGroup}: a round button, filled when chosen,
 * beside its label and description, with any details under them.
 */
export function Radio({
  value,
  children,
  description,
  details,
  onPress,
}: RadioProps) {
  const labelId = useId()
  const descriptionId = useId()
  return (
    <div className={styles.option}>
      <AriaRadio
        className={styles.radio}
        value={value}
        aria-labelledby={labelId}
        aria-describedby={description ? descriptionId : undefined}
        onPress={onPress}
      >
        <span className={styles.button} aria-hidden="true" />
        <span className={styles.text}>
          <span id={labelId} className={styles.label}>
            {children}
          </span>
          {description && (
            <span id={descriptionId} className={styles.description}>
              {description}
            </span>
          )}
        </span>
      </AriaRadio>
      {details && <div className={styles.details}>{details}</div>}
    </div>
  )
}
