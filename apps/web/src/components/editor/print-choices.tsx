import {
  Field,
  FieldDescription,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Switch } from "@workspace/ui/components/switch"

import type { PrintParts } from "./print-preview"

const choices = [
  {
    part: "labels",
    title: "Labels",
    help: "Strips to cut out and stick under your switches.",
  },
  {
    part: "table",
    title: "Table",
    help: "Every switch and what it feeds, for the panel door.",
  },
  {
    part: "qr",
    title: "QR code",
    help: "Anyone who scans it can look things up, but not change them.",
  },
] as const

export function PrintChoices({
  parts,
  canShare,
  onChange,
}: {
  parts: PrintParts
  canShare: boolean
  onChange: (parts: PrintParts) => void
}) {
  return (
    <div className="flex flex-col gap-4">
      {choices
        .filter(({ part }) => canShare || part !== "qr")
        .map(({ part, title, help }) => (
          <Field key={part} orientation="horizontal">
            <div className="flex flex-1 flex-col gap-1">
              <FieldLabel htmlFor={`print-${part}`}>{title}</FieldLabel>
              <FieldDescription id={`print-${part}-help`}>
                {help}
              </FieldDescription>
            </div>
            <Switch
              id={`print-${part}`}
              aria-describedby={`print-${part}-help`}
              checked={parts[part]}
              onCheckedChange={(checked) => {
                onChange({ ...parts, [part]: checked })
              }}
            />
          </Field>
        ))}
    </div>
  )
}
