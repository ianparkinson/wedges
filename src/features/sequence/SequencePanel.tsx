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
  fallbackTypeface,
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
 * The text being written, with a cursor after the selected sign, and buttons
 * to delete the sign before the cursor, clear it all, or copy it. The text is
 * one focusable field. Tapping it moves the cursor to the gap between signs
 * nearest the tap, and while it has focus the arrow keys, Home and End move
 * the cursor too, and Backspace and Delete delete a sign. The cursor takes no width, so the signs stay put as it
 * moves. Copying a selection of signs within the text copies them as one run
 * of text.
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
  const fonts = [...new Set([typeface.name, fallbackTypeface.name])]

  const editByKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const hasModifier =
      event.altKey || event.ctrlKey || event.metaKey || event.shiftKey
    if (hasModifier) return
    const action = keyAction(event.key, sequence, () =>
      signBoxes(event.currentTarget),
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
            to: nearestBoundary(signBoxes(event.currentTarget), point),
          })
        }}
        onKeyDown={editByKey}
        onCopy={(event) => {
          // Each sign is laid out as its own box, so a selection would copy
          // with a line break between signs, and with the names read out to
          // screen readers. The HTML keeps the font for word processors. A
          // selection that reaches beyond the text is copied as the browser
          // would.
          const selection = document.getSelection()
          if (!selection || !isWithin(selection, event.currentTarget)) return
          const signs = signElements(event.currentTarget)
            .filter((sign) => selection.containsNode(sign, true))
            .map((sign) => sign.textContent)
            .join("")
          setClipboardData(event.clipboardData, signs, fonts)
          event.preventDefault()
        }}
      >
        {caretAt === 0 && items.length === 0 && (
          <Caret className={styles.caretEmpty} />
        )}
        {items.map((item, i) => (
          <span key={i} className={styles.item} aria-hidden="true">
            <span
              className={styles.sign}
              data-sign
              data-fallback={isFallback(item) ? "" : undefined}
            >
              {item}
            </span>
            {caretAt === 0 && i === 0 && (
              <Caret className={styles.caretStart} />
            )}
            {caretAt === i + 1 && <Caret className={styles.caretAfter} />}
          </span>
        ))}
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

/** The elements of the signs in the text, in order. */
function signElements(text: HTMLElement): HTMLElement[] {
  return [...text.querySelectorAll<HTMLElement>("[data-sign]")]
}

/**
 * The boxes of the signs in the text, as laid out. Each is the box of the
 * sign's item, which isn't lifted as the sign is, so the signs of a row
 * share a top even when the fallback font lifts some by another amount.
 */
function signBoxes(text: HTMLElement): Box[] {
  return signElements(text).map((sign) =>
    sign.parentElement!.getBoundingClientRect(),
  )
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

function Caret({ className }: { className: string | undefined }) {
  return <span className={`${styles.caret} ${className}`} aria-hidden="true" />
}
