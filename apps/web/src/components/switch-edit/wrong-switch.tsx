import { moveThingOps } from "@workspace/core"
import type { PanelIndex, PanelSwitch, ThingView } from "@workspace/core"

import { SwitchPicker } from "@/components/switch-edit/switch-picker"
import { useEditor } from "@/lib/editor"
import { useSelection } from "@/lib/selection"

export function WrongSwitch({
  panel,
  sw,
  thing,
}: {
  panel: PanelIndex
  sw: PanelSwitch
  thing: ThingView
}) {
  const { run } = useEditor()
  const { open } = useSelection()
  return (
    <div className="flex flex-col gap-2">
      <h3 className="font-semibold">Found the right switch?</h3>
      <SwitchPicker
        panel={panel}
        value=""
        label={`The switch that turns off ${thing.name}`}
        placeholder="Pick the right one"
        onPick={(to) => {
          if (to.id === sw.id) return
          run(moveThingOps({ panelId: sw.panelId, sw, thing }, to), {
            undoLabel: `Moved ${thing.name} to ${to.code}`,
          })
          open(to.key, [thing.id])
        }}
      />
    </div>
  )
}
