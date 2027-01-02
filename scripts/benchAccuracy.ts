/**
 * The accuracy benchmark: for each skeleton file in data/skeletons, draws every
 * skeleton many times with noise and shuffled stroke order, ranks each drawing
 * against that file's skeletons as the app does, and reports how often the
 * right sign comes first and in the top three. Matching only ever uses one
 * file, so the files are never ranked against each other. Run by hand before
 * and after a change to the matcher:
 *
 *   npm run bench:accuracy [-- --font noto --noise 0.06 --trials 10]
 */
import { readdirSync, readFileSync } from "node:fs"
import { basename } from "node:path"
import { parseArgs } from "node:util"

import { prepareDrawing } from "@/core/matcher/match"
import { rank } from "@/core/matcher/rank"
import type { OslData, SkeletonFile } from "@/core/types"

import { loadOsl } from "../build/osl/loadOsl"
import { signDatabase, skeletonDrawings } from "../test/signDatabase"
import { synthesizeDrawing } from "../test/synthetic/drawings"
import { Random } from "../test/synthetic/random"

const SKELETONS = "data/skeletons"
const SEED = 1
const SHOWN_CONFUSIONS = 15

const { values } = parseArgs({
  options: {
    font: { type: "string" },
    noise: { type: "string", default: "0.06" },
    trials: { type: "string", default: "10" },
  },
})
const noise = Number(values.noise)
const trials = Number(values.trials)
const osl = loadOsl()

const ids = readdirSync(SKELETONS)
  .filter((name) => name.endsWith(".json"))
  .map((name) => basename(name, ".json"))
  .filter((id) => values.font === undefined || id === values.font)
if (ids.length === 0) {
  console.error(`No skeleton file named ${values.font}.json in ${SKELETONS}.`)
  process.exitCode = 1
}

for (const id of ids) {
  const file = JSON.parse(
    readFileSync(`${SKELETONS}/${id}.json`, "utf8"),
  ) as SkeletonFile
  benchmark(id, file, osl)
  console.log()
}

/**
 * Benchmarks one skeleton file and prints its summary, such as
 * "noto: 832 signs × 10 trials …".
 */
function benchmark(id: string, file: SkeletonFile, osl: OslData): void {
  const db = signDatabase(osl, file)
  const skeletons = skeletonDrawings(db, file)
  if (skeletons.length === 0) {
    console.log(`${id}: no skeletons`)
    return
  }

  const signName = (char: string) => db.sign(char)?.name ?? char
  const random = new Random(SEED)
  const confusions = new Map<string, number>()
  let top1 = 0
  let top3 = 0
  let total = 0
  const started = performance.now()

  for (const { sign, strokes } of skeletons) {
    for (let trial = 0; trial < trials; trial++) {
      const drawing = synthesizeDrawing(strokes, noise, random)
      const results = rank(prepareDrawing(drawing), db.drawable)
      const position = results.findIndex((r) => r.sign === sign)

      total++
      if (position === 0) top1++
      else {
        const top = results[0]?.sign.chars
        const key = `${signName(sign.chars)} → ${top ? signName(top) : "nothing"}`
        confusions.set(key, (confusions.get(key) ?? 0) + 1)
      }
      if (position >= 0) top3++
    }
  }

  const percent = (k: number) => `${((100 * k) / total).toFixed(1)}%`
  const seconds = ((performance.now() - started) / 1000).toFixed(0)
  console.log(
    `${id}: ${skeletons.length} signs × ${trials} trials at noise ${noise}: ` +
      `top-1 ${percent(top1)}, top-3 ${percent(top3)} (${seconds} s)`,
  )
  if (confusions.size > 0) {
    console.log("Commonest confusions (drawn → ranked first):")
  }
  for (const [key, count] of [...confusions]
    .sort((a, b) => b[1] - a[1])
    .slice(0, SHOWN_CONFUSIONS)) {
    console.log(`  ${key}  ×${count}`)
  }
}
