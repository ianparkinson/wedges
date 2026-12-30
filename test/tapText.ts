import { fireEvent, screen } from "@testing-library/react"

/** The width of each sign in the text, in CSS pixels. */
const SIGN_WIDTH = 40

/** The height of the line of signs, in CSS pixels. */
const LINE_HEIGHT = 50

/**
 * Taps the text at `x` pixels from its left edge, with its signs laid out in
 * one row, each 40 pixels wide. jsdom does no layout of its own, nor measures
 * ranges of text, so the box of each sign's range of characters is made up,
 * from how many characters come before it. Each sign is one character. A
 * sign the fallback font draws is lifted by another amount, as in the app.
 */
export function tapText(x: number) {
  const text = screen.getByRole("textbox", { name: "Signs" })
  const signs = text.querySelector("[data-signs]")!
  Object.defineProperty(Range.prototype, "getBoundingClientRect", {
    configurable: true,
    value(this: Range) {
      const before = document.createRange()
      before.setStart(signs, 0)
      before.setEnd(this.startContainer, this.startOffset)
      const index = [...before.toString()].length
      const lift = this.startContainer.parentElement!.closest("[data-fallback]")
        ? 3
        : 0
      return DOMRect.fromRect({
        x: index * SIGN_WIDTH,
        y: -lift,
        width: SIGN_WIDTH,
        height: LINE_HEIGHT,
      })
    },
  })
  fireEvent.click(text, {
    clientX: x,
    clientY: LINE_HEIGHT / 2,
  })
}
