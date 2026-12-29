import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { Tier, type LookupResult } from "@/core/lookup"
import {
  AN as AN_CHAR,
  NIN as NIN_CHAR,
  PA,
  ŠA as ŠA_CHAR,
  SAL,
  SI,
  smallDatabase,
  smallDatabaseLacking,
  TE,
  TUG2,
} from "@test/smallDatabase"

import { ResultList } from "./ResultList"

const ŠA: LookupResult = {
  found: smallDatabase.sign(ŠA_CHAR)!,
  match: { text: "ša", kind: "value" },
  tier: Tier.Exact,
}
const AN: LookupResult = {
  found: smallDatabase.sign(AN_CHAR)!,
  match: { text: "AN", kind: "name" },
  tier: Tier.Exact,
}

describe("ResultList", () => {
  it("shows each result's name, and the value that matched", () => {
    render(
      <ResultList
        results={[ŠA]}
        signDatabase={smallDatabase}
        onInsert={() => {}}
        onInfo={() => {}}
      />,
    )
    expect(screen.getAllByRole("row")[0]).toHaveAccessibleName("ŠA ša")
  })

  it("doesn't repeat a name that matched", () => {
    render(
      <ResultList
        results={[AN]}
        signDatabase={smallDatabase}
        onInsert={() => {}}
        onInfo={() => {}}
      />,
    )
    expect(screen.getAllByRole("row")[0]).toHaveAccessibleName("AN")
  })

  it("greys only the signs the font lacks", () => {
    const ensi: LookupResult = {
      found: smallDatabase.sequence(PA + TE + SI)!,
      match: { text: "ensi₂", kind: "value" },
      tier: Tier.Exact,
    }
    render(
      <ResultList
        results={[ensi, ŠA]}
        signDatabase={smallDatabaseLacking(TE)}
        onInsert={() => {}}
        onInfo={() => {}}
      />,
    )
    const greyed = (row: number) =>
      [
        ...screen.getAllByRole("row")[row]!.querySelectorAll("[data-fallback]"),
      ].map((sign) => sign.textContent)
    expect(greyed(0)).toEqual([TE])
    expect(greyed(1)).toEqual([])
  })

  it("shows the parts of a diri compound the font lacks, not greyed", () => {
    const NIN: LookupResult = {
      found: smallDatabase.sign(NIN_CHAR)!,
      match: { text: "nin", kind: "value" },
      tier: Tier.Exact,
    }
    render(
      <ResultList
        results={[NIN]}
        signDatabase={smallDatabaseLacking(NIN_CHAR)}
        onInsert={() => {}}
        onInfo={() => {}}
      />,
    )
    const glyphs = screen.getByRole("row").querySelector("[aria-hidden]")
    expect(glyphs).toHaveTextContent(SAL + TUG2)
    expect(glyphs).not.toHaveClass("missing")
  })

  it("inserts the result tapped", async () => {
    const onInsert = vi.fn()
    const onInfo = vi.fn()
    render(
      <ResultList
        results={[ŠA, AN]}
        signDatabase={smallDatabase}
        onInsert={onInsert}
        onInfo={onInfo}
      />,
    )
    await userEvent.click(screen.getByRole("row", { name: "AN" }))
    expect(onInsert).toHaveBeenCalledExactlyOnceWith(AN)
    expect(onInfo).not.toHaveBeenCalled()
  })

  it("opens a result's Sign List entry from its ⓘ", async () => {
    const onInsert = vi.fn()
    const onInfo = vi.fn()
    render(
      <ResultList
        results={[ŠA, AN]}
        signDatabase={smallDatabase}
        onInsert={onInsert}
        onInfo={onInfo}
      />,
    )
    await userEvent.click(screen.getByRole("button", { name: "About ŠA" }))
    expect(onInfo).toHaveBeenCalledExactlyOnceWith(ŠA)
    expect(onInsert).not.toHaveBeenCalled()
  })
})
