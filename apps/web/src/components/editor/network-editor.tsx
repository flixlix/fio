import * as React from "react"
import { limits, newCabinet, roomIndex } from "@workspace/core"
import type { Cabinet } from "@workspace/core"
import { Button } from "@workspace/ui/components/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { Field, FieldLabel } from "@workspace/ui/components/field"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { RiAddLine, RiSettings3Line } from "@remixicon/react"

import { useEditor } from "@/lib/editor"

import { DescribeBox } from "./describe-card"
import { Stepper } from "./fields"
import { PortCard } from "./network-editor-port-card"
import { PortGrid } from "./network-editor-ports"
import { BulkPorts, CabinetSettings } from "./network-editor-settings"

const portPresets = Object.values({
  small: 12,
  medium: 16,
  large: 24,
  full: 48,
})

function NoCabinet({ onAdd }: { onAdd: () => void }) {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyTitle>No network cabinet</EmptyTitle>
        <EmptyDescription>
          Add one if you have a patch panel. Skip this step if you don&apos;t.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button onClick={onAdd}>
          <RiAddLine data-icon="inline-start" />
          Add network cabinet
        </Button>
      </EmptyContent>
    </Empty>
  )
}

function CabinetSelect({
  cabinets,
  value,
  onChange,
}: {
  cabinets: Cabinet[]
  value: string
  onChange: (id: string) => void
}) {
  const items = React.useMemo(
    () => cabinets.map((c) => ({ value: c.id, label: c.name })),
    [cabinets]
  )
  return (
    <Select
      items={items}
      value={value}
      onValueChange={(v) => {
        if (v !== null && v !== "") onChange(v)
      }}
    >
      <SelectTrigger aria-label="Cabinet" className="min-w-40">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {cabinets.map((c) => (
            <SelectItem key={c.id} value={c.id}>
              {c.name}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}

function CabinetToolbar({
  cabinet,
  settingsOpen,
  onToggleSettings,
  onAdd,
  onCabinetChange,
}: {
  cabinet: Cabinet
  settingsOpen: boolean
  onToggleSettings: () => void
  onAdd: () => void
  onCabinetChange: (id: string) => void
}) {
  const { site } = useEditor()
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-2">
        {site.cabinets.length > 1 && (
          <CabinetSelect
            cabinets={site.cabinets}
            value={cabinet.id}
            onChange={onCabinetChange}
          />
        )}
        <Button variant="outline" size="sm" onClick={onAdd}>
          <RiAddLine data-icon="inline-start" />
          Add cabinet
        </Button>
      </div>
      <Button
        variant="ghost"
        size="sm"
        aria-expanded={settingsOpen}
        onClick={onToggleSettings}
      >
        <RiSettings3Line data-icon="inline-start" />
        Cabinet settings
      </Button>
    </div>
  )
}

function PortCountField({ cabinet }: { cabinet: Cabinet }) {
  const { run } = useEditor()
  const setCount = (portCount: number, merge: boolean) => {
    run(
      { type: "cabinet.update", cabinetId: cabinet.id, patch: { portCount } },
      merge ? { merge: `ports:${cabinet.id}` } : {}
    )
  }
  return (
    <Field orientation="horizontal" className="flex-wrap">
      <FieldLabel>Patch ports</FieldLabel>
      <Stepper
        label="Ports"
        value={cabinet.portCount}
        min={0}
        max={limits.ports}
        onChange={(portCount) => {
          setCount(portCount, true)
        }}
      />
      <div className="flex gap-1">
        {portPresets.map((n) => (
          <Button
            key={n}
            size="xs"
            variant={cabinet.portCount === n ? "default" : "secondary"}
            onClick={() => {
              setCount(n, false)
            }}
          >
            {n}
          </Button>
        ))}
      </div>
    </Field>
  )
}

function CabinetPorts({ cabinet }: { cabinet: Cabinet }) {
  const { site } = useEditor()
  const [selected, setSelected] = React.useState<number | null>(null)
  const rooms = roomIndex(site)
  const portByN = new Map(cabinet.ports.map((p) => [p.n, p]))
  const current =
    selected !== null && selected <= cabinet.portCount ? selected : null
  return (
    <>
      <PortGrid
        cabinet={cabinet}
        portByN={portByN}
        rooms={rooms}
        current={current}
        onSelect={setSelected}
      />
      {current === null ? (
        <p className="text-sm text-muted-foreground">
          Tap a port to say where it leads, or fill several at once below.
        </p>
      ) : (
        <PortCard
          key={`${cabinet.id}-${current}`}
          cabinet={cabinet}
          n={current}
          port={portByN.get(current) ?? null}
          onNavigate={setSelected}
        />
      )}
    </>
  )
}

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
  const [settingsOpen, setSettingsOpen] = React.useState(false)

  const add = () => {
    const count = site.cabinets.length
    const created = newCabinet(
      count > 0 ? `Cabinet ${count + 1}` : "Network cabinet"
    )
    if (run({ type: "cabinet.add", cabinet: created })) {
      onCabinetChange(created.id)
    }
  }

  if (!cabinet) return <NoCabinet onAdd={add} />

  return (
    <div className="flex flex-col gap-4">
      <CabinetToolbar
        cabinet={cabinet}
        settingsOpen={settingsOpen}
        onToggleSettings={() => {
          setSettingsOpen((v) => !v)
        }}
        onAdd={add}
        onCabinetChange={onCabinetChange}
      />
      {settingsOpen && <CabinetSettings cabinet={cabinet} />}
      <PortCountField cabinet={cabinet} />
      <CabinetPorts key={cabinet.id} cabinet={cabinet} />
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
