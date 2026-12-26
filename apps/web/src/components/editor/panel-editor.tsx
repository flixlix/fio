import * as React from "react"
import type { Panel } from "@workspace/core"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@workspace/ui/components/drawer"
import { RiSettings3Line } from "@remixicon/react"
import { useMediaQuery } from "@/lib/hooks"
import { usePanel } from "./panel-editor-hooks"
import { SwitchInspector } from "./panel-editor-inspector"
import { PanelSettings } from "./panel-editor-settings"
import { PanelSwitcher } from "./panel-editor-switcher"
import { Board } from "./panel-editor-board"

export type SelectionProps = {
  panel: Panel
  selectedId: string | null
  onSelect: (id: string | null) => void
  onEditBreaker: ((switchId: string) => void) | undefined
}

function SelectedInspector({
  panel,
  selectedId,
  onSelect,
  onEditBreaker,
}: SelectionProps) {
  const selected = panel.switches.find((m) => m.id === selectedId)
  if (!selected) return null
  return (
    <SwitchInspector
      panel={panel}
      sw={selected}
      onDeleted={() => {
        onSelect(null)
      }}
      onSelect={onSelect}
      onEditBreaker={onEditBreaker}
    />
  )
}

function SwitchSidebar(props: SelectionProps) {
  const selected = props.panel.switches.find((m) => m.id === props.selectedId)
  return (
    <aside className="sticky top-20">
      {selected ? (
        <Card size="sm">
          <CardHeader>
            <CardTitle>{selected.code}</CardTitle>
          </CardHeader>
          <CardContent>
            <SelectedInspector {...props} />
          </CardContent>
        </Card>
      ) : (
        <p className="rounded-3xl border border-dashed p-4 text-sm text-muted-foreground">
          Select a sw to change its type, rating, width or position.
        </p>
      )}
    </aside>
  )
}

function SwitchDrawer(props: SelectionProps) {
  const selected =
    props.panel.switches.find((m) => m.id === props.selectedId) ?? null
  return (
    <Drawer
      open={selected !== null}
      onOpenChange={(open) => {
        if (!open) props.onSelect(null)
      }}
    >
      <DrawerContent initialFocus="content">
        <DrawerHeader>
          <DrawerTitle>{selected?.code ?? "Switch"}</DrawerTitle>
          <DrawerDescription className="sr-only">
            Edit this sw
          </DrawerDescription>
        </DrawerHeader>
        <div className="min-h-0 flex-1 overflow-y-auto p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <SelectedInspector {...props} />
        </div>
      </DrawerContent>
    </Drawer>
  )
}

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

export function PanelEditor({
  panelId,
  onPanelChange,
  onEditBreaker,
}: {
  panelId?: string
  onPanelChange: (panelId: string) => void
  onEditBreaker?: (switchId: string) => void
}) {
  const panel = usePanel(panelId)
  const [selectedId, setSelectedId] = React.useState<string | null>(null)
  const wide = useMediaQuery("(min-width: 1536px)")

  if (!panel) return <NoPanel onPanelChange={onPanelChange} />

  const selection = {
    panel,
    selectedId,
    onSelect: setSelectedId,
    onEditBreaker,
  }
  return (
    <div className="flex flex-col gap-4">
      <PanelHeader panel={panel} onPanelChange={onPanelChange} />
      <div className="grid grid-cols-1 gap-4 2xl:grid-cols-[minmax(0,1fr)_20rem] 2xl:items-start">
        <Board {...selection} />
        {wide ? (
          <SwitchSidebar {...selection} />
        ) : (
          <SwitchDrawer {...selection} />
        )}
      </div>
    </div>
  )
}
