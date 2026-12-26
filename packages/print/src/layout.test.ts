import { buildSiteIndex, createSeedSite, newSwitch } from "@workspace/core"
import type { Panel } from "@workspace/core"
import { describe, expect, it } from "vite-plus/test"
import { mmToPt, panelStrips, widthOf } from "./layout"
import { qrMatrix, qrShape } from "./qr"

function stripsOf(patch: Partial<Panel>) {
  const site = createSeedSite()
  const [panel] = site.panels
  if (!panel) throw new Error("The seed has no panel")
  const { panels } = buildSiteIndex({
    ...site,
    panels: [{ ...panel, ...patch }],
  })
  return panels.flatMap((index) => panelStrips(index))
}

function breakers(count: number) {
  return Array.from({ length: count }, (_, i) =>
    newSwitch(`F${String(i + 1)}`, 1)
  )
}

describe("label strips", () => {
  it("makes each cell as wide as its switch", () => {
    const switches = [
      newSwitch("Q1", 1, { type: "main", slots: 4 }),
      newSwitch("F1", 1, { label: "Kitchen" }),
    ]
    const [usual] = stripsOf({ slotsPerRow: 5, switches })
    const [measured] = stripsOf({ slotsPerRow: 5, slotWidthMm: 18, switches })
    expect(usual?.cells.map((c) => c.widthMm)).toStrictEqual([70, 17.5])
    expect(measured?.cells.map((c) => c.widthMm)).toStrictEqual([72, 18])
    expect(mmToPt(17.5)).toBeCloseTo(49.606, 3)
  })

  it("fills the free end of a row, so the strip is as wide as the row", () => {
    const strips = stripsOf({ slotsPerRow: 12, switches: breakers(8) })
    const cells = strips.flatMap((strip) => strip.cells)
    expect(widthOf(cells)).toBe(210)
    expect(cells.at(-1)).toStrictEqual({ code: "", label: "", widthMm: 70 })
  })

  it("keeps the empty slots before a switch blank", () => {
    const switches = [
      newSwitch("F1", 1, { gap: 2 }),
      newSwitch("F2", 1, { gap: 1 }),
    ]
    const [strip] = stripsOf({ slotsPerRow: 5, switches })
    expect(strip?.cells.map((c) => [c.code, c.widthMm])).toStrictEqual([
      ["", 35],
      ["F1", 17.5],
      ["", 17.5],
      ["F2", 17.5],
    ])
  })

  it("splits a row wider than the page into parts", () => {
    const strips = stripsOf({ slotsPerRow: 24, switches: breakers(24) })
    expect(strips.map((s) => [s.part, s.parts, s.cells.length])).toStrictEqual([
      [1, 2, 15],
      [2, 2, 9],
    ])
  })

  it("keeps 15 slots of 18 mm on one page", () => {
    const strips = stripsOf({
      slotsPerRow: 15,
      slotWidthMm: 18,
      switches: breakers(15),
    })
    expect(strips).toHaveLength(1)
  })

  it("says what a switch feeds when it has no label", () => {
    const thing = { id: "thing_1", roomId: null, name: "Oven" }
    const [strip] = stripsOf({
      slotsPerRow: 4,
      switches: [
        newSwitch("Q1", 1, { type: "main" }),
        newSwitch("FI1", 1, { type: "rcd", slots: 1 }),
        newSwitch("F1", 1, { things: [{ ...thing, kind: "appliance" }] }),
        newSwitch("F2", 1),
      ],
    })
    expect(strip?.cells.map((c) => c.label).slice(0, 4)).toStrictEqual([
      "Main switch",
      "RCD",
      "Oven",
      "",
    ])
  })
})

describe("the QR code", () => {
  it("leaves the four quiet modules scanners need on every side", () => {
    const url = "https://fio.example/s/QKO91G1KfGaeEazrzcOxHG"
    const qr = qrMatrix(url)
    const { total, path } = qrShape(url)
    expect(qr.dark).toHaveLength(qr.size * qr.size)
    expect(total).toBe(qr.size + 8)
    expect(path.startsWith("M4 4h1v1h-1z")).toBe(true)
  })
})
