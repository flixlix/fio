import { createFileRoute, useNavigate } from "@tanstack/react-router"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@workspace/ui/components/toggle-group"
import { cn } from "@workspace/ui/lib/utils"
import { useEffect } from "react"

import { CodeBadge } from "@/components/code-badge"
import { ItemLink } from "@/components/item-link"
import { KindIcon } from "@/components/kind-icon"
import { entriesForRoom, slugify } from "@/data/site-index"
import type { Entry } from "@/data/site-index"
import { useSite } from "@/lib/site-context"

const SHOW = ["all", "power", "network"] as const
type Show = (typeof SHOW)[number]
type RoomsSearch = { room?: string; show?: Show }

function isShow(value: unknown): value is Show {
  return SHOW.some((s) => s === value)
}

export const Route = createFileRoute("/s/$siteId/rooms")({
  validateSearch: (s: Record<string, unknown>): RoomsSearch => ({
    room: typeof s.room === "string" && s.room ? s.room : undefined,
    show: isShow(s.show) && s.show !== "all" ? s.show : undefined,
  }),
  component: RoomsPage,
})

const KIND_ORDER = { light: 0, socket: 1, appliance: 2, data: 3 }

function RoomsPage() {
  const { index } = useSite()
  const { room, show = "all" } = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })

  useEffect(() => {
    if (!room) return
    document.getElementById(`room-${room}`)?.scrollIntoView({ block: "start" })
  }, [room])

  const keep = (e: Entry) =>
    show === "all" ||
    (show === "network" ? e.kind === "data" : e.kind !== "data")

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-4 px-4 pt-4 lg:px-8 lg:pt-10">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-semibold tracking-tight lg:text-4xl">
          Room by room
        </h1>
        <p className="text-muted-foreground">
          Every light, socket and network jack, and the breaker or port behind
          it.
        </p>
      </div>

      <div className="sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-10 -mx-4 flex flex-col gap-2 bg-background px-4 py-2 lg:top-16 lg:mx-0 lg:flex-row lg:items-center lg:px-0">
        <ToggleGroup
          aria-label="Show"
          variant="outline"
          spacing={0}
          value={[show]}
          deselectable={false}
          onValueChange={(value) => {
            const next = value[0]
            void navigate({
              search: (prev) => ({
                ...prev,
                show: isShow(next) && next !== "all" ? next : undefined,
              }),
              replace: true,
              resetScroll: false,
            })
          }}
          className="w-full lg:w-auto"
        >
          <ToggleGroupItem value="all" className="h-11 flex-1 px-4">
            All
          </ToggleGroupItem>
          <ToggleGroupItem value="power" className="h-11 flex-1 px-4">
            Power
          </ToggleGroupItem>
          <ToggleGroupItem value="network" className="h-11 flex-1 px-4">
            Network
          </ToggleGroupItem>
        </ToggleGroup>
        <nav
          aria-label="Floors"
          className="-mx-4 flex [scrollbar-width:none] gap-2 overflow-x-auto px-4 lg:mx-0 lg:px-0"
        >
          {index.floors.map((f) => (
            <Button
              key={f.name}
              variant="outline"
              size="lg"
              className="h-11 shrink-0 rounded-full px-4"
              render={<a href={`#floor-${slugify(f.name)}`} />}
            >
              {f.name}
            </Button>
          ))}
        </nav>
      </div>

      {index.floors.map((floor) => {
        const rooms = floor.rooms
          .map((r) => ({
            room: r,
            entries: entriesForRoom(index, r).filter(keep),
          }))
          .filter((r) => r.entries.length)
        if (!rooms.length) return null
        return (
          <section
            key={floor.name}
            id={`floor-${slugify(floor.name)}`}
            className="flex scroll-mt-40 flex-col gap-3 pt-4"
          >
            <h2 className="text-2xl font-semibold tracking-tight">
              {floor.name}
            </h2>
            <div className="grid gap-3 md:grid-cols-2">
              {rooms.map(({ room: name, entries }) => {
                const slug = slugify(name)
                return (
                  <Card
                    key={name}
                    id={`room-${slug}`}
                    size="sm"
                    className={cn(
                      "scroll-mt-40",
                      room === slug && "ring-3 ring-primary/50"
                    )}
                  >
                    <CardHeader>
                      <CardTitle>{name || "No room"}</CardTitle>
                    </CardHeader>
                    <CardContent className="px-2">
                      <ul className="flex flex-col">
                        {[...entries]
                          .sort(
                            (a, b) => KIND_ORDER[a.kind] - KIND_ORDER[b.kind]
                          )
                          .map((e) => (
                            <EntryRow
                              key={`${e.kind}-${e.name}-${e.port?.n ?? e.module?.code}`}
                              entry={e}
                            />
                          ))}
                      </ul>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          </section>
        )
      })}
    </div>
  )
}

function EntryRow({ entry }: { entry: Entry }) {
  const key = entry.module ? entry.module.key : (entry.port?.key ?? "")
  const code = entry.module ? entry.module.code : `P${entry.port?.n ?? 0}`
  return (
    <li>
      <ItemLink
        itemKey={key}
        className="flex min-h-11 items-center gap-3 rounded-xl px-2 py-1 text-sm outline-none hover:bg-muted focus-visible:bg-muted"
      >
        <KindIcon
          kind={entry.kind}
          className="size-4.5 shrink-0 text-muted-foreground"
        />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate">{entry.name}</span>
          {entry.port?.device && (
            <span className="truncate text-xs text-muted-foreground">
              {entry.port.device}
              {entry.port.poe ? " · PoE" : ""}
            </span>
          )}
        </span>
        <CodeBadge
          code={code}
          tone={entry.module ? "breaker" : "port"}
          size="sm"
        />
      </ItemLink>
    </li>
  )
}
