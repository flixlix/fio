import { RiPhoneLine } from "@remixicon/react"
import { Button, buttonVariants } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import { Input } from "@workspace/ui/components/input"
import { useState } from "react"

import { FIELD } from "@/components/switch-edit/field-size"
import { useEditor } from "@/lib/editor"
import { useSite } from "@/lib/site-context"

function NumberForm({ phone, onDone }: { phone: string; onDone: () => void }) {
  const { run } = useEditor()
  const [text, setText] = useState(phone)
  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault()
        if (run({ type: "electrician.set", phone: text })) onDone()
      }}
    >
      <DialogHeader>
        <DialogTitle>Your electrician&apos;s number</DialogTitle>
      </DialogHeader>
      <Input
        type="tel"
        autoComplete="off"
        aria-label="Phone number"
        maxLength={40}
        className={FIELD}
        value={text}
        onChange={(event) => {
          setText(event.target.value)
        }}
      />
      <DialogFooter>
        <Button type="submit" disabled={text.trim() === phone}>
          Save
        </Button>
      </DialogFooter>
    </form>
  )
}

function EditNumber({ phone }: { phone: string }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button
        variant={phone === "" ? "outline" : "ghost"}
        className={FIELD}
        onClick={() => {
          setOpen(true)
        }}
      >
        {phone === "" ? "Save your electrician's number" : "Change"}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          {open && (
            <NumberForm
              phone={phone}
              onDone={() => {
                setOpen(false)
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}

export function Electrician() {
  const { index, canEdit } = useSite()
  const phone = index.site.electricianPhone ?? ""
  if (phone === "" && !canEdit) return null
  return (
    <div className="flex flex-wrap gap-2">
      {phone !== "" && (
        <a
          href={`tel:${phone.replaceAll(/[^\d+*#]/gu, "")}`}
          className={buttonVariants({ className: FIELD })}
        >
          <RiPhoneLine data-icon="inline-start" />
          Call {phone}
        </a>
      )}
      {canEdit && <EditNumber phone={phone} />}
    </div>
  )
}
