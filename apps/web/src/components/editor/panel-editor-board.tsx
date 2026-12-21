import type { Panel } from "@workspace/core"
import { Button } from "@workspace/ui/components/button"
import { Kbd } from "@workspace/ui/components/kbd"
import { RiAddLine } from "@remixicon/react"
import { useEditor } from "@/lib/editor"
import { QuickAdd } from "./fields"
import { PanelBoard } from "./panel-board"
import { addCodesToRow, useSwitchKeys } from "./panel-editor-hooks"
import type { SelectionProps } from "./panel-editor"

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
    panel.rowCount > 1 && !panel.switches.some((m) => m.row === panel.rowCount)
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

export function Board({ panel, selectedId, onSelect }: SelectionProps) {
  const { run } = useEditor()
  const onKeyDown = useSwitchKeys(panel, onSelect)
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
            label={`Add switches to row ${row}`}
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
