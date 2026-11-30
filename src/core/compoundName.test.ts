import { describe, expect, it } from "vitest"

import { compoundParts, splitCompound } from "./compoundName"

describe("splitCompound", () => {
  it.each([
    ["|GA₂×AN|", "×", ["GA₂", "AN"]],
    ["|A×LAGAR@g|", "×", ["A", "LAGAR@g"]],
    ["|AB×(U.U.U)|", "×", ["AB", "|U.U.U|"]],
    ["|(AŠ&AŠ&AŠ)%(AŠ&AŠ&AŠ)|", "%", ["|AŠ&AŠ&AŠ|", "|AŠ&AŠ&AŠ|"]],
    ["|AŠ&AŠ&AŠ|", "&", ["AŠ", "AŠ", "AŠ"]],
    ["|U.U.U|", ".", ["U", "U", "U"]],
  ])("splits %s", (name, operator, parts) => {
    expect(splitCompound(name)).toEqual({ operator, parts })
  })

  it.each(["AN", "|AB×(U.U.U).KU₃|", "|×AN|", "|AN×|"])(
    "rejects %s",
    (name) => {
      expect(splitCompound(name)).toBeNull()
    },
  )
})

describe("compoundParts", () => {
  it.each([
    ["|GA₂×(A.DA.HA)|", ["GA₂", "|A.DA.HA|"]],
    ["|DAG.KISIM₅×AMAR|", ["DAG", "KISIM₅", "AMAR"]],
  ])("splits %s", (name, parts) => {
    expect(compoundParts(name)).toEqual(parts)
  })

  it.each(["AN", "|(EZEN×BAD)@s|", "|AN×|"])("rejects %s", (name) => {
    expect(compoundParts(name)).toBeNull()
  })
})
