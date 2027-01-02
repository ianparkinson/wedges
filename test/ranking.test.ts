/**
 * Ranking on synthetic drawings: in every skeleton file, every skeleton,
 * drawn cleanly (no noise or flicks) but in random stroke order, should be
 * among the candidates shown. How often it comes first under noise is the accuracy benchmark's job
 * (npm run bench:accuracy). To test one file, filter by its name:
 * npm test -- test/ranking.test.ts -t noto
 */
import { osl } from "virtual:osl"
import { describe, expect, it } from "vitest"

import { prepareDrawing } from "@/core/matcher/match"
import { rank } from "@/core/matcher/rank"
import type { SkeletonFile } from "@/core/types"

import { signDatabase, skeletonDrawings } from "./signDatabase"
import { synthesizeDrawing } from "./synthetic/drawings"
import { Random } from "./synthetic/random"

const SEED = 832

const files = import.meta.glob<SkeletonFile>("../data/skeletons/*.json", {
  eager: true,
  import: "default",
})

const entries = Object.entries(files)
  .map(([path, file]) => [path.replace(/.*\/|\.json$/g, ""), file] as const)
  .filter(([, file]) => file.skeletons.length > 0)

describe.each(entries)("%s", (_, file) => {
  const db = signDatabase(osl, file)
  const random = new Random(SEED)
  const cases = skeletonDrawings(db, file).map(({ sign, strokes }) => ({
    char: sign.chars,
    drawing: synthesizeDrawing(strokes, 0, random, { flicks: false }),
  }))

  it.each(cases)("shows $char among the candidates", ({ char, drawing }) => {
    const results = rank(prepareDrawing(drawing), db.drawable)
    expect(results.map((r) => r.sign.chars)).toContain(char)
  })
})
