import type { PanelSwitch } from "@workspace/core"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { useMemo } from "react"

import { SELECT_FIELD } from "@/components/switch-edit/field-size"
import { cn } from "@workspace/ui/lib/utils"

export function SwitchPicker({
  switches,
  value,
  onPick,
  label = "Switch",
  placeholder = "Pick a switch",
}: {
  switches: readonly PanelSwitch[]
  value: string
  onPick: (sw: PanelSwitch) => void
  label?: string
  placeholder?: string
}) {
  const items = useMemo(
    () =>
      switches.map((m) => ({
        value: m.id,
        label: m.label === "" ? m.code : `${m.code} · ${m.label}`,
      })),
    [switches]
  )
  return (
    <Select
      items={items}
      value={value === "" ? null : value}
      onValueChange={(id) => {
        const to = switches.find((m) => m.id === id)
        if (to && to.id !== value) onPick(to)
      }}
    >
      <SelectTrigger aria-label={label} className={cn("w-full", SELECT_FIELD)}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}
