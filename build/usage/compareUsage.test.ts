import { describe, expect, it } from "vitest"

import type { OslData } from "../../src/core/types"
import {
  compareFirstValues,
  compareLanguage,
  comparePanel,
  type UsageFile,
} from "./compareUsage"
import type { LanguageUsage } from "./usageCount"

const KAK = "𒆕"

const osl: OslData = {
  signs: [
    {
      chars: KAK,
      name: "KAK",
      oslId: "",
      values: ["da₃", "du₃", "gag", "ru₂"],
    },
  ],
}

function file(values: LanguageUsage, projects = ["epsd2"]): UsageFile {
  return { projects, values }
}

function word(gw: string, n: number) {
  return { cf: "du", gw, pos: "V/t", n }
}

describe("compareLanguage", () => {
  it("totals the uses before and after", () => {
    const changes = compareLanguage(
      "sux",
      file({ "du₃": { n: 70 }, "da₃": { n: 30 } }),
      file({ "du₃": { n: 80 }, "da₃": { n: 30 } }),
    )
    expect(changes.usesBefore).toBe(100)
    expect(changes.usesAfter).toBe(110)
  })

  it("lists the projects added and removed", () => {
    const changes = compareLanguage(
      "akk",
      file({}, ["armep", "rinap"]),
      file({}, ["atmbp", "rinap"]),
    )
    expect(changes.projectsAdded).toEqual(["atmbp"])
    expect(changes.projectsRemoved).toEqual(["armep"])
  })

  it("lists new and lost values, most used first", () => {
    const changes = compareLanguage(
      "sux",
      file({ "du₃": { n: 70 }, gag: { n: 5 } }),
      file({ "du₃": { n: 70 }, "ru₂": { n: 3 }, "da₃": { n: 20 } }),
    )
    expect(changes.newValues).toEqual([
      { value: "da₃", n: 20 },
      { value: "ru₂", n: 3 },
    ])
    expect(changes.lostValues).toEqual([{ value: "gag", n: 5 }])
  })

  it("reports a value whose use doubles or halves, most changed first", () => {
    const changes = compareLanguage(
      "sux",
      file({ "du₃": { n: 100 }, "da₃": { n: 300 }, "ru₂": { n: 100 } }),
      file({ "du₃": { n: 200 }, "da₃": { n: 100 }, "ru₂": { n: 190 } }),
    )
    expect(changes.largeChanges).toEqual([
      { value: "da₃", before: 300, after: 100 },
      { value: "du₃", before: 100, after: 200 },
    ])
  })

  it("ignores large changes in a value used fewer than 50 times", () => {
    const changes = compareLanguage(
      "sux",
      file({ "du₃": { n: 3 } }),
      file({ "du₃": { n: 49 } }),
    )
    expect(changes.largeChanges).toEqual([])
  })

  it("lists words a value now writes, or no longer writes, at least 10 times", () => {
    const changes = compareLanguage(
      "sux",
      file({ "du₃": { n: 100, words: [word("build", 60), word("make", 20)] } }),
      file({
        "du₃": {
          n: 100,
          words: [word("build", 60), word("plant", 12), word("hold", 9)],
        },
      }),
    )
    expect(changes.newWords).toEqual([
      { value: "du₃", word: { cf: "du", gw: "plant", pos: "V/t" }, n: 12 },
    ])
    expect(changes.lostWords).toEqual([
      { value: "du₃", word: { cf: "du", gw: "make", pos: "V/t" }, n: 20 },
    ])
  })
})

describe("comparePanel", () => {
  it("reports values that cross the panel's threshold either way", () => {
    // ru₂ reaches 10 uses; gag falls under 1% of KAK's uses.
    const changes = comparePanel(
      osl,
      { sux: { "du₃": { n: 2000 }, gag: { n: 30 }, "ru₂": { n: 9 } } },
      { sux: { "du₃": { n: 4000 }, gag: { n: 30 }, "ru₂": { n: 50 } } },
    )
    expect(changes).toEqual([
      {
        chars: KAK,
        language: "sux",
        valuesShown: ["ru₂"],
        valuesHidden: ["gag"],
        words: [],
      },
    ])
  })

  it("reports words that start or stop showing under a value shown before and after", () => {
    const changes = comparePanel(
      osl,
      {
        sux: { "du₃": { n: 100, words: [word("build", 60), word("make", 4)] } },
      },
      {
        sux: {
          "du₃": { n: 100, words: [word("build", 60), word("plant", 20)] },
        },
      },
    )
    expect(changes[0]?.words).toEqual([
      {
        value: "du₃",
        shown: [{ cf: "du", gw: "plant", pos: "V/t" }],
        hidden: [],
      },
    ])
  })

  it("reports nothing when only the counts change", () => {
    const changes = comparePanel(
      osl,
      { sux: { "du₃": { n: 100 } }, akk: { "du₃": { n: 50 } } },
      { sux: { "du₃": { n: 140 } }, akk: { "du₃": { n: 45 } } },
    )
    expect(changes).toEqual([])
  })
})

describe("compareFirstValues", () => {
  it("reports a sign whose most used value changes", () => {
    const changes = compareFirstValues(
      osl,
      { sux: { "du₃": { n: 70 }, "ru₂": { n: 30 } } },
      { sux: { "du₃": { n: 30 }, "ru₂": { n: 70 } } },
    )
    expect(changes).toEqual([{ chars: KAK, before: "du₃", after: "ru₂" }])
  })

  it("reports nothing when the most used value stays first", () => {
    const changes = compareFirstValues(
      osl,
      { sux: { "du₃": { n: 70 }, "ru₂": { n: 30 } } },
      { sux: { "du₃": { n: 60 }, "ru₂": { n: 40 } } },
    )
    expect(changes).toEqual([])
  })
})
