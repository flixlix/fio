import * as React from "react"
import { newCabinet } from "@workspace/core"
import type { Cabinet } from "@workspace/core"
import { Button } from "@workspace/ui/components/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@workspace/ui/components/empty"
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
import { BulkPorts, CabinetSettings } from "./network-editor-settings"
import { CabinetPorts, PortCountField } from "./network-editor-cabinet"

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

export function NetworkEditor({
  cabinetId,
  port = null,
  onCabinetChange,
}: {
  cabinetId?: string
  port?: number | null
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
      <CabinetPorts key={cabinet.id} cabinet={cabinet} initialPort={port} />
      <DescribeBox
        id="describe-network"
        cabinetId={cabinet.id}
        label="Describe ports in your own words"
        placeholder="e.g. Moved port 11 to port 20"
      />
      <BulkPorts cabinet={cabinet} />
      <PortCountField cabinet={cabinet} />
    </div>
  )
}
