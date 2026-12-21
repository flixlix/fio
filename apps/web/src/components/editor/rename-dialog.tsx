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
  onSubmit: (value: string) => void | Promise<void>
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        {open && (
          <RenameForm
            title={title}
            label={label}
            value={value}
            onSubmit={async (next) => {
              await onSubmit(next)
              onOpenChange(false)
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function RenameForm({
  title,
  label,
  value,
  onSubmit,
}: {
  title: string
  label: string
  value: string
  onSubmit: (value: string) => Promise<void>
}) {
  const [text, setText] = React.useState(value)
  const [error, setError] = React.useState("")
  const [pending, setPending] = React.useState(false)
  const submit = async () => {
    setPending(true)
    setError("")
    try {
      await onSubmit(text.trim())
    } catch (error_) {
      setError(error_ instanceof Error ? error_.message : "Couldn't save.")
    } finally {
      setPending(false)
    }
  }
  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(e) => {
        e.preventDefault()
        if (text.trim()) void submit()
      }}
    >
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
      </DialogHeader>
      <Field>
        <FieldLabel htmlFor="rename-input">{label}</FieldLabel>
        <Input
          id="rename-input"
          value={text}
          onChange={(e) => {
            setText(e.target.value)
          }}
          aria-invalid={error !== ""}
        />
        {error !== "" && (
          <p
            id="rename-error"
            role="alert"
            className="text-sm text-destructive"
          >
            {error}
          </p>
        )}
      </Field>
      <DialogFooter>
        <Button type="submit" disabled={!text.trim() || pending}>
          Save
        </Button>
      </DialogFooter>
    </form>
  )
}
