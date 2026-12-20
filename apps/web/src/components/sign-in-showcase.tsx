import { buildSiteIndex, createSeedSite } from "@workspace/core"
import type { PanelIndex, PanelModule } from "@workspace/core"
import { cn } from "@workspace/ui/lib/utils"

import { CodeBadge } from "@/components/code-badge"
import { PanelView } from "@/components/panel-view"
import { PatchView } from "@/components/patch-view"

const SHOWN_ROW = 2
const LISTED = 3

const demo = buildSiteIndex(createSeedSite())

function rowPanel(panel: PanelIndex, row: number): PanelIndex {
  const rows = panel.rows.filter((r) => r.row === row)
  return { ...panel, rows, modules: rows.flatMap((r) => r.modules) }
}

const panel = demo.panels[0] ? rowPanel(demo.panels[0], SHOWN_ROW) : null
const cabinet = demo.cabinets[0] ?? null
const listed: PanelModule[] =
  panel?.modules.filter((m) => m.label !== "").slice(0, LISTED + 1) ?? []

export function DemoPanelRow({ className = "" }: { className?: string }) {
  if (!panel) return null
  return <PanelView panel={panel} mini className={className} />
}

function ModuleLine({ module: m }: { module: PanelModule }) {
  return (
    <li className="flex items-center gap-3">
      <CodeBadge code={m.code} tone={m.type} size="sm" />
      <span className="truncate text-sm">{m.label}</span>
      <span className="ms-auto text-sm text-muted-foreground tabular-nums">
        {m.rating}
      </span>
    </li>
  )
}

export function SignInShowcase({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn("flex w-full max-w-md flex-col gap-4", className)}
    >
      <DemoPanelRow />
      <ul className="flex flex-col gap-3 rounded-3xl bg-background p-4">
        {listed.map((m) => (
          <ModuleLine key={m.id} module={m} />
        ))}
      </ul>
      {cabinet && <PatchView cabinet={cabinet} mini />}
    </div>
  )
}
