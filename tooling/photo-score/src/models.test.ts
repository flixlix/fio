import { describe, expect, it } from "vite-plus/test"

import { costInCents, isModel } from "./models"

describe("what a reading costs", () => {
  it("adds up both kinds of tokens in cents", () => {
    const tokens = { input: 10_000, output: 5000 }
    expect(costInCents("claude-opus-5-6", tokens)).toBeCloseTo(14)
    expect(costInCents("claude-sonnet-5-6", tokens)).toBeCloseTo(7)
    expect(costInCents("claude-haiku-5-5", tokens)).toBeCloseTo(0.35)
  })

  it("knows only the models it has a price for", () => {
    expect(isModel("claude-haiku-5-5")).toBe(true)
    expect(isModel("toString")).toBe(false)
  })
})
