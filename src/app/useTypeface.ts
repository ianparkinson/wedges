import { useRef, useState } from "react"

import {
  chosenTypeface,
  loadFont,
  saveTypeface,
  showTypeface,
  type Typeface,
} from "@/features/typeface/typefaces"

import { loadSignDatabase } from "./useSignDatabase"

/** What {@link useTypeface} returns. */
export interface TypefaceChoice {
  /** The typeface that signs are shown in now. */
  readonly shown: Typeface
  /** The typeface someone picked last, which may still be loading. */
  readonly picked: Typeface
  /** Saves a choice of typeface, and shows signs in it once it has loaded. */
  readonly pick: (typeface: Typeface) => void
}

/**
 * The typeface to show signs in, and a way to pick another. Signs switch to a
 * typeface once its font and skeletons have loaded, so they never show in a
 * font still on its way, and a pick that something newer replaced while it
 * loaded is never shown. If a pick fails to load, the choice goes back to
 * the typeface shown.
 */
export function useTypeface(): TypefaceChoice {
  const [shown, setShown] = useState<Typeface>(chosenTypeface)
  const [picked, setPicked] = useState<Typeface>(shown)
  const lastPicked = useRef(picked)
  const lastShown = useRef(shown)

  const choose = (typeface: Typeface) => {
    saveTypeface(typeface)
    setPicked(typeface)
    lastPicked.current = typeface
  }

  const pick = async (typeface: Typeface) => {
    choose(typeface)
    try {
      await Promise.all([loadFont(typeface), loadSignDatabase(typeface)])
    } catch {
      if (lastPicked.current === typeface) choose(lastShown.current)
      return
    }
    if (lastPicked.current !== typeface) return
    showTypeface(typeface, document.documentElement)
    setShown(typeface)
    lastShown.current = typeface
  }

  return { shown, picked, pick: (typeface) => void pick(typeface) }
}
