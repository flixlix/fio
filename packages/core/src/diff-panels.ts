import type { DiffContext } from "./diff-context"
import { changed, emit, idSet, isEmpty } from "./diff-context"
import { diffSwitches } from "./diff-switches"
import { panelOf } from "./op-helpers"
import type { PanelPatch } from "./op-types"
import type { Panel } from "./schema"

const panelKeys = ["name", "roomId", "slotsPerRow"] as const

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

export function diffPanels(context: DiffContext, target: readonly Panel[]) {
  const keep = idSet(target)
  for (const panel of context.work.panels.filter((p) => !keep.has(p.id))) {
    emit(context, { type: "panel.remove", panelId: panel.id })
  }
  for (const [index, panel] of target.entries()) {
    diffPanel(context, panel, index)
  }
}
