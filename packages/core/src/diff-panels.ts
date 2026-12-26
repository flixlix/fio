import type { DiffContext } from "./diff-context"
import { changed, emit, idSet, isEmpty } from "./diff-context"
import { diffSwitches } from "./diff-switches"
import { panelOf } from "./op-helpers"
import type { PanelPatch } from "./op-types"
import type { Cabinet, Panel, Port } from "./schema"

const panelKeys = ["name", "roomId", "slotsPerRow"] as const
const cabinetKeys = ["name", "roomId"] as const
const portKeys = ["roomId", "jack", "device", "poe"] as const

function removeMissing(
  context: DiffContext,
  target: { panels: readonly Panel[]; cabinets: readonly Cabinet[] }
) {
  const panels = idSet(target.panels)
  for (const panel of context.work.panels.filter((p) => !panels.has(p.id))) {
    emit(context, { type: "panel.remove", panelId: panel.id })
  }
  const cabinets = idSet(target.cabinets)
  for (const cabinet of context.work.cabinets.filter(
    (c) => !cabinets.has(c.id)
  )) {
    emit(context, { type: "cabinet.remove", cabinetId: cabinet.id })
  }
}

function diffPanel(context: DiffContext, panel: Panel, index: number) {
  const at = context.work.panels.findIndex((p) => p.id === panel.id)
  if (at !== index) {
    if (at !== -1) emit(context, { type: "panel.remove", panelId: panel.id })
    emit(context, { type: "panel.add", panel, index })
    return
  }
  const current = panelOf(context.work, panel.id)
  const patch: PanelPatch = changed(current, panel, panelKeys)
  if (current.slotWidthMm !== panel.slotWidthMm) {
    patch.slotWidthMm = panel.slotWidthMm ?? null
  }
  if (!isEmpty(patch)) {
    emit(context, { type: "panel.update", panelId: panel.id, patch })
  }
  diffSwitches(context, panel)
  if (panelOf(context.work, panel.id).rowCount !== panel.rowCount) {
    emit(context, {
      type: "panel.update",
      panelId: panel.id,
      patch: { rowCount: panel.rowCount },
    })
  }
}

function portPatch(current: Port | undefined, port: Port) {
  if (!current) {
    return changed(
      { n: port.n, roomId: null, jack: "", device: "", poe: false },
      port,
      portKeys
    )
  }
  return changed(current, port, portKeys)
}

function diffPorts(context: DiffContext, cabinet: Cabinet, current: Cabinet) {
  const keep = new Set(cabinet.ports.map((p) => p.n))
  const ns = current.ports.filter((p) => !keep.has(p.n)).map((p) => p.n)
  if (ns.length > 0) {
    emit(context, { type: "port.clear", cabinetId: cabinet.id, ns })
  }
  for (const port of cabinet.ports) {
    const existing = current.ports.find((p) => p.n === port.n)
    const patch = portPatch(existing, port)
    if (!existing || !isEmpty(patch)) {
      emit(context, {
        type: "port.set",
        cabinetId: cabinet.id,
        n: port.n,
        patch,
      })
    }
  }
}

function diffCabinet(context: DiffContext, cabinet: Cabinet, index: number) {
  const at = context.work.cabinets.findIndex((c) => c.id === cabinet.id)
  const current = context.work.cabinets[at]
  if (at !== index || !current) {
    if (at !== -1) {
      emit(context, { type: "cabinet.remove", cabinetId: cabinet.id })
    }
    emit(context, { type: "cabinet.add", cabinet, index })
    return
  }
  const patch = changed(current, cabinet, cabinetKeys)
  if (!isEmpty(patch)) {
    emit(context, { type: "cabinet.update", cabinetId: cabinet.id, patch })
  }
  diffPorts(context, cabinet, current)
  const after = context.work.cabinets[index]
  if (after && after.portCount !== cabinet.portCount) {
    emit(context, {
      type: "cabinet.update",
      cabinetId: cabinet.id,
      patch: { portCount: cabinet.portCount },
    })
  }
}

export function diffEquipment(
  context: DiffContext,
  target: { panels: readonly Panel[]; cabinets: readonly Cabinet[] }
) {
  removeMissing(context, target)
  for (const [index, panel] of target.panels.entries()) {
    diffPanel(context, panel, index)
  }
  for (const [index, cabinet] of target.cabinets.entries()) {
    diffCabinet(context, cabinet, index)
  }
}
