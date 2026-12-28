import { Checkbox } from "@workspace/ui/components/checkbox"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
  FieldTitle,
} from "@workspace/ui/components/field"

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
    <div className="flex flex-col gap-2">
      {choices
        .filter(({ part }) => canShare || part !== "qr")
        .map(({ part, title, help }) => (
          <FieldLabel key={part} className="cursor-pointer">
            <Field orientation="horizontal">
              <Checkbox
                aria-labelledby={`print-${part}`}
                aria-describedby={`print-${part}-help`}
                checked={parts[part]}
                onCheckedChange={(checked) => {
                  onChange({ ...parts, [part]: checked })
                }}
              />
              <FieldContent>
                <FieldTitle id={`print-${part}`}>{title}</FieldTitle>
                <FieldDescription id={`print-${part}-help`}>
                  {help}
                </FieldDescription>
              </FieldContent>
            </Field>
          </FieldLabel>
        ))}
    </div>
  )
}
