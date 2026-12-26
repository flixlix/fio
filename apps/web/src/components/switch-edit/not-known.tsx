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

export function NotKnown({
  sw,
  onDone,
}: {
  sw: PanelSwitch
  onDone: () => void
}) {
  const { run } = useEditor()
  return (
    <Button
      variant="outline"
      className={FIELD}
      onClick={() => {
        const marked = run(labelOp(sw, TRIED_LABEL), {
          undoLabel: `${sw.code} is not known yet`,
        })
        if (marked) onDone()
      }}
    >
      I don&apos;t know what it turns off
    </Button>
  )
}
