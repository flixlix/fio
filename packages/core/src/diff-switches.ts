import type { DiffContext } from "./diff-context"
import { changed, emit, idSet, isEmpty } from "./diff-context"
import { diffThings } from "./diff-things"
import { panelOf } from "./op-helpers"
import type { Panel, Site, Switch } from "./schema"

const switchKeys = ["code", "type", "rating", "label", "slots", "gap"] as const

function withGap(sw: Switch) {
  return { ...sw, gap: sw.gap ?? 0 }
}

function addSwitches(context: DiffContext, target: Panel) {
  const have = idSet(panelOf(context.work, target.id).switches)
  const fresh = target.switches
    .filter((m) => !have.has(m.id))
    .map((m): Switch =>
      Object.assign(structuredClone(m), { things: [], rcdId: null })
    )
  if (fresh.length > 0) {
    emit(context, {
      type: "switch.add",
      panelId: target.id,
      switches: fresh,
      afterId: null,
    })
  }
}

function removeSwitches(context: DiffContext, target: Panel) {
  const keep = idSet(target.switches)
  const switchIds = panelOf(context.work, target.id)
    .switches.filter((m) => !keep.has(m.id))
    .map((m) => m.id)
  if (switchIds.length > 0) {
    emit(context, { type: "switch.remove", panelId: target.id, switchIds })
  }
}

function placeSwitches(context: DiffContext, target: Panel) {
  const seen = new Map<number, number>()
  for (const sw of target.switches) {
    const index = seen.get(sw.row) ?? 0
    seen.set(sw.row, index + 1)
    const panel = panelOf(context.work, target.id)
    const current = panel.switches.find((m) => m.id === sw.id)
    const inPlace =
      current?.row === sw.row &&
      panel.switches
        .filter((m) => m.row === sw.row)
        .findIndex((m) => m.id === sw.id) === index
    if (!inPlace) {
      emit(context, {
        type: "switch.move",
        panelId: target.id,
        switchId: sw.id,
        row: sw.row,
        index,
      })
    }
  }
}

function patchSwitches(context: DiffContext, target: Panel) {
  for (const sw of target.switches) {
    const current = panelOf(context.work, target.id).switches.find(
      (m) => m.id === sw.id
    )
    const patch = current
      ? changed(withGap(current), withGap(sw), switchKeys)
      : {}
    if (!isEmpty(patch)) {
      emit(context, {
        type: "switch.update",
        panelId: target.id,
        switchId: sw.id,
        patch,
      })
    }
  }
}

export function diffSwitches(context: DiffContext, target: Panel) {
  addSwitches(context, target)
  diffThings(context, target)
  removeSwitches(context, target)
  placeSwitches(context, target)
  patchSwitches(context, target)
}

function feedPatches(context: DiffContext, target: Site) {
  return target.panels.flatMap((panel) =>
    panel.switches.flatMap((sw) => {
      const current = panelOf(context.work, panel.id).switches.find(
        (m) => m.id === sw.id
      )
      return !current || current.rcdId === sw.rcdId
        ? []
        : [{ panelId: panel.id, current, sw }]
    })
  )
}

export function diffFeeds(context: DiffContext, target: Site) {
  for (const { panelId, current, sw } of feedPatches(context, target)) {
    if (current.rcdId !== null) {
      emit(context, {
        type: "switch.update",
        panelId,
        switchId: sw.id,
        patch: { rcdId: null },
      })
    }
  }
  for (const { panelId, sw } of feedPatches(context, target)) {
    emit(context, {
      type: "switch.update",
      panelId,
      switchId: sw.id,
      patch: { rcdId: sw.rcdId },
    })
  }
}
