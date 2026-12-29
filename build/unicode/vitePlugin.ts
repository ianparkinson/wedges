/**
 * Serves the Unicode names of the cuneiform characters, from the
 * @unicode/unicode package, as the module "virtual:unicode".
 */
import type { Plugin } from "vite"

import { virtualModule } from "../virtualModule.ts"
import { cuneiformNames } from "./unicodeNames.ts"

/** The Vite plugin that serves the Unicode names as "virtual:unicode". */
export function unicodePlugin(): Plugin {
  return virtualModule({
    name: "wedges-unicode",
    id: "virtual:unicode",
    exports: () => ({ unicodeNames: cuneiformNames() }),
  })
}
