import { compoundParts } from "@/core/compoundName"

import type { PartSource } from "./draftShapes"

/** A sign's name with a modifier or variant mark, as in KA@t or DIŠ~b. */
const MODIFIED = /^(.+?)[@~][a-z\d]+$/

/** A number of a sign, as in 2(DIŠ@t). */
const NUMBER = /^\d+\((.+)\)$/

/**
 * The names of the signs that a sign's OSL name is made of, as candidates to
 * insert as parts, in the order the name gives them: for |GA₂×(A.DA.HA)|,
 * GA₂, |A.DA.HA|, A, DA and HA. The name is split as the sign list's build
 * splits it, and each compound part again. A modified sign, as in KA@t,
 * gives the plain sign too, and a number of a sign, as in 2(DIŠ@t), the
 * sign. A modified compound, as in |(EZEN×BAD)@s|, gives nothing. Not every
 * name returned need be a sign.
 */
export function nameParts(name: string): string[] {
  const names = new Set<string>()
  const visit = (part: string) => {
    names.add(part)
    const inner = compoundParts(part) ?? [
      MODIFIED.exec(part)?.[1],
      NUMBER.exec(part)?.[1],
    ]
    for (const next of inner) if (next && !names.has(next)) visit(next)
  }
  visit(name)
  names.delete(name)
  return [...names]
}

/**
 * What a sign called `name` is likely made of, among `sources`: for each of
 * its {@link nameParts}, the templates named after it, as GA₂ frame and
 * GA₂ frame 2 are after GA₂, then the sign itself.
 */
export function namedSources(
  name: string | undefined,
  sources: readonly PartSource[],
): PartSource[] {
  if (name === undefined) return []
  return nameParts(name).flatMap((part) =>
    sources.filter(({ head, name }) =>
      head.kind === "template"
        ? head.name === part || head.name.startsWith(`${part} `)
        : name === part,
    ),
  )
}
