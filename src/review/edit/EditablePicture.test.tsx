import { fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { testFont } from "@test/testFont"

import { EditablePicture, type EditTool } from "./EditablePicture"

const style = { tailEnd: 2, taper: 2, legWidth: 0.2 }
const shapes = ["w 10 50 0 30 12", "k 60 50 0 14"]

function renderPicture(
  selected: readonly number[] = [],
  tool: EditTool = "select",
  props: { lines?: boolean } = {},
) {
  const handlers = {
    onSelect: vi.fn(),
    onEdit: vi.fn<(shapes: readonly string[], continuing: boolean) => void>(),
    onUndo: vi.fn(),
    onRedo: vi.fn(),
    onDrawn: vi.fn(),
  }
  const { container } = render(
    <EditablePicture
      text="𒁹"
      shapes={shapes}
      font={testFont()}
      winkelhakenAngle={100}
      style={style}
      tool={tool}
      selected={selected}
      {...handlers}
      {...props}
    />,
  )
  const picture = screen.getByRole("application", { name: "Skeleton editor" })
  return { ...handlers, container, picture }
}

describe("EditablePicture", () => {
  beforeEach(() => {
    // jsdom doesn't lay out SVG: put the picture at the screen's origin,
    // one pixel to the unit, so pointer positions are skeleton units with y
    // flipped.
    SVGSVGElement.prototype.getScreenCTM = () =>
      ({ a: 1, d: 1, e: 0, f: 0 }) as DOMMatrix
    SVGSVGElement.prototype.setPointerCapture = vi.fn()
  })

  it("selects a shape when it's pressed", () => {
    const { onSelect, container } = renderPicture()
    fireEvent.pointerDown(container.querySelectorAll("path")[2]!)
    expect(onSelect).toHaveBeenCalledWith([1])
  })

  it("draws each shape as lines, with a dot at each key point", () => {
    const { container } = renderPicture([], "select", { lines: true })
    expect(container.querySelectorAll("g")).toHaveLength(2)
    expect(container.querySelectorAll("circle")).toHaveLength(5)
  })

  it("selects and moves a shape pressed on its lines", () => {
    const { onSelect, onEdit, container, picture } = renderPicture(
      [],
      "select",
      { lines: true },
    )
    fireEvent.pointerDown(container.querySelectorAll("g")[0]!, {
      clientX: 20,
      clientY: -50,
    })
    fireEvent.pointerMove(picture, { clientX: 23, clientY: -55 })
    expect(onSelect).toHaveBeenCalledWith([0])
    expect(onEdit).toHaveBeenCalledWith(["w 13 55 0 30 12", shapes[1]], false)
  })

  it("adds a shape to the selection, or takes it out, with Shift", () => {
    const { onSelect, container } = renderPicture([0])
    fireEvent.pointerDown(container.querySelectorAll("path")[2]!, {
      shiftKey: true,
    })
    fireEvent.pointerDown(container.querySelectorAll("path")[1]!, {
      shiftKey: true,
    })
    expect(onSelect.mock.calls).toEqual([[[0, 1]], [[]]])
  })

  it("selects the shapes in a box dragged across them", () => {
    const { onSelect, picture } = renderPicture()
    fireEvent.pointerDown(picture, { clientX: 0, clientY: -40 })
    fireEvent.pointerMove(picture, { clientX: 40, clientY: -60 })
    fireEvent.pointerUp(picture)
    expect(onSelect).toHaveBeenLastCalledWith([0])
  })

  it("clears the selection when the background is pressed", () => {
    const { onSelect, picture } = renderPicture([0, 1])
    fireEvent.pointerDown(picture, { clientX: 100, clientY: -100 })
    fireEvent.pointerUp(picture)
    expect(onSelect).toHaveBeenLastCalledWith([])
  })

  it("moves the selected shapes together", () => {
    const { onEdit, container, picture } = renderPicture([0, 1])
    fireEvent.pointerDown(container.querySelectorAll("path")[1]!, {
      clientX: 20,
      clientY: -50,
    })
    fireEvent.pointerMove(picture, { clientX: 22, clientY: -47 })
    expect(onEdit).toHaveBeenLastCalledWith(
      ["w 12 47 0 30 12", "k 62 47 0 14"],
      false,
    )
  })

  it("stretches the selected shapes by a corner of the box around them", () => {
    const { onEdit, container, picture } = renderPicture([0, 1])
    const corners = container.querySelectorAll("rect[data-role=stretch]")
    expect(corners).toHaveLength(4)
    const left = Number(corners[0]!.getAttribute("x")) + 1.5
    const right = Number(corners[1]!.getAttribute("x")) + 1.5
    // Drag the top right corner twice as far from the left edge.
    fireEvent.pointerDown(corners[1]!, { clientX: right, clientY: -60 })
    fireEvent.pointerMove(picture, {
      clientX: left + 2 * (right - left),
      clientY: -60,
    })
    const [stretched] = onEdit.mock.calls.at(-1)!
    expect(stretched[0]).toMatch(/^w \d+ 50 0 60 12$/)
  })

  it("moves the selected shapes together with the arrow keys", async () => {
    const { onEdit, picture } = renderPicture([0, 1])
    picture.focus()
    await userEvent.keyboard("{ArrowLeft}")
    expect(onEdit).toHaveBeenCalledWith(
      ["w 9 50 0 30 12", "k 59 50 0 14"],
      false,
    )
  })

  it("selects every shape with Ctrl+A", async () => {
    const { onSelect, picture } = renderPicture()
    picture.focus()
    await userEvent.keyboard("{Control>}a{/Control}")
    expect(onSelect).toHaveBeenCalledWith([0, 1])
  })

  it("moves a shape dragged by its body", () => {
    const { onEdit, container, picture } = renderPicture([0])
    const wedge = container.querySelectorAll("path")[1]!
    fireEvent.pointerDown(wedge, { clientX: 20, clientY: -50 })
    fireEvent.pointerMove(picture, { clientX: 23, clientY: -55 })
    fireEvent.pointerMove(picture, { clientX: 25, clientY: -60 })
    expect(onEdit.mock.calls).toEqual([
      [["w 13 55 0 30 12", shapes[1]], false],
      [["w 15 60 0 30 12", shapes[1]], true],
    ])
  })

  it("points a wedge by its tail-end handle, snapping to straight down", () => {
    const { onEdit, container, picture } = renderPicture([0])
    const tail = container.querySelector("circle[data-role=point]")!
    fireEvent.pointerDown(tail, { clientX: 40, clientY: -50 })
    fireEvent.pointerMove(picture, { clientX: 13, clientY: -10 })
    expect(onEdit).toHaveBeenLastCalledWith(
      ["w 10 50 270 40 12", shapes[1]],
      false,
    )
  })

  it("moves, turns and lengthens the selected shape with keys", async () => {
    const { onEdit, picture } = renderPicture([0])
    picture.focus()
    await userEvent.keyboard("{ArrowUp}{Shift>}{ArrowRight}{/Shift}[[=")
    expect(onEdit.mock.calls.map(([s]) => s[0])).toEqual([
      "w 10 51 0 30 12",
      "w 15 50 0 30 12",
      "w 10 50 1 30 12",
      "w 10 50 0 31 12",
    ])
  })

  it("keeps the arrow keys from reaching the page", async () => {
    const onPageKey = vi.fn()
    window.addEventListener("keydown", onPageKey)
    const { picture } = renderPicture([0])
    picture.focus()
    await userEvent.keyboard("{ArrowRight}")
    window.removeEventListener("keydown", onPageKey)
    expect(onPageKey).not.toHaveBeenCalled()
  })

  it("undoes and redoes", async () => {
    const { onUndo, onRedo, picture } = renderPicture()
    picture.focus()
    await userEvent.keyboard(
      "{Control>}z{/Control}{Control>}{Shift>}z{/Shift}{/Control}",
    )
    expect(onUndo).toHaveBeenCalledTimes(1)
    expect(onRedo).toHaveBeenCalledTimes(1)
  })

  it("draws a wedge from its head to its tail end, with the sign's head width", () => {
    const { onEdit, onSelect, onDrawn, picture } = renderPicture([], "wedge")
    fireEvent.pointerDown(picture, { clientX: 100, clientY: -70 })
    fireEvent.pointerMove(picture, { clientX: 100, clientY: -69 })
    fireEvent.pointerMove(picture, { clientX: 101, clientY: -30 })
    fireEvent.pointerUp(picture)
    expect(onSelect).toHaveBeenCalledWith([2])
    expect(onEdit.mock.calls).toEqual([
      [[...shapes, "w 100 70 270 40 12"], false],
    ])
    expect(onDrawn).toHaveBeenCalled()
  })

  it("draws nothing for a wedge pressed without a drag", () => {
    const { onEdit, onSelect, onDrawn, picture } = renderPicture([], "wedge")
    fireEvent.pointerDown(picture, { clientX: 100, clientY: -70 })
    fireEvent.pointerUp(picture)
    expect(onEdit).not.toHaveBeenCalled()
    expect(onSelect).toHaveBeenLastCalledWith([])
    expect(onDrawn).not.toHaveBeenCalled()
  })

  it("places a small Winkelhaken opening right where it's pressed", () => {
    const { onEdit, picture } = renderPicture([], "winkelhaken")
    fireEvent.pointerDown(picture, { clientX: 100, clientY: -70 })
    fireEvent.pointerUp(picture)
    expect(onEdit).toHaveBeenCalledWith([...shapes, "k 100 70 0 14"], false)
  })

  it("draws over a shape rather than selecting it", () => {
    const { onEdit, container } = renderPicture([], "winkelhaken")
    fireEvent.pointerDown(container.querySelectorAll("path")[1]!, {
      clientX: 20,
      clientY: -50,
    })
    fireEvent.pointerUp(container.querySelector("svg")!)
    expect(onEdit).toHaveBeenCalledWith([...shapes, "k 20 50 0 14"], false)
  })
})
