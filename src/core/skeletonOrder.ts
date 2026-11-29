/**
 * The order of templates, entries, parts and shapes in a skeleton file, which
 * docs/skeleton-format.md fixes so that a tool rewriting a file changes only
 * what it must.
 */
// The Vite config loads this file, through the review page's save endpoint,
// so this import names its file in full.
import { isTemplateUse } from "./skeletonParts.ts"
import type {
  SkeletonEntry,
  SkeletonFile,
  SkeletonPart,
  SkeletonTemplate,
} from "./types"

/**
 * Compares two entries' texts one code point at a time, so a sign comes
 * before the ligatures that start with it. JavaScript's default string sort
 * compares UTF-16 code units instead, which puts U+12000 before U+E000.
 */
export function compareTexts(a: string, b: string): number {
  return compareSequences(codePoints(a), codePoints(b))
}

/**
 * Compares two shapes by x, then y, then the rest of the shape token by
 * token: the op as text and the numbers as numbers.
 */
export function compareShapes(a: string, b: string): number {
  const [opA, ...numbersA] = tokens(a)
  const [opB, ...numbersB] = tokens(b)
  const [xA = 0, yA = 0, ...restA] = numbersA
  const [xB = 0, yB = 0, ...restB] = numbersB
  return (
    xA - xB ||
    yA - yB ||
    opA.localeCompare(opB) ||
    compareSequences(restA, restB)
  )
}

/**
 * A skeleton file with its templates, entries, parts and shapes in order.
 * Entries with the same text keep their order in the file.
 */
export function sortSkeletonFile(file: SkeletonFile): SkeletonFile {
  const sorted = {
    ...file,
    skeletons: file.skeletons
      .map(sortEntry)
      .toSorted((a, b) => compareTexts(a.text, b.text)),
  }
  return file.templates === undefined
    ? sorted
    : {
        ...sorted,
        templates: file.templates
          .map(sortTemplate)
          .toSorted((a, b) => compareTexts(a.name, b.name)),
      }
}

/**
 * Compares two of an entry's parts: templates it uses come first, by name,
 * then groups of its own shapes, by their first shape. Expects each group's
 * shapes to be in order already.
 */
export function compareParts(a: SkeletonPart, b: SkeletonPart): number {
  if (isTemplateUse(a)) {
    return isTemplateUse(b) ? compareTexts(a.use, b.use) : -1
  }
  if (isTemplateUse(b)) return 1
  return compareShapes(a.shapes[0] ?? "", b.shapes[0] ?? "")
}

/** An entry with its shapes and parts in order. */
function sortEntry(entry: SkeletonEntry): SkeletonEntry {
  const { shapes, parts } = entry
  return {
    ...entry,
    ...(shapes && { shapes: shapes.toSorted(compareShapes) }),
    ...(parts && { parts: parts.map(sortPart).toSorted(compareParts) }),
  }
}

/** A part with its own shapes, if any, in order. */
function sortPart(part: SkeletonPart): SkeletonPart {
  return isTemplateUse(part)
    ? part
    : { ...part, shapes: part.shapes.toSorted(compareShapes) }
}

/** A template with its shapes in order. */
function sortTemplate(template: SkeletonTemplate): SkeletonTemplate {
  return { ...template, shapes: template.shapes.toSorted(compareShapes) }
}

/** A shape's op, then its numbers. */
function tokens(shape: string): [string, ...number[]] {
  const [op = "", ...numbers] = shape.split(" ")
  return [op, ...numbers.map(Number)]
}

/** Compares two lists item by item; a list sorts before any that it starts. */
function compareSequences(a: readonly number[], b: readonly number[]): number {
  const differs = a.findIndex((n, i) => i < b.length && n !== b[i])
  return differs >= 0 ? a[differs]! - b[differs]! : a.length - b.length
}

/** A text's code points. */
function codePoints(text: string): number[] {
  return [...text].map((c) => c.codePointAt(0)!)
}
