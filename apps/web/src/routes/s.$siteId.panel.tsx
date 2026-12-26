import { createFileRoute, getRouteApi } from "@tanstack/react-router"
import type { PanelIndex, SiteIndex } from "@workspace/core"

import { BoxPicker } from "@/components/box-picker"
import { NoPanel } from "@/components/panel-page/no-panel"
import { PanelEdit } from "@/components/panel-page/panel-edit"
import { PanelLook } from "@/components/panel-page/panel-look"
import { PanelToolbar } from "@/components/panel-page/panel-toolbar"
import { PanelRows } from "@/components/panel-rows"
import { MapNext } from "@/components/switch-edit/map-next"
import { useMediaQuery } from "@/lib/hooks"
import { usePanelMode, validatePanel } from "@/lib/panel-page"
import { useSite } from "@/lib/site-context"

export const Route = createFileRoute("/s/$siteId/panel")({
  validateSearch: validatePanel,
  component: PanelPage,
})

const siteRoute = getRouteApi("/s/$siteId")

function shownPanel(index: SiteIndex, box: string, item: string) {
  return (
    index.panels.find((p) => p.switches.some((sw) => sw.key === item)) ??
    index.panels.find((p) => p.panel.id === box) ??
    index.panels[0] ??
    null
  )
}

function PanelBody({ shown, item }: { shown: PanelIndex; item: string }) {
  const { list, editing } = usePanelMode()
  const isDesktop = useMediaQuery("(min-width: 1024px)")
  if (editing) return <PanelEdit list={list} selectedKey={item} />
  return (
    <>
      <BoxPicker current={shown.panel.id} />
      <MapNext panel={shown} />
      {isDesktop ? (
        <PanelLook list={list} selectedKey={item} />
      ) : (
        <PanelRows key={shown.panel.id} panel={shown} selectedKey={item} />
      )}
    </>
  )
}

function usePanelTitle(shown: PanelIndex | null) {
  const { index } = useSite()
  const { editing } = usePanelMode()
  const stacked = useMediaQuery("(min-width: 1024px)") || editing
  const titled = stacked ? index.panels[0] : shown
  return titled?.panel.name ?? "Electrical panel"
}

function PanelPage() {
  const { index } = useSite()
  const { item } = siteRoute.useSearch()
  const { box = "", at = "" } = Route.useSearch()
  const selected = (item ?? at).toUpperCase()
  const shown = shownPanel(index, box, selected)
  const title = usePanelTitle(shown)
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 pt-4 lg:px-8 lg:pt-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="min-w-0 truncate text-3xl font-semibold tracking-tight lg:text-4xl">
          {title}
        </h1>
        {shown && <PanelToolbar />}
      </div>
      {shown ? <PanelBody shown={shown} item={selected} /> : <NoPanel />}
    </div>
  )
}
