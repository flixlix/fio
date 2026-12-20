import { RiLayoutGridLine } from "@remixicon/react"
import { createFileRoute, getRouteApi } from "@tanstack/react-router"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { useEffect, useRef } from "react"

import { PanelView } from "@/components/panel-view"
import type { PanelIndex } from "@workspace/core"
import { useSite } from "@/lib/site-context"

export const Route = createFileRoute("/s/$siteId/panel")({
  component: PanelPage,
})

const siteRoute = getRouteApi("/s/$siteId")

function PanelPage() {
  const { index } = useSite()
  const item = siteRoute.useSearch().item ?? ""
  const ref = useRef<HTMLDivElement>(null)
  const several = index.panels.length > 1

  useEffect(() => {
    if (item === "") return
    const el = ref.current?.querySelector<HTMLElement>("[aria-current=true]")
    el?.scrollIntoView({ block: "nearest", inline: "center" })
  }, [item])

  return (
    <div
      ref={ref}
      className="mx-auto flex max-w-5xl flex-col gap-4 px-4 pt-4 lg:px-8 lg:pt-10"
    >
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-semibold tracking-tight lg:text-4xl">
          {several
            ? "Electrical panels"
            : (index.panels[0]?.panel.name ?? "Electrical panel")}
        </h1>
        <p className="text-muted-foreground">
          Pick a switch to see what it powers.
        </p>
      </div>

      {index.panels.length === 0 && (
        <Empty className="border border-dashed">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <RiLayoutGridLine />
            </EmptyMedia>
            <EmptyTitle>No panel recorded yet</EmptyTitle>
            <EmptyDescription>
              The owner hasn&apos;t added the electrical panel to this site.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}

      {index.panels.map((p) => (
        <PanelSection
          key={p.panel.id}
          panel={p}
          selectedKey={item}
          showName={several}
        />
      ))}
    </div>
  )
}

function PanelSection({
  panel,
  selectedKey,
  showName,
}: {
  panel: PanelIndex
  selectedKey: string
  showName: boolean
}) {
  return (
    <section className="flex flex-col gap-4">
      {showName && (
        <h2 className="pt-4 text-2xl font-semibold tracking-tight">
          {panel.panel.name}
        </h2>
      )}
      <PanelView panel={panel} selectedKey={selectedKey} />
    </section>
  )
}
