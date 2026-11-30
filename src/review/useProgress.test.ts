import { describe, expect, it } from "vitest"

import { extendBatch } from "./useProgress"

describe("extendBatch", () => {
  it("keeps the same batch when it holds every key shown", () => {
    const batch = ["a", "b", "c"]
    expect(extendBatch(batch, ["c", "a"])).toBe(batch)
  })

  it("adds the keys newly shown at the end", () => {
    expect(extendBatch(["a", "b"], ["c", "b", "d"])).toEqual([
      "a",
      "b",
      "c",
      "d",
    ])
  })
})
