import type { PanelSwitch, SiteIndex, ThingView } from "./site-types"

export type RoomSwitch = { sw: PanelSwitch; things: ThingView[] }

export function roomSwitches(index: SiteIndex, roomId: string): RoomSwitch[] {
  return index.breakers.flatMap((sw) => {
    const things = sw.things.filter((thing) =>
      roomId === ""
        ? !index.roomById.has(thing.roomId ?? "")
        : thing.roomId === roomId
    )
    return things.length === 0 ? [] : [{ sw, things }]
  })
}

export function sharedRcd(switches: readonly PanelSwitch[]) {
  const [first, ...rest] = switches
  if (!first?.upstream || rest.length === 0) return null
  const rcd = first.upstream
  return rest.every((sw) => sw.upstream?.id === rcd.id) ? rcd : null
}
