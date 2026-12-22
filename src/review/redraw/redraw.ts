/**
 * The redraw check: a skeleton drawn back in its font's style and compared
 * with the font's glyph, pixel by pixel. See docs/review-tooling.md.
 */
import type { Shape } from "@/core/skeleton"
import { boundingBox, type Box, type Polygon } from "@/lib/geometry"

import type { Glyph } from "./glyphs"
import { impression, type StrokeStyle } from "./impression"

/** Pixels per skeleton unit: 2 makes a glyph about 200 pixels across. */
const SCALE = 2

/** A pixel counts as covered when it's at least half filled. */
const COVERED = 128

/**
 * How far off the ink, in skeleton units, a shape may stray before it counts
 * as outside: half a unit, as skeletons round their numbers to whole units.
 * On a small stroke in a part of a compound, which the font draws only a unit
 * or two wide, that rounding alone can put much of the shape off the ink.
 */
const ROUNDING = 0.5

/**
 * How far from every shape, in skeleton units, ink must be to count as
 * unclaimed: far enough that a shape drawn a little narrower than the font
 * draws it doesn't leave any.
 */
const UNCLAIMED_DISTANCE = 1.5

/**
 * The smallest patch of unclaimed ink worth reporting, in square units,
 * once half a unit is trimmed from its edges, which leaves nothing of a
 * thin sliver along a stroke. A stroke left out of a skeleton almost always
 * leaves more, even in a small part of a compound.
 */
const UNCLAIMED_AREA = 8

/** How well a skeleton, drawn back, covers its glyph, each from 0 to 1. */
export interface RedrawScore {
  /** The area both cover, over the area either covers: 1 is a perfect fit. */
  readonly overlap: number
  /** The fraction of the glyph's ink that the skeleton leaves uncovered. */
  readonly missed: number
  /** The fraction of the drawn skeleton that lies outside the ink. */
  readonly outside: number
  /**
   * For each shape, the fraction of it that lies outside the ink, allowing
   * for skeletons' rounding to whole units.
   */
  readonly shapesOutside: readonly number[]
  /**
   * Patches of ink that no shape comes near, such as a stroke the skeleton
   * leaves out, largest first.
   */
  readonly unclaimed: readonly InkPatch[]
  /**
   * For each part asked about, the overlap within the box around its
   * shapes, of the ink there and everything drawn there: low when the part
   * is out of place, however little of the whole sign it is.
   */
  readonly partsOverlap: readonly number[]
}

/** A patch of a glyph's ink, in skeleton units. */
export interface InkPatch {
  /** The box around the patch. */
  readonly box: Box
  /** Its area, in square units, after trimming half a unit from its edges. */
  readonly area: number
}

/**
 * Draws `shapes` in `style`, and scores them against `glyph`, and also each
 * of `parts`, given as the indices of its shapes. Drawing uses
 * `OffscreenCanvas`, which tests provide in Node: see test/setup.ts.
 */
export function redraw(
  glyph: Glyph,
  shapes: readonly Shape[],
  winkelhakenAngle: number,
  style: StrokeStyle,
  parts: readonly (readonly number[])[] = [],
): RedrawScore {
  const impressions = shapes.map((shape) =>
    impression(shape, winkelhakenAngle, style),
  )
  const box = padded(
    boundingBox([
      { x: glyph.box.left, y: glyph.box.top },
      { x: glyph.box.right, y: glyph.box.bottom },
      ...impressions.flat(2),
    ]),
  )

  const canvas = new Canvas(box)
  const ink = canvas.rasterize((context) => {
    // Six decimal places keep the outline to a millionth of a unit.
    context.fill(new Path2D(glyph.path.toPathData(6)))
  })
  // The ink with a margin all round, for judging single shapes.
  const nearInk = canvas.rasterize((context) => {
    const outline = new Path2D(glyph.path.toPathData(6))
    context.fill(outline)
    context.lineWidth = 2 * ROUNDING
    context.lineJoin = "round"
    context.stroke(outline)
  })
  const drawn = canvas.rasterize((context) => fill(context, impressions.flat()))
  // Everything drawn, with a margin all round, for finding ink far from it.
  const nearDrawn = canvas.rasterize((context) => {
    fill(context, impressions.flat())
    context.lineWidth = 2 * UNCLAIMED_DISTANCE
    context.lineJoin = "round"
    context.stroke()
  })
  const both = count(ink, drawn)
  const inkArea = count(ink)
  const drawnArea = count(drawn)

  return {
    overlap: both / Math.max(1, inkArea + drawnArea - both),
    missed: 1 - both / Math.max(1, inkArea),
    outside: 1 - both / Math.max(1, drawnArea),
    shapesOutside: impressions.map((rings) => {
      const shape = canvas.rasterize(
        (context) => fill(context, rings),
        boundingBox(rings.flat()),
      )
      return 1 - count(shape, nearInk) / Math.max(1, count(shape))
    }),
    unclaimed: patches(trimmed(ink, nearDrawn)),
    partsOverlap: parts.map((indices) => {
      const within = boundingBox(
        indices.flatMap((i) => impressions[i]?.flat() ?? []),
      )
      const inkThere = count(ink, undefined, within)
      const drawnThere = count(drawn, undefined, within)
      const bothThere = count(ink, drawn, within)
      return bothThere / Math.max(1, inkThere + drawnThere - bothThere)
    }),
  }
}

/**
 * Scores shapes against `glyph` by their overlap alone, as {@link redraw}
 * does, for shapes drawn within `within`: much quicker than redraw for trying
 * the same shapes in many places, as the glyph is drawn only once.
 */
export function overlapScorer(
  glyph: Glyph,
  winkelhakenAngle: number,
  style: StrokeStyle,
  within: Box,
): (shapes: readonly Shape[]) => number {
  const canvas = new Canvas(
    padded(
      boundingBox([
        { x: glyph.box.left, y: glyph.box.top },
        { x: glyph.box.right, y: glyph.box.bottom },
        { x: within.left, y: within.top },
        { x: within.right, y: within.bottom },
      ]),
    ),
  )
  const ink = canvas.rasterize((context) => {
    context.fill(new Path2D(glyph.path.toPathData(6)))
  })
  const inkArea = count(ink)
  return (shapes) => {
    const impressions = shapes.map((shape) =>
      impression(shape, winkelhakenAngle, style),
    )
    const drawn = canvas.rasterize((context) =>
      fill(context, impressions.flat()),
    )
    const both = count(ink, drawn)
    return both / Math.max(1, inkArea + count(drawn) - both)
  }
}

/**
 * Pixels over a box in skeleton units, `SCALE` to the unit, row by row from
 * the top, as a canvas gives them: four bytes to a pixel, the last of them
 * how much of it is filled.
 */
interface Raster {
  readonly box: Box
  readonly width: number
  readonly height: number
  readonly rgba: Uint8ClampedArray
}

type Context = CanvasPath & CanvasDrawPath & CanvasPathDrawingStyles

/** One canvas over a box in skeleton units, drawn on again and again. */
class Canvas {
  private readonly width: number
  private readonly height: number
  private readonly context: OffscreenCanvasRenderingContext2D

  constructor(private readonly box: Box) {
    this.width = Math.ceil((box.right - box.left) * SCALE)
    this.height = Math.ceil((box.bottom - box.top) * SCALE)
    this.context = new OffscreenCanvas(this.width, this.height).getContext(
      "2d",
      {
        willReadFrequently: true,
      },
    )!
    this.context.fillStyle = "black"
    this.context.strokeStyle = "black"
  }

  /**
   * The pixels covered by what `draw` draws in skeleton units, within
   * `within` if given, or else the whole box. The result keeps the canvas's
   * grid, so its pixels line up with other rasters from the same canvas.
   */
  rasterize(draw: (context: Context) => void, within?: Box): Raster {
    const { box, context } = this
    context.setTransform(1, 0, 0, 1, 0, 0)
    context.clearRect(0, 0, this.width, this.height)
    context.setTransform(
      SCALE,
      0,
      0,
      SCALE,
      -box.left * SCALE,
      -box.top * SCALE,
    )
    draw(context)

    const column = (x: number) => (x - box.left) * SCALE
    const row = (y: number) => (y - box.top) * SCALE
    const left = within ? Math.max(0, Math.floor(column(within.left))) : 0
    const top = within ? Math.max(0, Math.floor(row(within.top))) : 0
    const right = within
      ? Math.min(this.width, Math.ceil(column(within.right)))
      : this.width
    const bottom = within
      ? Math.min(this.height, Math.ceil(row(within.bottom)))
      : this.height
    const width = right - left
    const height = bottom - top

    return {
      box: {
        left: box.left + left / SCALE,
        top: box.top + top / SCALE,
        right: box.left + right / SCALE,
        bottom: box.top + bottom / SCALE,
      },
      width,
      height,
      rgba: context.getImageData(left, top, width, height).data,
    }
  }
}

/** Fills polygons together, by the nonzero rule, as fonts fill outlines. */
function fill(context: Context, polygons: readonly Polygon[]): void {
  context.beginPath()
  for (const [first, ...rest] of polygons) {
    if (!first) continue
    context.moveTo(first.x, first.y)
    for (const p of rest) context.lineTo(p.x, p.y)
    context.closePath()
  }
  context.fill()
}

/**
 * How many pixels are covered in `a`, or in both `a` and `b` when given,
 * within `within` if given. The rasters must come from the same canvas, and
 * `b` must hold all of `a`.
 */
function count(a: Raster, b?: Raster, within?: Box): number {
  const dx = b ? Math.round((a.box.left - b.box.left) * SCALE) : 0
  const dy = b ? Math.round((a.box.top - b.box.top) * SCALE) : 0
  const column = (x: number) => Math.round((x - a.box.left) * SCALE)
  const row = (y: number) => Math.round((y - a.box.top) * SCALE)
  const left = within ? Math.max(0, column(within.left)) : 0
  const right = within ? Math.min(a.width, column(within.right)) : a.width
  const top = within ? Math.max(0, row(within.top)) : 0
  const bottom = within ? Math.min(a.height, row(within.bottom)) : a.height
  let total = 0
  for (let y = top; y < bottom; y++) {
    // The alpha bytes of the row's first pixel in `a`, and below it in `b`.
    let i = 4 * (y * a.width + left) + 3
    let j = b ? 4 * ((y + dy) * b.width + dx + left) + 3 : 0
    for (let x = left; x < right; x++, i += 4, j += 4) {
      if (a.rgba[i]! >= COVERED && (!b || b.rgba[j]! >= COVERED)) total++
    }
  }
  return total
}

/** Which pixels of a raster are set, row by row, and over what box. */
interface Mask {
  readonly box: Box
  readonly width: number
  readonly height: number
  readonly set: Uint8Array
}

/**
 * The pixels covered in `a` but not in `b`, less those within a pixel, half
 * a unit, of any that aren't: what's left of the ink outside `b` once thin
 * slivers are gone. The rasters must come from the same canvas, with the
 * same box.
 */
function trimmed(a: Raster, b: Raster): Mask {
  const { width, height } = a
  const isSet = (i: number) =>
    a.rgba[4 * i + 3]! >= COVERED && b.rgba[4 * i + 3]! < COVERED
  const set = new Uint8Array(width * height)
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x
      set[i] = Number(
        isSet(i) &&
          isSet(i - 1) &&
          isSet(i + 1) &&
          isSet(i - width) &&
          isSet(i + width),
      )
    }
  }
  return { box: a.box, width, height, set }
}

/**
 * The patches of a mask's set pixels, each joined edge to edge, of at least
 * {@link UNCLAIMED_AREA}, largest first. Each box is widened by the half
 * unit {@link trimmed} took off.
 */
function patches(mask: Mask): InkPatch[] {
  const { box, width, height, set } = mask
  const found: InkPatch[] = []
  const seen = new Uint8Array(width * height)
  for (let start = 0; start < set.length; start++) {
    if (!set[start] || seen[start]) continue
    seen[start] = 1
    const stack = [start]
    let pixels = 0
    let left = width
    let right = 0
    let top = height
    let bottom = 0
    while (stack.length > 0) {
      const i = stack.pop()!
      const x = i % width
      const y = (i - x) / width
      pixels++
      left = Math.min(left, x)
      right = Math.max(right, x + 1)
      top = Math.min(top, y)
      bottom = Math.max(bottom, y + 1)
      // Trimming leaves the outermost pixels unset, so no neighbour wraps.
      for (const j of [i - 1, i + 1, i - width, i + width]) {
        if (set[j] && !seen[j]) {
          seen[j] = 1
          stack.push(j)
        }
      }
    }
    const area = pixels / (SCALE * SCALE)
    if (area < UNCLAIMED_AREA) continue
    found.push({
      box: {
        left: box.left + (left - 1) / SCALE,
        right: box.left + (right + 1) / SCALE,
        top: box.top + (top - 1) / SCALE,
        bottom: box.top + (bottom + 1) / SCALE,
      },
      area,
    })
  }
  return found.sort((p, q) => q.area - p.area)
}

/** `box` with a pixel's margin all round, so no outline lies on its edge. */
function padded(box: Box): Box {
  const margin = 1 / SCALE
  return {
    left: box.left - margin,
    right: box.right + margin,
    top: box.top - margin,
    bottom: box.bottom + margin,
  }
}
