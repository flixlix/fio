import type {
  PanelIndex,
  PanelSwitch,
  RoomThings,
  ThingView,
} from "@workspace/core"
import {
  NO_ROOM,
  SPARE_LABEL,
  TRIED_LABEL,
  thingsByRoom,
} from "@workspace/core"
import { Button } from "@workspace/ui/components/button"
import { useState } from "react"
import type { ReactNode } from "react"

import {
  NextSwitch,
  SwitchEditor,
} from "@/components/switch-edit/switch-editor"
import { useSite } from "@/lib/site-context"
import { sharedRoom } from "@/lib/things"

function Feeds({
  title,
  action,
  onAction,
  children,
}: {
  title: string
  action: string
  onAction: () => void
  children: ReactNode
}) {
  return (
    <section className="flex flex-col gap-2">
      <div className="flex min-h-9 items-center justify-between gap-3">
        <h3 className="text-lg font-semibold">{title}</h3>
        {action !== "" && (
          <Button
            variant="ghost"
            size="lg"
            className="-mr-3 text-primary"
            onClick={onAction}
          >
            {action}
          </Button>
        )}
      </div>
      {children}
    </section>
  )
}

function emptyText(sw: PanelSwitch) {
  if (sw.things.length > 0) return "Nothing else recorded."
  if (sw.label === TRIED_LABEL) return "Tried it. Nothing seemed to go off."
  return sw.label === SPARE_LABEL ? "Nothing." : "Nothing recorded yet."
}

function RoomGroup({ group, titled }: { group: RoomThings; titled: boolean }) {
  const room = group.room === "" ? NO_ROOM.name : group.room
  return (
    <li className="flex flex-col gap-1">
      {titled && <h4 className="text-sm text-muted-foreground">{room}</h4>}
      <ul aria-label={room} className="flex flex-col gap-1">
        {group.things.map(({ thing, name }) => (
          <li key={thing.id}>{name}</li>
        ))}
      </ul>
    </li>
  )
}

function FeedsList({ sw, picked }: { sw: PanelSwitch; picked: ThingView[] }) {
  const room = sharedRoom(picked)
  const others = sw.things.filter((thing) => !picked.includes(thing))
  if (others.length === 0) {
    return <p className="text-muted-foreground">{emptyText(sw)}</p>
  }
  const groups = thingsByRoom(others)
  return (
    <ul className="flex flex-col gap-4">
      {groups.map((group) => (
        <RoomGroup
          key={group.roomId ?? ""}
          group={group}
          titled={groups.length > 1 || group.room !== room}
        />
      ))}
    </ul>
  )
}

function GoOn({
  panel,
  sw,
  remind,
}: {
  panel: PanelIndex
  sw: PanelSwitch
  remind: boolean
}) {
  return (
    <>
      {remind && <p className="font-medium">Switch {sw.code} back on.</p>}
      <NextSwitch panel={panel} sw={sw} />
    </>
  )
}

export function SwitchFeeds({
  sw,
  panel,
  picked,
  children,
}: {
  sw: PanelSwitch
  panel: PanelIndex
  picked: ThingView[]
  children: ReactNode
}) {
  const { canEdit } = useSite()
  const unmapped = sw.things.length === 0 && sw.label === ""
  const [fresh, setFresh] = useState(canEdit && unmapped)
  const [mapping, setMapping] = useState(fresh)
  const [editing, setEditing] = useState(mapping)
  const finish = () => {
    setEditing(false)
  }
  const start = () => {
    setFresh(false)
    setMapping(true)
    setEditing(true)
  }
  const title = picked.length === 0 ? "Turns off" : "Also turns off"
  return (
    <>
      {editing ? (
        <Feeds
          title="What goes dark?"
          action={unmapped ? "" : "Done"}
          onAction={finish}
        >
          <SwitchEditor panel={panel} sw={sw} onSpare={finish} />
        </Feeds>
      ) : (
        <Feeds title={title} action={canEdit ? "Edit" : ""} onAction={start}>
          <FeedsList sw={sw} picked={picked} />
        </Feeds>
      )}
      {editing ? null : children}
      {mapping && <GoOn panel={panel} sw={sw} remind={fresh && !unmapped} />}
    </>
  )
}
