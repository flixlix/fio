import { findSameThing, moveThingOps, movedInWords } from "@workspace/core"
import type { PanelIndex, PanelSwitch } from "@workspace/core"
import { Button } from "@workspace/ui/components/button"

import { useEditor } from "@/lib/editor"

export function SameThing({
  panel,
  sw,
  name,
  onMoved,
}: {
  panel: PanelIndex
  sw: PanelSwitch
  name: string
  onMoved: () => void
}) {
  const { run } = useEditor()
  const same = findSameThing(panel, sw, name)
  if (!same) return null
  const { sw: from, thing } = same
  return (
    <div className="flex items-center justify-between gap-3">
      <p>
        {thing.name} is on {from.code}. The same one?
      </p>
      <Button
        variant="ghost"
        className="text-primary"
        onClick={() => {
          const moved = run(
            moveThingOps({ panelId: from.panelId, sw: from, thing }, sw),
            { undoLabel: movedInWords(thing.name, from, sw) }
          )
          if (moved) onMoved()
        }}
      >
        Move it here
      </Button>
    </div>
  )
}
