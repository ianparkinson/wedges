import { useId, type KeyboardEvent, type Ref } from "react"

import {
  sequenceText,
  showsCursor,
  type SequenceAction,
  type SequenceState,
} from "@/core/sequence"
import type { SignDatabase } from "@/core/signs"
import {
  defaultTypeface,
  fontNames,
  type Typeface,
} from "@/features/typeface/typefaces"
import type { Box } from "@/lib/geometry"
import { Button } from "@/ui/Button/Button"
import { ButtonBar } from "@/ui/ButtonBar/ButtonBar"

import { setClipboardData } from "./clipboard"
import { CopyButton } from "./CopyButton"
import { boundaryOnNextRow, nearestBoundary } from "./nearestBoundary"
import styles from "./SequencePanel.module.css"

/** Props for {@link SequencePanel}. */
export interface SequencePanelProps {
  sequence: SequenceState
  onAction: (action: SequenceAction) => void
  /** Names the signs, once it has loaded; until then they are named by their characters. */
  signDatabase: SignDatabase | undefined
  /** The typeface the signs are shown in, which a copy keeps. */
  typeface?: Typeface
  /** The text's element, for focusing it from elsewhere. */
  ref?: Ref<HTMLDivElement>
}

/**
 * The text being written, with a cursor after the selected sign, and buttons to
 * delete the sign before the cursor, clear it all, or copy it. The signs are
 * laid out as plain text, as they would be wherever they're pasted, so a
 * font's ligatures join them. The text is one focusable field. Tapping it moves the cursor to the gap between signs nearest
 * the tap, and while it has focus the arrow keys, Home and End move the cursor
 * too, and Backspace and Delete delete a sign. The cursor takes no width, so
 * the signs stay put as it moves, though it parts a ligature it sits within.
 *
 * Screen readers have no names for most cuneiform characters, so the field
 * reads out the signs' names instead.
 */
export function SequencePanel({
  sequence,
  onAction,
  signDatabase,
  typeface = defaultTypeface,
  ref,
}: SequencePanelProps) {
  const { items, cursor } = sequence
  const caretAt = showsCursor(sequence) ? cursor : undefined
  const hintId = useId()

  const nameOf = (item: string) => signDatabase?.sign(item)?.name ?? item
  const isFallback = (item: string) =>
    signDatabase !== undefined && !signDatabase.isInFont(item)
  // A copy names the fonts as the page's font stack does.
  const fonts = fontNames(typeface)

  const editByKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const hasModifier =
      event.altKey || event.ctrlKey || event.metaKey || event.shiftKey
    if (hasModifier) return
    const action = keyAction(event.key, sequence, () =>
      signBoxes(event.currentTarget, items),
    )
    if (action === undefined) return
    event.preventDefault()
    onAction(action)
  }

  return (
    <section className={styles.panel} aria-label="Text">
      <div
        ref={ref}
        className={styles.line}
        role="textbox"
        tabIndex={0}
        aria-label="Signs"
        aria-multiline="true"
        aria-describedby={hintId}
        onClick={(event) => {
          const point = { x: event.clientX, y: event.clientY }
          onAction({
            kind: "moveCursor",
            to: nearestBoundary(signBoxes(event.currentTarget, items), point),
          })
        }}
        onKeyDown={editByKey}
        onCopy={(event) => {
          // A selection would copy the names read out to screen readers too.
          // The HTML keeps the font for word processors. A selection that
          // reaches beyond the text is copied as the browser would.
          const selection = document.getSelection()
          if (!selection || !isWithin(selection, event.currentTarget)) return
          const signs = selectedSigns(selection, event.currentTarget)
          setClipboardData(event.clipboardData, signs, fonts)
          event.preventDefault()
        }}
      >
        <div className={styles.signs} data-signs aria-hidden="true">
          {runs(items, isFallback, caretAt).map((run, i) =>
            run === "caret" ? (
              <span key={i} className={styles.caret} />
            ) : run.fallback ? (
              <span key={i} data-fallback>
                {run.text}
              </span>
            ) : (
              run.text
            ),
          )}
        </div>
        <span className={styles.hidden}>{items.map(nameOf).join(" ")}</span>
      </div>
      <span id={hintId} className={styles.hidden}>
        Draw or look up signs to add them
      </span>
      <ButtonBar
        end={<CopyButton text={sequenceText(sequence)} fonts={fonts} />}
      >
        <Button
          onPress={() => onAction({ kind: "deleteBackward" })}
          isDisabled={cursor === 0}
        >
          Backspace
        </Button>
        <Button
          onPress={() => onAction({ kind: "clear" })}
          isDisabled={items.length === 0}
        >
          Clear
        </Button>
      </ButtonBar>
    </section>
  )
}

/** A run of signs drawn in one font, as one string so that ligatures can join them. */
interface Run {
  text: string
  /** True if the signs are drawn in the fallback font. */
  fallback: boolean
}

/**
 * The signs as runs of text, parted where the font changes and at the
 * cursor, if it's shown.
 */
function runs(
  items: readonly string[],
  isFallback: (item: string) => boolean,
  caretAt: number | undefined,
): (Run | "caret")[] {
  const result: (Run | "caret")[] = []
  items.forEach((item, i) => {
    if (i === caretAt) result.push("caret")
    const fallback = isFallback(item)
    const last = result.at(-1)
    if (last && last !== "caret" && last.fallback === fallback) {
      last.text += item
    } else {
      result.push({ text: item, fallback })
    }
  })
  if (caretAt === items.length) result.push("caret")
  return result
}

/**
 * The boxes of the signs in the text, as laid out. The text's text nodes hold
 * the signs in order, so each sign is measured as a range of characters. A
 * ligature's width is shared among the signs it joins.
 */
function signBoxes(text: HTMLElement, items: readonly string[]): Box[] {
  const walker = document.createTreeWalker(
    text.querySelector("[data-signs]")!,
    NodeFilter.SHOW_TEXT,
  )
  const boxes: Box[] = []
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const range = document.createRange()
    let offset = 0
    while (offset < node.textContent!.length && boxes.length < items.length) {
      range.setStart(node, offset)
      offset += items[boxes.length]!.length
      range.setEnd(node, offset)
      boxes.push(range.getBoundingClientRect())
    }
  }
  return boxes
}

/** The signs that the selection covers, as one string, leaving out the names. */
function selectedSigns(selection: Selection, text: HTMLElement): string {
  const signs = document.createRange()
  signs.selectNodeContents(text.querySelector("[data-signs]")!)
  let result = ""
  for (let i = 0; i < selection.rangeCount; i++) {
    const range = selection.getRangeAt(i).cloneRange()
    if (range.compareBoundaryPoints(Range.START_TO_START, signs) < 0) {
      range.setStart(signs.startContainer, signs.startOffset)
    }
    if (range.compareBoundaryPoints(Range.END_TO_END, signs) > 0) {
      range.setEnd(signs.endContainer, signs.endOffset)
    }
    result += range.toString()
  }
  return result
}

/**
 * What a key does to the text, or undefined for a key that does nothing. The
 * arrow keys, Home and End move the cursor, and Backspace and Delete delete
 * the sign before or after it. Up and Down need the signs' boxes, as laid
 * out, to find the line above or below.
 */
function keyAction(
  key: string,
  { items, cursor }: SequenceState,
  signBoxes: () => readonly Box[],
): SequenceAction | undefined {
  const moveTo = (to: number): SequenceAction => ({ kind: "moveCursor", to })
  switch (key) {
    case "ArrowLeft":
      return moveTo(Math.max(cursor - 1, 0))
    case "ArrowRight":
      return moveTo(Math.min(cursor + 1, items.length))
    case "ArrowUp":
      return moveTo(boundaryOnNextRow(signBoxes(), cursor, "up"))
    case "ArrowDown":
      return moveTo(boundaryOnNextRow(signBoxes(), cursor, "down"))
    case "Home":
      return moveTo(0)
    case "End":
      return moveTo(items.length)
    case "Backspace":
      return { kind: "deleteBackward" }
    case "Delete":
      return { kind: "deleteForward" }
    default:
      return undefined
  }
}

/** True if the selection has a range, and every range is inside `element`. */
function isWithin(selection: Selection, element: Element): boolean {
  for (let i = 0; i < selection.rangeCount; i++) {
    if (!element.contains(selection.getRangeAt(i).commonAncestorContainer)) {
      return false
    }
  }
  return selection.rangeCount > 0
}
