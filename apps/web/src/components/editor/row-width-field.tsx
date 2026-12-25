import * as React from "react"
import {
  rowToMeasure,
  rowWidthMm,
  slotWidthFromRow,
  usualSlotWidthMm,
} from "@workspace/core"
import type { MeasuredRow, Panel } from "@workspace/core"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@workspace/ui/components/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@workspace/ui/components/input-group"

import { useEditor } from "@/lib/editor"

function WidthInput({
  panel,
  measured,
  named,
}: {
  panel: Panel
  measured: MeasuredRow
  named: boolean
}) {
  const { run } = useEditor()
  const id = React.useId()
  const [draft, setDraft] = React.useState<string | null>(null)
  const [refused, setRefused] = React.useState(false)
  const saved = String(rowWidthMm(panel, measured.slots))
  const usual = String(usualSlotWidthMm * measured.slots)

  const commit = () => {
    if (draft === null || draft === saved) {
      setDraft(null)
      return
    }
    const slotWidthMm = slotWidthFromRow(
      Number(draft.replace(",", ".")),
      measured.slots
    )
    setRefused(slotWidthMm === null)
    if (slotWidthMm === null) return
    run({
      type: "panel.update",
      panelId: panel.id,
      patch: {
        slotWidthMm: slotWidthMm === usualSlotWidthMm ? null : slotWidthMm,
      },
    })
    setDraft(null)
  }

  return (
    <Field data-invalid={refused}>
      <FieldLabel htmlFor={id}>
        Width of row {measured.row}
        {named && ` in ${panel.name}`}
      </FieldLabel>
      <InputGroup className="h-10 max-w-32 sm:h-9">
        <InputGroupInput
          id={id}
          inputMode="decimal"
          autoComplete="off"
          className="tabular-nums"
          aria-invalid={refused}
          aria-describedby={`${id}-help`}
          value={draft ?? saved}
          onChange={(event) => {
            setDraft(event.target.value)
            setRefused(false)
          }}
          onBlur={commit}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.currentTarget.blur()
          }}
        />
        <InputGroupAddon align="inline-end" className="text-foreground">
          mm
        </InputGroupAddon>
      </InputGroup>
      {refused ? (
        <FieldError id={`${id}-help`}>
          That can&apos;t be right for this row. It is usually about {usual} mm.
        </FieldError>
      ) : (
        <FieldDescription id={`${id}-help`}>
          Measure from the left edge of {measured.first.code} to the right edge
          of {measured.last.code}, so the labels match your switches exactly.
        </FieldDescription>
      )}
    </Field>
  )
}

export function RowWidthFields({ panels }: { panels: readonly Panel[] }) {
  return panels.map((panel) => {
    const measured = rowToMeasure(panel)
    return measured === null ? null : (
      <WidthInput
        key={panel.id}
        panel={panel}
        measured={measured}
        named={panels.length > 1}
      />
    )
  })
}
