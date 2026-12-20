import { createFileRoute, useNavigate } from "@tanstack/react-router"
import { buttonVariants } from "@workspace/ui/components/button"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@workspace/ui/components/toggle-group"
import { cn } from "@workspace/ui/lib/utils"
import { useEffect, useMemo } from "react"

import { RoomCard } from "@/components/room-card"
import type { FloorView, IndexEntry, SiteIndex } from "@/data/site-index"
import { entriesForRoom } from "@/data/site-search"
import { background } from "@/lib/background"
import { useSite } from "@/lib/site-context"

const SHOW = ["all", "power", "network"] as const
type Show = (typeof SHOW)[number]
type RoomsSearch = { room?: string; show?: Show }

function isShow(value: unknown): value is Show {
  return SHOW.some((s) => s === value)
}

export const Route = createFileRoute("/s/$siteId/rooms")({
  validateSearch: (search: Record<string, unknown>): RoomsSearch => {
    const { room, show } = search
    return {
      ...(typeof room === "string" && room !== "" ? { room } : {}),
      ...(isShow(show) && show !== "all" ? { show } : {}),
    }
  },
  component: RoomsPage,
})

const KIND_ORDER = { light: 0, socket: 1, appliance: 2, data: 3 }

const FLOOR_LINK = cn(
  buttonVariants({ variant: "outline", size: "lg" }),
  "h-11 shrink-0 rounded-full px-4"
)

function keeps(show: Show, entry: IndexEntry) {
  if (show === "all") return true
  return show === "network" ? entry.kind === "data" : entry.kind !== "data"
}

function floorRooms(index: SiteIndex, floor: FloorView, show: Show) {
  return floor.rooms
    .map((room) => ({
      room,
      entries: entriesForRoom(index, room.id)
        .filter((e) => keeps(show, e))
        .toSorted((a, b) => KIND_ORDER[a.kind] - KIND_ORDER[b.kind]),
    }))
    .filter((r) => r.entries.length > 0)
}

function ShowToggle({ show }: { show: Show }) {
  const navigate = useNavigate({ from: Route.fullPath })
  const value = useMemo(() => [show], [show])
  return (
    <ToggleGroup
      aria-label="Show"
      variant="outline"
      spacing={0}
      value={value}
      deselectable={false}
      onValueChange={([next]) => {
        background(
          navigate({
            search: ({ show: _previous, ...rest }) =>
              isShow(next) && next !== "all" ? { ...rest, show: next } : rest,
            replace: true,
            resetScroll: false,
          })
        )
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
  )
}

function FloorSection({
  floor,
  show,
  highlighted,
}: {
  floor: FloorView
  show: Show
  highlighted: string
}) {
  const { index } = useSite()
  const rooms = floorRooms(index, floor, show)
  if (rooms.length === 0) return null
  return (
    <section
      id={`floor-${floor.id}`}
      className="flex scroll-mt-40 flex-col gap-3 pt-4"
    >
      <h2 className="text-2xl font-semibold tracking-tight">{floor.name}</h2>
      <div className="grid gap-3 md:grid-cols-2">
        {rooms.map(({ room, entries }) => (
          <RoomCard
            key={room.id}
            room={room}
            entries={entries}
            highlighted={room.slug === highlighted}
          />
        ))}
      </div>
    </section>
  )
}

function RoomsPage() {
  const { index } = useSite()
  const search = Route.useSearch()
  const room = search.room ?? ""
  const show = search.show ?? "all"

  useEffect(() => {
    if (room === "") return
    document
      .querySelector(`#room-${CSS.escape(room)}`)
      ?.scrollIntoView({ block: "start" })
  }, [room])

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
        <ShowToggle show={show} />
        <nav
          aria-label="Floors"
          className="-mx-4 flex [scrollbar-width:none] gap-2 overflow-x-auto px-4 lg:mx-0 lg:px-0"
        >
          {index.floors.map((f) => (
            <a key={f.id} href={`#floor-${f.id}`} className={FLOOR_LINK}>
              {f.name}
            </a>
          ))}
        </nav>
      </div>
      {index.floors.map((floor) => (
        <FloorSection
          key={floor.id}
          floor={floor}
          show={show}
          highlighted={room}
        />
      ))}
    </div>
  )
}
