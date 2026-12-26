import * as React from "react"
import { feedLinks, getsPowerFrom } from "@workspace/core"
import type { Panel, Switch } from "@workspace/core"

import { useEditor } from "@/lib/editor"
import { FeedsStep, FeedsSummary, RestOfRow } from "./feeds-editor-parts"
import { PanelBoard } from "./panel-board"
import { moveTileFocus, moveTileFocusRow } from "./panel-board-utils"
import { usePanel } from "./panel-editor-hooks"
import { PanelSwitcher } from "./panel-editor-switcher"

function moveFocus(e: React.KeyboardEvent<HTMLButtonElement>) {
  if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
    e.preventDefault()
    moveTileFocus(e.currentTarget, e.key === "ArrowLeft" ? -1 : 1)
  } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
    e.preventDefault()
    moveTileFocusRow(e.currentTarget, e.key === "ArrowUp" ? -1 : 1)
  }
}

function FeedsBoard({
  panel,
  active,
  onPick,
}: {
  panel: Panel
  active: Switch | null
  onPick: (id: string | null) => void
}) {
  const { run, site } = useEditor()
  const links = feedLinks(site)
  const codes = new Map(
    site.panels.flatMap((p) => p.switches.map((sw) => [sw.id, sw.code]))
  )
  const feedable = (sw: Switch) =>
    active !== null &&
    sw.id !== active.id &&
    !getsPowerFrom(links, active.id, sw.id)

  const tap = (sw: Switch) => {
    if (active === null) {
      onPick(sw.id)
      return
    }
    if (sw.id === active.id) {
      onPick(null)
      return
    }
    run({
      type: "rcd.assign",
      panelId: panel.id,
      rcdId: sw.rcdId === active.id ? null : active.id,
      switchIds: [sw.id],
    })
  }

  return (
    <PanelBoard
      panel={panel}
      ariaLabel={
        active
          ? `${panel.name}, tap what ${active.code} feeds`
          : `${panel.name}, tap a switch that feeds others`
      }
      onActivate={tap}
      onTileKeyDown={moveFocus}
      selectedId={active?.id ?? null}
      dimmed={(sw) =>
        active !== null && sw.id !== active.id && !feedable(sw)
      }
      related={(sw) => active !== null && sw.rcdId === active.id}
      renderTileBadge={(sw) => {
        const feeder = codes.get(sw.rcdId ?? "") ?? ""
        if (feeder === "") return null
        return (
          <span className="text-[11px] text-muted-foreground">
            Fed by {feeder}
          </span>
        )
      }}
      renderRowFooter={(row) =>
        active && (
          <RestOfRow
            panel={panel}
            row={row}
            active={active}
            feedable={feedable}
          />
        )
      }
    />
  )
}

export function FeedsEditor({
  panelId,
  onPanelChange,
}: {
  panelId?: string
  onPanelChange: (id: string) => void
}) {
  const { site } = useEditor()
  const panel = usePanel(panelId)
  const [activeId, setActiveId] = React.useState<string | null>(null)

  if (!panel) return <PanelSwitcher panel={null} onChange={onPanelChange} />

  const active =
    site.panels
      .flatMap((p) => p.switches)
      .find((sw) => sw.id === activeId) ?? null

  return (
    <div className="flex flex-col gap-4">
      <PanelSwitcher panel={panel} onChange={onPanelChange} allowAdd={false} />
      <FeedsStep
        active={active}
        onDone={() => {
          setActiveId(null)
        }}
      />
      <FeedsBoard panel={panel} active={active} onPick={setActiveId} />
      <FeedsSummary onPick={setActiveId} />
    </div>
  )
}
