import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it } from "vitest"

import { Tabs } from "./Tabs"

function renderTabs() {
  render(
    <Tabs
      aria-label="Fruit"
      tabs={[
        { id: "apples", title: "Apples", content: <p>Crisp.</p> },
        { id: "pears", title: "Pears", content: <p>Soft.</p> },
      ]}
    />,
  )
}

describe("Tabs", () => {
  it("shows the first tab's panel, named by its tab", () => {
    renderTabs()
    expect(screen.getByRole("tablist", { name: "Fruit" })).toBeInTheDocument()
    expect(screen.getByRole("tab", { name: "Apples" })).toHaveAttribute(
      "aria-selected",
      "true",
    )
    expect(screen.getByRole("tabpanel", { name: "Apples" })).toHaveTextContent(
      "Crisp.",
    )
  })

  it("shows another tab's panel when it is pressed", async () => {
    renderTabs()
    await userEvent.click(screen.getByRole("tab", { name: "Pears" }))
    expect(screen.getByRole("tabpanel", { name: "Pears" })).toHaveTextContent(
      "Soft.",
    )
    expect(screen.queryByText("Crisp.")).not.toBeInTheDocument()
  })

  it("moves between tabs with the arrow keys", async () => {
    renderTabs()
    await userEvent.tab()
    await userEvent.keyboard("{ArrowRight}")
    expect(screen.getByRole("tab", { name: "Pears" })).toHaveFocus()
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Soft.")
  })
})
