import { Link, createFileRoute } from "@tanstack/react-router"
import {
  codesInWords,
  indexPanelOf,
  positionSentence,
  roomSwitches,
  slugify,
  thingsByRoom,
} from "@workspace/core"
import type { RoomSwitch, RoomView } from "@workspace/core"
import { useMemo } from "react"

import { BackLabel } from "@/components/back-link"
import { BACK_LINK } from "@/components/list-row"
import { ListSection } from "@/components/list-section"
import { SafetyNote } from "@/components/safety-note"
import { ThingRow } from "@/components/switch-rows"
import { useSite } from "@/lib/site-context"

export const Route = createFileRoute("/s/$siteId/r/$room")({
  component: RoomPage,
})

function SwitchSection({ entry: { sw, things } }: { entry: RoomSwitch }) {
  const { index } = useSite()
  const panel = indexPanelOf(index, sw)
  const place = panel
    ? positionSentence(panel, sw, index.panels.length).slice(0, -1)
    : ""
  return (
    <ListSection sw={sw} title={place}>
      {thingsByRoom(things).flatMap((group) =>
        group.things.map(({ thing, name }) => (
          <ThingRow key={thing.id} sw={sw} thing={thing} shortName={name} />
        ))
      )}
    </ListSection>
  )
}

function RoomBody({ room }: { room: RoomView }) {
  const { index } = useSite()
  const switches = useMemo(() => roomSwitches(index, room.id), [index, room.id])
  if (switches.length === 0) {
    return (
      <p className="text-muted-foreground">Nothing recorded in {room.name}.</p>
    )
  }
  return (
    <>
      <p className="text-lg">
        To turn off the whole room, switch off{" "}
        {codesInWords(switches.map(({ sw }) => sw))}.
      </p>
      {switches.map((entry) => (
        <SwitchSection key={entry.sw.id} entry={entry} />
      ))}
      <SafetyNote />
    </>
  )
}

function RoomPage() {
  const { index, params: siteParams } = useSite()
  const params = Route.useParams()
  const room = index.roomBySlug.get(slugify(params.room))
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 pt-2 lg:px-8 lg:pt-8">
      <div className="flex flex-col">
        <Link to="/s/$siteId" params={siteParams} className={BACK_LINK}>
          <BackLabel>Find</BackLabel>
        </Link>
        <h1 className="text-3xl leading-tight font-semibold tracking-tight lg:text-4xl">
          {room?.name ?? "This room no longer exists"}
        </h1>
      </div>
      {room && <RoomBody room={room} />}
    </div>
  )
}
