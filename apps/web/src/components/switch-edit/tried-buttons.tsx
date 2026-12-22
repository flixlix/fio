import { TRIED_LABEL } from "@workspace/core"
import type { PanelSwitch } from "@workspace/core"
import { Button } from "@workspace/ui/components/button"

import { FIELD } from "@/components/switch-edit/field-size"
import { useEditor } from "@/lib/editor"

function labelOp(sw: PanelSwitch, label: string) {
  return {
    type: "switch.update",
    panelId: sw.panelId,
    switchId: sw.id,
    patch: { label },
  } as const
}

export function NothingGoesDark({
  sw,
  onSpare,
}: {
  sw: PanelSwitch
  onSpare: () => void
}) {
  const { run } = useEditor()
  return (
    <Button
      variant="outline"
      className={FIELD}
      onClick={() => {
        const marked = run(labelOp(sw, TRIED_LABEL), {
          undoLabel: `Nothing found on ${sw.code}`,
        })
        if (marked) onSpare()
      }}
    >
      Nothing goes dark
    </Button>
  )
}

export function TryAgain({ sw }: { sw: PanelSwitch }) {
  const { run } = useEditor()
  return (
    <Button
      variant="outline"
      className={FIELD}
      onClick={() => {
        run(labelOp(sw, ""))
      }}
    >
      Check it again later
    </Button>
  )
}
