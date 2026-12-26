import { mapsThings, moveThingOps, movedInWords } from "@workspace/core"
import type { PanelIndex, PanelSwitch, ThingView } from "@workspace/core"
import { useMemo } from "react"

import { SwitchPicker } from "@/components/switch-edit/switch-picker"
import { useEditor } from "@/lib/editor"
import { useSelection } from "@/lib/selection"

export function WrongSwitch({
  panel,
  sw,
  thing,
  likely,
}: {
  panel: PanelIndex
  sw: PanelSwitch
  thing: ThingView
  likely: readonly PanelSwitch[]
}) {
  const { run } = useEditor()
  const { open } = useSelection()
  const choices = useMemo(
    () => [
      ...likely,
      ...panel.switches.filter(
        (m) => mapsThings(m) && m.id !== sw.id && !likely.includes(m)
      ),
    ],
    [likely, panel, sw.id]
  )
  return (
    <div className="flex flex-col gap-2">
      <h3 className="font-semibold">Found the right switch?</h3>
      <SwitchPicker
        switches={choices}
        value=""
        label={`The switch that turns off ${thing.name}`}
        placeholder="Pick the right one"
        onPick={(to) => {
          run(moveThingOps({ panelId: sw.panelId, sw, thing }, to), {
            undoLabel: movedInWords(thing.name, sw, to),
          })
          open(to.key, [thing.id])
        }}
      />
    </div>
  )
}
