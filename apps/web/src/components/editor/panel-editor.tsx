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
import { Kbd } from "@workspace/ui/components/kbd"
import { RiAddLine, RiSettings3Line } from "@remixicon/react"

import { useEditor } from "@/lib/editor"
import { useMediaQuery } from "@/lib/hooks"
import { QuickAdd } from "./fields"
import { PanelBoard } from "./panel-board"
import { addCodesToRow, useModuleKeys, usePanel } from "./panel-editor-hooks"
import { ModuleInspector } from "./panel-editor-inspector"
import { PanelSettings } from "./panel-editor-settings"
import { PanelSwitcher } from "./panel-editor-switcher"

type SelectionProps = {
  panel: Panel
  selectedId: string | null
  onSelect: (id: string | null) => void
  onEditCircuit: ((moduleId: string) => void) | undefined
}

function KeyboardHints() {
  return (
    <p className="hidden flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground md:flex">
      <span>
        <Kbd>←</Kbd> <Kbd>→</Kbd> move focus
      </span>
      <span>
        <Kbd>Alt</Kbd> + arrows reorder or change row
      </span>
      <span>
        <Kbd>D</Kbd> duplicate
      </span>
      <span>
        <Kbd>Del</Kbd> delete
      </span>
      <span>
        <Kbd>Ctrl</Kbd> <Kbd>Z</Kbd> undo
      </span>
    </p>
  )
}

function RowButtons({ panel }: { panel: Panel }) {
  const { run } = useEditor()
  const lastRowEmpty =
    panel.rowCount > 1 && !panel.modules.some((m) => m.row === panel.rowCount)
  const setRows = (rowCount: number) => {
    run({ type: "panel.update", panelId: panel.id, patch: { rowCount } })
  }
  return (
    <div className="flex flex-wrap gap-2">
      <Button
        variant="outline"
        onClick={() => {
          setRows(panel.rowCount + 1)
        }}
      >
        <RiAddLine data-icon="inline-start" />
        Add row
      </Button>
      {lastRowEmpty && (
        <Button
          variant="ghost"
          onClick={() => {
            setRows(panel.rowCount - 1)
          }}
        >
          Remove empty row {panel.rowCount}
        </Button>
      )}
    </div>
  )
}

function Board({ panel, selectedId, onSelect }: SelectionProps) {
  const { run } = useEditor()
  const onKeyDown = useModuleKeys(panel, onSelect)
  return (
    <div className="flex flex-col gap-3">
      <PanelBoard
        panel={panel}
        selectedId={selectedId}
        onActivate={(m) => {
          onSelect(selectedId === m.id ? null : m.id)
        }}
        onTileKeyDown={onKeyDown}
        renderRowFooter={(row) => (
          <QuickAdd
            label={`Add modules to row ${row}`}
            placeholder={row === 1 ? "e.g. Q1 FI1 F1-F6" : "e.g. F7-F12"}
            onSubmit={(text) => addCodesToRow({ panel, run, row }, text)}
          />
        )}
      />
      <RowButtons panel={panel} />
      <KeyboardHints />
    </div>
  )
}

function SelectedInspector({
  panel,
  selectedId,
  onSelect,
  onEditCircuit,
}: SelectionProps) {
  const selected = panel.modules.find((m) => m.id === selectedId)
  if (!selected) return null
  return (
    <ModuleInspector
      panel={panel}
      module={selected}
      onDeleted={() => {
        onSelect(null)
      }}
      onSelect={onSelect}
      onEditCircuit={onEditCircuit}
    />
  )
}

function ModuleSidebar(props: SelectionProps) {
  const selected = props.panel.modules.find((m) => m.id === props.selectedId)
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
          Select a module to change its type, rating, width or position.
        </p>
      )}
    </aside>
  )
}

function ModuleDrawer(props: SelectionProps) {
  const selected =
    props.panel.modules.find((m) => m.id === props.selectedId) ?? null
  return (
    <Drawer
      open={selected !== null}
      onOpenChange={(open) => {
        if (!open) props.onSelect(null)
      }}
    >
      <DrawerContent initialFocus="content">
        <DrawerHeader>
          <DrawerTitle>{selected?.code ?? "Module"}</DrawerTitle>
          <DrawerDescription className="sr-only">
            Edit this module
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
  onEditCircuit,
}: {
  panelId?: string
  onPanelChange: (panelId: string) => void
  onEditCircuit?: (moduleId: string) => void
}) {
  const panel = usePanel(panelId)
  const [selectedId, setSelectedId] = React.useState<string | null>(null)
  const wide = useMediaQuery("(min-width: 1024px)")

  if (!panel) return <NoPanel onPanelChange={onPanelChange} />

  const selection = {
    panel,
    selectedId,
    onSelect: setSelectedId,
    onEditCircuit,
  }
  return (
    <div className="flex flex-col gap-4">
      <PanelHeader panel={panel} onPanelChange={onPanelChange} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
        <Board {...selection} />
        {wide ? (
          <ModuleSidebar {...selection} />
        ) : (
          <ModuleDrawer {...selection} />
        )}
      </div>
    </div>
  )
}
