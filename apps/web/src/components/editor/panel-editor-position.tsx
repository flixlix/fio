import { limits, slotsUsed } from "@workspace/core"
import type { Panel, Switch } from "@workspace/core"
import { Button } from "@workspace/ui/components/button"
import { Field, FieldLabel } from "@workspace/ui/components/field"
import {
  RiArrowDownLine,
  RiArrowLeftLine,
  RiArrowRightLine,
  RiArrowUpLine,
} from "@remixicon/react"
import { Stepper } from "./fields"
import { END_OF_ROW } from "./panel-editor-hooks"
import type { FieldProps, SwitchMove } from "./panel-editor-inspector-fields"

function PositionButtons({
  sw,
  index,
  rowLength,
  move,
}: {
  sw: Switch
  index: number
  rowLength: number
  move: SwitchMove
}) {
  return (
    <div className="flex gap-1">
      <Button
        variant="outline"
        size="icon"
        aria-label="Move left"
        disabled={index <= 0}
        onClick={() => {
          move(sw.row, index - 1)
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
          move(sw.row, index + 1)
        }}
      >
        <RiArrowRightLine />
      </Button>
      <Button
        variant="outline"
        size="icon"
        aria-label="Move up a row"
        disabled={sw.row <= 1}
        onClick={() => {
          move(sw.row - 1, END_OF_ROW)
        }}
      >
        <RiArrowUpLine />
      </Button>
      <Button
        variant="outline"
        size="icon"
        aria-label="Move down a row"
        onClick={() => {
          move(sw.row + 1, END_OF_ROW)
        }}
      >
        <RiArrowDownLine />
      </Button>
    </div>
  )
}

export function WidthAndPosition({
  panel,
  sw,
  update,
  move,
}: FieldProps & { panel: Panel; move: SwitchMove }) {
  const rowSwitches = panel.switches.filter((m) => m.row === sw.row)
  const index = rowSwitches.findIndex((m) => m.id === sw.id)
  const free = Math.max(0, panel.slotsPerRow - slotsUsed(rowSwitches))
  return (
    <div className="grid grid-cols-2 gap-4">
      <Field>
        <FieldLabel>Width</FieldLabel>
        <Stepper
          label="Slots"
          value={sw.slots}
          min={1}
          max={limits.slots}
          onChange={(slots) => {
            update({ slots }, "slots")
          }}
        />
      </Field>
      <Field>
        <FieldLabel>Empty slots before</FieldLabel>
        <Stepper
          label="Empty slots before"
          value={sw.gap ?? 0}
          min={0}
          max={(sw.gap ?? 0) + free}
          onChange={(gap) => {
            update({ gap }, "gap")
          }}
        />
      </Field>
      <Field>
        <FieldLabel>Position</FieldLabel>
        <PositionButtons
          sw={sw}
          index={index}
          rowLength={rowSwitches.length}
          move={move}
        />
      </Field>
    </div>
  )
}
