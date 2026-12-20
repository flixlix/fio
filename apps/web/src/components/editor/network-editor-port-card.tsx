import type { Cabinet, Port } from "@workspace/core"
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
import { Field, FieldGroup, FieldLabel } from "@workspace/ui/components/field"
import { Switch } from "@workspace/ui/components/switch"
import { RiArrowLeftSLine, RiArrowRightSLine } from "@remixicon/react"

import { useEditor } from "@/lib/editor"

import { CommitInput } from "./fields"
import { RoomPicker } from "./room-picker"

type PortPatch = Partial<Omit<Port, "n">>

function PortCardHeader({
  cabinet,
  n,
  poe,
  onNavigate,
}: {
  cabinet: Cabinet
  n: number
  poe: boolean
  onNavigate: (n: number | null) => void
}) {
  return (
    <CardHeader>
      <CardTitle className="flex items-center gap-2">
        Port {n}
        {poe && <Badge>PoE</Badge>}
      </CardTitle>
      <CardDescription className="sr-only">
        Where port {n} leads
      </CardDescription>
      <CardAction className="flex gap-1">
        <Button
          variant="ghost"
          size="icon"
          aria-label="Previous port"
          disabled={n <= 1}
          onClick={() => {
            onNavigate(n - 1)
          }}
        >
          <RiArrowLeftSLine />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Next port"
          disabled={n >= cabinet.portCount}
          onClick={() => {
            onNavigate(n + 1)
          }}
        >
          <RiArrowRightSLine />
        </Button>
      </CardAction>
    </CardHeader>
  )
}

function PortFields({
  n,
  port,
  set,
}: {
  n: number
  port: Port | null
  set: (patch: PortPatch, merge?: string) => void
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <Field>
        <FieldLabel htmlFor={`port-room-${n}`}>Room</FieldLabel>
        <RoomPicker
          id={`port-room-${n}`}
          value={port?.roomId ?? null}
          onChange={(roomId) => {
            set({ roomId })
          }}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor={`port-jack-${n}`}>Wall jack</FieldLabel>
        <CommitInput
          id={`port-jack-${n}`}
          allowEmpty
          value={port?.jack ?? ""}
          placeholder="e.g. Desk left"
          onCommit={(jack) => {
            set({ jack }, "jack")
          }}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor={`port-device-${n}`}>Device</FieldLabel>
        <CommitInput
          id={`port-device-${n}`}
          allowEmpty
          value={port?.device ?? ""}
          placeholder="e.g. Access point"
          onCommit={(device) => {
            set({ device }, "device")
          }}
        />
      </Field>
    </div>
  )
}

export function PortCard({
  cabinet,
  n,
  port,
  onNavigate,
}: {
  cabinet: Cabinet
  n: number
  port: Port | null
  onNavigate: (n: number | null) => void
}) {
  const { run } = useEditor()
  const poe = port?.poe ?? false
  const set = (patch: PortPatch, merge = "") => {
    run(
      { type: "port.set", cabinetId: cabinet.id, n, patch },
      merge === "" ? {} : { merge: `${merge}:${cabinet.id}:${n}` }
    )
  }
  return (
    <Card size="sm">
      <PortCardHeader
        cabinet={cabinet}
        n={n}
        poe={poe}
        onNavigate={onNavigate}
      />
      <CardContent>
        <FieldGroup>
          <PortFields n={n} port={port} set={set} />
          <Field orientation="horizontal">
            <FieldLabel htmlFor={`port-poe-${n}`}>
              Powered over the cable (PoE)
            </FieldLabel>
            <Switch
              id={`port-poe-${n}`}
              checked={poe}
              onCheckedChange={(checked) => {
                set({ poe: checked })
              }}
            />
          </Field>
          {port && (
            <Button
              variant="ghost"
              className="self-start"
              onClick={() => {
                run(
                  { type: "port.clear", cabinetId: cabinet.id, ns: [n] },
                  { undoLabel: `Cleared port ${n}` }
                )
              }}
            >
              Clear port {n}
            </Button>
          )}
        </FieldGroup>
      </CardContent>
    </Card>
  )
}
