import * as React from "react"
import { Field, FieldLabel } from "@workspace/ui/components/field"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { cn } from "@workspace/ui/lib/utils"

export function LetterPicker({
  id,
  value,
  choices,
  onChange,
  className,
}: {
  id: string
  value: string
  choices: string[]
  onChange: (letter: string) => void
  className?: string
}) {
  const items = React.useMemo(
    () =>
      choices.map((letter) => ({
        value: letter,
        label: `${letter}1, ${letter}2, ${letter}3…`,
      })),
    [choices]
  )
  return (
    <Field>
      <FieldLabel htmlFor={id}>Codes on its switches</FieldLabel>
      <Select
        items={items}
        value={value}
        onValueChange={(next) => {
          if (next !== null && next !== value) onChange(next)
        }}
      >
        <SelectTrigger id={id} className={cn("w-full min-w-0", className)}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {items.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </Field>
  )
}
