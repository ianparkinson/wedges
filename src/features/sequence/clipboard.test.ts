import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { copySigns, setClipboardData } from "./clipboard"

const NOTO = ["Noto Sans Cuneiform"]

const HTML = `<span style="font-family: 'Noto Sans Cuneiform'">𒀭𒅗</span>`

/** A stand-in for the browser's ClipboardItem, which jsdom lacks. */
class FakeClipboardItem {
  constructor(private readonly data: Record<string, Blob>) {}

  get types(): string[] {
    return Object.keys(this.data)
  }

  getType(type: string): Promise<Blob> {
    return Promise.resolve(this.data[type]!)
  }
}

/** The clipboard's text of the given type. */
async function clipboard(type: string): Promise<string> {
  const [item] = await navigator.clipboard.read()
  return (await item!.getType(type)).text()
}

describe("copySigns", () => {
  beforeEach(() => {
    // setup() gives jsdom a clipboard that the test can read back.
    userEvent.setup()
    vi.stubGlobal("ClipboardItem", FakeClipboardItem)
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it("copies the text as plain text", async () => {
    expect(await copySigns("𒀭𒅗", NOTO)).toBe(true)
    expect(await clipboard("text/plain")).toBe("𒀭𒅗")
  })

  it("copies the text as HTML in the cuneiform font, with no size", async () => {
    await copySigns("𒀭𒅗", NOTO)
    expect(await clipboard("text/html")).toBe(HTML)
  })

  it("copies plain text alone where the browser has no ClipboardItem", async () => {
    vi.stubGlobal("ClipboardItem", undefined)
    expect(await copySigns("𒀭𒅗", NOTO)).toBe(true)
    expect(await navigator.clipboard.readText()).toBe("𒀭𒅗")
  })

  it("says so when the browser refuses to copy", async () => {
    vi.spyOn(navigator.clipboard, "write").mockRejectedValue(
      new DOMException("Denied", "NotAllowedError"),
    )
    vi.spyOn(console, "warn").mockImplementation(() => {})
    expect(await copySigns("𒀭", NOTO)).toBe(false)
  })
})

describe("setClipboardData", () => {
  /** What setClipboardData puts on a copy event's clipboard, by type. */
  function clipboardData(
    text: string,
    fonts: readonly string[] = NOTO,
  ): Record<string, string> {
    const data: Record<string, string> = {}
    const transfer = {
      setData: (type: string, value: string) => (data[type] = value),
    }
    setClipboardData(transfer as unknown as DataTransfer, text, fonts)
    return data
  }

  it("puts the text on the clipboard as plain text and HTML in the cuneiform font", () => {
    expect(clipboardData("𒀭𒅗")).toEqual({
      "text/plain": "𒀭𒅗",
      "text/html": HTML,
    })
  })

  it("escapes characters that HTML gives meaning to", () => {
    expect(clipboardData("<&>")["text/html"]).toContain(">&lt;&amp;&gt;</span>")
  })

  it("names each font, the first one first", () => {
    const fonts = ["CuneiformComposite", "Noto Sans Cuneiform"]
    expect(clipboardData("𒀭", fonts)["text/html"]).toBe(
      `<span style="font-family: 'CuneiformComposite', 'Noto Sans Cuneiform'">𒀭</span>`,
    )
  })
})
