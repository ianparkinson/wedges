import { describe, expect, it } from "vitest"

import { buildOsl } from "./buildOsl"
import { parseAsl } from "./parseAsl"

const SAMPLE = `@sign AN
@oid\to1
@ucun\t𒀭
@v\tan
@end sign
@sign GA₂
@oid\to2
@ucun\t𒂷
@v\tga₂
@end sign
@sign |GA₂×AN|
@oid\to3
@ucun\t𒂼
@v\tama
@end sign
@sign AŠ
@oid\to8
@ucun\t𒀸
@end sign
@sign |AŠ&AŠ&AŠ|
@oid\to9
@ucun\t𒀼
@end sign
@sign LAGAR
@oid\to4
@ucun\t𒇴
@form LAGAR@g
@ucun\t𒇵
@v\tlagar@g
@@
@end sign
@sign SAL
@oid\to10
@ucun\t𒊩
@end sign
@sign TUG₂
@oid\to11
@ucun\t𒌆
@end sign
@sign |SAL.TUG₂|
@oid\to12
@ucun\t𒎏
@v\tnin
@end sign
@sign |PA.SAL.TUG₂|
@oid\to13
@ucun\t𒉺𒎏
@v\tpanin
@end sign
@sign |PA.TE.SI|
@oid\to5
@ucun\t𒉺𒋼𒋛
@v\tensi₂
@end sign
@sign |NO.VALUES|
@oid\to6
@ucun\t𒉺𒋼
@end sign
@sign- AN
@oid\to7
@ucun\t𒀭
@v\told
@end sign
`

describe("buildOsl", () => {
  const all = buildOsl(parseAsl(SAMPLE)).signs
  // Spreading splits a string into whole characters.
  const signs = all.filter((s) => [...s.chars].length === 1)
  const sequences = all.filter((s) => [...s.chars].length > 1)
  const byName = new Map(all.map((s) => [s.name, s]))

  it("lists signs with a character of their own first", () => {
    expect(all).toEqual([...signs, ...sequences])
  })

  it("lists each character once, preferring current signs", () => {
    expect(signs.map((s) => s.chars)).toEqual([
      "𒀭",
      "𒀸",
      "𒀼",
      "𒂷",
      "𒂼",
      "𒇴",
      "𒇵",
      "𒊩",
      "𒌆",
      "𒎏",
    ])
    expect(byName.get("AN")?.values).toEqual(["an"])
  })

  it("gives a form its sign's page", () => {
    expect(byName.get("LAGAR@g")).toMatchObject({
      oslId: "o4",
      formOf: "LAGAR",
    })
  })

  it("records the parts of a compound of encoded signs", () => {
    expect(byName.get("|GA₂×AN|")?.compound).toEqual({
      operator: "×",
      parts: ["𒂷", "𒀭"],
    })
  })

  it("records every part of a compound of more than two", () => {
    expect(byName.get("|AŠ&AŠ&AŠ|")?.compound).toEqual({
      operator: "&",
      parts: ["𒀸", "𒀸", "𒀸"],
    })
  })

  it("records a variant and its base sign", () => {
    expect(byName.get("LAGAR@g")?.variant).toEqual({ of: "𒇴", modifier: "g" })
  })

  it("keeps sequences that have values", () => {
    expect(sequences.map((s) => s.name)).toEqual([
      "|PA.SAL.TUG₂|",
      "|PA.TE.SI|",
    ])
    expect(sequences[1]).toEqual({
      chars: "𒉺𒋼𒋛",
      name: "|PA.TE.SI|",
      oslId: "o5",
      values: ["ensi₂"],
    })
  })

  it("writes a compound side by side with its parts too", () => {
    expect(byName.get("|SAL.TUG₂|")?.alternatives).toEqual(["𒊩𒌆"])
    expect(byName.get("|GA₂×AN|")).not.toHaveProperty("alternatives")
  })

  it("writes a sequence with the parts of a compound side by side in it too", () => {
    expect(sequences[0]?.alternatives).toEqual(["𒉺𒊩𒌆"])
  })
})
