import type { Font } from "opentype.js"
import { useMemo } from "react"

import { parseShape } from "@/core/skeleton"

import {
  EditablePicture,
  type EditablePictureProps,
} from "./edit/EditablePicture"
import { glyph as readGlyph } from "./redraw/glyphs"
import type { StrokeStyle } from "./redraw/impression"
import type { RedrawLimits } from "./redraw/limits"
import { redraw } from "./redraw/redraw"
import styles from "./RedrawView.module.css"
import type { ReviewPart } from "./reviewSigns"
import { SkeletonPicture } from "./SkeletonPicture"

/** Props for {@link RedrawView}. */
export interface RedrawViewProps {
  text: string
  shapes: readonly string[] | undefined
  font: Font
  winkelhakenAngle: number
  style: StrokeStyle
  limits?: RedrawLimits
  /** The sign's parts, to score each one, while its shapes are as saved. */
  parts?: readonly ReviewPart[]
  /**
   * Shapes to compare with: any of `shapes` not among them is marked with
   * `unmatched`, such as "new".
   */
  others?: readonly string[]
  unmatched?: string
  showGlyph?: boolean
  showSkeleton?: boolean
  /** Whether to draw the shapes as lines through their key points. */
  lines?: boolean
  /** How to edit the shapes, to draw them so they can be dragged. */
  edit?: PictureEdit
  /** A class for the picture, to size or place it. */
  pictureClassName?: string
}

/** How {@link RedrawView} lets its shapes be edited. */
export type PictureEdit = Pick<
  EditablePictureProps,
  | "tool"
  | "selected"
  | "onSelect"
  | "drawAt"
  | "faded"
  | "onEdit"
  | "onUndo"
  | "onRedo"
  | "onDrawn"
>

/**
 * A skeleton redrawn over its glyph, with each shape numbered at its start,
 * and the redraw check's scores for it and each of its shapes. Given `edit`,
 * the shapes can be dragged, and selected in the picture or the list, where
 * Shift-click or Ctrl-click adds a shape to the selection or takes it out.
 */
export function RedrawView({
  text,
  shapes,
  font,
  winkelhakenAngle,
  style,
  limits,
  parts,
  others,
  unmatched,
  showGlyph,
  showSkeleton,
  lines,
  edit,
  pictureClassName,
}: RedrawViewProps) {
  const parsed = useMemo(() => (shapes ?? []).map(parseShape), [shapes])
  const glyph = useMemo(() => readGlyph(font, text), [font, text])
  const score = useMemo(
    () =>
      glyph && parsed.length > 0
        ? redraw(
            glyph,
            parsed,
            winkelhakenAngle,
            style,
            parts?.map((part) => part.shapes),
          )
        : undefined,
    [glyph, parsed, winkelhakenAngle, style, parts],
  )

  if (!shapes && !edit) return <p>No skeleton.</p>
  if (!glyph) return <p>The font has no glyph for this sign.</p>
  const astray =
    limits && score?.shapesOutside.map((o) => o > limits.shapeOutside)
  const unclaimed = score?.unclaimed.map((patch) => patch.box)

  return (
    <>
      {edit ? (
        <EditablePicture
          text={text}
          shapes={shapes ?? []}
          font={font}
          winkelhakenAngle={winkelhakenAngle}
          style={style}
          astray={astray}
          unclaimed={unclaimed}
          showGlyph={showGlyph}
          showSkeleton={showSkeleton}
          lines={lines}
          className={pictureClassName}
          {...edit}
        />
      ) : (
        <SkeletonPicture
          className={[styles.picture, pictureClassName]
            .filter(Boolean)
            .join(" ")}
          text={text}
          shapes={shapes}
          font={font}
          winkelhakenAngle={winkelhakenAngle}
          style={style}
          astray={astray}
          unclaimed={unclaimed}
          showGlyph={showGlyph}
          showSkeleton={showSkeleton}
          lines={lines}
          numbered
        />
      )}

      {score && shapes && (
        <>
          <p className={styles.scores}>
            Overlap {score.overlap.toFixed(3)} · missed {percent(score.missed)}{" "}
            · outside {percent(score.outside)}
            {score.unclaimed.length > 0 &&
              ` · unclaimed ${Math.round(score.unclaimed.reduce((sum, p) => sum + p.area, 0))} sq units`}
          </p>
          {parts && (
            <p className={styles.scores}>
              {parts
                .map(
                  (part, i) =>
                    `${part.label} ${score.partsOverlap[i]?.toFixed(3) ?? "–"}`,
                )
                .join(" · ")}
            </p>
          )}

          <table className={styles.shapes}>
            <thead>
              <tr>
                <th scope="col">#</th>
                <th scope="col">Shape</th>
                <th scope="col">Outside the ink</th>
              </tr>
            </thead>
            {shapeGroups(shapes.length, parts).map(({ label, indices }, g) => (
              <tbody key={g}>
                {label !== undefined && (
                  <tr>
                    <th scope="rowgroup" colSpan={3} className={styles.part}>
                      {label}
                    </th>
                  </tr>
                )}
                {indices.map((i) => {
                  const shape = shapes[i]!
                  const outside = score.shapesOutside[i] ?? 0
                  const isAstray =
                    limits !== undefined && outside > limits.shapeOutside
                  const isUnmatched =
                    others !== undefined && !others.includes(shape)
                  return (
                    <tr
                      key={i}
                      className={
                        edit?.selected.includes(i)
                          ? styles.selected
                          : edit?.faded?.[i]
                            ? styles.faded
                            : isAstray
                              ? styles.astray
                              : undefined
                      }
                      onClick={
                        edit &&
                        ((event) =>
                          edit.onSelect(
                            !(event.shiftKey || event.ctrlKey || event.metaKey)
                              ? [i]
                              : edit.selected.includes(i)
                                ? edit.selected.filter((j) => j !== i)
                                : [...edit.selected, i],
                          ))
                      }
                    >
                      <td>{i + 1}</td>
                      <td>
                        <code>{shape}</code>
                        {isUnmatched && (
                          <span className={styles.unmatched}> {unmatched}</span>
                        )}
                      </td>
                      <td>{percent(outside)}</td>
                    </tr>
                  )
                })}
              </tbody>
            ))}
          </table>
        </>
      )}
    </>
  )
}

/**
 * The shapes' indices in table order: each part's under its label, then the
 * rest, under "own" if there are any parts, as the editor's text heads them.
 */
function shapeGroups(
  count: number,
  parts: readonly ReviewPart[] = [],
): { label?: string; indices: readonly number[] }[] {
  const inParts = new Set(parts.flatMap((part) => part.shapes))
  const own = Array.from({ length: count }, (_, i) => i).filter(
    (i) => !inParts.has(i),
  )
  if (parts.length === 0) return [{ indices: own }]
  return [
    ...parts.map((part) => ({ label: part.label, indices: part.shapes })),
    ...(own.length > 0 ? [{ label: "own", indices: own }] : []),
  ]
}

function percent(fraction: number): string {
  return `${Math.round(fraction * 100)}%`
}
