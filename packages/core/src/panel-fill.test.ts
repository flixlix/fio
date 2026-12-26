import { describe, expect, it } from "vite-plus/test"
import { newPanel } from "./actions"
import { dropSwitch, fillPanel, panelLetter, reshapeSwitch } from "./panel-fill"
import type { Panel } from "./schema"

function shape(panel: Panel) {
  return panel.switches.map(
    (sw) => `${sw.row}:${sw.code}:${sw.type}:${sw.slots}`
  )
}

function idAt(panel: Panel, index: number): string {
  const sw = panel.switches.at(index)
  if (!sw) throw new Error(`No switch at ${index}`)
  return sw.id
}

function blank(rowCount: number, slotsPerRow: number): Panel {
  return { ...newPanel("Main panel"), rowCount, slotsPerRow }
}

describe(panelLetter, () => {
  it("names panels A to Z, then AA", () => {
    expect([0, 1, 25, 26, 27].map((i) => panelLetter(i))).toStrictEqual([
      "A",
      "B",
      "Z",
      "AA",
      "AB",
    ])
  })
})

describe(fillPanel, () => {
  it("fills every slot with breakers coded in reading order", () => {
    const panel = fillPanel(blank(2, 4), "A")
    expect(shape(panel)).toStrictEqual([
      "1:A1:breaker:1",
      "1:A2:breaker:1",
      "1:A3:breaker:1",
      "1:A4:breaker:1",
      "2:A5:breaker:1",
      "2:A6:breaker:1",
      "2:A7:breaker:1",
      "2:A8:breaker:1",
    ])
  })
})

describe(reshapeSwitch, () => {
  it("drops breakers from the end of the row when a switch gets wider", () => {
    const panel = fillPanel(blank(2, 4), "A")
    const second = idAt(panel, 1)
    const next = reshapeSwitch(panel, { id: second, slots: 2 }, "A")
    expect(shape(next)).toStrictEqual([
      "1:A1:breaker:1",
      "1:A2:breaker:2",
      "1:A3:breaker:1",
      "2:A4:breaker:1",
      "2:A5:breaker:1",
      "2:A6:breaker:1",
      "2:A7:breaker:1",
    ])
  })

  it("adds breakers right after a switch that gets narrower", () => {
    const panel = fillPanel(blank(1, 4), "A")
    const first = idAt(panel, 0)
    const wide = reshapeSwitch(panel, { id: first, slots: 2 }, "A")
    const next = reshapeSwitch(wide, { id: first, slots: 1 }, "A")
    expect(shape(next)).toStrictEqual(shape(panel))
    expect(idAt(next, 0)).toBe(first)
  })

  it("keeps the other wide switches and never makes a row too wide", () => {
    const panel = fillPanel(blank(1, 6), "A")
    const last = idAt(panel, -1)
    const wide = reshapeSwitch(panel, { id: last, slots: 3 }, "A")
    const next = reshapeSwitch(wide, { id: idAt(wide, 0), slots: 4 }, "A")
    expect(shape(next)).toStrictEqual(["1:A1:breaker:3", "1:A2:breaker:3"])
    expect(idAt(next, -1)).toBe(last)
  })

  it("does not change the panel it was given", () => {
    const panel = fillPanel(blank(1, 4), "A")
    const before = structuredClone(panel)
    reshapeSwitch(panel, { id: idAt(panel, 0), slots: 3 }, "A")
    dropSwitch(panel, idAt(panel, 0), "A")
    expect(panel).toStrictEqual(before)
  })
})

describe(dropSwitch, () => {
  it("leaves a gap and renumbers the rest", () => {
    const panel = fillPanel(blank(1, 4), "A")
    const second = idAt(panel, 1)
    expect(shape(dropSwitch(panel, second, "A"))).toStrictEqual([
      "1:A1:breaker:1",
      "1:A2:breaker:1",
      "1:A3:breaker:1",
    ])
  })
})
