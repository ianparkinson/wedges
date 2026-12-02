import { describe, expect, it } from "vitest"

import type { OslData, SkeletonFile } from "@/core/types"
import { testFont } from "@test/testFont"

import {
  partSources,
  reviewSigns,
  signGroup,
  signOccurrence,
} from "./reviewSigns"

describe("signGroup", () => {
  it("reads how a sign is made from its OSL name", () => {
    expect(signGroup({ name: "KA" })).toBe("simple")
    expect(signGroup({ name: "AB@g" })).toBe("modified")
    expect(signGroup({ name: "ASAL₂~a" })).toBe("modified")
    expect(signGroup({ name: "|A×HA|" })).toBe("compound")
    expect(signGroup({ name: "|AB@g.AN|" })).toBe("compound")
    expect(signGroup(undefined)).toBe("unlisted")
  })

  it("puts signs OSL deprecates in a group of their own", () => {
    expect(signGroup({ name: "|DUB×ŠE|", deprecated: true })).toBe("deprecated")
  })
})

describe("reviewSigns", () => {
  const file: SkeletonFile = {
    version: 2,
    font: { family: "Test", version: "1", unitsPerEm: 1000, sha256: "" },
    wedges: "tapered",
    headLean: 0,
    winkelhakenAngle: 100,
    skeletons: [{ text: "𒀀", comments: "Left out." }],
  }
  const osl: OslData = {
    signs: [{ char: "𒁹", name: "DIŠ", oslId: "1", values: ["diš"] }],
    sequences: [],
  }

  it("adds a sign for each cuneiform glyph the file leaves out", () => {
    const signs = reviewSigns(file, testFont(), osl)
    expect(signs.map((r) => [r.key, r.name, r.shapes])).toEqual([
      ["𒀀#0", undefined, undefined],
      ["𒁹#0", "DIŠ", undefined],
    ])
  })

  it("takes the Unicode name and group from OSL", () => {
    const deprecated: OslData = {
      signs: [
        {
          char: "𒀀",
          name: "A",
          unicodeName: "CUNEIFORM SIGN A",
          oslId: "2",
          values: [],
          deprecated: true,
        },
      ],
      sequences: [],
    }
    const [a] = reviewSigns(file, testFont(), deprecated)
    expect(a).toMatchObject({
      unicodeName: "CUNEIFORM SIGN A",
      group: "deprecated",
    })
  })

  it("numbers the entries for the same characters", () => {
    const twice = {
      ...file,
      skeletons: [
        { text: "𒁹", shapes: ["w 22 70 270 70 4"] },
        { text: "𒁹", shapes: ["w 22 70 270 60 4"] },
      ],
    }
    const signs = reviewSigns(twice, testFont(), osl)
    expect(signs.map((r) => r.key)).toEqual(["𒁹#0", "𒁹#1"])
    expect(signs.map(signOccurrence)).toEqual([0, 1])
  })

  it("numbers each part's shapes, and counts the shapes of its source", () => {
    const parted: SkeletonFile = {
      ...file,
      templates: [{ name: "frame", shapes: ["w 0 0 0 50 10", "w 9 9 0 5 2"] }],
      skeletons: [
        { text: "𒀀", shapes: ["w 1 1 0 9 4", "w 2 2 0 9 4", "w 3 3 0 9 4"] },
        {
          text: "𒁹",
          shapes: ["k 1 1 0 5"],
          parts: [
            { use: "frame" },
            { from: "𒀀", shapes: ["w 1 1 0 4 2", "w 2 2 0 4 2"] },
            { from: "frame", shapes: ["w 0 0 0 25 5"] },
            { shapes: ["k 9 9 0 5"] },
          ],
        },
      ],
    }
    const [, diš] = reviewSigns(parted, testFont(), osl)
    expect(diš!.shapes).toHaveLength(7)
    expect(diš!.parts).toEqual([
      { label: "template frame", shapes: [0, 1], use: "frame" },
      { label: "from 𒀀", shapes: [2, 3], from: "𒀀", sourceShapes: 3 },
      {
        label: "from template frame",
        shapes: [4],
        from: "frame",
        sourceShapes: 2,
      },
      { label: "group 4", shapes: [5] },
    ])
    expect(diš!.shapes!.at(-1)).toBe("k 1 1 0 5")
  })
})

describe("partSources", () => {
  const file: SkeletonFile = {
    version: 2,
    font: { family: "Test", version: "1", unitsPerEm: 1000, sha256: "" },
    wedges: "tapered",
    headLean: 0,
    winkelhakenAngle: 100,
    templates: [{ name: "frame", shapes: ["w 0 0 0 50 10"] }],
    skeletons: [
      { text: "𒀀", comments: "Left out." },
      { text: "𒁹", shapes: ["w 22 70 270 70 4"] },
      { text: "𒁹", shapes: ["w 22 70 270 60 4"] },
      { text: "𒂗", parts: [{ use: "frame" }], shapes: ["k 1 1 0 5"] },
    ],
  }
  const osl: OslData = {
    signs: [{ char: "𒁹", name: "DIŠ", oslId: "1", values: ["diš"] }],
    sequences: [],
  }

  it("offers each template, then each sign with shapes once", () => {
    const sources = partSources(file, reviewSigns(file, testFont(), osl))
    expect(sources).toEqual([
      {
        label: "template frame",
        head: { kind: "template", name: "frame" },
        shapes: ["w 0 0 0 50 10"],
      },
      {
        label: "𒁹 DIŠ",
        name: "DIŠ",
        head: { kind: "group", from: "𒁹" },
        shapes: ["w 22 70 270 70 4"],
      },
      {
        label: "𒂗",
        head: { kind: "group", from: "𒂗" },
        shapes: ["w 0 0 0 50 10", "k 1 1 0 5"],
      },
    ])
  })
})
