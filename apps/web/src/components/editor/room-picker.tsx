import * as React from "react"
import { newFloor, newRoom } from "@workspace/core"
import type { Floor, Op } from "@workspace/core"
import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import { Field, FieldGroup, FieldLabel } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { cn } from "@workspace/ui/lib/utils"

import { useEditor } from "@/lib/editor"

const NONE = "__none"
const NEW = "__new"

function roomItems(floors: Floor[]) {
  const counts = new Map<string, number>()
  for (const r of floors.flatMap((f) => f.rooms)) {
    const key = r.name.toLowerCase()
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  const labelOf = (name: string, floorName: string) =>
    (counts.get(name.toLowerCase()) ?? 0) > 1 ? `${name} · ${floorName}` : name
  return [
    { value: NONE, label: "No room" },
    ...floors.map((f) => ({
      type: "group" as const,
      label: f.name,
      items: f.rooms.map((r) => ({
        value: r.id,
        label: labelOf(r.name, f.name),
      })),
    })),
    { type: "separator" as const },
    { value: NEW, label: "New room…" },
  ]
}

export function RoomPicker({
  value,
  onChange,
  className,
  size = "default",
  label = "Room",
  id,
}: {
  value: string | null
  onChange: (roomId: string | null) => void
  className?: string
  size?: "sm" | "default"
  label?: string
  id?: string
}) {
  const { site } = useEditor()
  const [creating, setCreating] = React.useState(false)
  const items = React.useMemo(() => roomItems(site.floors), [site.floors])
  return (
    <>
      <Select
        items={items}
        value={value ?? NONE}
        onValueChange={(next) => {
          if (next === NEW) setCreating(true)
          else onChange(next === NONE || next === null ? null : next)
        }}
      >
        <SelectTrigger
          id={id}
          aria-label={label}
          size={size}
          className={cn("w-full min-w-0", className)}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectItem value={NONE}>No room</SelectItem>
          </SelectGroup>
          {site.floors.map((f) =>
            f.rooms.length > 0 ? (
              <SelectGroup key={f.id}>
                <SelectLabel>{f.name}</SelectLabel>
                {f.rooms.map((r) => (
                  <SelectItem key={r.id} value={r.id}>
                    {r.name}
                  </SelectItem>
                ))}
              </SelectGroup>
            ) : null
          )}
          <SelectSeparator />
          <SelectGroup>
            <SelectItem value={NEW}>New room…</SelectItem>
          </SelectGroup>
        </SelectContent>
      </Select>
      <NewRoomDialog
        open={creating}
        onOpenChange={setCreating}
        onCreated={(roomId) => {
          onChange(roomId)
        }}
      />
    </>
  )
}

function NewRoomDialog({
  open,
  onOpenChange,
  onCreated,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreated: (roomId: string) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        {open && (
          <NewRoomForm
            onDone={(roomId) => {
              onCreated(roomId)
              onOpenChange(false)
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function NewRoomForm({ onDone }: { onDone: (roomId: string) => void }) {
  const { site, run } = useEditor()
  const [name, setName] = React.useState("")
  const [floorId, setFloorId] = React.useState<string | null>(null)
  const { floors } = site
  const effectiveFloor = floorId ?? floors.at(-1)?.id ?? null
  const floorItems = React.useMemo(
    () => floors.map((f) => ({ value: f.id, label: f.name })),
    [floors]
  )

  const submit = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmed = name.trim()
    if (trimmed === "") return
    const room = newRoom(trimmed)
    const ops: Op[] = []
    let target = effectiveFloor
    if (target === null) {
      const floor = newFloor("Home")
      ops.push({ type: "floor.add", floor })
      target = floor.id
    }
    ops.push({ type: "room.add", floorId: target, room })
    if (run(ops)) onDone(room.id)
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-6">
      <DialogHeader>
        <DialogTitle>New room</DialogTitle>
        <DialogDescription>
          It&apos;s added to your floors and rooms list too.
        </DialogDescription>
      </DialogHeader>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="new-room-name">Name</FieldLabel>
          <Input
            id="new-room-name"
            value={name}
            onChange={(e) => {
              setName(e.target.value)
            }}
            placeholder="e.g. Garage"
          />
        </Field>
        {floors.length > 1 && (
          <Field>
            <FieldLabel>Floor</FieldLabel>
            <Select
              items={floorItems}
              value={effectiveFloor}
              onValueChange={(v) => {
                setFloorId(v)
              }}
            >
              <SelectTrigger aria-label="Floor" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {floors.map((f) => (
                    <SelectItem key={f.id} value={f.id}>
                      {f.name}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </Field>
        )}
      </FieldGroup>
      <DialogFooter>
        <Button type="submit" disabled={!name.trim()}>
          Add room
        </Button>
      </DialogFooter>
    </form>
  )
}
