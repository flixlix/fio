import { describe, expect, it } from "vite-plus/test"
import { newSite, newSwitch } from "./actions"
import { proposeEdits } from "./ai"
import { findSwitchByCode } from "./derive"
import { applyOps } from "./ops"
import { createSeedSite } from "./seed"
import { must } from "./testing"

describe("mock AI editor", () => {
  it("turns plain language into breaker edits", () => {
    const site = createSeedSite()
    const proposal = proposeEdits({
      site,
      text: "F19 is the workshop compressor and the bench lights, behind FI1",
    })
    const next = applyOps(site, proposal.ops)
    const f19 = must(findSwitchByCode(must(next.panels[0]), "F19"))
    expect(f19.things.map((p) => [p.name, p.kind, p.roomId])).toStrictEqual([
      ["Compressor", "appliance", "room_workshop"],
      ["Bench lights", "light", "room_workshop"],
    ])
    expect(f19.rcdId).toBe("sw_fi1")
  })

  it("labels a fresh breaker from its things", () => {
    const withRoom = applyOps(newSite("Test"), [
      {
        type: "floor.add",
        floor: {
          id: "f",
          name: "Ground",
          rooms: [{ id: "k", name: "Kitchen" }],
        },
      },
    ])
    const proposal = proposeEdits({
      site: withRoom,
      text: "F7 is the kitchen sockets and the dishwasher",
    })
    const next = applyOps(withRoom, proposal.ops)
    const f7 = must(findSwitchByCode(must(next.panels[0]), "F7"))
    expect(f7.label).toBe("Kitchen sockets, dishwasher")
    expect(f7.things.map((p) => p.kind)).toStrictEqual(["socket", "appliance"])
  })

  it("handles ports and ratings", () => {
    const site = createSeedSite()
    const proposal = proposeEdits({
      site,
      text: "Port 15 garage workbench poe camera. Port 16-17 office. F18 B10",
    })
    const next = applyOps(site, proposal.ops)
    const { ports } = must(next.cabinets[0])
    expect(ports.find((p) => p.n === 15)).toMatchObject({ poe: true })
    expect(ports.find((p) => p.n === 17)?.roomId).toBe("room_office")
    expect(findSwitchByCode(must(next.panels[0]), "F18")?.rating).toBe("B10")
  })

  it.each([
    ["The dishwasher is on F8, not F2", "Dishwasher moves from F2 to F8"],
    ["Move the dishwasher to F8", "Dishwasher moves from F2 to F8"],
    ["F2 is not the dishwasher", "Dishwasher comes off F2"],
    ["Moved port 1 to port 20", "TV moves from port 1 to port 20"],
  ])("reads “%s” as a correction", (text, change) => {
    const site = createSeedSite()
    const proposal = proposeEdits({ site, text })
    expect(proposal.changes).toStrictEqual([change])
    expect(() => applyOps(site, proposal.ops)).not.toThrow()
  })

  it("moves what a port had and clears the old port", () => {
    const site = createSeedSite()
    const { ops } = proposeEdits({ site, text: "Moved port 1 to port 20" })
    const { ports } = must(applyOps(site, ops).cabinets[0])
    expect(ports.find((p) => p.n === 20)?.device).toBe("TV")
    expect(ports.find((p) => p.n === 1)?.device).toBeUndefined()
  })

  it("marks a breaker with nothing on it as spare", () => {
    const site = applyOps(createSeedSite(), [
      {
        type: "switch.add",
        panelId: must(createSeedSite().panels[0]).id,
        switches: [newSwitch("F40", 1)],
      },
    ])
    const { changes } = proposeEdits({
      site,
      text: "F40 does nothing we can find",
    })
    expect(changes).toStrictEqual(["F40 is spare"])
  })

  it("says so instead of inventing a thing from a correction", () => {
    const site = createSeedSite()
    const proposal = proposeEdits({ site, text: "F7 is wrong" })
    expect(proposal.ops).toStrictEqual([])
    expect(proposal.notes[0]).toContain("Didn't understand")
  })
})
