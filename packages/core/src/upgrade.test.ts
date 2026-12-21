import { describe, expect, it } from "vite-plus/test"
import { parseSite } from "./parse"
import { upgradeOps, upgradeSite } from "./upgrade"

const version1 = {
  schemaVersion: 1,
  id: "site_a",
  name: "Flat",
  version: 3,
  updatedAt: "2026-12-01T09:00:00.000Z",
  floors: [],
  panels: [
    {
      id: "panel_a",
      name: "Main panel",
      roomId: null,
      rowCount: 1,
      unitsPerRow: 12,
      modules: [
        {
          id: "mod_f1",
          code: "F1",
          type: "breaker",
          rating: "B16",
          label: "Kitchen",
          row: 1,
          units: 1,
          rcdId: null,
          points: [
            { id: "pt_1", roomId: null, name: "Oven", kind: "appliance" },
          ],
        },
      ],
    },
  ],
  cabinets: [],
}

describe("upgrading a schema 1 site", () => {
  it("renames schema 1 keys to the glossary words", () => {
    const site = parseSite(version1)
    expect(site.schemaVersion).toBe(2)
    const [panel] = site.panels
    expect(panel?.slotsPerRow).toBe(12)
    expect(panel?.switches[0]?.slots).toBe(1)
    expect(panel?.switches[0]?.things[0]?.name).toBe("Oven")
  })

  it("leaves schema 2 documents alone", () => {
    const current = parseSite(version1)
    expect(upgradeSite(current)).toBe(current)
  })
})

describe("upgrading stored ops", () => {
  it("renames op types and payload keys", () => {
    expect(
      upgradeOps([
        {
          type: "module.update",
          panelId: "p",
          moduleId: "m",
          patch: { units: 2 },
        },
        {
          type: "point.move",
          panelId: "p",
          pointId: "t",
          toModuleId: "m",
          index: 0,
        },
        { type: "rcd.assign", panelId: "p", rcdId: null, moduleIds: ["m"] },
        { type: "panel.update", panelId: "p", patch: { unitsPerRow: 24 } },
      ])
    ).toStrictEqual([
      {
        type: "switch.update",
        panelId: "p",
        switchId: "m",
        patch: { slots: 2 },
      },
      {
        type: "thing.move",
        panelId: "p",
        thingId: "t",
        toSwitchId: "m",
        index: 0,
      },
      { type: "rcd.assign", panelId: "p", rcdId: null, switchIds: ["m"] },
      { type: "panel.update", panelId: "p", patch: { slotsPerRow: 24 } },
    ])
  })
})
