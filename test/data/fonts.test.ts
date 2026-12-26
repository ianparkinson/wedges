import { createHash } from "node:crypto"
import { readdirSync, readFileSync } from "node:fs"
import { basename } from "node:path"

import { describe, expect, it } from "vitest"

import type { SkeletonFile } from "@/core/types"
import { typefaces } from "@/features/typeface/typefaces"
import { skeletonFonts } from "@/review/redraw/fonts"
import { readFont } from "@/review/redraw/glyphs"

const skeletonIds = readdirSync("data/skeletons").map((name) =>
  basename(name, ".json"),
)

it("names a font for each skeleton file, and only for those", () => {
  expect(Object.keys(skeletonFonts).toSorted()).toEqual(skeletonIds.toSorted())
})

describe.each(typefaces)(
  "the typeface $name",
  ({ id, name, lineMiddle, signMiddle }) => {
    it("has a skeleton file", () => {
      expect(skeletonIds).toContain(id)
    })

    it("is named as its font names itself", () => {
      const bytes = readFileSync(`data/fonts/${skeletonFonts[id]!.path}`)
      const font = readFont(
        bytes.buffer.slice(
          bytes.byteOffset,
          bytes.byteOffset + bytes.byteLength,
        ),
      )
      expect(font.getEnglishName("fontFamily")).toBe(name)
    })

    it("knows where its line and signs are centered", () => {
      const bytes = readFileSync(`data/fonts/${skeletonFonts[id]!.path}`)
      const font = readFont(
        bytes.buffer.slice(
          bytes.byteOffset,
          bytes.byteOffset + bytes.byteLength,
        ),
      )
      const { ascender, descender, unitsPerEm } = font
      expect(lineMiddle).toBeCloseTo((ascender + descender) / 2 / unitsPerEm, 2)

      // The median middle of the signs' ink, in the main Cuneiform block.
      const middles: number[] = []
      for (let code = 0x12000; code <= 0x123ff; code++) {
        const glyph = font.charToGlyph(String.fromCodePoint(code))
        if (glyph.index === 0) continue
        const { y1, y2 } = glyph.getBoundingBox()
        middles.push((y1 + y2) / 2)
      }
      middles.sort((a, b) => a - b)
      const median = middles[Math.floor(middles.length / 2)]!
      expect(signMiddle).toBeCloseTo(median / unitsPerEm, 2)
    })

    it("has a font in fonts.css", () => {
      const css = readFileSync("src/app/fonts.css", "utf8")
      expect(css).toContain(`font-family: "${name}";`)
    })
  },
)

describe.each(skeletonIds)("data/skeletons/%s.json", (id) => {
  const path = `data/skeletons/${id}.json`
  const { font } = JSON.parse(readFileSync(path, "utf8")) as SkeletonFile

  it("was traced over its font", () => {
    // A font update can move glyphs, so after one, check the skeletons
    // against the new font before updating the hash.
    const bytes = readFileSync(`data/fonts/${skeletonFonts[id]!.path}`)
    const sha256 = createHash("sha256").update(bytes).digest("hex")
    expect(sha256).toBe(font.sha256)
  })

  it("draws heads as deep as the file says, in an outlined font", () => {
    const { headAspect } = JSON.parse(
      readFileSync(path, "utf8"),
    ) as SkeletonFile
    const { style, signStyles = {} } = skeletonFonts[id]!
    for (const drawn of [style, ...Object.values(signStyles)]) {
      if (drawn.kind === "outlined") expect(drawn.headAspect).toBe(headAspect)
    }
  })

  it("has every sign that its font draws in another style", () => {
    const { skeletons } = JSON.parse(readFileSync(path, "utf8")) as SkeletonFile
    const { signStyles = {} } = skeletonFonts[id]!
    expect(skeletons.map((s) => s.text)).toEqual(
      expect.arrayContaining(Object.keys(signStyles)),
    )
  })
})
