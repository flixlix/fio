import {
  buildSiteIndex,
  capitalize,
  newThing,
  positionSentence,
  siteWithOneThing,
} from "@workspace/core"
import type { OneThingPlace, Site, ThingKind } from "@workspace/core"
import { Button } from "@workspace/ui/components/button"
import { Field, FieldLabel } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import { useState } from "react"
import type { ReactNode } from "react"

import { KindToggle } from "@/components/editor/kind-toggle"
import { StepperField } from "@/components/setup/stepper-field"

const maxRows = 12
const maxAcross = 24
const start: OneThingPlace = { rowCount: 1, row: 1, nth: 1 }

function inWords(place: OneThingPlace) {
  const site = siteWithOneThing(place, newThing("Here", "appliance"))
  const [panel] = buildSiteIndex(site).panels
  const sw = panel?.switches.at(-1)
  return panel && sw ? positionSentence(panel, sw, 1) : ""
}

function Step({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
    </section>
  )
}

function PlaceFields({
  place,
  onChange,
}: {
  place: OneThingPlace
  onChange: (place: OneThingPlace) => void
}) {
  const { rowCount, row, nth } = place
  return (
    <div className="flex flex-col gap-3 rounded-2xl border bg-card p-5">
      <StepperField
        label="Rows on the panel"
        value={rowCount}
        min={1}
        max={maxRows}
        onChange={(next) => {
          onChange({ rowCount: next, row: Math.min(row, next), nth })
        }}
      />
      {rowCount > 1 && (
        <StepperField
          label="Its row, from the top"
          value={row}
          min={1}
          max={rowCount}
          onChange={(next) => {
            onChange({ rowCount, row: next, nth })
          }}
        />
      )}
      <StepperField
        label="Switch, from the left"
        value={nth}
        min={1}
        max={maxAcross}
        onChange={(next) => {
          onChange({ rowCount, row, nth: next })
        }}
      />
      <p aria-live="polite" className="font-medium">
        {inWords(place)}
      </p>
    </div>
  )
}

export function OneThingForm({ onSave }: { onSave: (site: Site) => void }) {
  const [name, setName] = useState("")
  const [kind, setKind] = useState<ThingKind | null>(null)
  const [place, setPlace] = useState(start)
  const trimmed = name.trim()
  return (
    <form
      className="flex flex-col gap-8"
      onSubmit={(event) => {
        event.preventDefault()
        if (trimmed === "" || kind === null) return
        onSave(siteWithOneThing(place, newThing(capitalize(trimmed), kind)))
      }}
    >
      <Step title="1. What are you looking for?">
        <Field>
          <FieldLabel htmlFor="one-thing" className="sr-only">
            Name
          </FieldLabel>
          <Input
            id="one-thing"
            className="h-11 bg-card"
            placeholder="Water heater, kitchen lamp…"
            value={name}
            onChange={(event) => {
              setName(event.target.value)
            }}
          />
        </Field>
        <KindToggle named value={kind} onChange={setKind} />
        {trimmed !== "" && kind === null && (
          <p>Is it a socket, a light or an appliance?</p>
        )}
      </Step>
      <Step title="2. Switch it off at the panel">
        <p>
          Try the switches one by one, and switch each back on, until it goes
          off. Save your work first: computers and the router may go off.
        </p>
      </Step>
      <Step title="3. Where is that switch?">
        <PlaceFields place={place} onChange={setPlace} />
      </Step>
      <Button
        type="submit"
        size="lg"
        className="h-11 self-start"
        disabled={trimmed === "" || kind === null}
      >
        Save
      </Button>
    </form>
  )
}
