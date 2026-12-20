import * as React from "react"
import {
  expandNumbers,
  newCabinet,
  roomIndex,
  type Cabinet,
  type Port,
} from "@workspace/core"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@workspace/ui/components/card"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { Switch } from "@workspace/ui/components/switch"
import { toast } from "@workspace/ui/components/toast"
import { cn } from "@workspace/ui/lib/utils"
import {
  RiAddLine,
  RiArrowLeftSLine,
  RiArrowRightSLine,
  RiDeleteBinLine,
  RiFlashlightFill,
  RiSettings3Line,
} from "@remixicon/react"

import { useEditor } from "@/lib/editor"
import { DescribeBox } from "./describe-card"
import { CommitInput, Stepper } from "./fields"
import { RoomPicker } from "./room-picker"

export function NetworkEditor({
  cabinetId,
  onCabinetChange,
}: {
  cabinetId?: string
  onCabinetChange: (id: string) => void
}) {
  const { site, run } = useEditor()
  const cabinet =
    site.cabinets.find((c) => c.id === cabinetId) ?? site.cabinets[0] ?? null
  const [selected, setSelected] = React.useState<number | null>(null)
  const [settingsOpen, setSettingsOpen] = React.useState(false)
  const rooms = roomIndex(site)

  const add = () => {
    const created = newCabinet(
      site.cabinets.length
        ? `Cabinet ${site.cabinets.length + 1}`
        : "Network cabinet"
    )
    if (run({ type: "cabinet.add", cabinet: created }))
      onCabinetChange(created.id)
  }

  if (!cabinet)
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyTitle>No network cabinet</EmptyTitle>
          <EmptyDescription>
            Add one if you have a patch panel. Skip this step if you don't.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button onClick={add}>
            <RiAddLine data-icon="inline-start" />
            Add network cabinet
          </Button>
        </EmptyContent>
      </Empty>
    )

  const portByN = new Map(cabinet.ports.map((p) => [p.n, p]))
  const used = cabinet.ports.filter(
    (p) => p.roomId || p.device || p.jack
  ).length
  const current = selected && selected <= cabinet.portCount ? selected : null

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {site.cabinets.length > 1 && (
            <Select
              items={site.cabinets.map((c) => ({ value: c.id, label: c.name }))}
              value={cabinet.id}
              onValueChange={(v) => v && onCabinetChange(String(v))}
            >
              <SelectTrigger aria-label="Cabinet" className="min-w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {site.cabinets.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          )}
          <Button variant="outline" size="sm" onClick={add}>
            <RiAddLine data-icon="inline-start" />
            Add cabinet
          </Button>
        </div>
        <Button
          variant="ghost"
          size="sm"
          aria-expanded={settingsOpen}
          onClick={() => setSettingsOpen((v) => !v)}
        >
          <RiSettings3Line data-icon="inline-start" />
          Cabinet settings
        </Button>
      </div>

      {settingsOpen && <CabinetSettings cabinet={cabinet} />}

      <Field orientation="horizontal" className="flex-wrap">
        <FieldLabel>Patch ports</FieldLabel>
        <Stepper
          label="Ports"
          value={cabinet.portCount}
          min={0}
          max={192}
          onChange={(portCount) =>
            run(
              {
                type: "cabinet.update",
                cabinetId: cabinet.id,
                patch: { portCount },
              },
              { merge: `ports:${cabinet.id}` }
            )
          }
        />
        <div className="flex gap-1">
          {[12, 16, 24, 48].map((n) => (
            <Button
              key={n}
              size="xs"
              variant={cabinet.portCount === n ? "default" : "secondary"}
              onClick={() =>
                run({
                  type: "cabinet.update",
                  cabinetId: cabinet.id,
                  patch: { portCount: n },
                })
              }
            >
              {n}
            </Button>
          ))}
        </div>
      </Field>

      <div className="rounded-3xl bg-foreground p-2 sm:p-3 dark:bg-muted">
        <p className="px-1 pb-2 text-xs text-background/70 dark:text-muted-foreground">
          {cabinet.name} · {used} of {cabinet.portCount} in use
        </p>
        <ul
          className="grid grid-cols-6 gap-1 sm:grid-cols-12"
          aria-label="Patch ports"
        >
          {Array.from({ length: cabinet.portCount }, (_, i) => i + 1).map(
            (n) => {
              const port = portByN.get(n)
              const room = port?.roomId ? rooms.get(port.roomId)?.room.name : ""
              const inUse = !!(
                port &&
                (port.roomId || port.device || port.jack)
              )
              return (
                <li key={n}>
                  <button
                    type="button"
                    aria-pressed={current === n}
                    aria-label={`Port ${n}${room ? `, ${room}` : ""}${port?.device ? `, ${port.device}` : ""}${port?.poe ? ", PoE" : ""}`}
                    onClick={() => setSelected(current === n ? null : n)}
                    className={cn(
                      "flex aspect-[3/4] w-full flex-col items-center justify-between rounded-lg border border-background/15 bg-background/5 px-0.5 py-1 text-[11px] text-background/60 tabular-nums transition outline-none focus-visible:ring-3 focus-visible:ring-ring/60 aria-pressed:ring-2 aria-pressed:ring-primary dark:border-border dark:bg-background dark:text-muted-foreground",
                      inUse &&
                        "bg-background/15 text-background dark:bg-card dark:text-foreground"
                    )}
                  >
                    <span className="font-semibold">{n}</span>
                    <span
                      aria-hidden
                      className={cn(
                        "h-3 w-4/6 rounded-sm border border-background/30 dark:border-border",
                        inUse && "border-chart-1 dark:border-primary"
                      )}
                    />
                    <span className="flex w-full items-center justify-center gap-0.5 truncate text-[9px] leading-3">
                      {port?.poe && (
                        <RiFlashlightFill
                          className="size-2.5 shrink-0 text-chart-1 dark:text-primary"
                          aria-hidden
                        />
                      )}
                      <span className="truncate">
                        {room || port?.device || ""}
                      </span>
                    </span>
                  </button>
                </li>
              )
            }
          )}
        </ul>
      </div>

      {current ? (
        <PortCard
          key={`${cabinet.id}-${current}`}
          cabinet={cabinet}
          n={current}
          port={portByN.get(current) ?? null}
          onNavigate={setSelected}
        />
      ) : (
        <p className="text-sm text-muted-foreground">
          Tap a port to say where it leads, or fill several at once below.
        </p>
      )}

      <BulkPorts cabinet={cabinet} />

      <DescribeBox
        id="describe-network"
        cabinetId={cabinet.id}
        label="Describe ports in your own words"
        placeholder="e.g. Port 3 is the living room ceiling access point, PoE"
      />
    </div>
  )
}

function CabinetSettings({ cabinet }: { cabinet: Cabinet }) {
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
                onCommit={(name) =>
                  run(
                    {
                      type: "cabinet.update",
                      cabinetId: cabinet.id,
                      patch: { name },
                    },
                    { merge: `cab-name:${cabinet.id}` }
                  )
                }
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="cabinet-room">Where it is</FieldLabel>
              <RoomPicker
                id="cabinet-room"
                value={cabinet.roomId}
                onChange={(roomId) =>
                  run({
                    type: "cabinet.update",
                    cabinetId: cabinet.id,
                    patch: { roomId },
                  })
                }
              />
            </Field>
          </div>
          <Button
            variant="destructive"
            className="self-start"
            onClick={() =>
              run(
                { type: "cabinet.remove", cabinetId: cabinet.id },
                { undoLabel: `Deleted ${cabinet.name}` }
              )
            }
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

function PortCard({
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
  const set = (patch: Partial<Omit<Port, "n">>, merge?: string) =>
    run(
      { type: "port.set", cabinetId: cabinet.id, n, patch },
      merge ? { merge: `${merge}:${cabinet.id}:${n}` } : {}
    )
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          Port {n}
          {port?.poe && <Badge>PoE</Badge>}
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
            onClick={() => onNavigate(n - 1)}
          >
            <RiArrowLeftSLine />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Next port"
            disabled={n >= cabinet.portCount}
            onClick={() => onNavigate(n + 1)}
          >
            <RiArrowRightSLine />
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        <FieldGroup>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field>
              <FieldLabel htmlFor={`port-room-${n}`}>Room</FieldLabel>
              <RoomPicker
                id={`port-room-${n}`}
                value={port?.roomId ?? null}
                onChange={(roomId) => set({ roomId })}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor={`port-jack-${n}`}>Wall jack</FieldLabel>
              <CommitInput
                id={`port-jack-${n}`}
                allowEmpty
                value={port?.jack ?? ""}
                placeholder="e.g. Desk left"
                onCommit={(jack) => set({ jack }, "jack")}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor={`port-device-${n}`}>Device</FieldLabel>
              <CommitInput
                id={`port-device-${n}`}
                allowEmpty
                value={port?.device ?? ""}
                placeholder="e.g. Access point"
                onCommit={(device) => set({ device }, "device")}
              />
            </Field>
          </div>
          <Field orientation="horizontal">
            <FieldLabel htmlFor={`port-poe-${n}`}>
              Powered over the cable (PoE)
            </FieldLabel>
            <Switch
              id={`port-poe-${n}`}
              checked={port?.poe ?? false}
              onCheckedChange={(poe) => set({ poe })}
            />
          </Field>
          {port && (
            <Button
              variant="ghost"
              className="self-start"
              onClick={() =>
                run(
                  { type: "port.clear", cabinetId: cabinet.id, ns: [n] },
                  { undoLabel: `Cleared port ${n}` }
                )
              }
            >
              Clear port {n}
            </Button>
          )}
        </FieldGroup>
      </CardContent>
    </Card>
  )
}

function BulkPorts({ cabinet }: { cabinet: Cabinet }) {
  const { run } = useEditor()
  const [range, setRange] = React.useState("")
  const [roomId, setRoomId] = React.useState<string | null>(null)
  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    let ns: number[]
    try {
      ns = expandNumbers(range)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't read that")
      return
    }
    if (!ns.length || !roomId) return
    if (
      run(
        ns.map((n) => ({
          type: "port.set" as const,
          cabinetId: cabinet.id,
          n,
          patch: { roomId },
        })),
        { undoLabel: `Set ${ns.length} port${ns.length === 1 ? "" : "s"}` }
      )
    )
      setRange("")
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
          onChange={(e) => setRange(e.target.value)}
        />
        <RoomPicker
          value={roomId}
          onChange={setRoomId}
          label="Room for these ports"
        />
        <Button
          type="submit"
          variant="secondary"
          disabled={!range.trim() || !roomId}
        >
          Apply
        </Button>
      </div>
      <FieldDescription>Ranges and lists work: 1-4, 9, 12.</FieldDescription>
    </form>
  )
}
