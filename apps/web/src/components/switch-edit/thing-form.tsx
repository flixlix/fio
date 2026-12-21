import type { PanelIndex, PanelSwitch, ThingView } from "@workspace/core"
import { Button } from "@workspace/ui/components/button"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { useMemo } from "react"

import { FIELD, SELECT_FIELD } from "@/components/switch-edit/field-size"
import { CommitInput } from "@/components/editor/fields"
import { KindToggle } from "@/components/editor/kind-toggle"
import { RoomPicker } from "@/components/editor/room-picker"
import { useEditor } from "@/lib/editor"

type FormProps = { panel: PanelIndex; sw: PanelSwitch; thing: ThingView }

function SwitchPicker({ panel, sw, thing }: FormProps) {
  const { run } = useEditor()
  const items = useMemo(
    () =>
      panel.switches
        .filter((m) => m.type === "breaker" || m.type === "other")
        .map((m) => ({
          value: m.id,
          label: m.label === "" ? m.code : `${m.code} · ${m.label}`,
        })),
    [panel]
  )
  return (
    <Select
      items={items}
      value={sw.id}
      onValueChange={(id) => {
        const to = panel.switches.find((m) => m.id === id)
        if (!to || to.id === sw.id) return
        run(
          {
            type: "thing.move",
            panelId: sw.panelId,
            thingId: thing.id,
            toSwitchId: to.id,
            index: to.things.length,
          },
          { undoLabel: `Moved ${thing.name} to ${to.code}` }
        )
      }}
    >
      <SelectTrigger aria-label="Switch" className={`w-full ${SELECT_FIELD}`}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}

export function ThingForm({ panel, sw, thing }: FormProps) {
  const { run } = useEditor()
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
        <SwitchPicker panel={panel} sw={sw} thing={thing} />
      </div>
      <Button
        variant="ghost"
        className={`self-start text-destructive ${FIELD}`}
        onClick={() => {
          run(
            { type: "thing.remove", ...target },
            { undoLabel: `Removed ${thing.name}` }
          )
        }}
      >
        Remove
      </Button>
    </div>
  )
}
