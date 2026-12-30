import { render } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { signRuns, SignText } from "./SignText"

const AN = "𒀭"
const KA = "𒅗"
const isKa = (char: string) => char === KA

describe("signRuns", () => {
  it("joins neighboring signs drawn in the same font into one run", () => {
    expect(signRuns([AN, AN, KA, KA, AN], isKa)).toEqual([
      { text: AN + AN, fallback: false },
      { text: KA + KA, fallback: true },
      { text: AN, fallback: false },
    ])
  })

  it("splits a string into its characters, not its UTF-16 code units", () => {
    expect(signRuns(AN + KA, isKa)).toEqual([
      { text: AN, fallback: false },
      { text: KA, fallback: true },
    ])
  })

  it("gives no runs for no signs", () => {
    expect(signRuns([], isKa)).toEqual([])
  })
})

describe("SignText", () => {
  it("lays each run out as one text node, or a marked span for the fallback font's", () => {
    const { container } = render(
      <SignText chars={AN + AN + KA} isFallback={isKa} />,
    )
    const runs = [...container.firstElementChild!.childNodes].map((node) =>
      node instanceof Element
        ? {
            fallback: node.hasAttribute("data-fallback"),
            text: node.textContent,
          }
        : node.textContent,
    )
    expect(runs).toEqual([AN + AN, { fallback: true, text: KA }])
  })
})
