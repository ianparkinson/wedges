import { render } from "@testing-library/react"
import type { ReactNode } from "react"
import { page } from "vitest/browser"

/**
 * Renders `ui` on the page background, with a little space around it, and
 * returns a locator for that area to pass to `toMatchScreenshot`. A component
 * that fills its container's width, such as a bar, gets the viewport's width.
 */
export function renderForScreenshot(
  ui: ReactNode,
  { fullWidth = false }: { fullWidth?: boolean } = {},
) {
  render(
    <div
      data-testid="screenshot"
      style={{
        padding: "var(--space-2)",
        width: fullWidth ? "100%" : "max-content",
      }}
    >
      {ui}
    </div>,
  )
  return page.getByTestId("screenshot")
}

/**
 * Cuneiform signs in the cuneiform font, as the app's own components show
 * them, for passing to a component that takes any content.
 */
export function Signs({ children }: { children: string }) {
  return (
    <span
      style={{
        fontFamily: "var(--font-cuneiform)",
        lineHeight: 1,
        translate: "0 calc(-1 * var(--sign-lift))",
      }}
    >
      {children}
    </span>
  )
}
