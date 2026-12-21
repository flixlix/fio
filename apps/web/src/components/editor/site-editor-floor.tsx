import { newRoom } from "@workspace/core"
import type { Floor, Op } from "@workspace/core"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import {
  RiArrowDownLine,
  RiArrowUpLine,
  RiDeleteBinLine,
} from "@remixicon/react"

import { useEditor } from "@/lib/editor"

import { CommitInput, QuickAdd } from "./fields"
import { splitList } from "./fields-text"
import { RoomChip } from "./site-editor-room"

type Run = ReturnType<typeof useEditor>["run"]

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

function FloorActions({
  floor,
  index,
  count,
}: {
  floor: Floor
  index: number
  count: number
}) {
  const { run } = useEditor()
  return (
    <CardAction className="flex gap-1">
      <Button
        variant="ghost"
        size="icon"
        aria-label={`Move ${floor.name} up`}
        disabled={index === 0}
        onClick={() => {
          run({ type: "floor.move", floorId: floor.id, index: index - 1 })
        }}
      >
        <RiArrowUpLine />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        aria-label={`Move ${floor.name} down`}
        disabled={index === count - 1}
        onClick={() => {
          run({ type: "floor.move", floorId: floor.id, index: index + 1 })
        }}
      >
        <RiArrowDownLine />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        aria-label={`Delete ${floor.name}`}
        onClick={() => {
          run(
            { type: "floor.remove", floorId: floor.id },
            { undoLabel: `Deleted ${floor.name}` }
          )
        }}
      >
        <RiDeleteBinLine />
      </Button>
    </CardAction>
  )
}

export function FloorCard({
  floor,
  index,
  count,
}: {
  floor: Floor
  index: number
  count: number
}) {
  const { run } = useEditor()
  const addRooms = (text: string) => addRoomsTo(floor, run, text)
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle className="min-w-0">
          <CommitInput
            aria-label="Floor name"
            className="h-9 font-medium"
            value={floor.name}
            onCommit={(name) => {
              run(
                { type: "floor.rename", floorId: floor.id, name },
                { merge: `floor:${floor.id}` }
              )
            }}
          />
        </CardTitle>
        <FloorActions floor={floor} index={index} count={count} />
        <CardDescription className="sr-only">
          Rooms on {floor.name}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {floor.rooms.length > 0 && (
          <ul
            className="flex flex-wrap gap-2"
            aria-label={`Rooms on ${floor.name}`}
          >
            {floor.rooms.map((room) => (
              <li key={room.id}>
                <RoomChip room={room} floor={floor} />
              </li>
            ))}
          </ul>
        )}
        <QuickAdd
          label={`Add rooms to ${floor.name}`}
          placeholder="e.g. Kitchen, Living room, Hall"
          onSubmit={addRooms}
        />
      </CardContent>
    </Card>
  )
}
