import * as React from "react"
import {
  newFloor,
  newRoom,
  type Floor,
  type Op,
  type Room,
} from "@workspace/core"
import { Badge } from "@workspace/ui/components/badge"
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
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@workspace/ui/components/field"
import {
  RiAddLine,
  RiArrowDownLine,
  RiArrowUpLine,
  RiDeleteBinLine,
  RiMore2Line,
} from "@remixicon/react"

import { useEditor } from "@/lib/editor"
import { CommitInput, QuickAdd, RenameDialog, splitList } from "./fields"

const floorPresets = [
  "Basement",
  "Ground floor",
  "First floor",
  "Second floor",
  "Attic",
  "Outside",
]

export function SiteEditor() {
  const { site, run } = useEditor()
  const existing = new Set(site.floors.map((f) => f.name.toLowerCase()))
  const presets = floorPresets.filter((p) => !existing.has(p.toLowerCase()))

  const addFloors = (text: string) => {
    const names = splitList(text)
    if (!names.length) return false
    return run(
      names.map((name): Op => ({ type: "floor.add", floor: newFloor(name) }))
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="site-name">Name</FieldLabel>
          <CommitInput
            id="site-name"
            className="h-10 sm:h-9"
            value={site.name}
            onCommit={(name) =>
              run({ type: "site.rename", name }, { merge: "site.name" })
            }
            placeholder="e.g. Lindenweg 12"
          />
          <FieldDescription>
            Shown at the top of the map and on the printed labels.
          </FieldDescription>
        </Field>
      </FieldGroup>

      <section className="flex flex-col gap-3" aria-labelledby="floors-heading">
        <div className="flex flex-col gap-1">
          <h2
            id="floors-heading"
            className="font-heading text-base font-medium"
          >
            Floors and rooms
          </h2>
          <p className="text-sm text-muted-foreground">
            Add a floor, then type its rooms separated by commas. You can also
            add rooms later while you fill in the circuits.
          </p>
        </div>

        {site.floors.map((floor, index) => (
          <FloorCard
            key={floor.id}
            floor={floor}
            index={index}
            count={site.floors.length}
          />
        ))}

        <Card size="sm">
          <CardContent className="flex flex-col gap-3">
            <QuickAdd
              label="Add floors"
              placeholder={
                site.floors.length
                  ? "Add a floor"
                  : "e.g. Ground floor, First floor"
              }
              onSubmit={addFloors}
              buttonLabel="Add floor"
            />
            {presets.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {presets.map((p) => (
                  <Button
                    key={p}
                    variant="outline"
                    size="sm"
                    onClick={() => addFloors(p)}
                  >
                    <RiAddLine data-icon="inline-start" />
                    {p}
                  </Button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  )
}

function FloorCard({
  floor,
  index,
  count,
}: {
  floor: Floor
  index: number
  count: number
}) {
  const { site, run } = useEditor()
  const addRooms = (text: string) => {
    const taken = new Set(
      site.floors.flatMap((f) => f.rooms.map((r) => r.name.toLowerCase()))
    )
    const names = splitList(text).filter((n) => {
      const key = n.toLowerCase()
      if (taken.has(key)) return false
      taken.add(key)
      return true
    })
    if (!names.length) return false
    return run(
      names.map((name): Op => ({
        type: "room.add",
        floorId: floor.id,
        room: newRoom(name),
      }))
    )
  }
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle className="min-w-0">
          <CommitInput
            aria-label="Floor name"
            className="h-9 font-medium"
            value={floor.name}
            onCommit={(name) =>
              run(
                { type: "floor.rename", floorId: floor.id, name },
                { merge: `floor:${floor.id}` }
              )
            }
          />
        </CardTitle>
        <CardAction className="flex gap-1">
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Move ${floor.name} up`}
            disabled={index === 0}
            onClick={() =>
              run({ type: "floor.move", floorId: floor.id, index: index - 1 })
            }
          >
            <RiArrowUpLine />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Move ${floor.name} down`}
            disabled={index === count - 1}
            onClick={() =>
              run({ type: "floor.move", floorId: floor.id, index: index + 1 })
            }
          >
            <RiArrowDownLine />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Delete ${floor.name}`}
            onClick={() =>
              run(
                { type: "floor.remove", floorId: floor.id },
                { undoLabel: `Deleted ${floor.name}` }
              )
            }
          >
            <RiDeleteBinLine />
          </Button>
        </CardAction>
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

function RoomChip({ room, floor }: { room: Room; floor: Floor }) {
  const { site, run } = useEditor()
  const [renaming, setRenaming] = React.useState(false)
  const others = site.floors.filter((f) => f.id !== floor.id)
  const usage = React.useMemo(() => {
    let n = 0
    for (const p of site.panels)
      for (const m of p.modules)
        for (const pt of m.points) if (pt.roomId === room.id) n++
    for (const c of site.cabinets)
      for (const port of c.ports) if (port.roomId === room.id) n++
    return n
  }, [site, room.id])
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button variant="secondary" size="sm" className="max-w-full">
              <span className="truncate">{room.name}</span>
              {usage > 0 && <Badge variant="outline">{usage}</Badge>}
              <RiMore2Line data-icon="inline-end" />
            </Button>
          }
        />
        <DropdownMenuContent className="w-48">
          <DropdownMenuGroup>
            <DropdownMenuItem onSelect={() => setRenaming(true)}>
              Rename
            </DropdownMenuItem>
            {others.length > 0 && (
              <DropdownMenuSub>
                <DropdownMenuSubTrigger>Move to</DropdownMenuSubTrigger>
                <DropdownMenuSubContent>
                  <DropdownMenuGroup>
                    {others.map((f) => (
                      <DropdownMenuItem
                        key={f.id}
                        onSelect={() =>
                          run({
                            type: "room.move",
                            roomId: room.id,
                            floorId: f.id,
                            index: f.rooms.length,
                          })
                        }
                      >
                        {f.name}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuGroup>
                </DropdownMenuSubContent>
              </DropdownMenuSub>
            )}
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem
              variant="destructive"
              onSelect={() =>
                run(
                  { type: "room.remove", roomId: room.id },
                  {
                    undoLabel: usage
                      ? `Deleted ${room.name}. ${usage} item${usage === 1 ? "" : "s"} no longer have a room.`
                      : `Deleted ${room.name}`,
                  }
                )
              }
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
        onSubmit={(name) => run({ type: "room.rename", roomId: room.id, name })}
      />
    </>
  )
}
