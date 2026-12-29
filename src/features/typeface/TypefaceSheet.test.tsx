import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { defaultTypeface, typefaces } from "./typefaces"
import { TypefaceSheet } from "./TypefaceSheet"

const composite = typefaces.find(({ id }) => id === "cuneiformComposite")!

describe("TypefaceSheet", () => {
  it("offers each typeface by name, with the chosen one checked", () => {
    render(
      <TypefaceSheet
        isOpen
        onClose={() => {}}
        chosen={composite}
        onChoose={() => {}}
      />,
    )
    const radios = screen.getAllByRole("radio")
    expect(radios.map((radio) => radio.closest("label")?.textContent)).toEqual(
      typefaces.map(({ name }) => expect.stringContaining(name) as string),
    )
    expect(
      screen.getByRole("radio", { name: "CuneiformComposite" }),
    ).toBeChecked()
    expect(
      screen.getByRole("radiogroup", { name: "Typeface" }),
    ).toHaveAccessibleDescription("Your choice is saved in this browser.")
  })

  it("shows sample signs in each typeface's font", () => {
    render(
      <TypefaceSheet
        isOpen
        onClose={() => {}}
        chosen={defaultTypeface}
        onChoose={() => {}}
      />,
    )
    const samples = screen.getAllByText("𒀀").map((sign) => sign.parentElement!)
    expect(
      samples.map((sample) =>
        sample.style.getPropertyValue("--font-cuneiform"),
      ),
    ).toEqual([
      `"Noto Sans Cuneiform", sans-serif`,
      `"CuneiformComposite", "Noto Sans Cuneiform", sans-serif`,
    ])
  })

  it("describes each typeface, with links to its source and its TTF", () => {
    render(
      <TypefaceSheet
        isOpen
        onClose={() => {}}
        chosen={defaultTypeface}
        onChoose={() => {}}
      />,
    )
    expect(screen.getByText(composite.description)).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Source: Oracc" })).toHaveAttribute(
      "href",
      composite.source.url,
    )
    const downloads = screen.getAllByRole("link", { name: "Download TTF" })
    expect(downloads.map((link) => link.getAttribute("download"))).toEqual([
      "NotoSansCuneiform-Regular.ttf",
      "CuneiformComposite.ttf",
    ])
  })

  it("reports the typeface someone picks", async () => {
    const onChoose = vi.fn()
    render(
      <TypefaceSheet
        isOpen
        onClose={() => {}}
        chosen={defaultTypeface}
        onChoose={onChoose}
      />,
    )
    await userEvent.click(
      screen.getByRole("radio", { name: "CuneiformComposite" }),
    )
    expect(onChoose).toHaveBeenCalledWith(composite)
  })

  it("picks a typeface when someone presses its description", async () => {
    const onChoose = vi.fn()
    render(
      <TypefaceSheet
        isOpen
        onClose={() => {}}
        chosen={defaultTypeface}
        onChoose={onChoose}
      />,
    )
    await userEvent.click(screen.getByText(composite.description))
    expect(onChoose).toHaveBeenCalledWith(composite)
  })

  it("closes once someone presses a typeface", async () => {
    const onChoose = vi.fn()
    const onClose = vi.fn()
    render(
      <TypefaceSheet
        isOpen
        onClose={onClose}
        chosen={defaultTypeface}
        onChoose={onChoose}
      />,
    )
    await userEvent.click(screen.getByText(composite.description))
    expect(onChoose).toHaveBeenCalledWith(composite)
    expect(onClose).toHaveBeenCalledOnce()
  })

  it("stays open when someone picks a typeface with the arrow keys", async () => {
    const onChoose = vi.fn()
    const onClose = vi.fn()
    render(
      <TypefaceSheet
        isOpen
        onClose={onClose}
        chosen={defaultTypeface}
        onChoose={onChoose}
      />,
    )
    screen.getByRole("radio", { name: defaultTypeface.name }).focus()
    await userEvent.keyboard("{ArrowDown}")
    expect(onChoose).toHaveBeenCalledWith(composite)
    expect(onClose).not.toHaveBeenCalled()
  })
})
