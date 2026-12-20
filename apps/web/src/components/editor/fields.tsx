import * as React from "react"
import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import { Field, FieldLabel } from "@workspace/ui/components/field"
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
  autoFocus,
}: {
  placeholder: string
  label: string
  onSubmit: (text: string) => boolean | void
  buttonLabel?: string
  id?: string
  autoFocus?: boolean
}) {
  const [text, setText] = React.useState("")
  const submit = () => {
    if (!text.trim()) return
    if (onSubmit(text) !== false) setText("")
  }
  return (
    <InputGroup className="h-10 sm:h-9">
      <InputGroupInput
        id={id}
        aria-label={label}
        autoFocus={autoFocus}
        placeholder={placeholder}
        value={text}
        enterKeyHint="done"
        autoCapitalize="characters"
        autoComplete="off"
        spellCheck={false}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault()
            submit()
          }
        }}
      />
      <InputGroupAddon align="inline-end">
        <InputGroupButton
          variant="secondary"
          disabled={!text.trim()}
          onClick={submit}
        >
          {buttonLabel}
          <RiCornerDownLeftLine data-icon="inline-end" />
        </InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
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
    <div className="flex items-center gap-1" role="group" aria-label={label}>
      <Button
        variant="outline"
        size="icon"
        aria-label={`Fewer ${label.toLowerCase()}`}
        disabled={value <= min}
        onClick={() => onChange(value - 1)}
      >
        <RiSubtractLine />
      </Button>
      <Input
        aria-label={label}
        inputMode="numeric"
        className="w-14 text-center tabular-nums"
        value={String(value)}
        onChange={(e) => {
          const n = Number(e.target.value.replace(/\D/g, ""))
          if (Number.isFinite(n) && n >= min && n <= max) onChange(n)
        }}
      />
      <Button
        variant="outline"
        size="icon"
        aria-label={`More ${label.toLowerCase()}`}
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
      >
        <RiAddLine />
      </Button>
    </div>
  )
}

export function RenameDialog({
  open,
  onOpenChange,
  title,
  label,
  value,
  onSubmit,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  label: string
  value: string
  onSubmit: (value: string) => void
}) {
  const [text, setText] = React.useState(value)
  React.useEffect(() => {
    if (open) setText(value)
  }, [open, value])
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form
          className="flex flex-col gap-6"
          onSubmit={(e) => {
            e.preventDefault()
            if (!text.trim()) return
            onSubmit(text.trim())
            onOpenChange(false)
          }}
        >
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
          </DialogHeader>
          <Field>
            <FieldLabel htmlFor="rename-input">{label}</FieldLabel>
            <Input
              id="rename-input"
              autoFocus
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </Field>
          <DialogFooter>
            <Button type="submit" disabled={!text.trim()}>
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function splitList(text: string): string[] {
  return text
    .split(/[,;\n]+/)
    .map((s) => s.trim())
    .filter(Boolean)
}
