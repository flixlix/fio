import * as React from "react"
import { guessThingKind, newThing } from "@workspace/core"
import type { Panel, Switch, ThingKind } from "@workspace/core"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { cn } from "@workspace/ui/lib/utils"
import { RiAddLine } from "@remixicon/react"

import { useEditor } from "@/lib/editor"
import { KindToggle } from "./breaker-editor-thing"
import { splitList } from "./fields-text"
import { RoomPicker } from "./room-picker"

function lastRoom(sw: Switch) {
  return sw.things.at(-1)?.roomId ?? null
}

function useDraft(sw: Switch) {
  const [name, setName] = React.useState("")
  const [kind, setKind] = React.useState<ThingKind>("socket")
  const [kindTouched, setKindTouched] = React.useState(false)
  const [roomId, setRoomId] = React.useState<string | null>(() => lastRoom(sw))
  const kindFor = (n: string, many: boolean) =>
    many || !kindTouched ? guessThingKind(n) : kind
  const typeName = (value: string) => {
    setName(value)
    if (!kindTouched && value.trim() !== "") setKind(guessThingKind(value))
  }
  const handleKindChange = (k: ThingKind) => {
    setKind(k)
    setKindTouched(true)
  }
  const reset = () => {
    setName("")
    setKindTouched(false)
  }
  return {
    name,
    kind,
    roomId,
    handleRoomChange: setRoomId,
    kindFor,
    typeName,
    handleKindChange,
    reset,
  }
}

export function AddThing({ panel, sw }: { panel: Panel; sw: Switch }) {
  const { run } = useEditor()
  const draft = useDraft(sw)
  const inputRef = React.useRef<HTMLInputElement>(null)

  const submit = () => {
    const names = splitList(draft.name)
    if (names.length === 0) return
    const many = names.length > 1
    const things = names.map((n) =>
      newThing(n, draft.kindFor(n, many), draft.roomId)
    )
    const added = run({
      type: "thing.add",
      panelId: panel.id,
      switchId: sw.id,
      things,
    })
    if (added) {
      draft.reset()
      inputRef.current?.focus()
    }
  }

  return (
    <div
      className={cn(
        "flex flex-col gap-2 rounded-2xl border border-dashed p-2",
        "sm:grid sm:grid-cols-[auto_minmax(0,1fr)_11rem_auto] sm:items-center"
      )}
    >
      <div className="flex items-center gap-2 sm:contents">
        <KindToggle value={draft.kind} onChange={draft.handleKindChange} />
        <Input
          ref={inputRef}
          aria-label="New light, socket or appliance"
          placeholder="e.g. Ceiling light, or several: oven, hood"
          value={draft.name}
          enterKeyHint="enter"
          onChange={(e) => {
            draft.typeName(e.target.value)
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault()
              submit()
            }
          }}
        />
      </div>
      <div className="flex items-center gap-2 sm:contents">
        <RoomPicker
          value={draft.roomId}
          onChange={draft.handleRoomChange}
          label="Room for new item"
        />
        <Button onClick={submit} disabled={draft.name.trim() === ""}>
          <RiAddLine data-icon="inline-start" />
          Add
        </Button>
      </div>
    </div>
  )
}
