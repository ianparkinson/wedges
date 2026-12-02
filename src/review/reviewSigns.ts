/**
 * The review page's signs: one for each skeleton in a file, and one for each
 * glyph in its font that has none, with what the page sorts and filters by.
 */
import type { Font } from "opentype.js"

import {
  cuneiformBlock,
  isCuneiform,
  type CuneiformBlock,
} from "@/core/cuneiform"
import { entryShapes, isTemplateUse, partShapes } from "@/core/skeletonParts"
import type {
  OslData,
  OslSign,
  SkeletonEntry,
  SkeletonFile,
} from "@/core/types"

import type { PartSource } from "./edit/draftShapes"
import { fontCharacters } from "./redraw/glyphs"
import type { RedrawScore } from "./redraw/redraw"

/** How a sign is made, from its OSL entry: see {@link signGroup}. */
export type SignGroup =
  "simple" | "modified" | "compound" | "deprecated" | "unlisted"

/** What OSL says about some characters: a sign's entry, or a sequence's. */
type OslEntry = Pick<OslSign, "name" | "unicodeName" | "deprecated">

/** One glyph, and its skeleton if the file has one. */
export interface ReviewSign {
  /**
   * The characters, then which entry for them this is, counting from 0, as
   * in "𒀀#0". Unique within a file, and the same in any version of it that
   * has as many entries for those characters.
   */
  readonly key: string
  readonly text: string
  /** The OSL name, if OSL lists the characters. */
  readonly name?: string
  /** The Unicode name, if OSL gives one for the characters. */
  readonly unicodeName?: string
  readonly group: SignGroup
  /** The Unicode block, or undefined for characters that aren't cuneiform. */
  readonly block?: CuneiformBlock
  /** The skeleton's shapes, or undefined when the file has no entry. */
  readonly shapes?: readonly string[]
  readonly comments?: string
  /** Whether the shapes leave out strokes the format can't draw. */
  readonly partial?: boolean
  /** The entry's parts, if it has any. */
  readonly parts?: readonly ReviewPart[]
  /**
   * The redraw check's score, for an entry with shapes, once it has been
   * worked out: null if the font has no glyph to score against.
   */
  readonly score?: RedrawScore | null
  /** The sign in the version compared with, when the page is comparing. */
  readonly before?: Before
}

/** One of a sign's parts: a template it uses, or a group of its shapes. */
export interface ReviewPart {
  /** What the part is, such as "template URU frame" or "from 𒄀 GI". */
  readonly label: string
  /** Which of the sign's shapes are the part's, by index. */
  readonly shapes: readonly number[]
  /** The template the part uses, if it uses one. */
  readonly use?: string
  /** What a group was copied from, if it says. */
  readonly from?: string
  /**
   * How many shapes the group's source has, when it was copied from a
   * template or a sign in the same file.
   */
  readonly sourceShapes?: number
}

/** A sign as it was in the version compared with. */
export interface Before {
  /** The skeleton's shapes, or undefined when that version had no entry. */
  readonly shapes?: readonly string[]
  /** Whether that version's font drew the glyph differently. */
  readonly glyphChanged: boolean
}

/**
 * Builds the signs for a skeleton file over its font, in file order, then the
 * glyphs with no entry in code point order, all as yet unscored.
 */
export function reviewSigns(
  file: SkeletonFile,
  font: Font,
  osl: OslData,
): ReviewSign[] {
  const listed = new Map<string, OslEntry>([
    ...osl.signs.map((s) => [s.char, s] as const),
    ...osl.sequences.map((s) => [s.chars, s] as const),
  ])
  const names = new Map(
    [...listed].map(([text, { name }]) => [text, name] as const),
  )
  const sign = (text: string, key: string): ReviewSign => {
    const entry = listed.get(text)
    return {
      key,
      text,
      name: entry?.name,
      ...(entry?.unicodeName && { unicodeName: entry.unicodeName }),
      group: signGroup(entry),
      block: cuneiformBlock(text),
    }
  }

  const seen = new Map<string, number>()
  const shapesOf = entryShapes(file)
  const partsOf = reviewParts(file, names)
  const entries = file.skeletons.map((entry) => {
    const n = seen.get(entry.text) ?? 0
    seen.set(entry.text, n + 1)
    return {
      ...sign(entry.text, signKey(entry.text, n)),
      shapes: shapesOf(entry),
      comments: entry.comments,
      partial: entry.partial,
      parts: partsOf(entry),
    }
  })

  const described = new Set(file.skeletons.map((e) => e.text))
  const missing = cuneiformCharacters(font)
    .filter((c) => !described.has(c))
    .map((c) => sign(c, signKey(c, 0)))

  return [...entries, ...missing]
}

/**
 * A function giving an entry's parts as the page shows them, with each part's
 * shapes numbered as {@link entryShapes} orders them, or undefined for an
 * entry with no parts. A group's source is the template it names, or else the
 * first entry for its characters.
 */
function reviewParts(
  file: SkeletonFile,
  names: ReadonlyMap<string, string>,
): (entry: SkeletonEntry) => readonly ReviewPart[] | undefined {
  const shapesOf = partShapes(file)
  const entryShapesOf = entryShapes(file)
  const templates = new Map(
    (file.templates ?? []).map((t) => [t.name, t.shapes.length] as const),
  )
  const sourceShapes = (from: string) =>
    templates.get(from) ??
    entryShapesOf(file.skeletons.find((e) => e.text === from) ?? { text: "" })
      ?.length

  return (entry) => {
    if (!entry.parts) return undefined
    let next = 0
    return entry.parts.map((part, i) => {
      const count = shapesOf(part).length
      const shapes = Array.from({ length: count }, (_, j) => next + j)
      next += count
      if (isTemplateUse(part)) {
        return { label: `template ${part.use}`, shapes, use: part.use }
      }
      if (part.from === undefined) return { label: `group ${i + 1}`, shapes }
      const label = templates.has(part.from)
        ? `from template ${part.from}`
        : ["from", part.from, names.get(part.from)].filter(Boolean).join(" ")
      const { from } = part
      return { label, shapes, from, sourceShapes: sourceShapes(from) }
    })
  }
}

/** A sign's key: see {@link ReviewSign.key}. */
function signKey(text: string, n: number): string {
  return `${text}#${n}`
}

/** Which entry for its characters a sign is, counting from 0, from its key. */
export function signOccurrence(sign: ReviewSign): number {
  return Number(sign.key.slice(sign.key.lastIndexOf("#") + 1))
}

/**
 * How a sign is made, judged from its OSL entry's name: a compound's name is
 * between bars, as in |A×HA|, and a modified sign's has a modifier or variant
 * mark, as in AB@g or ASAL₂~a. Signs OSL deprecates, listing them only so
 * their characters have names, are "deprecated", and characters OSL doesn't
 * list are "unlisted".
 */
export function signGroup(entry: OslEntry | undefined): SignGroup {
  if (entry === undefined) return "unlisted"
  if (entry.deprecated) return "deprecated"
  const { name } = entry
  if (name.includes("|")) return "compound"
  if (/[@~]/.test(name)) return "modified"
  return "simple"
}

/** The characters the font has a cuneiform glyph for, in code point order. */
export function cuneiformCharacters(font: Font): string[] {
  return fontCharacters(font).filter(isCuneiform)
}

/**
 * What the editor can insert as a part: each of the file's templates, then
 * each sign with shapes, by its characters and name.
 */
export function partSources(
  file: SkeletonFile,
  signs: readonly ReviewSign[],
): PartSource[] {
  const templates = (file.templates ?? []).map(
    ({ name, shapes }): PartSource => ({
      label: `template ${name}`,
      head: { kind: "template", name },
      shapes,
    }),
  )
  const seen = new Set<string>()
  const others = signs.flatMap(({ text, name, shapes }): PartSource[] => {
    // A second entry for the same characters is left out.
    if (!shapes?.length || seen.has(text)) return []
    seen.add(text)
    return [
      {
        label: name ? `${text} ${name}` : text,
        name,
        head: { kind: "group", from: text },
        shapes,
      },
    ]
  })
  return [...templates, ...others]
}
