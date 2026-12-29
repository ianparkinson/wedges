import { afterEach, describe, expect, it, vi } from "vitest"

import {
  chosenTypeface,
  defaultTypeface,
  fallbackTypeface,
  fontNames,
  fontStack,
  saveTypeface,
  showTypeface,
  typefaces,
} from "./typefaces"

const composite = typefaces.find(({ id }) => id === "cuneiformComposite")!

afterEach(() => {
  vi.unstubAllEnvs()
  history.replaceState(null, "", "/")
})

describe("chosenTypeface", () => {
  it("is the default without skeletons in the URL", () => {
    expect(chosenTypeface()).toBe(defaultTypeface)
  })

  it("is the one whose skeletons the URL names, in development", () => {
    history.replaceState(null, "", "/?skeletons=cuneiformComposite")
    expect(chosenTypeface()).toBe(composite)
  })

  it("is the default when the URL names skeletons of no typeface, such as a draft file", () => {
    history.replaceState(null, "", "/?skeletons=noto-next")
    expect(chosenTypeface()).toBe(defaultTypeface)
  })

  it("is the one saved in this browser", () => {
    saveTypeface(composite)
    expect(chosenTypeface()).toBe(composite)
  })

  it("is the default when the saved one is no longer offered", () => {
    localStorage.setItem("wedges:typeface", "retired")
    expect(chosenTypeface()).toBe(defaultTypeface)
  })

  it("prefers the URL's to the saved one, in development", () => {
    saveTypeface(composite)
    history.replaceState(null, "", "/?skeletons=noto")
    expect(chosenTypeface()).toBe(defaultTypeface)
  })

  it("ignores the URL in production", () => {
    vi.stubEnv("DEV", false)
    history.replaceState(null, "", "/?skeletons=cuneiformComposite")
    expect(chosenTypeface()).toBe(defaultTypeface)
  })
})

describe("fontStack", () => {
  it("falls back to the fallback typeface's font", () => {
    expect(fontStack(composite)).toBe(
      `"CuneiformComposite", "Noto Sans Cuneiform", sans-serif`,
    )
  })

  it("names the fallback's font once", () => {
    expect(fontStack(fallbackTypeface)).toBe(
      `"Noto Sans Cuneiform", sans-serif`,
    )
  })
})

describe("fontNames", () => {
  it("names the typeface's font, then the fallback's, each once", () => {
    expect(fontNames(composite)).toEqual([
      "CuneiformComposite",
      "Noto Sans Cuneiform",
    ])
    expect(fontNames(fallbackTypeface)).toEqual(["Noto Sans Cuneiform"])
  })
})

describe("showTypeface", () => {
  it("sets the font stack and how far to lift signs, the fallback's too", () => {
    const root = document.createElement("div")
    showTypeface(composite, root)
    expect(root.style.getPropertyValue("--font-cuneiform")).toBe(
      fontStack(composite),
    )
    // Composite's signs, and Noto's, lifted to the middle of Composite's line.
    expect(root.style.getPropertyValue("--sign-lift")).toBe("0.119em")
    expect(root.style.getPropertyValue("--fallback-sign-lift")).toBe("0.206em")
  })
})
