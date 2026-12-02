import { describe, expect, it } from "vitest"

import type { ReviewSign } from "./reviewSigns"
import {
  hasStatus,
  isFailing,
  signFailures,
  signFlags,
  sortSigns,
  type Status,
} from "./signFilters"

const limits = { overlap: 0.75, shapeOutside: 0.3, partOverlap: 0.65 }

function sign(key: string, overlap?: number, shapesOutside = [0]): ReviewSign {
  return {
    key,
    text: key,
    group: "simple",
    block: "main",
    shapes: overlap === undefined ? undefined : shapesOutside.map(() => "w"),
    score:
      overlap === undefined
        ? undefined
        : {
            overlap,
            missed: 0,
            outside: 0,
            shapesOutside,
            unclaimed: [],
            partsOverlap: [],
          },
  }
}

const reviewed = {
  isReviewed: (text: string) => text === "a",
  setReviewed: () => {},
  setAllReviewed: () => {},
}

describe("isFailing", () => {
  it("fails a sign under the overlap limit, or with a shape too far off the ink", () => {
    expect(isFailing(sign("a", 0.9), limits)).toBe(false)
    expect(isFailing(sign("a", 0.7), limits)).toBe(true)
    expect(isFailing(sign("a", 0.9, [0.1, 0.4]), limits)).toBe(true)
  })

  it("holds a partial skeleton only to the shape limit", () => {
    const partial = (outside: number[]) => ({
      ...sign("a", 0.4, outside),
      partial: true,
    })
    expect(isFailing(partial([0.1]), limits)).toBe(false)
    expect(isFailing(partial([0.4]), limits)).toBe(true)
  })

  it("fails nothing in a file with no limits, or with no score", () => {
    expect(isFailing(sign("a", 0.1), undefined)).toBe(false)
    expect(isFailing(sign("a"), limits)).toBe(false)
  })
})

describe("signFailures", () => {
  it("says nothing of a sign that passes", () => {
    expect(signFailures(sign("a", 0.9), limits)).toEqual([])
    expect(signFailures(sign("a", 0.1), undefined)).toEqual([])
  })

  it("explains a low overlap by what lies outside the ink and what it misses", () => {
    const low = sign("a", 0.69)
    const score = { ...low.score!, outside: 0.231, missed: 0.13 }
    expect(signFailures({ ...low, score }, limits)).toEqual([
      "Overlap 0.69 is under the limit of 0.75: 23% of the skeleton lies outside the ink, and it misses 13% of the ink.",
    ])
  })

  it("names each shape too far off the ink, even in a partial skeleton", () => {
    const partial = { ...sign("a", 0.4, [0.1, 0.42]), partial: true }
    expect(signFailures(partial, limits)).toEqual([
      "Shape 2 lies 42% outside the ink, over the limit of 30%.",
    ])
  })
})

describe("hasStatus", () => {
  it("tells traced, untraced, reviewed, unreviewed and failing signs apart", () => {
    const signs = [sign("a", 0.9), sign("b", 0.5), sign("c")]
    const keys = (status: Status) =>
      signs
        .filter((r) => hasStatus(r, status, reviewed, limits))
        .map((r) => r.key)
    expect(keys("all")).toEqual(["a", "b", "c"])
    expect(keys("traced")).toEqual(["a", "b"])
    expect(keys("untraced")).toEqual(["c"])
    expect(keys("reviewed")).toEqual(["a"])
    expect(keys("unreviewed")).toEqual(["b"])
    expect(keys("failing")).toEqual(["b"])
    expect(keys("flagged")).toEqual([])
  })
})

describe("signFlags", () => {
  const patch = (area: number) => ({
    box: { left: 0, top: 0, right: 4, bottom: 4 },
    area,
  })
  const scored = (score: Partial<NonNullable<ReviewSign["score"]>>) => {
    const base = sign("a", 0.9)
    return { ...base, score: { ...base.score!, ...score } }
  }

  it("flags nothing in a sign that fits its glyph", () => {
    expect(signFlags(sign("a", 0.9), limits)).toEqual([])
    expect(signFlags(sign("c"), limits)).toEqual([])
  })

  it("flags ink that no shape covers", () => {
    expect(signFlags(scored({ unclaimed: [patch(12.3)] }), limits)).toEqual([
      "A patch of ink, 12 square units, that no shape covers.",
    ])
    expect(
      signFlags(scored({ unclaimed: [patch(30), patch(9)] }), limits),
    ).toEqual([
      "2 patches of ink that no shape covers, the largest 30 square units.",
    ])
  })

  it("doesn't flag the ink a partial skeleton leaves out", () => {
    const partial = { ...scored({ unclaimed: [patch(40)] }), partial: true }
    expect(signFlags(partial, limits)).toEqual([])
  })

  it("flags a part that overlaps the ink around it poorly", () => {
    const parted = {
      ...scored({ partsOverlap: [0.9, 0.5] }),
      parts: [
        { label: "template URU frame", shapes: [0] },
        { label: "from 𒄀 GI", shapes: [1] },
      ],
    }
    expect(signFlags(parted, limits)).toEqual([
      "Part from 𒄀 GI overlaps the ink around it only 0.50.",
    ])
    expect(signFlags(parted, undefined)).toEqual([])
  })

  it("flags a group with fewer shapes than its source", () => {
    const parted = {
      ...scored({ partsOverlap: [0.9] }),
      parts: [{ label: "from 𒄀 GI", shapes: [0, 1], sourceShapes: 3 }],
    }
    expect(signFlags(parted, limits)).toEqual([
      "Part from 𒄀 GI has 2 of its source's 3 shapes.",
    ])
  })
})

describe("sortSigns", () => {
  const signs = [sign("a", 0.9, [0.1]), sign("b", 0.8, [0.2]), sign("c")]

  it("keeps file order", () => {
    expect(sortSigns(signs, "file").map((r) => r.key)).toEqual(["a", "b", "c"])
  })

  it("puts the worst overlap first, and untraced signs last", () => {
    expect(sortSigns(signs, "overlap").map((r) => r.key)).toEqual([
      "b",
      "a",
      "c",
    ])
  })

  it("puts the sign with the worst shape first", () => {
    expect(sortSigns(signs, "shape outside").map((r) => r.key)).toEqual([
      "b",
      "a",
      "c",
    ])
  })
})
