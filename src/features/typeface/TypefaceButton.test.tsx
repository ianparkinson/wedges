import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { fontSamples } from "virtual:font-samples"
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
    expect(button).toHaveAccessibleName("Typeface: CuneiformComposite")
    expect(button.querySelector("path")).toHaveAttribute(
      "d",
      fontSamples["CuneiformComposite"]!["𒅆"]!.d,
    )
  })

  it("reports a press", async () => {
    const onPress = vi.fn()
    render(<TypefaceButton chosen={composite} onPress={onPress} />)
    await userEvent.click(screen.getByRole("button"))
    expect(onPress).toHaveBeenCalled()
  })
})
