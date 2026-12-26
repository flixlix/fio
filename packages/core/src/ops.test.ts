import { describe, expect, it } from "vite-plus/test"
import { addSwitchesOp, duplicateSwitchOp, newSite } from "./actions"
import { expandCodes } from "./codes"
import { findSwitchByCode, layoutPanel } from "./derive"
import { siteIssues } from "./issues"
import { OpError } from "./op-types"
import { applyOps } from "./ops"
import { createSeedSite } from "./seed"
import { must } from "./testing"

describe("ops", () => {
  it("bulk adds switches and skips duplicates", () => {
    const site = newSite("Test")
    const first = addSwitchesOp(
      must(site.panels[0]),
      expandCodes("FI1 F1-F3"),
      {
        row: 1,
      }
    )
    const next = applyOps(site, [must(first.op)])
    const again = addSwitchesOp(must(next.panels[0]), ["F3", "F4"], { row: 2 })
    const after = applyOps(next, [must(again.op)])
    expect(next.panels[0]?.switches.map((m) => m.code)).toStrictEqual([
      "FI1",
      "F1",
      "F2",
      "F3",
    ])
    expect(again.skipped).toStrictEqual(["F3"])
    expect(after.panels[0]?.rowCount).toBe(2)
    expect(site.panels[0]?.switches).toHaveLength(0)
  })

  it("says what feeds a switch and clears it when that one is removed", () => {
    const site = createSeedSite()
    const panel = must(site.panels[0])
    const f19 = must(findSwitchByCode(panel, "F19"))
    const fi1 = must(findSwitchByCode(panel, "FI1"))
    const assigned = applyOps(site, [
      {
        type: "rcd.assign",
        panelId: panel.id,
        rcdId: fi1.id,
        switchIds: [f19.id],
      },
    ])
    const removed = applyOps(assigned, [
      { type: "switch.remove", panelId: panel.id, switchIds: [fi1.id] },
    ])
    expect(findSwitchByCode(must(assigned.panels[0]), "F19")?.rcdId).toBe(
      fi1.id
    )
    expect(
      removed.panels[0]?.switches.filter((m) => m.rcdId === fi1.id)
    ).toStrictEqual([])
  })

  it("refuses feeds that go in a circle", () => {
    const site = createSeedSite()
    const panel = must(site.panels[0])
    const f1 = must(findSwitchByCode(panel, "F1"))
    const fi1 = must(findSwitchByCode(panel, "FI1"))
    expect(() =>
      applyOps(site, [
        {
          type: "rcd.assign",
          panelId: panel.id,
          rcdId: f1.id,
          switchIds: [fi1.id],
        },
      ])
    ).toThrow(new OpError("FI1 already feeds F1"))
  })

  it("moves switches between rows", () => {
    const site = createSeedSite()
    const panel = must(site.panels[0])
    const f1 = must(findSwitchByCode(panel, "F1"))
    const next = applyOps(site, [
      {
        type: "switch.move",
        panelId: panel.id,
        switchId: f1.id,
        row: 3,
        index: 0,
      },
    ])
    const rows = layoutPanel(must(next.panels[0]))
    const row3 = rows.find((r) => r.row === 3)
    expect(row3?.switches[0]?.sw.code).toBe("F1")
  })

  it("duplicates with the next free code", () => {
    const site = createSeedSite()
    const panel = must(site.panels[0])
    const f19 = must(findSwitchByCode(panel, "F19"))
    const next = applyOps(site, [must(duplicateSwitchOp(panel, f19.id))])
    const copy = must(findSwitchByCode(must(next.panels[0]), "F20"))
    expect(copy.label).toBe("Spare")
    expect(copy.row).toBe(3)
  })

  it("unlinks things when a room is removed", () => {
    const next = applyOps(createSeedSite(), [
      { type: "room.remove", roomId: "room_kitchen" },
    ])
    const things = must(next.panels[0]).switches.flatMap((m) => m.things)
    const missing = siteIssues(next).filter((i) => i.code === "missing-room")
    expect(things.filter((p) => p.roomId === "room_kitchen")).toStrictEqual([])
    expect(missing).toStrictEqual([])
  })

  it("upserts ports and grows the cabinet", () => {
    const next = applyOps(createSeedSite(), [
      {
        type: "port.set",
        cabinetId: "cab_main",
        n: 30,
        patch: { device: "Camera", poe: true },
      },
    ])
    expect(next.cabinets[0]?.portCount).toBe(30)
    expect(next.cabinets[0]?.ports.at(-1)).toMatchObject({ n: 30, poe: true })
  })
})
