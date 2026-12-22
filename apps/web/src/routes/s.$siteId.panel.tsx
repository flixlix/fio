import { RiLayoutGridLine, RiPrinterLine } from "@remixicon/react"
import { Link, createFileRoute, getRouteApi } from "@tanstack/react-router"
import type { PanelIndex, SiteIndex } from "@workspace/core"
import { buttonVariants } from "@workspace/ui/components/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { useEffect, useRef } from "react"

import { BoxPicker } from "@/components/box-picker"
import { PanelRows } from "@/components/panel-rows"
import { PanelView } from "@/components/panel-view"
import { useMediaQuery } from "@/lib/hooks"
import { MapNext } from "@/components/switch-edit/map-next"
import { validateBox } from "@/lib/box-search"
import { useSite } from "@/lib/site-context"

export const Route = createFileRoute("/s/$siteId/panel")({
  validateSearch: validateBox,
  component: PanelPage,
})

const siteRoute = getRouteApi("/s/$siteId")
const dataTab = { tab: "data" } as const

function shownPanel(index: SiteIndex, box: string, item: string) {
  return (
    index.panels.find((p) => p.switches.some((sw) => sw.key === item)) ??
    index.panels.find((p) => p.panel.id === box) ??
    index.panels[0] ??
    null
  )
}

function PrintLabels() {
  const { params, canEdit } = useSite()
  if (!canEdit) return null
  return (
    <Link
      to="/edit/$siteId"
      params={params}
      search={dataTab}
      className={buttonVariants({ variant: "outline", size: "lg" })}
    >
      <RiPrinterLine data-icon="inline-start" />
      Print labels
    </Link>
  )
}

function NoPanel() {
  const { params, canEdit } = useSite()
  return (
    <Empty className="border border-dashed">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <RiLayoutGridLine />
        </EmptyMedia>
        <EmptyTitle>No panel yet</EmptyTitle>
        <EmptyDescription>
          {canEdit
            ? "Adding one takes about 2 minutes."
            : "The owner hasn't added the electrical panel to this site."}
        </EmptyDescription>
      </EmptyHeader>
      {canEdit && (
        <Link
          to="/setup/$siteId"
          params={params}
          className={buttonVariants({ size: "lg" })}
        >
          Set up a panel
        </Link>
      )}
    </Empty>
  )
}

function PanelBody({
  shown,
  item,
}: {
  shown: PanelIndex | null
  item: string
}) {
  const { index } = useSite()
  const isDesktop = useMediaQuery("(min-width: 1024px)")
  if (!shown) return <NoPanel />
  if (isDesktop) return <FullPanels panels={index.panels} item={item} />
  return <PanelRows key={shown.panel.id} panel={shown} selectedKey={item} />
}

function PanelPage() {
  const { index } = useSite()
  const { item } = siteRoute.useSearch()
  const { box = "", at = "" } = Route.useSearch()
  const selected = (item ?? at).toUpperCase()
  const shown = shownPanel(index, box, selected)

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 pt-4 lg:px-8 lg:pt-10">
      <div className="flex items-center justify-between gap-3">
        <h1 className="min-w-0 truncate text-3xl font-semibold tracking-tight lg:text-4xl">
          {shown?.panel.name ?? "Electrical panel"}
        </h1>
        {shown && <PrintLabels />}
      </div>
      <BoxPicker current={shown?.panel.id ?? ""} />
      {shown && <MapNext panel={shown} />}
      <PanelBody shown={shown} item={selected} />
    </div>
  )
}

function FullPanels({ panels, item }: { panels: PanelIndex[]; item: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (item === "") return
    const el = ref.current?.querySelector<HTMLElement>("[aria-current=true]")
    el?.scrollIntoView({ block: "nearest", inline: "center" })
  }, [item])
  return (
    <div ref={ref} className="flex flex-col gap-4">
      {panels.map((p, i) => (
        <section key={p.panel.id} className="flex flex-col gap-4">
          {i > 0 && (
            <h2 className="pt-4 text-2xl font-semibold tracking-tight">
              {p.panel.name}
            </h2>
          )}
          <PanelView panel={p} selectedKey={item} />
        </section>
      ))}
    </div>
  )
}
