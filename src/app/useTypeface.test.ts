import { act, renderHook, waitFor } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { typefaces } from "@/features/typeface/typefaces"

import { loadSignDatabase } from "./useSignDatabase"
import { useTypeface } from "./useTypeface"

const [noto, composite] = typefaces as [
  (typeof typefaces)[number],
  (typeof typefaces)[number],
]

describe("useTypeface", () => {
  it("shows a picked typeface once it has loaded, and saves it", async () => {
    const { result } = renderHook(() => useTypeface())
    expect(result.current.shown).toBe(noto)

    act(() => result.current.pick(composite))
    expect(result.current.picked).toBe(composite)
    expect(localStorage.getItem("wedges:typeface")).toBe(composite.id)
    await waitFor(() => expect(result.current.shown).toBe(composite))
  })

  it("never shows a pick that a newer one replaced while it loaded", async () => {
    const { result } = renderHook(() => useTypeface())
    act(() => {
      result.current.pick(composite)
      result.current.pick(noto)
    })
    // Once the replaced pick has loaded too, it still isn't shown.
    await act(() => loadSignDatabase(composite))
    expect(result.current.picked).toBe(noto)
    expect(result.current.shown).toBe(noto)
  })

  it("goes back to the typeface shown if a pick fails to load", async () => {
    vi.spyOn(document.fonts, "load").mockRejectedValueOnce(
      new DOMException("Offline", "NetworkError"),
    )
    const { result } = renderHook(() => useTypeface())
    act(() => result.current.pick(composite))
    await waitFor(() => expect(result.current.picked).toBe(noto))
    expect(result.current.shown).toBe(noto)
    expect(localStorage.getItem("wedges:typeface")).toBe(noto.id)
  })
})
