import type { Font } from "opentype.js"
import { useMemo } from "react"

import { parseShape, shapeKeyPoints } from "@/core/skeleton"
import { boundingBox, type Box, type Point } from "@/lib/geometry"

import { glyphOutline } from "./glyphOutline"
import { InkPatches } from "./InkPatches"
import { impression, type StrokeStyle } from "./redraw/impression"
import { skeletonLines } from "./skeletonLines"
import styles from "./SkeletonPicture.module.css"
import { svgLines, svgPath } from "./svgPath"

/** A version of a sign to draw dashed over it, to show what has changed. */
export interface PictureBefore {
  readonly shapes: readonly string[]
  readonly winkelhakenAngle: number
  readonly style: StrokeStyle
  /** The font to draw the glyph from, when it was drawn differently. */
  readonly font?: Font
}

/** Props for {@link SkeletonPicture}. */
export interface SkeletonPictureProps {
  text: string
  shapes: readonly string[] | undefined
  font: Font
  winkelhakenAngle: number
  style: StrokeStyle
  /** Which shapes to pick out as too far off the ink, by index. */
  astray?: readonly boolean[]
  /** Boxes around ink that no shape covers, to pick out with the skeleton. */
  unclaimed?: readonly Box[]
  before?: PictureBefore
  showGlyph?: boolean
  showSkeleton?: boolean
  /**
   * Whether to draw the shapes as lines through their key points, as the
   * skeleton describes them, rather than as the font draws its strokes.
   */
  lines?: boolean
  /** Whether to number each shape at its start. */
  numbered?: boolean
  className?: string
}

/** Margin around a glyph, in skeleton units. */
const MARGIN = 4

/** The height of the shape numbers, in skeleton units. */
const NUMBER_SIZE = 6

/** The radius of a key point's dot, in skeleton units. */
const POINT_RADIUS = 0.8

/**
 * A glyph with its skeleton drawn over it, in the font's stroke style or as
 * lines.
 */
export function SkeletonPicture({
  text,
  shapes,
  font,
  winkelhakenAngle,
  style,
  astray,
  unclaimed,
  before,
  showGlyph = true,
  showSkeleton = true,
  lines = false,
  numbered = false,
  className,
}: SkeletonPictureProps) {
  const picture = useMemo(() => {
    const glyph = glyphOutline(font, text)
    const parsed = (shapes ?? []).map(parseShape)
    const outlines = parsed.map((s) => impression(s, winkelhakenAngle, style))
    const shapeLines = parsed.map((s) => skeletonLines(s, winkelhakenAngle))
    const starts = parsed.map((s) => shapeKeyPoints(s, winkelhakenAngle)[0]!)
    const beforeGlyph = before?.font && glyphOutline(before.font, text)
    const beforeShapes = (before?.shapes ?? []).map(parseShape)
    const beforeOutlines = beforeShapes.map((s) =>
      impression(s, before!.winkelhakenAngle, before!.style),
    )
    const beforeLines = beforeShapes.map(
      (s) => skeletonLines(s, before!.winkelhakenAngle).lines,
    )
    const all = [
      ...boxCorners(glyph?.box),
      ...boxCorners(beforeGlyph?.box),
      ...outlines.flat(),
      ...beforeOutlines.flat(),
    ]
    const box = all.length > 0 ? boundingBox(all) : undefined
    const viewBox = box
      ? [
          box.left - MARGIN,
          box.top - MARGIN,
          box.right - box.left + 2 * MARGIN,
          box.bottom - box.top + 2 * MARGIN,
        ].join(" ")
      : "0 -100 100 100"
    return {
      glyph,
      outlines,
      shapeLines,
      starts,
      beforeGlyph,
      beforeOutlines,
      beforeLines,
      viewBox,
    }
  }, [font, text, shapes, winkelhakenAngle, style, before])

  return (
    <svg
      className={[styles.picture, className].filter(Boolean).join(" ")}
      viewBox={picture.viewBox}
      aria-hidden="true"
    >
      {showGlyph && picture.glyph && (
        <path className={styles.ink} d={picture.glyph.d} />
      )}
      {showSkeleton &&
        !lines &&
        picture.outlines.map((outline, i) => (
          <path
            key={i}
            className={astray?.[i] ? styles.astray : styles.shape}
            d={svgPath([outline])}
          />
        ))}
      {showSkeleton &&
        lines &&
        picture.shapeLines.map(({ lines: shapeLines, points }, i) => (
          <g
            key={i}
            className={astray?.[i] ? styles.astrayLines : styles.lines}
          >
            <path d={svgLines(shapeLines)} />
            {points.map((p, j) => (
              <circle key={j} cx={p.x} cy={p.y} r={POINT_RADIUS} />
            ))}
          </g>
        ))}
      {showSkeleton && unclaimed && <InkPatches boxes={unclaimed} />}
      {picture.beforeGlyph && (
        <path className={styles.before} d={picture.beforeGlyph.d} />
      )}
      {lines
        ? picture.beforeLines.map((beforeLines, i) => (
            <path key={i} className={styles.before} d={svgLines(beforeLines)} />
          ))
        : picture.beforeOutlines.map((outline, i) => (
            <path key={i} className={styles.before} d={svgPath([outline])} />
          ))}
      {numbered &&
        showSkeleton &&
        picture.starts.map((start, i) => (
          <text
            key={i}
            className={styles.number}
            x={start.x}
            y={start.y}
            fontSize={NUMBER_SIZE}
          >
            {i + 1}
          </text>
        ))}
    </svg>
  )
}

/** A box's top-left and bottom-right corners, or none for no box. */
function boxCorners(box: Box | undefined): Point[] {
  return box
    ? [
        { x: box.left, y: box.top },
        { x: box.right, y: box.bottom },
      ]
    : []
}
