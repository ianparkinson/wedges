import { useEffect, useMemo, useRef, useState } from "react"

import { prepareDrawing } from "@/core/matcher/match"
import { rank } from "@/core/matcher/rank"
import type { Sign, SignListEntry } from "@/core/signs"
import type { Stroke } from "@/core/strokes"
import { suggestionsAt } from "@/core/suggest"
import { AboutSheet } from "@/features/about/AboutSheet"
import { AcceptButton } from "@/features/candidates/AcceptButton"
import { CandidateList } from "@/features/candidates/CandidateList"
import { DrawingPanel } from "@/features/drawing/DrawingPanel"
import { LookupSheet } from "@/features/lookup/LookupSheet"
import { SequencePanel } from "@/features/sequence/SequencePanel"
import { useSequence } from "@/features/sequence/useSequence"
import { SignInfoSheet } from "@/features/signInfo/SignInfoSheet"
import { SuggestionRow } from "@/features/suggestions/SuggestionRow"
import { TypefaceButton } from "@/features/typeface/TypefaceButton"
import {
  chosenTypeface,
  loadFont,
  saveTypeface,
  showTypeface,
  type Typeface,
} from "@/features/typeface/typefaces"
import { TypefaceSheet } from "@/features/typeface/TypefaceSheet"
import { Button } from "@/ui/Button/Button"
import { HelpIcon } from "@/ui/HelpIcon/HelpIcon"
import { IconButton } from "@/ui/IconButton/IconButton"

import styles from "./App.module.css"
import { loadSignDatabase, useSignDatabase } from "./useSignDatabase"

/**
 * The sign or sequence shown in a sheet over the app, and the candidate its
 * Insert picks, when it was opened from a candidate.
 */
interface ShownSignInfo {
  readonly about: SignListEntry
  readonly insert?: Sign
}

/**
 * The app shell: the text written so far, suggestions for the signs before
 * the cursor, the drawing pad, and the candidates for what is drawn on it,
 * with Look up, Sign List entries, the typeface and About in sheets over
 * them.
 */
export function App() {
  const [typeface, setTypeface] = useState<Typeface>(chosenTypeface)
  const database = useSignDatabase(typeface)
  const [strokes, setStrokes] = useState<readonly Stroke[]>([])
  const [sequence, editSequence] = useSequence()
  const [isLookupOpen, setLookupOpen] = useState(false)
  const [isAboutOpen, setAboutOpen] = useState(false)
  const [isTypefaceOpen, setTypefaceOpen] = useState(false)
  // The typeface someone picked last, which may still be loading.
  const [picked, setPicked] = useState<Typeface>(typeface)
  const lastPicked = useRef(picked)
  const [info, setInfo] = useState<ShownSignInfo>()
  const textRef = useRef<HTMLDivElement>(null)
  const isSheetOpen =
    isLookupOpen || isAboutOpen || isTypefaceOpen || info !== undefined

  // Adding signs to the text puts focus in it, ready for the arrow keys. A
  // sheet gives focus back to whatever opened it when it closes, so a sign
  // added from a sheet waits for the sheet to close.
  const focusTextAfterSheet = useRef(false)
  const focusText = () => {
    if (isSheetOpen) focusTextAfterSheet.current = true
    else textRef.current?.focus({ preventScroll: true })
  }
  useEffect(() => {
    if (isSheetOpen || !focusTextAfterSheet.current) return
    focusTextAfterSheet.current = false
    // The sheet leaves the page, and hands focus back, a moment after it
    // closes, so the text waits a frame.
    requestAnimationFrame(() => textRef.current?.focus({ preventScroll: true }))
  }, [isSheetOpen])

  const candidates = useMemo(
    () =>
      database
        ? rank(prepareDrawing(strokes), database.drawable).map(
            (ranked) => ranked.sign,
          )
        : [],
    [database, strokes],
  )

  const suggestions = useMemo(
    () =>
      database
        ? suggestionsAt(sequence, database)
        : { changes: [], sign: undefined, sequences: [] },
    [database, sequence],
  )

  const pick = (sign: Sign) => {
    editSequence({ kind: "insert", chars: sign.char })
    setStrokes([])
    focusText()
  }
  const insertShown = info?.insert

  // Signs switch to a typeface once its font and skeletons have loaded, so
  // they never show in a font still on its way, and the pad's drawing is
  // matched again against the new skeletons.
  const pickTypeface = async (chosen: Typeface) => {
    saveTypeface(chosen)
    setPicked(chosen)
    lastPicked.current = chosen
    await Promise.all([loadFont(chosen), loadSignDatabase(chosen)])
    if (lastPicked.current !== chosen) return
    showTypeface(chosen, document.documentElement)
    setTypeface(chosen)
  }

  return (
    <main className={styles.page}>
      <div className={styles.screen}>
        <header className={styles.header}>
          <div className={styles.titleGroup}>
            <h1 className={styles.title}>Wedges</h1>
            <IconButton label="About Wedges" onPress={() => setAboutOpen(true)}>
              <HelpIcon />
            </IconButton>
          </div>
          <div className={styles.headerButtons}>
            <TypefaceButton
              chosen={picked}
              onPress={() => setTypefaceOpen(true)}
            />
            <Button onPress={() => setLookupOpen(true)}>Look up</Button>
          </div>
        </header>
        <div className={styles.text}>
          <SuggestionRow
            suggestions={suggestions}
            onOpen={(about) => setInfo({ about })}
            onChange={({ replaced, chars }) =>
              editSequence({
                kind: "replace",
                count: [...replaced].length,
                chars,
              })
            }
            signDatabase={database}
          />
          <SequencePanel
            ref={textRef}
            sequence={sequence}
            onAction={editSequence}
            signDatabase={database}
            typeface={typeface}
          />
        </div>
        <DrawingPanel strokes={strokes} onStrokesChange={setStrokes}>
          <AcceptButton best={candidates[0]} onPick={pick} />
        </DrawingPanel>
        <CandidateList
          candidates={candidates}
          isLoading={!database}
          onPick={pick}
          onInfo={(sign) => setInfo({ about: sign, insert: sign })}
        />
      </div>
      <LookupSheet
        signDatabase={database}
        typeface={typeface}
        isOpen={isLookupOpen}
        onClose={() => setLookupOpen(false)}
        onInsert={(chars) => {
          editSequence({ kind: "insert", chars })
          focusText()
        }}
      />
      <AboutSheet isOpen={isAboutOpen} onClose={() => setAboutOpen(false)} />
      <TypefaceSheet
        isOpen={isTypefaceOpen}
        onClose={() => setTypefaceOpen(false)}
        chosen={picked}
        onChoose={(chosen) => void pickTypeface(chosen)}
      />
      {database && (
        <SignInfoSheet
          about={info?.about}
          signDatabase={database}
          typeface={typeface}
          onClose={() => setInfo(undefined)}
          {...(insertShown && { onInsert: () => pick(insertShown) })}
        />
      )}
    </main>
  )
}
