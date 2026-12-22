import type * as React from "react"
import { Button } from "@workspace/ui/components/button"
import { Field, FieldLabel } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import { RiArrowRightLine } from "@remixicon/react"

import { StepperField } from "@/components/setup/stepper-field"
import type { SetupDraft } from "@/components/setup/use-setup-draft"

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
          Three answers and your panel is drawn. Most switches are breakers, so
          you only fix the few that aren&apos;t.
        </p>
      </div>
      <Field>
        <FieldLabel htmlFor="new-site-name">
          What do you call this place?
        </FieldLabel>
        <Input
          id="new-site-name"
          className="h-11 bg-card"
          placeholder="e.g. Lindenweg 12, or Home"
          value={draft.name}
          onChange={(e) => {
            setName(e.target.value)
          }}
        />
      </Field>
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
