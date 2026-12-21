import * as React from "react"
import type { Floor } from "@workspace/core"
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
import { NewRoomDialog } from "./new-room-dialog"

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
