import { feedersOf } from "./feeds"
import type { Op } from "./op-types"
import type { Switch } from "./schema"
import type { PanelIndex, PanelSwitch } from "./site-types"
import { saysEmpty } from "./unmapped"

type Target = {
  id: string
  label: string
  things: readonly { name: string }[]
}

type PlacedThing = {
  panelId: string
  sw: Pick<Switch, "id" | "label">
  thing: { id: string; name: string }
}

function clearLabel(panelId: string, switchId: string): Op {
  return { type: "switch.update", panelId, switchId, patch: { label: "" } }
}

function namesOnly(label: string, thing: { name: string }): boolean {
  const short = label.trim().toLowerCase()
  return short !== "" && thing.name.toLowerCase().includes(short)
}

function dropStaleLabel({ panelId, sw, thing }: PlacedThing): Op[] {
  return namesOnly(sw.label, thing) ? [clearLabel(panelId, sw.id)] : []
}

function widenLabel(panelId: string, to: Target): Op[] {
  const stale =
    saysEmpty(to.label) ||
    (to.things.length === 1 &&
      to.things.every((thing) => namesOnly(to.label, thing)))
  return stale ? [clearLabel(panelId, to.id)] : []
}

export function moveThingOps(placed: PlacedThing, to: Target): Op[] {
  return [
    {
      type: "thing.move",
      panelId: placed.panelId,
      thingId: placed.thing.id,
      toSwitchId: to.id,
      index: to.things.length,
    },
    ...dropStaleLabel(placed),
    ...widenLabel(placed.panelId, to),
  ]
}

export function removeThingOps(placed: PlacedThing): Op[] {
  const { panelId, sw, thing } = placed
  return [
    { type: "thing.remove", panelId, switchId: sw.id, thingId: thing.id },
    ...dropStaleLabel(placed),
  ]
}

function hasRcd(sw: PanelSwitch): boolean {
  return [sw, ...feedersOf(sw)].some((m) => m.type === "rcd")
}

export function movedInWords(
  name: string,
  from: PanelSwitch,
  to: PanelSwitch
): string {
  const moved = `Moved ${name} to ${to.code}`
  return hasRcd(from) && !hasRcd(to)
    ? `${moved}. No switch with a test button feeds ${to.code}.`
    : moved
}

export function findSameThing(
  panel: PanelIndex,
  sw: PanelSwitch,
  name: string
) {
  const wanted = name.trim().toLowerCase()
  return panel.switches
    .filter((other) => other.id !== sw.id)
    .flatMap((other) =>
      other.things
        .filter((thing) => thing.name.toLowerCase() === wanted)
        .map((thing) => ({ sw: other, thing }))
    )
    .at(0)
}
