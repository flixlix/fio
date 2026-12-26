import * as React from "react"
import { newRoom } from "@workspace/core"
import type { Floor, Op } from "@workspace/core"
import { Button } from "@workspace/ui/components/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import { RiDeleteBinLine, RiMoreLine } from "@remixicon/react"

import { useEditor } from "@/lib/editor"

import { splitList } from "./fields-text"
import { QuietAdd } from "./quiet-add"
import { RenameDialog } from "./rename-dialog"
import { RoomChip } from "./site-settings-room"

type Run = ReturnType<typeof useEditor>["run"]
type FloorProps = { floor: Floor; index: number; count: number }

function alreadyOn(names: string[], floorName: string) {
  const last = names.at(-1) ?? ""
  const list =
    names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${last}` : last
  return names.length === 1
    ? `${list} is already on ${floorName}.`
    : `${list} are already on ${floorName}.`
}

function addRoomsTo(floor: Floor, run: Run, text: string) {
  const taken = new Set(floor.rooms.map((r) => r.name.toLowerCase()))
  const skipped: string[] = []
  const names = splitList(text).filter((n) => {
    const key = n.toLowerCase()
    if (taken.has(key)) {
      skipped.push(n)
      return false
    }
    taken.add(key)
    return true
  })
  if (names.length > 0) {
    const added = run(
      names.map((name): Op => ({
        type: "room.add",
        floorId: floor.id,
        room: newRoom(name),
      }))
    )
    if (!added) return false
  }
  if (skipped.length === 0) return true
  return {
    keep: skipped.join(", "),
    error: alreadyOn(skipped, floor.name),
  }
}

function FloorMenu({ floor, index, count }: FloorProps) {
  const { run } = useEditor()
  const [renaming, setRenaming] = React.useState(false)
  const moveTo = (to: number) => {
    run({ type: "floor.move", floorId: floor.id, index: to })
  }
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={(props) => (
            <Button
              {...props}
              variant="ghost"
              size="icon"
              className="text-muted-foreground max-sm:size-9"
              aria-label={`Options for ${floor.name}`}
            >
              <RiMoreLine />
            </Button>
          )}
        />
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuGroup>
            <DropdownMenuItem
              onSelect={() => {
                setRenaming(true)
              }}
            >
              Rename
            </DropdownMenuItem>
            {index > 0 && (
              <DropdownMenuItem
                onSelect={() => {
                  moveTo(index - 1)
                }}
              >
                Move up
              </DropdownMenuItem>
            )}
            {index < count - 1 && (
              <DropdownMenuItem
                onSelect={() => {
                  moveTo(index + 1)
                }}
              >
                Move down
              </DropdownMenuItem>
            )}
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem
              variant="destructive"
              onSelect={() => {
                run(
                  { type: "floor.remove", floorId: floor.id },
                  { undoLabel: `Deleted ${floor.name}` }
                )
              }}
            >
              <RiDeleteBinLine />
              Delete
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      <RenameDialog
        open={renaming}
        onOpenChange={setRenaming}
        title="Rename floor"
        label="Name"
        value={floor.name}
        onSubmit={(name) => {
          run({ type: "floor.rename", floorId: floor.id, name })
        }}
      />
    </>
  )
}

export function FloorRow({ floor, index, count }: FloorProps) {
  const { run } = useEditor()
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 gap-y-1 py-4 sm:grid-cols-[9rem_minmax(0,1fr)_auto]">
      <h4 className="py-1.5 text-sm leading-6 font-medium wrap-break-word sm:py-1">
        {floor.name}
      </h4>
      <div className="flex min-w-0 flex-wrap items-start gap-1.5 max-sm:order-last max-sm:col-span-full">
        {floor.rooms.length > 0 && (
          <ul className="contents" aria-label={`Rooms on ${floor.name}`}>
            {floor.rooms.map((room) => (
              <li key={room.id} className="max-w-full">
                <RoomChip room={room} floor={floor} />
              </li>
            ))}
          </ul>
        )}
        <QuietAdd
          label={`Add rooms to ${floor.name}`}
          placeholder="Add rooms"
          onSubmit={(text) => addRoomsTo(floor, run, text)}
        />
      </div>
      <FloorMenu floor={floor} index={index} count={count} />
    </li>
  )
}
