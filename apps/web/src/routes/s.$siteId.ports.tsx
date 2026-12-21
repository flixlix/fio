import { RiRouterLine } from "@remixicon/react"
import { Link, createFileRoute, getRouteApi } from "@tanstack/react-router"
import type { CabinetIndex, SiteIndex } from "@workspace/core"
import { buttonVariants } from "@workspace/ui/components/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"

import { BoxPicker } from "@/components/box-picker"
import { ListSection } from "@/components/list-section"
import { PatchView } from "@/components/patch-view"
import { PortRow } from "@/components/port-row"
import { validateBox } from "@/lib/box-search"
import { useMediaQuery } from "@/lib/hooks"
import { useSite } from "@/lib/site-context"

export const Route = createFileRoute("/s/$siteId/ports")({
  validateSearch: validateBox,
  component: PortsPage,
})

const networkTab = { tab: "network" } as const
const siteRoute = getRouteApi("/s/$siteId")

function shownCabinet(index: SiteIndex, box: string, item: string) {
  return (
    index.cabinets.find((c) => c.ports.some((p) => p.key === item)) ??
    index.cabinets.find((c) => c.cabinet.id === box) ??
    index.cabinets[0]
  )
}

function NoCabinet() {
  const { params, canEdit } = useSite()
  return (
    <Empty className="border border-dashed">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <RiRouterLine />
        </EmptyMedia>
        <EmptyTitle>No network cabinet yet</EmptyTitle>
        <EmptyDescription>
          {canEdit
            ? "Add one to note where each network cable goes."
            : "The owner hasn't added network ports to this site."}
        </EmptyDescription>
      </EmptyHeader>
      {canEdit && (
        <Link
          to="/edit/$siteId"
          params={params}
          search={networkTab}
          className={buttonVariants({ size: "lg" })}
        >
          Add a cabinet
        </Link>
      )}
    </Empty>
  )
}

function Cabinets({ shown, item }: { shown: CabinetIndex; item: string }) {
  const { index } = useSite()
  const isDesktop = useMediaQuery("(min-width: 1024px)")
  if (!isDesktop) return <CabinetSection cabinet={shown} selectedKey={item} />
  return index.cabinets.map((cabinet, i) => (
    <CabinetSection
      key={cabinet.cabinet.id}
      cabinet={cabinet}
      selectedKey={item}
      showName={i > 0}
    />
  ))
}

function PortsPage() {
  const { index } = useSite()
  const { item = "" } = siteRoute.useSearch()
  const { box = "" } = Route.useSearch()
  const selected = item.toUpperCase()
  const shown = shownCabinet(index, box, selected)

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-4 px-4 pt-4 lg:px-8 lg:pt-10">
      <h1 className="text-3xl font-semibold tracking-tight lg:text-4xl">
        {shown?.cabinet.name ?? "Network cabinet"}
      </h1>
      <BoxPicker current={shown?.cabinet.id ?? ""} />
      {shown ? <Cabinets shown={shown} item={selected} /> : <NoCabinet />}
    </div>
  )
}

function CabinetSection({
  cabinet,
  selectedKey,
  showName = false,
}: {
  cabinet: CabinetIndex
  selectedKey: string
  showName?: boolean
}) {
  const spare = cabinet.portCount - cabinet.ports.length
  const used = `${cabinet.ports.length} in use`
  return (
    <section className="flex flex-col gap-4">
      {showName && (
        <h2 className="pt-4 text-2xl font-semibold tracking-tight">
          {cabinet.cabinet.name}
        </h2>
      )}
      <PatchView cabinet={cabinet} selectedKey={selectedKey} />
      {cabinet.ports.length > 0 && (
        <ListSection title={spare > 0 ? `${used}, ${spare} spare` : used}>
          {cabinet.ports.map((port) => (
            <PortRow
              key={port.key}
              port={port}
              current={port.key === selectedKey}
            />
          ))}
        </ListSection>
      )}
    </section>
  )
}
