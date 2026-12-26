import * as React from "react"
import type { Panel } from "@workspace/core"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { RiSettings3Line } from "@remixicon/react"
import { useEditor } from "@/lib/editor"
import { useMediaQuery } from "@/lib/hooks"
import { usePanel } from "./panel-editor-hooks"
import { SwitchDrawer, SwitchSidebar } from "./panel-editor-details"
import { PanelSettings } from "./panel-editor-settings"
import { PanelSwitcher } from "./panel-editor-switcher"
import { Board } from "./panel-editor-board"
import { useFeedGestures } from "./use-feed-gestures"
import { useFeeding, useSwitches } from "./use-feeding"

function PanelHeader({
  panel,
  onPanelChange,
}: {
  panel: Panel
  onPanelChange: (panelId: string) => void
}) {
  const [settingsOpen, setSettingsOpen] = React.useState(false)
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <PanelSwitcher panel={panel} onChange={onPanelChange} />
        <Button
          variant="ghost"
          size="sm"
          aria-expanded={settingsOpen}
          onClick={() => {
            setSettingsOpen((v) => !v)
          }}
        >
          <RiSettings3Line data-icon="inline-start" />
          Panel settings
        </Button>
      </div>
      {settingsOpen && (
        <PanelSettings
          panel={panel}
          onDeleted={() => {
            setSettingsOpen(false)
          }}
        />
      )}
    </>
  )
}

function NoPanel({ onPanelChange }: { onPanelChange: (id: string) => void }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>No electrical panel yet</CardTitle>
      </CardHeader>
      <CardContent>
        <PanelSwitcher panel={null} onChange={onPanelChange} />
      </CardContent>
    </Card>
  )
}

function useShownSwitch(panel: Panel | null, wide: boolean) {
  const { site } = useEditor()
  const [selectedId, setSelectedId] = React.useState<string | null>(null)
  const [peekedId, setPeekedId] = React.useState<string | null>(null)
  const switches = useSwitches()
  const selected = switches.find((sw) => sw.id === selectedId) ?? null
  const feeding = useFeeding(selected)

  const inView = (id: string | null) =>
    panel?.switches.find((sw) => sw.id === id) ?? null
  const pinned = feeding.mode === null ? inView(selectedId) : selected
  const shown = pinned ?? (wide ? inView(peekedId) : null)
  const home =
    site.panels.find((p) => p.switches.some((sw) => sw.id === shown?.id)) ??
    null

  const select = (id: string | null) => {
    if (id !== selectedId) feeding.setMode(null)
    setSelectedId(id)
  }
  return { feeding, home, pinned, shown, select, peek: setPeekedId }
}

export function PanelEditor({
  panelId,
  onPanelChange,
  onEditBreaker,
}: {
  panelId?: string
  onPanelChange: (panelId: string) => void
  onEditBreaker?: (switchId: string) => void
}) {
  const { site } = useEditor()
  const panel = usePanel(panelId)
  const wide = useMediaQuery("(min-width: 1024px)")
  const { feeding, home, pinned, shown, select, peek } = useShownSwitch(
    panel,
    wide
  )
  const gestures = useFeedGestures(feeding, shown?.id ?? null)

  if (!panel) return <NoPanel onPanelChange={onPanelChange} />

  const onSelect = (id: string | null) => {
    const target = site.panels.find((p) => p.switches.some((m) => m.id === id))
    if (target && target.id !== panel.id && feeding.mode === null) {
      onPanelChange(target.id)
    }
    select(id)
  }
  const details = {
    panel: home,
    sw: shown,
    feeding,
    dragging: gestures.drag !== null,
    onSelect,
    onEditBreaker,
  }
  return (
    <div className="flex flex-col gap-4">
      <PanelHeader panel={panel} onPanelChange={onPanelChange} />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start">
        <Board
          panel={panel}
          pinnedId={pinned?.id ?? null}
          shown={shown}
          feeding={feeding}
          gestures={gestures}
          onSelect={onSelect}
          onPeek={peek}
        />
        {wide ? <SwitchSidebar {...details} /> : <SwitchDrawer {...details} />}
      </div>
    </div>
  )
}
