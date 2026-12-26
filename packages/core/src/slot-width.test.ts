import { describe, expect, it } from "vite-plus/test"
import { newPanel, newSwitch } from "./actions"
import { diffSites } from "./diff"
import { applyOps } from "./ops"
import { createSeedSite } from "./seed"
import {
  rowToMeasure,
  rowWidthMm,
  slotWidthFromRow,
  slotWidthOf,
} from "./slot-width"
import { must } from "./testing"

describe("slot width", () => {
  it("measures the fullest row, from its first switch to its last", () => {
    const panel = {
      ...newPanel(),
      rowCount: 2,
      switches: [
        newSwitch("A1", 1, { slots: 4 }),
        newSwitch("A2", 2, { slots: 2 }),
        newSwitch("A3", 2, { slots: 3 }),
      ],
    }
    const found = rowToMeasure(panel)
    expect(found).toMatchObject({
      row: 2,
      slots: 5,
      first: { code: "A2" },
      last: { code: "A3" },
    })
    expect(rowToMeasure(newPanel())).toBeNull()
  })

  it("leaves out empty slots before the first switch, not between two", () => {
    const switches = [
      newSwitch("A1", 1, { slots: 2, gap: 3 }),
      newSwitch("A2", 1, { slots: 1, gap: 1 }),
    ]
    expect(rowToMeasure({ ...newPanel(), switches })?.slots).toBe(4)
  })

  it.each([
    [210, 17.5],
    [213, 17.75],
    [214, 17.833],
  ])("turns %f mm over 12 slots into %f mm and back", (mm, slot) => {
    expect(slotWidthFromRow(mm, 12)).toBe(slot)
    expect(rowWidthMm({ ...newPanel(), slotWidthMm: slot }, 12)).toBe(mm)
  })

  it.each([0, 100, 400, Number.NaN])("refuses %f mm over 12 slots", (mm) => {
    expect(slotWidthFromRow(mm, 12)).toBeNull()
  })

  it("saves a measured width and undoes it with one op each", () => {
    const site = createSeedSite()
    const saved = structuredClone(site)
    must(saved.panels[0]).slotWidthMm = 17.75
    const back = diffSites(saved, site)
    expect(diffSites(site, saved)).toHaveLength(1)
    expect(back).toHaveLength(1)
    const undone = must(applyOps(saved, back).panels[0])
    expect(undone).not.toHaveProperty("slotWidthMm")
    expect(slotWidthOf(undone)).toBe(17.5)
  })
})
