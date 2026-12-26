import { RiAddLine, RiSettings3Line } from "@remixicon/react"
import { newPanel } from "@workspace/core"
import type { PanelIndex } from "@workspace/core"
import { Button } from "@workspace/ui/components/button"
import { useCallback, useState } from "react"

import { Board } from "@/components/editor/panel-editor-board"
import { PanelSettings } from "@/components/editor/panel-editor-settings"
import { PanelList } from "@/components/panel-page/panel-list"
import { PanelSections } from "@/components/panel-page/panel-look"
import { useEditor } from "@/lib/editor"
import { useSelection } from "@/lib/selection"
import { useSite } from "@/lib/site-context"

function EditBoard({
  panel,
  selectedKey,
}: {
  panel: PanelIndex
  selectedKey: string
}) {
  const { open, close } = useSelection()
  const { switches } = panel
  const [settings, setSettings] = useState(false)
  const handleSelect = useCallback(
    (id: string | null) => {
      const sw = switches.find((m) => m.id === id)
      if (sw) open(sw.key)
      else close()
    },
    [switches, open, close]
  )
  return (
    <>
      <Board
        panel={panel.panel}
        selectedId={switches.find((m) => m.key === selectedKey)?.id ?? null}
        onSelect={handleSelect}
        onEditBreaker={undefined}
      />
      <Button
        variant="ghost"
        className="self-start"
        aria-expanded={settings}
        onClick={() => {
          setSettings(!settings)
        }}
      >
        <RiSettings3Line data-icon="inline-start" />
        Panel settings
      </Button>
      {settings && (
        <PanelSettings
          panel={panel.panel}
          onDeleted={() => {
            setSettings(false)
          }}
        />
      )}
    </>
  )
}

function AddPanel() {
  const { site, run } = useEditor()
  return (
    <Button
      variant="outline"
      className="mt-4 self-start"
      onClick={() => {
        run({
          type: "panel.add",
          panel: newPanel(`Panel ${site.panels.length + 1}`),
        })
      }}
    >
      <RiAddLine data-icon="inline-start" />
      Add another panel
    </Button>
  )
}

export function PanelEdit({
  list,
  selectedKey,
}: {
  list: boolean
  selectedKey: string
}) {
  const { index } = useSite()
  return (
    <div className="flex flex-col gap-4">
      <PanelSections panels={index.panels}>
        {(panel) =>
          list ? (
            <PanelList panel={panel} selectedKey={selectedKey} />
          ) : (
            <EditBoard panel={panel} selectedKey={selectedKey} />
          )
        }
      </PanelSections>
      {!list && <AddPanel />}
    </div>
  )
}
