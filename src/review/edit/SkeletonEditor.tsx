import type { Font } from "opentype.js"
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react"

import { parseShape } from "@/core/skeleton"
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
import { formatShape, moveShape } from "./shapeEdits"
import { ShapesText } from "./ShapesText"
import styles from "./SkeletonEditor.module.css"
import { useShapesDraft } from "./useShapesDraft"

/** Props for {@link SkeletonEditor}. */
export interface SkeletonEditorProps {
  text: string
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

/** A part of the draft, labelled as the review page labels parts. */
function reviewPart({ head, shapes }: DraftPart, i: number): ReviewPart {
  switch (head.kind) {
    case "template":
      return { label: `template ${head.name}`, shapes, use: head.name }
    case "group":
      return head.from === undefined
        ? { label: `group ${i + 1}`, shapes }
        : { label: `from ${head.from}`, shapes, from: head.from }
  }
}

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
 * them to the ink. Ctrl+Enter or Cmd+Enter saves, wherever the focus is,
 * and R saves and then marks the shapes reviewed.
 */
export function SkeletonEditor({
  text,
  shapes: initial,
  parts,
  partSources = [],
  font,
  winkelhakenAngle,
  style,
  limits,
  others,
  showGlyph,
  showSkeleton,
  onSave,
  onDone,
  onReviewed,
  pictureClassName,
}: SkeletonEditorProps) {
  const draft = useShapesDraft(initial ?? [], (parts ?? []).map(draftPart))
  const [selected, setSelected] = useState<readonly number[]>([])
  const [source, setSource] = useState("")
  const sourceList = useId()
  const glyph = useMemo(() => readGlyph(font, text), [font, text])
  const [tool, setTool] = useState<EditTool>("select")
  const [saving, setSaving] = useState<{ error?: string; isSaving: boolean }>({
    isSaving: false,
  })
  const canDrag = draft.problems.length === 0
  const canSave =
    draft.problems.length === 0 && draft.text.trim() !== "" && !saving.isSaving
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
  const labelledParts = useMemo(
    () => draft.parts.map(reviewPart),
    [draft.parts],
  )
  const toInsert = partSources.find((p) => p.label === source.trim())

  const remove = () => {
    if (chosen.length === 0) return
    draft.remove(chosen)
    setSelected([])
  }

  // Copies are the sign's own shapes, even of shapes in a part.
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
    draft.setShapes([...draft.shapes, ...copies])
    setSelected(copies.map((_, i) => draft.shapes.length + i))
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
    draft.setShapes(fitted.map(formatShape))
  }

  const insert = () => {
    if (!toInsert) return
    setSelected(draft.addPart(toInsert.head, toInsert.shapes))
    setSource("")
  }

  // Keys the picture leaves alone, as they bubble up from it.
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    const key = event.key.toLowerCase()
    const chosen = TOOLS.find((t) => t.key === key)
    if (chosen) {
      setTool(chosen.tool)
    } else if (key === "d") {
      duplicate()
    } else if (key === "p") {
      selectParts()
    } else if (key === "i") {
      fit()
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
        </div>
      )}
      {canDrag && partSources.length > 0 && (
        <form
          className={styles.insert}
          onSubmit={(event) => {
            event.preventDefault()
            insert()
          }}
        >
          <label>
            Part{" "}
            <input
              list={sourceList}
              value={source}
              onChange={(e) => setSource(e.target.value)}
              placeholder="A template or sign"
            />
          </label>
          <datalist id={sourceList}>
            {partSources.map(({ label }) => (
              <option key={label} value={label} />
            ))}
          </datalist>
          <Button onPress={insert} isDisabled={!toInsert}>
            Insert part
          </Button>
        </form>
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
          pictureClassName={pictureClassName}
          edit={
            canDrag
              ? {
                  tool,
                  selected,
                  onSelect: setSelected,
                  onEdit: draft.setShapes,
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
        problems={draft.problems}
        canSave={canSave}
        error={saving.error}
        isSaving={saving.isSaving}
        onSave={() => save()}
        onCancel={onDone}
      />
    </>
  )
}
