import { canSitBehindRcd } from "./derive"
import {
  checkRoomRef,
  insert,
  panelOf,
  requireRcd,
  sortSwitches,
  switchOf,
} from "./op-helpers"
import { OpError } from "./op-types"
import type { OpHandlers, OpOf } from "./op-types"
import type { Panel } from "./schema"

type PanelOpType =
  | "panel.add"
  | "panel.update"
  | "panel.remove"
  | "switch.add"
  | "switch.update"
  | "switch.remove"
  | "switch.move"
  | "rcd.assign"

function addIndex(panel: Panel, afterId: string | null | undefined): number {
  if (typeof afterId !== "string" || afterId === "") {
    return panel.switches.length
  }
  const at = panel.switches.findIndex((m) => m.id === afterId) + 1
  if (at === 0) throw new OpError(`Switch ${afterId} not found`)
  return at
}

function addSwitches(panel: Panel, op: OpOf<"switch.add">) {
  const existing = new Set(panel.switches.map((m) => m.id))
  for (const m of op.switches) {
    if (existing.has(m.id)) throw new OpError(`Switch ${m.id} already exists`)
    existing.add(m.id)
    panel.rowCount = Math.max(panel.rowCount, m.row)
  }
  panel.switches.splice(addIndex(panel, op.afterId), 0, ...op.switches)
  sortSwitches(panel)
}

function updateSwitch(panel: Panel, op: OpOf<"switch.update">) {
  const m = switchOf(panel, op.switchId)
  requireRcd(panel, op.patch.rcdId)
  Object.assign(m, op.patch)
  if (op.patch.type && op.patch.type !== "rcd") {
    for (const other of panel.switches) {
      if (other.rcdId === m.id) other.rcdId = null
    }
  }
  if (m.type === "rcd" || m.type === "main") m.rcdId = null
}

function slotIndex(panel: Panel, row: number, index: number): number {
  const inRow = panel.switches.filter((x) => x.row === row)
  const before = inRow[Math.max(0, Math.min(inRow.length, Math.round(index)))]
  if (before) return panel.switches.indexOf(before)
  const last = inRow.at(-1)
  if (last) return panel.switches.indexOf(last) + 1
  const next = panel.switches.findIndex((x) => x.row > row)
  return next === -1 ? panel.switches.length : next
}

function moveSwitch(panel: Panel, op: OpOf<"switch.move">) {
  const m = switchOf(panel, op.switchId)
  const row = Math.max(1, Math.round(op.row))
  panel.rowCount = Math.max(panel.rowCount, row)
  panel.switches = panel.switches.filter((x) => x.id !== m.id)
  m.row = row
  panel.switches.splice(slotIndex(panel, row, op.index), 0, m)
  sortSwitches(panel)
}

export const panelHandlers: OpHandlers<PanelOpType> = {
  "panel.add": (site, op) => {
    insert(site.panels, op.panel, op.index)
  },
  "panel.update": (site, op) => {
    const panel = panelOf(site, op.panelId)
    checkRoomRef(site, op.patch.roomId)
    const { slotWidthMm, ...patch } = op.patch
    Object.assign(panel, patch)
    if (slotWidthMm === null) delete panel.slotWidthMm
    else if (typeof slotWidthMm === "number") panel.slotWidthMm = slotWidthMm
    for (const m of panel.switches) m.row = Math.min(m.row, panel.rowCount)
    sortSwitches(panel)
  },
  "panel.remove": (site, op) => {
    panelOf(site, op.panelId)
    site.panels = site.panels.filter((p) => p.id !== op.panelId)
  },
  "switch.add": (site, op) => {
    addSwitches(panelOf(site, op.panelId), op)
  },
  "switch.update": (site, op) => {
    updateSwitch(panelOf(site, op.panelId), op)
  },
  "switch.remove": (site, op) => {
    const panel = panelOf(site, op.panelId)
    const ids = new Set(op.switchIds)
    panel.switches = panel.switches.filter((m) => !ids.has(m.id))
    for (const m of panel.switches) {
      if (m.rcdId !== null && ids.has(m.rcdId)) m.rcdId = null
    }
  },
  "switch.move": (site, op) => {
    moveSwitch(panelOf(site, op.panelId), op)
  },
  "rcd.assign": (site, op) => {
    const panel = panelOf(site, op.panelId)
    requireRcd(panel, op.rcdId)
    for (const id of op.switchIds) {
      const m = switchOf(panel, id)
      if (canSitBehindRcd(m)) m.rcdId = op.rcdId
    }
  },
}
