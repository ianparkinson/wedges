/**
 * Suggestions for the text as it stands: changes to the signs before the
 * cursor, such as combining two of them into a compound, then what the sign
 * before the cursor is, and which Oracc Sign List sequences and diri
 * compounds, with readings of their own, end there.
 */
import type { SequenceState } from "./sequence"
import {
  isSideBySide,
  type Sign,
  type SignDatabase,
  type SignListEntry,
} from "./signs"

/**
 * A change to the signs before the cursor: combining the last few into a
 * compound, swapping the last for a variant or the sign it is a variant of,
 * or splitting a compound back into its parts. A change only ever puts in
 * signs the font draws.
 */
export interface Change {
  readonly kind: "combine" | "split" | "swap"
  /** The characters before the cursor that it replaces, one sign each. */
  readonly replaced: string
  /** The characters it puts in their place, one sign each. */
  readonly chars: string
}

/** What {@link suggestionsAt} finds before the cursor. */
export interface Suggestions {
  /** Changes to the signs before the cursor: combinations first, then a split, then swaps. */
  readonly changes: readonly Change[]
  /** The sign before the cursor, if there is one and the database knows it. */
  readonly sign: Sign | undefined
  /**
   * The sequences, and compounds written side by side, that the signs before
   * the cursor end with, longest first.
   */
  readonly entries: readonly SignListEntry[]
}

/**
 * Finds the changes that can be made to the signs before the cursor, the
 * sign there, and every sequence or diri compound that the signs before the
 * cursor end with: after GA₂ AN, the compound |GA₂×AN| and the sign AN;
 * after PA TE SI, the sign SI and the sequence PA.TE.SI, read ensi₂; after
 * SAL TUG₂, the sign TUG₂ and the diri compound |SAL.TUG₂|, read nin.
 */
export function suggestionsAt(
  text: SequenceState,
  database: SignDatabase,
): Suggestions {
  const { items, cursor } = text
  const before = items.slice(0, cursor)
  const last = before.at(-1)
  const sign = last === undefined ? undefined : database.sign(last)

  const entries: SignListEntry[] = []
  const longest = Math.min(
    before.length,
    Math.max(database.longestSequence, database.mostCompoundParts),
  )
  for (let length = longest; length >= 2; length--) {
    const chars = before.slice(-length).join("")
    const sequence = database.sequence(chars)
    if (sequence) entries.push(sequence)
    entries.push(
      ...database
        .compounds(chars)
        .filter(({ compound }) => compound && isSideBySide(compound.operator)),
    )
  }

  return {
    changes: [
      ...combinations(before, database),
      ...(sign?.compound &&
      sign.compound.parts.every((part) => database.isInFont(part))
        ? [split(sign.char, sign.compound.parts)]
        : []),
      ...(sign ? swaps(sign, database) : []),
    ],
    sign,
    entries,
  }
}

/**
 * The compounds the last few signs make that the font draws, most parts
 * first. Two parts make a
 * compound in either order, so GA₂ AN and AN GA₂ both make |GA₂×AN|; when
 * both orders are compounds, as with |A×MUŠ| and |MUŠ×A|, the order typed
 * comes first.
 */
function combinations(
  before: readonly string[],
  database: SignDatabase,
): Change[] {
  const changes: Change[] = []
  const most = Math.min(before.length, database.mostCompoundParts)
  for (let count = most; count >= 2; count--) {
    const parts = before.slice(-count)
    const replaced = parts.join("")
    const orders = [replaced]
    const reversed = parts.toReversed().join("")
    if (count === 2 && reversed !== replaced) orders.push(reversed)
    for (const order of orders) {
      for (const compound of database.compounds(order)) {
        if (!database.isInFont(compound.char)) continue
        changes.push({ kind: "combine", replaced, chars: compound.char })
      }
    }
  }
  return changes
}

/**
 * The signs the font draws that the sign can be swapped for: its variants,
 * or, for a variant, the sign it is a variant of and that sign's other
 * variants.
 */
function swaps(sign: Sign, database: SignDatabase): Change[] {
  const base = sign.variant?.of
  const others =
    base === undefined
      ? database.variants(sign.char).map((v) => v.char)
      : [base, ...database.variants(base).map((v) => v.char)]
  return others
    .filter((char) => char !== sign.char && database.isInFont(char))
    .map((char) => ({ kind: "swap", replaced: sign.char, chars: char }))
}

/** The change that splits a compound back into its parts, in the order its name gives them. */
function split(compound: string, parts: readonly string[]): Change {
  return { kind: "split", replaced: compound, chars: parts.join("") }
}
