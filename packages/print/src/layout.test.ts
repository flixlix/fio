import { newModule, newPanel } from "@workspace/core"
import { describe, expect, it } from "vite-plus/test"
import { mmToPt, moduleWidthMm, panelStrips } from "./layout"
import { qrMatrix } from "./qr"

describe("label strips", () => {
  it("sizes each cell to the module's DIN width", () => {
    const panel = {
      ...newPanel(),
      modules: [
        newModule("Q1", 1, { type: "main", units: 4, label: "Main" }),
        newModule("F1", 1, { label: "Kitchen" }),
      ],
    }
    const [strip] = panelStrips(panel)
    expect(strip?.cells.map((c) => [c.code, c.widthMm])).toStrictEqual([
      ["Q1", 4 * moduleWidthMm],
      ["F1", moduleWidthMm],
    ])
    expect(mmToPt(moduleWidthMm)).toBeCloseTo(49.606, 3)
  })

  it("splits a row wider than the page into parts", () => {
    const modules = Array.from({ length: 24 }, (_, i) =>
      newModule(`F${String(i + 1)}`, 1)
    )
    const strips = panelStrips({ ...newPanel(), unitsPerRow: 24, modules })
    expect(strips.map((s) => [s.part, s.cells.length])).toStrictEqual([
      [1, 15],
      [2, 9],
    ])
  })

  it("encodes a share URL as a square QR matrix", () => {
    const qr = qrMatrix("https://fio.example/s/QKO91G1KfGaeEazrzcOxHG")
    expect(qr.dark).toHaveLength(qr.size * qr.size)
  })
})
