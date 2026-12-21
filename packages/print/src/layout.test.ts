import { newPanel, newSwitch } from "@workspace/core"
import { describe, expect, it } from "vite-plus/test"
import { mmToPt, panelStrips, switchWidthMm } from "./layout"
import { qrMatrix } from "./qr"

describe("label strips", () => {
  it("sizes each cell to the sw's DIN width", () => {
    const panel = {
      ...newPanel(),
      switches: [
        newSwitch("Q1", 1, { type: "main", slots: 4, label: "Main" }),
        newSwitch("F1", 1, { label: "Kitchen" }),
      ],
    }
    const [strip] = panelStrips(panel)
    expect(strip?.cells.map((c) => [c.code, c.widthMm])).toStrictEqual([
      ["Q1", 4 * switchWidthMm],
      ["F1", switchWidthMm],
    ])
    expect(mmToPt(switchWidthMm)).toBeCloseTo(49.606, 3)
  })

  it("splits a row wider than the page into parts", () => {
    const switches = Array.from({ length: 24 }, (_, i) =>
      newSwitch(`F${String(i + 1)}`, 1)
    )
    const strips = panelStrips({ ...newPanel(), slotsPerRow: 24, switches })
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
