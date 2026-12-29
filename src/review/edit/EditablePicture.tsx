import type { Font } from "opentype.js"
import {
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react"

import { parseShape, shapeKeyPoints, type Shape } from "@/core/skeleton"
import { boundingBox, distance, type Box, type Point } from "@/lib/geometry"
import { glyphOutline } from "@/review/glyphOutline"
import { InkPatches } from "@/review/InkPatches"
import { impression, type StrokeStyle } from "@/review/redraw/impression"
import { skeletonLines } from "@/review/skeletonLines"
import { svgLines, svgPath } from "@/review/svgPath"

import styles from "./EditablePicture.module.css"
import { dragged, keyed, type DragRole } from "./gestures"
import {
  formatShape,
  moveShape,
  shapeHandles,
  stretchShape,
} from "./shapeEdits"

/**
 * What pressing on the picture does: select and drag shapes, or draw a new
 * wedge or Winkelhaken.
 */
export type EditTool = "select" | "wedge" | "winkelhaken"

/** Props for {@link EditablePicture}. */
export interface EditablePictureProps {
  text: string
  shapes: readonly string[]
  font: Font
  winkelhakenAngle: number
  style: StrokeStyle
  /** Which shapes to pick out as too far off the ink, by index. */
  astray?: readonly boolean[]
  /** Boxes around ink that no shape covers, to pick out with the skeleton. */
  unclaimed?: readonly Box[]
  showGlyph?: boolean
  showSkeleton?: boolean
  /**
   * Whether to draw the shapes as lines through their key points, as the
   * skeleton describes them, rather than as the font draws its strokes.
   */
  lines?: boolean
  tool: EditTool
  /** The indices of the selected shapes, in any order. */
  selected: readonly number[]
  onSelect: (indices: readonly number[]) => void
  /** Where a shape drawn goes among the shapes: by default, after them all. */
  drawAt?: number
  /**
   * Which shapes to draw faintly, by index, such as those outside the part
   * being edited. Dragging a box or Ctrl+A leaves them out.
   */
  faded?: readonly boolean[]
  /**
   * Changes the shapes. `continuing` is true for each change of a drag after
   * the first, so the drag can be undone in one step.
   */
  onEdit: (shapes: readonly string[], continuing: boolean) => void
  onUndo: () => void
  onRedo: () => void
  /** Called when a new shape has been drawn, which is then selected. */
  onDrawn: () => void
  className?: string
}

/** Space around the glyph and shapes, in skeleton units, to drag into. */
const MARGIN = 12
const NUMBER_SIZE = 6
const HANDLE_RADIUS = 2
/** The radius of a key point's dot, drawing lines. */
const POINT_RADIUS = 0.8
/** A new wedge's head width when the sign has no other wedges. */
const DEFAULT_HEAD = 20
/** A new Winkelhaken's leg, when it's placed without dragging. */
const DEFAULT_LEG = 14
/** The shortest drag that draws a shape: a shorter one is taken as a press. */
const MIN_NEW_SHAPE = 3
/** The smallest box dragged out to select: a smaller one is taken as a press. */
const MIN_MARQUEE = 2
/** The size of the corner handles that stretch a selection. */
const CORNER_SIZE = 3

/** A drag under way. */
type Drag = ShapeDrag | GroupDrag | MarqueeDrag

/** A drag that changes one shape, or draws one. */
interface ShapeDrag {
  readonly kind: "shape"
  readonly role: DragRole
  /** Which shape the drag changes. */
  readonly index: number
  /** The shapes when the drag began, with the one being drawn, if any. */
  readonly shapes: readonly string[]
  readonly shape: Shape
  readonly from: Point
  /** Whether the drag draws a new shape, at `index`. */
  readonly isNew: boolean
  changed: boolean
}

/**
 * A drag that moves the selected shapes together, or stretches them from
 * the corner of the box around them that's opposite `anchor`.
 */
interface GroupDrag {
  readonly kind: "group"
  readonly indices: readonly number[]
  /** The shapes when the drag began. */
  readonly shapes: readonly string[]
  readonly parsed: readonly Shape[]
  readonly from: Point
  /** For a stretch, the corner that stays put, in the file's frame. */
  readonly anchor?: Point
  /** For a move, the shape pressed, to select alone if nothing moves. */
  readonly pressed?: number
  changed: boolean
}

/** A box dragged out over the picture, to select the shapes in it. */
interface MarqueeDrag {
  readonly kind: "marquee"
  readonly from: Point
  /** The selection to add to, when Shift is held. */
  readonly adding: readonly number[]
}

/**
 * A glyph with its skeleton drawn over it, whose shapes can be selected and
 * dragged: by the body to move one, or by its handles to point it, widen a
 * wedge's head, or open a Winkelhaken. With the wedge or Winkelhaken tool,
 * dragging draws a new one, from a wedge's head to its tail end or from a
 * Winkelhaken's vertex along one leg (see traceLeg). Directions snap to multiples of
 * 45° unless Alt is held. With a shape selected, the arrow keys move it, [
 * and ] turn it, and - and = shorten and lengthen it, by more with Shift.
 */
export function EditablePicture({
  text,
  shapes,
  font,
  winkelhakenAngle,
  style,
  astray,
  unclaimed,
  showGlyph = true,
  showSkeleton = true,
  lines = false,
  tool,
  selected,
  onSelect,
  drawAt,
  faded,
  onEdit,
  onUndo,
  onRedo,
  onDrawn,
  className,
}: EditablePictureProps) {
  const svg = useRef<SVGSVGElement>(null)
  const drag = useRef<Drag | undefined>(undefined)
  const glyph = glyphOutline(font, text)
  const parsed = useMemo(() => shapes.map(parseShape), [shapes])
  const outlines = parsed.map((s) => impression(s, winkelhakenAngle, style))
  const shapeClass = (i: number) =>
    chosen.includes(i)
      ? styles.selected
      : faded?.[i]
        ? styles.faded
        : astray?.[i]
          ? styles.astray
          : styles.shape
  // Fixed while editing, so the picture doesn't shift under a drag.
  const [viewBox] = useState(() => {
    const box = boundingBox([
      ...(glyph
        ? [
            { x: glyph.box.left, y: glyph.box.top },
            { x: glyph.box.right, y: glyph.box.bottom },
          ]
        : []),
      ...outlines.flat(2),
      { x: 0, y: 0 },
    ])
    return [
      box.left - MARGIN,
      box.top - MARGIN,
      box.right - box.left + 2 * MARGIN,
      box.bottom - box.top + 2 * MARGIN,
    ].join(" ")
  })
  const [marquee, setMarquee] = useState<Box>()
  const chosen = selected.filter((i) => i < parsed.length)
  const only = chosen.length === 1 ? chosen[0] : undefined
  const current = only === undefined ? undefined : parsed[only]
  // The box around the selection, in the picture's frame, where y is down.
  const group =
    chosen.length > 1
      ? boundingBox(chosen.flatMap((i) => outlines[i]?.flat() ?? []))
      : undefined

  const capture = (event: PointerEvent) => {
    event.stopPropagation()
    svg.current!.setPointerCapture(event.pointerId)
  }

  const startDrag = (
    event: PointerEvent,
    role: DragRole,
    index: number,
    shape: Shape,
    isNew = false,
  ) => {
    capture(event)
    // A shape being drawn is selected once it's there.
    if (!isNew) onSelect([index])
    drag.current = {
      kind: "shape",
      role,
      index,
      shapes,
      shape,
      from: toSkeleton(svg.current!, event),
      isNew,
      changed: false,
    }
  }

  const startDrawing = (event: PointerEvent) => {
    const at = roundPoint(toSkeleton(svg.current!, event))
    const shape: Shape =
      tool === "wedge"
        ? {
            kind: "wedge",
            start: at,
            direction: 0,
            length: 1,
            head: newHead(parsed),
          }
        : { kind: "winkelhaken", vertex: at, direction: 0, leg: DEFAULT_LEG }
    startDrag(event, "draw", drawAt ?? shapes.length, shape, true)
  }

  const startGroupDrag = (
    event: PointerEvent,
    { anchor, pressed }: { anchor?: Point; pressed?: number },
  ) => {
    capture(event)
    drag.current = {
      kind: "group",
      indices: chosen,
      shapes,
      parsed,
      from: toSkeleton(svg.current!, event),
      anchor,
      pressed,
      changed: false,
    }
  }

  const startMarquee = (event: PointerEvent) => {
    capture(event)
    const from = toSkeleton(svg.current!, event)
    drag.current = {
      kind: "marquee",
      from,
      adding: event.shiftKey ? chosen : [],
    }
    setMarquee(boxOf(from, from))
  }

  /** Selects a shape pressed, or adds or removes it with Shift or Ctrl. */
  const pressShape = (event: PointerEvent, index: number) => {
    if (event.shiftKey || event.ctrlKey || event.metaKey) {
      event.stopPropagation()
      onSelect(
        chosen.includes(index)
          ? chosen.filter((i) => i !== index)
          : [...chosen, index],
      )
    } else if (chosen.length > 1 && chosen.includes(index)) {
      startGroupDrag(event, { pressed: index })
    } else {
      startDrag(event, "move", index, parsed[index]!)
    }
  }

  const write = (d: ShapeDrag, shape: Shape) => {
    onEdit(
      d.shapes.toSpliced(d.index, d.isNew ? 0 : 1, formatShape(shape)),
      d.changed,
    )
    d.changed = true
  }

  const onPointerMove = (event: PointerEvent) => {
    const d = drag.current
    if (!d) return
    const to = toSkeleton(svg.current!, event)
    if (d.kind === "marquee") {
      setMarquee(boxOf(d.from, to))
      return
    }
    if (d.kind === "group") {
      const changed = d.anchor
        ? stretched(d.parsed, d.indices, d.anchor, d.from, to, event.shiftKey)
        : d.indices.map((i) =>
            moveShape(d.parsed[i]!, to.x - d.from.x, to.y - d.from.y),
          )
      let next = d.shapes
      d.indices.forEach((index, i) => {
        next = next.with(index, formatShape(changed[i]!))
      })
      onEdit(next, d.changed)
      d.changed = true
      return
    }
    const shape = dragged(
      d.role,
      d.shape,
      d.from,
      to,
      { snap: !event.altKey, mirror: event.shiftKey },
      winkelhakenAngle,
    )
    if (d.isNew && distance(d.from, to) < MIN_NEW_SHAPE) return
    write(d, shape)
  }

  const endDrag = () => {
    const d = drag.current
    drag.current = undefined
    if (d?.kind === "marquee") {
      setMarquee(undefined)
      if (!marquee) return
      const isPress =
        marquee.right - marquee.left < MIN_MARQUEE &&
        marquee.bottom - marquee.top < MIN_MARQUEE
      const inside = isPress
        ? []
        : parsed.flatMap((shape, i) =>
            !faded?.[i] && contains(marquee, centre(shape, winkelhakenAngle))
              ? [i]
              : [],
          )
      onSelect([...new Set([...d.adding, ...inside])])
      return
    }
    if (d?.kind === "group") {
      if (!d.changed && d.pressed !== undefined) onSelect([d.pressed])
      return
    }
    if (d?.kind !== "shape" || !d.isNew) return
    // A Winkelhaken placed without a drag opens rightwards; a wedge needs a
    // drag to say where its tail goes.
    if (!d.changed && d.shape.kind === "winkelhaken") write(d, d.shape)
    if (d.changed) {
      onSelect([d.index])
      onDrawn()
    } else {
      onSelect([])
    }
  }

  const onKeyDown = (event: KeyboardEvent) => {
    const command = event.ctrlKey || event.metaKey
    const key = event.key.toLowerCase()
    if (command && (key === "y" || (key === "z" && event.shiftKey))) {
      onRedo()
    } else if (command && key === "z") {
      onUndo()
    } else if (command && key === "a" && tool === "select") {
      onSelect(parsed.flatMap((_, i) => (faded?.[i] ? [] : [i])))
    } else if (
      event.key === "Escape" &&
      chosen.length > 0 &&
      tool === "select"
    ) {
      onSelect([])
    } else if (current && only !== undefined && !command) {
      const shape = keyed(current, event.key, event.shiftKey)
      if (!shape) return
      onEdit(shapes.with(only, formatShape(shape)), false)
    } else if (chosen.length > 1 && !command && event.key.startsWith("Arrow")) {
      let next = shapes
      for (const i of chosen) {
        const shape = keyed(parsed[i]!, event.key, event.shiftKey)
        if (shape) next = next.with(i, formatShape(shape))
      }
      onEdit(next, false)
    } else {
      return
    }
    event.preventDefault()
    event.stopPropagation()
  }

  return (
    <svg
      ref={svg}
      className={[
        tool === "select" ? styles.picture : styles.drawing,
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      viewBox={viewBox}
      tabIndex={0}
      role="application"
      aria-label="Skeleton editor"
      onPointerDown={(e) =>
        tool === "select" ? startMarquee(e) : startDrawing(e)
      }
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onKeyDown={onKeyDown}
    >
      {showGlyph && glyph && <path className={styles.ink} d={glyph.d} />}
      {showSkeleton && unclaimed && <InkPatches boxes={unclaimed} />}
      {showSkeleton &&
        !lines &&
        outlines.map((outline, i) => (
          <path
            key={i}
            className={shapeClass(i)}
            d={svgPath(outline)}
            onPointerDown={
              tool === "select" ? (e) => pressShape(e, i) : undefined
            }
          />
        ))}
      {showSkeleton &&
        lines &&
        parsed.map((shape, i) => {
          const { lines: shapeLines, points } = skeletonLines(
            shape,
            winkelhakenAngle,
          )
          const d = svgLines(shapeLines)
          return (
            <g
              key={i}
              className={[styles.lines, shapeClass(i)].join(" ")}
              onPointerDown={
                tool === "select" ? (e) => pressShape(e, i) : undefined
              }
            >
              {/* A wide, unseen stroke, so a thin line is easy to press. */}
              <path className={styles.hit} d={d} />
              <path d={d} />
              {points.map((p, j) => (
                <circle key={j} cx={p.x} cy={p.y} r={POINT_RADIUS} />
              ))}
            </g>
          )
        })}
      {showSkeleton &&
        parsed.map((shape, i) => {
          const start = shapeKeyPoints(shape, winkelhakenAngle)[0]!
          return (
            <text
              key={i}
              className={faded?.[i] ? styles.fadedNumber : styles.number}
              x={start.x}
              y={start.y}
              fontSize={NUMBER_SIZE}
            >
              {i + 1}
            </text>
          )
        })}
      {tool === "select" &&
        current &&
        only !== undefined &&
        shapeHandles(current, winkelhakenAngle).map(({ role, at }) =>
          role === "point" ? (
            <circle
              key={role}
              className={styles.handle}
              data-role={role}
              cx={at.x}
              cy={-at.y}
              r={HANDLE_RADIUS}
              onPointerDown={(e) => startDrag(e, role, only, current)}
            />
          ) : (
            // A diamond, for a handle that changes the shape's width or
            // opening rather than where it points.
            <rect
              key={role}
              className={styles.widthHandle}
              data-role={role}
              x={at.x - HANDLE_RADIUS}
              y={-at.y - HANDLE_RADIUS}
              width={2 * HANDLE_RADIUS}
              height={2 * HANDLE_RADIUS}
              transform={`rotate(45 ${at.x} ${-at.y})`}
              onPointerDown={(e) => startDrag(e, role, only, current)}
            />
          ),
        )}
      {tool === "select" && group && (
        <>
          <rect
            className={styles.group}
            x={group.left}
            y={group.top}
            width={group.right - group.left}
            height={group.bottom - group.top}
          />
          {corners(group).map(({ at, opposite }, i) => (
            <rect
              key={i}
              className={styles.corner}
              data-role="stretch"
              data-corner={i}
              x={at.x - CORNER_SIZE / 2}
              y={at.y - CORNER_SIZE / 2}
              width={CORNER_SIZE}
              height={CORNER_SIZE}
              onPointerDown={(e) =>
                startGroupDrag(e, {
                  anchor: { x: opposite.x, y: -opposite.y },
                })
              }
            />
          ))}
        </>
      )}
      {marquee && (
        <rect
          className={styles.marquee}
          x={marquee.left}
          y={-marquee.bottom}
          width={marquee.right - marquee.left}
          height={marquee.bottom - marquee.top}
        />
      )}
    </svg>
  )
}

/**
 * The head width for a new wedge: the middle one of the sign's other wedges,
 * which are usually much alike, or a typical width if it has none.
 */
function newHead(shapes: readonly Shape[]): number {
  const heads = shapes
    .flatMap((s) => (s.kind === "wedge" ? [s.head] : []))
    .toSorted((a, b) => a - b)
  return heads[Math.floor(heads.length / 2)] ?? DEFAULT_HEAD
}

/**
 * The shapes at `indices`, stretched about `anchor` by as much as a drag from
 * `from` to `to` stretches the box between `anchor` and `from`, keeping their
 * proportions with `keepAspect`. All in the file's frame.
 */
function stretched(
  shapes: readonly Shape[],
  indices: readonly number[],
  anchor: Point,
  from: Point,
  to: Point,
  keepAspect: boolean,
): Shape[] {
  const ratio = (a: number, b: number, c: number) =>
    Math.abs(b - a) < 1 ? 1 : (c - a) / (b - a)
  let sx = ratio(anchor.x, from.x, to.x)
  let sy = ratio(anchor.y, from.y, to.y)
  if (keepAspect) {
    const s = Math.max(Math.abs(sx), Math.abs(sy))
    sx = Math.sign(sx || 1) * s
    sy = Math.sign(sy || 1) * s
  }
  return indices.map((i) => stretchShape(shapes[i]!, anchor, sx, sy))
}

/** A box's corners, each with the corner opposite it, in its own frame. */
function corners({ left, right, top, bottom }: Box) {
  return [
    { at: { x: left, y: top }, opposite: { x: right, y: bottom } },
    { at: { x: right, y: top }, opposite: { x: left, y: bottom } },
    { at: { x: right, y: bottom }, opposite: { x: left, y: top } },
    { at: { x: left, y: bottom }, opposite: { x: right, y: top } },
  ]
}

/** The box between two points, in the file's frame, where y is up. */
function boxOf(a: Point, b: Point): Box {
  return boundingBox([a, b])
}

/** The middle of a shape's key points, in the file's frame. */
function centre(shape: Shape, winkelhakenAngle: number): Point {
  const box = boundingBox(shapeKeyPoints(shape, winkelhakenAngle))
  return { x: (box.left + box.right) / 2, y: -(box.top + box.bottom) / 2 }
}

function contains(box: Box, { x, y }: Point): boolean {
  return x >= box.left && x <= box.right && y >= box.top && y <= box.bottom
}

function roundPoint({ x, y }: Point): Point {
  return { x: Math.round(x), y: Math.round(y) }
}

/**
 * Where a pointer is, in the skeleton file's frame. The picture is only
 * scaled and shifted, never turned, so its screen matrix has no skew.
 */
function toSkeleton(
  svg: SVGSVGElement,
  { clientX, clientY }: PointerEvent,
): Point {
  const { a, d, e, f } = svg.getScreenCTM()!
  return { x: (clientX - e) / a, y: -(clientY - f) / d }
}
