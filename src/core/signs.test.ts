import { describe, expect, it } from "vitest"

import {
  GA2_TIMES_AN,
  NIN,
  PA,
  SAL,
  SI,
  smallDatabase,
  smallDatabaseLacking,
  TE,
  TUG2,
} from "@test/smallDatabase"

import { charsOf, modifierName, oslUrl, SignDatabase } from "./signs"
import type { OslData, SkeletonFile } from "./types"

const osl: OslData = {
  signs: [
    { char: "𒀀", name: "A", oslId: "o0000087", values: ["a"] },
    { char: "𒀭", name: "AN", oslId: "o0000099", values: ["an"] },
    { char: "𒁹", name: "DIŠ", oslId: "o0000150", values: ["diš"] },
    { char: "𒁺", name: "DU", oslId: "o0000149", values: ["du"] },
    {
      char: "𒁼",
      name: "DU@g",
      oslId: "o0000150",
      values: ["gim₅"],
      variant: { of: "𒁺", modifier: "g" },
    },
    {
      char: "𒁽",
      name: "DU@s",
      oslId: "o0000152",
      values: ["gim₄"],
      variant: { of: "𒁺", modifier: "s" },
    },
    { char: "𒈲", name: "MUŠ", oslId: "o0000375", values: ["muš"] },
    {
      char: "𒈸",
      name: "|MUŠ%MUŠ|",
      oslId: "o0000378",
      values: ["hubₓ"],
      compound: { operator: "%", parts: ["𒈲", "𒈲"] },
    },
    {
      char: "𒈶",
      name: "|MUŠ&MUŠ|",
      oslId: "o0000377",
      values: ["sir₂"],
      compound: { operator: "&", parts: ["𒈲", "𒈲"] },
    },
  ],
  sequences: [
    { chars: "𒀭𒀭", name: "|AN.AN|", oslId: "o0000100", values: ["didli"] },
  ],
}

const skeletons = (...texts: string[]): SkeletonFile => ({
  version: 2,
  font: {
    family: "Test Font",
    version: "1.0",
    unitsPerEm: 1000,
    sha256: "0".repeat(64),
  },
  wedges: "tapered",
  headLean: 0,
  winkelhakenAngle: 90,
  skeletons: texts.map((text) => ({ text, shapes: ["w 50 100 270 100 15"] })),
})

describe("SignDatabase", () => {
  const db = new SignDatabase(osl, { skeletons: skeletons("𒁹", "𒀭", "𒐀") })

  it("lists drawable signs in skeleton order, leaving out unknown characters", () => {
    expect(db.drawable.map((s) => s.name)).toEqual(["DIŠ", "AN"])
  })

  it("gives a sign a sample only when it has a skeleton", () => {
    expect(db.sign("𒀭")?.sample).toBeDefined()
    expect(db.sign("𒀀")).not.toHaveProperty("sample")
  })

  it("knows which signs the font draws", () => {
    const inFont = new SignDatabase(osl, {
      font: { name: "Test Font", chars: "𒁹𒀭" },
    })
    expect(inFont.isInFont("𒀭")).toBe(true)
    expect(inFont.isInFont("𒀀")).toBe(false)
  })

  it("takes the font to draw every sign when it isn't told which", () => {
    expect(new SignDatabase(osl).isInFont("𒀀")).toBe(true)
  })

  it("takes the font to draw no sign when told it draws none", () => {
    expect(
      new SignDatabase(osl, {
        font: { name: "Test Font", chars: "" },
      }).isInFont("𒀀"),
    ).toBe(false)
  })

  it("leaves out entries with no shapes", () => {
    const file: SkeletonFile = {
      ...skeletons("𒁹"),
      skeletons: [{ text: "𒀀", comments: "Not drawable" }],
    }
    const withEmpty = new SignDatabase(osl, { skeletons: file })
    expect(withEmpty.drawable).toEqual([])
    expect(withEmpty.sign("𒀀")).not.toHaveProperty("sample")
  })

  it("gives signs their Unicode names", () => {
    const named = new SignDatabase(osl, {
      unicodeNames: { "𒀭": "CUNEIFORM SIGN AN" },
    })
    expect(named.sign("𒀭")?.unicodeName).toBe("CUNEIFORM SIGN AN")
    expect(named.sign("𒀀")).not.toHaveProperty("unicodeName")
  })

  it("tells signs and sequences apart by kind", () => {
    expect(db.sign("𒀀")?.kind).toBe("sign")
    expect(db.sequence("𒀭𒀭")?.kind).toBe("sequence")
  })

  it("finds signs and sequences by their characters", () => {
    expect(db.sign("𒀀")?.name).toBe("A")
    expect(db.sequence("𒀭𒀭")?.values).toEqual(["didli"])
    expect(db.sign("𒐀")).toBeUndefined()
  })

  it("lists a sign's variants", () => {
    expect(db.variants("𒁺").map((s) => s.name)).toEqual(["DU@g", "DU@s"])
  })

  it("lists no variants for a sign without any", () => {
    expect(db.variants("𒀀")).toEqual([])
  })

  it("finds the compounds made of some parts, & before %", () => {
    expect(db.compounds("𒈲𒈲").map((s) => s.name)).toEqual([
      "|MUŠ&MUŠ|",
      "|MUŠ%MUŠ|",
    ])
    expect(db.compounds("𒀀𒀭")).toEqual([])
  })

  it("knows how many parts the biggest compound has", () => {
    expect(db.mostCompoundParts).toBe(2)
  })

  it("knows how many characters the longest encoding has", () => {
    expect(db.longestEncoding).toBe(2)
  })
})

describe("written", () => {
  it("finds a sequence by its characters", () => {
    expect(smallDatabase.written(PA + TE + SI).map((e) => e.name)).toEqual([
      "|PA.TE.SI|",
    ])
  })

  it("finds a diri compound by its parts", () => {
    expect(smallDatabase.written(SAL + TUG2).map((e) => e.name)).toEqual([
      "|SAL.TUG₂|",
    ])
  })

  it("finds nothing for characters that write nothing", () => {
    expect(smallDatabase.written(TUG2 + SAL)).toEqual([])
  })
})

describe("charsToWrite", () => {
  it("writes a sign the font draws with its own character", () => {
    expect(smallDatabase.charsToWrite(smallDatabase.sign(NIN)!)).toBe(NIN)
  })

  it("writes a diri compound the font lacks with its parts", () => {
    const lacking = smallDatabaseLacking(NIN)
    expect(lacking.charsToWrite(lacking.sign(NIN)!)).toBe(SAL + TUG2)
  })

  it("keeps a diri compound's own character when the font lacks a part too", () => {
    const lacking = smallDatabaseLacking(NIN, SAL)
    expect(lacking.charsToWrite(lacking.sign(NIN)!)).toBe(NIN)
  })

  it("keeps the character of a compound whose parts aren't side by side", () => {
    const lacking = smallDatabaseLacking(GA2_TIMES_AN)
    expect(lacking.charsToWrite(lacking.sign(GA2_TIMES_AN)!)).toBe(GA2_TIMES_AN)
  })

  it("writes a sequence with its characters", () => {
    const ensi = smallDatabase.sequence(PA + TE + SI)!
    expect(smallDatabase.charsToWrite(ensi)).toBe(PA + TE + SI)
  })

  it("writes a sequence with the parts of a diri compound the font lacks", () => {
    // As |AN.SAL.TUG₂.IB| holds NIN, here PA NIN holds it.
    const sequence = {
      chars: PA + NIN,
      name: "|PA.SAL.TUG₂|",
      oslId: "",
      values: ["test"],
      alternatives: [PA + SAL + TUG2],
    }
    const db = new SignDatabase(
      { signs: [], sequences: [sequence] },
      {
        font: { name: "Test Font", chars: [PA, SAL, TUG2] },
      },
    )
    expect(db.charsToWrite(db.sequence(PA + NIN)!)).toBe(PA + SAL + TUG2)
  })
})

describe("charsOf", () => {
  const db = new SignDatabase(osl)

  it("gives a sign's one character", () => {
    expect(charsOf(db.sign("𒀭")!)).toBe("𒀭")
  })

  it("gives all of a sequence's characters", () => {
    expect(charsOf(db.sequence("𒀭𒀭")!)).toBe("𒀭𒀭")
  })
})

describe("oslUrl", () => {
  const db = new SignDatabase(osl)

  it("links to a sign's Oracc page", () => {
    expect(oslUrl(db.sign("𒀭")!)).toBe(
      "https://oracc.museum.upenn.edu/osl/o0000099",
    )
  })

  it("links to a sequence's Oracc page", () => {
    expect(oslUrl(db.sequence("𒀭𒀭")!)).toBe(
      "https://oracc.museum.upenn.edu/osl/o0000100",
    )
  })
})

describe("modifierName", () => {
  it("names gunû, the variant with extra strokes", () => {
    expect(modifierName("g")).toBe("gunû")
  })
})
