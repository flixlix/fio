import * as React from "react"
import { switchTypeLabels, switchTypes } from "@workspace/core"
import type { Panel, Switch, SwitchType } from "@workspace/core"
import { Button } from "@workspace/ui/components/button"
import {
  Field,
  FieldDescription,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@workspace/ui/components/field"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@workspace/ui/components/toggle-group"
import { CommitInput } from "./fields"

type SwitchUpdate = (patch: Partial<Switch>, merge?: string) => void
export type SwitchMove = (row: number, index: number) => void

export type FieldProps = { sw: Switch; update: SwitchUpdate }

const ratingChoices: Record<SwitchType, string[]> = {
  breaker: ["B6", "B10", "B13", "B16", "B20", "B32", "C16", "3×B16"],
  rcd: ["25 A 30 mA", "40 A 30 mA", "63 A 30 mA", "40 A 300 mA"],
  main: ["40 A", "63 A", "3×63 A"],
  other: ["Type 2", "Type 1+2"],
}

const NO_RCD = "none"

function rcdName(rcd: Switch) {
  return rcd.label === "" ? rcd.code : `${rcd.code} · ${rcd.label}`
}

export function CodeAndLabel({
  panel,
  sw,
  update,
}: FieldProps & { panel: Panel }) {
  return (
    <div className="grid grid-cols-[6rem_minmax(0,1fr)] gap-3">
      <Field>
        <FieldLabel htmlFor="switch-code">Code</FieldLabel>
        <CommitInput
          id="switch-code"
          value={sw.code}
          autoCapitalize="characters"
          onCommit={(code) => {
            const clash = panel.switches.some(
              (m) =>
                m.id !== sw.id &&
                m.code.toUpperCase() === code.trim().toUpperCase()
            )
            if (!clash) update({ code: code.trim() }, "code")
          }}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="switch-label">Label</FieldLabel>
        <CommitInput
          id="switch-label"
          allowEmpty
          value={sw.label}
          placeholder={sw.type === "breaker" ? "e.g. Kitchen sockets" : ""}
          onCommit={(label) => {
            update({ label }, "label")
          }}
        />
      </Field>
    </div>
  )
}

export function TypeField({ sw, update }: FieldProps) {
  const value = React.useMemo(() => [sw.type], [sw.type])
  return (
    <FieldSet>
      <FieldLegend variant="label">Type</FieldLegend>
      <ToggleGroup
        variant="outline"
        spacing={0}
        deselectable={false}
        value={value}
        onValueChange={(v) => {
          const type = switchTypes.find((t) => t === v[0]) ?? sw.type
          if (type !== sw.type) update({ type })
        }}
        aria-label="Type"
        className="w-full"
      >
        {switchTypes.map((t) => (
          <ToggleGroupItem key={t} value={t} className="flex-1">
            {switchTypeLabels[t]}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </FieldSet>
  )
}

export function RatingField({ sw, update }: FieldProps) {
  return (
    <Field>
      <FieldLabel htmlFor="switch-rating">Rating</FieldLabel>
      <CommitInput
        id="switch-rating"
        allowEmpty
        value={sw.rating}
        onCommit={(rating) => {
          update({ rating }, "rating")
        }}
      />
      <div className="flex flex-wrap gap-1.5">
        {ratingChoices[sw.type].map((r) => (
          <Button
            key={r}
            size="xs"
            variant={sw.rating === r ? "default" : "secondary"}
            onClick={() => {
              update({ rating: r })
            }}
          >
            {r}
          </Button>
        ))}
      </div>
    </Field>
  )
}

export function RcdField({ panel, sw, update }: FieldProps & { panel: Panel }) {
  const rcds = panel.switches.filter((m) => m.type === "rcd")
  const items = React.useMemo(
    () => [
      { value: NO_RCD, label: "No RCD" },
      ...panel.switches
        .filter((m) => m.type === "rcd")
        .map((r) => ({ value: r.id, label: rcdName(r) })),
    ],
    [panel.switches]
  )
  return (
    <Field>
      <FieldLabel>Behind RCD</FieldLabel>
      <Select
        items={items}
        value={sw.rcdId ?? NO_RCD}
        onValueChange={(v) => {
          const picked = typeof v === "string" && v !== NO_RCD && v !== ""
          update({ rcdId: picked ? v : null })
        }}
      >
        <SelectTrigger aria-label="Behind RCD" className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectItem value={NO_RCD}>No RCD</SelectItem>
            {rcds.map((r) => (
              <SelectItem key={r.id} value={r.id}>
                {rcdName(r)}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
      {rcds.length === 0 && (
        <FieldDescription>
          Add an RCD like FI1 to the panel first.
        </FieldDescription>
      )}
    </Field>
  )
}
