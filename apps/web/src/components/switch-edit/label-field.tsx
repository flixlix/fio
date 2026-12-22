import type { PanelSwitch } from "@workspace/core"

import { CommitInput } from "@/components/editor/fields"
import { FIELD } from "@/components/switch-edit/field-size"
import { useEditor } from "@/lib/editor"

export function LabelField({ sw }: { sw: PanelSwitch }) {
  const { run } = useEditor()
  const id = `label-${sw.id}`
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="font-medium">
        Label
      </label>
      <CommitInput
        id={id}
        className={FIELD}
        value={sw.label}
        onCommit={(label) => {
          run(
            {
              type: "switch.update",
              panelId: sw.panelId,
              switchId: sw.id,
              patch: { label },
            },
            { merge: `label:${sw.id}` }
          )
        }}
      />
    </div>
  )
}
