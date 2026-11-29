/**
 * The shapes a skeleton entry draws: its own, and those of its parts, with
 * any templates it uses read from its file. See docs/skeleton-format.md.
 */
import type {
  SkeletonEntry,
  SkeletonFile,
  SkeletonPart,
  TemplateUse,
} from "./types"

/** Whether a part uses a template, rather than holding its own shapes. */
export function isTemplateUse(part: SkeletonPart): part is TemplateUse {
  return "use" in part
}

/**
 * A function giving the shapes a part of an entry in `file` draws: its own,
 * or its template's. It throws for a template the file doesn't have.
 */
export function partShapes(
  file: Pick<SkeletonFile, "templates">,
): (part: SkeletonPart) => readonly string[] {
  const templates = new Map(
    (file.templates ?? []).map((t) => [t.name, t.shapes] as const),
  )
  return (part) => {
    if (!isTemplateUse(part)) return part.shapes
    const shapes = templates.get(part.use)
    if (!shapes) throw new Error(`No template named "${part.use}"`)
    return shapes
  }
}

/**
 * A function giving every shape an entry in `file` draws: its own shapes,
 * then each part's, in order. It gives undefined for an entry with neither,
 * and throws for a part that uses a template the file doesn't have.
 */
export function entryShapes(
  file: Pick<SkeletonFile, "templates">,
): (entry: SkeletonEntry) => readonly string[] | undefined {
  const shapesOf = partShapes(file)
  return ({ shapes, parts }) =>
    shapes === undefined && parts === undefined
      ? undefined
      : [...(shapes ?? []), ...(parts ?? []).flatMap(shapesOf)]
}
