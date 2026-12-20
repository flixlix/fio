import { createSeedSite } from "@workspace/core"
import { describe, expect, it } from "vite-plus/test"
import { renderLabelsPdf } from "./render"

describe("labels PDF", () => {
  it("renders the seed site with a QR code", async () => {
    const bytes = await renderLabelsPdf(createSeedSite(), {
      url: "https://fio.example/s/QKO91G1KfGaeEazrzcOxHG",
    })
    const head = new TextDecoder().decode(bytes.slice(0, 5))
    expect(head).toBe("%PDF-")
    expect(bytes.length).toBeGreaterThan(2000)
  })
})
