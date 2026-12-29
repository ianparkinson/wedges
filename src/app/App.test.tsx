import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { drag } from "@test/drag"
import { tapText } from "@test/tapText"

import { App } from "./App"

/** Draws AN, 300 pixels across: a vertical wedge, a horizontal one and two diagonals. */
function drawAN(pad: HTMLElement) {
  drag(pad, { x: 150, y: 0 }, { x: 150, y: 300 })
  drag(pad, { x: 0, y: 150 }, { x: 300, y: 150 })
  drag(pad, { x: 42, y: 30 }, { x: 261, y: 240 })
  drag(pad, { x: 42, y: 240 }, { x: 264, y: 30 })
}

/** The text, which screen readers hear as the names of its signs. */
function text() {
  return screen.getByRole("textbox", { name: "Signs" })
}

describe("App", () => {
  it("shows the app name as the main heading", () => {
    render(<App />)
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Wedges",
    )
  })

  it("opens on an empty drawing pad", () => {
    render(<App />)
    expect(
      screen.getByRole("img", { name: "Drawing pad, 0 strokes" }),
    ).toBeInTheDocument()
  })

  it("offers AN first when AN is drawn, and picking it adds it to the text and clears the pad", async () => {
    render(<App />)
    await screen.findByText(/Draw a sign/)
    const pad = screen.getByRole("img", { name: /Drawing pad/ })

    drawAN(pad)
    const candidates = screen.getByRole("region", { name: "Candidates" })
    expect(within(candidates).getAllByRole("row")[0]).toHaveAccessibleName("AN")

    await userEvent.click(screen.getByRole("button", { name: "Accept" }))
    expect(within(text()).getByText("AN")).toBeInTheDocument()
    expect(pad).toHaveAccessibleName("Drawing pad, 0 strokes")
    expect(text()).toHaveFocus()
  })

  it("inserts a picked sign at the cursor", async () => {
    render(<App />)
    await screen.findByText(/Draw a sign/)
    const pad = screen.getByRole("img", { name: /Drawing pad/ })
    const accept = screen.getByRole("button", { name: "Accept" })
    drawAN(pad)
    await userEvent.click(accept)
    drawAN(pad)
    await userEvent.click(accept)
    tapText(45)

    drawAN(pad)
    await userEvent.click(accept)
    expect(within(text()).getByText("AN AN AN")).toBeInTheDocument()
    // Every sign is AN, so the cursor shows where the sign went: after it.
    const saved: unknown = JSON.parse(
      sessionStorage.getItem("wedges:sequence")!,
    )
    expect(saved).toMatchObject({ cursor: 2 })
  })

  it("keeps the text when the app is opened again", async () => {
    const { unmount } = render(<App />)
    await screen.findByText(/Draw a sign/)
    drawAN(screen.getByRole("img", { name: /Drawing pad/ }))
    await userEvent.click(screen.getByRole("button", { name: "Accept" }))
    unmount()

    render(<App />)
    expect(await within(text()).findByText("AN")).toBeInTheDocument()
  })

  it("inserts a sign found with Look up into the text", async () => {
    render(<App />)
    await screen.findByText(/Draw a sign/)
    await userEvent.click(screen.getByRole("button", { name: "Look up" }))
    await userEvent.type(screen.getByRole("searchbox"), "sza")
    const results = screen.getByRole("grid", { name: "Results" })
    await userEvent.click(within(results).getByRole("row", { name: "ŠA" }))

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    expect(within(text()).getByText("ŠA")).toBeInTheDocument()
    await waitFor(() => expect(text()).toHaveFocus())
  })

  it("shows a candidate's entry from its ⓘ, and inserts it from there", async () => {
    render(<App />)
    await screen.findByText(/Draw a sign/)
    const pad = screen.getByRole("img", { name: /Drawing pad/ })
    drawAN(pad)

    await userEvent.click(screen.getByRole("button", { name: "About AN" }))
    expect(screen.getByRole("dialog", { name: "AN" })).toBeVisible()
    await userEvent.click(screen.getByRole("button", { name: "Insert" }))

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    expect(within(text()).getByText("AN")).toBeInTheDocument()
    expect(pad).toHaveAccessibleName("Drawing pad, 0 strokes")
    await waitFor(() => expect(text()).toHaveFocus())
  })

  it("offers the sign before the cursor as a suggestion, opening its entry without Insert", async () => {
    render(<App />)
    await screen.findByText(/Draw a sign/)
    drawAN(screen.getByRole("img", { name: /Drawing pad/ }))
    await userEvent.click(screen.getByRole("button", { name: "Accept" }))

    const suggestions = screen.getByRole("group", { name: "Suggestions" })
    await userEvent.click(
      within(suggestions).getByRole("button", { name: /^AN / }),
    )
    expect(screen.getByRole("dialog", { name: "AN" })).toBeVisible()
    expect(
      screen.queryByRole("button", { name: "Insert" }),
    ).not.toBeInTheDocument()
  })

  it("opens About from the header", async () => {
    render(<App />)
    await userEvent.click(screen.getByRole("button", { name: "About Wedges" }))
    expect(screen.getByRole("dialog", { name: "About Wedges" })).toBeVisible()
  })

  it("opens the Typeface sheet from the header, and saves the choice it closes with", async () => {
    render(<App />)
    await userEvent.click(
      screen.getByRole("button", { name: "Typeface: Noto Sans Cuneiform" }),
    )
    expect(screen.getByRole("dialog", { name: "Typeface" })).toBeVisible()

    await userEvent.click(
      screen.getByRole("radio", { name: "CuneiformComposite" }),
    )
    expect(localStorage.getItem("wedges:typeface")).toBe("cuneiformComposite")
    expect(screen.queryByRole("dialog", { name: "Typeface" })).toBeNull()
    expect(
      screen.getByRole("button", { name: "Typeface: CuneiformComposite" }),
    ).toBeInTheDocument()
  })

  it("shows signs in a typeface once someone picks it", async () => {
    render(<App />)
    await userEvent.click(
      screen.getByRole("button", { name: "Typeface: Noto Sans Cuneiform" }),
    )
    await userEvent.click(
      screen.getByRole("radio", { name: "CuneiformComposite" }),
    )
    await waitFor(() =>
      expect(
        document.documentElement.style.getPropertyValue("--font-cuneiform"),
      ).toBe('"CuneiformComposite", "Noto Sans Cuneiform", sans-serif'),
    )
  })

  it("covers the app, saying so, while a picked typeface loads", async () => {
    let fontLoaded = () => {}
    const font = new Promise<FontFace[]>((resolve) => {
      fontLoaded = () => resolve([])
    })
    const load = vi.spyOn(document.fonts, "load").mockReturnValue(font)
    render(<App />)
    await userEvent.click(
      screen.getByRole("button", { name: "Typeface: Noto Sans Cuneiform" }),
    )
    await userEvent.click(
      screen.getByRole("radio", { name: "CuneiformComposite" }),
    )
    expect(screen.getByText(/^Loading/)).toHaveTextContent(
      "Loading CuneiformComposite…",
    )
    expect(
      screen.getByRole("heading", { level: 1 }).closest("[inert]"),
    ).not.toBeNull()

    fontLoaded()
    load.mockRestore()
    await waitFor(() =>
      expect(screen.queryByText("Loading CuneiformComposite…")).toBeNull(),
    )
    expect(
      screen.getByRole("heading", { level: 1 }).closest("[inert]"),
    ).toBeNull()
  })
})
