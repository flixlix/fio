import { buildSiteIndex, createSeedSite } from "@workspace/core"
import type { PanelIndex } from "@workspace/core"

import { PanelView } from "@/components/panel-view"

const SHOWN_ROW = 2

const demo = buildSiteIndex(createSeedSite())

function rowPanel(panel: PanelIndex, row: number): PanelIndex {
  const rows = panel.rows.filter((r) => r.row === row)
  return { ...panel, rows, modules: rows.flatMap((r) => r.modules) }
}

const panel = demo.panels[0] ? rowPanel(demo.panels[0], SHOWN_ROW) : null

export function DemoPanelRow({ className = "" }: { className?: string }) {
  if (!panel) return null
  return <PanelView panel={panel} mini className={className} />
}
