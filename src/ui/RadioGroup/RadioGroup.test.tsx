import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { Radio, RadioGroup } from "./RadioGroup"

function renderGroup(onChange = vi.fn()) {
  render(
    <RadioGroup
      label="Size"
      description="Pick one."
      value="small"
      onChange={onChange}
    >
      <Radio value="small">Small</Radio>
      <Radio value="large" details={<a href="#sizes">About sizes</a>}>
        Large
      </Radio>
    </RadioGroup>,
  )
  return onChange
}

describe("RadioGroup", () => {
  it("is a labelled group with its description, the chosen option checked", () => {
    renderGroup()
    const group = screen.getByRole("radiogroup", { name: "Size" })
    expect(group).toHaveAccessibleDescription("Pick one.")
    expect(screen.getByRole("radio", { name: "Small" })).toBeChecked()
    expect(screen.getByRole("radio", { name: "Large" })).not.toBeChecked()
  })

  it("can be named without showing a label", () => {
    render(
      <RadioGroup aria-label="Size" value="small" onChange={() => {}}>
        <Radio value="small">Small</Radio>
      </RadioGroup>,
    )
    expect(screen.getByRole("radiogroup", { name: "Size" })).toBeInTheDocument()
  })

  it("shows an option's details outside its radio", () => {
    renderGroup()
    expect(screen.getByRole("radio", { name: "Large" })).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "About sizes" })).toBeVisible()
  })

  it("reports the option someone picks", async () => {
    const onChange = renderGroup()
    await userEvent.click(screen.getByRole("radio", { name: "Large" }))
    expect(onChange).toHaveBeenCalledWith("large")
  })
})
