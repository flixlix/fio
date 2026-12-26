import { checkRoomRef, insertAt, must, panelOf, switchOf } from "./op-helpers"
import type { OpHandlers, OpOf } from "./op-types"
import type { Site } from "./schema"

type ThingOpType = "thing.add" | "thing.update" | "thing.remove" | "thing.move"

function moveThing(site: Site, op: OpOf<"thing.move">) {
  const panel = panelOf(site, op.panelId)
  const from = must(
    panel.switches.find((m) => m.things.some((p) => p.id === op.thingId)),
    `Thing ${op.thingId}`
  )
  const to = switchOf(panel, op.toSwitchId)
  const i = from.things.findIndex((p) => p.id === op.thingId)
  const [thing] = from.things.splice(i, 1)
  if (thing) insertAt(to.things, thing, op.index)
}

export const thingHandlers: OpHandlers<ThingOpType> = {
  "thing.add": (site, op) => {
    const m = switchOf(panelOf(site, op.panelId), op.switchId)
    for (const p of op.things) checkRoomRef(site, p.roomId)
    m.things.push(...op.things)
  },
  "thing.update": (site, op) => {
    const m = switchOf(panelOf(site, op.panelId), op.switchId)
    checkRoomRef(site, op.patch.roomId)
    const thing = must(
      m.things.find((p) => p.id === op.thingId),
      `Thing ${op.thingId}`
    )
    Object.assign(thing, op.patch)
  },
  "thing.remove": (site, op) => {
    const m = switchOf(panelOf(site, op.panelId), op.switchId)
    m.things = m.things.filter((p) => p.id !== op.thingId)
  },
  "thing.move": (site, op) => {
    moveThing(site, op)
  },
}
