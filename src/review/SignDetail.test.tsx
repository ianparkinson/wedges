import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { testFont } from "@test/testFont"

import type { SavedShapes } from "./edit/draftShapes"
import type { ReviewSign } from "./reviewSigns"
import { SignDetail } from "./SignDetail"

const style = { tailEnd: 2, taper: 2, legWidth: 0.2 }
const sign: ReviewSign = {
  key: "𒁹#0",
  text: "𒁹",
  name: "DIŠ",
  group: "simple",
  block: "main",
  shapes: ["w 22 70 270 70 4", "w 60 70 270 30 4"],
}

function renderDetail(props: Partial<Parameters<typeof SignDetail>[0]> = {}) {
  const handlers = {
    onShowGlyphChange: vi.fn(),
    onShowSkeletonChange: vi.fn(),
    onLinesChange: vi.fn(),
    onExpandedChange: vi.fn(),
    onReviewedChange: vi.fn(),
    onSave: vi.fn<(saved: SavedShapes) => Promise<void>>(() =>
      Promise.resolve(),
    ),
    onPrevious: vi.fn(),
    onNext: vi.fn(),
    onClose: vi.fn(),
  }
  const { container } = render(
    <SignDetail
      sign={sign}
      font={testFont()}
      winkelhakenAngle={100}
      style={style}
      limits={{ overlap: 0.75, shapeOutside: 0.3, partOverlap: 0.65 }}
      isReviewed={false}
      showGlyph
      showSkeleton
      lines={false}
      isExpanded={false}
      {...handlers}
      {...props}
    />,
  )
  return { ...handlers, container }
}

describe("SignDetail", () => {
  it("names the sign, with its code points and Unicode name", () => {
    renderDetail()
    expect(screen.getByRole("heading")).toHaveTextContent("𒁹 DIŠ")
    expect(screen.getByText("U+12079 CUNEIFORM SIGN DISH")).toBeVisible()
    expect(screen.queryByText(/Deprecated in OSL/)).toBeNull()
  })

  it("says when OSL deprecates the sign", () => {
    renderDetail({ sign: { ...sign, group: "deprecated" } })
    expect(screen.getByText(/Deprecated in OSL/)).toBeVisible()
  })

  it("lists each shape with how much of it lies outside the ink", () => {
    renderDetail()
    const rows = screen.getAllByRole("row").slice(1)
    expect(rows.map((r) => r.textContent)).toEqual([
      "1w 22 70 270 70 40%",
      "2w 60 70 270 30 4100%",
    ])
  })

  it("lists the shapes under their parts, then the sign's own", () => {
    renderDetail({
      sign: {
        ...sign,
        parts: [{ label: "from 𒀀", from: "𒀀", shapes: [0] }],
      },
    })
    const rows = screen.getAllByRole("row").slice(1)
    expect(rows.map((r) => r.textContent)).toEqual([
      "from 𒀀",
      "1w 22 70 270 70 40%",
      "own",
      "2w 60 70 270 30 4100%",
    ])
  })

  it("lists the shapes under their parts while editing", async () => {
    renderDetail({
      sign: {
        ...sign,
        parts: [{ label: "template frame", use: "frame", shapes: [0] }],
      },
    })
    await userEvent.click(
      screen.getByRole("button", { name: "Edit shapes (E)" }),
    )
    expect(
      screen.getByRole("rowheader", { name: "template frame" }),
    ).toBeVisible()
    expect(screen.getByRole("rowheader", { name: "own" })).toBeVisible()
  })

  it("scores the sign against its glyph", () => {
    renderDetail()
    expect(screen.getByText(/^Overlap 0\.\d+ · missed/)).toBeVisible()
  })

  it("lists what it flags for a closer look", () => {
    renderDetail({
      sign: {
        ...sign,
        score: {
          overlap: 0.9,
          missed: 0.1,
          outside: 0,
          shapesOutside: [0, 0],
          unclaimed: [
            { box: { left: 0, top: 0, right: 5, bottom: 5 }, area: 20 },
          ],
          partsOverlap: [],
        },
      },
    })
    expect(screen.getByRole("list", { name: "Flags" })).toHaveTextContent(
      "A patch of ink, 20 square units, that no shape covers.",
    )
  })

  it("lists no flags for a sign that fits its glyph", () => {
    renderDetail()
    expect(screen.queryByRole("list", { name: "Flags" })).toBeNull()
  })

  it("hides the glyph or the skeleton", () => {
    const paths = (props: Parameters<typeof renderDetail>[0]) =>
      renderDetail(props).container.querySelectorAll("svg path").length
    expect(paths({})).toBe(3)
    expect(paths({ showGlyph: false })).toBe(2)
    expect(paths({ showGlyph: false, showSkeleton: false })).toBe(0)
  })

  it("asks to show or hide the glyph and the skeleton", async () => {
    const { onShowGlyphChange, onShowSkeletonChange } = renderDetail()
    await userEvent.click(screen.getByRole("checkbox", { name: "Glyph (G)" }))
    await userEvent.click(
      screen.getByRole("checkbox", { name: "Skeleton (S)" }),
    )
    expect(onShowGlyphChange).toHaveBeenCalledWith(false)
    expect(onShowSkeletonChange).toHaveBeenCalledWith(false)
  })

  it("asks to draw the skeleton as lines", async () => {
    const { onLinesChange } = renderDetail()
    await userEvent.click(screen.getByRole("checkbox", { name: "Lines (L)" }))
    expect(onLinesChange).toHaveBeenCalledWith(true)
  })

  it("marks the sign reviewed", async () => {
    const { onReviewedChange } = renderDetail()
    await userEvent.click(
      screen.getByRole("checkbox", { name: "Reviewed (R)" }),
    )
    expect(onReviewedChange).toHaveBeenCalledWith(true)
  })

  it("moves to the previous and next signs", async () => {
    const { onPrevious, onNext } = renderDetail()
    await userEvent.click(screen.getByRole("button", { name: "Previous (←)" }))
    await userEvent.click(screen.getByRole("button", { name: "Next (→)" }))
    expect(onPrevious).toHaveBeenCalled()
    expect(onNext).toHaveBeenCalled()
  })

  it("says when there's no skeleton", () => {
    renderDetail({ sign: { ...sign, shapes: undefined } })
    expect(screen.getByText("No skeleton.")).toBeVisible()
    expect(screen.queryByRole("checkbox", { name: "Reviewed (R)" })).toBeNull()
  })

  describe("editing", () => {
    const shapesField = () =>
      screen.getByRole("textbox", { name: "Shapes, one to a line" })

    it("redraws the shapes as they're typed, and saves them", async () => {
      const { onSave } = renderDetail()
      await userEvent.click(
        screen.getByRole("button", { name: "Edit shapes (E)" }),
      )
      expect(shapesField()).toHaveValue("w 22 70 270 70 4\nw 60 70 270 30 4")

      await userEvent.clear(shapesField())
      await userEvent.type(shapesField(), "w 22 70 270 60 4")
      expect(screen.getAllByRole("row").slice(1)).toHaveLength(1)

      await userEvent.click(
        screen.getByRole("button", { name: "Save (Ctrl+Enter)" }),
      )
      expect(onSave).toHaveBeenCalledWith({
        shapes: ["w 22 70 270 60 4"],
        parts: [],
      })
      expect(screen.queryByRole("textbox")).toBeNull()
    })

    it("won't save a line that isn't a shape", async () => {
      renderDetail()
      await userEvent.click(
        screen.getByRole("button", { name: "Edit shapes (E)" }),
      )
      await userEvent.type(shapesField(), "\nw 1 2")
      expect(
        screen.getByRole("list", { name: "Not shapes" }),
      ).toHaveTextContent("Line 3: w 1 2")
      expect(
        screen.getByRole("button", { name: "Save (Ctrl+Enter)" }),
      ).toBeDisabled()
    })

    it("says why a save failed, and keeps the edit", async () => {
      renderDetail({
        onSave: () => Promise.reject(new Error("Can't save: bad shape")),
      })
      await userEvent.click(
        screen.getByRole("button", { name: "Edit shapes (E)" }),
      )
      await userEvent.type(shapesField(), "{Control>}{Enter}{/Control}")
      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Can't save: bad shape",
      )
      expect(shapesField()).toBeVisible()
    })

    it("starts an edit with E, with the picture focused", async () => {
      renderDetail()
      await userEvent.keyboard("e")
      expect(shapesField()).toBeVisible()
      expect(
        screen.getByRole("application", { name: "Skeleton editor" }),
      ).toHaveFocus()
    })

    it("leaves E typed into a field, or held with Ctrl, to it", async () => {
      render(<input aria-label="Elsewhere" />)
      renderDetail()
      await userEvent.type(
        screen.getByRole("textbox", { name: "Elsewhere" }),
        "e",
      )
      await userEvent.keyboard("{Control>}e{/Control}")
      expect(
        screen.queryByRole("textbox", { name: "Shapes, one to a line" }),
      ).toBeNull()
    })

    it("saves with Ctrl+Enter after dragging, from the picture", async () => {
      const { onSave } = renderDetail()
      await userEvent.keyboard("e")
      await userEvent.click(
        screen.getByRole("cell", { name: "w 60 70 270 30 4" }),
      )
      screen.getByRole("application", { name: "Skeleton editor" }).focus()
      await userEvent.keyboard("{ArrowRight}{Control>}{Enter}{/Control}")
      expect(onSave).toHaveBeenCalledWith({
        shapes: ["w 22 70 270 70 4", "w 61 70 270 30 4"],
        parts: [],
      })
      expect(
        screen.queryByRole("textbox", { name: "Shapes, one to a line" }),
      ).toBeNull()
    })

    it("cancels the edit with Esc", async () => {
      renderDetail()
      await userEvent.click(
        screen.getByRole("button", { name: "Edit shapes (E)" }),
      )
      await userEvent.type(shapesField(), "{Escape}")
      expect(screen.queryByRole("textbox")).toBeNull()
    })

    it("adds shapes to a sign with none", async () => {
      renderDetail({ sign: { ...sign, shapes: undefined } })
      await userEvent.click(
        screen.getByRole("button", { name: "Add shapes (E)" }),
      )
      expect(shapesField()).toHaveValue("")
    })
  })
})
