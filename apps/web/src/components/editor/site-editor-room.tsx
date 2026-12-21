import * as React from "react"
import type { Floor, Room, Site } from "@workspace/core"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import { RiDeleteBinLine, RiMore2Line } from "@remixicon/react"

import { useEditor } from "@/lib/editor"

import { RenameDialog } from "./rename-dialog"

function roomUsage(site: Site, roomId: string) {
  const things = site.panels
    .flatMap((p) => p.switches)
    .flatMap((m) => m.things)
    .filter((pt) => pt.roomId === roomId).length
  const ports = site.cabinets
    .flatMap((c) => c.ports)
    .filter((port) => port.roomId === roomId).length
  return things + ports
}

function deletedLabel(name: string, usage: number) {
  if (usage === 0) return `Deleted ${name}`
  const plural = usage === 1 ? "" : "s"
  return `Deleted ${name}. ${usage} item${plural} no longer have a room.`
}

function MoveToMenu({ room, others }: { room: Room; others: Floor[] }) {
  const { run } = useEditor()
  if (others.length === 0) return null
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger>Move to</DropdownMenuSubTrigger>
      <DropdownMenuSubContent>
        <DropdownMenuGroup>
          {others.map((f) => (
            <DropdownMenuItem
              key={f.id}
              onSelect={() => {
                run({
                  type: "room.move",
                  roomId: room.id,
                  floorId: f.id,
                  index: f.rooms.length,
                })
              }}
            >
              {f.name}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  )
}

export function RoomChip({ room, floor }: { room: Room; floor: Floor }) {
  const { site, run } = useEditor()
  const [renaming, setRenaming] = React.useState(false)
  const others = React.useMemo(
    () => site.floors.filter((f) => f.id !== floor.id),
    [site.floors, floor.id]
  )
  const usage = React.useMemo(() => roomUsage(site, room.id), [site, room.id])
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={(props) => (
            <Button
              {...props}
              variant="secondary"
              size="sm"
              className="max-w-full"
            >
              <span className="truncate">{room.name}</span>
              {usage > 0 && <Badge variant="outline">{usage}</Badge>}
              <RiMore2Line data-icon="inline-end" />
            </Button>
          )}
        />
        <DropdownMenuContent className="w-48">
          <DropdownMenuGroup>
            <DropdownMenuItem
              onSelect={() => {
                setRenaming(true)
              }}
            >
              Rename
            </DropdownMenuItem>
            <MoveToMenu room={room} others={others} />
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem
              variant="destructive"
              onSelect={() => {
                run(
                  { type: "room.remove", roomId: room.id },
                  { undoLabel: deletedLabel(room.name, usage) }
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
        title="Rename room"
        label="Name"
        value={room.name}
        onSubmit={(name) => {
          run({ type: "room.rename", roomId: room.id, name })
        }}
      />
    </>
  )
}
