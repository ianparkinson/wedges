import { describe, expect, it } from "vitest"

import type { OslData } from "../../src/core/types"
import { usageReport } from "./usageReport"

const osl: OslData = {
  signs: [{ char: "𒆕", name: "KAK", oslId: "", values: ["du₃", "ru₂"] }],
  sequences: [],
}

describe("usageReport", () => {
  it("names the sign a value belongs to", () => {
    const report = usageReport(
      osl,
      { sux: { projects: [], values: {} } },
      { sux: { projects: [], values: { "ru₂": { n: 5 }, hur: { n: 1 } } } },
    )
    expect(report).toContain("| ru₂ | 𒆕 KAK | Sumerian | 5 |")
    expect(report).toContain("| hur | not in OSL | Sumerian | 1 |")
  })

  it("says None. for a section with nothing to report", () => {
    const unchanged = { sux: { projects: [], values: { "du₃": { n: 5 } } } }
    const report = usageReport(osl, unchanged, unchanged)
    expect(report).toMatch(/### Values no longer counted\n\n.*\n\nNone\./)
  })

  it("shows the change in total uses", () => {
    const report = usageReport(
      osl,
      { akk: { projects: ["rinap"], values: { "du₃": { n: 1000 } } } },
      { akk: { projects: ["rinap", "atmbp"], values: { "du₃": { n: 1045 } } } },
    )
    expect(report).toContain(
      "| Akkadian | 1,000 → 1,045 (+45, +4.5%) | +atmbp |",
    )
  })

  it("lists at most 30 rows in a table, and counts the rest", () => {
    const values = Object.fromEntries(
      Array.from({ length: 35 }, (_, i) => [`v${i}`, { n: 100 - i }]),
    )
    const report = usageReport(
      osl,
      { sux: { projects: [], values: {} } },
      { sux: { projects: [], values } },
    )
    expect(report).toContain("| v29 |")
    expect(report).not.toContain("| v30 |")
    expect(report).toContain("And 5 more.")
  })

  it("escapes what Markdown would read as table syntax", () => {
    const report = usageReport(
      osl,
      { sux: { projects: [], values: {} } },
      { sux: { projects: [], values: { "|A.AN|": { n: 3 } } } },
    )
    expect(report).toContain("| \\|A.AN\\| |")
  })
})
