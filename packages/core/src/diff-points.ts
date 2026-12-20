import type { DiffContext } from "./diff-context"
import { changed, emit, idSet, isEmpty } from "./diff-context"
import { panelOf } from "./op-helpers"
import type { Module, Panel, Point } from "./schema"

const pointKeys = ["name", "kind", "roomId"] as const

type Located = { module: Module; index: number; point: Point }

function locate(panel: Panel, pointId: string): Located | null {
  for (const module of panel.modules) {
    const index = module.points.findIndex((p) => p.id === pointId)
    const point = module.points[index]
    if (point) return { module, index, point }
  }
  return null
}

function removePoints(context: DiffContext, target: Panel) {
  const keep = idSet(target.modules.flatMap((m) => m.points))
  const panel = panelOf(context.work, target.id)
  const doomed = panel.modules.flatMap((m) =>
    m.points.filter((p) => !keep.has(p.id)).map((p) => ({ m, p }))
  )
  for (const { m, p } of doomed) {
    emit(context, {
      type: "point.remove",
      panelId: target.id,
      moduleId: m.id,
      pointId: p.id,
    })
  }
}

type Slot = { panelId: string; module: Module; point: Point; index: number }

function placePoint(context: DiffContext, slot: Slot) {
  const { panelId, module, point, index } = slot
  if (!locate(panelOf(context.work, panelId), point.id)) {
    emit(context, {
      type: "point.add",
      panelId,
      moduleId: module.id,
      points: [point],
    })
  }
  const found = locate(panelOf(context.work, panelId), point.id)
  if (found && (found.module.id !== module.id || found.index !== index)) {
    emit(context, {
      type: "point.move",
      panelId,
      pointId: point.id,
      toModuleId: module.id,
      index,
    })
  }
  const current = locate(panelOf(context.work, panelId), point.id)
  const patch = current ? changed(current.point, point, pointKeys) : {}
  if (!isEmpty(patch)) {
    emit(context, {
      type: "point.update",
      panelId,
      moduleId: module.id,
      pointId: point.id,
      patch,
    })
  }
}

export function diffPoints(context: DiffContext, target: Panel) {
  removePoints(context, target)
  for (const module of target.modules) {
    for (const [index, point] of module.points.entries()) {
      placePoint(context, { panelId: target.id, module, point, index })
    }
  }
}
