import { mapsThings } from "./feeds"
import type { PanelIndex, PanelSwitch, ThingView } from "./site-types"

const MAX_TRIES = 3

export function switchesToTry(
  panel: PanelIndex,
  sw: PanelSwitch,
  things: readonly ThingView[]
): PanelSwitch[] {
  const rooms = new Set(
    things.flatMap((thing) => (thing.roomId === null ? [] : [thing.roomId]))
  )
  const at = panel.switches.indexOf(sw)
  const away = (m: PanelSwitch) => Math.abs(panel.switches.indexOf(m) - at)
  const others = panel.switches
    .filter((m) => m.id !== sw.id && mapsThings(m))
    .toSorted((a, b) => away(a) - away(b))
  const near = others.filter((m) =>
    m.things.some((t) => t.roomId !== null && rooms.has(t.roomId))
  )
  return (near.length > 0 ? near : others).slice(0, MAX_TRIES)
}
