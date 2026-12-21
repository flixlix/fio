import { limits } from "@workspace/core"
import type { Module, Panel } from "@workspace/core"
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
import type { FieldProps, ModuleMove } from "./panel-editor-inspector-fields"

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
