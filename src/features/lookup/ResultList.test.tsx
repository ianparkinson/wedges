import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { Tier, type LookupResult } from "@/core/lookup"
import {
  AN as AN_CHAR,
  ŠA as ŠA_CHAR,
  smallDatabase,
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
    render(<ResultList results={[ŠA]} onInsert={() => {}} onInfo={() => {}} />)
    expect(screen.getAllByRole("row")[0]).toHaveAccessibleName("ŠA ša")
  })

  it("doesn't repeat a name that matched", () => {
    render(<ResultList results={[AN]} onInsert={() => {}} onInfo={() => {}} />)
    expect(screen.getAllByRole("row")[0]).toHaveAccessibleName("AN")
  })

  it("greys a result with a sign the font lacks", () => {
    render(
      <ResultList
        results={[ŠA, AN]}
        isInFont={(char) => char !== AN_CHAR}
        onInsert={() => {}}
        onInfo={() => {}}
      />,
    )
    const glyphs = (name: string) =>
      screen
        .getByRole("row", { name: new RegExp(`^${name}`) })
        .querySelector("[aria-hidden]")
    expect(glyphs("AN")).toHaveClass("missing")
    expect(glyphs("ŠA")).not.toHaveClass("missing")
  })

  it("inserts the result tapped", async () => {
    const onInsert = vi.fn()
    const onInfo = vi.fn()
    render(
      <ResultList results={[ŠA, AN]} onInsert={onInsert} onInfo={onInfo} />,
    )
    await userEvent.click(screen.getByRole("row", { name: "AN" }))
    expect(onInsert).toHaveBeenCalledExactlyOnceWith(AN)
    expect(onInfo).not.toHaveBeenCalled()
  })

  it("opens a result's Sign List entry from its ⓘ", async () => {
    const onInsert = vi.fn()
    const onInfo = vi.fn()
    render(
      <ResultList results={[ŠA, AN]} onInsert={onInsert} onInfo={onInfo} />,
    )
    await userEvent.click(screen.getByRole("button", { name: "About ŠA" }))
    expect(onInfo).toHaveBeenCalledExactlyOnceWith(ŠA)
    expect(onInsert).not.toHaveBeenCalled()
  })
})
