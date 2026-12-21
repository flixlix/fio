import { Link, createFileRoute } from "@tanstack/react-router"
import { roomSwitches, slugify } from "@workspace/core"
import type { RoomSwitch, RoomView } from "@workspace/core"
import { useMemo } from "react"

import { BackLabel } from "@/components/back-link"
import { BACK_LINK, LIST_ROW } from "@/components/list-row"
import { ListSection } from "@/components/list-section"
import { PortRow } from "@/components/port-row"
import { Chevron, ThingRow } from "@/components/switch-rows"
import { WholeRoom } from "@/components/whole-room"
import { useSite } from "@/lib/site-context"

type RoomSearch = { whole?: true }

const wholeSearch = { whole: true } as const

export const Route = createFileRoute("/s/$siteId/r/$room")({
  validateSearch: (search: Record<string, unknown>): RoomSearch =>
    search["whole"] === true ? wholeSearch : {},
  component: RoomPage,
})

function RoomLists({
  room,
  switches,
}: {
  room: RoomView
  switches: RoomSwitch[]
}) {
  const { index } = useSite()
  const params = Route.useParams()
  const ports = index.ports.filter((port) => port.roomId === room.id)
  if (switches.length === 0 && ports.length === 0) {
    return (
      <p className="text-muted-foreground">Nothing recorded in {room.name}.</p>
    )
  }
  return (
    <>
      {switches.length > 0 && (
        <ListSection title="Lights, sockets and appliances">
          {switches.flatMap(({ sw, things }) =>
            things.map((thing) => (
              <ThingRow key={thing.id} sw={sw} thing={thing} />
            ))
          )}
          {switches.length > 1 && (
            <li>
              <Link
                to="/s/$siteId/r/$room"
                params={params}
                search={wholeSearch}
                className={LIST_ROW}
              >
                <span className="flex-1 font-medium">The whole room</span>
                <Chevron />
              </Link>
            </li>
          )}
        </ListSection>
      )}
      {ports.length > 0 && (
        <ListSection title="Network">
          {ports.map((port) => (
            <PortRow key={port.key} port={port} />
          ))}
        </ListSection>
      )}
    </>
  )
}

function BackTo({ whole, room }: { whole: boolean; room: string }) {
  const { params: siteParams } = useSite()
  const params = Route.useParams()
  return whole ? (
    <Link to="/s/$siteId/r/$room" params={params} className={BACK_LINK}>
      <BackLabel>{room}</BackLabel>
    </Link>
  ) : (
    <Link to="/s/$siteId" params={siteParams} className={BACK_LINK}>
      <BackLabel>Find</BackLabel>
    </Link>
  )
}

function RoomBody({ room, whole }: { room: RoomView; whole: boolean }) {
  const { index } = useSite()
  const switches = useMemo(() => roomSwitches(index, room.id), [index, room.id])
  return whole && switches.length > 1 ? (
    <WholeRoom switches={switches} />
  ) : (
    <RoomLists room={room} switches={switches} />
  )
}

function RoomPage() {
  const { index } = useSite()
  const params = Route.useParams()
  const whole = Route.useSearch().whole === true
  const room = index.roomBySlug.get(slugify(params.room))
  const name = room?.name ?? "This room no longer exists"
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 pt-2 lg:px-8 lg:pt-8">
      <div className="flex flex-col">
        <BackTo whole={whole} room={name} />
        <h1 className="text-3xl leading-tight font-semibold tracking-tight lg:text-4xl">
          {name}
        </h1>
      </div>
      {room && <RoomBody room={room} whole={whole} />}
    </div>
  )
}
