import type { ReactNode } from "react"
import { Button as AriaButton } from "react-aria-components"

import styles from "./Button.module.css"

/** Props for {@link Button}. */
export interface ButtonProps {
  onPress: () => void
  isDisabled?: boolean
  /** Draws the button with the accent colour, for the main choice among several. */
  isProminent?: boolean
  /** Draws the button as a square the size of a touch target, for an icon. */
  isSquare?: boolean
  children: ReactNode
}

/** A push button, pressed by tap, click, Enter or Space. */
export function Button({
  onPress,
  isDisabled = false,
  isProminent = false,
  isSquare = false,
  children,
}: ButtonProps) {
  return (
    <AriaButton
      className={[
        styles.button,
        isProminent && styles.prominent,
        isSquare && styles.square,
      ]
        .filter(Boolean)
        .join(" ")}
      onPress={onPress}
      isDisabled={isDisabled}
    >
      {children}
    </AriaButton>
  )
}
