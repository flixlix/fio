import type * as React from "react"
import { Button } from "@workspace/ui/components/button"
import { Field, FieldLabel } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import { RiArrowRightLine } from "@remixicon/react"
import { letterChoices } from "@workspace/core"

import { LetterPicker } from "@/components/editor/letter-picker"
import { StepperField } from "@/components/setup/stepper-field"
import type { SetupDraft } from "@/components/setup/use-setup-draft"

const letters = letterChoices([])

function NameField({
  id,
  label,
  placeholder,
  value,
  onChange,
}: {
  id: string
  label: string
  placeholder: string
  value: string
  onChange: (value: string) => void
}) {
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        id={id}
        className="h-11 bg-card"
        placeholder={placeholder}
        value={value}
        onChange={(e) => {
          onChange(e.target.value)
        }}
      />
    </Field>
  )
}

function PanelFields({ setup }: { setup: SetupDraft }) {
  const { draft, describePanel } = setup
  return (
    <>
      <NameField
        id="new-panel-name"
        label="Which panel is it?"
        placeholder="Top floor, garage… (optional)"
        value={draft.panelName}
        onChange={(panelName) => {
          describePanel({ panelName })
        }}
      />
      <LetterPicker
        id="new-panel-letter"
        className="h-11 bg-card"
        value={draft.letter}
        choices={letters}
        onChange={(letter) => {
          describePanel({ letter })
        }}
      />
    </>
  )
}

export function SetupSize({
  setup,
  children,
}: {
  setup: SetupDraft
  children: React.ReactNode
}) {
  const { draft, resize, setName, setStep } = setup
  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(e) => {
        e.preventDefault()
        setStep("fix")
      }}
    >
      <div className="flex flex-col gap-2">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">
          Set up a new home
        </h1>
        <p className="text-muted-foreground">
          A few answers and your panel is drawn. Then you only fix the switches
          that are wider than the rest.
        </p>
      </div>
      <NameField
        id="new-site-name"
        label="What do you call this place?"
        placeholder="e.g. Lindenweg 12, or Home"
        value={draft.name}
        onChange={setName}
      />
      <PanelFields setup={setup} />
      <div className="flex flex-col gap-3 rounded-2xl border bg-card p-5">
        <StepperField
          label="Rows"
          value={draft.panel.rowCount}
          min={1}
          max={12}
          onChange={(rowCount) => {
            resize({ rowCount })
          }}
        />
        <StepperField
          label="Slots per row"
          value={draft.panel.slotsPerRow}
          min={4}
          max={24}
          onChange={(slotsPerRow) => {
            resize({ slotsPerRow })
          }}
        />
        <p className="text-xs text-muted-foreground">
          Most home panels have 12 per row. A normal breaker is one slot wide.
        </p>
      </div>
      <Button type="submit" size="lg" className="h-11 self-start">
        Looks about right
        <RiArrowRightLine data-icon="inline-end" />
      </Button>
      {children}
    </form>
  )
}
