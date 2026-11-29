import { useMemo, useState } from "react"

import {
  draftShapes,
  formatDraft,
  type DraftPart,
  type DraftShapes,
  type PartHead,
} from "./draftShapes"

/** A sign's shapes being edited, as text, with its undo history. */
export interface ShapesDraft extends DraftShapes {
  /** The shapes as typed, one to a line, under their parts' headings. */
  readonly text: string
  /** Replaces the text, as one step to undo. */
  setText: (text: string) => void
  /**
   * Replaces the shapes, each staying in its part. With `continuing`, as part
   * of the step before, such as each move of a drag after the first. Shapes
   * added, beyond as many as there were, are the sign's own, or, given
   * `into`, were inserted at `into.at` and join the part numbered
   * `into.part`, if given.
   */
  setShapes: (
    shapes: readonly string[],
    continuing?: boolean,
    into?: Insertion,
  ) => void
  /** Removes the shapes at these indices. */
  remove: (indices: readonly number[]) => void
  /**
   * Adds a part after the others, holding `shapes`, and gives the indices
   * the shapes will have.
   */
  addPart: (head: PartHead, shapes: readonly string[]) => number[]
  undo: () => void
  redo: () => void
  readonly canUndo: boolean
  readonly canRedo: boolean
}

/** Where shapes added to a draft were inserted, and which part they join. */
export interface Insertion {
  readonly at: number
  readonly part?: number
}

interface History {
  readonly past: readonly string[]
  readonly text: string
  readonly future: readonly string[]
}

/**
 * Shapes to edit, starting from `initial`, in `parts` if given, with undo and
 * redo.
 */
export function useShapesDraft(
  initial: readonly string[],
  parts: readonly DraftPart[] = [],
): ShapesDraft {
  const [history, setHistory] = useState<History>(() => ({
    past: [],
    text: formatDraft(initial, parts),
    future: [],
  }))
  // Read once for each text, so the parts stay the same object until it changes.
  const draft = useMemo(() => draftShapes(history.text), [history.text])

  const replace = (text: string, continuing = false) =>
    setHistory((h) =>
      text === h.text
        ? h
        : {
            past: continuing ? h.past : [...h.past, h.text],
            text,
            future: [],
          },
    )

  /** The text with `change` made to the shapes and parts it holds now. */
  const changed =
    (change: (now: DraftShapes) => [readonly string[], readonly DraftPart[]]) =>
    (text: string) =>
      formatDraft(...change(draftShapes(text)))

  const replaceWith = (to: (text: string) => string, continuing = false) =>
    setHistory((h) => {
      const text = to(h.text)
      return text === h.text
        ? h
        : {
            past: continuing ? h.past : [...h.past, h.text],
            text,
            future: [],
          }
    })

  return {
    ...draft,
    text: history.text,
    setText: (text) => replace(text),
    setShapes: (shapes, continuing, into) =>
      replaceWith(
        changed(({ shapes: before, parts: now }) => {
          const added = shapes.length - before.length
          if (!into || added <= 0) return [shapes, now]
          const shifted = (i: number) => (i >= into.at ? i + added : i)
          const inserted = Array.from({ length: added }, (_, k) => into.at + k)
          return [
            shapes,
            now.map((part, j) => ({
              ...part,
              shapes: [
                ...part.shapes.map(shifted),
                ...(j === into.part ? inserted : []),
              ],
            })),
          ]
        }),
        continuing,
      ),
    remove: (indices) => {
      const gone = new Set(indices)
      replaceWith(
        changed(({ shapes, parts: now }) => {
          // Each kept shape's new index, after those removed before it.
          const renumbered = new Map<number, number>()
          shapes.forEach((_, i) => {
            if (!gone.has(i)) renumbered.set(i, renumbered.size)
          })
          return [
            shapes.filter((_, i) => !gone.has(i)),
            now.map((part) => ({
              ...part,
              shapes: part.shapes.flatMap((i) => renumbered.get(i) ?? []),
            })),
          ]
        }),
      )
    },
    addPart: (head, added) => {
      const start = draft.parts.reduce((n, p) => n + p.shapes.length, 0)
      replaceWith(
        changed(({ shapes, parts: now }) => {
          const inParts = now.reduce((n, p) => n + p.shapes.length, 0)
          return [
            shapes.toSpliced(inParts, 0, ...added),
            [...now, { head, shapes: added.map((_, i) => inParts + i) }],
          ]
        }),
      )
      return added.map((_, i) => start + i)
    },
    undo: () =>
      setHistory((h) =>
        h.past.length === 0
          ? h
          : {
              past: h.past.slice(0, -1),
              text: h.past.at(-1)!,
              future: [h.text, ...h.future],
            },
      ),
    redo: () =>
      setHistory((h) =>
        h.future.length === 0
          ? h
          : {
              past: [...h.past, h.text],
              text: h.future[0]!,
              future: h.future.slice(1),
            },
      ),
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
  }
}
