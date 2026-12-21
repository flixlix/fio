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
  onSubmit: (value: string) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        {open && (
          <RenameForm
            title={title}
            label={label}
            value={value}
            onSubmit={(next) => {
              onSubmit(next)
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
  onSubmit: (value: string) => void
}) {
  const [text, setText] = React.useState(value)
  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(e) => {
        e.preventDefault()
        if (text.trim()) onSubmit(text.trim())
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
        />
      </Field>
      <DialogFooter>
        <Button type="submit" disabled={!text.trim()}>
          Save
        </Button>
      </DialogFooter>
    </form>
  )
}
