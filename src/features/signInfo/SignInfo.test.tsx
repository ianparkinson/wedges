import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import type { SignListEntry } from "@/core/signs"
import { typefaces } from "@/features/typeface/typefaces"
import {
  AN,
  GA2,
  GA2_TIMES_AN,
  LAGAR,
  LAGAR_GUNU,
  NIN,
  PA,
  ŠA,
  SAL,
  SI,
  smallDatabase,
  smallDatabaseLacking,
  TE,
  TUG2,
} from "@test/smallDatabase"

import { SignInfo } from "./SignInfo"

const ša = smallDatabase.sign(ŠA)!
const ensi = smallDatabase.sequence(PA + TE + SI)!

const sign = (char: string) => smallDatabase.sign(char)!

/** The text of the description beside a term, such as Parts. */
function fact(term: string): string | null | undefined {
  return screen.getByText(term, { selector: "dt" }).nextElementSibling
    ?.textContent
}

function renderPanel(about: SignListEntry, onInsert?: () => void) {
  render(
    <SignInfo about={about} signDatabase={smallDatabase} onInsert={onInsert} />,
  )
}

describe("SignInfo", () => {
  it("shows a sign's values, code point, and Unicode block", () => {
    renderPanel(ša)
    expect(screen.getByText("ša, ša₃")).toBeVisible()
    expect(fact("Unicode")).toBe("U+122AD CUNEIFORM SIGN SHACuneiform block")
  })

  it("lists the common values in each language last, Sumerian first, with the words they write", () => {
    renderPanel(ša)
    const terms = screen.getAllByRole("term").map((t) => t.textContent)
    expect(terms.slice(-2)).toEqual(["Sumerian", "Akkadian"])
    expect(fact("Sumerian")).toBe("ša₃ šag “heart” (noun)ša")
    expect(fact("Akkadian")).toBe("ša")
  })

  it("shows no languages without usage data", () => {
    renderPanel(sign(PA))
    expect(screen.queryByText("Sumerian")).toBeNull()
  })

  it("links to the sign's page in the Oracc Sign List", () => {
    renderPanel(ša)
    expect(
      screen.getByRole("link", { name: "ŠA in the Oracc Sign List" }),
    ).toHaveAttribute("href", "https://oracc.museum.upenn.edu/osl/o0002824")
  })

  it("inserts a sign with Insert", async () => {
    const onInsert = vi.fn()
    renderPanel(ša, onInsert)
    await userEvent.click(screen.getByRole("button", { name: "Insert" }))
    expect(onInsert).toHaveBeenCalledOnce()
  })

  it("offers no Insert when there is nothing to insert", () => {
    renderPanel(ša)
    expect(screen.queryByRole("button")).not.toBeInTheDocument()
  })

  it("lists the signs a sequence is made of, by name and code point", () => {
    renderPanel(ensi)
    const signs = screen.getAllByRole("listitem")
    expect(signs.map((sign) => sign.textContent)).toEqual([
      `${PA} PA U+1227A`,
      `${TE} TE U+122FC`,
      `${SI} SI U+122DB`,
    ])
  })

  it("offers Insert for a sequence, and shows its values", () => {
    renderPanel(ensi, () => {})
    expect(screen.getByRole("button", { name: "Insert" })).toBeVisible()
    expect(screen.getByText("ensag, ensi₂, ensik")).toBeVisible()
  })

  it("shows a compound's parts, joined as its name joins them", () => {
    renderPanel(sign(GA2_TIMES_AN))
    expect(fact("Parts")).toBe(`${GA2} GA₂ × ${AN} AN`)
  })

  it("lists the signs a diri compound is written with, as for a sequence", () => {
    renderPanel(sign(NIN))
    expect(fact("Signs")).toBe(`${SAL} SAL U+122A9${TUG2} TUG₂ U+12306`)
    expect(screen.queryByText("Parts")).not.toBeInTheDocument()
  })

  it("still gives a diri compound's own code point", () => {
    renderPanel(sign(NIN))
    expect(fact("Unicode")).toBe("U+1238F CUNEIFORM SIGN NINCuneiform block")
  })

  it("shows a diri compound the typeface lacks with its parts, not greyed", () => {
    const lacking = smallDatabaseLacking(NIN)
    const { container } = render(
      <SignInfo
        about={lacking.sign(NIN)!}
        signDatabase={lacking}
        typeface={typefaces[1]}
      />,
    )
    expect(container.querySelector("p")).toHaveTextContent(SAL + TUG2)
    expect(container.querySelector("[data-fallback]")).toBeNull()
    expect(fact("Unicode")).toBe(
      "U+1238F CUNEIFORM SIGN NINCuneiform blockNot available in CuneiformComposite",
    )
  })

  it("lists a sign's variants, with their modifiers", () => {
    renderPanel(sign(LAGAR))
    expect(fact("Variants")).toBe(`${LAGAR_GUNU} LAGAR@g, gunû`)
  })

  it("says which sign a variant is a variant of", () => {
    renderPanel(sign(LAGAR_GUNU))
    expect(fact("Variant of")).toBe(`${LAGAR} LAGAR, gunû`)
  })

  it("says nothing of parts or variants for a plain sign", () => {
    renderPanel(ša)
    expect(screen.queryByText("Parts")).not.toBeInTheDocument()
    expect(screen.queryByText("Variants")).not.toBeInTheDocument()
    expect(screen.queryByText("Variant of")).not.toBeInTheDocument()
  })

  it("greys a sign the typeface lacks, and notes it beside its code point", () => {
    const lacking = smallDatabaseLacking(ŠA)
    render(
      <SignInfo
        about={lacking.sign(ŠA)!}
        signDatabase={lacking}
        typeface={typefaces[1]}
      />,
    )
    expect(screen.getByText(ŠA, { selector: "[data-fallback]" })).toBeVisible()
    expect(fact("Unicode")).toContain("Not available in CuneiformComposite")
  })

  it("greys only the signs of a sequence the typeface lacks, and notes them in its list of signs", () => {
    const lacking = smallDatabaseLacking(TE)
    render(
      <SignInfo
        about={lacking.sequence(PA + TE + SI)!}
        signDatabase={lacking}
        typeface={typefaces[1]}
      />,
    )
    // TE is greyed in the glyphs at the top, and in the list of signs.
    const greyed = [...document.querySelectorAll("[data-fallback]")]
    expect(greyed.map((sign) => sign.textContent)).toEqual([TE, TE])
    const lines = within(
      screen.getByText("Signs", { selector: "dt" })
        .nextElementSibling as HTMLElement,
    ).getAllByRole("listitem")
    expect(lines.map((line) => line.textContent)).toEqual([
      `${PA} PA U+1227A`,
      `${TE} TE U+122FCNot available in CuneiformComposite`,
      `${SI} SI U+122DB`,
    ])
  })

  it("has no note for a sign the typeface draws", () => {
    renderPanel(ša)
    expect(screen.queryByText(/Not available/)).not.toBeInTheDocument()
  })
})
