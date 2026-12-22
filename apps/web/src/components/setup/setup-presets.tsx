import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Switch } from "@workspace/ui/components/switch"

import type { SetupDraft } from "@/components/setup/use-setup-draft"

function Preset({
  id,
  title,
  detail,
  checked,
  onChange,
}: {
  id: string
  title: string
  detail: string
  checked: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <Field
      orientation="horizontal"
      className="rounded-2xl border bg-card p-4 has-data-checked:border-primary"
    >
      <FieldContent>
        <FieldLabel htmlFor={id}>{title}</FieldLabel>
        <FieldDescription>{detail}</FieldDescription>
      </FieldContent>
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
    </Field>
  )
}

export function SetupPresets({ setup }: { setup: SetupDraft }) {
  const { draft, togglePreset } = setup
  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-sm font-medium text-muted-foreground">
        Usual layouts, one click each
      </h2>
      <Preset
        id="preset-main"
        title="Main switch top left"
        detail="3 slots wide."
        checked={draft.presets.main}
        onChange={(on) => {
          togglePreset("main", on)
        }}
      />
      <Preset
        id="preset-rcd"
        title="An RCD starts each row"
        detail="The one with the test button, 2 slots wide. Which breakers it protects can wait."
        checked={draft.presets.rcdEachRow}
        onChange={(on) => {
          togglePreset("rcdEachRow", on)
        }}
      />
    </div>
  )
}
