import { applyOps, newPanel, newSite, newSwitch } from "@workspace/core"
import { describe, expect, it } from "vite-plus/test"
import { cleanAnswer } from "./clean"
import { panelReadingSchema } from "./reading"
import type { PanelReading, RowReading, SwitchReading } from "./reading"
import { device, panelAnswer, photoSize, railRow } from "./testing"

const outline = (sw: SwitchReading) => [sw.gap, sw.slots, sw.rating, sw.label]

function toSwitches(row: RowReading, index: number) {
  return row.switches.map(({ slots, label, rating, type }, i) =>
    newSwitch(`A${String(index)}${String(i)}`, index + 1, {
      slots,
      label,
      rating,
      type,
    })
  )
}

function read(rows: Parameters<typeof panelAnswer>[0]): PanelReading {
  const reading = cleanAnswer(panelAnswer(rows), photoSize)
  if (!reading) throw new Error("No reading")
  return reading
}

describe("cleaning Claude's answer", () => {
  it("keeps rows top to bottom, switches left to right and their gaps", () => {
    const reading = read([
      railRow(1, [device(0, 1, { label: "Hall" })]),
      railRow(0, [
        device(6, 1, { emptySlotsBefore: 2, rating: " B16 " }),
        device(0, 4, { type: "rcd" }),
      ]),
    ])
    expect(reading.slotsPerRow).toBe(12)
    const [top, bottom] = reading.rows
    expect([
      top?.switches.map(outline),
      bottom?.switches.map(outline),
    ]).toStrictEqual([
      [
        [0, 4, "", ""],
        [2, 1, "B16", ""],
      ],
      [[0, 1, "", "Hall"]],
    ])
    expect(reading.rows[0]?.switches.map((sw) => sw.unsure)).toStrictEqual([
      [],
      [],
    ])
  })

  it("marks a width or gap that doesn't match the photo", () => {
    const reading = read([
      railRow(0, [
        device(0, 1),
        device(1, 1),
        device(2, 3, { slots: 2 }),
        device(8, 1, { emptySlotsBefore: 1 }),
      ]),
    ])
    expect(reading.rows[0]?.switches.map((sw) => sw.unsure)).toStrictEqual([
      [],
      [],
      ["width"],
      ["width"],
    ])
  })

  it("drops a device listed twice", () => {
    const reading = read([
      railRow(0, [device(0, 2), device(0, 2), device(2, 1)]),
    ])
    expect(reading.rows[0]?.switches).toHaveLength(2)
  })

  it("always fits what a home can store", () => {
    const wild = device(0, 1, {
      slots: 90,
      emptySlotsBefore: -3,
      label: "x".repeat(500),
      rating: "y".repeat(90),
      left: -50,
      right: 9000,
    })
    const reading = read([
      railRow(0, [wild], 0),
      railRow(
        1,
        Array.from({ length: 60 }, (_, i) => device(i, 1)),
        900
      ),
    ])
    expect(panelReadingSchema.safeParse(reading).success).toBe(true)
    const panel = {
      ...newPanel(),
      rowCount: reading.rows.length,
      slotsPerRow: reading.slotsPerRow,
    }
    const switches = reading.rows.flatMap((row, i) => toSwitches(row, i))
    const site = applyOps(newSite("Home"), [
      { type: "panel.add", panel },
      { type: "switch.add", panelId: panel.id, switches },
    ])
    expect(site.panels.at(-1)?.switches).toHaveLength(49)
  })

  it("says so when the photo shows no panel", () => {
    expect(cleanAnswer({ isPanel: false, rows: [] }, photoSize)).toBeNull()
    expect(cleanAnswer(panelAnswer([railRow(0, [])]), photoSize)).toBeNull()
  })
})
