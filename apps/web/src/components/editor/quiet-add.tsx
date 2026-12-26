import { Button } from "@workspace/ui/components/button"
import { FieldError } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import { RiAddLine } from "@remixicon/react"

import { useQuickAdd } from "./use-quick-add"

export function QuietAdd({
  label,
  placeholder,
  onSubmit,
}: {
  label: string
  placeholder: string
  onSubmit: (text: string) => unknown
}) {
  const { inputProps, submit, error, errorId, filled } = useQuickAdd(onSubmit)
  return (
    <div className="flex max-w-full flex-col gap-1 max-sm:w-full">
      <div className="flex items-center gap-1">
        <div className="relative min-w-0">
          <RiAddLine
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            aria-label={label}
            placeholder={placeholder}
            autoCapitalize="sentences"
            className="field-sizing-content h-9 min-w-28 bg-transparent pl-8 hover:bg-muted focus-visible:bg-transparent sm:h-8 pointer-fine:text-sm!"
            {...inputProps}
          />
        </div>
        {filled && (
          <Button variant="ghost" className="max-sm:h-9" onClick={submit}>
            Add
          </Button>
        )}
      </div>
      {error !== null && (
        <FieldError id={errorId} className="px-2.5">
          {error}
        </FieldError>
      )}
    </div>
  )
}
