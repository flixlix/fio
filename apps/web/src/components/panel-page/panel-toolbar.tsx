import { siteText } from "@workspace/core"
import { Button } from "@workspace/ui/components/button"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@workspace/ui/components/toggle-group"
import { useMemo } from "react"

import { CopyListButton } from "@/components/copy-list-button"
import { HistoryButtons, SaveIndicator } from "@/components/editor/editor-shell"
import { useUndoKeys } from "@/components/editor/use-undo-keys"
import { EditLabels } from "@/components/panel-page/edit-labels"
import { PrintLabels } from "@/components/panel-page/print-labels"
import { useEditor } from "@/lib/editor"
import { usePanelMode } from "@/lib/panel-page"
import { useSite } from "@/lib/site-context"

function ViewToggle() {
  const { list, setList } = usePanelMode()
  const value = useMemo(() => [list ? "list" : "drawing"], [list])
  return (
    <ToggleGroup
      variant="outline"
      spacing={0}
      deselectable={false}
      value={value}
      onValueChange={(next) => {
        setList(next[0] === "list")
      }}
      aria-label="Show the panel as"
      className="max-lg:hidden"
    >
      <ToggleGroupItem value="drawing">Drawing</ToggleGroupItem>
      <ToggleGroupItem value="list">List</ToggleGroupItem>
    </ToggleGroup>
  )
}

function EditTools() {
  const { undo, redo, saveState } = useEditor()
  const { setEditing } = usePanelMode()
  useUndoKeys(undo, redo)
  return (
    <>
      <SaveIndicator state={saveState} />
      <HistoryButtons />
      <Button
        size="lg"
        onClick={() => {
          setEditing(false)
        }}
      >
        Done
      </Button>
    </>
  )
}

function LookTools() {
  const { index, canEdit } = useSite()
  const { list, setEditing } = usePanelMode()
  return (
    <>
      {list ? <CopyListButton text={siteText(index)} /> : <PrintLabels />}
      {canEdit && (
        <>
          <EditLabels />
          <Button
            variant="outline"
            size="lg"
            onClick={() => {
              setEditing(true)
            }}
          >
            Edit panel
          </Button>
        </>
      )}
    </>
  )
}

export function PanelToolbar() {
  const { editing } = usePanelMode()
  return (
    <div className="flex flex-wrap items-center gap-2">
      <ViewToggle />
      {editing ? <EditTools /> : <LookTools />}
    </div>
  )
}
