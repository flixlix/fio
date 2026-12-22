import * as React from "react"
import type { Panel, Switch } from "@workspace/core"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { cn } from "@workspace/ui/lib/utils"
import { RiAddLine } from "@remixicon/react"

import { useEditor } from "@/lib/editor"
import { useThingDraft } from "@/lib/thing-draft"
import { KindToggle } from "./kind-toggle"
import { RoomPicker } from "./room-picker"

export function AddThing({ panel, sw }: { panel: Panel; sw: Switch }) {
  const { site, run } = useEditor()
  const draft = useThingDraft(sw.things.at(-1)?.roomId ?? null, site)
  const inputRef = React.useRef<HTMLInputElement>(null)

  const submit = () => {
    const things = draft.things()
    if (things.length === 0) return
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
        <KindToggle value={draft.kind} onChange={draft.handleKind} />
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
          onChange={draft.handleRoom}
          label="Room for new item"
        />
        <Button onClick={submit} disabled={!draft.ready}>
          <RiAddLine data-icon="inline-start" />
          Add
        </Button>
      </div>
      {draft.asksKind && (
        <p className="col-span-full text-sm">
          Is it a socket, a light or an appliance?
        </p>
      )}
    </div>
  )
}
