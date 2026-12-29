/**
 * Sequence editing: the text being written, as a list of signs with a cursor
 * between them. Every change to it is a plain-data action, so a sequence
 * could also be edited from elsewhere, such as a phone used as a touchpad, by
 * sending the same actions.
 */

import { clamp } from "@/lib/numbers"

/**
 * The text being written: signs, with a cursor. Not to be confused with a
 * `Sequence` in the sign database, which is an Oracc Sign List entry for a
 * run of signs with readings of its own.
 */
export interface SequenceState {
  /** Each item is one sign's character. */
  readonly items: readonly string[]
  /** Where the next item goes: the number of items before the cursor, from 0 to `items.length`. */
  readonly cursor: number
  /** True once the cursor has been moved by `moveCursor`, until the text is cleared. */
  readonly cursorPlaced: boolean
}

/** An edit to a {@link SequenceState}. */
export type SequenceAction =
  | { readonly kind: "insert"; readonly chars: string }
  | {
      readonly kind: "replace"
      /** How many items before the cursor to replace. */
      readonly count: number
      readonly chars: string
    }
  | { readonly kind: "deleteBackward" }
  | { readonly kind: "deleteForward" }
  | { readonly kind: "clear" }
  | { readonly kind: "moveCursor"; readonly to: number }

/** A sequence with nothing in it. */
export const EMPTY_SEQUENCE: SequenceState = {
  items: [],
  cursor: 0,
  cursorPlaced: false,
}

/**
 * Applies an action to a sequence, returning the sequence after it. Inserting
 * puts the characters at the cursor, one item each, and moves the cursor past
 * them. Replacing does the same in place of items before the cursor, as when
 * two signs combine into a compound. Deleting backward removes the item before
 * the cursor, and does nothing at the start; deleting forward removes the one
 * after it, and does nothing at the end. A cursor moved outside the sequence
 * stops at its nearer end.
 */
export function editSequence(
  sequence: SequenceState,
  action: SequenceAction,
): SequenceState {
  const { items, cursor, cursorPlaced } = sequence
  switch (action.kind) {
    case "insert":
      return replaceBeforeCursor(sequence, 0, action.chars)
    case "replace":
      return replaceBeforeCursor(sequence, action.count, action.chars)
    case "deleteBackward":
      return cursor === 0
        ? sequence
        : {
            items: items.toSpliced(cursor - 1, 1),
            cursor: cursor - 1,
            cursorPlaced,
          }
    case "deleteForward":
      return cursor === items.length
        ? sequence
        : { items: items.toSpliced(cursor, 1), cursor, cursorPlaced }
    case "clear":
      return EMPTY_SEQUENCE
    case "moveCursor":
      return {
        items,
        cursor: clamp(action.to, 0, items.length),
        cursorPlaced: true,
      }
  }
}

/**
 * Puts the characters, one item each, in place of the `count` items before
 * the cursor, or as many as there are, and moves the cursor past them.
 */
function replaceBeforeCursor(
  { items, cursor, cursorPlaced }: SequenceState,
  count: number,
  chars: string,
): SequenceState {
  // Spreading a string splits it into whole characters. Cuneiform is
  // outside the Basic Multilingual Plane, so each character is two UTF-16
  // units.
  const inserted = [...chars]
  const start = Math.max(0, cursor - count)
  return {
    items: items.toSpliced(start, cursor - start, ...inserted),
    cursor: start + inserted.length,
    cursorPlaced,
  }
}

/** The sequence as plain text, to copy into other apps. */
export function sequenceText(sequence: SequenceState): string {
  return sequence.items.join("")
}

/**
 * Whether to draw the cursor. Typing at the end of a text is the usual case,
 * so a cursor there is hidden, unless the user has placed it: then it stays
 * in view through later edits, until the text is cleared.
 */
export function showsCursor(sequence: SequenceState): boolean {
  return sequence.cursor < sequence.items.length || sequence.cursorPlaced
}

/**
 * Reads back a sequence that was saved as JSON. Data saved by an older
 * version of the app may not be a sequence any more, and gives the empty one.
 */
export function restoreSequence(value: unknown): SequenceState {
  if (!isSequence(value)) return EMPTY_SEQUENCE
  return {
    items: value.items,
    cursor: clamp(value.cursor, 0, value.items.length),
    cursorPlaced: value.cursorPlaced,
  }
}

function isSequence(value: unknown): value is SequenceState {
  if (typeof value !== "object" || value === null) return false
  const { items, cursor, cursorPlaced } = value as Record<string, unknown>
  return (
    Array.isArray(items) &&
    items.every((item) => typeof item === "string") &&
    Number.isInteger(cursor) &&
    typeof cursorPlaced === "boolean"
  )
}
