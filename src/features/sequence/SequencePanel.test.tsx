import { fireEvent, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { type SequenceState } from "@/core/sequence"
import { SignDatabase } from "@/core/signs"
import { typefaces } from "@/features/typeface/typefaces"
import { tapText } from "@test/tapText"

import { SequencePanel } from "./SequencePanel"

const AN = "𒀭"
const KA = "𒅗"

// As if the font drew AN but lacked KA.
const database = new SignDatabase(
  {
    signs: [
      { chars: AN, name: "AN", oslId: "o0000099", values: ["an"] },
      { chars: KA, name: "KA", oslId: "o0000342", values: ["ka"] },
    ],
  },
  { font: { name: "Test Font", chars: AN } },
)

function renderPanel(sequence: SequenceState) {
  const onAction = vi.fn()
  render(
    <SequencePanel
      sequence={sequence}
      onAction={onAction}
      signDatabase={database}
    />,
  )
  return onAction
}

describe("SequencePanel", () => {
  it("is a text field that reads out each sign by name", () => {
    renderPanel({ items: [AN, KA, AN], cursor: 3, cursorPlaced: false })
    const text = screen.getByRole("textbox", { name: "Signs" })
    expect(text).toHaveAccessibleDescription(
      "Draw or look up signs to add them",
    )
    expect(within(text).getByText("AN KA AN")).toBeInTheDocument()
  })

  it("lays the signs out as runs of text, marking those the font lacks, to be drawn in the fallback's", () => {
    renderPanel({ items: [AN, AN, KA, KA, AN], cursor: 5, cursorPlaced: false })
    const signs = screen
      .getByRole("textbox", { name: "Signs" })
      .querySelector("[data-signs]")!
    const runs = [...signs.childNodes].map((node) =>
      node instanceof Element && node.hasAttribute("data-fallback")
        ? { fallback: node.textContent }
        : node.textContent,
    )
    expect(runs).toEqual([AN + AN, { fallback: KA + KA }, AN])
  })

  it("parts the text at the cursor", () => {
    renderPanel({ items: [AN, AN, AN], cursor: 1, cursorPlaced: true })
    const signs = screen
      .getByRole("textbox", { name: "Signs" })
      .querySelector("[data-signs]")!
    expect([...signs.childNodes].map((node) => node.textContent)).toEqual([
      AN,
      "",
      AN + AN,
    ])
  })

  it("names a sign by its character until the sign data has loaded", () => {
    render(
      <SequencePanel
        sequence={{ items: [AN], cursor: 1, cursorPlaced: false }}
        onAction={() => {}}
        signDatabase={undefined}
      />,
    )
    const text = screen.getByRole("textbox", { name: "Signs" })
    expect(within(text).getByText(AN, { selector: "span" })).toBeInTheDocument()
  })

  it("moves the cursor to the gap between signs nearest a tap", () => {
    const onAction = renderPanel({
      items: [AN, KA],
      cursor: 2,
      cursorPlaced: false,
    })

    // Each sign is 40 pixels wide: AN from 0 to 40, KA from 40 to 80.
    tapText(10)
    tapText(30)
    tapText(300)
    expect(onAction.mock.calls).toEqual([
      [{ kind: "moveCursor", to: 0 }],
      [{ kind: "moveCursor", to: 1 }],
      [{ kind: "moveCursor", to: 2 }],
    ])
  })

  it("puts the cursor either side of a sign the font lacks, though it is lifted by another amount", () => {
    const onAction = renderPanel({
      items: [AN, KA, AN],
      cursor: 3,
      cursorPlaced: false,
    })

    // KA, from 40 to 80, is drawn in the fallback font.
    tapText(45)
    tapText(75)
    expect(onAction.mock.calls).toEqual([
      [{ kind: "moveCursor", to: 1 }],
      [{ kind: "moveCursor", to: 2 }],
    ])
  })

  it("moves the cursor one sign with the left and right arrow keys", async () => {
    const onAction = renderPanel({
      items: [AN, KA],
      cursor: 1,
      cursorPlaced: false,
    })
    await userEvent.tab()
    expect(screen.getByRole("textbox", { name: "Signs" })).toHaveFocus()

    await userEvent.keyboard("{ArrowLeft}")
    expect(onAction).toHaveBeenLastCalledWith({ kind: "moveCursor", to: 0 })
    await userEvent.keyboard("{ArrowRight}")
    expect(onAction).toHaveBeenLastCalledWith({ kind: "moveCursor", to: 2 })
  })

  it("moves the cursor to the start and end with Home and End", async () => {
    const onAction = renderPanel({
      items: [AN, KA, AN],
      cursor: 1,
      cursorPlaced: false,
    })
    await userEvent.tab()
    await userEvent.keyboard("{Home}{End}")
    expect(onAction.mock.calls).toEqual([
      [{ kind: "moveCursor", to: 0 }],
      [{ kind: "moveCursor", to: 3 }],
    ])
  })

  it("moves the cursor to the start and end with the up and down arrow keys on one line", async () => {
    const onAction = renderPanel({
      items: [AN, KA, AN],
      cursor: 1,
      cursorPlaced: false,
    })
    await userEvent.tab()
    await userEvent.keyboard("{ArrowUp}{ArrowDown}")
    expect(onAction.mock.calls).toEqual([
      [{ kind: "moveCursor", to: 0 }],
      [{ kind: "moveCursor", to: 3 }],
    ])
  })

  it("deletes the sign before or after the cursor with Backspace and Delete", async () => {
    const onAction = renderPanel({
      items: [AN, KA],
      cursor: 1,
      cursorPlaced: false,
    })
    await userEvent.tab()
    await userEvent.keyboard("{Backspace}{Delete}")
    expect(onAction.mock.calls).toEqual([
      [{ kind: "deleteBackward" }],
      [{ kind: "deleteForward" }],
    ])
  })

  it("leaves the arrow keys alone when the text doesn't have focus", async () => {
    const onAction = renderPanel({
      items: [AN, KA],
      cursor: 1,
      cursorPlaced: false,
    })
    await userEvent.keyboard("{ArrowLeft}")
    expect(onAction).not.toHaveBeenCalled()
  })

  it("leaves arrow keys with a modifier to the browser", async () => {
    const onAction = renderPanel({
      items: [AN, KA],
      cursor: 1,
      cursorPlaced: false,
    })
    await userEvent.tab()
    await userEvent.keyboard(
      "{Shift>}{ArrowLeft}{/Shift}{Alt>}{ArrowLeft}{/Alt}",
    )
    expect(onAction).not.toHaveBeenCalled()
  })

  it("deletes backward and clears", async () => {
    const onAction = renderPanel({
      items: [AN],
      cursor: 1,
      cursorPlaced: false,
    })
    await userEvent.click(screen.getByRole("button", { name: "Backspace" }))
    await userEvent.click(screen.getByRole("button", { name: "Clear" }))
    expect(onAction.mock.calls).toEqual([
      [{ kind: "deleteBackward" }],
      [{ kind: "clear" }],
    ])
  })

  it("copies selected signs as one run, without their names", () => {
    renderPanel({ items: [AN, KA], cursor: 2, cursorPlaced: false })
    const text = screen.getByRole("textbox", { name: "Signs" })
    document.getSelection()!.selectAllChildren(text)
    const setData = vi.fn()

    fireEvent.copy(text, { clipboardData: { setData } })
    expect(setData).toHaveBeenCalledWith("text/plain", AN + KA)
  })

  it("copies the signs in the typeface's font, then the fallback's", () => {
    render(
      <SequencePanel
        sequence={{ items: [AN, KA], cursor: 2, cursorPlaced: false }}
        onAction={() => {}}
        signDatabase={database}
        typeface={typefaces[1]}
      />,
    )
    const text = screen.getByRole("textbox", { name: "Signs" })
    document.getSelection()!.selectAllChildren(text)
    const setData = vi.fn()

    fireEvent.copy(text, { clipboardData: { setData } })
    expect(setData).toHaveBeenCalledWith(
      "text/html",
      `<span style="font-family: 'CuneiformComposite', 'Noto Sans Cuneiform'">${AN}${KA}</span>`,
    )
  })

  it("leaves a selection that reaches beyond the text to the browser", () => {
    renderPanel({ items: [AN, KA], cursor: 2, cursorPlaced: false })
    document.getSelection()!.selectAllChildren(document.body)
    const setData = vi.fn()

    fireEvent.copy(screen.getByRole("textbox", { name: "Signs" }), {
      clipboardData: { setData },
    })
    expect(setData).not.toHaveBeenCalled()
  })

  it("disables Backspace at the start, and Clear when empty", () => {
    renderPanel({ items: [], cursor: 0, cursorPlaced: false })
    expect(screen.getByRole("button", { name: "Backspace" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "Clear" })).toBeDisabled()
  })
})
