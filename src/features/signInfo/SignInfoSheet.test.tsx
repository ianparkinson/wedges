import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { ŠA, smallDatabase } from "@test/smallDatabase"

import { SignInfoSheet } from "./SignInfoSheet"

const ša = smallDatabase.sign(ŠA)!

describe("SignInfoSheet", () => {
  it("shows the sign in a dialog named after it", () => {
    render(
      <SignInfoSheet
        about={ša}
        signDatabase={smallDatabase}
        onClose={() => {}}
      />,
    )
    expect(screen.getByRole("dialog", { name: "ŠA" })).toBeVisible()
  })

  it("shows nothing without a sign", () => {
    render(
      <SignInfoSheet
        about={undefined}
        signDatabase={smallDatabase}
        onClose={() => {}}
      />,
    )
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("closes after inserting", async () => {
    const onInsert = vi.fn()
    const onClose = vi.fn()
    render(
      <SignInfoSheet
        about={ša}
        signDatabase={smallDatabase}
        onClose={onClose}
        onInsert={onInsert}
      />,
    )
    await userEvent.click(screen.getByRole("button", { name: "Insert" }))
    expect(onInsert).toHaveBeenCalledOnce()
    expect(onClose).toHaveBeenCalledOnce()
  })
})
