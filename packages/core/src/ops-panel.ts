import {
  checkRoomRef,
  insert,
  panelOf,
  releaseFed,
  setFeeder,
  sortSwitches,
  switchOf,
} from "./op-helpers"
import { OpError } from "./op-types"
import type { OpHandlers, OpOf } from "./op-types"
import type { Panel, Site } from "./schema"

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

function updateSwitch(site: Site, op: OpOf<"switch.update">) {
  const m = switchOf(panelOf(site, op.panelId), op.switchId)
  const { rcdId, gap, ...patch } = op.patch
  if (rcdId === null || typeof rcdId === "string") setFeeder(site, m, rcdId)
  Object.assign(m, patch)
  if (gap === 0) delete m.gap
  else if (typeof gap === "number") m.gap = gap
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
  delete m.gap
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
    const panel = panelOf(site, op.panelId)
    site.panels = site.panels.filter((p) => p.id !== op.panelId)
    releaseFed(site, new Set(panel.switches.map((m) => m.id)))
  },
  "switch.add": (site, op) => {
    addSwitches(panelOf(site, op.panelId), op)
  },
  "switch.update": (site, op) => {
    updateSwitch(site, op)
  },
  "switch.remove": (site, op) => {
    const panel = panelOf(site, op.panelId)
    const ids = new Set(op.switchIds)
    panel.switches = panel.switches.filter((m) => !ids.has(m.id))
    releaseFed(site, ids)
  },
  "switch.move": (site, op) => {
    moveSwitch(panelOf(site, op.panelId), op)
  },
  "rcd.assign": (site, op) => {
    const panel = panelOf(site, op.panelId)
    for (const id of op.switchIds) {
      setFeeder(site, switchOf(panel, id), op.rcdId)
    }
  },
}
