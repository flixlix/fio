import {
  RiArrowRightSLine,
  RiFlashlightFill,
  RiRouterLine,
} from "@remixicon/react"
import { createFileRoute, getRouteApi } from "@tanstack/react-router"
import { Badge } from "@workspace/ui/components/badge"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"

import { CodeBadge } from "@/components/code-badge"
import { ItemLink } from "@/components/item-link"
import { PatchView } from "@/components/patch-view"
import type { CabinetIndex } from "@/data/site-index"
import { useSite } from "@/lib/site-context"

export const Route = createFileRoute("/s/$siteId/ports")({
  component: PortsPage,
})

const siteRoute = getRouteApi("/s/$siteId")

function PortsPage() {
  const { index } = useSite()
  const { item } = siteRoute.useSearch()
  const several = index.cabinets.length > 1

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-4 px-4 pt-4 lg:px-8 lg:pt-10">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-semibold tracking-tight lg:text-4xl">
          {several
            ? "Network cabinets"
            : (index.cabinets[0]?.cabinet.name ?? "Network cabinet")}
        </h1>
        <p className="text-muted-foreground">
          Each patch port goes 1:1 to the same port on the switch. Tap one to
          see where it leads.
        </p>
      </div>

      {index.cabinets.length === 0 && (
        <Empty className="border border-dashed">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <RiRouterLine />
            </EmptyMedia>
            <EmptyTitle>No network cabinet recorded yet</EmptyTitle>
            <EmptyDescription>
              The owner hasn't added patch ports to this site.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}

      {index.cabinets.map((c) => (
        <CabinetSection
          key={c.cabinet.id}
          cabinet={c}
          selectedKey={item}
          showName={several}
        />
      ))}
    </div>
  )
}

function CabinetSection({
  cabinet,
  selectedKey,
  showName,
}: {
  cabinet: CabinetIndex
  selectedKey?: string
  showName: boolean
}) {
  const selected = selectedKey?.toUpperCase()
  const spare = cabinet.portCount - cabinet.ports.length
  return (
    <section className="flex flex-col gap-4">
      {showName && (
        <h2 className="pt-4 text-2xl font-semibold tracking-tight">
          {cabinet.cabinet.name}
        </h2>
      )}
      <PatchView cabinet={cabinet} selectedKey={selectedKey} />
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <RiFlashlightFill className="size-4" />
        Powered over the cable (PoE)
      </p>
      <div className="flex flex-col gap-2 pt-2">
        <h3 className="text-sm font-medium text-muted-foreground">
          {cabinet.ports.length} ports in use
          {spare > 0 ? `, ${spare} spare` : ""}
        </h3>
        <ul className="flex flex-col divide-y overflow-hidden rounded-3xl border">
          {cabinet.ports.map((p) => (
            <li key={p.n}>
              <ItemLink
                itemKey={p.key}
                aria-current={selected === p.key ? "true" : undefined}
                className="flex min-h-16 items-center gap-3 px-4 py-2 outline-none hover:bg-muted focus-visible:bg-muted aria-[current=true]:bg-muted"
              >
                <CodeBadge code={`P${p.n}`} tone="port" />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate font-medium">
                    {p.room || "No room"}
                    {p.jack ? ` · ${p.jack}` : ""}
                  </span>
                  <span className="truncate text-sm text-muted-foreground">
                    {p.device || "Not in use"}
                  </span>
                </span>
                {p.poe && <Badge variant="secondary">PoE</Badge>}
                <RiArrowRightSLine className="size-5 text-muted-foreground" />
              </ItemLink>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
