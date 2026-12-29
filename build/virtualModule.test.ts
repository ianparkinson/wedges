import { describe, expect, it } from "vitest"

import { moduleSource } from "./virtualModule.ts"

describe("moduleSource", () => {
  it("exports each value as JSON.parse of a string", () => {
    expect(moduleSource({ answer: { n: 42 } })).toBe(
      'export const answer = JSON.parse("{\\"n\\":42}")\n',
    )
  })

  it("writes one export per line", () => {
    expect(moduleSource({ a: 1, b: "two" }).split("\n")).toEqual([
      'export const a = JSON.parse("1")',
      'export const b = JSON.parse("\\"two\\"")',
      "",
    ])
  })
})
