import { render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { WhatsNew } from "./WhatsNew"

const ENTRIES = [
  { date: "2027-01-20", content: <p>Recent.</p> },
  { date: "2026-12-01", content: <p>Older.</p> },
]

describe("WhatsNew", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] })
    vi.setSystemTime(new Date("2027-01-25T12:00:00Z"))
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it("shows each entry under its date, newest first", () => {
    render(<WhatsNew entries={ENTRIES} />)
    expect(screen.getAllByRole("heading").map((h) => h.textContent)).toEqual([
      "January 20, 2027New",
      "December 1, 2026",
    ])
    expect(screen.getAllByRole("article")[0]).toHaveTextContent("Recent.")
  })

  it("marks entries from the last 30 days New", () => {
    render(<WhatsNew entries={ENTRIES} />)
    const [recent, older] = screen.getAllByRole("article")
    expect(recent).toHaveTextContent("New")
    expect(older).not.toHaveTextContent("New")
  })
})
