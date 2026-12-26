import type { PanelIndex } from "@workspace/core"
import { useEffect, useRef } from "react"
import type { ReactNode } from "react"

import { OwnBoard } from "@/components/panel-page/own-board"
import { PanelList } from "@/components/panel-page/panel-list"
import { PanelView } from "@/components/panel-view"
import { useSite } from "@/lib/site-context"

export function PanelSections({
  panels,
  children,
}: {
  panels: readonly PanelIndex[]
  children: (panel: PanelIndex) => ReactNode
}) {
  return panels.map((panel, i) => (
    <section key={panel.panel.id} className="flex flex-col gap-4">
      {i > 0 && (
        <h2 className="pt-4 text-2xl font-semibold tracking-tight">
          {panel.panel.name}
        </h2>
      )}
      {children(panel)}
    </section>
  ))
}

export function PanelLook({
  list,
  selectedKey,
}: {
  list: boolean
  selectedKey: string
}) {
  const { index, canEdit } = useSite()
  const Drawing = canEdit ? OwnBoard : PanelView
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (selectedKey === "") return
    const el = ref.current?.querySelector<HTMLElement>(
      "[aria-current=true], [data-selected=true]"
    )
    el?.scrollIntoView({ block: "nearest", inline: "center" })
  }, [selectedKey])
  return (
    <div ref={ref} className="flex flex-col gap-4">
      <PanelSections panels={index.panels}>
        {(panel) =>
          list ? (
            <PanelList panel={panel} selectedKey={selectedKey} />
          ) : (
            <Drawing panel={panel} selectedKey={selectedKey} />
          )
        }
      </PanelSections>
    </div>
  )
}
