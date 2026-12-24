import type { Font } from "opentype.js"
import { useEffect, useState } from "react"
import { unicodeNames } from "virtual:unicode"

import { codePoints } from "@/core/cuneiform"
import { Button } from "@/ui/Button/Button"

import { BatchProgress, type Progress } from "./BatchProgress"
import { isChanged } from "./compare"
import type { PartSource, SavedShapes } from "./edit/draftShapes"
import { SkeletonEditor } from "./edit/SkeletonEditor"
import { isPageKey } from "./pageKeys"
import { strokeStyle } from "./redraw/fonts"
import type { StrokeStyle } from "./redraw/impression"
import type { RedrawLimits } from "./redraw/limits"
import { RedrawView } from "./RedrawView"
import type { ReviewSign } from "./reviewSigns"
import styles from "./SignDetail.module.css"
import { signFailures, signFlags } from "./signFilters"
import type { ComparedWith } from "./useComparison"

/** Props for {@link SignDetail}. */
export interface SignDetailProps {
  sign: ReviewSign
  /** How far through the signs shown the review has got. */
  progress?: Progress
  /** What the editor can insert as a part. */
  partSources?: readonly PartSource[]
  font: Font
  winkelhakenAngle: number
  style: StrokeStyle
  limits?: RedrawLimits
  /** The version compared with, shown below when the sign has changed. */
  comparedWith?: ComparedWith
  isReviewed: boolean
  showGlyph: boolean
  showSkeleton: boolean
  /** Whether to draw the shapes as lines through their key points. */
  lines: boolean
  /** Whether the detail fills the window, with a larger picture. */
  isExpanded: boolean
  onShowGlyphChange: (show: boolean) => void
  onShowSkeletonChange: (show: boolean) => void
  onLinesChange: (lines: boolean) => void
  onExpandedChange: (expanded: boolean) => void
  /**
   * Marks the sign reviewed or not: its shapes, or those R has just saved
   * while editing.
   */
  onReviewedChange: (reviewed: boolean, shapes?: readonly string[]) => void
  /** Saves new shapes for the sign. Rejects, saying why, if it can't. */
  onSave: (saved: SavedShapes) => Promise<void>
  onPrevious: () => void
  onNext: () => void
  onClose: () => void
}

/**
 * One sign in detail: its skeleton redrawn over its glyph, and the same as
 * it was in the version compared with, if it has changed. Its shapes can be
 * edited, by dragging or as text. Give each sign its own `key`, so that an
 * edit doesn't carry over to the next sign. Expanded, it fills the window,
 * with the picture as large as fits beside the rest. E starts an edit.
 */
export function SignDetail({
  sign,
  progress,
  partSources,
  font,
  winkelhakenAngle,
  style,
  limits,
  comparedWith,
  isReviewed,
  showGlyph,
  showSkeleton,
  lines,
  isExpanded,
  onShowGlyphChange,
  onShowSkeletonChange,
  onLinesChange,
  onExpandedChange,
  onReviewedChange,
  onSave,
  onPrevious,
  onNext,
  onClose,
}: SignDetailProps) {
  const before = comparedWith && isChanged(sign) ? sign.before : undefined
  const [isEditing, setEditing] = useState(false)
  const pictureClassName = isExpanded ? styles.mainPicture : undefined
  const failures = isEditing ? [] : signFailures(sign, limits)
  const flags = isEditing ? [] : signFlags(sign, limits)

  useEffect(() => {
    if (isEditing) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "e" || !isPageKey(event)) return
      event.preventDefault()
      setEditing(true)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [isEditing])

  return (
    <section
      className={isExpanded ? styles.expanded : styles.detail}
      aria-label="Sign detail"
    >
      <header className={styles.header}>
        <h2 className={styles.title}>
          <span className={styles.glyph}>{sign.text}</span>{" "}
          {sign.name ?? "Not in OSL"}
        </h2>
        <p className={styles.codePoints}>
          {[codePoints(sign.text), unicodeNames[sign.text]]
            .filter(Boolean)
            .join(" ")}
          {sign.group === "deprecated" && (
            <>
              <br />
              Deprecated in OSL
            </>
          )}
        </p>
      </header>
      {progress && <BatchProgress progress={progress} />}

      <div className={styles.layers}>
        <label>
          <input
            type="checkbox"
            checked={showGlyph}
            onChange={(e) => onShowGlyphChange(e.target.checked)}
          />{" "}
          Glyph (G)
        </label>
        <label>
          <input
            type="checkbox"
            checked={showSkeleton}
            onChange={(e) => onShowSkeletonChange(e.target.checked)}
          />{" "}
          Skeleton (S)
        </label>
        <label>
          <input
            type="checkbox"
            checked={lines}
            onChange={(e) => onLinesChange(e.target.checked)}
          />{" "}
          Lines (L)
        </label>
        <label>
          <input
            type="checkbox"
            checked={isExpanded}
            onChange={(e) => onExpandedChange(e.target.checked)}
          />{" "}
          Full window (F)
        </label>
      </div>

      {isEditing ? (
        <SkeletonEditor
          text={sign.text}
          name={sign.name}
          shapes={sign.shapes}
          parts={sign.parts}
          partSources={partSources}
          font={font}
          winkelhakenAngle={winkelhakenAngle}
          style={style}
          limits={limits}
          others={before?.shapes}
          showGlyph={showGlyph}
          showSkeleton={showSkeleton}
          lines={lines}
          pictureClassName={pictureClassName}
          onSave={onSave}
          onDone={() => setEditing(false)}
          onReviewed={(shapes) => onReviewedChange(true, shapes)}
        />
      ) : (
        <>
          <RedrawView
            text={sign.text}
            shapes={sign.shapes}
            font={font}
            winkelhakenAngle={winkelhakenAngle}
            style={style}
            limits={limits}
            parts={sign.parts}
            others={before?.shapes}
            unmatched="new"
            showGlyph={showGlyph}
            showSkeleton={showSkeleton}
            lines={lines}
            pictureClassName={pictureClassName}
          />
          <div>
            <Button onPress={() => setEditing(true)}>
              {sign.shapes ? "Edit shapes (E)" : "Add shapes (E)"}
            </Button>
          </div>
        </>
      )}
      {failures.length > 0 && (
        <ul className={styles.flags} aria-label="Fails the data test">
          {failures.map((failure) => (
            <li key={failure}>{failure}</li>
          ))}
        </ul>
      )}
      {flags.length > 0 && (
        <ul className={styles.flags} aria-label="Flags">
          {flags.map((flag) => (
            <li key={flag}>{flag}</li>
          ))}
        </ul>
      )}
      {sign.comments && <p>{sign.comments}</p>}

      {comparedWith && before && (
        <>
          <h3 className={styles.subtitle}>
            Before{before.glyphChanged && ", in the old font"}
          </h3>
          <RedrawView
            text={sign.text}
            shapes={before.shapes}
            font={comparedWith.font}
            winkelhakenAngle={comparedWith.winkelhakenAngle}
            style={strokeStyle(comparedWith.skeletonFont, sign.text)}
            others={sign.shapes}
            unmatched="removed"
            showGlyph={showGlyph}
            showSkeleton={showSkeleton}
            lines={lines}
          />
        </>
      )}

      <div className={styles.actions}>
        {sign.shapes && (
          <label>
            <input
              type="checkbox"
              checked={isReviewed}
              onChange={(e) => onReviewedChange(e.target.checked)}
            />{" "}
            Reviewed (R)
          </label>
        )}
        <Button onPress={onPrevious}>Previous (←)</Button>
        <Button onPress={onNext}>Next (→)</Button>
        <Button onPress={onClose}>Close (Esc)</Button>
      </div>
    </section>
  )
}
