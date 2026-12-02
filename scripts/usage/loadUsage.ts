/** Reads the usage counts in data/usage/. See docs/usage-data.md. */
import { existsSync, readFileSync } from "node:fs"

import type { UsageFile } from "./compareUsage.ts"
import type { UsageCounts } from "./orderValues.ts"
import { LANGUAGES, type Language } from "./usageCount.ts"

/** The repo's usage data folder, data/usage/. */
export const USAGE_DIR = new URL("../../data/usage/", import.meta.url)

/** Where a language's usage file is, such as data/usage/sux.json. */
export function usageFile(language: Language, dir = USAGE_DIR): URL {
  return new URL(`${language}.json`, dir)
}

/**
 * Reads each language's usage file in a folder, leaving out a file that
 * isn't there.
 */
export function readUsageFiles(
  dir = USAGE_DIR,
): Partial<Record<Language, UsageFile>> {
  const files: Partial<Record<Language, UsageFile>> = {}
  for (const language of LANGUAGES) {
    const file = usageFile(language, dir)
    if (existsSync(file)) {
      files[language] = JSON.parse(readFileSync(file, "utf8")) as UsageFile
    }
  }
  return files
}

/**
 * Reads each language's usage counts and words, leaving out a file that
 * isn't there.
 */
export function loadUsage(): UsageCounts {
  return Object.fromEntries(
    Object.entries(readUsageFiles()).map(([language, file]) => [
      language,
      file.values,
    ]),
  )
}
