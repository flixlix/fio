import * as React from "react"
import { newPanel } from "@workspace/core"
import type { Panel } from "@workspace/core"
import { Button } from "@workspace/ui/components/button"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { RiAddLine } from "@remixicon/react"

import { useEditor } from "@/lib/editor"

function PanelSelect({
  panel,
  onChange,
}: {
  panel: Panel | null
  onChange: (panelId: string) => void
}) {
  const { site } = useEditor()
  const items = React.useMemo(
    () => site.panels.map((p) => ({ value: p.id, label: p.name })),
    [site.panels]
  )
  return (
    <Select
      items={items}
      value={panel?.id ?? null}
      onValueChange={(v) => {
        if (typeof v === "string" && v !== "") onChange(v)
      }}
    >
      <SelectTrigger aria-label="Panel" className="min-w-40">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {site.panels.map((p) => (
            <SelectItem key={p.id} value={p.id}>
              {p.name}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}

export function PanelSwitcher({
  panel,
  onChange,
  allowAdd = true,
}: {
  panel: Panel | null
  onChange: (panelId: string) => void
  allowAdd?: boolean
}) {
  const { site, run } = useEditor()
  const add = () => {
    const created = { ...newPanel(`Panel ${site.panels.length + 1}`) }
    if (run({ type: "panel.add", panel: created })) onChange(created.id)
  }
  if (site.panels.length <= 1 && !allowAdd) return null
  return (
    <div className="flex items-center gap-2">
      {site.panels.length > 1 && (
        <PanelSelect panel={panel} onChange={onChange} />
      )}
      {allowAdd && (
        <Button variant="outline" size="sm" onClick={add}>
          <RiAddLine data-icon="inline-start" />
          {site.panels.length > 0 ? "Add panel" : "Add a panel"}
        </Button>
      )}
    </div>
  )
}
