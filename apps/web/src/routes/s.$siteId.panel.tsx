import { RiArrowRightSLine, RiLayoutGridLine } from "@remixicon/react"
import { createFileRoute, getRouteApi } from "@tanstack/react-router"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { useEffect, useRef } from "react"

import { CodeBadge } from "@/components/code-badge"
import { ItemLink } from "@/components/item-link"
import { PanelView } from "@/components/panel-view"
import { locationOf } from "@/data/site-index"
import type { PanelIndex } from "@/data/site-index"
import { useSite } from "@/lib/site-context"

export const Route = createFileRoute("/s/$siteId/panel")({
  component: PanelPage,
})

const siteRoute = getRouteApi("/s/$siteId")

function PanelPage() {
  const { index } = useSite()
  const { item } = siteRoute.useSearch()
  const ref = useRef<HTMLDivElement>(null)
  const several = index.panels.length > 1

  useEffect(() => {
    if (!item) return
    const el = ref.current?.querySelector<HTMLElement>("[aria-current=true]")
    el?.scrollIntoView({ block: "nearest", inline: "center" })
  }, [item])

  return (
    <div
      ref={ref}
      className="mx-auto flex max-w-4xl flex-col gap-4 px-4 pt-4 lg:px-8 lg:pt-10"
    >
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-semibold tracking-tight lg:text-4xl">
          {several
            ? "Electrical panels"
            : (index.panels[0]?.panel.name ?? "Electrical panel")}
        </h1>
        <p className="text-muted-foreground">
          Tap a breaker to see what it feeds.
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
              The owner hasn't added the electrical panel to this site.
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
      {index.panels.length > 0 && <Legend />}
    </div>
  )
}

function PanelSection({
  panel,
  selectedKey,
  showName,
}: {
  panel: PanelIndex
  selectedKey?: string
  showName: boolean
}) {
  const selected = selectedKey?.toUpperCase()
  return (
    <section className="flex flex-col gap-4">
      {showName && (
        <h2 className="pt-4 text-2xl font-semibold tracking-tight">
          {panel.panel.name}
        </h2>
      )}
      <PanelView panel={panel} selectedKey={selectedKey} />
      <div className="flex flex-col gap-2 pt-2">
        <h3 className="text-sm font-medium text-muted-foreground">
          Everything on {showName ? panel.panel.name : "the panel"}
        </h3>
        <ul className="flex flex-col divide-y overflow-hidden rounded-3xl border">
          {panel.modules.map((m) => (
            <li key={m.id}>
              <ItemLink
                itemKey={m.key}
                aria-current={selected === m.key ? "true" : undefined}
                className="flex min-h-16 items-center gap-3 px-4 py-2 outline-none hover:bg-muted focus-visible:bg-muted aria-[current=true]:bg-muted"
              >
                <CodeBadge code={m.code} tone={m.type} />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate font-medium">
                    {m.label || m.code}
                  </span>
                  <span className="truncate text-sm text-muted-foreground">
                    {[m.rating, locationOf(m), m.upstream?.code]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </span>
                {m.type === "breaker" && (
                  <span className="text-sm text-muted-foreground tabular-nums">
                    {m.points.length}
                  </span>
                )}
                <RiArrowRightSLine className="size-5 text-muted-foreground" />
              </ItemLink>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function Legend() {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
      <li className="flex items-center gap-2">
        <span className="h-4 w-2.5 rounded-sm bg-destructive" />
        Main switch
      </li>
      <li className="flex items-center gap-2">
        <span className="h-4 w-2.5 rounded-sm bg-primary" />
        RCD
      </li>
      <li className="flex items-center gap-2">
        <span className="h-4 w-2.5 rounded-sm bg-foreground/80" />
        Breaker
      </li>
      <li className="flex items-center gap-2">
        <span className="size-4 rounded-sm border border-dashed border-primary" />
        Upstream or downstream of the selection
      </li>
    </ul>
  )
}
