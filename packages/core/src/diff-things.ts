import type { DiffContext } from "./diff-context"
import { changed, emit, idSet, isEmpty } from "./diff-context"
import { panelOf } from "./op-helpers"
import type { Panel, Switch, Thing } from "./schema"

const thingKeys = ["name", "kind", "roomId"] as const

type Located = { sw: Switch; index: number; thing: Thing }

function locate(panel: Panel, thingId: string): Located | null {
  for (const sw of panel.switches) {
    const index = sw.things.findIndex((p) => p.id === thingId)
    const thing = sw.things[index]
    if (thing) return { sw, index, thing }
  }
  return null
}

function removeThings(context: DiffContext, target: Panel) {
  const keep = idSet(target.switches.flatMap((m) => m.things))
  const panel = panelOf(context.work, target.id)
  const doomed = panel.switches.flatMap((m) =>
    m.things.filter((p) => !keep.has(p.id)).map((p) => ({ m, p }))
  )
  for (const { m, p } of doomed) {
    emit(context, {
      type: "thing.remove",
      panelId: target.id,
      switchId: m.id,
      thingId: p.id,
    })
  }
}

type Placement = { panelId: string; sw: Switch; thing: Thing; index: number }

function placeThing(context: DiffContext, placement: Placement) {
  const { panelId, sw, thing, index } = placement
  if (!locate(panelOf(context.work, panelId), thing.id)) {
    emit(context, {
      type: "thing.add",
      panelId,
      switchId: sw.id,
      things: [thing],
    })
  }
  const found = locate(panelOf(context.work, panelId), thing.id)
  if (found && (found.sw.id !== sw.id || found.index !== index)) {
    emit(context, {
      type: "thing.move",
      panelId,
      thingId: thing.id,
      toSwitchId: sw.id,
      index,
    })
  }
  const current = locate(panelOf(context.work, panelId), thing.id)
  const patch = current ? changed(current.thing, thing, thingKeys) : {}
  if (!isEmpty(patch)) {
    emit(context, {
      type: "thing.update",
      panelId,
      switchId: sw.id,
      thingId: thing.id,
      patch,
    })
  }
}

export function diffThings(context: DiffContext, target: Panel) {
  removeThings(context, target)
  for (const sw of target.switches) {
    for (const [index, thing] of sw.things.entries()) {
      placeThing(context, { panelId: target.id, sw, thing, index })
    }
  }
}
