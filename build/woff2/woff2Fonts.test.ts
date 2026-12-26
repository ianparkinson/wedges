import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  statSync,
  utimesSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

import { beforeEach, describe, expect, it } from "vitest"

import { testFont } from "@test/testFont"

import { woff2Fonts, writeWoff2Fonts, type Woff2Font } from "./woff2Fonts"

let font: Woff2Font

beforeEach(() => {
  const folder = mkdtempSync(join(tmpdir(), "woff2-"))
  mkdirSync(join(folder, "ttf", "test"), { recursive: true })
  ;[font] = woff2Fonts(join(folder, "ttf"), join(folder, "woff2"), [
    "test/Test-Regular.ttf",
  ]) as [Woff2Font]
  writeFileSync(font.ttf, new Uint8Array(testFont().toArrayBuffer()))
})

describe("woff2Fonts", () => {
  it("puts each WOFF2 at its TTF's path in the other folder", () => {
    expect(woff2Fonts("/ttf", "/woff2", ["noto/Noto.ttf"])).toEqual([
      { ttf: "/ttf/noto/Noto.ttf", woff2: "/woff2/noto/Noto.woff2" },
    ])
  })
})

describe("writeWoff2Fonts", () => {
  it("writes the WOFF2, making its folders", async () => {
    expect(await writeWoff2Fonts([font])).toEqual([font])
    const woff2 = readFileSync(font.woff2)
    expect(woff2.subarray(0, 4).toString("latin1")).toBe("wOF2")
  })

  it("leaves a WOFF2 that is newer than its TTF", async () => {
    await writeWoff2Fonts([font])
    expect(await writeWoff2Fonts([font])).toEqual([])
  })

  it("rewrites a WOFF2 that is older than its TTF", async () => {
    await writeWoff2Fonts([font])
    const later = statSync(font.woff2).mtime.getTime() / 1000 + 60
    utimesSync(font.ttf, later, later)
    expect(await writeWoff2Fonts([font])).toEqual([font])
  })
})
