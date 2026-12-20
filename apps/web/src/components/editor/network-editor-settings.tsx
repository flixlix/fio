import * as React from "react"
import { expandNumbers } from "@workspace/core"
import type { Cabinet } from "@workspace/core"
import { Button } from "@workspace/ui/components/button"
import { Card, CardContent } from "@workspace/ui/components/card"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import { toast } from "@workspace/ui/components/toast"
import { RiDeleteBinLine } from "@remixicon/react"

import { useEditor } from "@/lib/editor"

import { CommitInput } from "./fields"
import { RoomPicker } from "./room-picker"

export function CabinetSettings({ cabinet }: { cabinet: Cabinet }) {
  const { site, run } = useEditor()
  return (
    <Card size="sm">
      <CardContent>
        <FieldGroup>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="cabinet-name">Cabinet name</FieldLabel>
              <CommitInput
                id="cabinet-name"
                value={cabinet.name}
                onCommit={(name) => {
                  run(
                    {
                      type: "cabinet.update",
                      cabinetId: cabinet.id,
                      patch: { name },
                    },
                    { merge: `cab-name:${cabinet.id}` }
                  )
                }}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="cabinet-room">Where it is</FieldLabel>
              <RoomPicker
                id="cabinet-room"
                value={cabinet.roomId}
                onChange={(roomId) => {
                  run({
                    type: "cabinet.update",
                    cabinetId: cabinet.id,
                    patch: { roomId },
                  })
                }}
              />
            </Field>
          </div>
          <Button
            variant="destructive"
            className="self-start"
            onClick={() => {
              run(
                { type: "cabinet.remove", cabinetId: cabinet.id },
                { undoLabel: `Deleted ${cabinet.name}` }
              )
            }}
            disabled={site.cabinets.length === 0}
          >
            <RiDeleteBinLine data-icon="inline-start" />
            Delete this cabinet
          </Button>
        </FieldGroup>
      </CardContent>
    </Card>
  )
}

function parsePorts(range: string): number[] {
  try {
    return expandNumbers(range)
  } catch (error) {
    toast.error(error instanceof Error ? error.message : "Couldn't read that")
    return []
  }
}

export function BulkPorts({ cabinet }: { cabinet: Cabinet }) {
  const { run } = useEditor()
  const [range, setRange] = React.useState("")
  const [roomId, setRoomId] = React.useState<string | null>(null)
  const submit = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    const ns = parsePorts(range)
    if (ns.length === 0 || roomId === null) return
    const plural = ns.length === 1 ? "" : "s"
    const applied = run(
      ns.map((n) => ({
        type: "port.set" as const,
        cabinetId: cabinet.id,
        n,
        patch: { roomId },
      })),
      { undoLabel: `Set ${ns.length} port${plural}` }
    )
    if (applied) setRange("")
  }
  return (
    <form
      onSubmit={submit}
      className="flex flex-col gap-2 rounded-2xl border border-dashed p-3"
    >
      <p className="text-sm font-medium">Several ports to one room</p>
      <div className="grid gap-2 sm:grid-cols-[8rem_minmax(0,1fr)_auto]">
        <Input
          aria-label="Ports"
          placeholder="e.g. 1-4"
          inputMode="numeric"
          value={range}
          onChange={(e) => {
            setRange(e.target.value)
          }}
        />
        <RoomPicker
          value={roomId}
          onChange={setRoomId}
          label="Room for these ports"
        />
        <Button
          type="submit"
          variant="secondary"
          disabled={!range.trim() || roomId === null}
        >
          Apply
        </Button>
      </div>
      <FieldDescription>Ranges and lists work: 1-4, 9, 12.</FieldDescription>
    </form>
  )
}
