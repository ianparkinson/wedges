/**
 * Serves data built at build time as a module that the app imports, such as
 * "virtual:osl", so that no generated file is kept in the repo.
 */
import { existsSync } from "node:fs"
import { fileURLToPath } from "node:url"

import type { Plugin } from "vite"

/** What a {@link virtualModule} serves, and the files it's built from. */
export interface VirtualModule {
  /** The plugin's name, such as "wedges-osl". */
  readonly name: string
  /** The module's id, such as "virtual:osl". */
  readonly id: string
  /**
   * The files the data is built from, so the dev server rebuilds it when one
   * changes. Files that don't exist are skipped.
   */
  readonly watch?: readonly URL[]
  /** Builds the module's exports, by name. Each must survive JSON. */
  readonly exports: () => Readonly<Record<string, unknown>>
}

/**
 * The Vite plugin that serves a {@link VirtualModule}. Each export is
 * written as `JSON.parse` of a string, because browsers load a large object
 * faster that way than from a JavaScript object literal.
 */
export function virtualModule({
  name,
  id,
  watch = [],
  exports,
}: VirtualModule): Plugin {
  // The \0 prefix tells other plugins the module isn't a file.
  const resolvedId = "\0" + id
  return {
    name,
    resolveId(source) {
      return source === id ? resolvedId : undefined
    },
    load(source) {
      if (source !== resolvedId) return undefined
      for (const file of watch) {
        if (existsSync(file)) this.addWatchFile(fileURLToPath(file))
      }
      return moduleSource(exports())
    },
  }
}

/** The source of a module with these exports, each as `JSON.parse` of a string. */
export function moduleSource(exports: Readonly<Record<string, unknown>>) {
  return Object.entries(exports)
    .map(([name, value]) => {
      // Stringify once to get the JSON, and again to quote it as a string.
      const quoted = JSON.stringify(JSON.stringify(value))
      return `export const ${name} = JSON.parse(${quoted})\n`
    })
    .join("")
}
