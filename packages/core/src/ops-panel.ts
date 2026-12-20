import {
  checkRoomRef,
  insert,
  moduleOf,
  panelOf,
  requireRcd,
  sortModules,
} from "./op-helpers"
import { OpError } from "./op-types"
import type { OpHandlers, OpOf } from "./op-types"
import type { Module, Panel } from "./schema"

type PanelOpType =
  | "panel.add"
  | "panel.update"
  | "panel.remove"
  | "module.add"
  | "module.update"
  | "module.remove"
  | "module.move"
  | "rcd.assign"

function addIndex(panel: Panel, afterId: string | null | undefined): number {
  if (typeof afterId !== "string" || afterId === "") return panel.modules.length
  const at = panel.modules.findIndex((m) => m.id === afterId) + 1
  if (at === 0) throw new OpError(`Module ${afterId} not found`)
  return at
}

function addModules(panel: Panel, op: OpOf<"module.add">) {
  const existing = new Set(panel.modules.map((m) => m.id))
  for (const m of op.modules) {
    if (existing.has(m.id)) throw new OpError(`Module ${m.id} already exists`)
    existing.add(m.id)
    panel.rowCount = Math.max(panel.rowCount, m.row)
  }
  panel.modules.splice(addIndex(panel, op.afterId), 0, ...op.modules)
  sortModules(panel)
}

function updateModule(panel: Panel, op: OpOf<"module.update">) {
  const m = moduleOf(panel, op.moduleId)
  requireRcd(panel, op.patch.rcdId)
  Object.assign(m, op.patch)
  if (op.patch.type && op.patch.type !== "rcd") {
    for (const other of panel.modules) {
      if (other.rcdId === m.id) other.rcdId = null
    }
  }
  if (m.type === "rcd" || m.type === "main") m.rcdId = null
}

function slotIndex(panel: Panel, row: number, index: number): number {
  const inRow = panel.modules.filter((x) => x.row === row)
  const before = inRow[Math.max(0, Math.min(inRow.length, Math.round(index)))]
  if (before) return panel.modules.indexOf(before)
  const last = inRow.at(-1)
  if (last) return panel.modules.indexOf(last) + 1
  const next = panel.modules.findIndex((x) => x.row > row)
  return next === -1 ? panel.modules.length : next
}

function moveModule(panel: Panel, op: OpOf<"module.move">) {
  const m = moduleOf(panel, op.moduleId)
  const row = Math.max(1, Math.round(op.row))
  panel.rowCount = Math.max(panel.rowCount, row)
  panel.modules = panel.modules.filter((x) => x.id !== m.id)
  m.row = row
  panel.modules.splice(slotIndex(panel, row, op.index), 0, m)
  sortModules(panel)
}

function canSitBehindRcd(m: Module) {
  return m.type === "breaker" || m.type === "other"
}

export const panelHandlers: OpHandlers<PanelOpType> = {
  "panel.add": (site, op) => {
    insert(site.panels, op.panel, op.index)
  },
  "panel.update": (site, op) => {
    const panel = panelOf(site, op.panelId)
    checkRoomRef(site, op.patch.roomId)
    Object.assign(panel, op.patch)
    for (const m of panel.modules) m.row = Math.min(m.row, panel.rowCount)
    sortModules(panel)
  },
  "panel.remove": (site, op) => {
    panelOf(site, op.panelId)
    site.panels = site.panels.filter((p) => p.id !== op.panelId)
  },
  "module.add": (site, op) => {
    addModules(panelOf(site, op.panelId), op)
  },
  "module.update": (site, op) => {
    updateModule(panelOf(site, op.panelId), op)
  },
  "module.remove": (site, op) => {
    const panel = panelOf(site, op.panelId)
    const ids = new Set(op.moduleIds)
    panel.modules = panel.modules.filter((m) => !ids.has(m.id))
    for (const m of panel.modules) {
      if (m.rcdId !== null && ids.has(m.rcdId)) m.rcdId = null
    }
  },
  "module.move": (site, op) => {
    moveModule(panelOf(site, op.panelId), op)
  },
  "rcd.assign": (site, op) => {
    const panel = panelOf(site, op.panelId)
    requireRcd(panel, op.rcdId)
    for (const id of op.moduleIds) {
      const m = moduleOf(panel, id)
      if (canSitBehindRcd(m)) m.rcdId = op.rcdId
    }
  },
}
