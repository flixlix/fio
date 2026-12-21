import * as React from "react"
import type { Switch } from "@workspace/core"
import { cn } from "@workspace/ui/lib/utils"

import { useEditor } from "@/lib/editor"
import { PanelBoard } from "./panel-board"
import {
  moveTileFocus,
  moveTileFocusRow,
  rcdToneMap,
} from "./panel-board-utils"
import { usePanel } from "./panel-editor-hooks"
import { PanelSwitcher } from "./panel-editor-switcher"
import {
  NoRcds,
  RcdPicker,
  RcdSummary,
  UnprotectedAlert,
} from "./rcd-editor-parts"
import { RangeAssign } from "./rcd-range-assign"
import type { RcdContext } from "./rcd-editor-parts"

function moveFocus(e: React.KeyboardEvent<HTMLButtonElement>) {
  if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
    e.preventDefault()
    moveTileFocus(e.currentTarget, e.key === "ArrowLeft" ? -1 : 1)
  } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
    e.preventDefault()
    moveTileFocusRow(e.currentTarget, e.key === "ArrowUp" ? -1 : 1)
  }
}

function isAssignable(m: Switch) {
  return m.type === "breaker" || m.type === "other"
}

function RcdBoard({ panel, activeRcd, tones }: RcdContext) {
  const { run } = useEditor()
  const activeId = activeRcd?.id ?? null
  const toggle = (m: Switch) => {
    if (activeId === null || !isAssignable(m)) return
    run({
      type: "rcd.assign",
      panelId: panel.id,
      rcdId: m.rcdId === activeId ? null : activeId,
      switchIds: [m.id],
    })
  }
  return (
    <PanelBoard
      panel={panel}
      ariaLabel={`${panel.name}, tap to assign to ${activeRcd?.code ?? "an RCD"}`}
      onActivate={toggle}
      onTileKeyDown={moveFocus}
      selectedId={null}
      dimmed={(m) =>
        m.type === "main" || (m.type === "rcd" && m.id !== activeId)
      }
      renderTileBadge={(m) => {
        const id = m.type === "rcd" ? m.id : m.rcdId
        if (id === null) return null
        const rcd = panel.switches.find((x) => x.id === id)
        return (
          <span
            className={cn(
              "rounded-md px-1 text-[10px] leading-4 font-semibold",
              tones.get(id),
              m.type !== "rcd" && id !== activeId && "opacity-60"
            )}
          >
            {rcd?.code}
          </span>
        )
      }}
    />
  )
}

export function RcdEditor({
  panelId,
  onPanelChange,
}: {
  panelId?: string
  onPanelChange: (id: string) => void
}) {
  const panel = usePanel(panelId)
  const [active, setActive] = React.useState<string | null>(null)

  if (!panel) return <PanelSwitcher panel={null} onChange={onPanelChange} />

  const rcds = panel.switches.filter((m) => m.type === "rcd")
  const ctx: RcdContext = {
    panel,
    rcds,
    assignable: panel.switches.filter((m) => isAssignable(m)),
    activeRcd: rcds.find((r) => r.id === active) ?? rcds[0] ?? null,
    tones: rcdToneMap(panel),
  }
  const switcher = (
    <PanelSwitcher panel={panel} onChange={onPanelChange} allowAdd={false} />
  )

  if (rcds.length === 0) {
    return (
      <div className="flex flex-col gap-4">
        {switcher}
        <NoRcds panel={panel} />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      {switcher}
      <RcdPicker {...ctx} onPick={setActive} />
      <RcdBoard {...ctx} />
      <RangeAssign {...ctx} />
      <RcdSummary {...ctx} />
      <UnprotectedAlert {...ctx} />
    </div>
  )
}
