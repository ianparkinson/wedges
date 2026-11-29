/**
 * Saves one sign's shapes and parts into a skeleton file, for the review
 * page's editing. The file is read again just before it's written, so any other
 * changes made to it meanwhile, by hand or by another tool, are kept, and
 * checked against its schema, so a bad edit never reaches it.
 */
import { readFile, writeFile } from "node:fs/promises"
import { join } from "node:path"

import { Ajv2020 } from "ajv/dist/2020.js"

import { isTemplateUse } from "../../src/core/skeletonParts.ts"
import type {
  ShapeGroup,
  SkeletonEntry,
  SkeletonFile,
  SkeletonPart,
} from "../../src/core/types"
import { formatSkeletonFile } from "../skeletons/format.ts"

/** New shapes for one entry in a skeleton file. */
export interface ShapesEdit {
  /** The skeleton file's name in data/skeletons, without ".json". */
  readonly file: string
  readonly text: string
  /**
   * Which entry for `text` to change, counting from 0. One more than the
   * file has adds an entry.
   */
  readonly occurrence: number
  /** The entry's own shapes, in none of its parts. */
  readonly shapes: readonly string[]
  /** The entry's parts, in order. */
  readonly parts?: readonly EditedPart[]
}

/**
 * A part as the editor saves it: a template's shapes, with the template's
 * name, or a group's shapes, with what they were copied from, if known.
 */
export type EditedPart =
  | { readonly use: string; readonly shapes: readonly string[] }
  | { readonly from?: string; readonly shapes: readonly string[] }

const FILE_NAME = /^[\w-]+$/

/**
 * Reads an edit from a request's JSON body, with single spaces in its
 * shapes. Throws, saying what's wrong, if it isn't one.
 */
export function readEdit(body: unknown): ShapesEdit {
  const { file, text, occurrence, shapes, parts } = (body ?? {}) as Record<
    string,
    unknown
  >
  if (typeof file !== "string" || !FILE_NAME.test(file)) {
    throw new Error(`Bad skeleton file name ${String(file)}`)
  }
  if (typeof text !== "string" || text === "") {
    throw new Error("No sign to save")
  }
  if (!Number.isInteger(occurrence) || (occurrence as number) < 0) {
    throw new Error(`Bad entry number ${String(occurrence)}`)
  }
  if (!isShapeList(shapes) || (parts !== undefined && !Array.isArray(parts))) {
    throw new Error("No shapes to save")
  }
  const edited = ((parts ?? []) as unknown[]).map(readPart)
  if (shapes.length + edited.reduce((n, p) => n + p.shapes.length, 0) === 0) {
    throw new Error("No shapes to save")
  }

  return {
    file,
    text,
    occurrence: occurrence as number,
    shapes: shapes.map(tidy),
    ...(parts === undefined ? {} : { parts: edited }),
  }
}

function readPart(part: unknown): EditedPart {
  const { use, from, shapes } = (part ?? {}) as Record<string, unknown>
  if (!isShapeList(shapes)) throw new Error("A part with no shapes list")
  if (typeof use === "string") return { use, shapes: shapes.map(tidy) }
  if (from !== undefined && typeof from !== "string") {
    throw new Error(`Bad source ${JSON.stringify(from)}`)
  }
  return from === undefined
    ? { shapes: shapes.map(tidy) }
    : { from, shapes: shapes.map(tidy) }
}

function isShapeList(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((s) => typeof s === "string")
}

/** A shape with single spaces. */
function tidy(shape: string): string {
  return shape.trim().split(/\s+/).join(" ")
}

/**
 * The skeleton file with the edit's entry given the edit's shapes and
 * parts, or the entry added. A part saved with a template's name uses the
 * template while its shapes are exactly the template's, and otherwise
 * becomes a group copied from it. A group keeps the comments of the entry's
 * group from the same source, if it had one. Throws if the entry is more
 * than one past the file's last entry for that text, or a part names a
 * template the file doesn't have.
 */
export function withShapes(
  file: SkeletonFile,
  { text, occurrence, shapes, parts = [] }: ShapesEdit,
): SkeletonFile {
  const indices = file.skeletons.flatMap((entry, i) =>
    entry.text === text ? [i] : [],
  )
  if (occurrence > indices.length) {
    throw new Error(`No entry ${occurrence} for ${text}`)
  }

  const index = indices[occurrence]
  const entry = index === undefined ? { text } : file.skeletons[index]!
  const saved = savedParts(file, entry, parts)
  const edited: SkeletonEntry = {
    ...entry,
    shapes: shapes.length > 0 ? shapes : undefined,
    parts: saved.length > 0 ? saved : undefined,
  }
  const skeletons =
    index === undefined
      ? [...file.skeletons, edited]
      : file.skeletons.with(index, edited)
  return { ...file, skeletons }
}

/** The parts to save for `entry`, from those the editor gives. */
function savedParts(
  file: SkeletonFile,
  entry: SkeletonEntry,
  parts: readonly EditedPart[],
): SkeletonPart[] {
  const templates = new Map(
    (file.templates ?? []).map((t) => [t.name, t.shapes] as const),
  )
  const groups = (entry.parts ?? []).filter(
    (p): p is ShapeGroup => !isTemplateUse(p),
  )
  return parts.flatMap((part): SkeletonPart[] => {
    if (part.shapes.length === 0) return []
    if ("use" in part) {
      const template = templates.get(part.use)
      if (!template) throw new Error(`No template named "${part.use}"`)
      if (sameShapes(template, part.shapes)) return [{ use: part.use }]
      return [{ from: part.use, shapes: part.shapes }]
    }
    // Takes the first of the entry's groups from the same source, so that
    // each of its comments goes to one group only.
    const i = groups.findIndex((g) => g.from === part.from)
    const comments = i >= 0 ? groups.splice(i, 1)[0]!.comments : undefined
    return [
      {
        ...(part.from === undefined ? {} : { from: part.from }),
        shapes: part.shapes,
        ...(comments === undefined ? {} : { comments }),
      },
    ]
  })
}

/** Whether two lists hold the same shapes, in any order. */
function sameShapes(a: readonly string[], b: readonly string[]): boolean {
  const sorted = (shapes: readonly string[]) => shapes.toSorted().join("|")
  return a.length === b.length && sorted(a) === sorted(b)
}

/**
 * Writes the edit into its file in data/skeletons below `root`. Throws,
 * leaving the file as it was, if the edited file doesn't match the schema in
 * data/schemas, such as for a shape with too few numbers.
 */
export async function saveShapes(root: string, edit: ShapesEdit) {
  const path = join(root, "data", "skeletons", `${edit.file}.json`)
  const schemaPath = join(root, "data", "schemas", "skeletons.schema.json")
  const file = JSON.parse(await readFile(path, "utf8")) as SkeletonFile
  const schema = JSON.parse(await readFile(schemaPath, "utf8")) as object

  const edited = withShapes(file, edit)
  const validate = new Ajv2020({ allErrors: true }).compile(schema)
  if (!validate(edited)) {
    throw new Error(`Can't save: ${new Ajv2020().errorsText(validate.errors)}`)
  }
  await writeFile(path, await formatSkeletonFile(path, edited))
}
