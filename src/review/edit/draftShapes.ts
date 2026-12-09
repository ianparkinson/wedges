import { parseShape } from "@/core/skeleton"

/**
 * What a part of a sign holds, as a heading line names it in the text: a
 * template the sign uses, as "# template URU frame", or a group of its own
 * shapes, as "# from 𒄀" or "# group".
 */
export type PartHead =
  | { readonly kind: "template"; readonly name: string }
  | { readonly kind: "group"; readonly from?: string }

/** Shapes that can be inserted into a sign as a part, such as a template's. */
export interface PartSource {
  /** What to choose it by, such as "template URU frame" or "𒄀 GI". */
  readonly label: string
  /** For a sign, its OSL name, such as GA₂. */
  readonly name?: string
  /** The heading the part is inserted under. */
  readonly head: PartHead
  readonly shapes: readonly string[]
}

/** A part of the sign, and which of its shapes are the part's, by index. */
export interface DraftPart {
  readonly head: PartHead
  readonly shapes: readonly number[]
}

/** Shapes typed one to a line, in parts, as far as they can be read. */
export interface DraftShapes {
  /**
   * The lines that are shapes, with single spaces: each part's in turn, then
   * the sign's own, the shapes in no part.
   */
  readonly shapes: readonly string[]
  /** The sign's parts, in order. */
  readonly parts: readonly DraftPart[]
  /** A message for each line that isn't a shape, such as "Line 2: w 1 2". */
  readonly problems: readonly string[]
}

/** The heading line that starts the sign's own shapes, after its parts. */
const OWN = "# own"

/**
 * Reads shapes typed one to a line, skipping blank lines. A line starting
 * with # starts a part, or with "# own" the sign's own shapes, which are
 * also those before the first heading.
 */
export function draftShapes(text: string): DraftShapes {
  const own: string[] = []
  const parts: { head: PartHead; shapes: string[] }[] = []
  const problems: string[] = []
  let current = own
  text.split("\n").forEach((line, i) => {
    const tidy = line.trim().split(/\s+/).join(" ")
    if (!tidy) return
    if (tidy.startsWith("#")) {
      const head = tidy === OWN ? "own" : readHead(tidy)
      if (head === "own") {
        current = own
      } else if (head) {
        current = []
        parts.push({ head, shapes: current })
      } else {
        problems.push(`Line ${i + 1}: ${tidy}`)
      }
    } else if (isShape(tidy)) {
      current.push(tidy)
    } else {
      problems.push(`Line ${i + 1}: ${tidy}`)
    }
  })

  let next = 0
  const numbered = parts.map(({ head, shapes }) => ({
    head,
    shapes: shapes.map(() => next++),
  }))
  return {
    shapes: [...parts.flatMap((p) => p.shapes), ...own],
    parts: numbered,
    problems,
  }
}

/**
 * The text for shapes in parts, one to a line: each part under its heading,
 * then the shapes in no part, under "# own" if there are any parts. Reading
 * it with {@link draftShapes} gives the parts back, with their shapes
 * numbered in that order.
 */
export function formatDraft(
  shapes: readonly string[],
  parts: readonly DraftPart[],
): string {
  const inParts = new Set(parts.flatMap((p) => p.shapes))
  const own = shapes.filter((_, i) => !inParts.has(i))
  if (parts.length === 0) return own.join("\n")
  return [
    ...parts.flatMap(({ head, shapes: indices }) => [
      headLine(head),
      ...indices.flatMap((i) => shapes[i] ?? []),
    ]),
    OWN,
    ...own,
  ].join("\n")
}

/** The heading line for a part. */
function headLine(head: PartHead): string {
  switch (head.kind) {
    case "template":
      return `# template ${head.name}`
    case "group":
      return head.from === undefined ? "# group" : `# from ${head.from}`
  }
}

/** What a heading line names, or undefined if it isn't one. */
function readHead(line: string): PartHead | undefined {
  const [, word = "", rest = ""] = /^#\s*(\S*)\s*(.*)$/.exec(line) ?? []
  switch (word) {
    case "template":
      return rest ? { kind: "template", name: rest } : undefined
    case "from":
      return rest ? { kind: "group", from: rest } : undefined
    case "group":
      return rest ? undefined : { kind: "group" }
    default:
      return undefined
  }
}

function isShape(text: string): boolean {
  try {
    parseShape(text)
    return true
  } catch {
    return false
  }
}

/**
 * A sign's shapes as the editor saves them: its own shapes, and each part's,
 * as src/review/server/saveShapes.ts reads them.
 */
export interface SavedShapes {
  readonly shapes: readonly string[]
  readonly parts: readonly SavedPart[]
}

/** A part as the editor saves it: see {@link SavedShapes}. */
export type SavedPart =
  | { readonly use: string; readonly shapes: readonly string[] }
  | { readonly from?: string; readonly shapes: readonly string[] }

/** Shapes in parts as the editor saves them. */
export function savedShapes({ shapes, parts }: DraftShapes): SavedShapes {
  const inParts = new Set(parts.flatMap((p) => p.shapes))
  return {
    shapes: shapes.filter((_, i) => !inParts.has(i)),
    parts: parts.map(({ head, shapes: indices }) => {
      const partShapes = indices.map((i) => shapes[i]!)
      switch (head.kind) {
        case "template":
          return { use: head.name, shapes: partShapes }
        case "group":
          return head.from === undefined
            ? { shapes: partShapes }
            : { from: head.from, shapes: partShapes }
      }
    }),
  }
}
