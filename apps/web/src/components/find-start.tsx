import { RiFlashlightLine } from "@remixicon/react"
import { Link } from "@tanstack/react-router"
import { roomSwitches } from "@workspace/core"
import type { RoomView, SiteIndex } from "@workspace/core"
import { buttonVariants } from "@workspace/ui/components/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { cn } from "@workspace/ui/lib/utils"
import { useMemo } from "react"

import { LIST_ROW } from "@/components/list-row"
import { ListSection } from "@/components/list-section"
import { Chevron, ThingRow } from "@/components/switch-rows"
import { StartMapping } from "@/components/switch-edit/start-mapping"
import { useSite } from "@/lib/site-context"

function RoomLink({ room }: { room: RoomView }) {
  const { siteId } = useSite()
  const params = useMemo(
    () => ({ siteId, room: room.slug }),
    [siteId, room.slug]
  )
  return (
    <li>
      <Link to="/s/$siteId/r/$room" params={params} className={LIST_ROW}>
        <span className="min-w-0 flex-1 truncate">{room.name}</span>
        <Chevron />
      </Link>
    </li>
  )
}

function NothingMapped() {
  const { index, params, canEdit } = useSite()
  const hasPanel = index.panels.length > 0
  return (
    <Empty className="border border-dashed">
      <EmptyHeader>
        <EmptyTitle>Nothing mapped yet</EmptyTitle>
        <EmptyDescription>
          Switch one switch off and note what goes dark. Then you can find it
          here.
        </EmptyDescription>
      </EmptyHeader>
      {canEdit && (
        <EmptyContent>
          {hasPanel ? (
            <StartMapping />
          ) : (
            <Link
              to="/setup/$siteId"
              params={params}
              className={buttonVariants({ size: "lg" })}
            >
              Set up a panel
            </Link>
          )}
        </EmptyContent>
      )}
    </Empty>
  )
}

function PowerOutLink() {
  const { params } = useSite()
  return (
    <Link
      to="/s/$siteId/out"
      params={params}
      className={cn(LIST_ROW, "rounded-3xl border bg-card")}
    >
      <RiFlashlightLine
        aria-hidden
        className="size-5 shrink-0 text-muted-foreground"
      />
      <span className="flex-1">The power is out</span>
      <Chevron />
    </Link>
  )
}

function floorsInUse(index: SiteIndex) {
  const used = new Set(index.entries.map((entry) => entry.roomId))
  return index.floors
    .filter((floor) => floor.id !== "")
    .map(({ id, name, rooms }) => ({
      id,
      name,
      rooms: rooms.filter((room) => used.has(room.id)),
    }))
    .filter((floor) => floor.rooms.length > 0)
}

export function FindStart() {
  const { index } = useSite()
  const floors = useMemo(() => floorsInUse(index), [index])
  const loose = useMemo(() => roomSwitches(index, ""), [index])
  if (index.entries.length === 0) return <NothingMapped />
  return (
    <div className="flex flex-col gap-6">
      {index.panels.length > 0 && <PowerOutLink />}
      <div className="grid items-start gap-6 lg:grid-cols-[repeat(auto-fit,minmax(14rem,1fr))]">
        {floors.map((floor) => (
          <ListSection
            key={floor.id}
            title={index.site.floors.length > 1 ? floor.name : "Rooms"}
          >
            {floor.rooms.map((room) => (
              <RoomLink key={room.id} room={room} />
            ))}
          </ListSection>
        ))}
        {loose.length > 0 && (
          <ListSection title="Not in a room">
            {loose.flatMap(({ sw, things }) =>
              things.map((thing) => (
                <ThingRow key={thing.id} sw={sw} thing={thing} />
              ))
            )}
          </ListSection>
        )}
      </div>
    </div>
  )
}
