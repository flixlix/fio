import type { Panel, Switch, Thing } from "@workspace/core"
import { useEditor } from "@/lib/editor"
import { CommitInput } from "./fields"
import { KindToggle } from "./kind-toggle"
import { RoomPicker } from "./room-picker"
import { ThingMenu } from "./breaker-editor-thing-menu"

export type ThingProps = {
  panel: Panel
  sw: Switch
  thing: Thing
  index: number
}

export function ThingRow(props: ThingProps) {
  const { panel, sw, thing } = props
  const { run } = useEditor()
  const update = (patch: Partial<Thing>, merge = "") => {
    run(
      {
        type: "thing.update",
        panelId: panel.id,
        switchId: sw.id,
        thingId: thing.id,
        patch,
      },
      merge === "" ? {} : { merge: `${merge}:${thing.id}` }
    )
  }
  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 p-2 sm:grid-cols-[auto_minmax(0,1fr)_11rem_auto]">
      <KindToggle
        size="sm"
        value={thing.kind}
        onChange={(kind) => {
          update({ kind })
        }}
      />
      <CommitInput
        aria-label="Name"
        value={thing.name}
        onCommit={(name) => {
          update({ name }, "name")
        }}
      />
      <div className="col-span-2 col-start-2 row-start-2 sm:col-span-1 sm:col-start-auto sm:row-start-auto">
        <RoomPicker
          size="sm"
          value={thing.roomId}
          onChange={(roomId) => {
            update({ roomId })
          }}
        />
      </div>
      <ThingMenu {...props} />
    </div>
  )
}
