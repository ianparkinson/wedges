import { unicodeNames } from "virtual:unicode"
import { describe, expect, it } from "vitest"

describe("the Unicode names", () => {
  it("use Unicode's correction where it has one", () => {
    // UnicodeData.txt names U+12327 CUNEIFORM SIGN UN GUNU, and
    // NameAliases.txt corrects it to CUNEIFORM SIGN KALAM.
    expect(unicodeNames["\u{12327}"]).toBe("CUNEIFORM SIGN KALAM")
  })

  it("name both characters of a double-encoded sign", () => {
    expect(unicodeNames["\u{1203C}"]).toBe(
      "CUNEIFORM SIGN ASH OVER ASH OVER ASH",
    )
    expect(unicodeNames["\u{1243A}"]).toBe(
      "CUNEIFORM NUMERIC SIGN THREE VARIANT FORM ESH16",
    )
  })
})
