import type { PanelSwitch, SiteIndex, ThingView } from "./site-types"

export type RoomSwitch = { sw: PanelSwitch; things: ThingView[] }

export function roomSwitches(index: SiteIndex, roomId: string): RoomSwitch[] {
  return index.switches.flatMap((sw) => {
    const things = sw.things.filter((thing) =>
      roomId === ""
        ? !index.roomById.has(thing.roomId ?? "")
        : thing.roomId === roomId
    )
    return things.length === 0 ? [] : [{ sw, things }]
  })
}
