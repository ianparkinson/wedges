import { useState } from "react"
import { useTimeout } from "usehooks-ts"

import { Button } from "@/ui/Button/Button"
import { ScreenReaderStatus } from "@/ui/ScreenReaderStatus/ScreenReaderStatus"

import { copySigns } from "./clipboard"

/** How long the button says whether it copied, in milliseconds. */
const CONFIRMATION_MS = 2000

type Outcome = "none" | "copied" | "failed"

/** Props for {@link CopyButton}. */
export interface CopyButtonProps {
  text: string
  /** The fonts to show the text in, the first one first, which a paste keeps. */
  fonts: readonly string[]
}

/**
 * Copies the text to the clipboard, in the fonts, for pasting into a word
 * processor. For a moment afterwards the button says whether it worked, and a
 * status says the same to screen readers. Browsers offer the clipboard only to
 * pages served over HTTPS or from localhost, so elsewhere the button is
 * disabled.
 */
export function CopyButton({ text, fonts }: CopyButtonProps) {
  const [outcome, setOutcome] = useState<Outcome>("none")
  useTimeout(
    () => setOutcome("none"),
    outcome === "none" ? null : CONFIRMATION_MS,
  )

  const isSupported = navigator.clipboard !== undefined
  const press = async () =>
    setOutcome((await copySigns(text, fonts)) ? "copied" : "failed")

  return (
    <>
      <Button
        onPress={() => void press()}
        isDisabled={!isSupported || text === ""}
        isProminent
      >
        {label(outcome)}
      </Button>
      <ScreenReaderStatus message={outcome === "none" ? "" : label(outcome)} />
    </>
  )
}

function label(outcome: Outcome): string {
  switch (outcome) {
    case "none":
      return "Copy"
    case "copied":
      return "Copied"
    case "failed":
      return "Not copied"
  }
}
