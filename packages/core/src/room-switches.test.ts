import { describe, expect, it } from "vite-plus/test"

import { newFloor, newPanel, newSite, newSwitch, newThing } from "./actions"
import { roomSwitches } from "./room-switches"
import { buildSiteIndex } from "./site-index"

const floor = newFloor("Ground floor", ["Kitchen", "Hall"])
const kitchen = floor.rooms[0]?.id ?? ""

const rcd = newSwitch("FI1", 1, { type: "rcd" })
const oven = newSwitch("F1", 1, {
  rcdId: rcd.id,
  things: [newThing("Oven", "appliance", kitchen)],
})
const mixed = newSwitch("F2", 1, {
  rcdId: rcd.id,
  things: [
    newThing("Kitchen light", "light", kitchen),
    newThing("Doorbell", "appliance", null),
  ],
})
const loner = newSwitch("F3", 1)

function index() {
  const site = newSite("Home", { panel: false, cabinet: false })
  site.floors = [floor]
  site.panels = [{ ...newPanel(), switches: [rcd, oven, mixed, loner] }]
  return buildSiteIndex(site)
}

function lines(roomId: string) {
  return roomSwitches(index(), roomId).map(({ sw, things }) =>
    [sw.code, ...things.map((thing) => thing.name)].join(" ")
  )
}

describe(roomSwitches, () => {
  it("lists a room's switches with only that room's things", () => {
    expect(lines(kitchen)).toStrictEqual(["F1 Oven", "F2 Kitchen light"])
  })

  it("finds things that have no room", () => {
    expect(lines("")).toStrictEqual(["F2 Doorbell"])
  })
})
