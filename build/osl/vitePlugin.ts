/**
 * Serves the sign data, built from data/osl.asl and ordered by the usage in
 * data/usage/, as the module "virtual:osl".
 */
import type { Plugin } from "vite"

import { usageFile } from "../usage/loadUsage.ts"
import { LANGUAGES } from "../usage/usageCount.ts"
import { virtualModule } from "../virtualModule.ts"
import { loadOsl, OSL_ASL } from "./loadOsl.ts"

/** The Vite plugin that serves the sign data as "virtual:osl". */
export function oslPlugin(): Plugin {
  return virtualModule({
    name: "wedges-osl",
    id: "virtual:osl",
    watch: [OSL_ASL, ...LANGUAGES.map((language) => usageFile(language))],
    exports: () => ({ osl: loadOsl() }),
  })
}
