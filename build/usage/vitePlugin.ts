/**
 * Serves what the sign info panel shows about each sign's usage, built from
 * data/usage/ and data/osl.asl, as the module "virtual:usage". The app loads
 * it with the rest of the sign data. See docs/usage-data.md.
 */
import type { Plugin } from "vite"

import { loadOsl, OSL_ASL } from "../osl/loadOsl.ts"
import { virtualModule } from "../virtualModule.ts"
import { commonValues } from "./commonValues.ts"
import { loadUsage, usageFile } from "./loadUsage.ts"
import { LANGUAGES } from "./usageCount.ts"

/** The Vite plugin that serves sign usage as "virtual:usage". */
export function usagePlugin(): Plugin {
  return virtualModule({
    name: "wedges-usage",
    id: "virtual:usage",
    watch: [OSL_ASL, ...LANGUAGES.map((language) => usageFile(language))],
    exports: () => ({ usage: commonValues(loadOsl(), loadUsage()) }),
  })
}
