import { fireEvent, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { testFont } from "@test/testFont"

import type { PartSource } from "./draftShapes"
import { SkeletonEditor, type SkeletonEditorProps } from "./SkeletonEditor"

const style = { tailEnd: 2, taper: 2, legWidth: 0.2 }

function renderEditor(
  shapes?: readonly string[],
  props: Partial<SkeletonEditorProps> = {},
) {
  render(
    <SkeletonEditor
      text="𒁹"
      shapes={shapes}
      font={testFont()}
      winkelhakenAngle={100}
      style={style}
      {...props}
      showGlyph
      showSkeleton
      onSave={() => Promise.resolve()}
      onDone={vi.fn()}
      onReviewed={vi.fn()}
    />,
  )
  return {
    picture: screen.getByRole("application", { name: "Skeleton editor" }),
    text: () =>
      screen.getByRole<HTMLTextAreaElement>("textbox", {
        name: "Shapes, one to a line",
      }).value,
  }
}

describe("SkeletonEditor", () => {
  beforeEach(() => {
    SVGSVGElement.prototype.getScreenCTM = () =>
      ({ a: 1, d: 1, e: 0, f: 0 }) as DOMMatrix
    SVGSVGElement.prototype.setPointerCapture = vi.fn()
  })

  it("duplicates and deletes the shape selected in the list", async () => {
    const { text } = renderEditor(["w 10 50 0 30 12"])
    await userEvent.click(screen.getByRole("cell", { name: "w 10 50 0 30 12" }))
    await userEvent.click(screen.getByRole("button", { name: "Duplicate (D)" }))
    expect(text()).toBe("w 10 50 0 30 12\nw 14 46 0 30 12")

    await userEvent.click(screen.getByRole("button", { name: "Delete (Del)" }))
    expect(text()).toBe("w 10 50 0 30 12")
  })

  it("duplicates several selected shapes as the sign's own", async () => {
    const { text } = renderEditor(["k 60 50 0 14", "w 10 50 0 30 12"], {
      parts: [{ label: "from 𒀀", from: "𒀀", shapes: [0] }],
    })
    const user = userEvent.setup()
    await user.click(screen.getByRole("cell", { name: "k 60 50 0 14" }))
    await user.keyboard("{Shift>}")
    await user.click(screen.getByRole("cell", { name: "w 10 50 0 30 12" }))
    await user.keyboard("{/Shift}")
    await user.click(screen.getByRole("button", { name: "Duplicate (D)" }))
    expect(text()).toBe(
      [
        "# from 𒀀",
        "k 60 50 0 14",
        "# own",
        "w 10 50 0 30 12",
        "k 64 46 0 14",
        "w 14 46 0 30 12",
      ].join("\n"),
    )
  })

  it("duplicates shapes and turns the copies about their middle", async () => {
    // An L with its corner at the top left. The copies' key points run from
    // (14, 6) to (54, 46), so they turn about (34, 26).
    const { picture, text } = renderEditor([
      "w 10 50 0 40 8",
      "w 10 50 270 40 8",
    ])
    picture.focus()
    await userEvent.keyboard("{Control>}a{/Control}d")
    await userEvent.click(screen.getByRole("button", { name: "Turn left 90°" }))
    expect(text()).toBe(
      [
        "w 10 50 0 40 8",
        "w 10 50 270 40 8",
        "w 14 6 90 40 8",
        "w 14 6 0 40 8",
      ].join("\n"),
    )
  })

  it("turns several shapes by 45° with [ and ], or 90° with Shift", async () => {
    const shapes = ["w 10 50 0 40 8", "w 10 50 270 40 8"]
    const { picture, text } = renderEditor(shapes)
    picture.focus()
    await userEvent.keyboard("{Control>}a{/Control}")

    fireEvent.keyDown(picture, { key: "[" })
    expect(text()).toBe(["w 2 30 45 40 8", "w 2 30 315 40 8"].join("\n"))

    await userEvent.keyboard("{Control>}z{/Control}")
    fireEvent.keyDown(picture, { key: "}", shiftKey: true })
    expect(text()).toBe(["w 50 50 270 40 8", "w 50 50 180 40 8"].join("\n"))
  })

  it("duplicates shapes into the part being edited", async () => {
    const { text } = renderEditor(["k 60 50 0 14", "w 10 50 0 30 12"], {
      parts: [{ label: "from 𒀀", from: "𒀀", shapes: [0] }],
    })
    await userEvent.selectOptions(
      screen.getByRole("combobox", { name: "Editing" }),
      "from 𒀀",
    )
    await userEvent.click(screen.getByRole("cell", { name: "k 60 50 0 14" }))
    await userEvent.click(screen.getByRole("button", { name: "Duplicate (D)" }))
    expect(text()).toBe(
      [
        "# from 𒀀",
        "k 60 50 0 14",
        "k 64 46 0 14",
        "# own",
        "w 10 50 0 30 12",
      ].join("\n"),
    )
    expect(screen.getByRole("row", { name: /k 64 46 0 14/ })).toHaveClass(
      /selected/,
    )
  })

  it("draws into the part being edited, and fades the rest", async () => {
    const { picture, text } = renderEditor(
      ["k 60 50 0 14", "w 10 50 0 30 12"],
      { parts: [{ label: "from 𒀀", from: "𒀀", shapes: [0] }] },
    )
    await userEvent.selectOptions(
      screen.getByRole("combobox", { name: "Editing" }),
      "from 𒀀",
    )
    expect(screen.getByRole("row", { name: /w 10 50 0 30 12/ })).toHaveClass(
      /faded/,
    )
    picture.focus()
    await userEvent.keyboard("k")
    fireEvent.pointerDown(picture, { clientX: 30, clientY: -40 })
    fireEvent.pointerUp(picture)
    expect(text()).toBe(
      [
        "# from 𒀀",
        "k 60 50 0 14",
        "k 30 40 0 14",
        "# own",
        "w 10 50 0 30 12",
      ].join("\n"),
    )
    expect(screen.getByRole("row", { name: /k 30 40 0 14/ })).toHaveClass(
      /selected/,
    )
  })

  it("selects only the part being edited with Ctrl+A", async () => {
    renderEditor(["k 60 50 0 14", "w 10 50 0 30 12"], {
      parts: [{ label: "from 𒀀", from: "𒀀", shapes: [0] }],
    })
    await userEvent.selectOptions(
      screen.getByRole("combobox", { name: "Editing" }),
      "Own shapes",
    )
    screen.getByRole("application", { name: "Skeleton editor" }).focus()
    await userEvent.keyboard("{Control>}a{/Control}")
    expect(screen.getByRole("row", { name: /w 10 50 0 30 12/ })).toHaveClass(
      /selected/,
    )
    expect(screen.getByRole("row", { name: /k 60 50 0 14/ })).not.toHaveClass(
      /selected/,
    )
  })

  it("selects the whole of a part, and deletes it", async () => {
    const { text } = renderEditor(
      ["k 60 50 0 14", "w 10 70 0 30 12", "w 10 50 0 30 12"],
      { parts: [{ label: "from 𒀀", from: "𒀀", shapes: [0, 1] }] },
    )
    await userEvent.click(screen.getByRole("cell", { name: "k 60 50 0 14" }))
    await userEvent.click(
      screen.getByRole("button", { name: "Select part (P)" }),
    )
    await userEvent.click(screen.getByRole("button", { name: "Delete (Del)" }))
    expect(text()).toBe("# from 𒀀\n# own\nw 10 50 0 30 12")
  })

  it("inserts a template's shapes as a part, selected", async () => {
    const frame: PartSource = {
      label: "template frame",
      head: { kind: "template", name: "frame" },
      shapes: ["w 0 0 0 50 10"],
    }
    const { text } = renderEditor(["w 10 50 0 30 12"], { partSources: [frame] })
    await userEvent.type(
      screen.getByRole("combobox", { name: "Part" }),
      "template frame",
    )
    await userEvent.click(screen.getByRole("button", { name: "Insert part" }))
    expect(text()).toBe(
      "# template frame\nw 0 0 0 50 10\n# own\nw 10 50 0 30 12",
    )
    expect(screen.getByRole("row", { name: /w 0 0 0 50 10/ })).toHaveClass(
      /selected/,
    )
    expect(screen.getByRole("combobox", { name: "Editing" })).toHaveValue("0")
  })

  it("offers the parts the sign's name gives, and any other", async () => {
    const source = (name: string): PartSource => ({
      label: `x ${name}`,
      name,
      head: { kind: "group", from: `x${name}` },
      shapes: ["w 0 0 0 50 10"],
    })
    const { text } = renderEditor(["w 10 50 0 30 12"], {
      name: "|GA₂×A|",
      partSources: [source("A"), source("DIŠ"), source("GA₂")],
    })
    expect(
      within(screen.getByRole("group", { name: "Insert part" }))
        .getAllByRole("button")
        .map((button) => button.textContent),
    ).toEqual(["x GA₂", "x A", "Other…"])

    await userEvent.click(screen.getByRole("button", { name: "x A" }))
    expect(text()).toBe("# from xA\nw 0 0 0 50 10\n# own\nw 10 50 0 30 12")

    await userEvent.click(screen.getByRole("button", { name: "Other…" }))
    expect(screen.getByRole("combobox", { name: "Part" })).toHaveFocus()
  })

  describe("in a font whose wedges have heads", () => {
    const headed = {
      style: {
        kind: "outlined",
        lineWidth: { base: 4, growth: 0 },
        winkelhakenLineWidth: { base: 4, growth: 0 },
        headAspect: 0.7,
        headBackBow: 0.2,
        headSideBow: 0.1,
        winkelhakenPoint: 0.3,
        winkelhakenBackBow: 0.3,
        winkelhakenSideBow: 0.1,
      } as const,
    }

    it("stops shortening a wedge at the length of its head", async () => {
      const { picture, text } = renderEditor(["w 10 50 0 11 10"], headed)
      await userEvent.click(
        screen.getByRole("cell", { name: "w 10 50 0 11 10" }),
      )
      fireEvent.keyDown(picture, { key: "_", shiftKey: true })
      expect(text()).toBe("w 10 50 0 7 10")
      fireEvent.keyDown(picture, { key: "-" })
      expect(text()).toBe("w 10 50 0 7 10")
    })

    it("draws a bare head from a short drag", () => {
      const { picture, text } = renderEditor(undefined, headed)
      fireEvent.keyDown(picture, { key: "w" })
      fireEvent.pointerDown(picture, { clientX: 10, clientY: -50 })
      fireEvent.pointerMove(picture, { clientX: 14, clientY: -50 })
      expect(text()).toBe("w 10 50 0 14 20")
    })

    it("won't save a typed wedge shorter than its head, until it's changed", async () => {
      const { picture, text } = renderEditor(["w 10 50 0 5 10"], headed)
      const save = screen.getByRole("button", { name: "Save (Ctrl+Enter)" })
      expect(
        within(screen.getByRole("list", { name: "Problems" })).getByText(
          "Wedge shorter than its head: w 10 50 0 5 10 (try w 10 50 0 7 10)",
        ),
      ).toBeInTheDocument()
      expect(save).toBeDisabled()

      await userEvent.click(
        screen.getByRole("cell", { name: "w 10 50 0 5 10" }),
      )
      fireEvent.keyDown(picture, { key: "ArrowRight" })
      expect(text()).toBe("w 11 50 0 7 10")
      expect(save).toBeEnabled()
    })
  })

  it("chooses a tool with its key, and draws a sign's first shape", async () => {
    const { picture, text } = renderEditor()
    picture.focus()
    await userEvent.keyboard("k")
    fireEvent.pointerDown(picture, { clientX: 30, clientY: -40 })
    fireEvent.pointerUp(picture)
    expect(text()).toBe("k 30 40 0 14")
    expect(screen.getByText(/Drag a shape or its handles/)).toBeVisible()

    await userEvent.keyboard("{Delete}")
    expect(text()).toBe("")
  })

  it("leaves Esc to close the sign once back at the Select tool", async () => {
    const onPageKey = vi.fn()
    window.addEventListener("keydown", onPageKey)
    const { picture } = renderEditor(["w 10 50 0 30 12"])
    picture.focus()
    await userEvent.keyboard("w{Escape}")
    expect(onPageKey).not.toHaveBeenCalled()
    await userEvent.keyboard("{Escape}")
    window.removeEventListener("keydown", onPageKey)
    expect(onPageKey).toHaveBeenCalledTimes(1)
  })
})
