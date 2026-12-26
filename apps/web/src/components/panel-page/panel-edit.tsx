import { RiAddLine, RiSettings3Line } from "@remixicon/react"
import { newPanel } from "@workspace/core"
import type { PanelIndex } from "@workspace/core"
import { Button } from "@workspace/ui/components/button"
import { useState } from "react"

import { PanelSettings } from "@/components/editor/panel-editor-settings"
import { OwnBoard } from "@/components/panel-page/own-board"
import { PanelList } from "@/components/panel-page/panel-list"
import { PanelSections } from "@/components/panel-page/panel-look"
import { useEditor } from "@/lib/editor"
import { useSite } from "@/lib/site-context"

function Settings({ panel }: { panel: PanelIndex }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button
        variant="ghost"
        className="self-start"
        aria-expanded={open}
        onClick={() => {
          setOpen(!open)
        }}
      >
        <RiSettings3Line data-icon="inline-start" />
        Panel settings
      </Button>
      {open && (
        <PanelSettings
          panel={panel.panel}
          onDeleted={() => {
            setOpen(false)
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
            <>
              <OwnBoard panel={panel} selectedKey={selectedKey} />
              <Settings panel={panel} />
            </>
          )
        }
      </PanelSections>
      {!list && <AddPanel />}
    </div>
  )
}
