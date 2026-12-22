import { moveThingOps, movedInWords, removeThingOps } from "@workspace/core"
import type { PanelIndex, PanelSwitch, ThingView } from "@workspace/core"
import { Button } from "@workspace/ui/components/button"
import { useMemo } from "react"
import { FIELD, SELECT_FIELD } from "@/components/switch-edit/field-size"
import { CommitInput } from "@/components/editor/fields"
import { KindToggle } from "@/components/editor/kind-toggle"
import { RoomPicker } from "@/components/editor/room-picker"
import { SwitchPicker } from "@/components/switch-edit/switch-picker"
import { useEditor } from "@/lib/editor"

type FormProps = { panel: PanelIndex; sw: PanelSwitch; thing: ThingView }

export function ThingForm({ panel, sw, thing }: FormProps) {
  const { run } = useEditor()
  const choices = useMemo(
    () =>
      panel.switches.filter((m) => m.type === "breaker" || m.type === "other"),
    [panel]
  )
  const target = {
    panelId: sw.panelId,
    switchId: sw.id,
    thingId: thing.id,
  }
  return (
    <div className="flex flex-col gap-2 pb-3">
      <CommitInput
        aria-label="Name"
        className={FIELD}
        value={thing.name}
        onCommit={(name) => {
          run(
            { type: "thing.update", ...target, patch: { name } },
            { merge: `name:${thing.id}` }
          )
        }}
      />
      <KindToggle
        named
        value={thing.kind}
        onChange={(kind) => {
          run({ type: "thing.update", ...target, patch: { kind } })
        }}
      />
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-2">
        <span aria-hidden>Room</span>
        <RoomPicker
          value={thing.roomId}
          className={SELECT_FIELD}
          onChange={(roomId) => {
            run({ type: "thing.update", ...target, patch: { roomId } })
          }}
        />
        <span aria-hidden>Switch</span>
        <SwitchPicker
          switches={choices}
          value={sw.id}
          onPick={(to) => {
            run(moveThingOps({ panelId: sw.panelId, sw, thing }, to), {
              undoLabel: movedInWords(thing.name, sw, to),
            })
          }}
        />
      </div>
      <Button
        variant="ghost"
        className={`self-start text-destructive ${FIELD}`}
        onClick={() => {
          run(removeThingOps({ panelId: sw.panelId, sw, thing }), {
            undoLabel: `Removed ${thing.name}`,
          })
        }}
      >
        Remove
      </Button>
    </div>
  )
}
