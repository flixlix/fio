import type { DiffContext } from "./diff-context"
import { changed, emit, idSet, isEmpty } from "./diff-context"
import { diffPoints } from "./diff-points"
import { panelOf } from "./op-helpers"
import type { Module, Panel } from "./schema"

const moduleKeys = ["code", "type", "rating", "label", "units"] as const

function addModules(context: DiffContext, target: Panel) {
  const have = idSet(panelOf(context.work, target.id).modules)
  const fresh = target.modules
    .filter((m) => !have.has(m.id))
    .map((m): Module =>
      Object.assign(structuredClone(m), { points: [], rcdId: null })
    )
  if (fresh.length > 0) {
    emit(context, {
      type: "module.add",
      panelId: target.id,
      modules: fresh,
      afterId: null,
    })
  }
}

function removeModules(context: DiffContext, target: Panel) {
  const keep = idSet(target.modules)
  const moduleIds = panelOf(context.work, target.id)
    .modules.filter((m) => !keep.has(m.id))
    .map((m) => m.id)
  if (moduleIds.length > 0) {
    emit(context, { type: "module.remove", panelId: target.id, moduleIds })
  }
}

function inRowIndex(panel: Panel, module: Module): number {
  return panel.modules
    .filter((m) => m.row === module.row)
    .findIndex((m) => m.id === module.id)
}

function placeModules(context: DiffContext, target: Panel) {
  const seen = new Map<number, number>()
  for (const module of target.modules) {
    const index = seen.get(module.row) ?? 0
    seen.set(module.row, index + 1)
    const panel = panelOf(context.work, target.id)
    const current = panel.modules.find((m) => m.id === module.id)
    const inPlace =
      current?.row === module.row && inRowIndex(panel, current) === index
    if (!inPlace) {
      emit(context, {
        type: "module.move",
        panelId: target.id,
        moduleId: module.id,
        row: module.row,
        index,
      })
    }
  }
}

function patchModules(context: DiffContext, target: Panel) {
  for (const module of target.modules) {
    const current = panelOf(context.work, target.id).modules.find(
      (m) => m.id === module.id
    )
    const patch = current ? changed(current, module, moduleKeys) : {}
    if (!isEmpty(patch)) {
      emit(context, {
        type: "module.update",
        panelId: target.id,
        moduleId: module.id,
        patch,
      })
    }
  }
  for (const module of target.modules) {
    const current = panelOf(context.work, target.id).modules.find(
      (m) => m.id === module.id
    )
    if (current && current.rcdId !== module.rcdId) {
      emit(context, {
        type: "module.update",
        panelId: target.id,
        moduleId: module.id,
        patch: { rcdId: module.rcdId },
      })
    }
  }
}

export function diffModules(context: DiffContext, target: Panel) {
  addModules(context, target)
  diffPoints(context, target)
  removeModules(context, target)
  placeModules(context, target)
  patchModules(context, target)
}
