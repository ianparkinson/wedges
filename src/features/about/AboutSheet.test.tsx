import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { AboutSheet } from "./AboutSheet"

async function openTab(name: string) {
  render(<AboutSheet isOpen onClose={() => {}} />)
  await userEvent.click(screen.getByRole("tab", { name }))
}

describe("AboutSheet", () => {
  it("opens on How to, which says how to draw a wedge and a Winkelhaken", () => {
    render(<AboutSheet isOpen onClose={() => {}} />)
    expect(screen.getByRole("tabpanel", { name: "How to" })).toBeVisible()
    expect(screen.getByText("A wedge:").parentElement).toHaveTextContent(
      "drag towards its tail",
    )
    expect(screen.getByText("A Winkelhaken:").parentElement).toHaveTextContent(
      "without lifting your finger",
    )
  })

  it("lists what's new under dates", async () => {
    await openTab("What's new")
    expect(
      screen.getByRole("heading", { name: "November 11, 2026" }),
    ).toBeInTheDocument()
    expect(screen.getByText(/^First release\./)).toBeInTheDocument()
  })

  it("gives the contact email address", async () => {
    await openTab("About")
    expect(
      screen.getByRole("link", { name: "wedges@ianparkinson.uk" }),
    ).toHaveAttribute("href", "mailto:wedges@ianparkinson.uk")
  })

  it("links to the source repository", async () => {
    await openTab("About")
    expect(screen.getByRole("link", { name: "GitHub" })).toHaveAttribute(
      "href",
      "https://github.com/ianparkinson/wedges",
    )
  })

  it("sends bugs to GitHub issues, and questions and suggestions to discussions", async () => {
    await openTab("About")
    expect(screen.getByRole("link", { name: "report a bug" })).toHaveAttribute(
      "href",
      "https://github.com/ianparkinson/wedges/issues/new?title=",
    )
    expect(
      screen.getByRole("link", { name: "start a discussion" }),
    ).toHaveAttribute(
      "href",
      "https://github.com/ianparkinson/wedges/discussions/new/choose",
    )
  })

  it("says that visits are counted with GoatCounter, without cookies", async () => {
    await openTab("About")
    expect(screen.getByRole("link", { name: "GoatCounter" })).toHaveAttribute(
      "href",
      "https://www.goatcounter.com/",
    )
    expect(
      screen.getByRole("link", { name: "GoatCounter" }).parentElement,
    ).toHaveTextContent("sets no cookies")
  })

  it("credits the author and names the licences of the code, the sign data and the fonts", async () => {
    await openTab("About")
    const licences = screen.getByRole("list")
    expect(licences).toHaveTextContent("Ian Parkinson")
    expect(licences).toHaveTextContent("MIT licence")
    expect(licences).toHaveTextContent("Oracc Sign List")
    expect(licences).toHaveTextContent("glossaries of the Oracc projects")
    expect(licences).toHaveTextContent("released under CC0")
    expect(licences).toHaveTextContent("SIL Open Font License")
    expect(licences).toHaveTextContent("Steve Tinney and Michael Everson")
  })

  it("closes with its Close button", async () => {
    const onClose = vi.fn()
    render(<AboutSheet isOpen onClose={onClose} />)
    await userEvent.click(screen.getByRole("button", { name: "Close" }))
    expect(onClose).toHaveBeenCalledOnce()
  })
})
