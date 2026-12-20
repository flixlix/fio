import { describe, expect, it } from "vite-plus/test"
import { newSite } from "./actions"
import { proposeEdits } from "./ai"
import { findModuleByCode } from "./derive"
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
    const f19 = must(findModuleByCode(must(next.panels[0]), "F19"))
    expect(f19.points.map((p) => [p.name, p.kind, p.roomId])).toStrictEqual([
      ["Compressor", "appliance", "room_workshop"],
      ["Bench lights", "light", "room_workshop"],
    ])
    expect(f19.rcdId).toBe("mod_fi1")
  })

  it("labels a fresh breaker from its points", () => {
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
    const f7 = must(findModuleByCode(must(next.panels[0]), "F7"))
    expect(f7.label).toBe("Kitchen sockets, dishwasher")
    expect(f7.points.map((p) => p.kind)).toStrictEqual(["socket", "appliance"])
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
    expect(findModuleByCode(must(next.panels[0]), "F18")?.rating).toBe("B10")
  })
})
