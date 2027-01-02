import type { Font } from "opentype.js"
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react"

import { parseShape, type Shape } from "@/core/skeleton"
import { compareShapes } from "@/core/skeletonOrder"
import { isPageKey } from "@/review/pageKeys"
import { glyph as readGlyph } from "@/review/redraw/glyphs"
import type { StrokeStyle } from "@/review/redraw/impression"
import type { RedrawLimits } from "@/review/redraw/limits"
import { RedrawView } from "@/review/RedrawView"
import type { ReviewPart } from "@/review/reviewSigns"
import { Button } from "@/ui/Button/Button"

import {
  savedShapes,
  type DraftPart,
  type PartSource,
  type SavedShapes,
} from "./draftShapes"
import type { EditTool } from "./EditablePicture"
import { fitToInk } from "./fitToInk"
import { PartPicker } from "./PartPicker"
import { formatShape, moveShape, withRoomForHead } from "./shapeEdits"
import { ShapesText } from "./ShapesText"
import styles from "./SkeletonEditor.module.css"
import { turnTogether } from "./turnTogether"
import { useShapesDraft, type Insertion } from "./useShapesDraft"

/** Props for {@link SkeletonEditor}. */
export interface SkeletonEditorProps {
  text: string
  /** The sign's OSL name, which says what parts to offer first. */
  name?: string
  /** The shapes to start from, or undefined to start from none. */
  shapes: readonly string[] | undefined
  /** The sign's parts, as numbers into `shapes`. */
  parts?: readonly ReviewPart[]
  /** Templates and other signs whose shapes can be inserted as a part. */
  partSources?: readonly PartSource[]
  font: Font
  winkelhakenAngle: number
  style: StrokeStyle
  limits?: RedrawLimits
  /** Shapes to compare with, as for {@link RedrawView}. */
  others?: readonly string[]
  showGlyph: boolean
  showSkeleton: boolean
  /** Whether to draw the shapes as lines through their key points. */
  lines?: boolean
  /** Saves the shapes, in their parts. Rejects, saying why, if it can't. */
  onSave: (saved: SavedShapes) => Promise<void>
  /** Ends the edit, after a save or on cancelling. */
  onDone: () => void
  /** Marks the shapes reviewed, after R has saved them and ended the edit. */
  onReviewed: (shapes: readonly string[]) => void
  /** A class for the picture, as for {@link RedrawView}. */
  pictureClassName?: string
}

/** How far a duplicate lies from the shape it copies, right and down. */
const DUPLICATE_OFFSET = 4

/** How far [ and ] turn several shapes together, in degrees, and with Shift. */
const GROUP_TURN = 45
const BIG_GROUP_TURN = 90

/**
 * Shapes as a save writes them into the file, so that a reviewed mark made
 * for them matches the file: spaced singly, and in the file's order.
 */
function asSaved(shapes: readonly string[]): readonly string[] {
  return shapes
    .map((shape) => shape.trim().split(/\s+/).join(" "))
    .toSorted(compareShapes)
}

/** A part as the editor's text heads it. */
function draftPart({ use, from, shapes }: ReviewPart): DraftPart {
  return {
    head:
      use === undefined
        ? { kind: "group", from }
        : { kind: "template", name: use },
    shapes,
  }
}

/**
 * A part of the draft, labelled as the review page labels parts, with the
 * name of the sign a group was copied from when `sources` has it.
 */
function reviewPart(
  { head, shapes }: DraftPart,
  i: number,
  sources: readonly PartSource[],
): ReviewPart {
  switch (head.kind) {
    case "template":
      return { label: `template ${head.name}`, shapes, use: head.name }
    case "group": {
      const { from } = head
      if (from === undefined) return { label: `group ${i + 1}`, shapes }
      const source = sources.find(
        (s) => s.head.kind === "group" && s.head.from === from,
      )
      return { label: `from ${source?.label ?? from}`, shapes, from }
    }
  }
}

/** A message for each wedge shorter than its head, saying how long to make it. */
function shortWedgeProblems(
  shapes: readonly string[],
  headAspect: number,
): string[] {
  return [...new Set(shapes)].flatMap((text) => {
    const shape = parseShape(text)
    const roomy = withRoomForHead(shape, headAspect)
    return roomy === shape
      ? []
      : [`Wedge shorter than its head: ${text} (try ${formatShape(roomy)})`]
  })
}

const NO_SOURCES: readonly PartSource[] = []

/** The drawing tools, with the keys that choose them. */
const TOOLS: readonly { tool: EditTool; label: string; key: string }[] = [
  { tool: "select", label: "Select (V)", key: "v" },
  { tool: "wedge", label: "Wedge (W)", key: "w" },
  { tool: "winkelhaken", label: "Winkelhaken (K)", key: "k" },
]

/**
 * A sign's shapes to edit, both over the glyph, where they can be dragged
 * and new ones drawn, and as text, scored as they change, with undo and
 * redo. Another sign's or a template's shapes can be inserted as a part.
 * The picture takes the focus to start with. With it focused, V, W and K
 * choose a tool, D duplicates the selected shapes, Delete or Backspace
 * deletes them, P selects the whole of each part they're in, and I fits
 * them to the ink. With several selected, [ and ] turn them together about
 * their middle, by 45°, or 90° with Shift. Ctrl+Enter or Cmd+Enter saves, wherever the focus is,
 * and R saves and then marks the shapes reviewed.
 */
export function SkeletonEditor({
  text,
  name,
  shapes: initial,
  parts,
  partSources = NO_SOURCES,
  font,
  winkelhakenAngle,
  style,
  limits,
  others,
  showGlyph,
  showSkeleton,
  lines,
  onSave,
  onDone,
  onReviewed,
  pictureClassName,
}: SkeletonEditorProps) {
  const draft = useShapesDraft(initial ?? [], (parts ?? []).map(draftPart))
  const [selected, setSelected] = useState<readonly number[]>([])
  const [editingPart, setEditingPart] = useState<number | "own">()
  const glyph = useMemo(() => readGlyph(font, text), [font, text])
  const [tool, setTool] = useState<EditTool>("select")
  const [saving, setSaving] = useState<{ error?: string; isSaving: boolean }>({
    isSaving: false,
  })
  // A tapered wedge has no head to leave room for, and a font whose heads have
  // no constant aspect doesn't say how much room they need.
  const headAspect = (style.kind === "outlined" && style.headAspect) || 0
  const problems = [
    ...draft.problems,
    ...shortWedgeProblems(draft.shapes, headAspect),
  ]
  // Dragging can lengthen a wedge that's too short, so only lines that can't
  // be read stop it.
  const canDrag = draft.problems.length === 0
  const canSave =
    problems.length === 0 && draft.text.trim() !== "" && !saving.isSaving
  const view = useRef<HTMLDivElement>(null)

  const save = (then?: (shapes: readonly string[]) => void) => {
    const shapes = draft.shapes
    setSaving({ isSaving: true })
    onSave(savedShapes(draft)).then(
      () => {
        onDone()
        then?.(asSaved(shapes))
      },
      (error: unknown) => setSaving({ isSaving: false, error: String(error) }),
    )
  }

  // Focus the picture, so its keys work at once, without scrolling to it.
  useEffect(() => {
    view.current
      ?.querySelector<SVGElement>("[tabindex]")
      ?.focus({ preventScroll: true })
  }, [])

  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Enter" || !(event.ctrlKey || event.metaKey)) return
      event.preventDefault()
      if (canSave) save()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  })

  // R saves before it marks the sign reviewed and moves on, or does nothing
  // while the shapes can't be saved. Caught on the way down, so the page's
  // own R, which would move on without saving, never sees it.
  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key.toLowerCase() !== "r" || !isPageKey(event)) return
      event.preventDefault()
      event.stopPropagation()
      if (canSave) save(onReviewed)
    }
    window.addEventListener("keydown", onKey, { capture: true })
    return () => window.removeEventListener("keydown", onKey, { capture: true })
  })

  const chosen = selected.filter((i) => i < draft.shapes.length)
  // The part being edited, if it's still there, or "own" for the sign's own
  // shapes. New shapes join it, after its others, or else are the sign's own.
  const editing =
    typeof editingPart === "number" && editingPart >= draft.parts.length
      ? undefined
      : editingPart
  const into: Insertion =
    typeof editing === "number"
      ? {
          at: draft.parts
            .slice(0, editing + 1)
            .reduce((n, part) => n + part.shapes.length, 0),
          part: editing,
        }
      : { at: draft.shapes.length }
  const faded = useMemo(() => {
    if (editing === undefined) return undefined
    const inParts = new Set(draft.parts.flatMap((part) => part.shapes))
    const editable = new Set(
      editing === "own"
        ? draft.shapes.flatMap((_, i) => (inParts.has(i) ? [] : [i]))
        : draft.parts[editing]!.shapes,
    )
    return draft.shapes.map((_, i) => !editable.has(i))
  }, [editing, draft.parts, draft.shapes])
  const labelledParts = useMemo(
    () => draft.parts.map((part, i) => reviewPart(part, i, partSources)),
    [draft.parts, partSources],
  )

  /** Changes the shapes, lengthening any wedge left shorter than its head. */
  const setShapes = (shapes: readonly Shape[], continuing = false) =>
    draft.setShapes(
      shapes.map((shape) => formatShape(withRoomForHead(shape, headAspect))),
      continuing,
      into,
    )

  const remove = () => {
    if (chosen.length === 0) return
    draft.remove(chosen)
    setSelected([])
  }

  const duplicate = () => {
    if (chosen.length === 0) return
    const copies = chosen.map((i) =>
      formatShape(
        moveShape(
          parseShape(draft.shapes[i]!),
          DUPLICATE_OFFSET,
          -DUPLICATE_OFFSET,
        ),
      ),
    )
    draft.setShapes(draft.shapes.toSpliced(into.at, 0, ...copies), false, into)
    setSelected(copies.map((_, i) => into.at + i))
  }

  const selectParts = () => {
    const whole = draft.parts
      .filter((part) => part.shapes.some((i) => chosen.includes(i)))
      .flatMap((part) => part.shapes)
    setSelected([...new Set([...chosen, ...whole])])
  }

  const fit = () => {
    if (!glyph || chosen.length === 0) return
    const fitted = fitToInk(
      glyph,
      draft.shapes.map(parseShape),
      chosen,
      winkelhakenAngle,
      style,
    )
    setShapes(fitted)
  }

  /** Turns the selected shapes together, anticlockwise by `degrees`. */
  const turn = (degrees: number) => {
    if (chosen.length === 0) return
    const turned = turnTogether(
      draft.shapes.map(parseShape),
      chosen,
      degrees,
      winkelhakenAngle,
    )
    setShapes(turned)
  }

  const insert = ({ head, shapes }: PartSource) => {
    setSelected(draft.addPart(head, shapes))
    setEditingPart(draft.parts.length)
  }

  // Keys the picture leaves alone, as they bubble up from it.
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    const key = event.key.toLowerCase()
    const picked = TOOLS.find((t) => t.key === key)
    if (picked) {
      setTool(picked.tool)
    } else if (key === "d") {
      duplicate()
    } else if (key === "p") {
      selectParts()
    } else if (key === "i") {
      fit()
    } else if (chosen.length > 1 && ["[", "{", "]", "}"].includes(key)) {
      // A single shape turns about its start, in the picture.
      const by = event.shiftKey ? BIG_GROUP_TURN : GROUP_TURN
      turn(key === "[" || key === "{" ? by : -by)
    } else if (key === "delete" || key === "backspace") {
      remove()
    } else if (key === "escape" && tool !== "select") {
      setTool("select")
    } else {
      return
    }
    event.preventDefault()
    event.stopPropagation()
  }

  return (
    <>
      {canDrag && (
        <div className={styles.tools}>
          {TOOLS.map(({ tool: t, label }) => (
            <Button key={t} onPress={() => setTool(t)} isProminent={t === tool}>
              {label}
            </Button>
          ))}
          <Button onPress={duplicate} isDisabled={chosen.length === 0}>
            Duplicate (D)
          </Button>
          <Button onPress={remove} isDisabled={chosen.length === 0}>
            Delete (Del)
          </Button>
          <Button
            onPress={selectParts}
            isDisabled={
              !draft.parts.some((part) =>
                part.shapes.some((i) => chosen.includes(i)),
              )
            }
          >
            Select part (P)
          </Button>
          <Button onPress={fit} isDisabled={!glyph || chosen.length === 0}>
            Fit to ink (I)
          </Button>
          <Button
            onPress={() => turn(BIG_GROUP_TURN)}
            isDisabled={chosen.length === 0}
          >
            Turn left 90°
          </Button>
          <Button
            onPress={() => turn(-BIG_GROUP_TURN)}
            isDisabled={chosen.length === 0}
          >
            Turn right 90°
          </Button>
        </div>
      )}
      {canDrag && draft.parts.length > 0 && (
        <label className={styles.editing}>
          Editing{" "}
          <select
            value={editing ?? ""}
            onChange={(e) => {
              const { value } = e.target
              setEditingPart(
                value === ""
                  ? undefined
                  : value === "own"
                    ? "own"
                    : Number(value),
              )
            }}
          >
            <option value="">Whole sign</option>
            {labelledParts.map((part, i) => (
              <option key={i} value={i}>
                {part.label}
              </option>
            ))}
            <option value="own">Own shapes</option>
          </select>
        </label>
      )}
      {canDrag && partSources.length > 0 && (
        <PartPicker name={name} sources={partSources} onInsert={insert} />
      )}
      {/* The keys come from the picture inside, which is focusable. */}
      <div
        ref={view}
        className={styles.view}
        onKeyDown={canDrag ? onKeyDown : undefined}
      >
        <RedrawView
          text={text}
          shapes={draft.shapes}
          parts={labelledParts}
          font={font}
          winkelhakenAngle={winkelhakenAngle}
          style={style}
          limits={limits}
          others={others}
          unmatched="new"
          showGlyph={showGlyph}
          showSkeleton={showSkeleton}
          lines={lines}
          pictureClassName={pictureClassName}
          edit={
            canDrag
              ? {
                  tool,
                  selected,
                  onSelect: setSelected,
                  drawAt: into.at,
                  faded,
                  onEdit: (shapes, continuing) =>
                    setShapes(shapes.map(parseShape), continuing),
                  onUndo: draft.undo,
                  onRedo: draft.redo,
                  onDrawn: () => setTool("select"),
                }
              : undefined
          }
        />
      </div>
      <p className={styles.hint}>
        {canDrag
          ? tool === "select"
            ? "Drag a shape or its handles, holding Alt to turn it freely, or drag across shapes to select them, holding Shift to add to the selection. Shift-click adds or removes a shape. With a shape selected, the arrow keys move it, [ and ] turn it, and - and = change its length. Several selected move together, or stretch by the corners of the box around them, holding Shift to keep their proportions."
            : tool === "wedge"
              ? "Drag from a wedge's head to the end of its tail. Then the new shape is selected, to adjust."
              : "Drag from a Winkelhaken's vertex along its upper leg, or its lower leg with Shift, or click for a small one opening right. Then the new shape is selected, to adjust."
          : "Correct the lines that aren't shapes to drag the shapes."}
      </p>
      <div className={styles.history}>
        <Button onPress={draft.undo} isDisabled={!draft.canUndo}>
          Undo (Ctrl+Z)
        </Button>
        <Button onPress={draft.redo} isDisabled={!draft.canRedo}>
          Redo
        </Button>
      </div>
      <ShapesText
        value={draft.text}
        onChange={draft.setText}
        problems={problems}
        canSave={canSave}
        error={saving.error}
        isSaving={saving.isSaving}
        onSave={() => save()}
        onCancel={onDone}
      />
    </>
  )
}
