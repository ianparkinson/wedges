import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { TypefaceButton } from "./TypefaceButton"
import { typefaces } from "./typefaces"

const composite = typefaces.find(({ id }) => id === "cuneiformComposite")!

describe("TypefaceButton", () => {
  it("is named for the chosen typeface, and shows IGI in it", () => {
    render(<TypefaceButton chosen={composite} onPress={() => {}} />)
    const button = screen.getByRole("button", {
      name: "Typeface: CuneiformComposite",
    })
    expect(button).toHaveTextContent("𒅆")
    expect(button).toHaveAccessibleName("Typeface: CuneiformComposite")
    expect(
      screen.getByText("𒅆").style.getPropertyValue("--font-cuneiform"),
    ).toBe(`"CuneiformComposite", "Noto Sans Cuneiform", sans-serif`)
  })

  it("reports a press", async () => {
    const onPress = vi.fn()
    render(<TypefaceButton chosen={composite} onPress={onPress} />)
    await userEvent.click(screen.getByRole("button"))
    expect(onPress).toHaveBeenCalled()
  })
})
