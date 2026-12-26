import * as React from "react"
import { Button } from "@workspace/ui/components/button"
import { Field, FieldError } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@workspace/ui/components/input-group"
import {
  RiAddLine,
  RiCornerDownLeftLine,
  RiSubtractLine,
} from "@remixicon/react"

import { useQuickAdd } from "./use-quick-add"

type InputProps = Omit<React.ComponentProps<typeof Input>, "value" | "onChange">

export function CommitInput({
  value,
  onCommit,
  allowEmpty = false,
  ...props
}: InputProps & {
  value: string
  onCommit: (value: string) => void
  allowEmpty?: boolean
}) {
  const [draft, setDraft] = React.useState(value)
  const focused = React.useRef(false)
  React.useEffect(() => {
    if (!focused.current) setDraft(value)
  }, [value])
  return (
    <Input
      {...props}
      value={draft}
      onFocus={(e) => {
        focused.current = true
        props.onFocus?.(e)
      }}
      onBlur={(e) => {
        focused.current = false
        setDraft(value)
        props.onBlur?.(e)
      }}
      onChange={(e) => {
        setDraft(e.target.value)
        if (allowEmpty || e.target.value.trim()) onCommit(e.target.value)
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === "Escape") e.currentTarget.blur()
        props.onKeyDown?.(e)
      }}
    />
  )
}

export function QuickAdd({
  placeholder,
  label,
  onSubmit,
  buttonLabel = "Add",
  id,
}: {
  placeholder: string
  label: string
  onSubmit: (text: string) => unknown
  buttonLabel?: string
  id?: string
}) {
  const { inputProps, submit, error, errorId, filled } = useQuickAdd(onSubmit)
  return (
    <Field className="gap-1.5">
      <InputGroup className="h-10 sm:h-9">
        <InputGroupInput
          id={id}
          aria-label={label}
          placeholder={placeholder}
          autoCapitalize="characters"
          spellCheck={false}
          {...inputProps}
        />
        <InputGroupAddon align="inline-end">
          <InputGroupButton
            variant="secondary"
            disabled={!filled}
            onClick={submit}
          >
            {buttonLabel}
            <RiCornerDownLeftLine data-icon="inline-end" />
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
      {error !== null && <FieldError id={errorId}>{error}</FieldError>}
    </Field>
  )
}

export function Stepper({
  value,
  min,
  max,
  onChange,
  label,
}: {
  value: number
  min: number
  max: number
  onChange: (value: number) => void
  label: string
}) {
  return (
    <fieldset className="flex items-center gap-1" aria-label={label}>
      <Button
        variant="outline"
        size="icon"
        aria-label={`Fewer ${label.toLowerCase()}`}
        disabled={value <= min}
        onClick={() => {
          onChange(value - 1)
        }}
      >
        <RiSubtractLine />
      </Button>
      <Input
        aria-label={label}
        inputMode="numeric"
        className="w-14 text-center tabular-nums"
        value={String(value)}
        onChange={(e) => {
          const n = Number(e.target.value.replaceAll(/\D/gu, ""))
          if (Number.isFinite(n) && n >= min && n <= max) onChange(n)
        }}
      />
      <Button
        variant="outline"
        size="icon"
        aria-label={`More ${label.toLowerCase()}`}
        disabled={value >= max}
        onClick={() => {
          onChange(value + 1)
        }}
      >
        <RiAddLine />
      </Button>
    </fieldset>
  )
}
