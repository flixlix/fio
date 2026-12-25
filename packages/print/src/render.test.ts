import { createSeedSite } from "@workspace/core"
import { describe, expect, it } from "vite-plus/test"
import { renderLabelsPdf } from "./render"

describe("labels PDF", () => {
  it("asks the printer for its actual size", async () => {
    const bytes = await renderLabelsPdf(createSeedSite(), {
      url: "https://fio.example/s/QKO91G1KfGaeEazrzcOxHG",
    })
    const text = new TextDecoder("latin1").decode(bytes)
    expect(text.startsWith("%PDF-1.7")).toBe(true)
    expect(text).toContain("/PrintScaling /None")
    expect(text).not.toContain("DisplayDocTitle")
  })
})
