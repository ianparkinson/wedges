import { fireEvent, screen } from "@testing-library/react"
import { vi } from "vitest"

/** The width of each sign in the text, in CSS pixels. */
const SIGN_WIDTH = 40

/** The height of the line of signs, in CSS pixels. */
const LINE_HEIGHT = 50

/**
 * Taps the text at `x` pixels from its left edge, with its signs laid out in
 * one row, each 40 pixels wide. jsdom does no layout of its own, so the
 * boxes of the signs and of the items holding them are made up. A sign the
 * fallback font draws is lifted by another amount, as in the app.
 */
export function tapText(x: number) {
  const text = screen.getByRole("textbox", { name: "Signs" })
  const signs = text.querySelectorAll("[data-sign]")
  signs.forEach((sign, i) => {
    const box = { x: i * SIGN_WIDTH, width: SIGN_WIDTH, height: LINE_HEIGHT }
    vi.spyOn(sign.parentElement!, "getBoundingClientRect").mockReturnValue(
      DOMRect.fromRect({ ...box, y: 0 }),
    )
    const lift = sign.hasAttribute("data-fallback") ? 3 : 0
    vi.spyOn(sign, "getBoundingClientRect").mockReturnValue(
      DOMRect.fromRect({ ...box, y: -lift }),
    )
  })
  fireEvent.click(text, {
    clientX: x,
    clientY: LINE_HEIGHT / 2,
  })
}
