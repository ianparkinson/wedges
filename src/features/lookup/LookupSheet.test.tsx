import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { typefaces } from "@/features/typeface/typefaces"
import {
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

import { LookupSheet } from "./LookupSheet"

function renderSheet(onInsert = () => {}, onClose = () => {}) {
  render(
    <LookupSheet
      signDatabase={smallDatabase}
      isOpen
      onClose={onClose}
      onInsert={onInsert}
    />,
  )
}

function results() {
  return within(screen.getByRole("grid", { name: "Results" })).getAllByRole(
    "row",
  )
}

describe("LookupSheet", () => {
  it("asks for a query before anything is typed", () => {
    renderSheet()
    expect(screen.getByText(/Type a name or value/)).toBeVisible()
  })

  it("finds a sign by a value typed without special characters", async () => {
    renderSheet()
    await userEvent.type(screen.getByRole("searchbox"), "sza")
    expect(results()[0]).toHaveAccessibleName("ŠA")
  })

  it("finds a sequence by its reading", async () => {
    renderSheet()
    await userEvent.type(screen.getByRole("searchbox"), "ensi2")
    expect(results()[0]).toHaveAccessibleName("|PA.TE.SI| ensi₂")
  })

  it("moves from the search field into the results with the down arrow key", async () => {
    const onInsert = vi.fn()
    renderSheet(onInsert)
    await userEvent.type(screen.getByRole("searchbox"), "ensi2")
    await userEvent.keyboard("{ArrowDown}")
    expect(results()[0]).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    expect(onInsert).toHaveBeenCalledExactlyOnceWith(PA + TE + SI)
  })

  it("moves back up from the first result to the search field", async () => {
    renderSheet()
    await userEvent.type(screen.getByRole("searchbox"), "an")
    await userEvent.keyboard("{ArrowDown}")
    expect(results()[0]).toHaveFocus()
    await userEvent.keyboard("{ArrowUp}")
    expect(screen.getByRole("searchbox")).toHaveFocus()
  })

  it("says so when nothing is found", async () => {
    renderSheet()
    await userEvent.type(screen.getByRole("searchbox"), "qqq")
    expect(screen.getByText("Nothing found.")).toBeVisible()
  })

  it("inserts a tapped result, clears the search, and closes", async () => {
    const onInsert = vi.fn()
    const onClose = vi.fn()
    renderSheet(onInsert, onClose)
    await userEvent.type(screen.getByRole("searchbox"), "ensi2")
    await userEvent.click(results()[0]!)
    expect(onInsert).toHaveBeenCalledExactlyOnceWith(PA + TE + SI)
    expect(onClose).toHaveBeenCalledOnce()
    expect(screen.getByRole("searchbox")).toHaveValue("")
  })

  it("opens a result's entry from its ⓘ, and goes back to the results", async () => {
    renderSheet()
    await userEvent.type(screen.getByRole("searchbox"), "sza")
    await userEvent.click(screen.getByRole("button", { name: "About ŠA" }))
    expect(screen.getByRole("dialog", { name: "ŠA" })).toBeVisible()

    await userEvent.click(
      screen.getByRole("button", { name: "Back to results" }),
    )
    expect(screen.getByRole("searchbox")).toHaveValue("sza")
  })

  it("names the typeface in an entry's note that the font lacks the sign", async () => {
    render(
      <LookupSheet
        signDatabase={smallDatabaseLacking(ŠA)}
        typeface={typefaces[1]}
        isOpen
        onClose={() => {}}
        onInsert={() => {}}
      />,
    )
    await userEvent.type(screen.getByRole("searchbox"), "sza")
    await userEvent.click(screen.getByRole("button", { name: "About ŠA" }))
    expect(
      screen.getByText(/Not available in CuneiformComposite/),
    ).toBeVisible()
  })

  it("inserts all the signs of a sequence from its entry, clears the search, and closes", async () => {
    const onInsert = vi.fn()
    const onClose = vi.fn()
    renderSheet(onInsert, onClose)
    await userEvent.type(screen.getByRole("searchbox"), "ensi2")
    await userEvent.click(
      screen.getByRole("button", { name: "About |PA.TE.SI|" }),
    )
    await userEvent.click(screen.getByRole("button", { name: "Insert" }))
    expect(onInsert).toHaveBeenCalledExactlyOnceWith(PA + TE + SI)
    expect(onClose).toHaveBeenCalledOnce()
    expect(screen.getByRole("searchbox")).toHaveValue("")
  })

  it("inserts the parts of a diri compound the font lacks, from the results and from its entry", async () => {
    const onInsert = vi.fn()
    render(
      <LookupSheet
        signDatabase={smallDatabaseLacking(NIN)}
        isOpen
        onClose={() => {}}
        onInsert={onInsert}
      />,
    )
    await userEvent.type(screen.getByRole("searchbox"), "nin")
    await userEvent.click(results()[0]!)
    expect(onInsert).toHaveBeenLastCalledWith(SAL + TUG2)

    await userEvent.type(screen.getByRole("searchbox"), "nin")
    await userEvent.click(
      screen.getByRole("button", { name: "About |SAL.TUG₂|" }),
    )
    await userEvent.click(screen.getByRole("button", { name: "Insert" }))
    expect(onInsert).toHaveBeenLastCalledWith(SAL + TUG2)
  })
})
