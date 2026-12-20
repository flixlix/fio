import { describe, expect, it } from "vite-plus/test"
import { addModulesOp, duplicateModuleOp, newSite } from "./actions"
import { expandCodes } from "./codes"
import { findModuleByCode, layoutPanel } from "./derive"
import { siteIssues } from "./issues"
import { OpError } from "./op-types"
import { applyOps } from "./ops"
import { createSeedSite } from "./seed"
import { must } from "./testing"

describe("ops", () => {
  it("bulk adds modules and skips duplicates", () => {
    const site = newSite("Test")
    const first = addModulesOp(must(site.panels[0]), expandCodes("FI1 F1-F3"), {
      row: 1,
    })
    const next = applyOps(site, [must(first.op)])
    const again = addModulesOp(must(next.panels[0]), ["F3", "F4"], { row: 2 })
    const after = applyOps(next, [must(again.op)])
    expect(next.panels[0]?.modules.map((m) => m.code)).toStrictEqual([
      "FI1",
      "F1",
      "F2",
      "F3",
    ])
    expect(again.skipped).toStrictEqual(["F3"])
    expect(after.panels[0]?.rowCount).toBe(2)
    expect(site.panels[0]?.modules).toHaveLength(0)
  })

  it("assigns RCDs and clears them when the RCD is removed", () => {
    const site = createSeedSite()
    const panel = must(site.panels[0])
    const f19 = must(findModuleByCode(panel, "F19"))
    const fi1 = must(findModuleByCode(panel, "FI1"))
    const assigned = applyOps(site, [
      {
        type: "rcd.assign",
        panelId: panel.id,
        rcdId: fi1.id,
        moduleIds: [f19.id],
      },
    ])
    const removed = applyOps(assigned, [
      { type: "module.remove", panelId: panel.id, moduleIds: [fi1.id] },
    ])
    expect(findModuleByCode(must(assigned.panels[0]), "F19")?.rcdId).toBe(
      fi1.id
    )
    expect(
      removed.panels[0]?.modules.filter((m) => m.rcdId === fi1.id)
    ).toStrictEqual([])
  })

  it("refuses a breaker as RCD", () => {
    const site = createSeedSite()
    const panel = must(site.panels[0])
    const f19 = must(findModuleByCode(panel, "F19"))
    expect(() =>
      applyOps(site, [
        { type: "rcd.assign", panelId: panel.id, rcdId: f19.id, moduleIds: [] },
      ])
    ).toThrow(OpError)
  })

  it("moves modules between rows", () => {
    const site = createSeedSite()
    const panel = must(site.panels[0])
    const f1 = must(findModuleByCode(panel, "F1"))
    const next = applyOps(site, [
      {
        type: "module.move",
        panelId: panel.id,
        moduleId: f1.id,
        row: 3,
        index: 0,
      },
    ])
    const rows = layoutPanel(must(next.panels[0]))
    const row3 = rows.find((r) => r.row === 3)
    expect(row3?.modules[0]?.module.code).toBe("F1")
  })

  it("duplicates with the next free code", () => {
    const site = createSeedSite()
    const panel = must(site.panels[0])
    const f19 = must(findModuleByCode(panel, "F19"))
    const next = applyOps(site, [must(duplicateModuleOp(panel, f19.id))])
    const copy = must(findModuleByCode(must(next.panels[0]), "F20"))
    expect(copy.label).toBe("Spare")
    expect(copy.row).toBe(3)
  })

  it("unlinks points when a room is removed", () => {
    const next = applyOps(createSeedSite(), [
      { type: "room.remove", roomId: "room_kitchen" },
    ])
    const points = must(next.panels[0]).modules.flatMap((m) => m.points)
    const missing = siteIssues(next).filter((i) => i.code === "missing-room")
    expect(points.filter((p) => p.roomId === "room_kitchen")).toStrictEqual([])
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
