import type { Panel, Switch } from "@workspace/core"
import { Field, FieldError, FieldLabel } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import { useId, useState } from "react"

export function CodeField({
  panel,
  sw,
  update,
}: {
  panel: Panel
  sw: Switch
  update: (patch: Partial<Switch>) => void
}) {
  const [draft, setDraft] = useState(sw.code)
  const id = useId()
  const code = draft.trim()
  const taken = panel.switches.some(
    (m) => m.id !== sw.id && m.code.toUpperCase() === code.toUpperCase()
  )
  return (
    <Field>
      <FieldLabel htmlFor={id}>Code</FieldLabel>
      <Input
        id={id}
        value={draft}
        autoCapitalize="characters"
        aria-invalid={taken}
        onChange={(event) => {
          setDraft(event.target.value)
        }}
        onBlur={() => {
          if (taken || code === "") setDraft(sw.code)
          else if (code !== sw.code) update({ code })
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.currentTarget.blur()
        }}
      />
      {taken && <FieldError>{code} is already on this panel.</FieldError>}
    </Field>
  )
}
