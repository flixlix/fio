import { saysEmpty } from "@workspace/core"
import type { PanelIndex, PanelSwitch } from "@workspace/core"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { useRef } from "react"

import { FIELD, SELECT_FIELD } from "@/components/switch-edit/field-size"
import { KindToggle } from "@/components/editor/kind-toggle"
import { RoomPicker } from "@/components/editor/room-picker"
import { SameThing } from "@/components/switch-edit/same-thing"
import { useEditor } from "@/lib/editor"
import { lastRoom, rememberRoom } from "@/lib/last-room"
import { useSite } from "@/lib/site-context"
import { useThingDraft } from "@/lib/thing-draft"

export function AddThingForm({
  panel,
  sw,
}: {
  panel: PanelIndex
  sw: PanelSwitch
}) {
  const { index } = useSite()
  const { run } = useEditor()
  const draft = useThingDraft(
    sw.things.at(-1)?.roomId ?? lastRoom(index.roomById),
    index.site
  )
  const input = useRef<HTMLInputElement>(null)

  const submit = () => {
    const things = draft.things()
    if (things.length === 0) return
    const target = { panelId: sw.panelId, switchId: sw.id }
    const added = run([
      ...(saysEmpty(sw.label)
        ? [{ type: "switch.update", ...target, patch: { label: "" } } as const]
        : []),
      { type: "thing.add", ...target, things },
    ])
    if (!added) return
    rememberRoom(draft.roomId)
    draft.reset()
    input.current?.focus()
  }

  const handleMoved = draft.reset

  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(event) => {
        event.preventDefault()
        submit()
      }}
    >
      <Input
        ref={input}
        aria-label="What goes dark"
        placeholder="Kitchen lamp, oven…"
        value={draft.name}
        enterKeyHint="done"
        className={FIELD}
        onChange={(event) => {
          draft.typeName(event.target.value)
        }}
      />
      <SameThing
        panel={panel}
        sw={sw}
        name={draft.name}
        onMoved={handleMoved}
      />
      <KindToggle named value={draft.kind} onChange={draft.handleKind} />
      {draft.asksKind && <p>Is it a socket, a light or an appliance?</p>}
      <div className="flex gap-2">
        <RoomPicker
          value={draft.roomId}
          onChange={draft.handleRoom}
          className={`flex-1 ${SELECT_FIELD}`}
        />
        <Button type="submit" className={FIELD} disabled={!draft.ready}>
          Add
        </Button>
      </div>
    </form>
  )
}
