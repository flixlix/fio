import { describe, expect, it } from "vite-plus/test"

import { findSwitchByCode } from "./derive"
import { applyOps } from "./ops"
import { createSeedSite } from "./seed"
import { must } from "./testing"
import { buildSiteIndex } from "./site-index"
import {
  findSameThing,
  moveThingOps,
  movedInWords,
  removeThingOps,
} from "./thing-ops"

function dishwasher() {
  const site = createSeedSite()
  const panel = must(site.panels[0])
  const from = must(findSwitchByCode(panel, "F2"))
  return { site, panel, from, thing: must(from.things[0]) }
}

describe("things that change switch", () => {
  it("takes the name off a switch that only had that name", () => {
    const { site, panel, from, thing } = dishwasher()
    const to = must(findSwitchByCode(panel, "F1"))
    const next = applyOps(
      site,
      moveThingOps({ panelId: panel.id, sw: from, thing }, to)
    )
    const after = must(next.panels[0])
    expect(must(findSwitchByCode(after, "F2")).label).toBe("")
    expect(must(findSwitchByCode(after, "F1")).label).toBe("Kitchen sockets")
  })

  it("keeps a name that says something else", () => {
    const { panel, from, thing } = dishwasher()
    const named = { ...from, label: "Kitchen left" }
    expect(
      removeThingOps({ panelId: panel.id, sw: named, thing })
    ).toHaveLength(1)
  })

  it("drops a name that no longer covers everything on the switch", () => {
    const { site, panel } = dishwasher()
    const oven = must(findSwitchByCode(panel, "F4"))
    const cooktop = must(findSwitchByCode(panel, "F3"))
    const placed = {
      panelId: panel.id,
      sw: oven,
      thing: must(oven.things[0]),
    }
    const after = must(applyOps(site, moveThingOps(placed, cooktop)).panels[0])
    expect(must(findSwitchByCode(after, "F3")).label).toBe("")
    expect(must(findSwitchByCode(after, "F4")).label).toBe("")
  })

  it("says when the new switch has no RCD", () => {
    const panel = must(buildSiteIndex(createSeedSite()).panels[0])
    const at = (code: string) =>
      must(panel.switches.find((sw) => sw.code === code))
    expect(movedInWords("Dryer", at("F13"), at("F16"))).toBe(
      "Moved Dryer to F16. No switch with a test button feeds F16."
    )
    expect(movedInWords("Dryer", at("F13"), at("F12"))).toBe(
      "Moved Dryer to F12"
    )
  })

  it("finds the same thing on another switch", () => {
    const panel = must(buildSiteIndex(createSeedSite()).panels[0])
    const at = (code: string) =>
      must(panel.switches.find((sw) => sw.code === code))
    expect(findSameThing(panel, at("F1"), " dishwasher ")?.sw.code).toBe("F2")
    expect(findSameThing(panel, at("F2"), "Dishwasher")).toBeUndefined()
  })
})
