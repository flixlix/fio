import { describe, expect, it } from "vite-plus/test"
import { newPanel } from "./actions"
import {
  dropSwitch,
  fillPanel,
  panelLetter,
  reshapeSwitch,
  setPreset,
} from "./panel-fill"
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

const none = { main: false, rcdEachRow: false }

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
    const panel = fillPanel(blank(2, 4), "A", none)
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

  it("puts the main switch top left and an RCD at the start of each row", () => {
    const panel = fillPanel(blank(2, 6), "B", { main: true, rcdEachRow: true })
    expect(shape(panel)).toStrictEqual([
      "1:B1:main:3",
      "1:B2:rcd:2",
      "1:B3:breaker:1",
      "2:B4:rcd:2",
      "2:B5:breaker:1",
      "2:B6:breaker:1",
      "2:B7:breaker:1",
      "2:B8:breaker:1",
    ])
  })

  it("leaves out a preset that does not fit the row", () => {
    const panel = fillPanel(blank(1, 4), "A", { main: true, rcdEachRow: true })
    expect(shape(panel)).toStrictEqual(["1:A1:main:3", "1:A2:breaker:1"])
  })
})

describe(reshapeSwitch, () => {
  it("drops breakers from the end of the row when a switch gets wider", () => {
    const panel = fillPanel(blank(2, 4), "A", none)
    const second = idAt(panel, 1)
    const next = reshapeSwitch(panel, { id: second, type: "rcd" }, "A")
    expect(shape(next)).toStrictEqual([
      "1:A1:breaker:1",
      "1:A2:rcd:2",
      "1:A3:breaker:1",
      "2:A4:breaker:1",
      "2:A5:breaker:1",
      "2:A6:breaker:1",
      "2:A7:breaker:1",
    ])
  })

  it("adds breakers right after a switch that gets narrower", () => {
    const panel = fillPanel(blank(1, 4), "A", { main: false, rcdEachRow: true })
    const rcd = idAt(panel, 0)
    const next = reshapeSwitch(panel, { id: rcd, slots: 1 }, "A")
    expect(shape(next)).toStrictEqual([
      "1:A1:rcd:1",
      "1:A2:breaker:1",
      "1:A3:breaker:1",
      "1:A4:breaker:1",
    ])
  })

  it("does not change the panel it was given", () => {
    const panel = fillPanel(blank(1, 4), "A", none)
    const before = structuredClone(panel)
    reshapeSwitch(panel, { id: idAt(panel, 0), type: "main" }, "A")
    dropSwitch(panel, idAt(panel, 0), "A")
    expect(panel).toStrictEqual(before)
  })

  it("keeps the switch's id and never makes a row too wide", () => {
    const panel = fillPanel(blank(1, 4), "A", { main: false, rcdEachRow: true })
    const last = idAt(panel, -1)
    const next = reshapeSwitch(panel, { id: last, slots: 4 }, "A")
    expect(next.switches.at(-1)?.id).toBe(last)
    expect(next.switches.reduce((sum, sw) => sum + sw.slots, 0)).toBe(4)
  })
})

describe(dropSwitch, () => {
  it("leaves a gap and renumbers the rest", () => {
    const panel = fillPanel(blank(1, 4), "A", none)
    const second = idAt(panel, 1)
    expect(shape(dropSwitch(panel, second, "A"))).toStrictEqual([
      "1:A1:breaker:1",
      "1:A2:breaker:1",
      "1:A3:breaker:1",
    ])
  })
})

describe(setPreset, () => {
  it("turns the first switches into a main switch and RCDs, keeping ids", () => {
    const panel = fillPanel(blank(2, 6), "A", none)
    const first = idAt(panel, 0)
    const withMain = setPreset(panel, { preset: "main", on: true }, "A")
    const both = setPreset(withMain, { preset: "rcdEachRow", on: true }, "A")
    expect(shape(both)).toStrictEqual(
      shape(fillPanel(blank(2, 6), "A", { main: true, rcdEachRow: true }))
    )
    expect(idAt(both, 0)).toBe(first)
  })

  it("turns them back into breakers when switched off", () => {
    const panel = fillPanel(blank(1, 6), "A", { main: true, rcdEachRow: true })
    const off = setPreset(panel, { preset: "main", on: false }, "A")
    expect(shape(off)).toStrictEqual([
      "1:A1:breaker:1",
      "1:A2:breaker:1",
      "1:A3:breaker:1",
      "1:A4:rcd:2",
      "1:A5:breaker:1",
    ])
  })

  it("keeps a switch the user changed", () => {
    const panel = fillPanel(blank(1, 4), "A", none)
    const other = reshapeSwitch(
      panel,
      { id: idAt(panel, 0), type: "other" },
      "A"
    )
    const next = setPreset(other, { preset: "main", on: true }, "A")
    expect(shape(next)).toStrictEqual(shape(other))
  })
})
