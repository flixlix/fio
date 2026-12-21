import { findSwitchByCode } from "@workspace/core"
import type { Switch } from "@workspace/core"
import { Field, FieldLabel } from "@workspace/ui/components/field"
import { toast } from "@workspace/ui/components/toast"
import { useEditor } from "@/lib/editor"
import { QuickAdd } from "./fields"
import { readCodes } from "./panel-editor-hooks"
import type { RcdContext } from "./rcd-editor-parts"

export function RangeAssign({ panel, activeRcd }: RcdContext) {
  const { run } = useEditor()
  const assignRange = (text: string) => {
    if (!activeRcd) return false
    const codes = readCodes(text)
    if (codes === null) return false
    const found = codes
      .map((c) => findSwitchByCode(panel, c))
      .filter((m): m is Switch => Boolean(m))
    const missing = codes.filter((c) => !findSwitchByCode(panel, c))
    if (missing.length > 0) {
      toast.warning(`Not on the panel: ${missing.join(", ")}`)
    }
    if (found.length === 0) return false
    return run({
      type: "rcd.assign",
      panelId: panel.id,
      rcdId: activeRcd.id,
      switchIds: found.map((m) => m.id),
    })
  }
  return (
    <Field>
      <FieldLabel htmlFor="rcd-range">
        Or type a range for {activeRcd?.code}
      </FieldLabel>
      <QuickAdd
        id="rcd-range"
        label={`Breakers behind ${activeRcd?.code ?? ""}`}
        placeholder="e.g. F1-F7"
        buttonLabel="Assign"
        onSubmit={assignRange}
      />
    </Field>
  )
}
