import * as React from "react"
import { limits, moduleTypeLabels, moduleTypes } from "@workspace/core"
import type { Module, ModuleType, Panel } from "@workspace/core"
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
import {
  RiArrowDownLine,
  RiArrowLeftLine,
  RiArrowRightLine,
  RiArrowUpLine,
} from "@remixicon/react"

import { CommitInput, Stepper } from "./fields"
import { END_OF_ROW } from "./panel-editor-hooks"

export type ModuleUpdate = (patch: Partial<Module>, merge?: string) => void
export type ModuleMove = (row: number, index: number) => void

type FieldProps = { module: Module; update: ModuleUpdate }

const ratingChoices: Record<ModuleType, string[]> = {
  breaker: ["B6", "B10", "B13", "B16", "B20", "B32", "C16", "3×B16"],
  rcd: ["25 A 30 mA", "40 A 30 mA", "63 A 30 mA", "40 A 300 mA"],
  main: ["40 A", "63 A", "3×63 A"],
  other: ["Type 2", "Type 1+2"],
}

const NO_RCD = "none"

function rcdName(rcd: Module) {
  return rcd.label === "" ? rcd.code : `${rcd.code} · ${rcd.label}`
}

export function CodeAndLabel({
  panel,
  module,
  update,
}: FieldProps & { panel: Panel }) {
  return (
    <div className="grid grid-cols-[6rem_minmax(0,1fr)] gap-3">
      <Field>
        <FieldLabel htmlFor="module-code">Code</FieldLabel>
        <CommitInput
          id="module-code"
          value={module.code}
          autoCapitalize="characters"
          onCommit={(code) => {
            const clash = panel.modules.some(
              (m) =>
                m.id !== module.id &&
                m.code.toUpperCase() === code.trim().toUpperCase()
            )
            if (!clash) update({ code: code.trim() }, "code")
          }}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="module-label">Label</FieldLabel>
        <CommitInput
          id="module-label"
          allowEmpty
          value={module.label}
          placeholder={module.type === "breaker" ? "e.g. Kitchen sockets" : ""}
          onCommit={(label) => {
            update({ label }, "label")
          }}
        />
      </Field>
    </div>
  )
}

export function TypeField({ module, update }: FieldProps) {
  const value = React.useMemo(() => [module.type], [module.type])
  return (
    <FieldSet>
      <FieldLegend variant="label">Type</FieldLegend>
      <ToggleGroup
        variant="outline"
        spacing={0}
        deselectable={false}
        value={value}
        onValueChange={(v) => {
          const type = moduleTypes.find((t) => t === v[0]) ?? module.type
          if (type !== module.type) update({ type })
        }}
        aria-label="Type"
        className="w-full"
      >
        {moduleTypes.map((t) => (
          <ToggleGroupItem key={t} value={t} className="flex-1">
            {moduleTypeLabels[t]}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </FieldSet>
  )
}

export function RatingField({ module, update }: FieldProps) {
  return (
    <Field>
      <FieldLabel htmlFor="module-rating">Rating</FieldLabel>
      <CommitInput
        id="module-rating"
        allowEmpty
        value={module.rating}
        onCommit={(rating) => {
          update({ rating }, "rating")
        }}
      />
      <div className="flex flex-wrap gap-1.5">
        {ratingChoices[module.type].map((r) => (
          <Button
            key={r}
            size="xs"
            variant={module.rating === r ? "default" : "secondary"}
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

export function RcdField({
  panel,
  module,
  update,
}: FieldProps & { panel: Panel }) {
  const rcds = panel.modules.filter((m) => m.type === "rcd")
  const items = React.useMemo(
    () => [
      { value: NO_RCD, label: "No RCD" },
      ...panel.modules
        .filter((m) => m.type === "rcd")
        .map((r) => ({ value: r.id, label: rcdName(r) })),
    ],
    [panel.modules]
  )
  return (
    <Field>
      <FieldLabel>Behind RCD</FieldLabel>
      <Select
        items={items}
        value={module.rcdId ?? NO_RCD}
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

function PositionButtons({
  module,
  index,
  rowLength,
  move,
}: {
  module: Module
  index: number
  rowLength: number
  move: ModuleMove
}) {
  return (
    <div className="flex gap-1">
      <Button
        variant="outline"
        size="icon"
        aria-label="Move left"
        disabled={index <= 0}
        onClick={() => {
          move(module.row, index - 1)
        }}
      >
        <RiArrowLeftLine />
      </Button>
      <Button
        variant="outline"
        size="icon"
        aria-label="Move right"
        disabled={index >= rowLength - 1}
        onClick={() => {
          move(module.row, index + 1)
        }}
      >
        <RiArrowRightLine />
      </Button>
      <Button
        variant="outline"
        size="icon"
        aria-label="Move up a row"
        disabled={module.row <= 1}
        onClick={() => {
          move(module.row - 1, END_OF_ROW)
        }}
      >
        <RiArrowUpLine />
      </Button>
      <Button
        variant="outline"
        size="icon"
        aria-label="Move down a row"
        onClick={() => {
          move(module.row + 1, END_OF_ROW)
        }}
      >
        <RiArrowDownLine />
      </Button>
    </div>
  )
}

export function WidthAndPosition({
  panel,
  module,
  update,
  move,
}: FieldProps & { panel: Panel; move: ModuleMove }) {
  const rowModules = panel.modules.filter((m) => m.row === module.row)
  const index = rowModules.findIndex((m) => m.id === module.id)
  return (
    <div className="grid grid-cols-2 gap-4">
      <Field>
        <FieldLabel>Width</FieldLabel>
        <Stepper
          label="Units"
          value={module.units}
          min={1}
          max={limits.units}
          onChange={(units) => {
            update({ units }, "units")
          }}
        />
      </Field>
      <Field>
        <FieldLabel>Position</FieldLabel>
        <PositionButtons
          module={module}
          index={index}
          rowLength={rowModules.length}
          move={move}
        />
      </Field>
    </div>
  )
}
