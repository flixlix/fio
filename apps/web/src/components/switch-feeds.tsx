import type { PanelIndex, PanelSwitch, ThingView } from "@workspace/core"
import { SPARE_LABEL, TRIED_LABEL } from "@workspace/core"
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

function FeedsList({ sw, picked }: { sw: PanelSwitch; picked: ThingView[] }) {
  const room = sharedRoom(picked)
  const others = sw.things.filter((thing) => !picked.includes(thing))
  if (others.length === 0) {
    return <p className="text-muted-foreground">{emptyText(sw)}</p>
  }
  return (
    <ul className="flex flex-col gap-2">
      {others.map((thing) => (
        <li key={thing.id} className="flex justify-between gap-4">
          <span className="min-w-0">{thing.name}</span>
          {thing.room !== room && (
            <span className="shrink-0 text-muted-foreground">{thing.room}</span>
          )}
        </li>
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
