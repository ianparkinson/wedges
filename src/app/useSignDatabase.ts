import { useEffect, useState } from "react"

import { SignDatabase } from "@/core/signs"
import type { SkeletonFile } from "@/core/types"
import { byId, type Typeface } from "@/features/typeface/typefaces"

const loading = new Map<string, Promise<SignDatabase>>()
const loaded = new Map<string, SignDatabase>()

/**
 * The sign database for a typeface: its skeletons to match against, and the
 * signs its font draws. Each loads once, however many times it's asked for,
 * so switching back to a typeface is instant.
 */
export function loadSignDatabase(typeface: Typeface): Promise<SignDatabase> {
  let database = loading.get(typeface.id)
  if (!database) {
    database = load(typeface)
    loading.set(typeface.id, database)
    // A load that fails is forgotten, so picking the typeface again retries.
    database.then(
      (db) => loaded.set(typeface.id, db),
      () => loading.delete(typeface.id),
    )
  }
  return database
}

/**
 * The sign database for a typeface. The data loads after the first paint, in
 * chunks of its own, so the pad appears at once. Until it has loaded, this is
 * the database last shown, or undefined at first.
 */
export function useSignDatabase(typeface: Typeface): SignDatabase | undefined {
  const [shown, setShown] = useState<SignDatabase>()

  useEffect(() => {
    let isCurrent = true
    void loadSignDatabase(typeface).then((db) => {
      if (isCurrent) setShown(db)
    })
    return () => {
      isCurrent = false
    }
  }, [typeface])

  return loaded.get(typeface.id) ?? shown
}

async function load(typeface: Typeface): Promise<SignDatabase> {
  const [{ osl }, { usage }, { unicodeNames }, { fontChars }, skeletons] =
    await Promise.all([
      import("virtual:osl"),
      import("virtual:usage"),
      import("virtual:unicode"),
      import("virtual:font-chars"),
      loadSkeletons(typeface),
    ])
  return new SignDatabase(osl, {
    skeletons,
    usage,
    unicodeNames,
    font: { name: typeface.name, chars: fontChars[typeface.name] ?? "" },
  })
}

/**
 * The typeface's skeletons to match against or, in development, the file the
 * URL names, as in `?skeletons=noto-next` for noto-next.json, to try out new
 * skeletons. A URL that names a typeface's own file chooses that typeface
 * instead (see `chosenTypeface`), so switching away from it still works.
 */
async function loadSkeletons(typeface: Typeface): Promise<SkeletonFile> {
  const id = new URLSearchParams(location.search).get("skeletons")
  if (import.meta.env.DEV && id && !byId(id)) {
    const files = import.meta.glob<SkeletonFile>(
      "../../data/skeletons/*.json",
      { import: "default" },
    )
    const load = files[`../../data/skeletons/${id}.json`]
    if (load) return load()
  }

  return typeface.loadSkeletons()
}
