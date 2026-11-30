import { describe, expect, it } from "vitest"

import type { PartSource } from "./draftShapes"
import { namedSources, nameParts } from "./nameParts"

describe("nameParts", () => {
  it("finds the signs inside and outside a compound, and the group", () => {
    expect(nameParts("|GA₂×(A.DA.HA)|")).toEqual([
      "GA₂",
      "|A.DA.HA|",
      "A",
      "DA",
      "HA",
    ])
  })

  it("splits at every operator", () => {
    expect(nameParts("|A.B×C&D%E+F|")).toEqual(["A", "B", "C", "D", "E", "F"])
  })

  it("names each sign once", () => {
    expect(nameParts("|LAGAB×(GUD&GUD)|")).toEqual([
      "LAGAB",
      "|GUD&GUD|",
      "GUD",
    ])
  })

  it("gives a modified part and then the plain sign", () => {
    expect(nameParts("|KA@t×GI~a|")).toEqual(["KA@t", "KA", "GI~a", "GI"])
    expect(nameParts("KA@t")).toEqual(["KA"])
  })

  it("gives a number of a sign and then the sign", () => {
    expect(nameParts("|EZEN×2(DIŠ@t)|")).toEqual([
      "EZEN",
      "2(DIŠ@t)",
      "DIŠ@t",
      "DIŠ",
    ])
  })

  it("splits a compound whose operators differ", () => {
    expect(nameParts("|DAG.KISIM₅×AMAR|")).toEqual(["DAG", "KISIM₅", "AMAR"])
  })

  it("finds nothing in a simple sign's name", () => {
    expect(nameParts("AN")).toEqual([])
  })
})

describe("namedSources", () => {
  const sign = (name: string): PartSource => ({
    label: name,
    name,
    head: { kind: "group", from: name },
    shapes: [],
  })
  const template = (name: string): PartSource => ({
    label: `template ${name}`,
    head: { kind: "template", name },
    shapes: [],
  })
  const sources = [
    template("GA₂ frame"),
    template("GA₂ frame 2"),
    template("GA₂X frame"),
    sign("A"),
    sign("DA"),
    sign("GA₂"),
    sign("KA"),
  ]

  it("offers the templates named after each part, then the part", () => {
    expect(
      namedSources("|GA₂×(A.DA.HA)|", sources).map((s) => s.label),
    ).toEqual(["template GA₂ frame", "template GA₂ frame 2", "GA₂", "A", "DA"])
  })

  it("offers nothing for a sign with no name", () => {
    expect(namedSources(undefined, sources)).toEqual([])
  })
})
